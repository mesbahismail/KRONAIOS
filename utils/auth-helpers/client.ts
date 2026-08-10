'use client';

import { type Provider } from '@supabase/supabase-js'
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

/** Navigate to the server OAuth start route (sets PKCE verifier via Set-Cookie). */
export function startOAuthSignIn(
	provider: Provider,
	next: string = '/',
	returnPath: string = '/signin/password_signin',
): void {
	const params = new URLSearchParams({
		provider,
		next: next.startsWith('/') ? next : '/',
		return: returnPath,
	});
	window.location.assign(`/auth/oauth?${params.toString()}`);
}

export async function signInWithOAuth(
	e: React.FormEvent<HTMLFormElement>,
): Promise<{ error: string | null }> {
	e.preventDefault();
	const formData = new FormData(e.currentTarget);
	const provider = String(formData.get('provider')).trim() as Provider;

	if (!provider) {
		return { error: 'Missing sign-in provider.' };
	}

	startOAuthSignIn(provider, '/', '/signin/password_signin');
	return { error: null };
}
