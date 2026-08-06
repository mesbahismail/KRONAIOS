import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { FeatureRow } from '../components/FeatureRow';
import { bodyStyle, headingStyle, linkStyle, mutedStyle } from '../styles';
import { emailTokens } from '../tokens';

export type UpgradeValueEmailProps = {
	firstName?: string;
	workspaceUrl?: string;
	ctaUrl?: string;
	unsubscribeUrl?: string;
	preferencesUrl?: string;
};

export function UpgradeValueEmail({
	firstName = 'there',
	workspaceUrl = emailTokens.siteUrl,
	ctaUrl,
	unsubscribeUrl,
	preferencesUrl,
}: UpgradeValueEmailProps) {
	const href = ctaUrl || workspaceUrl;
	return (
		<EmailLayout
			preview="See what Krona Pro unlocks for notes, routines, challenges, and AI."
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
		>
			<Text style={headingStyle}>What Pro unlocks for you</Text>
			<Text style={bodyStyle}>Hi {firstName},</Text>
			<Text style={bodyStyle}>You’re building momentum on the free plan. Pro deepens the same workspace you already use.</Text>
			<Text style={bodyStyle}>Unlock Notes, Routines, Daily Challenges, Performance insights, and Krona AI — without changing how you work.</Text>

			<FeatureRow title="Notes & routines" description="Capture ideas and build habits that stick." emoji="📝" />
			<FeatureRow title="Challenges & insights" description="Turn consistency into visible progress." emoji="📈" />
			<FeatureRow title="Krona AI" description="Plan, refine, and move faster with an assistant that knows your workspace." emoji="✨" />
			<EmailButton href={href}>Explore Krona Pro</EmailButton>
			<Text style={mutedStyle}>
				Or open{' '}
				<Link href={href} style={linkStyle}>
					{href}
				</Link>
			</Text>
		</EmailLayout>
	);
}

UpgradeValueEmail.PreviewProps = {
	firstName: 'Amine',
	workspaceUrl: 'https://www.getkrona.app/',
	unsubscribeUrl: 'https://www.getkrona.app/email-preferences?token=preview',
	preferencesUrl: 'https://www.getkrona.app/email-preferences?token=preview',
} satisfies UpgradeValueEmailProps;

export default UpgradeValueEmail;
