import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { EmailCard } from '../components/EmailCard';
import { FeatureRow } from '../components/FeatureRow';
import { bodyStyle, headingStyle, linkStyle, mutedStyle } from '../styles';
import { emailHeaderUrl, emailTokens } from '../tokens';

export type UpgradeFinalEmailProps = {
	firstName?: string;
	workspaceUrl?: string;
	ctaUrl?: string;
	unsubscribeUrl?: string;
	preferencesUrl?: string;
};

export function UpgradeFinalEmail({
	firstName = 'there',
	workspaceUrl = emailTokens.siteUrl,
	ctaUrl,
	unsubscribeUrl,
	preferencesUrl,
}: UpgradeFinalEmailProps) {
	const href = ctaUrl || emailTokens.subscribeUrl || workspaceUrl;
	return (
		<EmailLayout
			preview={`Last call: Krona Pro + Yearly ${emailTokens.pricing.yearly} (save 30%). Unlock everything.`}
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
			headerImageUrl={emailHeaderUrl('conversion.upgrade_final')}
			headerImageAlt="Calm focus with Krona"
		>
			<Text style={headingStyle}>Last email. Clear offer.</Text>
			<Text style={bodyStyle}>Hi {firstName},</Text>
			<Text style={bodyStyle}>
				This is the last Pro nudge in this series. If Krona already helps you focus, Pro is the upgrade that removes the ceiling.
			</Text>

			<Text style={bodyStyle}>Unlock all of this today:</Text>
			<FeatureRow title="Notes" description="Write where you work." emoji="📝" />
			<FeatureRow title="Routines & reminders" description="Consistency on autopilot." emoji="🔁" />
			<FeatureRow title="Daily Challenges" description="Daily wins you can measure." emoji="🎯" />
			<FeatureRow title="Performance" description="See your real focus patterns." emoji="📊" />
			<FeatureRow title="Krona AI" description="Plan and execute faster." emoji="✨" />

			<EmailCard title="Do this: pick Yearly Pro">
				{emailTokens.pricing.yearly} ({emailTokens.pricing.yearlyBadge}) — {emailTokens.pricing.yearlyPerMonth}. Monthly is{' '}
				{emailTokens.pricing.monthly} if you want flexibility. Either way: one upgrade, full Krona.
			</EmailCard>

			<EmailButton href={href}>⚡ Unlock Krona Pro</EmailButton>
			<Text style={mutedStyle}>
				Or open{' '}
				<Link href={href} style={linkStyle}>
					{href}
				</Link>
			</Text>
		</EmailLayout>
	);
}

UpgradeFinalEmail.PreviewProps = {
	firstName: 'Amine',
	workspaceUrl: 'https://www.getkrona.app/',
	ctaUrl: 'https://www.getkrona.app/subscribe',
	unsubscribeUrl: 'https://www.getkrona.app/email-preferences?token=preview',
	preferencesUrl: 'https://www.getkrona.app/email-preferences?token=preview',
} satisfies UpgradeFinalEmailProps;

export default UpgradeFinalEmail;
