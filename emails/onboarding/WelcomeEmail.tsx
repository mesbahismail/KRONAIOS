import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { FeatureRow } from '../components/FeatureRow';
import { bodyStyle, linkStyle, mutedStyle } from '../styles';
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
			title="Welcome to Krona"
			beforeHeaderImage={
				<>
					<Text style={bodyStyle}>Hi {firstName},</Text>
					<Text style={bodyStyle}>
						Krona is a workspace for projects, focus time, and following through
						on them. The setup below takes a few minutes and is enough to see
						how it works with your own work in it.
					</Text>
					<EmailButton href={href}>Open Krona</EmailButton>
				</>
			}
		>
			<FeatureRow
				title="Create a project"
				description="Give this week’s work a clear home."
				emoji="📁"
			/>
			<FeatureRow
				title="Add tasks"
				description="Break the project into steps you can finish."
				emoji="✅"
			/>
			<FeatureRow
				title="Start the timer"
				description="Pomodoro or Work Free, whichever suits the task."
				emoji="⏱️"
			/>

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
