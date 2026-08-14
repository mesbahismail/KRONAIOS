import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { EmailCard } from '../components/EmailCard';
import { FeatureRow } from '../components/FeatureRow';
import { bodyStyle, linkStyle, mutedStyle } from '../styles';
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
			preview="Your first focus session in Krona — Pomodoro or Work Free."
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
			headerImageUrl={emailHeaderUrl('onboarding.first_focus')}
			headerImageAlt="Focus timer in Krona"
			title="Your first focus session"
			beforeHeaderImage={
				<>
					<Text style={bodyStyle}>Hi {firstName},</Text>
					<Text style={bodyStyle}>
						The timer is the simplest place to start. Open Krona, choose a task,
						and start a session — the time is recorded against that task so you
						can see it later.
					</Text>
				</>
			}
		>
			<FeatureRow
				title="Pomodoro"
				description="Short sprints with breaks built in."
				emoji="🍅"
			/>
			<FeatureRow
				title="Work Free"
				description="Longer, open-ended sessions for deep work."
				emoji="🌊"
			/>
			<FeatureRow
				title="Time linked to tasks"
				description="Sessions attach to real work, not a vague sense of busy."
				emoji="🔗"
			/>
			<FeatureRow
				title="Daily totals"
				description="See today’s focus minutes as they add up."
				emoji="📊"
			/>

			<EmailButton href={href}>Start a focus session</EmailButton>
			<EmailCard title="Later on">
				Krona Pro builds on the timer with Daily Challenges, Performance
				insights, and Krona AI. It’s {emailTokens.pricing.yearly} yearly or{' '}
				{emailTokens.pricing.monthly} monthly, whenever you’re ready to look.
			</EmailCard>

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
