'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

const SCROLL_THRESHOLD_PX = 48;

export default function LandingStickyCta() {
	const [visible, setVisible] = React.useState(false);

	React.useEffect(() => {
		const onScroll = () => {
			setVisible(window.scrollY > SCROLL_THRESHOLD_PX);
		};

		onScroll();
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => window.removeEventListener('scroll', onScroll);
	}, []);

	return (
		<div
			className={`krona-landing-sticky-cta lg:hidden ${visible ? 'krona-landing-sticky-cta--visible' : ''}`}
			aria-hidden={!visible}
		>
			<Link
				href="/signin/signup"
				className="krona-btn-gradient krona-landing-cta-full inline-flex w-full items-center justify-center gap-2 py-3.5 text-base"
				tabIndex={visible ? 0 : -1}
			>
				Start 7 Days Free Trial
				<ArrowRight size={18} aria-hidden />
			</Link>
		</div>
	);
}
