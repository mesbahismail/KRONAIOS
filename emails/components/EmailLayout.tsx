import * as React from 'react';
import {
	Body,
	Container,
	Head,
	Html,
	Img,
	Preview,
	Section,
	Text,
} from '@react-email/components';
import { headingStyle } from '../styles';
import { emailTokens } from '../tokens';
import { EmailFooter } from './EmailFooter';
import { EmailHeader } from './EmailHeader';

/** Content column width inside the white card (`32px` horizontal padding each side). */
export const emailContentWidth = emailTokens.width - 64;

export type EmailLayoutProps = {
	preview: string;
	children: React.ReactNode;
	/** Renders at the top of the content card. */
	title?: string;
	/** Intro copy (and optional CTA) rendered after the title and before the header image. */
	beforeHeaderImage?: React.ReactNode;
	/** Marketing emails include unsubscribe / preferences. */
	marketing?: boolean;
	unsubscribeUrl?: string;
	preferencesUrl?: string;
	/** Image under the title/body, matching the content column width. */
	headerImageUrl?: string;
	headerImageAlt?: string;
};

export function EmailLayout({
	preview,
	children,
	title,
	beforeHeaderImage,
	marketing = false,
	unsubscribeUrl,
	preferencesUrl,
	headerImageUrl,
	headerImageAlt = 'Krona',
}: EmailLayoutProps) {
	return (
		<Html lang="en">
			<Head />
			<Preview>{preview}</Preview>
			<Body
				style={{
					margin: 0,
					padding: '24px 12px',
					backgroundColor: emailTokens.colors.background,
					fontFamily: emailTokens.fonts.sans,
					color: emailTokens.colors.text,
				}}
			>
				<Container
					style={{
						maxWidth: emailTokens.width,
						margin: '0 auto',
					}}
				>
					{/* Logo sits above the white card */}
					<EmailHeader />

					{/* White content card */}
					<Section
						style={{
							backgroundColor: emailTokens.colors.surface,
							borderRadius: emailTokens.radius.card,
							border: `1px solid ${emailTokens.colors.border}`,
							overflow: 'hidden',
						}}
					>
						<Section style={{ padding: '28px 32px' }}>
							{title ? <Text style={headingStyle}>{title}</Text> : null}
							{beforeHeaderImage}
							{headerImageUrl ? (
								<Img
									src={headerImageUrl}
									alt={headerImageAlt}
									width={emailContentWidth}
									style={{
										display: 'block',
										width: '100%',
										maxWidth: emailContentWidth,
										height: 'auto',
										borderRadius: 12,
										margin:
											beforeHeaderImage || title ? '4px 0 16px' : '0 0 16px',
										border: 0,
										outline: 'none',
									}}
								/>
							) : null}
							{children}
						</Section>
					</Section>

					{/* Social / unsubscribe / legal sit below the white card */}
					<EmailFooter
						marketing={marketing}
						unsubscribeUrl={unsubscribeUrl}
						preferencesUrl={preferencesUrl}
					/>
				</Container>
			</Body>
		</Html>
	);
}

export default EmailLayout;
