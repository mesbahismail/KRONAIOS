import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { bodyStyle, headingStyle, linkStyle, mutedStyle } from '../styles';
import { emailTokens } from '../tokens';

export type ProAiAssistantEmailProps = {
	firstName?: string;
	workspaceUrl?: string;
	ctaUrl?: string;
	unsubscribeUrl?: string;
	preferencesUrl?: string;
};

export function ProAiAssistantEmail({
	firstName = 'there',
	workspaceUrl = emailTokens.siteUrl,
	ctaUrl,
	unsubscribeUrl,
	preferencesUrl,
}: ProAiAssistantEmailProps) {
	const href = ctaUrl || workspaceUrl;
	return (
		<EmailLayout
			preview="Try Krona AI — plan, refine, and move faster inside your workspace."
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
		>
			<Text style={headingStyle}>Meet Krona AI</Text>
			<Text style={bodyStyle}>Hi {firstName},</Text>
			<Text style={bodyStyle}>Your Pro plan includes Krona AI to help create tasks, refine notes, and navigate your workspace with less friction.</Text>
			<Text style={bodyStyle}>Open chat and ask for something practical — like planning tomorrow or rewriting a note.</Text>


			<EmailButton href={href}>Try the AI assistant</EmailButton>
			<Text style={mutedStyle}>
				Or open{' '}
				<Link href={href} style={linkStyle}>
					{href}
				</Link>
			</Text>
		</EmailLayout>
	);
}

ProAiAssistantEmail.PreviewProps = {
	firstName: 'Amine',
	workspaceUrl: 'https://www.getkrona.app/',
	unsubscribeUrl: 'https://www.getkrona.app/email-preferences?token=preview',
	preferencesUrl: 'https://www.getkrona.app/email-preferences?token=preview',
} satisfies ProAiAssistantEmailProps;

export default ProAiAssistantEmail;
