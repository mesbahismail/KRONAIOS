import * as React from 'react';
import { Img } from '@react-email/components';
import { emailTokens } from '../tokens';

export type SocialIconId = 'x' | 'instagram' | 'youtube' | 'facebook';

/**
 * Remote social icons from `public/email/social/`.
 * Prefer PNG (Gmail). SVG is currently live on production.
 * Never use inline SVG — most clients strip it (empty white circles).
 */
export function emailSocialIconUrl(id: SocialIconId): string {
	if (process.env.EMAIL_PREVIEW === '1') {
		return `/static/social/${id}.png`;
	}
	const appUrl = (
		process.env.NEXT_PUBLIC_APP_URL?.trim() ||
		emailTokens.siteUrl
	).replace(/\/$/, '');
	// Use SVG until PNGs are deployed to getkrona.app; then switch to `.png`.
	return `${appUrl}/email/social/${id}.svg`;
}

export function EmailSocialIcon({
	id,
	label,
}: {
	id: SocialIconId;
	label: string;
}) {
	return (
		<Img
			src={emailSocialIconUrl(id)}
			width={18}
			height={18}
			alt={label}
			style={{
				display: 'block',
				width: 18,
				height: 18,
				margin: '9px auto',
				border: 0,
				outline: 'none',
			}}
		/>
	);
}

export default EmailSocialIcon;
