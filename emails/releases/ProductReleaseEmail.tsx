import * as React from 'react';
import { Img, Link, Text } from '@react-email/components';
import { EmailLayout, emailContentWidth } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { EmailCard } from '../components/EmailCard';
import { FeatureRow } from '../components/FeatureRow';
import { bodyStyle, linkStyle, mutedStyle } from '../styles';
import { emailHeaderUrl, emailTokens } from '../tokens';

export type ProductReleaseEmailProps = {
	firstName?: string;
	releaseTitle?: string;
	previewText?: string;
	introduction?: string;
	featureImageUrl?: string;
	featureName?: string;
	featureDescription?: string;
	benefits?: string[];
	ctaLabel?: string;
	ctaUrl?: string;
	secondaryFeatureName?: string;
	secondaryFeatureDescription?: string;
	releaseNotesUrl?: string;
	unsubscribeUrl?: string;
	preferencesUrl?: string;
};

export function ProductReleaseEmail({
	firstName = 'there',
	releaseTitle = 'What’s new in Krona',
	previewText = 'A focused update to help you stay organized and get more done.',
	introduction = 'We shipped an improvement designed to make Krona calmer and more useful in daily work.',
	featureImageUrl,
	featureName = 'New capability',
	featureDescription = 'A clearer way to manage your time inside Krona.',
	benefits = [
		'Less friction in your daily workflow',
		'Clearer progress at a glance',
		'The same calm Krona experience you already trust',
	],
	ctaLabel = 'See it in Krona',
	ctaUrl = emailTokens.siteUrl,
	secondaryFeatureName,
	secondaryFeatureDescription,
	releaseNotesUrl,
	unsubscribeUrl,
	preferencesUrl,
}: ProductReleaseEmailProps) {
	return (
		<EmailLayout
			preview={previewText}
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
			headerImageUrl={emailHeaderUrl('release.product')}
			headerImageAlt="What’s new in Krona"
			title={releaseTitle}
			beforeHeaderImage={
				<>
					<Text style={bodyStyle}>Hi {firstName},</Text>
					<Text style={bodyStyle}>{introduction}</Text>
				</>
			}
		>
			{featureImageUrl ? (
				<Img
					src={featureImageUrl}
					alt={featureName}
					width={emailContentWidth}
					style={{
						width: '100%',
						maxWidth: emailContentWidth,
						borderRadius: 12,
						margin: '8px 0 16px',
						border: `1px solid ${emailTokens.colors.border}`,
					}}
				/>
			) : null}
			<EmailCard title={featureName}>{featureDescription}</EmailCard>
			{benefits.map((benefit) => (
				<FeatureRow key={benefit} title={benefit} description="" emoji="✓" />
			))}
			{secondaryFeatureName && secondaryFeatureDescription ? (
				<EmailCard title={secondaryFeatureName}>
					{secondaryFeatureDescription}
				</EmailCard>
			) : null}
			<EmailButton href={ctaUrl}>{ctaLabel}</EmailButton>
			{releaseNotesUrl ? (
				<Text style={mutedStyle}>
					Full notes:{' '}
					<Link href={releaseNotesUrl} style={linkStyle}>
						{releaseNotesUrl}
					</Link>
				</Text>
			) : null}
		</EmailLayout>
	);
}

ProductReleaseEmail.PreviewProps = {
	firstName: 'Amine',
	releaseTitle: 'Work Free timer + rest goals',
	previewText: 'Track flexible work sessions and protect rest time.',
	introduction:
		'This release helps you count real work and rest hours — without forcing a fixed Pomodoro length.',
	featureName: 'Work Free timer',
	featureDescription:
		'Count up while you work, switch to rest when you need it, and keep daily totals honest.',
	benefits: [
		'Flexible sessions that match real work',
		'Separate rest goals in Daily Challenges',
		'Smoother dashboard load after focusing',
	],
	ctaLabel: 'Open Krona',
	ctaUrl: 'https://www.getkrona.app/',
	unsubscribeUrl: 'https://www.getkrona.app/email-preferences?token=preview',
	preferencesUrl: 'https://www.getkrona.app/email-preferences?token=preview',
} satisfies ProductReleaseEmailProps;

export default ProductReleaseEmail;
