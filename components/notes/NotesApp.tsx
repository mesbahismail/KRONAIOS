'use client';

import * as React from 'react';
import {
	Box,
	Typography,
	Input,
	IconButton,
	Button,
	Divider,
	Tooltip,
} from '@mui/joy';
import {
	Plus,
	Search,
	X,
	FileText,
	Table2,
	PanelLeftClose,
	PanelLeft,
} from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import {
	groupNotesByDate,
	formatNoteEditorTimestamp,
	formatNoteListMeta,
	normalizeNoteBody,
	noteListPreview,
	noteTitle,
	sanitizeNoteBodyForSave,
	type NoteRow,
} from '@/lib/notes';
import NoteBodyPanel, {
	type NoteBodyPanelHandle,
} from '@/components/notes/NoteBodyPanel';
import NoteProjectsMenu from '@/components/notes/NoteProjectsMenu';
import NoteTodoListButton from '@/components/notes/NoteTodoListButton';
import { notifyNotesUpdated } from '@/lib/kronaDataEvents';
import { kronaPlaceholders } from '@/lib/kronaPlaceholders';
import {
	resolveProjectIdsInNoteBody,
	syncAllProjectGroupsInNote,
} from '@/lib/noteProjectSync';
import NoteTextFormatMenu from '@/components/notes/NoteTextFormatMenu';
import NoteExportMenu from '@/components/notes/NoteExportMenu';
import NoteMoreMenu from '@/components/notes/NoteMoreMenu';
import KronaListDivider from '@/components/krona/KronaListDivider';
import KronaResizableSplitLayout from '@/components/krona/KronaResizableSplitLayout';
import { NotesPageSkeleton } from '@/components/krona/KronaPageSkeletons';
import {
	kronaControlTextSx,
	kronaPrimaryButtonSx,
	kronaPrimaryIconButtonSx,
	kronaSearchInputSx,
	kronaSecondaryIconButtonSx,
	kronaSideListScrollSx,
	kronaSideListToolbarRowSx,
} from '@/lib/kronaStyles';

const MOBILE_NAV_MQ = '(max-width: 899px)';

function isMobileNotesLayout() {
	return (
		typeof window !== 'undefined' &&
		window.matchMedia(MOBILE_NAV_MQ).matches
	);
}

export default function NotesApp() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const editorRef = React.useRef<NoteBodyPanelHandle>(null);

	const [notes, setNotes] = React.useState<NoteRow[]>([]);
	const [activeId, setActiveId] = React.useState<string | null>(null);
	const [title, setTitle] = React.useState('');
	const [body, setBody] = React.useState('');
	const bodyRef = React.useRef('');
	const setCurrentBody = React.useCallback((next: string) => {
		bodyRef.current = next;
		setBody(next);
	}, []);
	const [query, setQuery] = React.useState('');
	const [loading, setLoading] = React.useState(true);
	const [saving, setSaving] = React.useState(false);
	const [sidebarHidden, setSidebarHidden] = React.useState(false);
	const saveTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
	const projectSyncTimer = React.useRef<ReturnType<typeof setTimeout> | null>(
		null,
	);
	const creatingFromNewRef = React.useRef(false);
	const titleRef = React.useRef(title);
	const activeIdRef = React.useRef(activeId);
	const persistGenByIdRef = React.useRef<Map<string, number>>(new Map());
	/** Note id we just navigated to — ignore stale searchParams until replace lands. */
	const pendingUrlIdRef = React.useRef<string | null>(null);
	const prevSearchRef = React.useRef(searchParams.toString());
	titleRef.current = title;
	activeIdRef.current = activeId;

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
		const onNotesUpdated = () => void loadNotes();
		window.addEventListener('krona:notes-updated', onNotesUpdated);
		return () => window.removeEventListener('krona:notes-updated', onNotesUpdated);
	}, [loadNotes]);

	const persist = React.useCallback(
		async (id: string, nextTitle: string, nextBody: string) => {
			const nextGen = (persistGenByIdRef.current.get(id) ?? 0) + 1;
			persistGenByIdRef.current.set(id, nextGen);
			setSaving(true);
			const bodyToSave = sanitizeNoteBodyForSave(nextBody);
			const { data, error } = await supabase
				.from('notes')
				.update({ title: nextTitle, body: bodyToSave })
				.eq('id', id)
				.select('id, title, body, created_at, updated_at')
				.single();
			setSaving(false);
			if (persistGenByIdRef.current.get(id) !== nextGen) return;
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

	const applyNoteLocal = React.useCallback(
		(note: NoteRow) => {
			const prevId = activeIdRef.current;
			if (prevId && prevId !== note.id) {
				if (saveTimer.current) {
					clearTimeout(saveTimer.current);
					saveTimer.current = null;
				}
				void persist(prevId, titleRef.current, bodyRef.current);
			}
			setActiveId(note.id);
			setTitle(note.title);
			setCurrentBody(normalizeNoteBody(note.body));
		},
		[persist, setCurrentBody],
	);

	const selectNote = React.useCallback(
		(note: NoteRow) => {
			pendingUrlIdRef.current = note.id;
			applyNoteLocal(note);
			router.replace(`/notes?id=${note.id}`, { scroll: false });
		},
		[applyNoteLocal, router],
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
		const currentSearch = searchParams.toString();
		const searchChanged = currentSearch !== prevSearchRef.current;
		prevSearchRef.current = currentSearch;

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

		if (pendingUrlIdRef.current) {
			if (id === pendingUrlIdRef.current) {
				pendingUrlIdRef.current = null;
			} else if (!searchChanged) {
				// Click/create already applied locally; wait for router.replace.
				return;
			} else {
				pendingUrlIdRef.current = null;
			}
		}

		if (!id) {
			if (isMobileNotesLayout()) {
				if (activeIdRef.current) {
					setActiveId(null);
					setTitle('');
					setCurrentBody('');
				}
				return;
			}
			if (!activeIdRef.current && notes[0]) {
				selectNote(notes[0]);
			}
			return;
		}

		if (id === activeIdRef.current) return;
		const found = notes.find((n) => n.id === id);
		if (found) applyNoteLocal(found);
	}, [
		loading,
		searchParams,
		notes,
		createNote,
		selectNote,
		applyNoteLocal,
		setCurrentBody,
	]);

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
		setCurrentBody(v);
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
			setCurrentBody(linkedBody);
			patchActiveInList(title, linkedBody);
			scheduleSave(title, linkedBody);
		})();
		return () => {
			cancelled = true;
		};
		// Link legacy note project cards to DB rows when switching notes.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [activeId]);

	const insertBodyPrefix = (prefix: string) => {
		editorRef.current?.saveSelection();
		editorRef.current?.insertAtCursor(prefix);
	};

	const insertTable = () => {
		editorRef.current?.focus();
		editorRef.current?.insertTable(2, 2);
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
		if (rest[0]) {
			if (isMobileNotesLayout()) {
				pendingUrlIdRef.current = null;
				setActiveId(null);
				setTitle('');
				setCurrentBody('');
				router.replace('/notes', { scroll: false });
			} else {
				selectNote(rest[0]);
			}
		} else {
			pendingUrlIdRef.current = null;
			setActiveId(null);
			setTitle('');
			setCurrentBody('');
			router.replace('/notes', { scroll: false });
		}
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
		md: sidebarHidden ? 'none' : 'flex',
	} as const;
	const dividerDisplay = {
		xs: 'none',
		md: sidebarHidden ? 'none' : 'block',
	} as const;
	const editorDisplay = { xs: activeId ? 'flex' : 'none', md: 'flex' } as const;

	if (loading) {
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
				<NotesPageSkeleton />
			</Box>
		);
	}

	return (
		<KronaResizableSplitLayout
			dividerAriaLabel="Resize notes list and editor"
			sidebarDisplay={sidebarDisplay}
			dividerDisplay={dividerDisplay}
			detailDisplay={editorDisplay}
			detailSx={
				sidebarHidden
					? { pl: { xs: 0, md: 0 } }
					: undefined
			}
			sidebar={
				<>
					<Box sx={kronaSideListToolbarRowSx}>
					<Input
						startDecorator={<Search size={16} aria-hidden />}
						endDecorator={
							query.trim() ? (
								<IconButton
									size="sm"
									variant="plain"
									aria-label="Clear search"
									onClick={() => setQuery('')}
									sx={{
										'--IconButton-size': '28px',
										minWidth: 28,
										minHeight: 28,
										borderRadius: '999px',
										color: 'var(--krona-text-muted)',
										mr: -0.5,
										'&:hover': {
											color: 'var(--krona-text)',
											bgcolor: 'var(--krona-overlay-hover)',
										},
									}}
								>
									<X size={14} aria-hidden />
								</IconButton>
							) : null
						}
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
						...kronaSideListScrollSx,
						overflowY: listScrollable ? 'auto' : 'hidden',
					}}
				>
					{grouped.length === 0 ? (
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
													borderRadius: '14px',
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
				</>
			}
			detail={
				<>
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
											fontSize: 'calc(var(--krona-page-nav-title-font-size) - 4px)',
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
										gap: '8px',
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
									<Box
										component="span"
										aria-live="polite"
										sx={{
											display: saving ? 'inline' : 'none',
											ml: 0.25,
											color: 'var(--krona-text-muted)',
										}}
									>
										· Saving…
									</Box>
								</Typography>
								<Box
									sx={{
										display: 'flex',
										alignItems: 'center',
										gap: '8px',
										flexShrink: 0,
									}}
								>
									<NoteTextFormatMenu
										onPrepare={() => editorRef.current?.saveSelection()}
										onFormat={(format) => editorRef.current?.applyFormat(format)}
									/>
									<Tooltip title="Add project">
										<Box component="span" sx={{ display: 'inline-flex' }}>
											<NoteProjectsMenu
												body={body}
												onBodyChange={onBodyChange}
											/>
										</Box>
									</Tooltip>
									<NoteTodoListButton body={body} onBodyChange={onBodyChange} />
									<Tooltip title="Insert table">
										<IconButton
											size="sm"
											aria-label="Insert table"
											onClick={insertTable}
											sx={kronaSecondaryIconButtonSx}
										>
											<Table2 size={16} />
										</IconButton>
									</Tooltip>
									<Divider
										orientation="vertical"
										sx={{
											alignSelf: 'center',
											height: 22,
										}}
									/>
									<NoteExportMenu
										title={title}
										body={body}
										updatedAt={activeNote.updated_at}
									/>
									<Tooltip title={sidebarHidden ? 'Show sidebar' : 'Hide sidebar'}>
										<IconButton
											size="sm"
											onClick={() => setSidebarHidden((prev) => !prev)}
											aria-label={sidebarHidden ? 'Show sidebar' : 'Hide sidebar'}
											sx={{
												...kronaSecondaryIconButtonSx,
												display: { xs: 'none', md: 'inline-flex' },
												flexShrink: 0,
											}}
										>
											{sidebarHidden ? (
												<PanelLeft size={16} aria-hidden />
											) : (
												<PanelLeftClose size={16} aria-hidden />
											)}
										</IconButton>
									</Tooltip>
									<NoteMoreMenu
										onDuplicate={() => void duplicateActive()}
										onDelete={() => void deleteActive()}
									/>
								</Box>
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
								pb: { xs: 16, md: 20 },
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
								getCurrentBody={() => bodyRef.current}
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
				</>
			}
		/>
	);
}
