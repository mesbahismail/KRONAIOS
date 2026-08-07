import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { EmailCard } from '../components/EmailCard';
import { FeatureRow } from '../components/FeatureRow';
import { bodyStyle, headingStyle, linkStyle, mutedStyle } from '../styles';
import { emailHeaderUrl, emailTokens } from '../tokens';

export type ProSuccessEmailProps = {
	firstName?: string;
	workspaceUrl?: string;
	ctaUrl?: string;
	unsubscribeUrl?: string;
	preferencesUrl?: string;
};

export function ProSuccessEmail({
	firstName = 'there',
	workspaceUrl = emailTokens.siteUrl,
	ctaUrl,
	unsubscribeUrl,
	preferencesUrl,
}: ProSuccessEmailProps) {
	const href = ctaUrl || workspaceUrl;
	return (
		<EmailLayout
			preview="Make Pro your default week — projects, timer, routines, insights, AI. Reply if you need help."
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
			headerImageUrl={emailHeaderUrl('pro.success')}
			headerImageAlt="Challenges in Krona"
		>
			<Text style={headingStyle}>Make Pro your default week</Text>
			<Text style={bodyStyle}>Hi {firstName},</Text>
			<Text style={bodyStyle}>
				A strong Pro week is simple and repeatable. Run this loop and Krona pays for itself.
			</Text>

			<FeatureRow title="Projects + tasks" description="One clear home for the work that matters." emoji="📁" />
			<FeatureRow title="Focus timer" description="Sessions attached to real tasks." emoji="⏱️" />
			<FeatureRow title="Routines + Challenges" description="Daily rhythm with measurable wins." emoji="🔁" />
			<FeatureRow title="Performance" description="Review the week, then adjust one thing." emoji="📊" />
			<FeatureRow title="Krona AI" description="Speed up planning and writing when you’re stuck." emoji="✨" />

			<EmailCard title="On monthly billing?">
				Switching to Yearly saves 20% ({emailTokens.pricing.yearly}). Manage billing anytime in Settings — or reply here if you want help.
			</EmailCard>

			<EmailButton href={href}>Continue in Krona</EmailButton>
			<Text style={mutedStyle}>
				Or open{' '}
				<Link href={href} style={linkStyle}>
					{href}
				</Link>
			</Text>
		</EmailLayout>
	);
}

ProSuccessEmail.PreviewProps = {
	firstName: 'Amine',
	workspaceUrl: 'https://www.getkrona.app/',
	unsubscribeUrl: 'https://www.getkrona.app/email-preferences?token=preview',
	preferencesUrl: 'https://www.getkrona.app/email-preferences?token=preview',
} satisfies ProSuccessEmailProps;

export default ProSuccessEmail;
