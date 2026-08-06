import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { FeatureRow } from '../components/FeatureRow';
import { bodyStyle, headingStyle, linkStyle, mutedStyle } from '../styles';
import { emailTokens } from '../tokens';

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
			preview="Start with the Pro features that compound fastest."
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
		>
			<Text style={headingStyle}>Your highest-leverage Pro tools</Text>
			<Text style={bodyStyle}>Hi {firstName},</Text>
			<Text style={bodyStyle}>If you’re not sure where to begin, start here: Notes for clarity, Routines for rhythm, Challenges for daily wins.</Text>

			<FeatureRow title="Notes" description="Think in writing without leaving Krona." emoji="🗒️" />
			<FeatureRow title="Routines" description="Design days you can actually repeat." emoji="🔁" />
			<FeatureRow title="Daily Challenges" description="Work, rest, and tasks — one clear set of goals." emoji="🎯" />
			<EmailButton href={href}>Explore Pro features</EmailButton>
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
