import type { Metadata } from 'next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { Suspense, type CSSProperties, type ReactNode } from 'react';
import Script from 'next/script';

import Providers from '@/app/providers';
import GoogleAnalytics from '@/components/GoogleAnalytics';
import MetaPixel from '@/components/MetaPixel';
import XPixel from '@/components/XPixel';
import MicrosoftClarity from '@/components/MicrosoftClarity';
import { X_PIXEL_ID } from '@/lib/analytics/x-constants';
import CrispChat from '@/components/CrispChat';
import ApolloTracker from '@/components/ApolloTracker';
import LemonSqueezyAffiliate from '@/components/LemonSqueezyAffiliate';
import AcquisitionCapture from '@/components/AcquisitionCapture';
import PurchaseEventDrain from '@/components/analytics/PurchaseEventDrain';
import KronaThemeInit from '@/components/KronaThemeInit';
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
		<html
			className="dark"
			data-krona-season="autumn"
			lang="en"
			suppressHydrationWarning
			style={fontVariables}
		>
			<body className="antialiased" suppressHydrationWarning>
				<KronaThemeInit />
				<Script id="x-pixel" strategy="beforeInteractive">
					{`
						!function(e,t,n,s,u,a){e.twq||(s=e.twq=function(){s.exe?s.exe.apply(s,arguments):s.queue.push(arguments);
						},s.version='1.1',s.queue=[],u=t.createElement(n),u.async=!0,u.src='https://static.ads-twitter.com/uwt.js',
						u.onload=function(){e.__kronaUwtReady=true;},a=t.getElementsByTagName(n)[0],a.parentNode.insertBefore(u,a))}(window,document,'script');
						twq('config','${X_PIXEL_ID}');
					`}
				</Script>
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
				<LemonSqueezyAffiliate />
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
