'use client';

import * as React from 'react';
import { Box } from '@mui/joy';
import type { SxProps } from '@mui/joy/styles/types';

function useScrollEndFade(ref: React.RefObject<HTMLElement | null>) {
	const [showFade, setShowFade] = React.useState(false);

	const updateFade = React.useCallback(() => {
		const el = ref.current;
		if (!el) return;

		const { scrollTop, scrollHeight, clientHeight } = el;
		const hasOverflow = scrollHeight > clientHeight + 1;
		const atEnd = scrollTop + clientHeight >= scrollHeight - 2;
		setShowFade(hasOverflow && !atEnd);
	}, [ref]);

	React.useEffect(() => {
		const el = ref.current;
		if (!el) return;

		updateFade();
		el.addEventListener('scroll', updateFade, { passive: true });

		const resizeObserver = new ResizeObserver(updateFade);
		resizeObserver.observe(el);

		const mutationObserver = new MutationObserver(updateFade);
		mutationObserver.observe(el, { childList: true, subtree: true });

		return () => {
			el.removeEventListener('scroll', updateFade);
			resizeObserver.disconnect();
			mutationObserver.disconnect();
		};
	}, [ref, updateFade]);

	return showFade;
}

export default function DashboardWidgetScrollArea({
	children,
	sx,
}: {
	children: React.ReactNode;
	sx?: SxProps;
}) {
	const scrollRef = React.useRef<HTMLDivElement>(null);
	const showFade = useScrollEndFade(scrollRef);

	return (
		<Box
			ref={scrollRef}
			className={
				showFade ? 'krona-widget-scroll krona-widget-scroll-fade' : 'krona-widget-scroll'
			}
			sx={
				{
					flex: 1,
					minHeight: 0,
					overflowY: 'auto',
					overflowX: 'hidden',
					...sx,
				} as SxProps
			}
		>
			{children}
		</Box>
	);
}
