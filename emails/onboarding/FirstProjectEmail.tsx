import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { EmailCard } from '../components/EmailCard';
import { FeatureRow } from '../components/FeatureRow';
import { bodyStyle, headingStyle, linkStyle, mutedStyle } from '../styles';
import { emailHeaderUrl, emailTokens } from '../tokens';

export type FirstProjectEmailProps = {
	firstName?: string;
	workspaceUrl?: string;
	ctaUrl?: string;
	unsubscribeUrl?: string;
	preferencesUrl?: string;
};

export function FirstProjectEmail({
	firstName = 'there',
	workspaceUrl = emailTokens.siteUrl,
	ctaUrl,
	unsubscribeUrl,
	preferencesUrl,
}: FirstProjectEmailProps) {
	const href = ctaUrl || workspaceUrl;
	return (
		<EmailLayout
			preview="Create your first Krona project — tasks, focus time, and progress in one place."
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
			headerImageUrl={emailHeaderUrl('onboarding.first_project')}
			headerImageAlt="Time and projects in Krona"
		>
			<Text style={headingStyle}>Create your first project now</Text>
			<Text style={bodyStyle}>Hi {firstName},</Text>
			<Text style={bodyStyle}>
				Scattered tasks die. A project keeps work, focus sessions, and progress together so you finish what matters.
			</Text>

			<FeatureRow title="Name the outcome" description="One project for the real priority this week." emoji="🎯" />
			<FeatureRow title="Add 3–5 tasks" description="Small enough to start, clear enough to finish." emoji="✅" />
			<FeatureRow title="Attach focus time" description="Run the timer on a task — Krona tracks it." emoji="⏱️" />
			<FeatureRow title="Review progress" description="See what’s done without digging through lists." emoji="📈" />

			<EmailCard title="Pro tip">
				On Krona Pro, Notes live next to the same projects — plus Routines, Challenges, and AI. Yearly:{' '}
				{emailTokens.pricing.yearly} ({emailTokens.pricing.yearlyBadge}).
			</EmailCard>

			<EmailButton href={href}>Create your first project</EmailButton>
			<Text style={mutedStyle}>
				Or open{' '}
				<Link href={href} style={linkStyle}>
					{href}
				</Link>
			</Text>
		</EmailLayout>
	);
}

FirstProjectEmail.PreviewProps = {
	firstName: 'Amine',
	workspaceUrl: 'https://www.getkrona.app/',
	unsubscribeUrl: 'https://www.getkrona.app/email-preferences?token=preview',
	preferencesUrl: 'https://www.getkrona.app/email-preferences?token=preview',
} satisfies FirstProjectEmailProps;

export default FirstProjectEmail;
