import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { EmailCard } from '../components/EmailCard';
import { FeatureRow } from '../components/FeatureRow';
import { bodyStyle, linkStyle, mutedStyle } from '../styles';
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
			preview="A few parts of Krona you haven’t opened yet."
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
			headerImageUrl={emailHeaderUrl('conversion.free_reminder')}
			headerImageAlt="Time management with Krona"
			title="The parts of Krona you haven’t used yet"
			beforeHeaderImage={
				<>
					<Text style={bodyStyle}>Hi {firstName},</Text>
					<Text style={bodyStyle}>
						You’ve been working in Krona on the free plan. A few of the features
						designed to hold a week together are on Pro, so here’s a short look
						at them.
					</Text>
				</>
			}
		>
			<FeatureRow
				title="Notes"
				description="Write in the same place you plan, instead of a second app."
				emoji="📝"
			/>
			<FeatureRow
				title="Routines and reminders"
				description="A day that runs on structure rather than memory."
				emoji="🔁"
			/>
			<FeatureRow
				title="Daily Challenges"
				description="Clear targets for work, rest, and tasks."
				emoji="🎯"
			/>
			<FeatureRow
				title="Performance and AI"
				description="Understand your hours, then plan the next ones."
				emoji="📈"
			/>

			<EmailButton href={href}>Explore Krona Pro</EmailButton>
			<EmailCard title="If you decide to upgrade">
				{emailTokens.pricing.yearlyPitch} Monthly is{' '}
				{emailTokens.pricing.monthly}. Your data stays exactly as it is, and you
				can cancel at any point.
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

TrialOrFreeReminderEmail.PreviewProps = {
	firstName: 'Amine',
	workspaceUrl: 'https://www.getkrona.app/',
	ctaUrl: 'https://www.getkrona.app/subscribe',
	unsubscribeUrl: 'https://www.getkrona.app/email-preferences?token=preview',
	preferencesUrl: 'https://www.getkrona.app/email-preferences?token=preview',
} satisfies TrialOrFreeReminderEmailProps;

export default TrialOrFreeReminderEmail;
