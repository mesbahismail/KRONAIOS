'use client';

import * as React from 'react';
import { TASK_DELETE_UNDO_MS } from '@/lib/taskDeleteCommit';

type UseTaskDeleteUndoOptions<T> = {
	onCommit: (item: T) => void | Promise<void>;
	onRevert: (item: T) => void;
	undoMs?: number;
};

export function useTaskDeleteUndo<T>({
	onCommit,
	onRevert,
	undoMs = TASK_DELETE_UNDO_MS,
}: UseTaskDeleteUndoOptions<T>) {
	const [open, setOpen] = React.useState(false);
	const [pending, setPending] = React.useState<T | null>(null);
	const pendingRef = React.useRef<T | null>(null);
	const timerRef = React.useRef<number | null>(null);

	React.useEffect(() => {
		pendingRef.current = pending;
	}, [pending]);

	const clearTimer = React.useCallback(() => {
		if (timerRef.current) {
			clearTimeout(timerRef.current);
			timerRef.current = null;
		}
	}, []);

	React.useEffect(() => () => clearTimer(), [clearTimer]);

	const flushPendingCommit = React.useCallback(async () => {
		const item = pendingRef.current;
		if (!item) return;
		clearTimer();
		setPending(null);
		setOpen(false);
		await onCommit(item);
	}, [clearTimer, onCommit]);

	const stage = React.useCallback(
		async (item: T, onStage: () => void) => {
			if (pendingRef.current) {
				await flushPendingCommit();
			}

			onStage();
			setPending(item);
			setOpen(true);
			clearTimer();

			timerRef.current = window.setTimeout(() => {
				timerRef.current = null;
				const current = pendingRef.current;
				if (!current) return;
				void (async () => {
					setPending(null);
					setOpen(false);
					await onCommit(current);
				})();
			}, undoMs);
		},
		[clearTimer, flushPendingCommit, onCommit, undoMs],
	);

	const revert = React.useCallback(() => {
		const item = pendingRef.current;
		if (!item) return;
		clearTimer();
		setPending(null);
		setOpen(false);
		onRevert(item);
	}, [clearTimer, onRevert]);

	const handleClose = React.useCallback(
		(_event: React.SyntheticEvent | Event | null, reason?: string) => {
			if (reason === 'clickaway') return;
			const item = pendingRef.current;
			clearTimer();
			setPending(null);
			setOpen(false);
			if (item) {
				void onCommit(item);
			}
		},
		[clearTimer, onCommit],
	);

	return {
		open,
		pending,
		stage,
		revert,
		handleClose,
	};
}
