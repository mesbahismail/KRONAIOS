import { NextResponse } from 'next/server';
import {
	buildAiHintsFromSnapshot,
	pickNextAiHint,
	type AiHint,
	type AiHintsWorkspaceSnapshot,
} from '@/lib/ai/hints';
import {
	isOpenAiConfigured,
	createOpenAiChatCompletion,
} from '@/lib/ai/openai';
import { estimateOpenAiCostUsd } from '@/lib/ai/pricing';
import { getAiUsageForUser, recordAiSpendForUser } from '@/lib/ai/usage';
import { fetchUserAccessContextForUser, userHasAppAccess } from '@/lib/access';
import { userIsAdmin } from '@/lib/admin';
import { localDateKey, localDayStart } from '@/lib/localDate';
import { checkRateLimit, clientIpFromRequest } from '@/lib/rateLimit';
import { createClient } from '@/utils/supabase/server';

export const dynamic = 'force-dynamic';

type HintsBody = {
	seenIds?: unknown;
};

/**
 * Polish a candidate hint via OpenAI. Only called when the user can still
 * spend (admin, or under their monthly cap) — otherwise the raw hint is
 * returned untouched and no cost is recorded.
 */
async function maybePolishHint(
	hint: AiHint,
	preferences: string,
	canSpend: boolean,
	userId: string,
): Promise<AiHint> {
	if (!isOpenAiConfigured() || !canSpend) return hint;
	try {
		const { message, usage, model } = await createOpenAiChatCompletion({
			messages: [
				{
					role: 'system',
					content:
						'You write Krona AI daily tip toasts from real app data. Reply JSON only: {"title":"...","body":"..."}. Title max 4 words. Body max 12 words. Keep concrete names. No emojis. No generic advice.',
				},
				{
					role: 'user',
					content: JSON.stringify({
						kind: hint.kind,
						title: hint.title,
						body: hint.body,
						preferences: preferences || undefined,
					}),
				},
			],
		});

		const costUsd = estimateOpenAiCostUsd({
			model,
			promptTokens: usage.promptTokens,
			completionTokens: usage.completionTokens,
		});
		if (
			costUsd > 0 ||
			usage.promptTokens > 0 ||
			usage.completionTokens > 0
		) {
			void recordAiSpendForUser(userId, costUsd, {
				promptTokens: usage.promptTokens,
				completionTokens: usage.completionTokens,
			}).catch(() => undefined);
		}

		const raw = (message.content ?? '').trim();
		const jsonMatch = raw.match(/\{[\s\S]*\}/);
		if (!jsonMatch) return hint;
		const parsed = JSON.parse(jsonMatch[0]) as {
			title?: string;
			body?: string;
		};
		const title = parsed.title?.trim() || hint.title;
		const body = parsed.body?.trim() || hint.body;
		return {
			...hint,
			title: title.split(/\s+/).slice(0, 5).join(' '),
			body: body.split(/\s+/).slice(0, 14).join(' '),
		};
	} catch {
		return hint;
	}
}

export async function POST(request: Request) {
	const supabase = await createClient();
	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();

	if (authError || !user) {
		return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
	}

	const access = await fetchUserAccessContextForUser(supabase, user);
	const isAdmin = userIsAdmin({ email: access.email, role: access.role });
	const allowed = isAdmin || userHasAppAccess(access);
	if (!allowed) {
		return NextResponse.json(
			{ error: 'Pro required', code: 'premium_required' },
			{ status: 403 },
		);
	}

	const rate = checkRateLimit(
		`ai-hints:${user.id}:${clientIpFromRequest(request)}`,
		{
			limit: 40,
			windowMs: 60 * 60 * 1000,
		},
	);
	if (!rate.allowed) {
		return NextResponse.json({ hint: null }, { status: 200 });
	}

	let seenIds: string[] = [];
	try {
		const body = (await request.json()) as HintsBody;
		if (Array.isArray(body.seenIds)) {
			seenIds = body.seenIds.filter(
				(id): id is string => typeof id === 'string',
			);
		}
	} catch {
		/* empty body ok */
	}

	const now = new Date();
	const localDate = localDateKey(now);
	const dayOfWeek = now.getDay();
	const dayStartIso = localDayStart(localDate).toISOString();

	const [
		{ data: tasks },
		{ data: reminders },
		{ data: routine },
		{ data: personal },
		{ data: challenges },
		{ data: sessions },
		{ count: projectCount },
	] = await Promise.all([
		supabase
			.from('tasks')
			.select('id, name, deadline, project_id, status')
			.eq('user_id', user.id)
			.eq('status', 'pending')
			.order('deadline', { ascending: true, nullsFirst: false })
			.limit(40),
		supabase
			.from('reminders')
			.select('id, name, type, due_date')
			.eq('user_id', user.id)
			.order('due_date', { ascending: true })
			.limit(20),
		supabase
			.from('routine')
			.select(
				'activity_name, activity_start_time, activity_end_time, day_of_week',
			)
			.eq('user_id', user.id)
			.or(`day_of_week.eq.${dayOfWeek},day_of_week.is.null`)
			.order('activity_start_time', { ascending: true })
			.limit(40),
		supabase
			.from('personal')
			.select('app_settings')
			.eq('user_id', user.id)
			.maybeSingle(),
		supabase
			.from('daily_challenges')
			.select('id, title, status, challenge_type, target_value, progress_value')
			.eq('user_id', user.id)
			.eq('challenge_date', localDate)
			.neq('status', 'archived')
			.limit(10),
		supabase
			.from('sessions')
			.select('duration_seconds, session_kind')
			.eq('user_id', user.id)
			.eq('session_kind', 'work')
			.gte('started_at', dayStartIso)
			.limit(200),
		supabase
			.from('projects')
			.select('id', { count: 'exact', head: true })
			.eq('user_id', user.id),
	]);

	const settings =
		personal?.app_settings && typeof personal.app_settings === 'object'
			? (personal.app_settings as { ai?: { preferences?: string } })
			: {};

	const focusMinutesToday = (sessions ?? []).reduce((sum, row) => {
		const seconds = Number(row.duration_seconds ?? 0);
		return sum + (Number.isFinite(seconds) ? seconds / 60 : 0);
	}, 0);

	const snapshot: AiHintsWorkspaceSnapshot = {
		pendingTasks: (tasks ?? []).map((t) => ({
			id: t.id,
			name: t.name,
			deadline: t.deadline,
			project_id: t.project_id,
		})),
		reminders: (reminders ?? []).map((r) => ({
			id: r.id,
			name: r.name,
			type: r.type,
			due_date: r.due_date,
		})),
		routineToday: (routine ?? []).map((row) => ({
			activity_name: row.activity_name,
			activity_start_time: row.activity_start_time,
			activity_end_time: row.activity_end_time,
		})),
		challengesToday: (challenges ?? []).map((c) => ({
			id: c.id,
			title: c.title,
			status: c.status,
			challenge_type: c.challenge_type,
			target_value: c.target_value,
			progress_value: c.progress_value,
		})),
		focusMinutesToday,
		projectCount: projectCount ?? 0,
		preferences: settings.ai?.preferences,
		nowIso: now.toISOString(),
		localDate,
	};

	const candidates = buildAiHintsFromSnapshot(snapshot);
	const picked = pickNextAiHint(candidates, new Set(seenIds));
	if (!picked) {
		return NextResponse.json({ hint: null });
	}

	// Admins always get polish; everyone else only while under their cap.
	const usage = isAdmin ? null : await getAiUsageForUser(user.id);
	const canSpend = isAdmin || !usage?.limitReached;

	const hint = await maybePolishHint(
		picked,
		settings.ai?.preferences ?? '',
		canSpend,
		user.id,
	);
	return NextResponse.json({ hint });
}
