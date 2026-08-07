import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { FeatureRow } from '../components/FeatureRow';
import { bodyStyle, headingStyle, linkStyle, mutedStyle } from '../styles';
import { emailHeaderUrl, emailTokens } from '../tokens';

export type WelcomeEmailProps = {
	firstName?: string;
	workspaceUrl?: string;
	ctaUrl?: string;
	unsubscribeUrl?: string;
	preferencesUrl?: string;
};

export function WelcomeEmail({
	firstName = 'there',
	workspaceUrl = emailTokens.siteUrl,
	ctaUrl,
	unsubscribeUrl,
	preferencesUrl,
}: WelcomeEmailProps) {
	const href = ctaUrl || workspaceUrl;
	return (
		<EmailLayout
			preview="Your Krona workspace is ready — start a project and run your first focus session."
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
			headerImageUrl={emailHeaderUrl('onboarding.welcome')}
			headerImageAlt="Krona on desktop and mobile"
		>
			<Text style={headingStyle}>You’re in. Start building today.</Text>
			<Text style={bodyStyle}>Hi {firstName},</Text>
			<Text style={bodyStyle}>
				Krona is your workspace for projects, focus time, and follow-through. Open it and do one real thing in the next 5 minutes.
			</Text>

			<FeatureRow title="Create a project" description="Give this week’s work a clear home." emoji="📁" />
			<FeatureRow title="Add tasks" description="Break the project into moves you can finish." emoji="✅" />
			<FeatureRow title="Start the timer" description="Pomodoro or Work Free — make the first session count." emoji="⏱️" />

			<EmailButton href={href}>Open Krona</EmailButton>
			<Text style={mutedStyle}>
				Or open{' '}
				<Link href={href} style={linkStyle}>
					{href}
				</Link>
			</Text>
		</EmailLayout>
	);
}

WelcomeEmail.PreviewProps = {
	firstName: 'Amine',
	workspaceUrl: 'https://www.getkrona.app/',
	unsubscribeUrl: 'https://www.getkrona.app/email-preferences?token=preview',
	preferencesUrl: 'https://www.getkrona.app/email-preferences?token=preview',
} satisfies WelcomeEmailProps;

export default WelcomeEmail;
