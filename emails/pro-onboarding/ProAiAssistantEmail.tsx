import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { FeatureRow } from '../components/FeatureRow';
import { bodyStyle, linkStyle, mutedStyle } from '../styles';
import { emailHeaderUrl, emailTokens } from '../tokens';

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
			preview="Krona AI is included in Pro — plan tasks, rewrite notes, move faster. Try it today."
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
			headerImageUrl={emailHeaderUrl('pro.ai')}
			headerImageAlt="Krona AI assistant"
			title="Use Krona AI today"
			beforeHeaderImage={
				<>
					<Text style={bodyStyle}>Hi {firstName},</Text>
					<Text style={bodyStyle}>
						AI is part of what you already paid for. Open chat and give it a
						real job — not a demo prompt.
					</Text>
				</>
			}
		>
			<FeatureRow
				title="Plan tomorrow"
				description="“Break this project into 5 tasks for tomorrow.”"
				emoji="📅"
			/>
			<FeatureRow
				title="Rewrite a note"
				description="Tighten messy notes into something you can act on."
				emoji="✍️"
			/>
			<FeatureRow
				title="Unstick a project"
				description="Ask for the next concrete move when you’re blocked."
				emoji="🧭"
			/>
			<FeatureRow
				title="Stay in Krona"
				description="No tab-hopping — AI sits inside your workspace."
				emoji="⚡"
			/>

			<EmailButton href={href}>Try Krona AI</EmailButton>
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
