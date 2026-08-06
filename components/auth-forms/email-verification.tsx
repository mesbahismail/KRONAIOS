'use client';

import * as React from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';

import { Button } from '@/components/ui/button';

import { resendVerificationEmail } from '@/utils/auth-helpers/server';

const RESEND_COOLDOWN_MS = 60_000;
const RESEND_UNTIL_KEY = 'krona:verify-resend-until';

function readSecondsLeft(): number {
	if (typeof window === 'undefined') return 0;
	try {
		const until = Number(sessionStorage.getItem(RESEND_UNTIL_KEY) || 0);
		if (!Number.isFinite(until) || until <= 0) return 0;
		return Math.max(0, Math.ceil((until - Date.now()) / 1000));
	} catch {
		return 0;
	}
}

function startCooldown(): number {
	const until = Date.now() + RESEND_COOLDOWN_MS;
	try {
		sessionStorage.setItem(RESEND_UNTIL_KEY, String(until));
	} catch {
		/* ignore */
	}
	return Math.ceil(RESEND_COOLDOWN_MS / 1000);
}

export default function EmailVerification({
	signUpEmail: email,
}: {
	signUpEmail: string | null;
}) {
	const [secondsLeft, setSecondsLeft] = React.useState(0);

	React.useEffect(() => {
		// Signup just sent a verification email — require 60s before first resend.
		let left = readSecondsLeft();
		if (left <= 0) {
			left = startCooldown();
		}
		setSecondsLeft(left);

		const id = window.setInterval(() => {
			const next = readSecondsLeft();
			setSecondsLeft(next);
		}, 250);
		return () => window.clearInterval(id);
	}, []);

	const { mutate: submitResend, isPending } = useMutation({
		mutationFn: resendVerificationEmail,
		onError: () => {
			toast.error('Something went wrong. Please try again.');
		},
		onSuccess: (result: { type: string; message: string }) => {
			if (result.type === 'error') {
				toast.error(result.message.toString());
				return;
			}
			toast.success(result.message.toString());
			setSecondsLeft(startCooldown());
		},
	});

	const handleResendSubmit = (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		if (secondsLeft > 0 || isPending) return;
		submitResend(new FormData(e.currentTarget));
	};

	if (email === null) {
		return null;
	}

	const coolingDown = secondsLeft > 0;

	return (
		<div className="mt-6 space-y-4">
			<div className="space-y-2">
				<p className="text-sm text-muted-foreground dark:text-muted-foreground">
					{`We have sent a verification email to: (${email}). Please check your inbox and follow the instructions to verify your email address.`}
				</p>
				<p className="text-sm text-muted-foreground dark:text-muted-foreground">
					{
						'If you do not see the email in your inbox, please check your spam or junk folder.'
					}
				</p>
			</div>
			<form onSubmit={handleResendSubmit} style={{ width: '100%' }}>
				<input type="hidden" name="email" value={email} />
				<Button
					type="submit"
					className="w-full"
					disabled={coolingDown || isPending}
				>
					{isPending
						? 'Sending…'
						: coolingDown
							? `Resend available in ${secondsLeft}s`
							: 'Resend verification email'}
				</Button>
			</form>
		</div>
	);
}
