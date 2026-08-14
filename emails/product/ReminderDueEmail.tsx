import * as React from 'react';
import { Link, Text } from '@react-email/components';
import { EmailLayout } from '../components/EmailLayout';
import { EmailButton } from '../components/EmailButton';
import { EmailCard } from '../components/EmailCard';
import { bodyStyle, linkStyle, mutedStyle } from '../styles';
import { emailHeaderUrl, emailTokens } from '../tokens';

export type ReminderDueEmailProps = {
	firstName?: string;
	reminderName?: string;
	reminderType?: string;
	dueLabel?: string;
	ctaUrl?: string;
};

export function ReminderDueEmail({
	firstName = 'there',
	reminderName = 'Your reminder',
	reminderType = 'Personal',
	dueLabel = 'now',
	ctaUrl = emailTokens.siteUrl,
}: ReminderDueEmailProps) {
	const href = ctaUrl || `${emailTokens.siteUrl}/reminders`;
	return (
		<EmailLayout
			preview={`${reminderName} is due ${dueLabel}.`}
			headerImageUrl={emailHeaderUrl('reminders.due')}
			headerImageAlt="Reminders in Krona"
			title="Reminder due"
			beforeHeaderImage={
				<>
					<Text style={bodyStyle}>Hi {firstName},</Text>
					<Text style={bodyStyle}>
						This is your Krona reminder for something you asked to be emailed
						when it came due.
					</Text>
				</>
			}
		>
			<EmailCard title={reminderName}>
				{reminderType} · Due {dueLabel}
			</EmailCard>

			<EmailButton href={href}>Open reminders</EmailButton>

			<Text style={mutedStyle}>
				You turned on email for this reminder in Krona. Manage reminders anytime
				in{' '}
				<Link href={href} style={linkStyle}>
					{href}
				</Link>
				.
			</Text>
		</EmailLayout>
	);
}

ReminderDueEmail.PreviewProps = {
	firstName: 'Amine',
	reminderName: 'Renew domain',
	reminderType: 'Subscription',
	dueLabel: 'today at 9:00 AM',
	ctaUrl: 'https://www.getkrona.app/reminders',
} satisfies ReminderDueEmailProps;

export default ReminderDueEmail;
