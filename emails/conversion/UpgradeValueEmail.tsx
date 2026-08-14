import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { EmailCard } from '../components/EmailCard';
import { FeatureRow } from '../components/FeatureRow';
import { bodyStyle, linkStyle, mutedStyle } from '../styles';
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
			preview="Notes, Routines, Challenges, Performance and AI — what Krona Pro adds."
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
			headerImageUrl={emailHeaderUrl('conversion.upgrade_value')}
			headerImageAlt="Krona Pro workspace"
			title="What Krona Pro adds"
			beforeHeaderImage={
				<>
					<Text style={bodyStyle}>Hi {firstName},</Text>
					<Text style={bodyStyle}>
						Free Krona covers the basics of planning and focus. Pro opens the
						rest of the same workspace — the parts that help you keep a rhythm
						over weeks rather than days.
					</Text>
				</>
			}
		>
			<FeatureRow
				title="Unlimited notes"
				description="Ideas, plans, and meeting notes stored beside your work."
				emoji="📝"
			/>
			<FeatureRow
				title="Routines"
				description="Define how your mornings and evenings run, then repeat them."
				emoji="🔁"
			/>
			<FeatureRow
				title="Daily Challenges"
				description="Goals for work, rest, and tasks that are easy to check."
				emoji="🎯"
			/>
			<FeatureRow
				title="Performance insights"
				description="Where your hours went, and what to adjust next week."
				emoji="📈"
			/>
			<FeatureRow
				title="Reminders"
				description="Timely nudges for the commitments you don’t want to miss."
				emoji="⏰"
			/>
			<FeatureRow
				title="Krona AI"
				description="Plan tasks and refine notes without leaving the app."
				emoji="✨"
			/>

			<EmailButton href={href}>View Krona Pro</EmailButton>
			<EmailCard title="Monthly or yearly">
				{emailTokens.pricing.yearlyPitch} Monthly is{' '}
				{emailTokens.pricing.monthly} if you’d rather keep it flexible. Same
				features on both, cancel whenever you like.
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

UpgradeValueEmail.PreviewProps = {
	firstName: 'Amine',
	workspaceUrl: 'https://www.getkrona.app/',
	ctaUrl: 'https://www.getkrona.app/subscribe',
	unsubscribeUrl: 'https://www.getkrona.app/email-preferences?token=preview',
	preferencesUrl: 'https://www.getkrona.app/email-preferences?token=preview',
} satisfies UpgradeValueEmailProps;

export default UpgradeValueEmail;
