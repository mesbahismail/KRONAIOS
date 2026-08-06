import * as React from 'react';
import { Column, Row, Text } from '@react-email/components';
import { emailTokens } from '../tokens';

export type FeatureRowProps = {
	title: string;
	description?: string;
	emoji?: string;
};

export function FeatureRow({ title, description, emoji = '✦' }: FeatureRowProps) {
	return (
		<Row style={{ marginBottom: 14 }}>
			<Column style={{ width: 28, verticalAlign: 'top' }}>
				<Text
					style={{
						margin: 0,
						fontSize: 14,
						lineHeight: '22px',
						color: emailTokens.colors.accent,
					}}
				>
					{emoji}
				</Text>
			</Column>
			<Column>
				<Text
					style={{
						margin: '0 0 2px',
						fontSize: 14,
						fontWeight: 600,
						color: emailTokens.colors.text,
						fontFamily: emailTokens.fonts.sans,
					}}
				>
					{title}
				</Text>
				{description ? (
					<Text
						style={{
							margin: 0,
							fontSize: 13,
							lineHeight: '20px',
							color: emailTokens.colors.textMuted,
							fontFamily: emailTokens.fonts.sans,
						}}
					>
						{description}
					</Text>
				) : null}
			</Column>
		</Row>
	);
}

export default FeatureRow;
