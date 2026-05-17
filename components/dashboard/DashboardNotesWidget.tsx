'use client';

import * as React from 'react';
import NextLink from 'next/link';
import { Box, Typography, Button, IconButton } from '@mui/joy';
import { Plus, FileText } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { notePreview, noteTitle, type NoteRow } from '@/lib/notes';
import { kronaPrimaryIconButtonSx, kronaWidgetCardSx } from '@/lib/kronaStyles';

function WidgetTitle({ children }: { children: React.ReactNode }) {
	return (
		<Typography
			level="title-lg"
			sx={{
				color: 'var(--krona-text)',
				fontWeight: 700,
				fontFamily: 'Poppins, sans-serif',
			}}
		>
			{children}
		</Typography>
	);
}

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
		<Box
			sx={{
				...kronaWidgetCardSx,
				gridColumn: { xs: '1', md: '1' },
				gridRow: { md: '3' },
				order: { xs: 4, md: 'unset' },
				p: 3,
				minHeight: 0,
				height: { md: '100%' },
				display: 'flex',
				flexDirection: 'column',
			}}
		>
			<Box
				sx={{
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
					mb: 1,
					flexShrink: 0,
				}}
			>
				<NextLink href="/notes" style={{ textDecoration: 'none' }}>
					<WidgetTitle>Notes</WidgetTitle>
				</NextLink>
				<NextLink href="/notes?new=1" style={{ display: 'inline-flex' }}>
					<IconButton size="sm" aria-label="New note" sx={kronaPrimaryIconButtonSx}>
						<Plus size={16} />
					</IconButton>
				</NextLink>
			</Box>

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
						gap: 1,
						overflow: 'auto',
					}}
				>
					{notes.map((note) => (
						<NextLink
							key={note.id}
							href={`/notes?id=${note.id}`}
							style={{ textDecoration: 'none' }}
						>
							<Box
								sx={{
									borderRadius: '12px',
									border: '1px solid var(--krona-surface-border)',
									bgcolor: 'var(--krona-surface-bg)',
									p: 1.25,
									display: 'flex',
									flexDirection: 'column',
									gap: 0.35,
									'&:hover': {
										bgcolor: 'color-mix(in srgb, var(--krona-text) 12%, transparent)',
									},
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
						sx={{ color: 'var(--krona-text-muted)', mt: 'auto' }}
					>
						View all notes
					</Button>
				</Box>
			) : (
				<Box
					sx={{
						flex: 1,
						display: 'flex',
						flexDirection: 'column',
						alignItems: 'center',
						justifyContent: 'center',
						textAlign: 'center',
						gap: 1.5,
						py: 1,
					}}
				>
					<FileText
						size={40}
						strokeWidth={1.25}
						color="var(--krona-text)"
						style={{ opacity: 0.48 }}
						aria-hidden
					/>
					<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)', maxWidth: 240 }}>
						Capture ideas, specs, and meeting notes in one place.
					</Typography>
				</Box>
			)}
		</Box>
	);
}
