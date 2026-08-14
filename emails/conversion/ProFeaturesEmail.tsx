import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { EmailCard } from '../components/EmailCard';
import { FeatureRow } from '../components/FeatureRow';
import { bodyStyle, linkStyle, mutedStyle } from '../styles';
import { emailHeaderUrl, emailTokens } from '../tokens';

export type ProFeaturesEmailProps = {
	firstName?: string;
	workspaceUrl?: string;
	ctaUrl?: string;
	unsubscribeUrl?: string;
	preferencesUrl?: string;
};

export function ProFeaturesEmail({
	firstName = 'there',
	workspaceUrl = emailTokens.siteUrl,
	ctaUrl,
	unsubscribeUrl,
	preferencesUrl,
}: ProFeaturesEmailProps) {
	const href = ctaUrl || emailTokens.subscribeUrl || workspaceUrl;
	return (
		<EmailLayout
			preview="Everything Krona Pro includes, and what it costs."
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
			headerImageUrl={emailHeaderUrl('conversion.pro_features')}
			headerImageAlt="Challenges in Krona"
			title="What Krona Pro includes"
			beforeHeaderImage={
				<>
					<Text style={bodyStyle}>Hi {firstName},</Text>
					<Text style={bodyStyle}>
						So you can judge it properly, here is the complete list of what Pro
						adds to the workspace you already use.
					</Text>
				</>
			}
		>
			<FeatureRow
				title="Projects and tasks"
				description="Structure for real workloads, not just a to-do list."
				emoji="📁"
			/>
			<FeatureRow
				title="Focus timer"
				description="Pomodoro or Work Free, with sessions tied to the task you’re on."
				emoji="⏱️"
			/>
			<FeatureRow
				title="Notes"
				description="Write and keep context beside the work it belongs to."
				emoji="📝"
			/>
			<FeatureRow
				title="Routines and reminders"
				description="Set the shape of your day once and let it repeat."
				emoji="🔁"
			/>
			<FeatureRow
				title="Daily Challenges"
				description="Targets for work, rest, and tasks you can measure against."
				emoji="🎯"
			/>
			<FeatureRow
				title="Performance"
				description="An honest weekly view of where your focus went."
				emoji="📊"
			/>
			<FeatureRow
				title="Krona AI"
				description="Draft tasks, refine notes, and plan the next step in context."
				emoji="✨"
			/>

			<EmailButton href={href}>See plans</EmailButton>
			<EmailCard title="Pricing">
				Monthly is {emailTokens.pricing.monthly}. Yearly is{' '}
				{emailTokens.pricing.yearly}, which comes to{' '}
				{emailTokens.pricing.yearlyPerMonth}. Both plans include every feature
				above, and you can change or cancel your plan at any time.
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

ProFeaturesEmail.PreviewProps = {
	firstName: 'Amine',
	workspaceUrl: 'https://www.getkrona.app/',
	ctaUrl: 'https://www.getkrona.app/subscribe',
	unsubscribeUrl: 'https://www.getkrona.app/email-preferences?token=preview',
	preferencesUrl: 'https://www.getkrona.app/email-preferences?token=preview',
} satisfies ProFeaturesEmailProps;

export default ProFeaturesEmail;
