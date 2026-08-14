import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { EmailCard } from '../components/EmailCard';
import { FeatureRow } from '../components/FeatureRow';
import { bodyStyle, linkStyle, mutedStyle } from '../styles';
import { emailHeaderUrl, emailTokens } from '../tokens';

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
	const href = ctaUrl || emailTokens.subscribeUrl || workspaceUrl;
	return (
		<EmailLayout
			preview="The last email in this series about Krona Pro."
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
			headerImageUrl={emailHeaderUrl('conversion.upgrade_final')}
			headerImageAlt="Calm focus with Krona"
			title="Last note about Krona Pro"
			beforeHeaderImage={
				<>
					<Text style={bodyStyle}>Hi {firstName},</Text>
					<Text style={bodyStyle}>
						This is the final email in this series, so I’ll keep it brief. If
						the free plan is serving you well, keep using it — nothing changes.
						If you want the full workspace, this is what Pro covers.
					</Text>
				</>
			}
		>
			<FeatureRow
				title="Notes"
				description="Writing kept beside the work it belongs to."
				emoji="📝"
			/>
			<FeatureRow
				title="Routines and reminders"
				description="Structure for how each day starts and ends."
				emoji="🔁"
			/>
			<FeatureRow
				title="Daily Challenges"
				description="Targets you can measure day to day."
				emoji="🎯"
			/>
			<FeatureRow
				title="Performance"
				description="Your real focus patterns over time."
				emoji="📊"
			/>
			<FeatureRow
				title="Krona AI"
				description="Help with planning and writing, in context."
				emoji="✨"
			/>

			<EmailButton href={href}>View plans</EmailButton>
			<EmailCard title="Pricing">
				{emailTokens.pricing.yearly} paid yearly, or{' '}
				{emailTokens.pricing.monthly} month to month. Both give you the same
				Krona, and you can switch or cancel whenever it suits you.
			</EmailCard>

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
	ctaUrl: 'https://www.getkrona.app/subscribe',
	unsubscribeUrl: 'https://www.getkrona.app/email-preferences?token=preview',
	preferencesUrl: 'https://www.getkrona.app/email-preferences?token=preview',
} satisfies UpgradeFinalEmailProps;

export default UpgradeFinalEmail;
