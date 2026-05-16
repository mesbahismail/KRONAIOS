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
	const { theme, toggleTheme } = useMarketingTheme();
	return (
		<button
			type="button"
			onClick={toggleTheme}
			className={`inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--km-border)] bg-[var(--km-surface)] text-[var(--km-text)] transition hover:bg-[var(--km-surface-hover)] ${className}`}
			aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
		>
			{theme === 'dark' ? (
				<svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
					<path
						strokeLinecap="round"
						strokeLinejoin="round"
						strokeWidth={1.5}
						d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
					/>
				</svg>
			) : (
				<svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
					<path
						strokeLinecap="round"
						strokeLinejoin="round"
						strokeWidth={1.5}
						d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
					/>
				</svg>
			)}
		</button>
	);
}
