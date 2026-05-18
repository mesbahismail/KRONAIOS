'use client';

import * as React from 'react';
import NextLink from 'next/link';
import { Box, Typography, IconButton } from '@mui/joy';
import { Plus, FileText } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { notePreview, noteTitle, type NoteRow } from '@/lib/notes';
import {
	kronaPrimaryIconButtonSx,
	kronaWidgetListItemSx,
} from '@/lib/kronaStyles';
import DashboardWidgetEmpty from '@/components/dashboard/DashboardWidgetEmpty';
import { NotesCarouselSkeleton } from '@/components/dashboard/DashboardWidgetSkeletons';
import DashboardHorizontalScrollArea from '@/components/dashboard/DashboardHorizontalScrollArea';
import {
	DashboardWidgetHeader,
	DashboardWidgetShell,
} from '@/components/dashboard/DashboardWidgetChrome';

const NOTES_FETCH_LIMIT = 12;
/** ~3 cards visible with a peek of the 4th (gap 12px × 3 between slots). */
const NOTE_CARD_WIDTH = 'calc((100% - 36px) / 3.25)';

export default function DashboardNotesWidget() {
	const [notes, setNotes] = React.useState<NoteRow[]>([]);
	const [loading, setLoading] = React.useState(true);

	React.useEffect(() => {
		let cancelled = false;

		(async () => {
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
					if (!cancelled && data) setNotes(data as NoteRow[]);
				}
			} catch {
				/* table may not exist yet */
			} finally {
				if (!cancelled) setLoading(false);
			}
		})();

		return () => {
			cancelled = true;
		};
	}, []);

	return (
		<DashboardWidgetShell
			id="notes"
			sx={{
				minHeight: 0,
				height: { md: '100%' },
				display: 'flex',
				flexDirection: 'column',
			}}
		>
			<DashboardWidgetHeader
				widgetId="notes"
				title="Notes"
				href="/notes"
				mb={1.5}
				actions={
					<NextLink href="/notes?new=1" style={{ display: 'inline-flex' }}>
						<IconButton size="sm" aria-label="New note" sx={kronaPrimaryIconButtonSx}>
							<Plus size={16} />
						</IconButton>
					</NextLink>
				}
			/>

			{loading ? (
				<NotesCarouselSkeleton />
			) : notes.length > 0 ? (
				<DashboardHorizontalScrollArea
					sx={{
						gap: 1.5,
						minHeight: 72,
						scrollSnapType: 'x proximity',
						pb: 0.25,
					}}
				>
					{notes.map((note) => (
						<Box
							key={note.id}
							component={NextLink}
							href={`/notes?id=${note.id}`}
							sx={{
								flex: '0 0 auto',
								width: NOTE_CARD_WIDTH,
								minWidth: 112,
								maxWidth: 200,
								scrollSnapAlign: 'start',
								textDecoration: 'none',
								color: 'inherit',
							}}
						>
							<Box
								sx={{
									...kronaWidgetListItemSx,
									height: '100%',
									minHeight: 72,
									p: 1.25,
									display: 'flex',
									flexDirection: 'column',
									gap: 0.35,
									boxSizing: 'border-box',
								}}
							>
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
										overflow: 'hidden',
										textOverflow: 'ellipsis',
										whiteSpace: 'nowrap',
									}}
								>
									{notePreview(note.body, 64)}
								</Typography>
							</Box>
						</Box>
					))}
				</DashboardHorizontalScrollArea>
			) : (
				<DashboardWidgetEmpty icon={FileText}>
					Capture ideas, specs, and meeting notes in one place.
				</DashboardWidgetEmpty>
			)}
		</DashboardWidgetShell>
	);
}
