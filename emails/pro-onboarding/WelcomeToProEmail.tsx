import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { FeatureRow } from '../components/FeatureRow';
import { bodyStyle, linkStyle, mutedStyle } from '../styles';
import { emailHeaderUrl, emailTokens } from '../tokens';

export type WelcomeToProEmailProps = {
	firstName?: string;
	workspaceUrl?: string;
	ctaUrl?: string;
	unsubscribeUrl?: string;
	preferencesUrl?: string;
};

export function WelcomeToProEmail({
	firstName = 'there',
	workspaceUrl = emailTokens.siteUrl,
	ctaUrl,
	unsubscribeUrl,
	preferencesUrl,
}: WelcomeToProEmailProps) {
	const href = ctaUrl || workspaceUrl;
	return (
		<EmailLayout
			preview="Your Krona Pro features are active — here’s what’s now available."
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
			headerImageUrl={emailHeaderUrl('pro.welcome')}
			headerImageAlt="Krona Pro workspace"
			title="Welcome to Krona Pro"
			beforeHeaderImage={
				<>
					<Text style={bodyStyle}>Hi {firstName},</Text>
					<Text style={bodyStyle}>
						Thank you for upgrading. Everything below is now available in your
						workspace. Picking one to set up today is usually the easiest way
						in.
					</Text>
				</>
			}
		>
			<FeatureRow
				title="Notes"
				description="Keep the plan next to the work."
				emoji="📝"
			/>
			<FeatureRow
				title="Routines and reminders"
				description="Give your day a shape that repeats."
				emoji="🔁"
			/>
			<FeatureRow
				title="Daily Challenges"
				description="Set today’s work / rest / task targets."
				emoji="🎯"
			/>
			<FeatureRow
				title="Performance"
				description="Open insights and see your real hours."
				emoji="📊"
			/>
			<FeatureRow
				title="Krona AI"
				description="Ask for a plan, a rewrite, or the next three tasks."
				emoji="✨"
			/>

			<EmailButton href={href}>Open Krona Pro</EmailButton>
			<Text style={mutedStyle}>
				Or open{' '}
				<Link href={href} style={linkStyle}>
					{href}
				</Link>
			</Text>
		</EmailLayout>
	);
}

WelcomeToProEmail.PreviewProps = {
	firstName: 'Amine',
	workspaceUrl: 'https://www.getkrona.app/',
	unsubscribeUrl: 'https://www.getkrona.app/email-preferences?token=preview',
	preferencesUrl: 'https://www.getkrona.app/email-preferences?token=preview',
} satisfies WelcomeToProEmailProps;

export default WelcomeToProEmail;
