import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { bodyStyle, headingStyle, linkStyle, mutedStyle } from '../styles';
import { emailTokens } from '../tokens';

export type UpgradeFinalEmailProps = {
	firstName?: string;
	workspaceUrl?: string;
	ctaUrl?: string;
	unsubscribeUrl?: string;
	preferencesUrl?: string;
};

export function UpgradeFinalEmail({
	firstName = 'there',
	workspaceUrl = emailTokens.siteUrl,
	ctaUrl,
	unsubscribeUrl,
	preferencesUrl,
}: UpgradeFinalEmailProps) {
	const href = ctaUrl || workspaceUrl;
	return (
		<EmailLayout
			preview="A final note on unlocking Krona Pro — only if it’s useful for you."
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
		>
			<Text style={headingStyle}>One last note on Pro</Text>
			<Text style={bodyStyle}>Hi {firstName},</Text>
			<Text style={bodyStyle}>This is the last message in this series. If Krona already helps you stay organized and focused, Pro simply extends that foundation.</Text>
			<Text style={bodyStyle}>Whenever you’re ready, you can unlock Notes, Routines, Challenges, Performance, and AI in one place.</Text>


			<EmailButton href={href}>Unlock Krona Pro</EmailButton>
			<Text style={mutedStyle}>
				Or open{' '}
				<Link href={href} style={linkStyle}>
					{href}
				</Link>
			</Text>
		</EmailLayout>
	);
}

UpgradeFinalEmail.PreviewProps = {
	firstName: 'Amine',
	workspaceUrl: 'https://www.getkrona.app/',
	unsubscribeUrl: 'https://www.getkrona.app/email-preferences?token=preview',
	preferencesUrl: 'https://www.getkrona.app/email-preferences?token=preview',
} satisfies UpgradeFinalEmailProps;

export default UpgradeFinalEmail;
