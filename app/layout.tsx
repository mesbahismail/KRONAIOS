import type { Metadata } from 'next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { Suspense, type CSSProperties, type ReactNode } from 'react';

import Providers from '@/app/providers';
import GoogleAnalytics from '@/components/GoogleAnalytics';
import '@/app/globals.css';
import FooterVisibility from '@/components/footer-visibility';

const fontVariables: CSSProperties & Record<string, string> = {
	'--font-geist-sans':
		'Poppins, system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
	'--font-geist-mono':
		'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, Liberation Mono, monospace',
};

export const metadata: Metadata = {
	title: 'Krona — Focus, projects & growth for freelancers',
	description:
		'Krona brings focus sessions, tasks, schedule, and performance into one premium workspace for freelancers and creators.',
};

export default function RootLayout({
	children,
}: Readonly<{
	children: ReactNode;
}>) {
	return (
		<html className="dark" lang="en" suppressHydrationWarning style={fontVariables}>
			<head>
				<script
					dangerouslySetInnerHTML={{
						__html: `(function(){try{var t=localStorage.getItem('krona-theme');var r=document.documentElement;if(t==='light')r.classList.remove('dark');else if(t==='dark')r.classList.add('dark');}catch(e){}})();`,
					}}
				/>
			</head>
			<body className="antialiased" suppressHydrationWarning>
				<Suspense fallback={null}>
					<GoogleAnalytics />
				</Suspense>
				<Providers>
					<div className="flex min-h-screen flex-col">
						<main className="flex flex-1 flex-col">
							<div className="w-full flex-1">{children}</div>
						</main>
						<FooterVisibility />
					</div>
				</Providers>
				<SpeedInsights />
			</body>
		</html>
	);
}
