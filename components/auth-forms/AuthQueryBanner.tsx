'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { messageFromAuthQuery } from '@/lib/authRedirectMessage';

type AuthQueryBannerProps = {
	/** When true, also fire a toast (signin layout). Login page uses inline only. */
	toastOnMount?: boolean;
	/** Visual style for marketing (/signin) vs Joy (/login). */
	variant?: 'marketing' | 'joy';
};

type BannerMessage = { type: 'error' | 'status'; text: string };

/**
 * Surfaces getErrorRedirect / getStatusRedirect query params as an inline banner
 * (and optional toast), then strips them from the URL so refresh doesn't re-show.
 */
export default function AuthQueryBanner({
	toastOnMount = false,
	variant = 'marketing',
}: AuthQueryBannerProps) {
	const searchParams = useSearchParams();
	const router = useRouter();
	const pathname = usePathname();
	const [banner, setBanner] = useState<BannerMessage | null>(null);

	useEffect(() => {
		const message = messageFromAuthQuery({
			error: searchParams.get('error'),
			error_description: searchParams.get('error_description'),
			status: searchParams.get('status'),
			status_description: searchParams.get('status_description'),
		});
		if (!message) return;

		setBanner(message);

		if (toastOnMount) {
			if (message.type === 'error') {
				toast.error(message.text, { id: 'auth-error' });
			} else {
				toast.success(message.text, { id: 'auth-status' });
			}
		}

		const next = new URLSearchParams(searchParams.toString());
		next.delete('error');
		next.delete('error_description');
		next.delete('status');
		next.delete('status_description');
		next.delete('disable_button');
		const qs = next.toString();
		router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
	}, [searchParams, toastOnMount, router, pathname]);

	if (!banner) return null;

	if (variant === 'joy') {
		return (
			<div
				role="alert"
				style={{
					width: '100%',
					padding: '10px 12px',
					borderRadius: 10,
					marginBottom: 12,
					fontSize: 13,
					lineHeight: 1.4,
					color: banner.type === 'error' ? '#fecaca' : '#bbf7d0',
					background:
						banner.type === 'error'
							? 'rgba(248, 113, 113, 0.14)'
							: 'rgba(34, 197, 94, 0.14)',
					border: `1px solid ${
						banner.type === 'error'
							? 'rgba(248, 113, 113, 0.35)'
							: 'rgba(34, 197, 94, 0.35)'
					}`,
				}}
			>
				{banner.text}
			</div>
		);
	}

	return (
		<div
			role="alert"
			className={`mb-4 rounded-xl border px-3 py-2.5 text-sm ${
				banner.type === 'error'
					? 'border-red-500/35 bg-red-500/15 text-red-200'
					: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-200'
			}`}
		>
			<div className="flex items-start justify-between gap-3">
				<p className="min-w-0 flex-1">{banner.text}</p>
				<button
					type="button"
					aria-label="Dismiss"
					className="shrink-0 text-current/70 hover:text-current"
					onClick={() => setBanner(null)}
				>
					✕
				</button>
			</div>
		</div>
	);
}
