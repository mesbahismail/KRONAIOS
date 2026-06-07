'use client';

import { createClient } from '@/utils/supabase/client'
import { type Provider } from '@supabase/supabase-js'
import { getOAuthCallbackURL } from '@/utils/helpers'
import { redirectToPath } from './server'
import { AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime'

export async function handleRequest(
	e: React.FormEvent<HTMLFormElement>,
	requestFunc: (formData: FormData) => Promise<string>,
	router: AppRouterInstance | null = null
): Promise<boolean | void> {
	// Prevent default form submission refresh
	e.preventDefault();

	const formData = new FormData(e.currentTarget)
	const redirectUrl: string = await requestFunc(formData)

	if (router) {
		// If client-side router is provided, use it to redirect
		return router.push(redirectUrl)
	} else {
		// Otherwise, redirect server-side
		return await redirectToPath(redirectUrl)
	}
}

export async function signInWithOAuth(
	e: React.FormEvent<HTMLFormElement>,
): Promise<{ error: string | null }> {
	e.preventDefault();
	const formData = new FormData(e.currentTarget);
	const provider = String(formData.get('provider')).trim() as Provider;

	const supabase = createClient();
	const redirectURL = `${getOAuthCallbackURL(
		typeof window !== 'undefined' ? window.location.origin : undefined,
	)}?next=${encodeURIComponent('/')}`;

	const { data, error } = await supabase.auth.signInWithOAuth({
		provider,
		options: {
			redirectTo: redirectURL,
		},
	});

	if (error) {
		return { error: error.message };
	}

	// Ensure redirect to Google (or other provider); required for some SSR/PKCE setups.
	if (data?.url && typeof window !== 'undefined') {
		window.location.assign(data.url);
		return { error: null };
	}

	return {
		error:
			'Could not start sign-in. In Supabase, enable the provider under Authentication → Providers and add your site callback URL under Authentication → URL configuration.',
	};
}
