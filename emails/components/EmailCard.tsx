import * as React from 'react';
import { Section, Text } from '@react-email/components';
import { emailTokens } from '../tokens';

export type EmailCardProps = {
	title?: string;
	children: React.ReactNode;
};

export function EmailCard({ title, children }: EmailCardProps) {
	return (
		<Section
			style={{
				margin: '20px 0',
				padding: '18px 20px',
				backgroundColor: emailTokens.colors.cardBg,
				borderRadius: emailTokens.radius.chip,
				border: `1px solid ${emailTokens.colors.border}`,
			}}
		>
			{title ? (
				<Text
					style={{
						margin: '0 0 8px',
						fontSize: 14,
						fontWeight: 600,
						color: emailTokens.colors.text,
						fontFamily: emailTokens.fonts.sans,
					}}
				>
					{title}
				</Text>
			) : null}
			<Text
				style={{
					margin: 0,
					fontSize: 14,
					lineHeight: '22px',
					color: emailTokens.colors.textMuted,
					fontFamily: emailTokens.fonts.sans,
				}}
			>
				{children}
			</Text>
		</Section>
	);
}

export default EmailCard;
