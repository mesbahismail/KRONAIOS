'use client';

import * as React from 'react';
import { Box, IconButton, Input, Tooltip, Typography } from '@mui/joy';
import { Clock, Edit, GripVertical, Plus, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import KronaTaskCheckbox from '@/components/krona/KronaTaskCheckbox';
import NoteContentEditor, {
	type NoteContentEditorHandle,
} from '@/components/notes/NoteContentEditor';
import {
	addChecklistItemAtGroup,
	convertProseSelectionToChecklist,
	getNoteBodyBlocksForEditor,
	insertTodoListGroup,
	reorderNoteBodyBlocks,
	removeChecklistLine,
	removeProjectTaskGroupAt,
	renameProjectTaskGroupAt,
	setChecklistItemText,
	toggleChecklistLine,
	updateNoteBodyBlocks,
	updateProseBlockAt,
	type ChecklistGroup,
	type ChecklistLine,
	type NoteBodyBlock,
} from '@/lib/notes';
import { kronaPlaceholders } from '@/lib/kronaPlaceholders';
import { formatReminderDateTime } from '@/lib/reminderOrder';
import { projectsDeepLink } from '@/lib/reminderSync';
import { supabase } from '@/lib/supabaseClient';
import { formatDecimalHoursLabel } from '@/lib/taskTime';
import {
	kronaPrimaryIconButtonSx,
	kronaSearchInputSx,
	kronaSecondaryIconButtonSx,
	kronaTaskListCheckboxContentGap,
	kronaTaskListNameDetailsGap,
	kronaTaskListRowSx,
	kronaToolbarRowSx,
	kronaWidgetCardSx,
} from '@/lib/kronaStyles';

const noteEmbedCardSx = {
	...kronaWidgetCardSx,
	height: 'auto',
	maxHeight: 'none',
	overflow: 'visible',
	flexShrink: 0,
} as const;

const kronaDeleteIconButtonSx = {
	...kronaSecondaryIconButtonSx,
	color: '#f87171',
	borderColor: 'color-mix(in srgb, #f87171 45%, transparent)',
	'&:hover': {
		bgcolor: 'rgba(248, 113, 113, 0.14)',
		color: '#ef4444',
		opacity: 1,
	},
} as const;

const noteTaskRowDeleteButtonSx = {
	...kronaSecondaryIconButtonSx,
	minHeight: 32,
	height: 32,
	width: 32,
	minWidth: 32,
} as const;

function checklistGroupIndex(blocks: NoteBodyBlock[], blockIndex: number): number {
	let index = 0;
	for (let i = 0; i < blockIndex; i += 1) {
		if (blocks[i]?.type === 'checklist') index += 1;
	}
	return index;
}

function TaskRow({
	item,
	body,
	onBodyChange,
}: {
	item: ChecklistLine;
	body: string;
	onBodyChange: (next: string) => void;
}) {
	const update = (nextBody: string) => onBodyChange(nextBody);
	const hasHours = item.assignedHours != null && item.assignedHours > 0;

	return (
		<Box
			className="krona-task-list-row"
			sx={{
				...kronaTaskListRowSx(),
				display: 'flex',
				alignItems: 'center',
				gap: 1,
				minWidth: 0,
				py: 1,
			}}
		>
			<KronaTaskCheckbox
				checked={item.checked}
				onChange={() => update(toggleChecklistLine(body, item.id))}
				aria-label={item.checked ? 'Mark incomplete' : 'Mark complete'}
			/>
			<Box
				sx={{
					flex: 1,
					minWidth: 0,
					display: 'flex',
					flexDirection: 'column',
					justifyContent: 'center',
					ml: kronaTaskListCheckboxContentGap,
					gap: kronaTaskListNameDetailsGap,
				}}
			>
				<Input
					className="krona-note-inline"
					value={item.text}
					onChange={(e) =>
						update(setChecklistItemText(body, item.id, e.target.value))
					}
					onKeyDown={(e) => e.stopPropagation()}
					placeholder={kronaPlaceholders.notes.task}
					sx={{
						flex: 1,
						minWidth: 0,
						'--Input-radius': '8px',
						'--Input-minHeight': 'auto',
						minHeight: 'auto',
						border: 'none',
						bgcolor: 'transparent',
						boxShadow: 'none',
						py: 0,
						px: 0,
						'& input': {
							minWidth: 0,
							width: '100%',
							userSelect: 'text',
							color: 'var(--krona-text)',
							whiteSpace: 'normal',
							wordBreak: 'break-word',
							overflowWrap: 'anywhere',
							lineHeight: 1.35,
							maxHeight: 'calc(1.35em * 2)',
							overflow: 'hidden',
							cursor: 'text',
							textDecoration: item.checked ? 'line-through' : 'none',
							opacity: item.checked ? 0.65 : 1,
							py: 0,
							px: 0,
						},
					}}
				/>
				{hasHours ? (
					<Box
						sx={{
							display: 'flex',
							alignItems: 'center',
							gap: 0.5,
							flexShrink: 0,
							color: 'var(--krona-text-64)',
						}}
					>
						<Clock size={14} color="var(--krona-text-64)" aria-hidden />
						<Typography
							level="body-sm"
							sx={{ color: 'inherit', fontSize: 13, lineHeight: 1.35 }}
						>
							{formatDecimalHoursLabel(0)}
						</Typography>
						<Typography
							level="body-sm"
							sx={{ color: 'inherit', fontSize: 13, lineHeight: 1.35 }}
						>
							/
						</Typography>
						<Typography
							level="body-sm"
							sx={{ color: 'inherit', fontSize: 13, lineHeight: 1.35 }}
						>
							{formatDecimalHoursLabel(item.assignedHours!)}
						</Typography>
					</Box>
				) : null}
			</Box>
			<IconButton
				size="sm"
				aria-label="Remove task"
				onClick={() => update(removeChecklistLine(body, item.id))}
				sx={noteTaskRowDeleteButtonSx}
			>
				<Trash2 size={16} />
			</IconButton>
		</Box>
	);
}

function AddTaskToolbar({
	onAdd,
}: {
	onAdd: (name: string, hours: number) => void;
}) {
	const [name, setName] = React.useState('');
	const [hours, setHours] = React.useState(0);
	const nameInputRef = React.useRef<HTMLInputElement>(null);

	const submit = () => {
		const trimmed = name.trim();
		if (!trimmed) return;
		onAdd(trimmed, hours);
		setName('');
		setHours(0);
		nameInputRef.current?.focus();
	};

	return (
		<Box sx={{ ...kronaToolbarRowSx, mb: 0.5 }}>
			<Input
				placeholder={kronaPlaceholders.projects.taskName}
				slotProps={{ input: { ref: nameInputRef } }}
				value={name}
				onChange={(e) => setName(e.target.value)}
				onKeyDown={(e) => {
					if (e.key === 'Enter') submit();
					e.stopPropagation();
				}}
				sx={{
					...kronaSearchInputSx,
					flex: 1,
					minWidth: 0,
					color: 'var(--krona-text)',
					'& input': { color: 'var(--krona-text)' },
					'& input::placeholder': { color: 'var(--krona-text-64)' },
				}}
			/>
			<Input
				placeholder={kronaPlaceholders.projects.hours}
				type="number"
				startDecorator={<Clock size={16} color="var(--krona-text-64)" aria-hidden />}
				value={hours || ''}
				onChange={(e) => setHours(Number(e.target.value) || 0)}
				onKeyDown={(e) => {
					if (e.key === 'Enter') submit();
					e.stopPropagation();
				}}
				slotProps={{
					input: {
						min: 0,
						step: 0.5,
					},
				}}
				sx={{
					...kronaSearchInputSx,
					width: { xs: 120, sm: 160 },
					flexShrink: 0,
					color: 'var(--krona-text)',
					'& input': { color: 'var(--krona-text)' },
					'& input::placeholder': { color: 'var(--krona-text-64)' },
				}}
			/>
			<Tooltip title="Add task">
				<IconButton aria-label="Add task" onClick={submit} sx={kronaPrimaryIconButtonSx}>
					<Plus size={16} />
				</IconButton>
			</Tooltip>
		</Box>
	);
}

function groupLabel(group: ChecklistGroup): string {
	if (group.isTaskFolder) return 'Tasks folder';
	if (group.projectId) return 'Project';
	if (group.noteOnly) return 'Note project';
	return 'Tasks';
}

function TaskGroupCard({
	group,
	groupIndex,
	groupKey,
	body,
	onBodyChange,
	projectDeadline,
	onEditProject,
	dragHandle,
}: {
	group: ChecklistGroup;
	groupIndex: number;
	groupKey: string;
	body: string;
	onBodyChange: (next: string) => void;
	projectDeadline?: string | null;
	onEditProject?: () => void;
	dragHandle: React.ReactNode;
}) {
	const update = (nextBody: string) => onBodyChange(nextBody);

	return (
		<Box sx={noteEmbedCardSx}>
			<Box
				sx={{
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
					gap: 1.5,
					px: 2,
					py: 1.25,
					borderBottom: '1px solid var(--krona-surface-border)',
				}}
			>
				<Box
					sx={{
						minWidth: 0,
						flex: 1,
						display: 'flex',
						flexDirection: 'column',
						gap: 0.125,
						justifyContent: 'center',
					}}
				>
					{group.projectName !== null ? (
						<Input
							className="krona-note-inline"
							value={group.projectName}
							onChange={(e) =>
								update(
									renameProjectTaskGroupAt(body, groupIndex, e.target.value),
								)
							}
							onKeyDown={(e) => e.stopPropagation()}
							placeholder={
								group.isTaskFolder
									? kronaPlaceholders.notes.folderName
									: kronaPlaceholders.notes.projectName
							}
							sx={{
								width: '100%',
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
									fontSize: '18px',
									lineHeight: 1.2,
									padding: 0,
								},
								'& input::placeholder': {
									color: 'var(--krona-text-muted)',
								},
								'& input:not(:placeholder-shown)::placeholder': {
									opacity: 0,
								},
							}}
						/>
					) : (
						<Typography sx={{ fontWeight: 600, fontSize: '18px' }}>
							Tasks
						</Typography>
					)}
					{group.projectName !== null ? (
						<Typography
							sx={{
								fontSize: '12px',
								lineHeight: 1.2,
								color: 'var(--krona-text-muted)',
								fontWeight: 600,
								textTransform: 'uppercase',
								letterSpacing: '0.04em',
							}}
						>
							{groupLabel(group)}
							{projectDeadline
								? ` · ${formatReminderDateTime(projectDeadline)}`
								: null}
						</Typography>
					) : null}
				</Box>
				<Box
					sx={{
						display: 'flex',
						alignItems: 'center',
						gap: 0.75,
						flexShrink: 0,
					}}
				>
					{dragHandle}
					{onEditProject ? (
						<Tooltip title="Edit in Projects">
							<IconButton
								size="sm"
								aria-label="Edit in Projects"
								onClick={onEditProject}
								sx={kronaSecondaryIconButtonSx}
							>
								<Edit size={16} />
							</IconButton>
						</Tooltip>
					) : null}
					<IconButton
						size="sm"
						aria-label={
							group.projectName !== null
								? `Remove ${group.isTaskFolder ? 'folder' : 'project card'}`
								: 'Remove tasks list'
						}
						onClick={() => update(removeProjectTaskGroupAt(body, groupIndex))}
						sx={kronaDeleteIconButtonSx}
					>
						<Trash2 size={16} />
					</IconButton>
				</Box>
			</Box>

			<Box sx={{ display: 'flex', flexDirection: 'column', p: 1.5, pt: 1.25 }}>
				<AddTaskToolbar
					onAdd={(name, hours) =>
						update(
							addChecklistItemAtGroup(
								body,
								groupIndex,
								name,
								hours > 0 ? hours : null,
							),
						)
					}
				/>
				{group.items.length === 0 ? (
					<Typography
						level="body-sm"
						sx={{ color: 'var(--krona-text-muted)', px: 0.5, py: 0.5 }}
					>
						No tasks yet.
					</Typography>
				) : (
					group.items.map((item) => (
						<TaskRow
							key={`${groupKey}-${item.id}`}
							item={item}
							body={body}
							onBodyChange={onBodyChange}
						/>
					))
				)}
			</Box>
		</Box>
	);
}

type NoteBodyPanelProps = {
	body: string;
	getCurrentBody: () => string;
	onBodyChange: (next: string) => void;
};

export type NoteBodyPanelHandle = NoteContentEditorHandle & {
	convertSelectionToChecklist: () => void;
};

/** 24px vertical gap between note body blocks (projects, prose, tables, etc.). */
const NOTE_BLOCK_GAP = 3;

const NoteBodyPanel = React.forwardRef<NoteBodyPanelHandle, NoteBodyPanelProps>(
	function NoteBodyPanel({ body, getCurrentBody, onBodyChange }, ref) {
	const router = useRouter();
	const blocks = React.useMemo(() => getNoteBodyBlocksForEditor(body), [body]);
	const [projectDeadlines, setProjectDeadlines] = React.useState<
		Record<string, string | null>
	>({});
	const [draggingBlockIndex, setDraggingBlockIndex] = React.useState<number | null>(
		null,
	);
	const [dragOverBlockIndex, setDragOverBlockIndex] = React.useState<number | null>(
		null,
	);
	const proseEditorRefs = React.useRef<Map<number, NoteContentEditorHandle>>(new Map());
	const activeProseBlockIndexRef = React.useRef(-1);

	const getActiveEditor = React.useCallback((): NoteContentEditorHandle | null => {
		const index = activeProseBlockIndexRef.current;
		if (index >= 0) {
			return proseEditorRefs.current.get(index) ?? null;
		}
		const firstProseIndex = blocks.findIndex((block) => block.type === 'prose');
		if (firstProseIndex >= 0) {
			return proseEditorRefs.current.get(firstProseIndex) ?? null;
		}
		return null;
	}, [blocks]);

	React.useImperativeHandle(
		ref,
		() => ({
			applyFormat: (format) => getActiveEditor()?.applyFormat(format),
			insertAtCursor: (prefix) => getActiveEditor()?.insertAtCursor(prefix),
			saveSelection: () => getActiveEditor()?.saveSelection(),
			getSelection: () => getActiveEditor()?.getSelection() ?? { start: 0, end: 0 },
			convertSelectionToBulletList: () =>
				getActiveEditor()?.convertSelectionToBulletList(),
			focus: () => getActiveEditor()?.focus(),
			insertTable: (columns, dataRows) =>
				getActiveEditor()?.insertTable(columns, dataRows),
			convertSelectionToChecklist: () => {
				const editor = getActiveEditor();
				const proseBlockIndex = activeProseBlockIndexRef.current;
				if (!editor || proseBlockIndex < 0) return;
				editor.saveSelection();
				const { start, end } = editor.getSelection();
				onBodyChange(
					convertProseSelectionToChecklist(body, proseBlockIndex, start, end),
				);
			},
		}),
		[body, getActiveEditor, onBodyChange],
	);

	const reloadProjectDeadlines = React.useCallback(async () => {
		const ids = [
			...new Set(
				blocks
					.filter((block): block is Extract<NoteBodyBlock, { type: 'checklist' }> =>
						block.type === 'checklist',
					)
					.map((block) => block.group.projectId)
					.filter(Boolean) as string[],
			),
		];
		if (ids.length === 0) {
			setProjectDeadlines({});
			return;
		}
		const { data } = await supabase
			.from('projects')
			.select('id, deadline')
			.in('id', ids);
		const map: Record<string, string | null> = {};
		for (const row of data ?? []) {
			map[row.id] = row.deadline;
		}
		setProjectDeadlines(map);
	}, [blocks]);

	React.useEffect(() => {
		void reloadProjectDeadlines();
	}, [reloadProjectDeadlines]);

	React.useEffect(() => {
		const onRefresh = () => {
			void reloadProjectDeadlines();
		};
		window.addEventListener('krona:tasks-updated', onRefresh);
		return () => window.removeEventListener('krona:tasks-updated', onRefresh);
	}, [reloadProjectDeadlines]);

	const handleReorder = (fromIndex: number, toIndex: number) => {
		onBodyChange(reorderNoteBodyBlocks(body, fromIndex, toIndex));
	};

	const openProjectEditor = (projectId: string) => {
		try {
			sessionStorage.setItem(
				'krona:projects-focus',
				JSON.stringify({ projectId, taskId: null }),
			);
		} catch {
			/* ignore */
		}
		router.push(projectsDeepLink(projectId));
	};

	const renderDragHandle = (blockIndex: number, label: string) => (
		<Tooltip title="Drag to reorder">
			<IconButton
				size="sm"
				aria-label={`Reorder ${label}`}
				draggable
				onDragStart={(e) => {
					setDraggingBlockIndex(blockIndex);
					e.dataTransfer.effectAllowed = 'move';
					e.dataTransfer.setData('text/plain', String(blockIndex));
					if (e.dataTransfer.setDragImage && e.currentTarget) {
						const row = e.currentTarget.closest('[data-note-body-block]');
						if (row instanceof HTMLElement) {
							e.dataTransfer.setDragImage(row, 24, 24);
						}
					}
				}}
				onDragEnd={() => {
					setDraggingBlockIndex(null);
					setDragOverBlockIndex(null);
				}}
				sx={{
					...kronaSecondaryIconButtonSx,
					cursor: 'grab',
					'&:active': { cursor: 'grabbing' },
				}}
			>
				<GripVertical size={16} />
			</IconButton>
		</Tooltip>
	);

	return (
		<Box
			sx={{
				display: 'flex',
				flexDirection: 'column',
				flexShrink: 0,
				gap: NOTE_BLOCK_GAP,
			}}
		>
			{blocks.map((block, blockIndex) => {
				const isLastBlock = blockIndex === blocks.length - 1;
				const isDragging = draggingBlockIndex === blockIndex;
				const isDragOver =
					dragOverBlockIndex === blockIndex && draggingBlockIndex !== blockIndex;

				const blockShellSx = {
					flexShrink: 0,
					opacity: isDragging ? 0.55 : 1,
					borderRadius: block.type === 'checklist' ? undefined : '16px',
					outline: isDragOver ? '1px solid rgba(73, 93, 253, 0.65)' : 'none',
					boxShadow: isDragOver ? '0 0 0 1px rgba(73, 93, 253, 0.35)' : 'none',
					transition: 'outline 0.15s, box-shadow 0.15s, opacity 0.15s',
				};

				if (block.type === 'prose') {
					const prevBlock = blocks[blockIndex - 1];
					const nextBlock = blocks[blockIndex + 1];
					const adjacentToComponent =
						prevBlock?.type === 'checklist' || nextBlock?.type === 'checklist';
					const compactProse = adjacentToComponent;
					const proseMinHeight = adjacentToComponent
						? 0
						: { xs: 120, md: 160 };
					const fillRemainingHeight = isLastBlock;

					return (
						<Box
							key={`prose-${blockIndex}`}
							data-note-body-block
							onDragOver={(e) => {
								if (draggingBlockIndex == null) return;
								e.preventDefault();
								setDragOverBlockIndex(blockIndex);
							}}
							onDragLeave={() => {
								if (dragOverBlockIndex === blockIndex) {
									setDragOverBlockIndex(null);
								}
							}}
							onDrop={(e) => {
								e.preventDefault();
								const raw = e.dataTransfer.getData('text/plain');
								const fromIndex =
									raw !== '' ? Number(raw) : draggingBlockIndex ?? Number.NaN;
								if (Number.isNaN(fromIndex)) return;
								handleReorder(fromIndex, blockIndex);
								setDraggingBlockIndex(null);
								setDragOverBlockIndex(null);
							}}
							sx={{
								...blockShellSx,
								...(fillRemainingHeight
									? {
											flex: 1,
											display: 'flex',
											flexDirection: 'column',
											minHeight: 0,
										}
									: {}),
							}}
						>
							<NoteContentEditor
								ref={(handle) => {
									if (handle) proseEditorRefs.current.set(blockIndex, handle);
									else proseEditorRefs.current.delete(blockIndex);
								}}
								prose={block.text}
								onProseChange={(text) => {
									const currentBody = getCurrentBody();
									const currentBlocks = getNoteBodyBlocksForEditor(currentBody);
									// Structural inserts (project / to-do cards) can move or
									// remove this prose block. Ignore the old editor's final
									// blur event instead of overwriting the newly inserted card.
									if (currentBlocks[blockIndex]?.type !== 'prose') return;

									if (text.length === 0) {
										const prev = currentBlocks[blockIndex - 1];
										const next = currentBlocks[blockIndex + 1];
										const isCompactBeforeChecklist =
											blockIndex === 0 && next?.type === 'checklist';
										const isSandwichedBetweenChecklists =
											prev?.type === 'checklist' &&
											next?.type === 'checklist';
										if (
											isCompactBeforeChecklist ||
											isSandwichedBetweenChecklists
										) {
											const nextBody = updateNoteBodyBlocks(
												currentBody,
												(nextBlocks) =>
													nextBlocks.filter((_, index) => index !== blockIndex),
											);
											onBodyChange(nextBody);
											return;
										}
									}
									const nextBody = updateProseBlockAt(
										currentBody,
										blockIndex,
										text,
									);
									onBodyChange(nextBody);
								}}
								minHeight={proseMinHeight}
								compact={compactProse}
								fillHeight={fillRemainingHeight}
								onFocusCapture={() => {
									activeProseBlockIndexRef.current = blockIndex;
								}}
								onInsertTodoList={() => {
									const nextBody = insertTodoListGroup(getCurrentBody());
									onBodyChange(nextBody);
								}}
							/>
						</Box>
					);
				}

				const groupIndex = checklistGroupIndex(blocks, blockIndex);
				const group = block.group;
				if (group.projectName === null && group.items.length === 0) {
					return null;
				}

				return (
					<Box
						key={`checklist-${group.projectId ?? group.projectName ?? 'tasks'}-${blockIndex}`}
						data-note-body-block
						onDragOver={(e) => {
							if (draggingBlockIndex == null) return;
							e.preventDefault();
							setDragOverBlockIndex(blockIndex);
						}}
						onDragLeave={() => {
							if (dragOverBlockIndex === blockIndex) {
								setDragOverBlockIndex(null);
							}
						}}
						onDrop={(e) => {
							e.preventDefault();
							const raw = e.dataTransfer.getData('text/plain');
							const fromIndex =
								raw !== '' ? Number(raw) : draggingBlockIndex ?? Number.NaN;
							if (Number.isNaN(fromIndex)) return;
							handleReorder(fromIndex, blockIndex);
							setDraggingBlockIndex(null);
							setDragOverBlockIndex(null);
						}}
						sx={blockShellSx}
					>
						<TaskGroupCard
							group={group}
							groupIndex={groupIndex}
							groupKey={`${group.projectName ?? 'tasks'}-${blockIndex}`}
							body={body}
							onBodyChange={onBodyChange}
							projectDeadline={
								group.projectId
									? projectDeadlines[group.projectId] ?? null
									: null
							}
							onEditProject={
								group.projectId
									? () => openProjectEditor(group.projectId!)
									: undefined
							}
							dragHandle={renderDragHandle(
								blockIndex,
								group.projectName ?? 'tasks list',
							)}
						/>
					</Box>
				);
			})}
		</Box>
	);
});

export default NoteBodyPanel;
