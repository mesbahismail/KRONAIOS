import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { EmailCard } from '../components/EmailCard';
import { bodyStyle, headingStyle, linkStyle, mutedStyle } from '../styles';
import { emailHeaderUrl } from '../tokens';

export type ConfirmRegistrationEmailProps = {
	firstName?: string;
	actionUrl?: string;
	expiresIn?: string;
};

export function ConfirmRegistrationEmail({
	firstName = 'there',
	actionUrl = 'https://www.getkrona.app/auth/callback',
	expiresIn = '1 hour',
}: ConfirmRegistrationEmailProps) {
	return (
		<EmailLayout
			preview="Confirm your Krona account to get started."
			headerImageUrl={emailHeaderUrl('auth.confirm_registration')}
			headerImageAlt="Krona on desktop and mobile"
		>
			<Text style={headingStyle}>Confirm your email</Text>
			<Text style={bodyStyle}>Hi {firstName},</Text>
			<Text style={bodyStyle}>Welcome to Krona — your workspace for staying organized, focused, and getting more done.</Text>
			<Text style={bodyStyle}>Confirm your email address to finish setting up your account.</Text>
			<EmailButton href={actionUrl}>Confirm email</EmailButton>
			<EmailCard title="Security tip">
				If you did not request this, you can safely ignore this email. Your account stays secure.
			</EmailCard>
			<Text style={mutedStyle}>
				Button not working? Paste this link into your browser:
				<br />
				<Link href={actionUrl} style={linkStyle}>
					{actionUrl}
				</Link>
				<br />
				This link expires in {expiresIn}.
			</Text>
		</EmailLayout>
	);
}

ConfirmRegistrationEmail.PreviewProps = {
	firstName: 'Amine',
	actionUrl: 'https://www.getkrona.app/auth/callback?token=preview',
	expiresIn: '1 hour',
} satisfies ConfirmRegistrationEmailProps;

export default ConfirmRegistrationEmail;
