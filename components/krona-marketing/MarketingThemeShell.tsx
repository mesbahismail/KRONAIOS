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
		<label
			className={`inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--krona-surface-border)] bg-[var(--krona-secondary-bg)] px-2.5 py-1.5 ${className}`}
		>
			<span className="text-[10px] font-medium text-[var(--krona-text-muted)]">Light</span>
			<span className="relative inline-flex h-5 w-9 shrink-0 items-center">
				<input
					type="checkbox"
					className="peer sr-only"
					checked={dark}
					onChange={(e) => setTheme(e.target.checked ? 'dark' : 'light')}
					aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
				/>
				<span className="absolute inset-0 rounded-full bg-[var(--krona-input-bg)] transition peer-checked:bg-[var(--km-gradient)]" />
				<span className="relative ml-0.5 h-4 w-4 rounded-full bg-white shadow transition peer-checked:translate-x-4" />
			</span>
			<span className="text-[10px] font-medium text-[var(--krona-text-muted)]">Dark</span>
		</label>
	);
}
