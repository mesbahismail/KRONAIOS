import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { FeatureRow } from '../components/FeatureRow';
import { bodyStyle, linkStyle, mutedStyle } from '../styles';
import { emailHeaderUrl, emailTokens } from '../tokens';

export type ProProductivityFeaturesEmailProps = {
	firstName?: string;
	workspaceUrl?: string;
	ctaUrl?: string;
	unsubscribeUrl?: string;
	preferencesUrl?: string;
};

export function ProProductivityFeaturesEmail({
	firstName = 'there',
	workspaceUrl = emailTokens.siteUrl,
	ctaUrl,
	unsubscribeUrl,
	preferencesUrl,
}: ProProductivityFeaturesEmailProps) {
	const href = ctaUrl || workspaceUrl;
	return (
		<EmailLayout
			preview="Three Pro features worth setting up first."
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
			headerImageUrl={emailHeaderUrl('pro.productivity')}
			headerImageAlt="Focus timer in Krona"
			title="Where to start with Pro"
			beforeHeaderImage={
				<>
					<Text style={bodyStyle}>Hi {firstName},</Text>
					<Text style={bodyStyle}>
						There’s a lot in Pro, so rather than setting all of it up at once,
						these are the features that tend to make the biggest difference in
						the first week.
					</Text>
				</>
			}
		>
			<FeatureRow
				title="Notes"
				description="Ideas, meeting notes, and plans without leaving Krona."
				emoji="🗒️"
			/>
			<FeatureRow
				title="Routines"
				description="Morning and evening sequences you can keep to."
				emoji="🔁"
			/>
			<FeatureRow
				title="Daily Challenges"
				description="Work, rest, and task goals with a clear finish line."
				emoji="🎯"
			/>
			<FeatureRow
				title="Focus timer"
				description="Sessions attached to tasks, so progress reflects real work."
				emoji="⏱️"
			/>
			<FeatureRow
				title="Reminders"
				description="For the commitments that slip on busy days."
				emoji="⏰"
			/>

			<EmailButton href={href}>Use your Pro features</EmailButton>
			<Text style={mutedStyle}>
				Or open{' '}
				<Link href={href} style={linkStyle}>
					{href}
				</Link>
			</Text>
		</EmailLayout>
	);
}

ProProductivityFeaturesEmail.PreviewProps = {
	firstName: 'Amine',
	workspaceUrl: 'https://www.getkrona.app/',
	unsubscribeUrl: 'https://www.getkrona.app/email-preferences?token=preview',
	preferencesUrl: 'https://www.getkrona.app/email-preferences?token=preview',
} satisfies ProProductivityFeaturesEmailProps;

export default ProProductivityFeaturesEmail;
