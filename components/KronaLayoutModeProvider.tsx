'use client';

import * as React from 'react';
import {
	kronaContentLayoutFromWidth,
	type KronaContentLayout,
} from '@/lib/kronaBreakpoints';

const DEFAULT_LAYOUT: KronaContentLayout = kronaContentLayoutFromWidth(
	typeof window === 'undefined' ? 1200 : window.innerWidth,
);

const KronaLayoutModeContext =
	React.createContext<KronaContentLayout>(DEFAULT_LAYOUT);

/** Main-chrome layout based on available content width (not viewport alone). */
export function useKronaLayoutMode(): KronaContentLayout {
	return React.useContext(KronaLayoutModeContext);
}

type KronaLayoutModeProviderProps = {
	children: React.ReactNode;
	/** Element whose inline size drives layout mode (AI-padded shell). */
	contentRef: React.RefObject<HTMLElement | null>;
	/** Desktop AI dock open — forces compact nav below full desktop content width. */
	aiDockOpen?: boolean;
};

/**
 * Observes the main content shell and publishes layout mode.
 * Also mirrors `data-krona-layout` on `<html>` for CSS consumers.
 */
export function KronaLayoutModeProvider({
	children,
	contentRef,
	aiDockOpen = false,
}: KronaLayoutModeProviderProps) {
	const [layout, setLayout] = React.useState<KronaContentLayout>(() =>
		kronaContentLayoutFromWidth(
			typeof window === 'undefined' ? 1200 : window.innerWidth,
			{ aiDockOpen },
		),
	);
	const aiDockOpenRef = React.useRef(aiDockOpen);
	aiDockOpenRef.current = aiDockOpen;

	React.useEffect(() => {
		const el = contentRef.current;
		if (!el) return;

		const apply = (widthPx: number) => {
			const next = kronaContentLayoutFromWidth(widthPx, {
				aiDockOpen: aiDockOpenRef.current,
			});
			setLayout((prev) =>
				prev.contentWidth === next.contentWidth &&
				prev.mode === next.mode &&
				prev.isMobileNav === next.isMobileNav &&
				prev.isDesktopDashboard === next.isDesktopDashboard
					? prev
					: next,
			);
			const root = document.documentElement;
			root.dataset.kronaLayout = next.mode;
			if (next.isMobileNav) {
				root.dataset.kronaMobileNav = 'true';
			} else {
				delete root.dataset.kronaMobileNav;
			}
		};

		const measure = () => {
			apply(el.getBoundingClientRect().width);
		};

		measure();
		const observer = new ResizeObserver((entries) => {
			const entry = entries[0];
			if (!entry) return;
			apply(entry.contentRect.width);
		});
		observer.observe(el);

		return () => {
			observer.disconnect();
			delete document.documentElement.dataset.kronaLayout;
			delete document.documentElement.dataset.kronaMobileNav;
		};
	}, [contentRef]);

	/* Recompute when AI dock opens/closes without waiting for a resize. */
	React.useEffect(() => {
		const el = contentRef.current;
		if (!el) return;
		const next = kronaContentLayoutFromWidth(el.getBoundingClientRect().width, {
			aiDockOpen,
		});
		setLayout((prev) =>
			prev.contentWidth === next.contentWidth &&
			prev.mode === next.mode &&
			prev.isMobileNav === next.isMobileNav &&
			prev.isDesktopDashboard === next.isDesktopDashboard
				? prev
				: next,
		);
		const root = document.documentElement;
		root.dataset.kronaLayout = next.mode;
		if (next.isMobileNav) {
			root.dataset.kronaMobileNav = 'true';
		} else {
			delete root.dataset.kronaMobileNav;
		}
	}, [aiDockOpen, contentRef]);

	return (
		<KronaLayoutModeContext.Provider value={layout}>
			{children}
		</KronaLayoutModeContext.Provider>
	);
}
