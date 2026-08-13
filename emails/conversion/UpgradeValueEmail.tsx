import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { EmailCard } from '../components/EmailCard';
import { FeatureRow } from '../components/FeatureRow';
import { bodyStyle, headingStyle, linkStyle, mutedStyle } from '../styles';
import { emailHeaderUrl, emailTokens } from '../tokens';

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
	const href = ctaUrl || emailTokens.subscribeUrl || workspaceUrl;
	return (
		<EmailLayout
			preview={`Unlock Krona Pro — Notes, Routines, Challenges, AI. Yearly from ${emailTokens.pricing.yearly}.`}
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
			headerImageUrl={emailHeaderUrl('conversion.upgrade_value')}
			headerImageAlt="Krona Pro workspace"
		>
			<Text style={headingStyle}>Stop leaving Pro features on the table</Text>
			<Text style={bodyStyle}>Hi {firstName},</Text>
			<Text style={bodyStyle}>
				Free Krona gets you started. Krona Pro is the full system — same workspace, every tool unlocked.
			</Text>

			<FeatureRow title="Unlimited Notes" description="Capture ideas, plans, and meeting notes next to your work." emoji="📝" />
			<FeatureRow title="Routines" description="Build morning/evening systems you actually stick to." emoji="🔁" />
			<FeatureRow title="Daily Challenges" description="Work, rest, and task goals that keep you honest." emoji="🎯" />
			<FeatureRow title="Performance insights" description="See where your hours went — and fix the week." emoji="📈" />
			<FeatureRow title="Reminders that stick" description="Never drop the things that matter." emoji="⏰" />
			<FeatureRow title="Krona AI" description="Plan tasks, rewrite notes, and move faster inside Krona." emoji="✨" />

			<EmailCard title={`Best deal: Yearly Pro (${emailTokens.pricing.yearlyBadge})`}>
				{emailTokens.pricing.yearlyPitch} {emailTokens.pricing.yearlyPerMonth}. Or go month-to-month at{' '}
				{emailTokens.pricing.monthly}.
			</EmailCard>

			<EmailButton href={href}>⚡ Upgrade to Krona Pro</EmailButton>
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
	ctaUrl: 'https://www.getkrona.app/subscribe',
	unsubscribeUrl: 'https://www.getkrona.app/email-preferences?token=preview',
	preferencesUrl: 'https://www.getkrona.app/email-preferences?token=preview',
} satisfies UpgradeValueEmailProps;

export default UpgradeValueEmail;
