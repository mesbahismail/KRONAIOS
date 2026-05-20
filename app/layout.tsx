import type { Metadata } from 'next';
import { Poppins } from 'next/font/google';
import { SpeedInsights } from '@vercel/speed-insights/next';

import Providers from '@/app/providers';
import '@/app/globals.css';
import FooterVisibility from '@/components/footer-visibility';

const poppins = Poppins({
	variable: '--font-geist-sans',
	weight: ['300', '400', '500', '600', '700', '800'],
	subsets: ['latin'],
});

const poppinsMono = Poppins({
	variable: '--font-geist-mono',
	weight: ['300', '400', '500', '600', '700', '800'],
	subsets: ['latin'],
});

export const metadata: Metadata = {
	title: 'Krona — Focus, projects & growth for freelancers',
	description:
		'Krona brings focus sessions, tasks, schedule, invoices, and performance into one premium workspace for freelancers and creators.',
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html className="dark" lang="en" suppressHydrationWarning>
			<head>
				<script
					dangerouslySetInnerHTML={{
						__html: `(function(){try{var t=localStorage.getItem('krona-theme');var r=document.documentElement;if(t==='light')r.classList.remove('dark');else if(t==='dark')r.classList.add('dark');}catch(e){}})();`,
					}}
				/>
			</head>
			<body
				className={`${poppins.variable} ${poppinsMono.variable} antialiased`}
				suppressHydrationWarning
			>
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
