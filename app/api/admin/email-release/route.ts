import { NextRequest, NextResponse } from 'next/server';
import { userIsAdmin } from '@/lib/admin';
import { fetchUserAccessContextForUser } from '@/lib/access';
import {
	sendReleaseTestEmail,
	triggerReleaseCampaign,
	type ReleaseAudience,
	type ReleaseContent,
} from '@/lib/email/release';
import { createClient } from '@/utils/supabase/server';
import { checkRateLimit, clientIpFromRequest } from '@/lib/rateLimit';
import { renderEmailTemplate } from '@/lib/email/templates';

export const runtime = 'nodejs';

async function requireAdmin() {
	const supabase = await createClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();
	if (!user) {
		return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
	}
	const access = await fetchUserAccessContextForUser(supabase, user);
	if (!userIsAdmin({ email: access.email, role: access.role })) {
		return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
	}
	return { user };
}

function parseContent(raw: unknown): ReleaseContent | null {
	if (!raw || typeof raw !== 'object') return null;
	const c = raw as Record<string, unknown>;
	if (typeof c.releaseTitle !== 'string' || !c.releaseTitle.trim()) return null;
	return {
		releaseTitle: c.releaseTitle.trim(),
		previewText:
			typeof c.previewText === 'string'
				? c.previewText
				: 'What’s new in Krona',
		introduction:
			typeof c.introduction === 'string'
				? c.introduction
				: 'We shipped an improvement designed to make Krona more useful.',
		featureImageUrl:
			typeof c.featureImageUrl === 'string' ? c.featureImageUrl : undefined,
		featureName:
			typeof c.featureName === 'string' ? c.featureName : 'New capability',
		featureDescription:
			typeof c.featureDescription === 'string'
				? c.featureDescription
				: 'A clearer way to manage your time.',
		benefits: Array.isArray(c.benefits)
			? c.benefits.filter((b): b is string => typeof b === 'string')
			: [],
		ctaLabel: typeof c.ctaLabel === 'string' ? c.ctaLabel : 'Open Krona',
		ctaUrl:
			typeof c.ctaUrl === 'string' ? c.ctaUrl : 'https://www.getkrona.app/',
		secondaryFeatureName:
			typeof c.secondaryFeatureName === 'string'
				? c.secondaryFeatureName
				: undefined,
		secondaryFeatureDescription:
			typeof c.secondaryFeatureDescription === 'string'
				? c.secondaryFeatureDescription
				: undefined,
		releaseNotesUrl:
			typeof c.releaseNotesUrl === 'string' ? c.releaseNotesUrl : undefined,
	};
}

export async function POST(request: NextRequest) {
	const auth = await requireAdmin();
	if ('error' in auth && auth.error) return auth.error;

	const rate = checkRateLimit(
		`email-release:${auth.user!.id}:${clientIpFromRequest(request)}`,
		{ limit: 10, windowMs: 60_000 },
	);
	if (!rate.allowed) {
		return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
	}

	const body = (await request.json().catch(() => null)) as Record<
		string,
		unknown
	> | null;
	if (!body || typeof body.action !== 'string') {
		return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
	}

	const content = parseContent(body.content);
	if (!content) {
		return NextResponse.json({ error: 'Invalid release content' }, { status: 400 });
	}

	if (body.action === 'preview') {
		const rendered = renderEmailTemplate('release.product', {
			firstName: 'Amine',
			userId: auth.user!.id,
			release: content,
		});
		return NextResponse.json({ subject: rendered.subject, ok: true });
	}

	if (body.action === 'send_test') {
		const to = typeof body.to === 'string' ? body.to.trim() : '';
		const result = await sendReleaseTestEmail({
			to,
			content,
			firstName: 'Amine',
			userId: auth.user!.id,
		});
		return NextResponse.json(result);
	}

	if (body.action === 'send_campaign') {
		const audience = (body.audience as ReleaseAudience) || 'product_updates';
		const result = await triggerReleaseCampaign({
			content,
			audience,
			confirm: body.confirm === true,
			dryRun: body.dryRun === true,
		});
		return NextResponse.json(result);
	}

	return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}
