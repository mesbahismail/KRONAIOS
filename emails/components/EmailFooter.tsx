import * as React from 'react';
import { Link, Section, Text } from '@react-email/components';
import { emailTokens } from '../tokens';

export type EmailFooterProps = {
	marketing?: boolean;
	unsubscribeUrl?: string;
	preferencesUrl?: string;
};

export function EmailFooter({
	marketing = false,
	unsubscribeUrl,
	preferencesUrl,
}: EmailFooterProps) {
	return (
		<Section
			style={{
				padding: '20px 32px 28px',
				borderTop: `1px solid ${emailTokens.colors.border}`,
			}}
		>
			<Text
				style={{
					margin: '0 0 8px',
					fontSize: 12,
					lineHeight: '18px',
					color: emailTokens.colors.footer,
					fontFamily: emailTokens.fonts.sans,
				}}
			>
				Krona · Stay organized. Stay focused. Get more done.
				<br />
				<a
					href={emailTokens.siteUrl}
					style={{ color: emailTokens.colors.footer }}
				>
					{emailTokens.siteUrl.replace(/^https?:\/\//, '')}
				</a>
				{' · '}
				<a
					href={`mailto:${emailTokens.supportEmail}`}
					style={{ color: emailTokens.colors.footer }}
				>
					{emailTokens.supportEmail}
				</a>
			</Text>
			{marketing ? (
				<Text
					style={{
						margin: 0,
						fontSize: 12,
						lineHeight: '18px',
						color: emailTokens.colors.footer,
						fontFamily: emailTokens.fonts.sans,
					}}
				>
					{unsubscribeUrl ? (
						<>
							<Link href={unsubscribeUrl} style={{ color: emailTokens.colors.footer }}>
								Unsubscribe
							</Link>
							{' · '}
						</>
					) : null}
					{preferencesUrl ? (
						<Link href={preferencesUrl} style={{ color: emailTokens.colors.footer }}>
							Email preferences
						</Link>
					) : (
						'You can manage email preferences in Krona Settings.'
					)}
				</Text>
			) : null}
		</Section>
	);
}

export default EmailFooter;
