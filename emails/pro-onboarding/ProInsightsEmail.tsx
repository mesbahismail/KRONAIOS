import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { FeatureRow } from '../components/FeatureRow';
import { bodyStyle, linkStyle, mutedStyle } from '../styles';
import { emailHeaderUrl, emailTokens } from '../tokens';

export type ProInsightsEmailProps = {
	firstName?: string;
	workspaceUrl?: string;
	ctaUrl?: string;
	unsubscribeUrl?: string;
	preferencesUrl?: string;
};

export function ProInsightsEmail({
	firstName = 'there',
	workspaceUrl = emailTokens.siteUrl,
	ctaUrl,
	unsubscribeUrl,
	preferencesUrl,
}: ProInsightsEmailProps) {
	const href = ctaUrl || workspaceUrl;
	return (
		<EmailLayout
			preview="Open Performance — see focus time, challenges, and where next week should change."
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
			headerImageUrl={emailHeaderUrl('pro.insights')}
			headerImageAlt="Performance insights in Krona"
			title="Open Performance. Adjust the week."
			beforeHeaderImage={
				<>
					<Text style={bodyStyle}>Hi {firstName},</Text>
					<Text style={bodyStyle}>
						You’re paying for clarity — use it. Performance turns sessions into
						decisions.
					</Text>
				</>
			}
		>
			<FeatureRow
				title="Focus totals"
				description="See how many hours actually went to deep work."
				emoji="⏱️"
			/>
			<FeatureRow
				title="Project breakdown"
				description="Spot which work ate the week."
				emoji="📁"
			/>
			<FeatureRow
				title="Challenge streaks"
				description="Work / rest / tasks — keep the streak honest."
				emoji="🎯"
			/>
			<FeatureRow
				title="One change rule"
				description="Pick one project or routine to fix tomorrow."
				emoji="🔧"
			/>

			<EmailButton href={href}>View your insights</EmailButton>
			<Text style={mutedStyle}>
				Or open{' '}
				<Link href={href} style={linkStyle}>
					{href}
				</Link>
			</Text>
		</EmailLayout>
	);
}

ProInsightsEmail.PreviewProps = {
	firstName: 'Amine',
	workspaceUrl: 'https://www.getkrona.app/',
	unsubscribeUrl: 'https://www.getkrona.app/email-preferences?token=preview',
	preferencesUrl: 'https://www.getkrona.app/email-preferences?token=preview',
} satisfies ProInsightsEmailProps;

export default ProInsightsEmail;
