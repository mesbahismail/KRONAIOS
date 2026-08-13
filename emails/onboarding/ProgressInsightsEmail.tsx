import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { EmailCard } from '../components/EmailCard';
import { FeatureRow } from '../components/FeatureRow';
import { bodyStyle, headingStyle, linkStyle, mutedStyle } from '../styles';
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
			preview="See the truth in your hours — Performance, Challenges & AI on Krona Pro. Yearly saves 30%."
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
			headerImageUrl={emailHeaderUrl('onboarding.progress')}
			headerImageAlt="Performance insights in Krona"
		>
			<Text style={headingStyle}>Guessing your week is expensive</Text>
			<Text style={bodyStyle}>Hi {firstName},</Text>
			<Text style={bodyStyle}>
				Performance shows where your focus actually went. Pair it with Challenges and AI — that’s the Pro loop that improves next week, not just this one.
			</Text>

			<FeatureRow title="Focus time insights" description="See patterns across days and projects." emoji="📊" />
			<FeatureRow title="Daily Challenges" description="Work, rest, and task targets with a clear score." emoji="🎯" />
			<FeatureRow title="Consistency signals" description="Spot the days you slipped — and the ones that worked." emoji="📈" />
			<FeatureRow title="Krona AI" description="Turn insights into a concrete plan for tomorrow." emoji="✨" />

			<EmailCard title={`Go Pro — Yearly ${emailTokens.pricing.yearly}`}>
				{emailTokens.pricing.yearlyPitch} Monthly is {emailTokens.pricing.monthly} if you prefer. Full stack either way.
			</EmailCard>

			<EmailButton href={href}>⚡ Unlock Performance with Pro</EmailButton>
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
