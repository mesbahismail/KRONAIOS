'use client';

import * as React from 'react';
import {
	Box,
	Typography,
	Input,
	Textarea,
	IconButton,
	List,
	ListItem,
	ListItemButton,
	ListItemContent,
	Button,
} from '@mui/joy';
import { Plus, Search, Trash2, FileText } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { noteTitle, type NoteRow } from '@/lib/notes';
import {
	kronaInputSx,
	kronaPrimaryButtonSx,
	kronaSecondaryIconButtonSx,
	kronaWidgetCardSx,
} from '@/lib/kronaStyles';

export default function NotesApp() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const [notes, setNotes] = React.useState<NoteRow[]>([]);
	const [activeId, setActiveId] = React.useState<string | null>(null);
	const [title, setTitle] = React.useState('');
	const [body, setBody] = React.useState('');
	const [query, setQuery] = React.useState('');
	const [loading, setLoading] = React.useState(true);
	const [saving, setSaving] = React.useState(false);
	const saveTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
	/** Prevents duplicate creates for one `?new=1` visit; cleared when `new` leaves the URL. */
	const creatingFromNewRef = React.useRef(false);

	const loadNotes = React.useCallback(async () => {
		const { data: userRes } = await supabase.auth.getUser();
		const user = userRes.user;
		if (!user) return;
		const { data, error } = await supabase
			.from('notes')
			.select('id, title, body, created_at, updated_at')
			.eq('user_id', user.id)
			.order('updated_at', { ascending: false });
		if (error) {
			console.warn('[notes] load failed', error.message);
			setLoading(false);
			return;
		}
		setNotes((data ?? []) as NoteRow[]);
		setLoading(false);
	}, []);

	React.useEffect(() => {
		void loadNotes();
	}, [loadNotes]);

	const selectNote = React.useCallback((note: NoteRow) => {
		setActiveId(note.id);
		setTitle(note.title);
		setBody(note.body);
		router.replace(`/notes?id=${note.id}`, { scroll: false });
	}, [router]);

	const createNote = React.useCallback(async () => {
		const { data: userRes } = await supabase.auth.getUser();
		const user = userRes.user;
		if (!user) return;
		const { data, error } = await supabase
			.from('notes')
			.insert({ user_id: user.id, title: '', body: '' })
			.select('id, title, body, created_at, updated_at')
			.single();
		if (error || !data) return;
		const row = data as NoteRow;
		setNotes((prev) => [row, ...prev]);
		selectNote(row);
	}, [selectNote]);

	React.useEffect(() => {
		const wantsNew = searchParams.get('new') === '1';

		if (!wantsNew) {
			creatingFromNewRef.current = false;
		} else if (!loading && !creatingFromNewRef.current) {
			creatingFromNewRef.current = true;
			void createNote().catch(() => {
				creatingFromNewRef.current = false;
			});
			return;
		}

		if (loading || wantsNew) return;

		const id = searchParams.get('id');
		if (id && notes.length > 0) {
			const found = notes.find((n) => n.id === id);
			if (found && found.id !== activeId) {
				setActiveId(found.id);
				setTitle(found.title);
				setBody(found.body);
			}
			return;
		}
		if (!activeId && notes[0]) {
			selectNote(notes[0]);
		}
	}, [loading, searchParams, notes, activeId, createNote, selectNote]);

	const persist = React.useCallback(
		async (id: string, nextTitle: string, nextBody: string) => {
			setSaving(true);
			const { data, error } = await supabase
				.from('notes')
				.update({ title: nextTitle, body: nextBody })
				.eq('id', id)
				.select('id, title, body, created_at, updated_at')
				.single();
			setSaving(false);
			if (!error && data) {
				const row = data as NoteRow;
				setNotes((prev) => {
					const rest = prev.filter((n) => n.id !== id);
					return [row, ...rest];
				});
			}
		},
		[],
	);

	const scheduleSave = React.useCallback(
		(nextTitle: string, nextBody: string) => {
			if (!activeId) return;
			if (saveTimer.current) clearTimeout(saveTimer.current);
			saveTimer.current = setTimeout(() => {
				void persist(activeId, nextTitle, nextBody);
			}, 600);
		},
		[activeId, persist],
	);

	const onTitleChange = (v: string) => {
		setTitle(v);
		scheduleSave(v, body);
	};

	const onBodyChange = (v: string) => {
		setBody(v);
		scheduleSave(title, v);
	};

	const deleteActive = async () => {
		if (!activeId) return;
		await supabase.from('notes').delete().eq('id', activeId);
		const rest = notes.filter((n) => n.id !== activeId);
		setNotes(rest);
		if (rest[0]) selectNote(rest[0]);
		else {
			setActiveId(null);
			setTitle('');
			setBody('');
			router.replace('/notes', { scroll: false });
		}
	};

	const filtered = notes.filter((n) => {
		const q = query.trim().toLowerCase();
		if (!q) return true;
		return (
			n.title.toLowerCase().includes(q) ||
			n.body.toLowerCase().includes(q)
		);
	});

	return (
		<Box
			sx={{
				display: 'flex',
				flex: 1,
				minHeight: 0,
				gap: 2,
				height: '100%',
			}}
		>
			<Box
				sx={{
					...kronaWidgetCardSx,
					width: { xs: '100%', md: 300 },
					flexShrink: 0,
					p: 2,
					display: { xs: activeId ? 'none' : 'flex', md: 'flex' },
					flexDirection: 'column',
					minHeight: 0,
					height: { md: '100%' },
				}}
			>
				<Box sx={{ display: 'flex', gap: 1, mb: 1.5 }}>
					<Input
						startDecorator={<Search size={16} />}
						placeholder="Search notes"
						value={query}
						onChange={(e) => setQuery(e.target.value)}
						sx={{ ...kronaInputSx, flex: 1 }}
					/>
					<IconButton aria-label="New note" onClick={() => void createNote()} sx={kronaPrimaryButtonSx}>
						<Plus size={18} />
					</IconButton>
				</Box>
				<List sx={{ flex: 1, overflow: 'auto', '--ListItem-radius': '12px' }}>
					{filtered.length === 0 ? (
						<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)', px: 1 }}>
							{loading ? 'Loading…' : 'No notes yet'}
						</Typography>
					) : (
						filtered.map((n) => (
							<ListItem key={n.id}>
								<ListItemButton
									selected={n.id === activeId}
									onClick={() => selectNote(n)}
									sx={{
										borderRadius: '12px',
										color: 'var(--krona-text)',
										'&.Mui-selected': {
											bgcolor: 'var(--krona-secondary-bg)',
										},
									}}
								>
									<ListItemContent>
										<Typography level="title-sm" sx={{ color: 'var(--krona-text)' }}>
											{noteTitle(n.title, n.body)}
										</Typography>
										<Typography level="body-xs" sx={{ color: 'var(--krona-text-muted)' }}>
											{new Date(n.updated_at).toLocaleDateString()}
										</Typography>
									</ListItemContent>
								</ListItemButton>
							</ListItem>
						))
					)}
				</List>
			</Box>

			<Box
				sx={{
					...kronaWidgetCardSx,
					flex: 1,
					minWidth: 0,
					p: { xs: 2, md: 4 },
					display: { xs: activeId ? 'flex' : 'none', md: 'flex' },
					flexDirection: 'column',
					minHeight: 0,
					height: { md: '100%' },
				}}
			>
				{activeId ? (
					<>
						<Box
							sx={{
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'space-between',
								mb: 2,
								flexShrink: 0,
							}}
						>
							<Typography level="body-xs" sx={{ color: 'var(--krona-text-muted)' }}>
								{saving ? 'Saving…' : 'Saved'}
							</Typography>
							<IconButton
								size="sm"
								aria-label="Delete note"
								onClick={() => void deleteActive()}
								sx={kronaSecondaryIconButtonSx}
							>
								<Trash2 size={16} />
							</IconButton>
						</Box>
						<Input
							placeholder="Title"
							value={title}
							onChange={(e) => onTitleChange(e.target.value)}
							sx={{
								...kronaInputSx,
								'--Input-radius': '8px',
								borderRadius: '8px',
								fontSize: '1.75rem',
								fontWeight: 700,
								mb: 2,
								bgcolor: 'transparent',
								border: 'none',
								'& input': {
									color: 'var(--krona-text)',
									fontWeight: 700,
									fontSize: { xs: '1.35rem', md: '1.75rem' },
								},
							}}
						/>
						<Textarea
							placeholder="Start writing…"
							value={body}
							onChange={(e) => onBodyChange(e.target.value)}
							minRows={12}
							sx={{
								flex: 1,
								minHeight: 280,
								'--Textarea-focusedThickness': '0px',
								border: 'none',
								bgcolor: 'transparent',
								fontSize: '1rem',
								lineHeight: 1.65,
								color: 'var(--krona-text)',
								'& textarea': {
									color: 'var(--krona-text)',
									minHeight: '100%',
								},
								'& textarea::placeholder': {
									color: 'var(--krona-text-muted)',
								},
							}}
						/>
					</>
				) : (
					<Box
						sx={{
							flex: 1,
							display: 'flex',
							flexDirection: 'column',
							alignItems: 'center',
							justifyContent: 'center',
							gap: 2,
							textAlign: 'center',
						}}
					>
						<FileText
							size={56}
							strokeWidth={1.25}
							color="var(--krona-text)"
							style={{ opacity: 0.48 }}
							aria-hidden
						/>
						<Typography level="title-md" sx={{ color: 'var(--krona-text)' }}>
							Your workspace for quick thoughts
						</Typography>
						<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)', maxWidth: 360 }}>
							Draft specs, client briefs, and daily logs — clean and distraction-free.
						</Typography>
						<Button onClick={() => void createNote()} sx={kronaPrimaryButtonSx}>
							Create note
						</Button>
					</Box>
				)}
			</Box>
		</Box>
	);
}
