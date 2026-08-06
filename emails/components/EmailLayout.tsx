import * as React from 'react';
import {
	Body,
	Container,
	Head,
	Html,
	Preview,
	Section,
} from '@react-email/components';
import { emailTokens } from '../tokens';
import { EmailFooter } from './EmailFooter';
import { EmailHeader } from './EmailHeader';

export type EmailLayoutProps = {
	preview: string;
	children: React.ReactNode;
	/** Marketing emails include unsubscribe / preferences. */
	marketing?: boolean;
	unsubscribeUrl?: string;
	preferencesUrl?: string;
};

export function EmailLayout({
	preview,
	children,
	marketing = false,
	unsubscribeUrl,
	preferencesUrl,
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
						backgroundColor: emailTokens.colors.surface,
						borderRadius: emailTokens.radius.card,
						border: `1px solid ${emailTokens.colors.border}`,
						overflow: 'hidden',
					}}
				>
					<EmailHeader />
					<Section style={{ padding: '8px 32px 28px' }}>{children}</Section>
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
