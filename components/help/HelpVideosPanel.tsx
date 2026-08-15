'use client';

import * as React from 'react';
import { Play } from 'lucide-react';
import KronaYoutubeModal from '@/components/krona/KronaYoutubeModal';

export type HelpVideoItem = {
	id: string;
	title: string;
	description?: string;
};

const HELP_VIDEOS: HelpVideoItem[] = [
	{
		id: '7X-21_G0yu0',
		title: 'Getting started with Krona',
		description: 'A quick walkthrough of the app.',
	},
	{
		id: 'WOA4pHSq_aA',
		title: 'Manage projects and tasks',
		description: 'Get started with projects.',
	},
	{
		id: '2oC5FcNpSB4',
		title: 'Setup Daily Challenges',
		description: 'Boost Your Productivity with Daily Challenges.',
	},
];

export default function HelpVideosPanel() {
	const [activeVideo, setActiveVideo] = React.useState<HelpVideoItem | null>(
		null,
	);

	return (
		<>
			<section className="min-w-0 overflow-hidden rounded-[24px] border border-[var(--krona-surface-border)] bg-[var(--krona-widget-bg)] p-5 shadow-[var(--krona-widget-shadow)] backdrop-blur-[var(--krona-widget-blur)] backdrop-saturate-150">
				<h2 className="text-xl font-semibold text-[var(--krona-text)]">
					Help videos
				</h2>
				<p className="mt-1 text-sm text-[var(--krona-text-muted)]">
					Watch short guides to learn Krona faster.
				</p>
				<ul className="mt-4 space-y-2">
					{HELP_VIDEOS.map((video) => (
						<li key={video.id} className="min-w-0">
							<button
								type="button"
								onClick={() => setActiveVideo(video)}
								className="relative isolate flex w-full min-w-0 items-center gap-3 overflow-hidden rounded-2xl border border-[var(--krona-surface-border)] bg-[var(--krona-widget-bg)] p-3 text-left shadow-[var(--krona-widget-item-shadow)] transition-[border-color,box-shadow] duration-200 before:pointer-events-none before:absolute before:inset-0 before:z-0 before:rounded-[inherit] before:bg-transparent before:transition-colors before:duration-200 hover:border-[var(--krona-widget-border-hover)] hover:before:bg-[var(--krona-widget-list-item-hover)]"
							>
								<span className="relative z-[1] aspect-video w-[8.25rem] shrink-0 overflow-hidden rounded-md bg-black/50">
									<img
										src={`https://i.ytimg.com/vi/${video.id}/mqdefault.jpg`}
										alt=""
										className="absolute inset-0 h-full w-full object-cover opacity-80"
									/>
									<span className="absolute inset-0 z-[1] flex items-center justify-center">
										<span className="flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white">
											<Play size={18} fill="currentColor" />
										</span>
									</span>
								</span>
								<span className="relative z-[1] min-w-0 flex-1 overflow-hidden">
									<span className="block truncate font-medium text-[var(--krona-text)]">
										{video.title}
									</span>
									{video.description ? (
										<span className="mt-0.5 block break-words text-sm text-[var(--krona-text-muted)]">
											{video.description}
										</span>
									) : null}
								</span>
							</button>
						</li>
					))}
				</ul>
			</section>

			<KronaYoutubeModal
				open={Boolean(activeVideo)}
				onClose={() => setActiveVideo(null)}
				videoId={activeVideo?.id ?? ''}
				title={activeVideo?.title ?? 'Help video'}
			/>
		</>
	);
}
