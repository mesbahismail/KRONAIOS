'use client';

import * as React from 'react';
import './krona-marketing.css';

const STORAGE_KEY = 'krona-theme';

type MarketingTheme = 'dark' | 'light';

type Ctx = {
	theme: MarketingTheme;
	setTheme: (t: MarketingTheme) => void;
	toggleTheme: () => void;
};

const MarketingThemeContext = React.createContext<Ctx | null>(null);

export function useMarketingTheme() {
	const ctx = React.useContext(MarketingThemeContext);
	if (!ctx) {
		throw new Error('useMarketingTheme must be used within MarketingThemeShell');
	}
	return ctx;
}

export default function MarketingThemeShell({
	children,
}: {
	children: React.ReactNode;
}) {
	const [theme, setThemeState] = React.useState<MarketingTheme>('dark');
	const [mounted, setMounted] = React.useState(false);

	React.useEffect(() => {
		setMounted(true);
		try {
			const stored = localStorage.getItem(STORAGE_KEY) as MarketingTheme | null;
			if (stored === 'light' || stored === 'dark') {
				setThemeState(stored);
			}
		} catch {
			/* ignore */
		}
	}, []);

	const applyDomTheme = React.useCallback((t: MarketingTheme) => {
		document.documentElement.classList.toggle('dark', t === 'dark');
	}, []);

	const setTheme = React.useCallback(
		(t: MarketingTheme) => {
			setThemeState(t);
			try {
				localStorage.setItem(STORAGE_KEY, t);
			} catch {
				/* ignore */
			}
			applyDomTheme(t);
		},
		[applyDomTheme],
	);

	const toggleTheme = React.useCallback(() => {
		setThemeState((prev) => {
			const next: MarketingTheme = prev === 'dark' ? 'light' : 'dark';
			try {
				localStorage.setItem(STORAGE_KEY, next);
			} catch {
				/* ignore */
			}
			applyDomTheme(next);
			return next;
		});
	}, [applyDomTheme]);

	React.useEffect(() => {
		if (!mounted) return;
		applyDomTheme(theme);
	}, [mounted, theme, applyDomTheme]);

	const value = React.useMemo(
		() => ({ theme, setTheme, toggleTheme }),
		[theme, setTheme, toggleTheme],
	);

	return (
		<MarketingThemeContext.Provider value={value}>
			<div
				className="krona-marketing min-h-dvh w-full max-w-full overflow-x-hidden transition-colors duration-300"
				data-krona-theme={mounted ? theme : 'dark'}
				style={{
					background: 'var(--krona-bg-gradient)',
					backgroundAttachment: 'fixed',
					color: 'var(--km-text)',
				}}
			>
				{children}
			</div>
		</MarketingThemeContext.Provider>
	);
}

export function ThemeToggleButton({ className = '' }: { className?: string }) {
	const { theme, setTheme } = useMarketingTheme();
	const dark = theme === 'dark';

	return (
		<button
			type="button"
			role="switch"
			aria-checked={dark}
			aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
			onClick={() => setTheme(dark ? 'light' : 'dark')}
			className={`inline-flex h-7 w-[52px] shrink-0 cursor-pointer items-center rounded-full border-0 p-0.5 transition-[justify-content] duration-200 ${dark ? 'justify-end' : 'justify-start'} ${className}`}
			style={{
				background: 'var(--krona-accent-gradient)',
				boxShadow: 'var(--krona-accent-shadow)',
			}}
		>
			<span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#6320de] shadow-sm">
				{dark ? (
					<svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.25}>
						<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
					</svg>
				) : (
					<svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.25}>
						<circle cx={12} cy={12} r={4} />
						<path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
					</svg>
				)}
			</span>
		</button>
	);
}
