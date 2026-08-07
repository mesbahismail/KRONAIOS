import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { EmailCard } from '../components/EmailCard';
import { FeatureRow } from '../components/FeatureRow';
import { bodyStyle, headingStyle, linkStyle, mutedStyle } from '../styles';
import { emailHeaderUrl, emailTokens } from '../tokens';

export type FirstFocusSessionEmailProps = {
	firstName?: string;
	workspaceUrl?: string;
	ctaUrl?: string;
	unsubscribeUrl?: string;
	preferencesUrl?: string;
};

export function FirstFocusSessionEmail({
	firstName = 'there',
	workspaceUrl = emailTokens.siteUrl,
	ctaUrl,
	unsubscribeUrl,
	preferencesUrl,
}: FirstFocusSessionEmailProps) {
	const href = ctaUrl || workspaceUrl;
	return (
		<EmailLayout
			preview="Start a Krona focus session — Pomodoro or Work Free. Make today’s hours count."
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
			headerImageUrl={emailHeaderUrl('onboarding.first_focus')}
			headerImageAlt="Focus timer in Krona"
		>
			<Text style={headingStyle}>Start a focus session. Now.</Text>
			<Text style={bodyStyle}>Hi {firstName},</Text>
			<Text style={bodyStyle}>
				Open Krona, pick a task, hit start. That’s how progress actually happens — not later, today.
			</Text>

			<FeatureRow title="Pomodoro" description="Short sprints with breaks built in." emoji="🍅" />
			<FeatureRow title="Work Free" description="Longer deep work when you need flow." emoji="🌊" />
			<FeatureRow title="Task-linked time" description="Attach sessions to real work, not vague “busy.”" emoji="🔗" />
			<FeatureRow title="Daily totals" description="Watch today’s focus minutes stack up." emoji="📊" />

			<EmailCard title="Want the full loop?">
				Pro adds Daily Challenges, Performance insights, and Krona AI on top of your timer. Yearly Pro:{' '}
				{emailTokens.pricing.yearly} ({emailTokens.pricing.yearlyBadge}).
			</EmailCard>

			<EmailButton href={href}>Start a focus session</EmailButton>
			<Text style={mutedStyle}>
				Or open{' '}
				<Link href={href} style={linkStyle}>
					{href}
				</Link>
			</Text>
		</EmailLayout>
	);
}

FirstFocusSessionEmail.PreviewProps = {
	firstName: 'Amine',
	workspaceUrl: 'https://www.getkrona.app/',
	unsubscribeUrl: 'https://www.getkrona.app/email-preferences?token=preview',
	preferencesUrl: 'https://www.getkrona.app/email-preferences?token=preview',
} satisfies FirstFocusSessionEmailProps;

export default FirstFocusSessionEmail;
