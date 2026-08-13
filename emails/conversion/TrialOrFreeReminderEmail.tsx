import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { EmailCard } from '../components/EmailCard';
import { FeatureRow } from '../components/FeatureRow';
import { bodyStyle, headingStyle, linkStyle, mutedStyle } from '../styles';
import { emailHeaderUrl, emailTokens } from '../tokens';

export type TrialOrFreeReminderEmailProps = {
	firstName?: string;
	workspaceUrl?: string;
	ctaUrl?: string;
	unsubscribeUrl?: string;
	preferencesUrl?: string;
};

export function TrialOrFreeReminderEmail({
	firstName = 'there',
	workspaceUrl = emailTokens.siteUrl,
	ctaUrl,
	unsubscribeUrl,
	preferencesUrl,
}: TrialOrFreeReminderEmailProps) {
	const href = ctaUrl || emailTokens.subscribeUrl || workspaceUrl;
	return (
		<EmailLayout
			preview={`Still on free? Unlock Pro — yearly ${emailTokens.pricing.yearly} (30% off).`}
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
			headerImageUrl={emailHeaderUrl('conversion.free_reminder')}
			headerImageAlt="Time management with Krona"
		>
			<Text style={headingStyle}>You’re using Krona. Finish the setup.</Text>
			<Text style={bodyStyle}>Hi {firstName},</Text>
			<Text style={bodyStyle}>
				Free is a taste. Pro is the product — Notes, Routines, Challenges, Performance, and AI, all in the workspace you already opened.
			</Text>

			<FeatureRow title="Notes" description="Stop jumping to other apps to write things down." emoji="📝" />
			<FeatureRow title="Routines + reminders" description="Build a day that runs without constant willpower." emoji="🔁" />
			<FeatureRow title="Daily Challenges" description="Clear targets for work, rest, and tasks." emoji="🎯" />
			<FeatureRow title="Performance + AI" description="See the truth in your hours, then move faster with AI." emoji="📈" />

			<EmailCard title={`Yearly Pro = ${emailTokens.pricing.yearlyBadge}`}>
				{emailTokens.pricing.yearlyPitch} Keep your data. Cancel anytime. Upgrade once and use the whole app.
			</EmailCard>

			<EmailButton href={href}>⚡ Upgrade now — choose Yearly</EmailButton>
			<Text style={mutedStyle}>
				Or open{' '}
				<Link href={href} style={linkStyle}>
					{href}
				</Link>
			</Text>
		</EmailLayout>
	);
}

TrialOrFreeReminderEmail.PreviewProps = {
	firstName: 'Amine',
	workspaceUrl: 'https://www.getkrona.app/',
	ctaUrl: 'https://www.getkrona.app/subscribe',
	unsubscribeUrl: 'https://www.getkrona.app/email-preferences?token=preview',
	preferencesUrl: 'https://www.getkrona.app/email-preferences?token=preview',
} satisfies TrialOrFreeReminderEmailProps;

export default TrialOrFreeReminderEmail;
