'use client';

import * as React from 'react';
import { X } from 'lucide-react';

type KronaYoutubeModalProps = {
	open: boolean;
	onClose: () => void;
	videoId: string;
	title?: string;
};

/** Full-screen YouTube embed modal (landing promo / Help Center videos). */
export default function KronaYoutubeModal({
	open,
	onClose,
	videoId,
	title = 'Video',
}: KronaYoutubeModalProps) {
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
			className="fixed inset-0 z-[2000] flex items-center justify-center p-4 sm:p-6"
			role="dialog"
			aria-modal="true"
			aria-label={title}
		>
			<button
				type="button"
				className="absolute inset-0 bg-black/70 backdrop-blur-sm"
				aria-label="Close video"
				onClick={onClose}
			/>
			<button
				type="button"
				onClick={onClose}
				aria-label="Close"
				className="fixed right-4 top-4 z-[2001] rounded-full p-3 text-white/70 transition hover:bg-white/10 hover:text-white sm:right-6 sm:top-6 sm:p-3.5"
			>
				<X size={24} strokeWidth={2.25} />
			</button>
			<div className="relative z-10 w-full max-w-4xl overflow-hidden rounded-xl shadow-2xl">
				<div className="aspect-video w-full overflow-hidden bg-black">
					<iframe
						title={title}
						src={`https://www.youtube.com/embed/${videoId}?autoplay=1`}
						allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
						allowFullScreen
						className="h-full w-full border-0"
					/>
				</div>
			</div>
		</div>
	);
}
