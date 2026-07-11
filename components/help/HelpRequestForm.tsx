'use client';

import * as React from 'react';
import { kronaPlaceholders } from '@/lib/kronaPlaceholders';
import { showKronaError, showKronaSuccess } from '@/lib/kronaToast';

export default function HelpRequestForm() {
	const [subject, setSubject] = React.useState('');
	const [message, setMessage] = React.useState('');
	const [submitting, setSubmitting] = React.useState(false);

	const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const trimmedSubject = subject.trim();
		const trimmedMessage = message.trim();

		if (!trimmedSubject) {
			showKronaError('Please enter a subject.');
			return;
		}
		if (!trimmedMessage) {
			showKronaError('Please describe what you need help with.');
			return;
		}

		setSubmitting(true);
		try {
			const res = await fetch('/api/help', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					subject: trimmedSubject,
					message: trimmedMessage,
				}),
			});

			const payload = (await res.json().catch(() => null)) as {
				error?: string;
			} | null;

			if (res.status === 401) {
				showKronaError('You must be signed in to send a help request.');
				return;
			}

			if (!res.ok) {
				showKronaError(
					payload?.error ?? 'Could not send your request. Please try again.',
				);
				return;
			}

			showKronaSuccess('Your help request was sent. We will get back to you.');
			setSubject('');
			setMessage('');
		} catch {
			showKronaError('Could not send your request. Please try again.');
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<form className="mt-4 space-y-3" onSubmit={handleSubmit}>
			<input
				type="text"
				value={subject}
				onChange={(event) => setSubject(event.target.value)}
				placeholder={kronaPlaceholders.help.subject}
				maxLength={200}
				disabled={submitting}
				className="w-full rounded-md border border-white/20 bg-black/25 px-3 py-2 text-[var(--krona-text)] outline-none focus:border-white/40 disabled:opacity-60"
			/>
			<textarea
				rows={4}
				value={message}
				onChange={(event) => setMessage(event.target.value)}
				placeholder={kronaPlaceholders.help.message}
				maxLength={5000}
				disabled={submitting}
				className="w-full rounded-md border border-white/20 bg-black/25 px-3 py-2 text-[var(--krona-text)] outline-none focus:border-white/40 disabled:opacity-60"
			/>
			<button
				type="submit"
				disabled={submitting}
				className="inline-flex rounded-md bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-60"
			>
				{submitting ? 'Sending…' : 'Submit request'}
			</button>
		</form>
	);
}
