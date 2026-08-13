import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { EmailCard } from '../components/EmailCard';
import { FeatureRow } from '../components/FeatureRow';
import { bodyStyle, headingStyle, linkStyle, mutedStyle } from '../styles';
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
			preview="Krona Pro checklist: Notes, Routines, Challenges, Performance, AI — yearly saves 30%."
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
			headerImageUrl={emailHeaderUrl('conversion.pro_features')}
			headerImageAlt="Challenges in Krona"
		>
			<Text style={headingStyle}>Everything locked behind Pro</Text>
			<Text style={bodyStyle}>Hi {firstName},</Text>
			<Text style={bodyStyle}>
				Here’s exactly what you get the moment you upgrade — no fluff, just the tools that make Krona pay for itself.
			</Text>

			<FeatureRow title="Projects + tasks that scale" description="Organize real workloads without losing track." emoji="📁" />
			<FeatureRow title="Focus timer" description="Pomodoro or Work Free — sessions that count toward progress." emoji="⏱️" />
			<FeatureRow title="Notes" description="Write and keep context next to the work." emoji="📝" />
			<FeatureRow title="Routines & reminders" description="Automate consistency instead of relying on willpower." emoji="🔁" />
			<FeatureRow title="Daily Challenges" description="Hit work, rest, and task targets every day." emoji="🎯" />
			<FeatureRow title="Performance" description="Weekly truth about focus time and follow-through." emoji="📊" />
			<FeatureRow title="Krona AI" description="Create tasks, refine notes, plan the next move faster." emoji="✨" />

			<EmailCard title="Price that makes sense">
				Monthly: {emailTokens.pricing.monthly}. Yearly: {emailTokens.pricing.yearly} ({emailTokens.pricing.yearlyBadge}) —{' '}
				{emailTokens.pricing.yearlyPerMonth}. Most people who use Krona daily pick yearly.
			</EmailCard>

			<EmailButton href={href}>⚡ Get Krona Pro — pick Yearly</EmailButton>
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
