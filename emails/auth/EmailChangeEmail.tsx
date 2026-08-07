import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { EmailCard } from '../components/EmailCard';
import { bodyStyle, headingStyle, linkStyle, mutedStyle } from '../styles';
import { emailHeaderUrl } from '../tokens';

export type EmailChangeEmailProps = {
	firstName?: string;
	actionUrl?: string;
	expiresIn?: string;
};

export function EmailChangeEmail({
	firstName = 'there',
	actionUrl = 'https://www.getkrona.app/auth/callback',
	expiresIn = '1 hour',
}: EmailChangeEmailProps) {
	return (
		<EmailLayout
			preview="Confirm your new email address for Krona."
			headerImageUrl={emailHeaderUrl('auth.email_change')}
			headerImageAlt="Calm focus with Krona"
		>
			<Text style={headingStyle}>Confirm your new email</Text>
			<Text style={bodyStyle}>Hi {firstName},</Text>
			<Text style={bodyStyle}>You asked to update the email address on your Krona account.</Text>
			<Text style={bodyStyle}>Confirm the change with the button below. Until then, your current email remains active.</Text>
			<EmailButton href={actionUrl}>Confirm new email</EmailButton>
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

EmailChangeEmail.PreviewProps = {
	firstName: 'Amine',
	actionUrl: 'https://www.getkrona.app/auth/callback?token=preview',
	expiresIn: '1 hour',
} satisfies EmailChangeEmailProps;

export default EmailChangeEmail;
