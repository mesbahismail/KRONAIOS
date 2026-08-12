import type { Metadata } from 'next';
import Script from 'next/script';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { Suspense, type CSSProperties, type ReactNode } from 'react';

import Providers from '@/app/providers';
import GoogleAnalytics from '@/components/GoogleAnalytics';
import MetaPixel from '@/components/MetaPixel';
import XPixel from '@/components/XPixel';
import MicrosoftClarity from '@/components/MicrosoftClarity';
import CrispChat from '@/components/CrispChat';
import ApolloTracker from '@/components/ApolloTracker';
import AcquisitionCapture from '@/components/AcquisitionCapture';
import PurchaseEventDrain from '@/components/analytics/PurchaseEventDrain';
import '@/app/globals.css';
import FooterVisibility from '@/components/footer-visibility';
import {
	DEFAULT_DESCRIPTION,
	DEFAULT_TITLE,
	SHARE_IMAGE,
	SITE_NAME,
	SITE_URL,
} from '@/lib/seo';

const fontVariables: CSSProperties & Record<string, string> = {
	'--font-geist-sans':
		'Poppins, system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
	'--font-geist-mono':
		'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, Liberation Mono, monospace',
};

const KRONA_THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('krona-theme');var r=document.documentElement;if(t==='light')r.classList.remove('dark');else if(t==='dark')r.classList.add('dark');}catch(e){}})();`;

export const metadata: Metadata = {
	metadataBase: new URL(SITE_URL),
	title: {
		default: DEFAULT_TITLE,
		template: `%s — ${SITE_NAME}`,
	},
	description: DEFAULT_DESCRIPTION,
	applicationName: SITE_NAME,
	keywords: [
		'Krona',
		'focus timer',
		'freelancer productivity',
		'project management',
		'Pomodoro',
		'task tracker',
		'creator workspace',
		'time tracking',
	],
	authors: [{ name: SITE_NAME }],
	creator: SITE_NAME,
	publisher: SITE_NAME,
	alternates: {
		canonical: SITE_URL,
	},
	openGraph: {
		title: DEFAULT_TITLE,
		description: DEFAULT_DESCRIPTION,
		url: SITE_URL,
		siteName: SITE_NAME,
		locale: 'en_US',
		type: 'website',
		images: [SHARE_IMAGE],
	},
	twitter: {
		card: 'summary_large_image',
		title: DEFAULT_TITLE,
		description: DEFAULT_DESCRIPTION,
		images: [SHARE_IMAGE.url],
	},
	robots: {
		index: true,
		follow: true,
	},
	verification: {
		google: 'nBZKuzUOnZSEdJ3iDkp6z377KB_BJ9zeiKd921mhobE',
	},
};

export default function RootLayout({
	children,
}: Readonly<{
	children: ReactNode;
}>) {
	return (
		<html className="dark" lang="en" suppressHydrationWarning style={fontVariables}>
			<body className="antialiased" suppressHydrationWarning>
				<Script
					id="krona-theme-init"
					strategy="beforeInteractive"
					dangerouslySetInnerHTML={{ __html: KRONA_THEME_INIT_SCRIPT }}
				/>
				<Suspense fallback={null}>
					<GoogleAnalytics />
				</Suspense>
				<Suspense fallback={null}>
					<MetaPixel />
				</Suspense>
				<Suspense fallback={null}>
					<XPixel />
				</Suspense>
				<MicrosoftClarity />
				<CrispChat />
				<ApolloTracker />
				<Suspense fallback={null}>
					<AcquisitionCapture />
				</Suspense>
				<PurchaseEventDrain />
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
