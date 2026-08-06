import * as React from 'react';
import { Img, Link, Section } from '@react-email/components';
import { emailTokens } from '../tokens';

/** Brand mark above the white email card (outside the content surface). */
export function EmailHeader() {
	return (
		<Section style={{ padding: '8px 16px 20px', textAlign: 'center' as const }}>
			<Link href={emailTokens.siteUrl} style={{ textDecoration: 'none', display: 'inline-block' }}>
				<Img
					src={emailTokens.logoUrl}
					width={120}
					height={36}
					alt="Krona"
					style={{ display: 'block', margin: '0 auto', border: 0 }}
				/>
			</Link>
		</Section>
	);
}

export default EmailHeader;
