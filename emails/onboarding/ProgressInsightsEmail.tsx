import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { EmailCard } from '../components/EmailCard';
import { FeatureRow } from '../components/FeatureRow';
import { bodyStyle, linkStyle, mutedStyle } from '../styles';
import { emailHeaderUrl, emailTokens } from '../tokens';

export type ProgressInsightsEmailProps = {
	firstName?: string;
	workspaceUrl?: string;
	ctaUrl?: string;
	unsubscribeUrl?: string;
	preferencesUrl?: string;
};

export function ProgressInsightsEmail({
	firstName = 'there',
	workspaceUrl = emailTokens.siteUrl,
	ctaUrl,
	unsubscribeUrl,
	preferencesUrl,
}: ProgressInsightsEmailProps) {
	const href = ctaUrl || emailTokens.subscribeUrl || workspaceUrl;
	return (
		<EmailLayout
			preview="Performance, Challenges, and AI — seeing where your hours go."
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
			headerImageUrl={emailHeaderUrl('onboarding.progress')}
			headerImageAlt="Performance insights in Krona"
			title="Seeing where your week actually went"
			beforeHeaderImage={
				<>
					<Text style={bodyStyle}>Hi {firstName},</Text>
					<Text style={bodyStyle}>
						Most weeks feel busier than the record shows. Performance gives you
						that record: focus time, patterns, and the days that worked. Read
						alongside Challenges and Krona AI, it’s enough to plan a better
						week.
					</Text>
				</>
			}
		>
			<FeatureRow
				title="Focus time insights"
				description="Patterns across your days and projects."
				emoji="📊"
			/>
			<FeatureRow
				title="Daily Challenges"
				description="Targets for work, rest, and tasks with a clear score."
				emoji="🎯"
			/>
			<FeatureRow
				title="Consistency signals"
				description="The days you slipped, and the ones that held."
				emoji="📈"
			/>
			<FeatureRow
				title="Krona AI"
				description="Turn what you see into a plan for tomorrow."
				emoji="✨"
			/>

			<EmailButton href={href}>See how Pro works</EmailButton>
			<EmailCard title="Part of Krona Pro">
				{emailTokens.pricing.yearlyPitch} Monthly is{' '}
				{emailTokens.pricing.monthly} if you prefer. Every Pro feature is
				included on both.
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

ProgressInsightsEmail.PreviewProps = {
	firstName: 'Amine',
	workspaceUrl: 'https://www.getkrona.app/',
	ctaUrl: 'https://www.getkrona.app/subscribe',
	unsubscribeUrl: 'https://www.getkrona.app/email-preferences?token=preview',
	preferencesUrl: 'https://www.getkrona.app/email-preferences?token=preview',
} satisfies ProgressInsightsEmailProps;

export default ProgressInsightsEmail;
