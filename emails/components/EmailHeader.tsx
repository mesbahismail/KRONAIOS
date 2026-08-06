import * as React from 'react';
import { Img, Link, Section } from '@react-email/components';
import { emailTokens } from '../tokens';

export function EmailHeader() {
	return (
		<Section style={{ padding: '28px 32px 12px', textAlign: 'left' as const }}>
			<Link href={emailTokens.siteUrl} style={{ textDecoration: 'none' }}>
				<Img
					src={emailTokens.logoUrl}
					width={120}
					height={36}
					alt="Krona"
					style={{ display: 'block', border: 0 }}
				/>
			</Link>
		</Section>
	);
}

export default EmailHeader;
