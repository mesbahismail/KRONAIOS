'use client';

import * as React from 'react';
import { ArrowUp, Mic, MicOff, Upload } from 'lucide-react';
import Logo from '@/components/Logo';
import { createClient } from '@/utils/supabase/client';

type ExtractResponse = {
	isInvoice: boolean;
	vendor: string | null;
	totalAmount: number | null;
	dueDate: string | null;
	category: string | null;
	occurrence: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom';
	confidence: number;
	message: string;
};

type SpeechRecognitionResultItem = { transcript?: string };
type SpeechRecognitionResultRow = {
	[index: number]: SpeechRecognitionResultItem;
	length: number;
};
type SpeechRecognitionResultListLike = {
	[index: number]: SpeechRecognitionResultRow;
	length: number;
};
type SpeechRecognitionEventLike = {
	results: SpeechRecognitionResultListLike;
};
type SpeechRecognitionLike = {
	lang: string;
	interimResults: boolean;
	maxAlternatives: number;
	onresult: ((event: SpeechRecognitionEventLike) => void) | null;
	onend: (() => void) | null;
	onerror: (() => void) | null;
	start: () => void;
	stop: () => void;
};
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

declare global {
	interface Window {
		SpeechRecognition?: SpeechRecognitionCtor;
		webkitSpeechRecognition?: SpeechRecognitionCtor;
	}
}

export default function KronaAgent() {
	const supabase = React.useMemo(() => createClient(), []);
	const fileRef = React.useRef<HTMLInputElement>(null);
	const [text, setText] = React.useState('');
	const [status, setStatus] = React.useState('');
	const [loading, setLoading] = React.useState(false);
	const [listening, setListening] = React.useState(false);
	const recognitionRef = React.useRef<SpeechRecognitionLike | null>(null);

	React.useEffect(() => {
		const Ctor =
			typeof window !== 'undefined'
				? ((window.SpeechRecognition ||
						window.webkitSpeechRecognition) as SpeechRecognitionCtor | undefined)
				: undefined;
		if (!Ctor) return;
		const recognition = new Ctor();
		recognition.lang = 'en-US';
		recognition.interimResults = false;
		recognition.maxAlternatives = 1;
		recognition.onresult = (event: SpeechRecognitionEventLike) => {
			const transcript = event.results?.[0]?.[0]?.transcript?.trim();
			if (transcript) setText(transcript);
		};
		recognition.onend = () => setListening(false);
		recognition.onerror = () => {
			setListening(false);
			setStatus('Voice input unavailable on this browser/session.');
		};
		recognitionRef.current = recognition;
		return () => recognition.stop();
	}, []);

	const handleToggleMic = () => {
		const recognition = recognitionRef.current;
		if (!recognition) {
			setStatus('Voice input is not supported on this browser.');
			return;
		}
		if (listening) {
			recognition.stop();
			setListening(false);
			return;
		}
		setStatus('');
		setListening(true);
		recognition.start();
	};

	const handleUploadClick = () => fileRef.current?.click();

	const handleRunCommand = () => {
		const prompt = text.trim();
		if (!prompt) {
			setStatus('Type a command first.');
			return;
		}
		setStatus(`Command received: ${prompt}`);
	};

	const handleInvoiceUpload = async (
		event: React.ChangeEvent<HTMLInputElement>,
	) => {
		const file = event.target.files?.[0];
		event.target.value = '';
		if (!file) return;
		if (!file.type.startsWith('image/')) {
			setStatus('Please upload an image file.');
			return;
		}

		setLoading(true);
		setStatus('Analyzing image...');
		try {
			const formData = new FormData();
			formData.append('file', file);
			const extractRes = await fetch('/api/agent/extract-invoice', {
				method: 'POST',
				body: formData,
			});

			const payload = (await extractRes.json()) as ExtractResponse | { error: string };
			if (!extractRes.ok || 'error' in payload) {
				setStatus(
					'error' in payload ? payload.error : 'Failed to process the image.',
				);
				return;
			}

			if (!payload.isInvoice) {
				setStatus('This image does not look like an invoice. No record added.');
				return;
			}

			const {
				data: { user },
			} = await supabase.auth.getUser();
			if (!user) {
				setStatus('Please sign in to save invoices.');
				return;
			}

			const { error } = await supabase.from('invoices').insert([
				{
					user_id: user.id,
					name: payload.vendor || 'Imported Invoice',
					type: payload.category || 'General',
					due_date: payload.dueDate || null,
					occurrence: payload.occurrence || 'none',
					amount: Math.max(0, Number(payload.totalAmount || 0)),
				},
			]);

			if (error) {
				setStatus(`Invoice detected, but save failed: ${error.message}`);
				return;
			}
			setStatus('Invoice detected and added automatically.');
		} catch {
			setStatus('Something went wrong while processing the image.');
		} finally {
			setLoading(false);
		}
	};

	return (
		<div
			style={{
				position: 'fixed',
				bottom: 24,
				left: '50%',
				transform: 'translateX(-50%)',
				zIndex: 1600,
				width: 'min(740px, calc(100vw - 24px))',
				pointerEvents: 'none',
			}}
		>
			<div
				style={{
					pointerEvents: 'auto',
					position: 'relative',
					borderRadius: 999,
					padding: 1,
					background:
						'linear-gradient(120deg, rgba(56,189,248,0.95), rgba(59,130,246,0.95), rgba(96,165,250,0.95))',
				}}
			>
				<div
					style={{
						background: 'rgba(15,23,42,0.74)',
						backdropFilter: 'blur(14px)',
						WebkitBackdropFilter: 'blur(14px)',
						borderRadius: 999,
						padding: '8px 12px',
						display: 'flex',
						alignItems: 'center',
						gap: 10,
						color: '#fff',
					}}
				>
					<div
						style={{
							width: 34,
							height: 34,
							borderRadius: '50%',
							background: 'rgba(255,255,255,0.18)',
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							flexShrink: 0,
						}}
					>
						<Logo />
					</div>
					<input
						value={text}
						onChange={(e) => setText(e.target.value)}
						onKeyDown={(e) => {
							if (e.key === 'Enter') handleRunCommand();
						}}
						aria-label="Agent prompt"
						placeholder="How can I help?"
						style={{
							flex: 1,
							background: 'transparent',
							border: 'none',
							outline: 'none',
							color: '#fff',
							fontSize: 15,
							minWidth: 0,
						}}
					/>
					<button
						type="button"
						onClick={handleToggleMic}
						aria-label="Voice input"
						style={{
							width: 36,
							height: 36,
							borderRadius: '50%',
							border: '1px solid rgba(255,255,255,0.35)',
							background: listening ? 'rgba(239,68,68,0.35)' : 'transparent',
							color: '#fff',
							display: 'inline-flex',
							alignItems: 'center',
							justifyContent: 'center',
							cursor: 'pointer',
						}}
					>
						{listening ? <MicOff size={16} /> : <Mic size={16} />}
					</button>
					<button
						type="button"
						onClick={handleUploadClick}
						disabled={loading}
						aria-label="Upload invoice image"
						style={{
							width: 36,
							height: 36,
							borderRadius: '50%',
							border: '1px solid rgba(255,255,255,0.35)',
							background: 'transparent',
							color: '#fff',
							display: 'inline-flex',
							alignItems: 'center',
							justifyContent: 'center',
							cursor: loading ? 'not-allowed' : 'pointer',
							opacity: loading ? 0.6 : 1,
						}}
					>
						<Upload size={16} />
					</button>
					<button
						type="button"
						onClick={handleRunCommand}
						aria-label="Run command"
						style={{
							width: 36,
							height: 36,
							borderRadius: '50%',
							border: '1px solid rgba(147,197,253,0.95)',
							background:
								'linear-gradient(120deg, rgba(14,165,233,1), rgba(37,99,235,1))',
							color: '#fff',
							display: 'inline-flex',
							alignItems: 'center',
							justifyContent: 'center',
							cursor: 'pointer',
						}}
					>
						<ArrowUp size={16} />
					</button>
					<input
						ref={fileRef}
						type="file"
						accept="image/*"
						onChange={handleInvoiceUpload}
						style={{ display: 'none' }}
					/>
				</div>
			</div>
			{status ? (
				<div
					style={{
						marginTop: 8,
						textAlign: 'center',
						color: '#fff',
						fontSize: 12,
						textShadow: '0 1px 6px rgba(0,0,0,0.4)',
					}}
				>
					{status}
				</div>
			) : null}
		</div>
	);
}
