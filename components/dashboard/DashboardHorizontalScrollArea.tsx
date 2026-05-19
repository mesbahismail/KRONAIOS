'use client';

import * as React from 'react';
import { Box } from '@mui/joy';
import type { SxProps } from '@mui/joy/styles/types';

/** Ignore sub-pixel overflow; match tasks scroll-end tolerance. */
const SCROLL_EDGE_PX = 8;

function useHorizontalScrollFades(ref: React.RefObject<HTMLElement | null>) {
	const [fadeLeft, setFadeLeft] = React.useState(false);
	const [fadeRight, setFadeRight] = React.useState(false);
	const [measured, setMeasured] = React.useState(false);

	const update = React.useCallback(() => {
		const el = ref.current;
		if (!el) return;

		const { scrollLeft, scrollWidth, clientWidth } = el;
		const hasOverflow = scrollWidth > clientWidth + SCROLL_EDGE_PX;
		const scrolledFromStart = scrollLeft > SCROLL_EDGE_PX;
		const canScrollRight = scrollLeft + clientWidth < scrollWidth - SCROLL_EDGE_PX;

		setFadeLeft(hasOverflow && scrolledFromStart);
		setFadeRight(hasOverflow && canScrollRight);
		setMeasured(true);
	}, [ref]);

	React.useLayoutEffect(() => {
		const el = ref.current;
		if (!el) return;

		update();

		el.addEventListener('scroll', update, { passive: true });
		const ro = new ResizeObserver(update);
		ro.observe(el);
		const mo = new MutationObserver(update);
		mo.observe(el, { childList: true, subtree: true });

		const raf = requestAnimationFrame(update);

		return () => {
			cancelAnimationFrame(raf);
			el.removeEventListener('scroll', update);
			ro.disconnect();
			mo.disconnect();
		};
	}, [ref, update]);

	return { fadeLeft, fadeRight, measured };
}

function horizontalScrollFadeClass(
	fadeLeft: boolean,
	fadeRight: boolean,
	edgeFades: boolean,
	measured: boolean,
): string {
	const base = 'krona-widget-scroll';
	if (!edgeFades || !measured) return base;
	if (fadeLeft && fadeRight) return `${base} krona-widget-scroll-fade-x-both`;
	if (fadeRight) return `${base} krona-widget-scroll-fade-end-x`;
	if (fadeLeft) return `${base} krona-widget-scroll-fade-start-x`;
	return base;
}

/** Horizontal scroll row with the same mask end-fade as dashboard task lists. */
export default function DashboardHorizontalScrollArea({
	children,
	sx,
	fullBleed = true,
	edgeFades = true,
}: {
	children: React.ReactNode;
	sx?: SxProps;
	fullBleed?: boolean;
	/** When false, no edge fades (e.g. skeleton placeholders). */
	edgeFades?: boolean;
}) {
	const scrollRef = React.useRef<HTMLDivElement>(null);
	const { fadeLeft, fadeRight, measured } = useHorizontalScrollFades(scrollRef);

	return (
		<Box
			sx={{
				position: 'relative',
				flex: 1,
				minHeight: 0,
				...(fullBleed ? { mx: '-24px' } : {}),
			}}
		>
			<Box
				ref={scrollRef}
				className={horizontalScrollFadeClass(fadeLeft, fadeRight, edgeFades, measured)}
				sx={{
					display: 'flex',
					flexDirection: 'row',
					alignItems: 'stretch',
					overflowX: 'auto',
					overflowY: 'hidden',
					overscrollBehaviorX: 'contain',
					scrollBehavior: 'auto',
					height: '100%',
					...(fullBleed ? { px: '24px' } : {}),
					...sx,
				}}
			>
				{children}
			</Box>
		</Box>
	);
}
