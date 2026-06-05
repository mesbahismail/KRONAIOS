'use client';

import * as React from 'react';
import { Box } from '@mui/joy';
import type { SxProps } from '@mui/joy/styles/types';

function useHorizontalScrollFades(ref: React.RefObject<HTMLElement | null>) {
	const [fadeStart, setFadeStart] = React.useState(false);
	const [fadeEnd, setFadeEnd] = React.useState(false);

	const update = React.useCallback(() => {
		const el = ref.current;
		if (!el) return;

		const { scrollLeft, scrollWidth, clientWidth } = el;
		const hasOverflow = scrollWidth > clientWidth + 1;
		setFadeStart(hasOverflow && scrollLeft > 2);
		setFadeEnd(hasOverflow && scrollLeft + clientWidth < scrollWidth - 2);
	}, [ref]);

	React.useEffect(() => {
		const el = ref.current;
		if (!el) return;

		update();
		el.addEventListener('scroll', update, { passive: true });
		const ro = new ResizeObserver(update);
		ro.observe(el);
		const mo = new MutationObserver(update);
		mo.observe(el, { childList: true, subtree: true });

		return () => {
			el.removeEventListener('scroll', update);
			ro.disconnect();
			mo.disconnect();
		};
	}, [ref, update]);

	return { fadeStart, fadeEnd };
}

export default function KronaHorizontalScrollStrip({
	children,
	sx,
	...boxProps
}: {
	children: React.ReactNode;
	sx?: SxProps;
} & Omit<React.ComponentProps<typeof Box>, 'children' | 'sx' | 'ref'>) {
	const scrollRef = React.useRef<HTMLDivElement>(null);
	const { fadeStart, fadeEnd } = useHorizontalScrollFades(scrollRef);

	const fadeClass = fadeStart && fadeEnd
		? 'krona-widget-scroll-fade-x-both'
		: fadeStart
			? 'krona-widget-scroll-fade-start-x'
			: fadeEnd
				? 'krona-widget-scroll-fade-end-x'
				: '';

	return (
		<Box
			ref={scrollRef}
			className={`krona-widget-scroll ${fadeClass}`.trim()}
			sx={{
				display: 'flex',
				overflowX: 'auto',
				overflowY: 'hidden',
				WebkitOverflowScrolling: 'touch',
				...sx,
			}}
			{...boxProps}
		>
			{children}
		</Box>
	);
}
