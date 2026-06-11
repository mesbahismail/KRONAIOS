'use client';

import * as React from 'react';
import { Box, IconButton, Input, Typography } from '@mui/joy';
import { Folder, FolderKanban, Plus, Trash2 } from 'lucide-react';
import KronaTaskCheckbox from '@/components/krona/KronaTaskCheckbox';
import {
	addChecklistItemAtGroup,
	parseChecklistGroups,
	removeChecklistLine,
	removeProjectTaskGroupAt,
	renameProjectTaskGroupAt,
	setChecklistItemText,
	toggleChecklistLine,
	type ChecklistGroup,
	type ChecklistLine,
} from '@/lib/notes';
import { kronaPlaceholders } from '@/lib/kronaPlaceholders';
import {
	kronaControlTextSx,
	kronaSecondaryIconButtonSx,
	kronaWidgetCardSx,
	kronaWidgetListItemSx,
} from '@/lib/kronaStyles';

const noteEmbedCardSx = {
	...kronaWidgetCardSx,
	height: 'auto',
	maxHeight: 'none',
	overflow: 'visible',
	flexShrink: 0,
	mb: 2,
} as const;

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

	return (
		<Box
			sx={{
				...kronaWidgetListItemSx,
				display: 'flex',
				alignItems: 'center',
				gap: 1,
				minWidth: 0,
				px: 1.25,
				py: 0.75,
			}}
		>
			<KronaTaskCheckbox
				checked={item.checked}
				onChange={() => update(toggleChecklistLine(body, item.id))}
				aria-label={item.checked ? 'Mark incomplete' : 'Mark complete'}
			/>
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
					border: 'none',
					bgcolor: 'transparent',
					boxShadow: 'none',
					...kronaControlTextSx,
					'& input': {
						color: 'var(--krona-text)',
						textDecoration: item.checked ? 'line-through' : 'none',
						opacity: item.checked ? 0.65 : 1,
						py: 0.75,
					},
				}}
			/>
			<IconButton
				size="sm"
				aria-label="Remove task"
				onClick={() => update(removeChecklistLine(body, item.id))}
				sx={kronaSecondaryIconButtonSx}
			>
				<Trash2 size={16} />
			</IconButton>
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
}: {
	group: ChecklistGroup;
	groupIndex: number;
	groupKey: string;
	body: string;
	onBodyChange: (next: string) => void;
}) {
	const update = (nextBody: string) => onBodyChange(nextBody);

	return (
		<Box sx={noteEmbedCardSx}>
			<Box
				sx={{
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
					gap: 1,
					px: 1.5,
					py: 1,
					borderBottom: '1px solid var(--krona-surface-border)',
				}}
			>
				<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, minWidth: 0, flex: 1 }}>
					{group.projectName !== null ? (
						group.isTaskFolder ? (
							<Folder size={16} style={{ opacity: 0.75, flexShrink: 0 }} />
						) : (
							<FolderKanban size={16} style={{ opacity: 0.75, flexShrink: 0 }} />
						)
					) : null}
					<Box sx={{ minWidth: 0, flex: 1 }}>
						<Typography
							level="body-xs"
							sx={{
								...kronaControlTextSx,
								color: 'var(--krona-text-muted)',
								fontWeight: 600,
								textTransform: 'uppercase',
								letterSpacing: '0.04em',
								mb: group.projectName !== null ? 0.25 : 0,
							}}
						>
							{groupLabel(group)}
						</Typography>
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
									border: 'none',
									bgcolor: 'transparent',
									boxShadow: 'none',
									px: 0,
									'&::before': { display: 'none' },
									'& input': {
										color: 'var(--krona-text)',
										fontWeight: 600,
										fontSize: '1rem',
										padding: 0,
									},
									'& input::placeholder': {
										color: 'var(--krona-text-muted)',
									},
									'& input:not(:placeholder-shown)::placeholder':
										{
											opacity: 0,
										},
								}}
							/>
						) : (
							<Typography level="title-sm">
								Tasks
							</Typography>
						)}
					</Box>
				</Box>
				<IconButton
					size="sm"
					aria-label={
						group.projectName !== null
							? `Remove ${group.isTaskFolder ? 'folder' : 'project card'}`
							: 'Remove tasks list'
					}
					onClick={() => update(removeProjectTaskGroupAt(body, groupIndex))}
					sx={kronaSecondaryIconButtonSx}
				>
					<Trash2 size={16} />
				</IconButton>
			</Box>

			<Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75, p: 1.5, pt: 1.25 }}>
				{group.items.length === 0 ? (
					<Typography
						level="body-sm"
						sx={{ color: 'var(--krona-text-muted)', px: 0.5, py: 0.5 }}
					>
						No tasks yet — add one below.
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

				<Box
					component="button"
					type="button"
					onClick={() => update(addChecklistItemAtGroup(body, groupIndex))}
					sx={{
						alignSelf: 'flex-start',
						display: 'inline-flex',
						alignItems: 'center',
						gap: 0.5,
						border: 'none',
						background: 'none',
						cursor: 'pointer',
						color: 'var(--krona-text-muted)',
						fontWeight: 500,
						fontSize: 13,
						px: 0.5,
						py: 0.25,
						fontFamily: 'inherit',
						'&:hover': { color: 'var(--krona-text)' },
					}}
				>
					<Plus size={15} />
					Add task
				</Box>
			</Box>
		</Box>
	);
}

export default function NoteChecklistPanel({
	body,
	onBodyChange,
}: {
	body: string;
	onBodyChange: (next: string) => void;
}) {
	const groups = React.useMemo(() => parseChecklistGroups(body), [body]);
	const visibleGroups = groups.filter(
		(group) => group.projectName !== null || group.items.length > 0,
	);

	if (visibleGroups.length === 0) return null;

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
			{groups.map((group, index) => {
				if (group.projectName === null && group.items.length === 0) return null;
				return (
					<TaskGroupCard
						key={`${group.projectName ?? 'tasks'}-${group.projectId ?? 'local'}-${index}`}
						groupIndex={index}
						groupKey={`${group.projectName ?? 'tasks'}-${index}`}
						group={group}
						body={body}
						onBodyChange={onBodyChange}
					/>
				);
			})}
		</Box>
	);
}
