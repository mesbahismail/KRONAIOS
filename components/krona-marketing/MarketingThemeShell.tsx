'use client';

import * as React from 'react';
import './krona-marketing.css';

/**
 * Marketing / auth surfaces are dark-only for now.
 * App theme switching stays inside the logged-in Krona shell via KronaThemePicker.
 */
type Ctx = {
	theme: 'dark';
};

const MarketingThemeContext = React.createContext<Ctx | null>(null);

export function useMarketingTheme() {
	const ctx = React.useContext(MarketingThemeContext);
	if (!ctx) {
		throw new Error('useMarketingTheme must be used within MarketingThemeShell');
	}
	return ctx;
}

const MARKETING_THEME_VALUE: Ctx = { theme: 'dark' };

export default function MarketingThemeShell({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<MarketingThemeContext.Provider value={MARKETING_THEME_VALUE}>
			<div
				className="krona-marketing min-h-dvh w-full max-w-full"
				data-krona-theme="dark"
			>
				{children}
			</div>
		</MarketingThemeContext.Provider>
	);
}
