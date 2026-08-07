import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { EmailCard } from '../components/EmailCard';
import { bodyStyle, headingStyle, linkStyle, mutedStyle } from '../styles';
import { emailHeaderUrl } from '../tokens';

export type MagicLinkEmailProps = {
	firstName?: string;
	actionUrl?: string;
	expiresIn?: string;
};

export function MagicLinkEmail({
	firstName = 'there',
	actionUrl = 'https://www.getkrona.app/auth/callback',
	expiresIn = '1 hour',
}: MagicLinkEmailProps) {
	return (
		<EmailLayout
			preview="Your secure sign-in link for Krona."
			headerImageUrl={emailHeaderUrl('auth.magic_link')}
			headerImageAlt="Krona workspace"
		>
			<Text style={headingStyle}>Sign in to Krona</Text>
			<Text style={bodyStyle}>Hi {firstName},</Text>
			<Text style={bodyStyle}>Use this secure link to sign in without a password.</Text>
			<Text style={bodyStyle}>For your security, this link works once and expires soon.</Text>
			<EmailButton href={actionUrl}>Sign in to Krona</EmailButton>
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

MagicLinkEmail.PreviewProps = {
	firstName: 'Amine',
	actionUrl: 'https://www.getkrona.app/auth/callback?token=preview',
	expiresIn: '1 hour',
} satisfies MagicLinkEmailProps;

export default MagicLinkEmail;
