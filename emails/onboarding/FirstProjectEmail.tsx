import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { EmailCard } from '../components/EmailCard';
import { FeatureRow } from '../components/FeatureRow';
import { bodyStyle, linkStyle, mutedStyle } from '../styles';
import { emailHeaderUrl, emailTokens } from '../tokens';

export type FirstProjectEmailProps = {
	firstName?: string;
	workspaceUrl?: string;
	ctaUrl?: string;
	unsubscribeUrl?: string;
	preferencesUrl?: string;
};

export function FirstProjectEmail({
	firstName = 'there',
	workspaceUrl = emailTokens.siteUrl,
	ctaUrl,
	unsubscribeUrl,
	preferencesUrl,
}: FirstProjectEmailProps) {
	const href = ctaUrl || workspaceUrl;
	return (
		<EmailLayout
			preview="Create your first Krona project — tasks, focus time, and progress in one place."
			marketing
			unsubscribeUrl={unsubscribeUrl}
			preferencesUrl={preferencesUrl}
			headerImageUrl={emailHeaderUrl('onboarding.first_project')}
			headerImageAlt="Time and projects in Krona"
			title="Create your first project"
			beforeHeaderImage={
				<>
					<Text style={bodyStyle}>Hi {firstName},</Text>
					<Text style={bodyStyle}>
						A project keeps tasks, focus sessions, and progress in one place,
						which makes it much easier to see whether the work is moving. Start
						with the one thing that matters most this week.
					</Text>
				</>
			}
		>
			<FeatureRow
				title="Name the outcome"
				description="One project for your real priority this week."
				emoji="🎯"
			/>
			<FeatureRow
				title="Add three to five tasks"
				description="Small enough to start, clear enough to finish."
				emoji="✅"
			/>
			<FeatureRow
				title="Attach focus time"
				description="Run the timer on a task and Krona records it."
				emoji="⏱️"
			/>
			<FeatureRow
				title="Review progress"
				description="See what’s done without digging through lists."
				emoji="📈"
			/>

			<EmailButton href={href}>Create your first project</EmailButton>
			<EmailCard title="Worth knowing">
				On Krona Pro, Notes sit alongside these same projects, together with
				Routines, Challenges, and Krona AI. Pro is {emailTokens.pricing.yearly}{' '}
				yearly or {emailTokens.pricing.monthly} monthly.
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

FirstProjectEmail.PreviewProps = {
	firstName: 'Amine',
	workspaceUrl: 'https://www.getkrona.app/',
	unsubscribeUrl: 'https://www.getkrona.app/email-preferences?token=preview',
	preferencesUrl: 'https://www.getkrona.app/email-preferences?token=preview',
} satisfies FirstProjectEmailProps;

export default FirstProjectEmail;
