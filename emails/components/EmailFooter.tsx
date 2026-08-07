import * as React from 'react';
import { Img, Link, Section, Text } from '@react-email/components';
import { emailTokens } from '../tokens';
import { EmailSocialIcon } from './EmailSocialIcon';

export type EmailFooterProps = {
	marketing?: boolean;
	unsubscribeUrl?: string;
	preferencesUrl?: string;
};

const mutedLinkStyle = {
	color: emailTokens.colors.footer,
	textDecoration: 'underline' as const,
};

const mutedTextStyle = {
	margin: '0 0 12px',
	fontSize: 12,
	lineHeight: '18px',
	color: emailTokens.colors.footer,
	fontFamily: emailTokens.fonts.sans,
	textAlign: 'center' as const,
};

const socialIconButtonStyle = {
	display: 'inline-block' as const,
	width: 36,
	height: 36,
	borderRadius: '999px',
	border: `1px solid ${emailTokens.colors.border}`,
	backgroundColor: emailTokens.colors.socialBg,
	textDecoration: 'none' as const,
	verticalAlign: 'middle' as const,
};

/**
 * Brand footer below the white email card (outside the content surface):
 * logo, social icon buttons, unsubscribe / preferences, legal links.
 */
export function EmailFooter({
	marketing = false,
	unsubscribeUrl,
	preferencesUrl,
}: EmailFooterProps) {
	return (
		<Section style={{ padding: '24px 16px 8px', textAlign: 'center' as const }}>
			<Link
				href={emailTokens.siteUrl}
				style={{ textDecoration: 'none', display: 'inline-block' }}
			>
				<Img
					src={emailTokens.logoUrl}
					width={100}
					height={30}
					alt="Krona"
					style={{ display: 'block', margin: '0 auto 16px', border: 0 }}
				/>
			</Link>

			{/* Centered icon-button row (table keeps icons grouped, not full-width) */}
			<table
				role="presentation"
				cellPadding={0}
				cellSpacing={0}
				border={0}
				align="center"
				style={{ margin: '0 auto 14px' }}
			>
				<tbody>
					<tr>
						{emailTokens.socialLinks.map((item) => (
							<td key={item.href} align="center" style={{ padding: '0 6px' }}>
								<Link
									href={item.href}
									style={socialIconButtonStyle}
									aria-label={item.label}
									title={item.label}
								>
									<EmailSocialIcon id={item.icon} label={item.label} />
								</Link>
							</td>
						))}
					</tr>
				</tbody>
			</table>

			{marketing ? (
				<Text style={mutedTextStyle}>
					{unsubscribeUrl ? (
						<>
							<Link href={unsubscribeUrl} style={mutedLinkStyle}>
								Unsubscribe
							</Link>
							{' · '}
						</>
					) : null}
					{preferencesUrl ? (
						<Link href={preferencesUrl} style={mutedLinkStyle}>
							Email preferences
						</Link>
					) : (
						'You can manage email preferences in Krona Settings.'
					)}
				</Text>
			) : null}

			<Text style={mutedTextStyle}>
				{emailTokens.legalLinks.map((item, index) => (
					<React.Fragment key={item.href}>
						{index > 0 ? (
							<span style={{ color: emailTokens.colors.footer }}> · </span>
						) : null}
						<Link href={item.href} style={mutedLinkStyle}>
							{item.label}
						</Link>
					</React.Fragment>
				))}
			</Text>

			<Text
				style={{
					...mutedTextStyle,
					margin: 0,
					fontSize: 11,
					lineHeight: '16px',
				}}
			>
				© 2026 Krona. All rights reserved.
				<br />
				<a href={`mailto:${emailTokens.supportEmail}`} style={mutedLinkStyle}>
					{emailTokens.supportEmail}
				</a>
			</Text>
		</Section>
	);
}

export default EmailFooter;
