'use client';

import * as React from 'react';
import { Box, Typography } from '@mui/joy';
import {
	Bell,
	ChevronRight,
	Compass,
	FileText,
	FolderKanban,
	ListChecks,
	Moon,
	Trophy,
	type LucideIcon,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { AiChatViewLink, AiViewKind } from '@/lib/ai/viewLinks';
import { kronaWidgetListItemSx } from '@/lib/kronaStyles';

const ENTITY_ICONS: Record<AiViewKind, LucideIcon> = {
	project: FolderKanban,
	task: ListChecks,
	note: FileText,
	routine: Moon,
	reminder: Bell,
	challenge: Trophy,
	page: Compass,
};

const ENTITY_KIND_LABEL: Record<AiViewKind, string> = {
	project: 'Project',
	task: 'Task',
	note: 'Note',
	routine: 'Routine',
	reminder: 'Reminder',
	challenge: 'Challenge',
	page: 'Page',
};

export type AiChatEntityRowProps = {
	view: AiChatViewLink;
	/** Optional subtitle, e.g. a deadline or status string. */
	subtitle?: string;
	/** Overrides default client-side navigation to `view.href`. */
	onNavigate?: (view: AiChatViewLink) => void;
	/** Optional action label shown instead of the navigation chevron. */
	trailingLabel?: string;
};

/**
 * Clickable, widget-styled row for an AI chat entity link (project, task,
 * note, routine, reminder, or challenge) — matches dashboard widget list
 * rows rather than the compact chat pill buttons.
 */
export default function AiChatEntityRow({
	view,
	subtitle,
	onNavigate,
	trailingLabel,
}: AiChatEntityRowProps) {
	const router = useRouter();
	const Icon = ENTITY_ICONS[view.kind] ?? FolderKanban;

	const handleClick = React.useCallback(() => {
		if (onNavigate) {
			onNavigate(view);
			return;
		}
		router.push(view.href);
	}, [onNavigate, router, view]);

	const handleKeyDown = React.useCallback(
		(event: React.KeyboardEvent<HTMLDivElement>) => {
			if (event.key === 'Enter' || event.key === ' ') {
				event.preventDefault();
				handleClick();
			}
		},
		[handleClick],
	);

	return (
		<Box
			role="button"
			tabIndex={0}
			onClick={handleClick}
			onKeyDown={handleKeyDown}
			sx={{
				...kronaWidgetListItemSx,
				display: 'flex',
				alignItems: 'center',
				gap: 1,
				p: 1,
				cursor: 'pointer',
				outline: 'none',
				'&:focus-visible': {
					boxShadow:
						'inset 0 0 0 2px var(--krona-widget-border-hover), var(--krona-widget-item-shadow)',
				},
			}}
		>
			<Box
				sx={{
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					flexShrink: 0,
					width: 32,
					height: 32,
					borderRadius: '10px',
					bgcolor: 'var(--krona-overlay-hover)',
					color: 'var(--krona-text)',
					zIndex: 1,
				}}
			>
				<Icon size={16} />
			</Box>
			<Box sx={{ minWidth: 0, flex: 1, zIndex: 1 }}>
				<Typography
					level="body-sm"
					sx={{
						color: 'var(--krona-text)',
						fontWeight: 600,
						overflow: 'hidden',
						textOverflow: 'ellipsis',
						whiteSpace: 'nowrap',
					}}
				>
					{view.title || view.label}
				</Typography>
				<Typography
					level="body-xs"
					sx={{
						color: 'var(--krona-text-muted)',
						overflow: 'hidden',
						textOverflow: 'ellipsis',
						whiteSpace: 'nowrap',
					}}
				>
					{subtitle || view.subtitle || ENTITY_KIND_LABEL[view.kind]}
				</Typography>
			</Box>
			<Box
				sx={{
					display: 'inline-flex',
					flexShrink: 0,
					color: 'var(--krona-text-muted)',
					zIndex: 1,
				}}
			>
				{trailingLabel ? (
					<Typography
						level="body-xs"
						sx={{ color: 'inherit', fontWeight: 700 }}
					>
						{trailingLabel}
					</Typography>
				) : (
					<ChevronRight size={16} />
				)}
			</Box>
		</Box>
	);
}
