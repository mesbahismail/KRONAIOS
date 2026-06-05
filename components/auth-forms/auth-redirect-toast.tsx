'use client';

import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';

/** Shows messages from getErrorRedirect / getStatusRedirect query params after auth redirects. */
export default function AuthRedirectToast() {
	const searchParams = useSearchParams();

	useEffect(() => {
		const error = searchParams.get('error');
		const errorDescription = searchParams.get('error_description');
		if (error) {
			toast.error(
				errorDescription?.trim() || error.replace(/_/g, ' '),
				{ id: 'auth-error' },
			);
		}

		const status = searchParams.get('status');
		const statusDescription = searchParams.get('status_description');
		if (status) {
			toast.success(
				statusDescription?.trim() || status.replace(/_/g, ' '),
				{ id: 'auth-status' },
			);
		}
	}, [searchParams]);

	return null;
}
