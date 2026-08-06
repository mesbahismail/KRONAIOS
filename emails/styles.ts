import type { CSSProperties } from 'react';
import { emailTokens } from './tokens';

export const headingStyle: CSSProperties = {
	margin: '0 0 12px',
	fontSize: 24,
	lineHeight: '32px',
	fontWeight: 600,
	color: emailTokens.colors.text,
	fontFamily: emailTokens.fonts.sans,
};

export const bodyStyle: CSSProperties = {
	margin: '0 0 16px',
	fontSize: 15,
	lineHeight: '24px',
	color: emailTokens.colors.textMuted,
	fontFamily: emailTokens.fonts.sans,
};

export const mutedStyle: CSSProperties = {
	margin: '16px 0 0',
	fontSize: 13,
	lineHeight: '20px',
	color: emailTokens.colors.footer,
	fontFamily: emailTokens.fonts.sans,
};

export const linkStyle: CSSProperties = {
	color: emailTokens.colors.accent,
	textDecoration: 'underline',
	wordBreak: 'break-all' as const,
};
