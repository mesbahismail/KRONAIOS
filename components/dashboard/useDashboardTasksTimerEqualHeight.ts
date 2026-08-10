'use client';

import * as React from 'react';
import {
	KRONA_DESKTOP_MIN_PX,
	KRONA_MOBILE_MAX_PX,
} from '@/lib/kronaBreakpoints';

const HEIGHT_EPSILON_PX = 2;
const MIN_PAIR_HEIGHT_PX = 280;
/** Keep lower dashboard widgets reachable — don't let the pair eat the whole viewport. */
const BELOW_PAIR_PEEK_PX = 168;

/** Phone + tablet; desktop uses CSS grid fill instead. */
const BELOW_DESKTOP_MQ = `(max-width: ${KRONA_DESKTOP_MIN_PX - 1}px)`;

function readViewportCapPx(): number {
	const tabsVisible = window.matchMedia(
		`(max-width: ${KRONA_MOBILE_MAX_PX}px)`,
	).matches;
	const topChrome = 60 + 24;
	const bottomChrome = tabsVisible ? 81 + 16 : 32;
	return Math.max(
		MIN_PAIR_HEIGHT_PX,
		window.innerHeight - topChrome - bottomChrome - BELOW_PAIR_PEEK_PX,
	);
}

/** Intrinsic height of the timer card (not inflated by grid stretch / locked px). */
function readTimerNaturalHeight(timerNode: HTMLElement): number {
	const prev = {
		height: timerNode.style.height,
		minHeight: timerNode.style.minHeight,
		maxHeight: timerNode.style.maxHeight,
		alignSelf: timerNode.style.alignSelf,
		flex: timerNode.style.flex,
	};
	timerNode.style.height = 'auto';
	timerNode.style.minHeight = '0';
	timerNode.style.maxHeight = 'none';
	timerNode.style.alignSelf = 'start';
	timerNode.style.flex = '0 0 auto';
	const height = Math.ceil(timerNode.getBoundingClientRect().height);
	timerNode.style.height = prev.height;
	timerNode.style.minHeight = prev.minHeight;
	timerNode.style.maxHeight = prev.maxHeight;
	timerNode.style.alignSelf = prev.alignSelf;
	timerNode.style.flex = prev.flex;
	return height;
}

/**
 * Tasks + Timer always share one height below desktop.
 * Height is driven by the Timer’s natural size (tasks scroll inside).
 * Desktop returns null — CSS grid row span keeps them equal.
 */
export function useDashboardTasksTimerEqualHeight(
	tasksRef: React.RefObject<HTMLElement | null>,
	timerRef: React.RefObject<HTMLElement | null>,
	remeasureKey: unknown,
): number | null {
	const [height, setHeight] = React.useState<number | null>(null);
	const rafRef = React.useRef<number | null>(null);

	const measure = React.useCallback(() => {
		if (typeof window === 'undefined') return;
		if (!window.matchMedia(BELOW_DESKTOP_MQ).matches) {
			setHeight(null);
			return;
		}

		const timerNode = timerRef.current;
		const tasksNode = tasksRef.current;
		if (!timerNode || !tasksNode) return;

		const natural = readTimerNaturalHeight(timerNode);
		if (natural <= 0) return;

		const next = Math.min(
			Math.max(natural, MIN_PAIR_HEIGHT_PX),
			readViewportCapPx(),
		);

		setHeight((prev) =>
			prev != null && Math.abs(prev - next) <= HEIGHT_EPSILON_PX ? prev : next,
		);
	}, [tasksRef, timerRef]);

	const scheduleMeasure = React.useCallback(() => {
		if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
		rafRef.current = requestAnimationFrame(() => {
			rafRef.current = null;
			measure();
		});
	}, [measure]);

	React.useLayoutEffect(() => {
		if (typeof window === 'undefined') return;

		const mq = window.matchMedia(BELOW_DESKTOP_MQ);
		const timerNode = timerRef.current;
		const tasksNode = tasksRef.current;

		const observer = new ResizeObserver(() => scheduleMeasure());
		if (timerNode) observer.observe(timerNode);
		// Watch tasks for chrome changes (search/header), not list length — height
		// is timer-driven, but header/toolbar wrap can still matter on rotate.
		if (tasksNode) observer.observe(tasksNode);

		const mutationObserver = timerNode
			? new MutationObserver(() => scheduleMeasure())
			: null;
		mutationObserver?.observe(timerNode!, {
			childList: true,
			subtree: true,
			characterData: true,
		});

		const onViewportChange = () => scheduleMeasure();
		mq.addEventListener('change', onViewportChange);
		window.addEventListener('orientationchange', onViewportChange);
		window.addEventListener('resize', onViewportChange);

		scheduleMeasure();
		const retryA = window.setTimeout(scheduleMeasure, 0);
		const retryB = window.setTimeout(scheduleMeasure, 50);
		const retryC = window.setTimeout(scheduleMeasure, 200);

		return () => {
			observer.disconnect();
			mutationObserver?.disconnect();
			mq.removeEventListener('change', onViewportChange);
			window.removeEventListener('orientationchange', onViewportChange);
			window.removeEventListener('resize', onViewportChange);
			window.clearTimeout(retryA);
			window.clearTimeout(retryB);
			window.clearTimeout(retryC);
			if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
		};
	}, [tasksRef, timerRef, scheduleMeasure, remeasureKey]);

	return height;
}
