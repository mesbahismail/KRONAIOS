'use client';

import * as React from 'react';
import { X } from 'lucide-react';

type LandingDemoModalProps = {
	open: boolean;
	onClose: () => void;
};

const DEMO_VIDEO_ID = 'hQCkccXlF9w';

export default function LandingDemoModal({ open, onClose }: LandingDemoModalProps) {
	React.useEffect(() => {
		if (!open) return;
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') onClose();
		};
		document.body.style.overflow = 'hidden';
		window.addEventListener('keydown', onKey);
		return () => {
			document.body.style.overflow = '';
			window.removeEventListener('keydown', onKey);
		};
	}, [open, onClose]);

	if (!open) return null;

	return (
		<div
			className="fixed inset-0 z-[2000] flex items-center justify-center p-4 sm:p-8"
			role="dialog"
			aria-modal="true"
			aria-label="Krona demo video"
		>
			<button
				type="button"
				className="absolute inset-0 bg-black/60 backdrop-blur-sm"
				aria-label="Close demo"
				onClick={onClose}
			/>
			<div
				className="relative z-10 w-full max-w-4xl rounded-3xl border border-white/16 p-6 sm:p-8"
				style={{
					background: 'var(--krona-modal-bg)',
					backdropFilter: 'blur(32px) saturate(200%)',
				}}
			>
				<button
					type="button"
					onClick={onClose}
					aria-label="Close"
					className="absolute right-4 top-4 rounded-full p-2 text-white/48 transition hover:bg-white/8 hover:text-white/80"
				>
					<X size={20} />
				</button>
				<div className="aspect-video w-full overflow-hidden rounded-2xl bg-black/40">
					<iframe
						title="Krona demo"
						src={`https://www.youtube.com/embed/${DEMO_VIDEO_ID}?autoplay=1`}
						allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
						allowFullScreen
						className="h-full w-full min-w-[70%]"
					/>
				</div>
			</div>
		</div>
	);
}
