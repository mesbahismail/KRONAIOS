import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { EmailCard } from '../components/EmailCard';
import { bodyStyle, headingStyle, linkStyle, mutedStyle } from '../styles';
import { emailHeaderUrl } from '../tokens';

export type ResetPasswordEmailProps = {
	firstName?: string;
	actionUrl?: string;
	expiresIn?: string;
};

export function ResetPasswordEmail({
	firstName = 'there',
	actionUrl = 'https://www.getkrona.app/auth/callback',
	expiresIn = '1 hour',
}: ResetPasswordEmailProps) {
	return (
		<EmailLayout
			preview="Reset your Krona password."
			headerImageUrl={emailHeaderUrl('auth.reset_password')}
			headerImageAlt="Calm focus with Krona"
		>
			<Text style={headingStyle}>Reset your password</Text>
			<Text style={bodyStyle}>Hi {firstName},</Text>
			<Text style={bodyStyle}>We received a request to reset the password for your Krona account.</Text>
			<Text style={bodyStyle}>Use the button below to choose a new password. If you did not ask for this, you can ignore this message.</Text>
			<EmailButton href={actionUrl}>Reset password</EmailButton>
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

ResetPasswordEmail.PreviewProps = {
	firstName: 'Amine',
	actionUrl: 'https://www.getkrona.app/auth/callback?token=preview',
	expiresIn: '1 hour',
} satisfies ResetPasswordEmailProps;

export default ResetPasswordEmail;
