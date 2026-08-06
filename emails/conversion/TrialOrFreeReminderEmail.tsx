import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { bodyStyle, headingStyle, linkStyle, mutedStyle } from '../styles';
import { emailTokens } from '../tokens';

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
	const href = ctaUrl || workspaceUrl;
	return (
		<EmailLayout
			preview="A calm reminder: Pro is ready when you are."
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
		>
			<Text style={headingStyle}>When you’re ready to go further</Text>
			<Text style={bodyStyle}>Hi {firstName},</Text>
			<Text style={bodyStyle}>No pressure — just a reminder that Krona Pro is there when your work needs more depth.</Text>
			<Text style={bodyStyle}>Upgrade once, keep your data, and unlock the rest of the workspace.</Text>


			<EmailButton href={href}>Upgrade to Pro</EmailButton>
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
	unsubscribeUrl: 'https://www.getkrona.app/email-preferences?token=preview',
	preferencesUrl: 'https://www.getkrona.app/email-preferences?token=preview',
} satisfies TrialOrFreeReminderEmailProps;

export default TrialOrFreeReminderEmail;
