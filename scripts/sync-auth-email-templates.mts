/**
 * Renders Krona React Email auth templates into Supabase Go-template HTML
 * (uses {{ .ConfirmationURL }} etc.), then optionally PATCHes Auth config.
 *
 * Usage:
 *   node --import tsx scripts/sync-auth-email-templates.mts
 *   SUPABASE_ACCESS_TOKEN=sbp_… node --import tsx scripts/sync-auth-email-templates.mts --push
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as React from 'react';
import { render } from '@react-email/render';
import { ConfirmRegistrationEmail } from '../emails/auth/ConfirmRegistrationEmail';
import { ResetPasswordEmail } from '../emails/auth/ResetPasswordEmail';
import { MagicLinkEmail } from '../emails/auth/MagicLinkEmail';
import { EmailChangeEmail } from '../emails/auth/EmailChangeEmail';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const outDir = path.join(root, 'supabase', 'templates');

/** Sentinel replaced with Supabase Go template vars after React render. */
const CONFIRM_URL = 'https://__KRONA_CONFIRMATION_URL__/';
const FIRST_NAME = '__KRONA_FIRST_NAME__';

type AuthTemplateDef = {
	file: string;
	subjectKey: string;
	contentKey: string;
	subject: string;
	element: React.ReactElement;
};

const TEMPLATES: AuthTemplateDef[] = [
	{
		file: 'confirmation.html',
		subjectKey: 'mailer_subjects_confirmation',
		contentKey: 'mailer_templates_confirmation_content',
		subject: 'Confirm your Krona account',
		element: React.createElement(ConfirmRegistrationEmail, {
			firstName: FIRST_NAME,
			actionUrl: CONFIRM_URL,
			expiresIn: '1 hour',
		}),
	},
	{
		file: 'invite.html',
		subjectKey: 'mailer_subjects_invite',
		contentKey: 'mailer_templates_invite_content',
		subject: 'You’re invited to Krona',
		element: React.createElement(ConfirmRegistrationEmail, {
			firstName: FIRST_NAME,
			actionUrl: CONFIRM_URL,
			expiresIn: '1 hour',
		}),
	},
	{
		file: 'magic_link.html',
		subjectKey: 'mailer_subjects_magic_link',
		contentKey: 'mailer_templates_magic_link_content',
		subject: 'Your Krona sign-in link',
		element: React.createElement(MagicLinkEmail, {
			firstName: FIRST_NAME,
			actionUrl: CONFIRM_URL,
			expiresIn: '1 hour',
		}),
	},
	{
		file: 'recovery.html',
		subjectKey: 'mailer_subjects_recovery',
		contentKey: 'mailer_templates_recovery_content',
		subject: 'Reset your Krona password',
		element: React.createElement(ResetPasswordEmail, {
			firstName: FIRST_NAME,
			actionUrl: CONFIRM_URL,
			expiresIn: '1 hour',
		}),
	},
	{
		file: 'email_change.html',
		subjectKey: 'mailer_subjects_email_change',
		contentKey: 'mailer_templates_email_change_content',
		subject: 'Confirm your new Krona email',
		element: React.createElement(EmailChangeEmail, {
			firstName: FIRST_NAME,
			actionUrl: CONFIRM_URL,
			expiresIn: '1 hour',
		}),
	},
];

function injectGoVars(html: string): string {
	return html
		.replaceAll(CONFIRM_URL, '{{ .ConfirmationURL }}')
		.replaceAll(encodeURIComponent(CONFIRM_URL), '{{ .ConfirmationURL }}')
		.replaceAll(FIRST_NAME, '{{ if .Data.first_name }}{{ .Data.first_name }}{{ else }}there{{ end }}');
}

async function renderAll(): Promise<Record<string, string>> {
	await mkdir(outDir, { recursive: true });
	const payload: Record<string, string> = {};

	for (const tpl of TEMPLATES) {
		const raw = await render(tpl.element, { pretty: false });
		const html = injectGoVars(raw);
		await writeFile(path.join(outDir, tpl.file), html, 'utf8');
		payload[tpl.subjectKey] = tpl.subject;
		payload[tpl.contentKey] = html;
		console.log(`wrote supabase/templates/${tpl.file} (${html.length} chars)`);
	}

	return payload;
}

function projectRefFromEnv(): string {
	const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
	if (!url) throw new Error('NEXT_PUBLIC_SUPABASE_URL is required');
	const host = new URL(url).hostname;
	const ref = host.split('.')[0];
	if (!ref) throw new Error('Could not parse project ref from NEXT_PUBLIC_SUPABASE_URL');
	return ref;
}

async function pushToSupabase(payload: Record<string, string>) {
	const token = process.env.SUPABASE_ACCESS_TOKEN?.trim();
	if (!token) {
		throw new Error(
			'SUPABASE_ACCESS_TOKEN is required to push. Create one at https://supabase.com/dashboard/account/tokens',
		);
	}
	const ref = process.env.SUPABASE_PROJECT_REF?.trim() || projectRefFromEnv();
	const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/config/auth`, {
		method: 'PATCH',
		headers: {
			Authorization: `Bearer ${token}`,
			'Content-Type': 'application/json',
		},
		body: JSON.stringify({
			...payload,
			mailer_subjects_reauthentication: '{{ .Token }} is your Krona verification code',
			mailer_templates_reauthentication_content:
				'<h2 style="font-family:Poppins,Arial,sans-serif">Your verification code</h2><p style="font-family:Poppins,Arial,sans-serif">Use this code to verify it’s you:</p><p style="font-size:28px;font-weight:700;letter-spacing:4px">{{ .Token }}</p>',
		}),
	});
	const text = await res.text();
	if (!res.ok) {
		throw new Error(`Auth config PATCH failed (${res.status}): ${text.slice(0, 500)}`);
	}
	console.log(`Pushed Krona auth email templates to project ${ref}`);
}

async function main() {
	// Load .env without printing secrets
	try {
		const { readFileSync } = await import('node:fs');
		for (const line of readFileSync(path.join(root, '.env'), 'utf8').split('\n')) {
			const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
			if (!m || process.env[m[1]]) continue;
			let v = m[2];
			if (
				(v.startsWith('"') && v.endsWith('"')) ||
				(v.startsWith("'") && v.endsWith("'"))
			) {
				v = v.slice(1, -1);
			}
			process.env[m[1]] = v;
		}
	} catch {
		// ignore
	}

	const payload = await renderAll();
	const shouldPush = process.argv.includes('--push');
	if (shouldPush) {
		await pushToSupabase(payload);
	} else {
		console.log(
			'\nRendered only. To push to Supabase Auth templates:\n  SUPABASE_ACCESS_TOKEN=sbp_… npm run email:sync-auth -- --push\n',
		);
	}
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
