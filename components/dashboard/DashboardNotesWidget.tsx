'use client';

import * as React from 'react';
import NextLink from 'next/link';
import { Box, Typography, IconButton } from '@mui/joy';
import { Plus, FileText, ArrowRight } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { notePreview, noteTitle, type NoteRow } from '@/lib/notes';
import {
	kronaPrimaryIconButtonSx,
	kronaWidgetHorizontalCardSx,
	kronaWidgetHorizontalStripLinkStyle,
	kronaWidgetViewAllCardSx,
} from '@/lib/kronaStyles';
import DashboardWidgetEmpty from '@/components/dashboard/DashboardWidgetEmpty';
import { NotesListSkeleton } from '@/components/dashboard/DashboardWidgetSkeletons';
import { useDashboardDataOptional } from '@/components/dashboard/DashboardDataProvider';
import {
	DashboardWidgetHeader,
	DashboardWidgetShell,
} from '@/components/dashboard/DashboardWidgetChrome';
import KronaHorizontalScrollStrip from '@/components/krona/KronaHorizontalScrollStrip';
import { useKronaLayoutMode } from '@/components/KronaLayoutModeProvider';
import { useAiChat } from '@/components/ai/AiChatProvider';

const NOTES_FETCH_LIMIT = 8;

export default function DashboardNotesWidget() {
	const { isDesktopDashboard } = useKronaLayoutMode();
	const { hasAccess } = useAiChat();
	const dashboard = useDashboardDataOptional();
	const [localNotes, setLocalNotes] = React.useState<NoteRow[]>([]);
	const [localLoading, setLocalLoading] = React.useState(true);
	const notes = dashboard ? dashboard.notes : localNotes;
	const loading = dashboard ? dashboard.loading : localLoading;
	const locked = hasAccess === false;

	React.useEffect(() => {
		if (dashboard || locked) return;

		let cancelled = false;

		const load = async () => {
			try {
				const { data: userRes } = await supabase.auth.getUser();
				const user = userRes.user;
				if (user) {
					const { data } = await supabase
						.from('notes')
						.select('id, title, body, created_at, updated_at')
						.eq('user_id', user.id)
						.order('updated_at', { ascending: false })
						.limit(NOTES_FETCH_LIMIT);
					if (!cancelled && data) setLocalNotes(data as NoteRow[]);
				}
			} catch {
				/* table may not exist yet */
			} finally {
				if (!cancelled) setLocalLoading(false);
			}
		};

		void load();
		const onRefresh = () => void load();
		window.addEventListener('focus', onRefresh);
		window.addEventListener('krona:notes-updated', onRefresh);
		return () => {
			cancelled = true;
			window.removeEventListener('focus', onRefresh);
			window.removeEventListener('krona:notes-updated', onRefresh);
		};
	}, [dashboard, locked]);

	return (
		<DashboardWidgetShell
			id="notes"
			sx={{
				minHeight: 0,
				height: isDesktopDashboard ? '100%' : 'auto',
				display: 'flex',
				flexDirection: 'column',
			}}
		>
			<DashboardWidgetHeader
				widgetId="notes"
				title="Notes"
				href={locked ? '/subscribe?feature=notes' : '/notes'}
				actions={
					locked ? null : (
						<NextLink href="/notes?new=1" style={{ display: 'inline-flex' }}>
							<IconButton size="sm" aria-label="New note" sx={kronaPrimaryIconButtonSx}>
								<Plus size={16} />
							</IconButton>
						</NextLink>
					)
				}
			/>

			{locked ? (
				<DashboardWidgetEmpty icon={FileText}>
					Capture ideas, specs, and meeting notes in one place.
				</DashboardWidgetEmpty>
			) : loading ? (
				<Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
					<NotesListSkeleton />
				</Box>
			) : notes.length > 0 ? (
				<KronaHorizontalScrollStrip
					sx={{
						gap: 1.25,
						flex: 1,
						minHeight: 0,
						alignItems: 'stretch',
					}}
				>
					{notes.map((note) => (
						<NextLink
							key={note.id}
							href={`/notes?id=${note.id}`}
							style={kronaWidgetHorizontalStripLinkStyle}
						>
							<Box
								sx={{
									...kronaWidgetHorizontalCardSx,
									p: 1.5,
									display: 'flex',
									flexDirection: 'column',
									justifyContent: 'space-between',
									gap: 0.75,
									height: '100%',
								}}
							>
								<Box sx={{ minWidth: 0 }}>
									<Typography
										level="title-sm"
										sx={{
											color: 'var(--krona-text)',
											fontWeight: 600,
											overflow: 'hidden',
											textOverflow: 'ellipsis',
											whiteSpace: 'nowrap',
										}}
									>
										{noteTitle(note.title, note.body)}
									</Typography>
									<Typography
										level="body-xs"
										sx={{
											color: 'var(--krona-text-muted)',
											mt: 0.5,
											overflow: 'hidden',
											display: '-webkit-box',
											WebkitLineClamp: 3,
											WebkitBoxOrient: 'vertical',
											lineHeight: 1.45,
										}}
									>
										{notePreview(note.body, 96)}
									</Typography>
								</Box>
							</Box>
						</NextLink>
					))}
					<NextLink href="/notes" style={kronaWidgetHorizontalStripLinkStyle}>
						<Box sx={kronaWidgetViewAllCardSx}>
							<Typography level="body-sm" sx={{ fontWeight: 600, color: 'inherit' }}>
								View all
							</Typography>
							<ArrowRight size={18} aria-hidden />
						</Box>
					</NextLink>
				</KronaHorizontalScrollStrip>
			) : (
				<Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
					<DashboardWidgetEmpty icon={FileText}>
						Capture ideas, specs, and meeting notes in one place.
					</DashboardWidgetEmpty>
				</Box>
			)}
		</DashboardWidgetShell>
	);
}
