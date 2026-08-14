'use client';

import * as React from 'react';
import {
	Box,
	Dropdown,
	IconButton,
	Menu,
	MenuButton,
	MenuItem,
	Typography,
} from '@mui/joy';
import { Folder, Plus } from 'lucide-react';
import NewProjectModal from '@/components/projects/NewProjectModal';
import {
	insertProjectTaskGroup,
	insertProjectTasksIntoNote,
	parseChecklistGroups,
} from '@/lib/notes';
import { useNoteProjects, type NoteProject } from '@/lib/useNoteProjects';
import {
	showKronaError,
	showKronaSuccess,
	showKronaToast,
} from '@/lib/kronaToast';
import { kronaMenuSx, kronaSecondaryIconButtonSx } from '@/lib/kronaStyles';

type NoteProjectsMenuProps = {
	body: string;
	onBodyChange: (next: string) => void;
};

function taskNamesForProject(project: NoteProject): string[] {
	const pending = project.tasks
		.filter((task) => task.status !== 'done')
		.map((task) => task.name);
	if (pending.length > 0) return pending;
	return project.tasks.map((task) => task.name);
}

export default function NoteProjectsMenu({
	body,
	onBodyChange,
}: NoteProjectsMenuProps) {
	const { projects, loading, loadProjects, createProject } = useNoteProjects();
	const [menuOpen, setMenuOpen] = React.useState(false);
	const [newProjectOpen, setNewProjectOpen] = React.useState(false);
	const [creating, setCreating] = React.useState(false);

	React.useEffect(() => {
		if (menuOpen) void loadProjects();
	}, [menuOpen, loadProjects]);

	const insertProject = (project: NoteProject) => {
		if (
			parseChecklistGroups(body).some(
				(group) =>
					group.projectId === project.id || group.projectName === project.name,
			)
		) {
			setMenuOpen(false);
			showKronaToast('This project is already in the note.');
			return;
		}
		const taskNames = taskNamesForProject(project);
		const next =
			taskNames.length > 0
				? insertProjectTasksIntoNote(
						body,
						project.name,
						taskNames,
						project.id,
					)
				: insertProjectTaskGroup(body, project.name, project.id);
		onBodyChange(next);
		setMenuOpen(false);
	};

	const openNewProjectModal = () => {
		setMenuOpen(false);
		setNewProjectOpen(true);
	};

	const closeNewProjectModal = () => {
		if (creating) return;
		setNewProjectOpen(false);
	};

	const handleCreateProject = async (input: {
		name: string;
		deadline: Date | null;
		reminder: boolean;
	}) => {
		setCreating(true);
		try {
			const project = await createProject(input);
			if (!project) {
				showKronaError('Could not create project. Try again.');
				return;
			}
			onBodyChange(insertProjectTaskGroup(body, project.name, project.id, false));
			showKronaSuccess('Project created successfully.');
			closeNewProjectModal();
		} finally {
			setCreating(false);
		}
	};

	return (
		<>
			<Dropdown open={menuOpen} onOpenChange={(_, open) => setMenuOpen(open)}>
				<MenuButton
					slots={{ root: IconButton }}
					slotProps={{
						root: {
							size: 'sm',
							'aria-label': 'Insert project',
							sx: kronaSecondaryIconButtonSx,
						},
					}}
				>
					<Folder size={16} />
				</MenuButton>
				<Menu placement="bottom-end" sx={{ ...kronaMenuSx, minWidth: 240 }}>
					<MenuItem disabled sx={{ fontSize: 12, fontWeight: 600, opacity: 0.7 }}>
						Your projects
					</MenuItem>
					{loading ? (
						<MenuItem disabled>Loading projects…</MenuItem>
					) : projects.length === 0 ? (
						<MenuItem disabled>No projects yet</MenuItem>
					) : (
						projects.map((project) => (
							<MenuItem key={project.id} onClick={() => insertProject(project)}>
								<Folder size={14} style={{ marginRight: 8, opacity: 0.8 }} />
								<Box sx={{ minWidth: 0 }}>
									<Typography level="body-sm" sx={{ fontWeight: 500 }}>
										{project.name}
									</Typography>
									<Typography level="body-xs" sx={{ color: 'var(--krona-text-muted)' }}>
										{project.tasks.length === 0
											? 'Empty project'
											: `${project.tasks.filter((t) => t.status !== 'done').length || project.tasks.length} tasks`}
									</Typography>
								</Box>
							</MenuItem>
						))
					)}
					<MenuItem onClick={openNewProjectModal}>
						<Plus size={14} style={{ marginRight: 8, opacity: 0.8 }} />
						New project
					</MenuItem>
				</Menu>
			</Dropdown>

			<NewProjectModal
				open={newProjectOpen}
				onClose={closeNewProjectModal}
				onSubmit={handleCreateProject}
				submitting={creating}
			/>
		</>
	);
}
