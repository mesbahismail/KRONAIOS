import * as React from 'react';
import { Hr } from '@react-email/components';
import { emailTokens } from '../tokens';

export function Divider() {
	return (
		<Hr
			style={{
				borderColor: emailTokens.colors.border,
				borderTop: `1px solid ${emailTokens.colors.border}`,
				margin: '24px 0',
			}}
		/>
	);
}

export default Divider;
