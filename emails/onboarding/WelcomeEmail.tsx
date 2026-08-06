import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { EmailCard } from '../components/EmailCard';
import { bodyStyle, headingStyle, linkStyle, mutedStyle } from '../styles';
import { emailTokens } from '../tokens';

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
			preview="Welcome to Krona — open your workspace and take control of your time."
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
		>
			<Text style={headingStyle}>Welcome to Krona</Text>
			<Text style={bodyStyle}>Hi {firstName},</Text>
			<Text style={bodyStyle}>Your workspace is ready. Krona brings projects, focus time, routines, and progress into one calm place.</Text>
			<Text style={bodyStyle}>Start with one meaningful action today — create a project or open the timer.</Text>
			<EmailCard title="A good first step">Add a project for what matters this week, then track your first focus session.</EmailCard>

			<EmailButton href={href}>Open your workspace</EmailButton>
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
