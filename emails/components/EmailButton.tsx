import * as React from 'react';
import { Button } from '@react-email/components';
import { emailTokens } from '../tokens';

export type EmailButtonProps = {
	href: string;
	children: React.ReactNode;
};

export function EmailButton({ href, children }: EmailButtonProps) {
	return (
		<Button
			href={href}
			style={{
				display: 'inline-block',
				background: 'linear-gradient(135deg, #6320de 0%, #534fff 40%, #15a1f1 100%)',
				backgroundColor: emailTokens.colors.accent,
				color: emailTokens.colors.buttonText,
				fontFamily: emailTokens.fonts.sans,
				fontSize: 15,
				fontWeight: 600,
				lineHeight: '20px',
				textDecoration: 'none',
				textAlign: 'center' as const,
				padding: '14px 28px',
				borderRadius: emailTokens.radius.button,
			}}
		>
			{children}
		</Button>
	);
}

export default EmailButton;
