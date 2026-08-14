import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { EmailCard } from '../components/EmailCard';
import { FeatureRow } from '../components/FeatureRow';
import { bodyStyle, linkStyle, mutedStyle } from '../styles';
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
			preview="How routines and reminders work in Krona."
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
			headerImageUrl={emailHeaderUrl('onboarding.routines_reminders')}
			headerImageAlt="Routines in Krona"
			title="Routines and reminders"
			beforeHeaderImage={
				<>
					<Text style={bodyStyle}>Hi {firstName},</Text>
					<Text style={bodyStyle}>
						Deciding how your day should run every morning is tiring. Routines
						let you set that shape once, and reminders carry the things you’d
						rather not hold in your head. Both are part of Krona Pro.
					</Text>
				</>
			}
		>
			<FeatureRow
				title="Morning and evening routines"
				description="A repeatable sequence for how you start and close the day."
				emoji="🌅"
			/>
			<FeatureRow
				title="Reminders"
				description="Surface commitments at the moment they matter."
				emoji="⏰"
			/>
			<FeatureRow
				title="A steady rhythm"
				description="Show up each day without rebuilding the plan."
				emoji="🔁"
			/>
			<FeatureRow
				title="Works with Challenges"
				description="Routines give the structure, Challenges show the follow-through."
				emoji="🎯"
			/>

			<EmailButton href={href}>See how Pro works</EmailButton>
			<EmailCard title="Included in Krona Pro">
				{emailTokens.pricing.yearlyPitch} Pro also covers Notes, Performance,
				and Krona AI.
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

RoutinesAndRemindersEmail.PreviewProps = {
	firstName: 'Amine',
	workspaceUrl: 'https://www.getkrona.app/',
	ctaUrl: 'https://www.getkrona.app/subscribe',
	unsubscribeUrl: 'https://www.getkrona.app/email-preferences?token=preview',
	preferencesUrl: 'https://www.getkrona.app/email-preferences?token=preview',
} satisfies RoutinesAndRemindersEmailProps;

export default RoutinesAndRemindersEmail;
