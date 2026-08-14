import type { Metadata } from 'next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { headers } from 'next/headers';
import { Suspense, type CSSProperties, type ReactNode } from 'react';
import Providers from '@/app/providers';
import AppRuntimeGate from '@/app/AppRuntimeGate';
import GoogleAnalytics from '@/components/GoogleAnalytics';
import MetaPixel from '@/components/MetaPixel';
import XPixel from '@/components/XPixel';
import XPixelInit from '@/components/XPixelInit';
import MicrosoftClarity from '@/components/MicrosoftClarity';
import CrispChat from '@/components/CrispChat';
import ApolloTracker from '@/components/ApolloTracker';
import LemonSqueezyAffiliate from '@/components/LemonSqueezyAffiliate';
import AcquisitionCapture from '@/components/AcquisitionCapture';
import PurchaseEventDrain from '@/components/analytics/PurchaseEventDrain';
import KronaThemeInit from '@/components/KronaThemeInit';
import '@/app/globals.css';
import FooterVisibility from '@/components/footer-visibility';
import { createClient } from '@/utils/supabase/server';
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

const LIGHTWEIGHT_ROUTE_PREFIXES = [
	'/landing',
	'/signin',
	'/login',
	'/auth',
	'/about',
	'/contact',
	'/terms',
	'/privacy',
	'/refund',
	'/subscribe',
	'/billing',
	'/complete-profile',
] as const;

function isLightweightRoute(pathname: string): boolean {
	return LIGHTWEIGHT_ROUTE_PREFIXES.some(
		(prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
	);
}

async function resolveAppRuntime(pathname: string): Promise<boolean> {
	// "/" is dual: public landing vs signed-in dashboard. Match page.tsx auth,
	// not the middleware access header (which is easy to drop on NextResponse.next).
	if (!pathname || pathname === '/') {
		const supabase = await createClient();
		const {
			data: { user },
		} = await supabase.auth.getUser();
		return Boolean(user);
	}
	return !isLightweightRoute(pathname);
}

export default async function RootLayout({
	children,
}: Readonly<{
	children: ReactNode;
}>) {
	const requestHeaders = await headers();
	const pathname = requestHeaders.get('x-krona-pathname') ?? '';
	const appRuntime = await resolveAppRuntime(pathname);
	const pageShell = (
		<div className="flex min-h-screen flex-col">
			<main className="flex flex-1 flex-col">
				<div className="w-full flex-1">{children}</div>
			</main>
			<FooterVisibility />
		</div>
	);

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
				<XPixelInit />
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
					<AppRuntimeGate enabled={appRuntime}>{pageShell}</AppRuntimeGate>
				</Providers>
				<SpeedInsights />
			</body>
		</html>
	);
}
