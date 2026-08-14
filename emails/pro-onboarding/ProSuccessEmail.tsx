import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { EmailCard } from '../components/EmailCard';
import { FeatureRow } from '../components/FeatureRow';
import { bodyStyle, linkStyle, mutedStyle } from '../styles';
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
			preview="A simple weekly loop in Krona Pro — and how to get help."
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
			headerImageUrl={emailHeaderUrl('pro.success')}
			headerImageAlt="Challenges in Krona"
			title="A week that runs well in Krona"
			beforeHeaderImage={
				<>
					<Text style={bodyStyle}>Hi {firstName},</Text>
					<Text style={bodyStyle}>
						After watching how people use Pro, the weeks that go best tend to
						follow the same simple loop. It’s worth trying once before shaping
						it around your own routine.
					</Text>
				</>
			}
		>
			<FeatureRow
				title="Projects and tasks"
				description="One clear home for the work that matters."
				emoji="📁"
			/>
			<FeatureRow
				title="Focus timer"
				description="Sessions attached to real tasks."
				emoji="⏱️"
			/>
			<FeatureRow
				title="Routines and Challenges"
				description="A daily rhythm you can measure."
				emoji="🔁"
			/>
			<FeatureRow
				title="Performance"
				description="Review the week, then change one thing."
				emoji="📊"
			/>
			<FeatureRow
				title="Krona AI"
				description="Help with planning and writing when you’re stuck."
				emoji="✨"
			/>

			<EmailButton href={href}>Continue in Krona</EmailButton>
			<EmailCard title="If you’re on monthly billing">
				Yearly is {emailTokens.pricing.yearly}, around 30% less over the year.
				You can switch in Settings whenever you like, and you’re welcome to
				reply here if anything needs sorting.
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

ProSuccessEmail.PreviewProps = {
	firstName: 'Amine',
	workspaceUrl: 'https://www.getkrona.app/',
	unsubscribeUrl: 'https://www.getkrona.app/email-preferences?token=preview',
	preferencesUrl: 'https://www.getkrona.app/email-preferences?token=preview',
} satisfies ProSuccessEmailProps;

export default ProSuccessEmail;
