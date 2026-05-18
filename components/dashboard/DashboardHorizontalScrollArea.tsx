'use client';

import * as React from 'react';
import { Box } from '@mui/joy';
import type { SxProps } from '@mui/joy/styles/types';
import {
	kronaWidgetHorizontalEdgeFadeLeftSx,
	kronaWidgetHorizontalEdgeFadeRightSx,
} from '@/lib/kronaStyles';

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

		// Left: content hidden to the left after scrolling.
		setFadeLeft(hasOverflow && scrolledFromStart);
		// Right: more content off-screen, but not at initial peek (card partial shows affordance).
		setFadeRight(hasOverflow && canScrollRight && scrolledFromStart);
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

/** Horizontal scroll row with edge fades on the side that has more content. */
export default function DashboardHorizontalScrollArea({
	children,
	sx,
	fullBleed = true,
	edgeFades = true,
}: {
	children: React.ReactNode;
	sx?: SxProps;
	fullBleed?: boolean;
	/** When false, no edge gradients (e.g. skeleton placeholders). */
	edgeFades?: boolean;
}) {
	const scrollRef = React.useRef<HTMLDivElement>(null);
	const { fadeLeft, fadeRight, measured } = useHorizontalScrollFades(scrollRef);

	const showLeft = edgeFades && measured && fadeLeft;
	const showRight = edgeFades && measured && fadeRight;

	return (
		<Box
			sx={{
				position: 'relative',
				flex: 1,
				minHeight: 0,
				...(fullBleed ? { mx: '-24px' } : {}),
			}}
		>
			{showLeft ? <Box aria-hidden sx={kronaWidgetHorizontalEdgeFadeLeftSx} /> : null}
			{showRight ? <Box aria-hidden sx={kronaWidgetHorizontalEdgeFadeRightSx} /> : null}
			<Box
				ref={scrollRef}
				className="krona-widget-scroll"
				sx={{
					display: 'flex',
					flexDirection: 'row',
					alignItems: 'stretch',
					overflowX: 'auto',
					overflowY: 'hidden',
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
