import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { FeatureRow } from '../components/FeatureRow';
import { bodyStyle, headingStyle, linkStyle, mutedStyle } from '../styles';
import { emailHeaderUrl, emailTokens } from '../tokens';

export type ProProductivityFeaturesEmailProps = {
	firstName?: string;
	workspaceUrl?: string;
	ctaUrl?: string;
	unsubscribeUrl?: string;
	preferencesUrl?: string;
};

export function ProProductivityFeaturesEmail({
	firstName = 'there',
	workspaceUrl = emailTokens.siteUrl,
	ctaUrl,
	unsubscribeUrl,
	preferencesUrl,
}: ProProductivityFeaturesEmailProps) {
	const href = ctaUrl || workspaceUrl;
	return (
		<EmailLayout
			preview="Pro checklist: Notes, Routines, Challenges, timer — the features that compound fastest."
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
			headerImageUrl={emailHeaderUrl('pro.productivity')}
			headerImageAlt="Focus timer in Krona"
		>
			<Text style={headingStyle}>Your Pro power trio</Text>
			<Text style={bodyStyle}>Hi {firstName},</Text>
			<Text style={bodyStyle}>
				If you only turn on three Pro habits this week, make it these — they pay back every day.
			</Text>

			<FeatureRow title="Notes" description="Dump ideas, meeting notes, and plans without leaving Krona." emoji="🗒️" />
			<FeatureRow title="Routines" description="Morning and evening sequences you can actually keep." emoji="🔁" />
			<FeatureRow title="Daily Challenges" description="Work, rest, and task goals with a clear finish line." emoji="🎯" />
			<FeatureRow title="Focus timer" description="Attach sessions to tasks so Progress means something." emoji="⏱️" />
			<FeatureRow title="Reminders" description="Protect the commitments that slip when you’re busy." emoji="⏰" />

			<EmailButton href={href}>Use your Pro features</EmailButton>
			<Text style={mutedStyle}>
				Or open{' '}
				<Link href={href} style={linkStyle}>
					{href}
				</Link>
			</Text>
		</EmailLayout>
	);
}

ProProductivityFeaturesEmail.PreviewProps = {
	firstName: 'Amine',
	workspaceUrl: 'https://www.getkrona.app/',
	unsubscribeUrl: 'https://www.getkrona.app/email-preferences?token=preview',
	preferencesUrl: 'https://www.getkrona.app/email-preferences?token=preview',
} satisfies ProProductivityFeaturesEmailProps;

export default ProProductivityFeaturesEmail;
