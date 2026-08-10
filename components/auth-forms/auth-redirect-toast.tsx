'use client';

import { Suspense } from 'react';
import AuthQueryBanner from '@/components/auth-forms/AuthQueryBanner';

/** Shows messages from getErrorRedirect / getStatusRedirect query params after auth redirects. */
export default function AuthRedirectToast() {
	return (
		<Suspense fallback={null}>
			<AuthQueryBanner toastOnMount variant="marketing" />
		</Suspense>
	);
}
