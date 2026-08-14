'use client';

import { useState } from 'react';
import { type Provider } from '@supabase/supabase-js';
import { IconBrandGoogle, IconBrandX } from '@tabler/icons-react';

import { Button } from '@/components/ui/button';

import { signInWithOAuth } from '@/utils/auth-helpers/client';

type OAuthProviders = {
	name: Provider;
	displayName: string;
	icon: React.ReactNode;
};

export default function OauthSignIn({ view }: { view: string }) {
	const oAuthProviders: OAuthProviders[] = [
		{
			displayName: 'Google',
			icon: <IconBrandGoogle />,
			name: 'google',
		},
		{
			displayName: 'X',
			icon: <IconBrandX />,
			name: 'x' as Provider,
		},
	];
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [oauthError, setOauthError] = useState<string | null>(null);

	const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
		setOauthError(null);
		setIsSubmitting(true);
		try {
			const { error } = await signInWithOAuth(e);
			if (error) {
				setOauthError(error);
			}
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<div className="flex flex-col gap-4 mt-6">
			{oauthError ? (
				<p className="text-center text-sm text-destructive" role="alert">
					{oauthError}
				</p>
			) : null}
			{oAuthProviders.map((provider) => (
				<div key={`provider-${provider.name}`}>
					<form key={provider.name} onSubmit={(e) => handleSubmit(e)}>
						<input name="provider" type="hidden" value={provider.name} />
						<Button
							className="w-full"
							disabled={isSubmitting}
							type="submit"
							variant="kronaSecondary"
						>
							{provider.icon}
							{`${view === 'signup' ? 'Sign up' : 'Sign in'} with ${
								provider.displayName
							}`}
						</Button>
					</form>
				</div>
			))}
		</div>
	);
}
