'use client';

import * as React from 'react';
import NextLink from 'next/link';
import { Box, Typography, Button, IconButton } from '@mui/joy';
import { Plus, FileText } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { notePreview, noteTitle, type NoteRow } from '@/lib/notes';
import {
	kronaPrimaryIconButtonSx,
	kronaWidgetListItemSx,
	kronaWidgetListScrollSx,
} from '@/lib/kronaStyles';
import DashboardWidgetEmpty from '@/components/dashboard/DashboardWidgetEmpty';
import {
	DashboardWidgetHeader,
	DashboardWidgetShell,
} from '@/components/dashboard/DashboardWidgetChrome';
import DashboardWidgetScrollArea from '@/components/dashboard/DashboardWidgetScrollArea';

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
						.limit(3);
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
				<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)' }}>
					Loading…
				</Typography>
			) : notes.length > 0 ? (
				<Box
					sx={{
						flex: 1,
						minHeight: 0,
						display: 'flex',
						flexDirection: 'column',
					}}
				>
					<DashboardWidgetScrollArea sx={kronaWidgetListScrollSx}>
					{notes.map((note) => (
						<NextLink
							key={note.id}
							href={`/notes?id=${note.id}`}
							style={{ textDecoration: 'none' }}
						>
							<Box
								sx={{
									...kronaWidgetListItemSx,
									p: 1.25,
									display: 'flex',
									flexDirection: 'column',
									gap: 0.35,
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
						</NextLink>
					))}
						<Button
							component={NextLink}
							href="/notes"
							size="sm"
							variant="plain"
							sx={{
								color: 'var(--krona-text-muted)',
								mt: 'auto',
								flexShrink: 0,
								alignSelf: 'center',
							}}
						>
							View all notes
						</Button>
					</DashboardWidgetScrollArea>
				</Box>
			) : (
				<DashboardWidgetEmpty icon={FileText}>
					Capture ideas, specs, and meeting notes in one place.
				</DashboardWidgetEmpty>
			)}
		</DashboardWidgetShell>
	);
}
