import * as React from 'react';
import { emailTokens } from '../tokens';

const ICON_COLOR = emailTokens.colors.socialIcon;

type SocialIconId = 'x' | 'instagram' | 'youtube' | 'facebook';

const iconWrapStyle = {
	display: 'block' as const,
	margin: '9px auto',
	border: 0,
	outline: 'none',
};

/** Inline SVG social glyphs for email (no remote image dependency). */
export function EmailSocialIcon({
	id,
	label,
}: {
	id: SocialIconId;
	label: string;
}) {
	switch (id) {
		case 'x':
			return (
				<svg
					width="18"
					height="18"
					viewBox="0 0 24 24"
					role="img"
					aria-label={label}
					style={iconWrapStyle}
				>
					<title>{label}</title>
					<path
						fill={ICON_COLOR}
						d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
					/>
				</svg>
			);
		case 'instagram':
			return (
				<svg
					width="18"
					height="18"
					viewBox="0 0 24 24"
					fill="none"
					role="img"
					aria-label={label}
					style={iconWrapStyle}
				>
					<title>{label}</title>
					<rect
						x="2"
						y="2"
						width="20"
						height="20"
						rx="5"
						ry="5"
						stroke={ICON_COLOR}
						strokeWidth="2"
					/>
					<path
						d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"
						stroke={ICON_COLOR}
						strokeWidth="2"
					/>
					<circle cx="17.5" cy="6.5" r="1" fill={ICON_COLOR} />
				</svg>
			);
		case 'youtube':
			return (
				<svg
					width="18"
					height="18"
					viewBox="0 0 24 24"
					role="img"
					aria-label={label}
					style={iconWrapStyle}
				>
					<title>{label}</title>
					<path
						fill={ICON_COLOR}
						d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"
					/>
				</svg>
			);
		case 'facebook':
			return (
				<svg
					width="18"
					height="18"
					viewBox="0 0 24 24"
					role="img"
					aria-label={label}
					style={iconWrapStyle}
				>
					<title>{label}</title>
					<path
						fill={ICON_COLOR}
						d="M24 12.073C24 5.404 18.627 0 12 0S0 5.404 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"
					/>
				</svg>
			);
	}
}

export type { SocialIconId };
