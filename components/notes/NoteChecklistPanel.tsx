'use client';

import * as React from 'react';
import {
	Box,
	Checkbox,
	Dropdown,
	IconButton,
	Input,
	ListDivider,
	Menu,
	MenuButton,
	MenuItem,
	Typography,
} from '@mui/joy';
import { ChevronDown, FolderKanban, Plus, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import {
	addChecklistItem,
	insertProjectTasksIntoNote,
	parseChecklistLines,
	removeChecklistLine,
	setChecklistItemText,
	toggleChecklistLine,
	type ChecklistLine,
} from '@/lib/notes';
import {
	kronaControlTextSx,
	kronaMenuSx,
	kronaSecondaryIconButtonSx,
	kronaTaskCheckboxSx,
} from '@/lib/kronaStyles';

type ProjectWithTasks = {
	id: string;
	name: string;
	tasks: { name: string; status: string }[];
};

export default function NoteChecklistPanel({
	body,
	onBodyChange,
}: {
	body: string;
	onBodyChange: (next: string) => void;
}) {
	const items = React.useMemo(() => parseChecklistLines(body), [body]);
	const [projects, setProjects] = React.useState<ProjectWithTasks[]>([]);
	const [projectsLoading, setProjectsLoading] = React.useState(false);

	React.useEffect(() => {
		let cancelled = false;
		(async () => {
			setProjectsLoading(true);
			try {
				const { data: userRes } = await supabase.auth.getUser();
				const user = userRes.user;
				if (!user) return;

				const [{ data: projectRows }, { data: taskRows }] = await Promise.all([
					supabase
						.from('projects')
						.select('id, name')
						.eq('user_id', user.id)
						.order('name'),
					supabase
						.from('tasks')
						.select('name, project_id, status')
						.eq('user_id', user.id)
						.order('created_at'),
				]);

				if (cancelled) return;

				const tasksByProject = new Map<string, { name: string; status: string }[]>();
				for (const task of taskRows ?? []) {
					if (!task.project_id) continue;
					if (!tasksByProject.has(task.project_id)) {
						tasksByProject.set(task.project_id, []);
					}
					tasksByProject.get(task.project_id)!.push({
						name: task.name,
						status: task.status,
					});
				}

				setProjects(
					(projectRows ?? []).map((project) => ({
						id: project.id,
						name: project.name,
						tasks: tasksByProject.get(project.id) ?? [],
					})),
				);
			} catch {
				/* ignore */
			} finally {
				if (!cancelled) setProjectsLoading(false);
			}
		})();

		return () => {
			cancelled = true;
		};
	}, []);

	const update = (nextBody: string) => onBodyChange(nextBody);

	const insertFromProject = (project: ProjectWithTasks) => {
		const pendingTasks = project.tasks
			.filter((task) => task.status !== 'done')
			.map((task) => task.name);
		const taskNames =
			pendingTasks.length > 0
				? pendingTasks
				: project.tasks.map((task) => task.name);
		if (taskNames.length === 0) return;
		update(insertProjectTasksIntoNote(body, project.name, taskNames));
	};

	if (items.length === 0) return null;

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75, mb: 2 }}>
			<Typography
				level="body-xs"
				sx={{
					...kronaControlTextSx,
					color: 'var(--krona-text-muted)',
					fontWeight: 600,
					textTransform: 'uppercase',
					letterSpacing: '0.04em',
				}}
			>
				Checklist
			</Typography>

			{items.map((item: ChecklistLine) => (
				<Box
					key={item.id}
					sx={{
						display: 'flex',
						alignItems: 'center',
						gap: 1,
						minWidth: 0,
					}}
				>
					<Checkbox
						checked={item.checked}
						onChange={() => update(toggleChecklistLine(body, item.id))}
						sx={kronaTaskCheckboxSx}
						aria-label={item.checked ? 'Mark incomplete' : 'Mark complete'}
					/>
					<Input
						value={item.text}
						onChange={(e) =>
							update(setChecklistItemText(body, item.id, e.target.value))
						}
						placeholder="Task item"
						sx={{
							flex: 1,
							minWidth: 0,
							'--Input-radius': '10px',
							border: '1px solid var(--krona-surface-border)',
							bgcolor: 'transparent',
							boxShadow: 'none',
							...kronaControlTextSx,
							'& input': {
								color: 'var(--krona-text)',
								textDecoration: item.checked ? 'line-through' : 'none',
								opacity: item.checked ? 0.65 : 1,
							},
						}}
					/>
					<IconButton
						size="sm"
						aria-label="Remove checklist item"
						onClick={() => update(removeChecklistLine(body, item.id))}
						sx={kronaSecondaryIconButtonSx}
					>
						<Trash2 size={16} />
					</IconButton>
				</Box>
			))}

			<Dropdown>
				<MenuButton
					size="sm"
					variant="plain"
					startDecorator={<Plus size={16} />}
					endDecorator={<ChevronDown size={14} />}
					sx={{
						alignSelf: 'flex-start',
						color: 'var(--krona-text-muted)',
						fontWeight: 500,
						'&:hover': { bgcolor: 'rgba(255,255,255,0.06)' },
					}}
				>
					Add item
				</MenuButton>
				<Menu placement="bottom-start" sx={kronaMenuSx}>
					<MenuItem onClick={() => update(addChecklistItem(body))}>
						Empty checklist item
					</MenuItem>
					<ListDivider />
					<MenuItem disabled sx={{ fontSize: 12, fontWeight: 600, opacity: 0.7 }}>
						From project
					</MenuItem>
					{projectsLoading ? (
						<MenuItem disabled>Loading projects…</MenuItem>
					) : projects.length === 0 ? (
						<MenuItem disabled>No projects yet</MenuItem>
					) : (
						projects.map((project) => (
							<MenuItem
								key={project.id}
								disabled={project.tasks.length === 0}
								onClick={() => insertFromProject(project)}
							>
								<FolderKanban size={14} style={{ marginRight: 8, opacity: 0.8 }} />
								{project.name}
								{project.tasks.length > 0
									? ` (${project.tasks.filter((t) => t.status !== 'done').length || project.tasks.length})`
									: ''}
							</MenuItem>
						))
					)}
				</Menu>
			</Dropdown>
		</Box>
	);
}
