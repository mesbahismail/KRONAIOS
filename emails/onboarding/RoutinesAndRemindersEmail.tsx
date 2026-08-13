import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { EmailCard } from '../components/EmailCard';
import { FeatureRow } from '../components/FeatureRow';
import { bodyStyle, headingStyle, linkStyle, mutedStyle } from '../styles';
import { emailHeaderUrl, emailTokens } from '../tokens';

export type RoutinesAndRemindersEmailProps = {
	firstName?: string;
	workspaceUrl?: string;
	ctaUrl?: string;
	unsubscribeUrl?: string;
	preferencesUrl?: string;
};

export function RoutinesAndRemindersEmail({
	firstName = 'there',
	workspaceUrl = emailTokens.siteUrl,
	ctaUrl,
	unsubscribeUrl,
	preferencesUrl,
}: RoutinesAndRemindersEmailProps) {
	const href = ctaUrl || emailTokens.subscribeUrl || workspaceUrl;
	return (
		<EmailLayout
			preview="Routines & reminders are on Krona Pro — lock in consistency. Yearly saves 30%."
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
			headerImageUrl={emailHeaderUrl('onboarding.routines_reminders')}
			headerImageAlt="Routines in Krona"
		>
			<Text style={headingStyle}>Consistency needs a system</Text>
			<Text style={bodyStyle}>Hi {firstName},</Text>
			<Text style={bodyStyle}>
				Willpower fades. Routines and reminders don’t. These are Pro features — unlock them and stop renegotiating your day every morning.
			</Text>

			<FeatureRow title="Morning / evening routines" description="A repeatable sequence for how you start and shut down." emoji="🌅" />
			<FeatureRow title="Reminders" description="Surface the things that must not slip." emoji="⏰" />
			<FeatureRow title="Habit rhythm" description="Show up daily without rebuilding the plan from scratch." emoji="🔁" />
			<FeatureRow title="Pairs with Challenges" description="Routines + Daily Challenges = measurable consistency." emoji="🎯" />

			<EmailCard title={`Unlock with Pro — Yearly ${emailTokens.pricing.yearlyBadge}`}>
				{emailTokens.pricing.yearlyPitch} Also includes Notes, Performance, and Krona AI.
			</EmailCard>

			<EmailButton href={href}>⚡ Unlock Routines with Pro</EmailButton>
			<Text style={mutedStyle}>
				Or open{' '}
				<Link href={href} style={linkStyle}>
					{href}
				</Link>
			</Text>
		</EmailLayout>
	);
}

RoutinesAndRemindersEmail.PreviewProps = {
	firstName: 'Amine',
	workspaceUrl: 'https://www.getkrona.app/',
	ctaUrl: 'https://www.getkrona.app/subscribe',
	unsubscribeUrl: 'https://www.getkrona.app/email-preferences?token=preview',
	preferencesUrl: 'https://www.getkrona.app/email-preferences?token=preview',
} satisfies RoutinesAndRemindersEmailProps;

export default RoutinesAndRemindersEmail;
