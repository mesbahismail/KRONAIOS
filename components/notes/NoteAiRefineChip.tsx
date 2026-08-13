'use client';

import * as React from 'react';
import { Box, CircularProgress, Typography } from '@mui/joy';
import type { Editor } from '@tiptap/react';
import { MessageSquareText, SpellCheck2, X } from 'lucide-react';
import { showKronaToast } from '@/lib/kronaToast';
import { KRONA_DROPDOWN_POPOVER_Z_INDEX } from '@/lib/kronaStyles';
import { useAiChat } from '@/components/ai/AiChatProvider';

const MIN_CHARS = 8;
const SHOW_DELAY_MS = 160;

type ChipState = {
	left: number;
	top: number;
	from: number;
	to: number;
	text: string;
};

function selectionKey(from: number, to: number, text: string): string {
	return `${from}:${to}:${text}`;
}

type NoteAiRefineChipProps = {
	editor: Editor | null;
};

/**
 * Tiny Refine / Dismiss chip at the end of a text selection in notes.
 * Kept minimal — no modal, no long copy.
 */
export default function NoteAiRefineChip({ editor }: NoteAiRefineChipProps) {
	const { composeWithReference } = useAiChat();
	const [chip, setChip] = React.useState<ChipState | null>(null);
	const [busy, setBusy] = React.useState(false);
	const dismissedRef = React.useRef<string | null>(null);
	const showTimerRef = React.useRef<number | null>(null);

	const clearShowTimer = React.useCallback(() => {
		if (showTimerRef.current) {
			window.clearTimeout(showTimerRef.current);
			showTimerRef.current = null;
		}
	}, []);

	const hide = React.useCallback(() => {
		clearShowTimer();
		setChip(null);
		setBusy(false);
	}, [clearShowTimer]);

	React.useEffect(() => {
		if (!editor) return;

		const sync = () => {
			if (busy) return;
			const { from, to, empty } = editor.state.selection;
			if (empty || from === to) {
				hide();
				return;
			}
			const text = editor.state.doc.textBetween(from, to, '\n').trim();
			if (text.length < MIN_CHARS) {
				hide();
				return;
			}
			const key = selectionKey(from, to, text);
			if (dismissedRef.current === key) return;

			clearShowTimer();
			showTimerRef.current = window.setTimeout(() => {
				showTimerRef.current = null;
				if (!editor.isEditable) return;
				const sel = editor.state.selection;
				if (sel.empty || sel.from !== from || sel.to !== to) return;
				try {
					const coords = editor.view.coordsAtPos(to);
					setChip({
						left: coords.right,
						top: coords.bottom + 8,
						from,
						to,
						text,
					});
				} catch {
					hide();
				}
			}, SHOW_DELAY_MS);
		};

		editor.on('selectionUpdate', sync);
		editor.on('blur', hide);
		return () => {
			editor.off('selectionUpdate', sync);
			editor.off('blur', hide);
			clearShowTimer();
		};
	}, [editor, busy, hide, clearShowTimer]);

	React.useEffect(() => {
		if (!chip) return;
		const onKey = (event: KeyboardEvent) => {
			if (event.key === 'Escape') {
				dismissedRef.current = selectionKey(chip.from, chip.to, chip.text);
				hide();
			}
		};
		const onScroll = () => {
			if (!editor || busy) return;
			try {
				const coords = editor.view.coordsAtPos(chip.to);
				setChip((prev) =>
					prev
						? { ...prev, left: coords.right, top: coords.bottom + 8 }
						: prev,
				);
			} catch {
				hide();
			}
		};
		window.addEventListener('keydown', onKey);
		window.addEventListener('scroll', onScroll, true);
		return () => {
			window.removeEventListener('keydown', onKey);
			window.removeEventListener('scroll', onScroll, true);
		};
	}, [chip, editor, busy, hide]);

	const onDismiss = React.useCallback(
		(event: React.MouseEvent) => {
			event.preventDefault();
			event.stopPropagation();
			if (chip) {
				dismissedRef.current = selectionKey(chip.from, chip.to, chip.text);
			}
			hide();
		},
		[chip, hide],
	);

	const onRefine = React.useCallback(
		async (event: React.MouseEvent) => {
			event.preventDefault();
			event.stopPropagation();
			if (!editor || !chip || busy) return;
			setBusy(true);
			try {
				const res = await fetch('/api/ai/refine-text', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ text: chip.text }),
				});
				const json = (await res.json()) as {
					text?: string;
					error?: string;
					code?: string;
				};
				if (!res.ok) {
					if (json.code === 'premium_required') {
						showKronaToast('Pro is required to refine with AI.');
					} else if (json.code === 'ai_spend_cap') {
						showKronaToast('Monthly AI allowance is empty.');
					} else {
						showKronaToast(json.error || 'Could not refine that.');
					}
					setBusy(false);
					return;
				}
				const refined = (json.text ?? '').trim();
				if (!refined) {
					showKronaToast('Could not refine that.');
					setBusy(false);
					return;
				}
				const { from, to } = chip;
				editor
					.chain()
					.focus()
					.insertContentAt(
						{ from, to },
						refined,
						{ updateSelection: true },
					)
					.run();
				dismissedRef.current = null;
				hide();
			} catch {
				showKronaToast('Could not refine that.');
				setBusy(false);
			}
		},
		[editor, chip, busy, hide],
	);

	const onAskKronaAi = React.useCallback(
		(event: React.MouseEvent) => {
			event.preventDefault();
			event.stopPropagation();
			if (!chip || busy) return;
			composeWithReference(chip.text);
			dismissedRef.current = selectionKey(chip.from, chip.to, chip.text);
			hide();
		},
		[chip, busy, composeWithReference, hide],
	);

	if (!chip) return null;

	const maxLeft =
		typeof window !== 'undefined' ? window.innerWidth - 12 : chip.left;
	const left = Math.min(Math.max(12, chip.left), maxLeft);

	return (
		<Box
			role="toolbar"
			aria-label="Note selection actions"
			onMouseDown={(event) => {
				// Keep selection while clicking the chip.
				event.preventDefault();
			}}
			sx={{
				position: 'fixed',
				left,
				top: chip.top,
				transform: 'translateX(-100%)',
				zIndex: KRONA_DROPDOWN_POPOVER_Z_INDEX + 2,
				display: 'flex',
				alignItems: 'center',
				gap: 0.25,
				px: 0.5,
				py: 0.25,
				borderRadius: '999px',
				background: 'var(--krona-dropdown-bg)',
				border: '1px solid var(--krona-surface-border)',
				backdropFilter: 'blur(18px) saturate(160%)',
				WebkitBackdropFilter: 'blur(18px) saturate(160%)',
				boxShadow: '0 8px 24px rgba(0, 0, 0, 0.28)',
				animation: 'kronaRefineIn 0.16s ease-out',
				'@keyframes kronaRefineIn': {
					from: { opacity: 0 },
					to: { opacity: 1 },
				},
			}}
		>
			<Box
				component="button"
				type="button"
				aria-label="Refine with AI"
				disabled={busy}
				onClick={(event) => void onRefine(event)}
				sx={{
					all: 'unset',
					cursor: busy ? 'wait' : 'pointer',
					display: 'inline-flex',
					alignItems: 'center',
					gap: 0.5,
					px: 0.85,
					py: 0.35,
					borderRadius: '999px',
					color: 'var(--krona-text)',
					fontSize: '12px',
					fontWeight: 600,
					letterSpacing: '0.01em',
					opacity: busy ? 0.75 : 1,
					'&:hover': { background: 'var(--krona-overlay-hover)' },
				}}
			>
				{busy ? (
					<CircularProgress size="sm" sx={{ '--CircularProgress-size': '12px' }} />
				) : (
					<SpellCheck2 size={13} strokeWidth={2.25} aria-hidden />
				)}
				<Typography
					level="body-xs"
					sx={{
						fontSize: '12px',
						fontWeight: 600,
						color: 'inherit',
						lineHeight: 1,
					}}
				>
					{busy ? 'Refining…' : 'Refine'}
				</Typography>
			</Box>
			<Box
				component="button"
				type="button"
				aria-label="Ask Krona AI"
				disabled={busy}
				onClick={onAskKronaAi}
				sx={{
					all: 'unset',
					cursor: busy ? 'wait' : 'pointer',
					display: 'inline-flex',
					alignItems: 'center',
					gap: 0.5,
					px: 0.85,
					py: 0.35,
					borderRadius: '999px',
					color: 'var(--krona-text)',
					fontSize: '12px',
					fontWeight: 600,
					letterSpacing: '0.01em',
					opacity: busy ? 0.75 : 1,
					'&:hover': { background: 'var(--krona-overlay-hover)' },
				}}
			>
				<MessageSquareText size={13} strokeWidth={2.25} aria-hidden />
				<Typography
					level="body-xs"
					sx={{
						fontSize: '12px',
						fontWeight: 600,
						color: 'inherit',
						lineHeight: 1,
						whiteSpace: 'nowrap',
					}}
				>
					Ask Krona AI
				</Typography>
			</Box>
			<Box
				component="button"
				type="button"
				aria-label="Dismiss"
				disabled={busy}
				onClick={onDismiss}
				sx={{
					all: 'unset',
					cursor: busy ? 'default' : 'pointer',
					display: 'inline-flex',
					alignItems: 'center',
					justifyContent: 'center',
					width: 22,
					height: 22,
					borderRadius: '999px',
					color: 'var(--krona-text-muted)',
					opacity: busy ? 0.4 : 1,
					'&:hover': {
						color: 'var(--krona-text)',
						background: 'var(--krona-overlay-hover)',
					},
				}}
			>
				<X size={12} strokeWidth={2.25} />
			</Box>
		</Box>
	);
}
