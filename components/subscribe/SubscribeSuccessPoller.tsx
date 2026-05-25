'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

const POLL_INTERVAL_MS = 1500;
const MAX_ATTEMPTS = 40;

type Props = {
	onTimedOut: () => void;
};

export default function SubscribeSuccessPoller({ onTimedOut }: Props) {
	const router = useRouter();
	const [message, setMessage] = useState('Setting up your account…');

	useEffect(() => {
		let attempts = 0;
		let cancelled = false;
		let timer: ReturnType<typeof setTimeout> | undefined;

		async function checkAccess() {
			if (cancelled) return;

			try {
				const res = await fetch('/api/subscription/status', {
					cache: 'no-store',
					credentials: 'same-origin',
				});

				if (res.ok) {
					const data = (await res.json()) as { hasAccess?: boolean };
					if (data.hasAccess) {
						setMessage('Welcome! Opening your dashboard…');
						router.replace('/');
						return;
					}
				}
			} catch {
				// Retry on network errors.
			}

			attempts += 1;
			if (attempts >= MAX_ATTEMPTS) {
				onTimedOut();
				return;
			}

			timer = setTimeout(checkAccess, POLL_INTERVAL_MS);
		}

		timer = setTimeout(checkAccess, 400);

		return () => {
			cancelled = true;
			if (timer) clearTimeout(timer);
		};
	}, [router, onTimedOut]);

	return (
		<p className="mt-6 text-sm text-muted-foreground" role="status" aria-live="polite">
			{message}
		</p>
	);
}
