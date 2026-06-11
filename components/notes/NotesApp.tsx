'use client';

import * as React from 'react';
import {
	Box,
	Typography,
	Input,
	IconButton,
	Button,
	Divider,
	Dropdown,
	Menu,
	MenuButton,
	MenuItem,
	Tooltip,
} from '@mui/joy';
import {
	Plus,
	Search,
	Trash2,
	FileText,
	ChevronLeft,
	List,
	Copy,
	Table2,
	ListChecks,
} from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import {
	getProseBody,
	groupNotesByDate,
	formatNoteEditorTimestamp,
	formatNoteListMeta,
	mergeProseIntoBody,
	normalizeNoteBody,
	noteListPreview,
	noteTitle,
	type NoteRow,
} from '@/lib/notes';
import NoteBodyPanel, {
	type NoteBodyPanelHandle,
} from '@/components/notes/NoteBodyPanel';
import NoteProjectTasksMenu from '@/components/notes/NoteProjectTasksMenu';
import { notifyNotesUpdated } from '@/lib/kronaDataEvents';
import { kronaPlaceholders } from '@/lib/kronaPlaceholders';
import {
	resolveProjectIdsInNoteBody,
	syncAllProjectGroupsInNote,
} from '@/lib/noteProjectSync';
import { insertTableBlock } from '@/lib/noteTables';
import NoteTextFormatMenu from '@/components/notes/NoteTextFormatMenu';
import NoteExportMenu from '@/components/notes/NoteExportMenu';
import KronaListDivider from '@/components/krona/KronaListDivider';
import {
	kronaControlTextSx,
	kronaPrimaryButtonSx,
	kronaMenuSx,
	kronaPrimaryIconButtonSx,
	kronaSearchInputSx,
	kronaSecondaryIconButtonSx,
} from '@/lib/kronaStyles';

const SIDEBAR_WIDTH = 320;

export default function NotesApp() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const editorRef = React.useRef<NoteBodyPanelHandle>(null);

	const [notes, setNotes] = React.useState<NoteRow[]>([]);
	const [activeId, setActiveId] = React.useState<string | null>(null);
	const [title, setTitle] = React.useState('');
	const [body, setBody] = React.useState('');
	const [query, setQuery] = React.useState('');
	const [loading, setLoading] = React.useState(true);
	const [saving, setSaving] = React.useState(false);
	const saveTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
	const projectSyncTimer = React.useRef<ReturnType<typeof setTimeout> | null>(
		null,
	);
	const creatingFromNewRef = React.useRef(false);

	const activeNote = notes.find((n) => n.id === activeId) ?? null;

	const loadNotes = React.useCallback(async () => {
		const { data: userRes } = await supabase.auth.getUser();
		const user = userRes.user;
		if (!user) {
			setLoading(false);
			return;
		}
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

	const selectNote = React.useCallback(
		(note: NoteRow) => {
			setActiveId(note.id);
			setTitle(note.title);
			setBody(normalizeNoteBody(note.body));
			router.replace(`/notes?id=${note.id}`, { scroll: false });
		},
		[router],
	);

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
		notifyNotesUpdated();
		requestAnimationFrame(() => editorRef.current?.focus());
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
				setBody(normalizeNoteBody(found.body));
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
				notifyNotesUpdated();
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

	const scheduleProjectSync = React.useCallback((nextBody: string) => {
		if (projectSyncTimer.current) clearTimeout(projectSyncTimer.current);
		projectSyncTimer.current = setTimeout(() => {
			void syncAllProjectGroupsInNote(nextBody);
		}, 900);
	}, []);

	const patchActiveInList = React.useCallback(
		(nextTitle: string, nextBody: string) => {
			if (!activeId) return;
			setNotes((prev) =>
				prev.map((n) =>
					n.id === activeId ? { ...n, title: nextTitle, body: nextBody } : n,
				),
			);
		},
		[activeId],
	);

	const onTitleChange = (v: string) => {
		setTitle(v);
		patchActiveInList(v, body);
		scheduleSave(v, body);
	};

	const onBodyChange = (v: string) => {
		setBody(v);
		patchActiveInList(title, v);
		scheduleSave(title, v);
		scheduleProjectSync(v);
	};

	React.useEffect(() => {
		if (!activeId) return;
		let cancelled = false;
		void (async () => {
			const linkedBody = await resolveProjectIdsInNoteBody(body);
			if (cancelled || linkedBody === body) return;
			setBody(linkedBody);
			patchActiveInList(title, linkedBody);
			scheduleSave(title, linkedBody);
		})();
		return () => {
			cancelled = true;
		};
		// Link legacy note project cards to DB rows when switching notes.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [activeId]);

	const proseBody = React.useMemo(() => getProseBody(body), [body]);

	const onProseChange = (prose: string) => {
		const next = mergeProseIntoBody(prose, body);
		onBodyChange(next);
	};

	const insertBodyPrefix = (prefix: string) => {
		editorRef.current?.saveSelection();
		editorRef.current?.insertAtCursor(prefix);
	};

	const convertSelectionToChecklist = () => {
		editorRef.current?.saveSelection();
		editorRef.current?.convertSelectionToChecklist();
	};

	const convertSelectionToBulletList = () => {
		editorRef.current?.saveSelection();
		editorRef.current?.convertSelectionToBulletList();
	};

	const insertTable = (columns: number, dataRows: number) => {
		onProseChange(insertTableBlock(proseBody, columns, dataRows));
	};

	const duplicateActive = React.useCallback(async () => {
		if (!activeNote) return;
		const { data: userRes } = await supabase.auth.getUser();
		const user = userRes.user;
		if (!user) return;
		const copyTitle = activeNote.title.trim()
			? `${activeNote.title.trim()} (copy)`
			: '';
		const { data, error } = await supabase
			.from('notes')
			.insert({
				user_id: user.id,
				title: copyTitle,
				body: activeNote.body,
			})
			.select('id, title, body, created_at, updated_at')
			.single();
		if (error || !data) return;
		const row = data as NoteRow;
		setNotes((prev) => [row, ...prev]);
		selectNote(row);
		notifyNotesUpdated();
	}, [activeNote, selectNote]);

	const deleteActive = async () => {
		if (!activeId) return;
		await supabase.from('notes').delete().eq('id', activeId);
		const rest = notes.filter((n) => n.id !== activeId);
		setNotes(rest);
		notifyNotesUpdated();
		if (rest[0]) selectNote(rest[0]);
		else {
			setActiveId(null);
			setTitle('');
			setBody('');
			router.replace('/notes', { scroll: false });
		}
	};

	const backToList = () => {
		setActiveId(null);
		router.replace('/notes', { scroll: false });
	};

	const filtered = notes.filter((n) => {
		const q = query.trim().toLowerCase();
		if (!q) return true;
		return (
			n.title.toLowerCase().includes(q) ||
			n.body.toLowerCase().includes(q) ||
			noteTitle(n.title, n.body).toLowerCase().includes(q)
		);
	});

	const grouped = groupNotesByDate(filtered);
	const listScrollable = filtered.length > 0;
	const sidebarDisplay = {
		xs: activeId ? 'none' : 'flex',
		md: 'flex',
	} as const;
	const editorDisplay = { xs: activeId ? 'flex' : 'none', md: 'flex' } as const;

	return (
		<Box
			sx={{
				flex: 1,
				display: 'flex',
				flexDirection: 'row',
				height: '100%',
				minHeight: 0,
				minWidth: 0,
				width: '100%',
				maxWidth: '100%',
				overflow: 'hidden',
			}}
		>
			{/* Sidebar — search, add, and note list only */}
			<Box
				sx={{
					width: { xs: '100%', md: SIDEBAR_WIDTH },
					maxWidth: { xs: '100%', md: SIDEBAR_WIDTH },
					flex: {
						xs: '1 1 auto',
						md: `0 0 ${SIDEBAR_WIDTH}px`,
					},
					display: sidebarDisplay,
					flexDirection: 'column',
					minHeight: { xs: 0, md: 0 },
					maxHeight: '100%',
					height: { md: '100%' },
					minWidth: 0,
					overflow: 'hidden',
					pl: { xs: 0, md: 0 },
					pr: { xs: 0, md: 3 },
					borderRight: { md: '1px solid var(--krona-surface-border)' },
				}}
			>
				<Box
					sx={{
						py: 1.5,
						display: 'flex',
						alignItems: 'center',
						gap: 1,
						flexShrink: 0,
					}}
				>
					<Input
						startDecorator={<Search size={16} aria-hidden />}
						placeholder={kronaPlaceholders.search.notes}
						slotProps={{
							input: {
								placeholder: kronaPlaceholders.search.notes,
								'aria-label': kronaPlaceholders.search.notes,
							},
						}}
						value={query}
						onChange={(e) => setQuery(e.target.value)}
						sx={{
							...kronaSearchInputSx,
							flex: 1,
							minWidth: 0,
						}}
					/>
					<Tooltip title="New note">
						<IconButton
							size="sm"
							aria-label="New note"
							onClick={() => void createNote()}
							sx={{ ...kronaPrimaryIconButtonSx, flexShrink: 0 }}
						>
							<Plus size={16} />
						</IconButton>
					</Tooltip>
				</Box>

				<Box
					className={listScrollable ? 'krona-notes-list-scroll' : undefined}
					sx={{
						flex: 1,
						minHeight: 0,
						overflowY: listScrollable ? 'auto' : 'hidden',
						overflowX: 'hidden',
						overscrollBehavior: 'contain',
						py: 1.5,
						minWidth: 0,
						px: 0,
					}}
				>
					{loading ? (
						<Typography
							level="body-sm"
							sx={{ color: 'var(--krona-text-muted)', px: 2, py: 2 }}
						>
							Loading…
						</Typography>
					) : grouped.length === 0 ? (
						<Box
							sx={{
								display: 'flex',
								flexDirection: 'column',
								alignItems: 'center',
								textAlign: 'center',
								gap: 1.5,
								px: 3,
								py: 4,
							}}
						>
							<FileText
								size={48}
								strokeWidth={1.25}
								color="var(--krona-text)"
								style={{ opacity: 0.48 }}
								aria-hidden
							/>
							<Typography
								level="title-sm"
								sx={{ color: 'var(--krona-text)', fontWeight: 600 }}
							>
								{query.trim() ? 'No matching notes' : 'Your notes live here'}
							</Typography>
							<Typography
								level="body-sm"
								sx={{ color: 'var(--krona-text-muted)', maxWidth: 280 }}
							>
								{query.trim()
									? 'Try a different search term.'
									: 'Capture ideas, specs, and meeting notes in one place.'}
							</Typography>
						</Box>
					) : (
						grouped.map((group) => (
							<Box key={group.label} sx={{ mb: 1.5 }}>
								<Box sx={{ mb: 1 }}>
									<KronaListDivider label={group.label} compact />
								</Box>
								{group.notes.map((n) => {
									const selected = n.id === activeId;
									const displayTitle = noteTitle(n.title, n.body);
									const meta = formatNoteListMeta(n.updated_at);
									const preview = noteListPreview(n.body);

									return (
										<Box
											key={n.id}
											component="button"
											type="button"
											onClick={() => selectNote(n)}
											sx={{
												display: 'block',
												width: '100%',
												textAlign: 'left',
												border: 'none',
												cursor: 'pointer',
												bgcolor: 'transparent',
												color: 'inherit',
												font: 'inherit',
												p: 0,
												mb: 0.25,
											}}
										>
											<Box
												sx={{
													px: 1.5,
													py: 1,
													borderRadius: '10px',
													bgcolor: selected
														? 'var(--krona-secondary-bg)'
														: 'transparent',
													'&:hover': {
														bgcolor: selected
															? 'var(--krona-secondary-bg)'
															: 'rgba(128, 128, 128, 0.12)',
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
													{displayTitle}
												</Typography>
												<Typography
													level="body-xs"
													sx={{
														color: 'var(--krona-text-muted)',
														mt: 0.35,
														overflow: 'hidden',
														textOverflow: 'ellipsis',
														whiteSpace: 'nowrap',
														fontSize: 12,
													}}
												>
													{meta}
													{preview !== 'No content yet' ? ` · ${preview}` : ''}
												</Typography>
											</Box>
										</Box>
									);
								})}
							</Box>
						))
					)}
				</Box>

				<Box
					sx={{
						px: 2,
						py: 1,
						borderTop: '1px solid var(--krona-surface-border)',
						flexShrink: 0,
						display: { xs: 'block', md: 'none' },
					}}
				>
					<Typography level="body-xs" sx={{ color: 'var(--krona-text-muted)' }}>
						{notes.length} {notes.length === 1 ? 'note' : 'notes'}
					</Typography>
				</Box>
			</Box>

			{/* Editor */}
			<Box
				sx={{
					flex: 1,
					minWidth: 0,
					display: editorDisplay,
					flexDirection: 'column',
					minHeight: 0,
					maxHeight: '100%',
					height: { md: '100%' },
					overflow: 'hidden',
					pl: { xs: 0, md: '36px' },
					pr: { xs: 0, md: 0 },
				}}
			>
				{activeId && activeNote ? (
					<Box
						sx={{
							display: 'flex',
							flexDirection: 'column',
							flex: 1,
							minHeight: 0,
							overflow: 'hidden',
						}}
					>
						<Box
							sx={{
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'space-between',
								gap: 1,
								px: { xs: 1, md: 2 },
								py: 1,
								borderBottom: '1px solid var(--krona-surface-border)',
								flexShrink: 0,
								minWidth: 0,
								maxWidth: '100%',
								overflow: 'hidden',
							}}
						>
							<Box
								sx={{
									flex: 1,
									minWidth: 0,
									display: 'flex',
									alignItems: 'center',
									gap: 0.75,
								}}
							>
								<IconButton
									size="sm"
									aria-label="Back to notes list"
									onClick={backToList}
									sx={{
										...kronaSecondaryIconButtonSx,
										display: { xs: 'inline-flex', md: 'none' },
										flexShrink: 0,
									}}
								>
									<ChevronLeft size={18} />
								</IconButton>

								<Input
									className="krona-note-title"
									placeholder={kronaPlaceholders.notes.untitled}
									slotProps={{
										input: {
											placeholder: kronaPlaceholders.notes.untitled,
											'aria-label': 'Note title',
										},
									}}
									value={title}
									onChange={(e) => onTitleChange(e.target.value)}
									onKeyDown={(e) => e.stopPropagation()}
									sx={{
										flex: 1,
										minWidth: 0,
										'--Input-radius': '0',
										'--Input-minHeight': 'auto',
										minHeight: 'auto',
										border: 'none',
										bgcolor: 'transparent',
										boxShadow: 'none',
										px: 0,
										py: 0,
										'&::before': { display: 'none' },
										'& input': {
											color: 'var(--krona-text)',
											fontWeight: 600,
											fontSize: 'var(--krona-page-nav-title-font-size)',
											lineHeight: 1.15,
											padding: 0,
											width: '100%',
										},
										'& input::placeholder': {
											color: 'var(--krona-note-title-placeholder-color)',
											opacity: 1,
										},
										'& input:not(:placeholder-shown)::placeholder': {
											opacity: 0,
										},
									}}
								/>
							</Box>

							<Box
								sx={{
									display: 'flex',
									alignItems: 'center',
									gap: 1.25,
									flexShrink: 0,
									minWidth: 0,
								}}
							>
								<Typography
									level="body-xs"
									sx={{
										color: 'var(--krona-text-muted)',
										...kronaControlTextSx,
										fontSize: 12,
										lineHeight: 1.15,
										whiteSpace: 'nowrap',
										flexShrink: 1,
										minWidth: 0,
										overflow: 'hidden',
										textOverflow: 'ellipsis',
										display: { xs: 'none', sm: 'block' },
										maxWidth: { sm: 200, md: 280, lg: 'none' },
									}}
								>
									Last edited{' '}
									{formatNoteEditorTimestamp(activeNote.updated_at)}
									{saving ? ' · Saving…' : ''}
								</Typography>
								<NoteTextFormatMenu
									onPrepare={() => editorRef.current?.saveSelection()}
									onFormat={(format) => editorRef.current?.applyFormat(format)}
								/>
								<Tooltip title="Add tasks folder or project">
									<Box component="span" sx={{ display: 'inline-flex' }}>
										<NoteProjectTasksMenu
											body={body}
											onBodyChange={onBodyChange}
										/>
									</Box>
								</Tooltip>
								<Tooltip title="Turn selection into tasks">
									<IconButton
										size="sm"
										aria-label="Turn selection into tasks"
										onMouseDown={(e) => e.preventDefault()}
										onClick={convertSelectionToChecklist}
										sx={kronaSecondaryIconButtonSx}
									>
										<ListChecks size={16} />
									</IconButton>
								</Tooltip>
								<Tooltip title="Turn selection into bullet list">
									<IconButton
										size="sm"
										aria-label="Turn selection into bullet list"
										onMouseDown={(e) => e.preventDefault()}
										onClick={convertSelectionToBulletList}
										sx={kronaSecondaryIconButtonSx}
									>
										<List size={16} />
									</IconButton>
								</Tooltip>
								<Tooltip title="Insert table">
									<Box component="span" sx={{ display: 'inline-flex' }}>
										<Dropdown>
											<MenuButton
												slots={{ root: IconButton }}
												slotProps={{
													root: {
														size: 'sm',
														'aria-label': 'Insert table',
														sx: kronaSecondaryIconButtonSx,
													},
												}}
											>
												<Table2 size={16} />
											</MenuButton>
											<Menu placement="bottom-end" sx={kronaMenuSx}>
												<MenuItem
													disabled
													sx={{ fontSize: 12, fontWeight: 600, opacity: 0.7 }}
												>
													Table size
												</MenuItem>
												<MenuItem onClick={() => insertTable(2, 2)}>
													2 columns × 2 rows
												</MenuItem>
												<MenuItem onClick={() => insertTable(3, 3)}>
													3 columns × 3 rows
												</MenuItem>
												<MenuItem onClick={() => insertTable(4, 4)}>
													4 columns × 4 rows
												</MenuItem>
												<MenuItem onClick={() => insertTable(3, 5)}>
													3 columns × 5 rows
												</MenuItem>
											</Menu>
										</Dropdown>
									</Box>
								</Tooltip>
								<Tooltip title="Duplicate note">
									<IconButton
										size="sm"
										aria-label="Duplicate note"
										onClick={() => void duplicateActive()}
										sx={kronaSecondaryIconButtonSx}
									>
										<Copy size={16} />
									</IconButton>
								</Tooltip>
								<NoteExportMenu
									title={title}
									body={body}
									updatedAt={activeNote.updated_at}
								/>
								<Divider
									orientation="vertical"
									sx={{
										mx: 0.75,
										alignSelf: 'center',
										height: 22,
									}}
								/>
								<Tooltip title="Delete note">
									<IconButton
										size="sm"
										aria-label="Delete note"
										onClick={() => void deleteActive()}
										sx={kronaSecondaryIconButtonSx}
									>
										<Trash2 size={16} />
									</IconButton>
								</Tooltip>
							</Box>
						</Box>

						<Box
							className="krona-note-editor-scroll"
							sx={{
								flex: 1,
								minHeight: 0,
								overflowY: 'auto',
								overflowX: 'hidden',
								overscrollBehavior: 'contain',
								WebkitOverflowScrolling: 'touch',
								pt: { xs: 2, md: 3 },
								pb: { xs: 2, md: 3 },
								px: { xs: 1, md: 2 },
								display: 'flex',
								flexDirection: 'column',
								width: '100%',
								minWidth: 0,
								boxSizing: 'border-box',
							}}
						>
							<NoteBodyPanel
								key={activeId}
								ref={editorRef}
								body={body}
								onBodyChange={onBodyChange}
							/>
						</Box>
					</Box>
				) : (
					<Box
						sx={{
							flex: 1,
							display: { xs: 'none', md: 'flex' },
							flexDirection: 'column',
							alignItems: 'center',
							justifyContent: 'center',
							gap: 2,
							textAlign: 'center',
							px: 3,
						}}
					>
						<FileText
							size={56}
							strokeWidth={1.15}
							color="var(--krona-text)"
							style={{ opacity: 0.35 }}
							aria-hidden
						/>
						<Typography
							level="title-lg"
							sx={{ color: 'var(--krona-text)', fontWeight: 600 }}
						>
							Select a note
						</Typography>
						<Typography
							level="body-sm"
							sx={{ color: 'var(--krona-text-muted)', maxWidth: 320 }}
						>
							Pick a note from the list or create a new one to start writing.
						</Typography>
						<Button
							startDecorator={<Plus size={16} />}
							onClick={() => void createNote()}
							sx={kronaPrimaryButtonSx}
						>
							New note
						</Button>
					</Box>
				)}
			</Box>
		</Box>
	);
}
