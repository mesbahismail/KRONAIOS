'use client';

import * as React from 'react';
import {
	Box,
	Dropdown,
	IconButton,
	Input,
	ListDivider,
	Menu,
	MenuButton,
	MenuItem,
	Modal,
	ModalDialog,
	Typography,
	Button,
	Switch,
} from '@mui/joy';
import { Folder, FolderKanban, ListChecks, Plus, X } from 'lucide-react';
import {
	insertProjectTaskGroup,
	insertProjectTasksIntoNote,
	insertTaskFolder,
	parseChecklistGroups,
} from '@/lib/notes';
import { kronaPlaceholders } from '@/lib/kronaPlaceholders';
import { useNoteProjects, type NoteProject } from '@/lib/useNoteProjects';
import {
	kronaMenuSx,
	kronaModalCloseButtonSx,
	kronaModalDialogSx,
	kronaPrimaryButtonSx,
	kronaSearchInputSx,
	kronaSecondaryIconButtonSx,
} from '@/lib/kronaStyles';

type NoteProjectTasksMenuProps = {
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

export default function NoteProjectTasksMenu({
	body,
	onBodyChange,
}: NoteProjectTasksMenuProps) {
	const { projects, loading, loadProjects, createProject } = useNoteProjects();
	const [menuOpen, setMenuOpen] = React.useState(false);
	const [newProjectOpen, setNewProjectOpen] = React.useState(false);
	const [newProjectName, setNewProjectName] = React.useState('');
	const [creating, setCreating] = React.useState(false);
	const [nameError, setNameError] = React.useState('');
	const [syncWithProjects, setSyncWithProjects] = React.useState(true);
	const [folderOpen, setFolderOpen] = React.useState(false);
	const [folderName, setFolderName] = React.useState('');
	const [folderError, setFolderError] = React.useState('');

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

	const openFolderModal = () => {
		setMenuOpen(false);
		setFolderName('');
		setFolderError('');
		setFolderOpen(true);
	};

	const closeFolderModal = () => {
		setFolderOpen(false);
		setFolderName('');
		setFolderError('');
	};

	const handleCreateFolder = () => {
		if (!folderName.trim()) {
			setFolderError('Folder name is required.');
			return;
		}
		if (
			parseChecklistGroups(body).some(
				(group) => group.projectName === folderName.trim(),
			)
		) {
			setFolderError('A list with this name already exists in this note.');
			return;
		}
		onBodyChange(insertTaskFolder(body, folderName));
		closeFolderModal();
	};

	const openNewProjectModal = () => {
		setMenuOpen(false);
		setNewProjectName('');
		setNameError('');
		setSyncWithProjects(true);
		setNewProjectOpen(true);
	};

	const closeNewProjectModal = () => {
		if (creating) return;
		setNewProjectOpen(false);
		setNewProjectName('');
		setNameError('');
		setSyncWithProjects(true);
	};

	const handleCreateProject = async () => {
		if (!newProjectName.trim()) {
			setNameError('Project name is required.');
			return;
		}
		setNameError('');
		setCreating(true);
		try {
			const trimmedName = newProjectName.trim();

			if (syncWithProjects) {
				const project = await createProject(trimmedName);
				if (!project) {
					setNameError('Could not create project. Try again.');
					return;
				}
				onBodyChange(insertProjectTaskGroup(body, project.name, project.id, false));
			} else {
				onBodyChange(insertProjectTaskGroup(body, trimmedName, null, true));
			}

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
							'aria-label': 'Insert tasks or projects',
							sx: kronaSecondaryIconButtonSx,
						},
					}}
				>
					<ListChecks size={16} />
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
								<FolderKanban size={14} style={{ marginRight: 8, opacity: 0.8 }} />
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
					<ListDivider />
					<MenuItem onClick={openFolderModal}>
						<Folder size={14} style={{ marginRight: 8, opacity: 0.8 }} />
						New tasks folder
					</MenuItem>
					<MenuItem onClick={openNewProjectModal}>
						<Plus size={14} style={{ marginRight: 8, opacity: 0.8 }} />
						New project
					</MenuItem>
				</Menu>
			</Dropdown>

			<Modal open={folderOpen} onClose={closeFolderModal}>
				<ModalDialog sx={{ ...kronaModalDialogSx, position: 'relative' }}>
					<IconButton
						size="sm"
						aria-label="Close"
						onClick={closeFolderModal}
						sx={kronaModalCloseButtonSx}
					>
						<X size={18} />
					</IconButton>
					<Typography level="h4" sx={{ mb: 0.5 }}>
						New tasks folder
					</Typography>
					<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)', mb: 2 }}>
						Create a named task list in this note. It stays here only and does
						not appear on the Projects page.
					</Typography>
					<Input
						autoFocus
						placeholder={kronaPlaceholders.notes.folderName}
						value={folderName}
						onChange={(e) => {
							setFolderName(e.target.value);
							if (folderError) setFolderError('');
						}}
						onKeyDown={(e) => {
							if (e.key === 'Enter') handleCreateFolder();
						}}
						sx={kronaSearchInputSx}
					/>
					{folderError ? (
						<Typography level="body-xs" sx={{ color: 'var(--joy-palette-danger-500)', mt: 1 }}>
							{folderError}
						</Typography>
					) : null}
					<Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 2.5 }}>
						<Button variant="plain" onClick={closeFolderModal}>
							Cancel
						</Button>
						<Button onClick={handleCreateFolder} sx={kronaPrimaryButtonSx}>
							Create folder
						</Button>
					</Box>
				</ModalDialog>
			</Modal>

			<Modal open={newProjectOpen} onClose={closeNewProjectModal}>
				<ModalDialog sx={{ ...kronaModalDialogSx, position: 'relative' }}>
					<IconButton
						size="sm"
						aria-label="Close"
						onClick={closeNewProjectModal}
						sx={kronaModalCloseButtonSx}
					>
						<X size={18} />
					</IconButton>
					<Typography level="h4" sx={{ mb: 0.5 }}>
						New project
					</Typography>
					<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)', mb: 2 }}>
						Add a task list to this note. Choose whether it should also live on
						your Projects page.
					</Typography>
					<Input
						autoFocus
						placeholder={kronaPlaceholders.notes.projectName}
						value={newProjectName}
						onChange={(e) => {
							setNewProjectName(e.target.value);
							if (nameError) setNameError('');
						}}
						onKeyDown={(e) => {
							if (e.key === 'Enter') void handleCreateProject();
						}}
						sx={kronaSearchInputSx}
					/>
					{nameError ? (
						<Typography level="body-xs" sx={{ color: 'var(--joy-palette-danger-500)', mt: 1 }}>
							{nameError}
						</Typography>
					) : null}
					<Box
						sx={{
							display: 'flex',
							alignItems: 'flex-start',
							justifyContent: 'space-between',
							gap: 2,
							mt: 2,
							p: 1.5,
							borderRadius: '12px',
							border: '1px solid var(--krona-surface-border)',
							bgcolor: 'rgba(255, 255, 255, 0.03)',
						}}
					>
						<Box sx={{ minWidth: 0 }}>
							<Typography level="body-sm" sx={{ fontWeight: 600 }}>
								Add to Projects page
							</Typography>
							<Typography level="body-xs" sx={{ color: 'var(--krona-text-muted)', mt: 0.25 }}>
								{syncWithProjects
									? 'Creates a real project and keeps tasks in sync.'
									: 'Keeps this task list in the note only.'}
							</Typography>
						</Box>
						<Switch
							checked={syncWithProjects}
							onChange={(e) => setSyncWithProjects(e.target.checked)}
							sx={{
								flexShrink: 0,
								'--Switch-trackWidth': '48px',
								'--Switch-trackHeight': '24px',
								'--Switch-trackRadius': '24px',
							}}
						/>
					</Box>
					<Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 2.5 }}>
						<Button variant="plain" onClick={closeNewProjectModal} disabled={creating}>
							Cancel
						</Button>
						<Button
							onClick={() => void handleCreateProject()}
							loading={creating}
							sx={kronaPrimaryButtonSx}
						>
							{syncWithProjects ? 'Create & add' : 'Add to note'}
						</Button>
					</Box>
				</ModalDialog>
			</Modal>
		</>
	);
}
