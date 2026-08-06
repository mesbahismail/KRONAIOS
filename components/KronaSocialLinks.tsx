'use client';

import * as React from 'react';

export const KRONA_SOCIAL_LINKS = [
	{
		href: 'https://x.com/mesbahlab',
		label: 'X',
		icon: 'x',
	},
	{
		href: 'https://www.instagram.com/thekronaapp/',
		label: 'Instagram',
		icon: 'instagram',
	},
	{
		href: 'https://www.youtube.com/@kronaapp',
		label: 'YouTube',
		icon: 'youtube',
	},
	{
		href: 'https://www.facebook.com/profile.php?id=61592421406712',
		label: 'Facebook',
		icon: 'facebook',
	},
] as const;

function SocialIcon({ icon }: { icon: (typeof KRONA_SOCIAL_LINKS)[number]['icon'] }) {
	switch (icon) {
		case 'x':
			return (
				<svg width={18} height={18} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
					<path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
				</svg>
			);
		case 'instagram':
			return (
				<svg
					width={18}
					height={18}
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					strokeWidth={2}
					strokeLinecap="round"
					strokeLinejoin="round"
					aria-hidden
				>
					<rect x={2} y={2} width={20} height={20} rx={5} ry={5} />
					<path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
					<line x1={17.5} y1={6.5} x2={17.51} y2={6.5} />
				</svg>
			);
		case 'youtube':
			return (
				<svg width={18} height={18} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
					<path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
				</svg>
			);
		case 'facebook':
			return (
				<svg width={18} height={18} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
					<path d="M24 12.073C24 5.404 18.627 0 12 0S0 5.404 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z" />
				</svg>
			);
	}
}

type KronaSocialLinksProps = {
	variant?: 'landing' | 'app';
	className?: string;
};

export default function KronaSocialLinks({
	variant = 'landing',
	className = '',
}: KronaSocialLinksProps) {
	const linkClass =
		variant === 'landing'
			? 'krona-landing-btn krona-social-link inline-flex h-10 w-10 shrink-0 items-center justify-center p-0 text-[var(--km-text-muted)] hover:text-[var(--km-text)]'
			: 'krona-social-link inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--krona-surface-border)] bg-[var(--krona-secondary-bg)] text-[var(--krona-text-muted)] transition hover:text-[var(--krona-text)]';

	return (
		<div className={`flex items-center justify-center gap-3 ${className}`.trim()}>
			{KRONA_SOCIAL_LINKS.map(({ href, label, icon }) => (
				<a
					key={href}
					href={href}
					target="_blank"
					rel="noopener noreferrer"
					aria-label={label}
					className={linkClass}
				>
					<SocialIcon icon={icon} />
				</a>
			))}
		</div>
	);
}
