'use client';

import * as React from 'react';
import KronaYoutubeModal from '@/components/krona/KronaYoutubeModal';

type LandingDemoModalProps = {
	open: boolean;
	onClose: () => void;
};

/** https://youtu.be/eNjpYZUnMOc */
const PROMO_VIDEO_ID = 'eNjpYZUnMOc';

export default function LandingDemoModal({ open, onClose }: LandingDemoModalProps) {
	return (
		<KronaYoutubeModal
			open={open}
			onClose={onClose}
			videoId={PROMO_VIDEO_ID}
			title="Krona promo video"
		/>
	);
}
