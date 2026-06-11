'use client';

import * as React from 'react';
import {
	Box,
	Button,
	CssBaseline,
	CssVarsProvider,
	Input,
	Sheet,
	Typography,
	FormHelperText,
	Dropdown,
	IconButton,
	MenuButton,
	Menu,
	MenuItem,
	Snackbar,
	extendTheme,
} from '@mui/joy';
import Modal from '@mui/joy/Modal';
import ModalDialog from '@mui/joy/ModalDialog';
import FormControl from '@mui/joy/FormControl';
import FormLabel from '@mui/joy/FormLabel';
import Select from '@mui/joy/Select';
import Option from '@mui/joy/Option';
import {
	Plus,
	Search,
	Edit,
	Trash2,
	Undo2,
	X,
	Bell,
	GripVertical,
} from 'lucide-react';
import Top from '@/components/Top';
import Background from '@/components/Background';
import KronaMoreMenuButton from '@/components/krona/KronaMoreMenuButton';
import dayjs from 'dayjs';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import { notifyRemindersUpdated } from '@/lib/kronaDataEvents';
import {
	deleteUserReminder,
	projectsDeepLink,
	restoreUserReminder,
} from '@/lib/reminderSync';
import {
	formatReminderDateTime,
	persistReminderOrder,
	recalculateReminderTimes,
	reorderReminderList,
	sortRemindersForDisplay,
} from '@/lib/reminderOrder';
import {
	kronaDropdownControlSx,
	kronaInputSx,
	kronaMenuItemDeleteSx,
	kronaMenuSx,
	kronaModalCloseButtonSx,
	kronaModalDialogSx,
	kronaPrimaryButtonSx,
	kronaPrimaryIconButtonSx,
	kronaSearchInputSx,
	kronaWidgetListItemSx,
} from '@/lib/kronaStyles';
import ReminderTypeIcon from '@/components/ReminderTypeIcon';

const theme = extendTheme({
	colorSchemes: {
		light: {
			palette: {
				primary: {
					50: '#f0f4ff',
					100: '#e0e9ff',
					200: '#c7d7fe',
					300: '#a5b8fc',
					400: '#8491f8',
					500: '#6366f1',
					600: '#534FFF',
					700: '#4338ca',
					800: '#3730a3',
					900: '#312e81',
				},
				text: {
					primary: '#fff',
					secondary: '#fff',
				},
			},
		},
	},
	fontFamily: {
		display: 'Poppins, sans-serif',
		body: 'Poppins, sans-serif',
	},
});

type Reminder = {
	id?: string;
	name: string;
	type: string;
	date: string;
	created: string;
	occurrence: string;
	taskId?: string | null;
	projectId?: string | null;
	sortOrder?: number | null;
};

type DeletedReminder = Reminder & { idx: number };

function mapReminderRow(row: {
	id: string;
	name: string;
	type: string;
	date_created: string;
	due_date: string | null;
	occurrence: string | null;
	task_id?: string | null;
	project_id?: string | null;
	sort_order?: number | null;
	tasks?: { project_id: string | null } | { project_id: string | null }[] | null;
}): Reminder {
	const taskProjectId = Array.isArray(row.tasks)
		? row.tasks[0]?.project_id
		: row.tasks?.project_id;
	return {
		id: row.id,
		name: row.name,
		type: row.type,
		date: row.due_date ?? new Date(row.date_created).toISOString(),
		created: new Date(row.date_created).toISOString(),
		occurrence: fromDbOccurrence(row.occurrence),
		taskId: row.task_id ?? null,
		projectId: row.project_id ?? taskProjectId ?? null,
		sortOrder: row.sort_order ?? null,
	};
}

const toDbOccurrence = (value: string) => {
	switch (value.toLowerCase()) {
		case 'weekly':
			return 'weekly';
		case 'monthly':
			return 'monthly';
		case 'yearly':
			return 'yearly';
		case 'quarterly':
			return 'custom';
		default:
			return 'none';
	}
};

const fromDbOccurrence = (value: string | null) => {
	switch (value) {
		case 'weekly':
			return 'Weekly';
		case 'monthly':
			return 'Monthly';
		case 'yearly':
			return 'Yearly';
		case 'custom':
			return 'Quarterly';
		default:
			return 'One time';
	}
};

// Helper to calculate days left
function getDurationLeft(date: string) {
	const now = new Date();
	const due = new Date(date);
	const diff = due.getTime() - now.getTime();
	if (diff < 0) return 'Overdue';
	const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
	if (days === 0) return 'Today';
	if (days === 1) return '1 day';
	return `${days} days`;
}

// Modal for adding or editing a reminder
function AddEditReminderModal({
	open,
	onClose,
	onSave,
	initial,
}: {
	open: boolean;
	onClose: () => void;
	onSave: (reminder: Reminder) => void;
	initial?: Reminder;
}) {
	const [name, setName] = React.useState(initial?.name || '');
	const [type, setType] = React.useState(initial?.type || 'Personal');
	const [date, setDate] = React.useState(
		initial?.date ? initial.date.slice(0, 10) : '',
	);
	const [occurrence, setOccurrence] = React.useState(
		initial?.occurrence || 'One time',
	);
	const [formErrors, setFormErrors] = React.useState<{
		name?: string;
		date?: string;
	}>({});

	React.useEffect(() => {
		setName(initial?.name || '');
		setType(initial?.type || 'Personal');
		setDate(initial?.date ? initial.date.slice(0, 10) : '');
		setOccurrence(initial?.occurrence || 'One time');
		setFormErrors({});
	}, [open, initial]);

	const typeOptions = ['Health', 'Work', 'Personal', 'Family', 'Finance'];

	const occurrenceOptions = [
		'One time',
		'Weekly',
		'Monthly',
		'Quarterly',
		'Yearly',
	];

	const handleSave = () => {
		const errors: { name?: string; date?: string } = {};
		if (!name.trim()) {
			errors.name = 'Name is required.';
		}
		if (!date.trim()) {
			errors.date = 'Date is required.';
		}
		setFormErrors(errors);
		if (Object.keys(errors).length > 0) return;

		onSave({
			...initial,
			name,
			type,
			date: new Date(date).toISOString(),
			created: initial?.created || new Date().toISOString(),
			occurrence,
		});
		onClose();
	};

	return (
		<Modal open={open} onClose={onClose}>
			<ModalDialog
				sx={{
					...kronaModalDialogSx,
					position: 'relative',
					px: { xs: '20px', sm: '24px' },
					py: '18px',
				}}
			>
				<IconButton
					size="sm"
					aria-label="Close"
					onClick={onClose}
					sx={kronaModalCloseButtonSx}
				>
					<X size={18} />
				</IconButton>
				<Typography
					level="h4"
					sx={{ mb: 1.5, pr: 4, color: 'var(--krona-text)' }}
				>
					{initial ? 'Edit reminder' : 'New reminder'}
				</Typography>
				<FormControl sx={{ mb: 1.25 }} error={Boolean(formErrors.name)}>
					<FormLabel sx={{ color: 'var(--krona-text)' }}>Name</FormLabel>
					<Input
						value={name}
						onChange={(e) => {
							setName(e.target.value);
							if (formErrors.name) {
								setFormErrors((prev) => ({ ...prev, name: undefined }));
							}
						}}
						sx={kronaInputSx}
					/>
					{formErrors.name ? (
						<FormHelperText>{formErrors.name}</FormHelperText>
					) : null}
				</FormControl>
				<FormControl sx={{ mb: 1.25 }}>
					<FormLabel sx={{ color: 'var(--krona-text)' }}>Type</FormLabel>
					<Select
						value={type}
						onChange={(_, v) => setType(v || 'Personal')}
						sx={kronaDropdownControlSx}
					>
						{typeOptions.map((opt) => (
							<Option key={opt} value={opt}>
								<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
									<ReminderTypeIcon type={opt} size={16} />
									{opt}
								</Box>
							</Option>
						))}
					</Select>
				</FormControl>
				<FormControl sx={{ mb: 1.25 }}>
					<FormLabel sx={{ color: 'var(--krona-text)' }}>Occurrence</FormLabel>
					<Select
						value={occurrence}
						onChange={(_, v) => setOccurrence(v || 'One time')}
						sx={kronaDropdownControlSx}
					>
						{occurrenceOptions.map((opt) => (
							<Option key={opt} value={opt}>
								{opt}
							</Option>
						))}
					</Select>
				</FormControl>
				<FormControl sx={{ mb: 1.25 }} error={Boolean(formErrors.date)}>
					<FormLabel sx={{ color: 'var(--krona-text)' }}>Date</FormLabel>
					<Input
						type="date"
						value={date}
						onChange={(e) => {
							setDate(e.target.value);
							if (formErrors.date) {
								setFormErrors((prev) => ({ ...prev, date: undefined }));
							}
						}}
						sx={kronaInputSx}
					/>
					{formErrors.date ? (
						<FormHelperText>{formErrors.date}</FormHelperText>
					) : null}
				</FormControl>
				<Button onClick={handleSave} fullWidth sx={kronaPrimaryButtonSx}>
					{initial ? 'Save changes' : 'Create reminder'}
				</Button>
			</ModalDialog>
		</Modal>
	);
}

const REMINDERS_SIDEBAR_WIDTH = 320;

export default function RemindersPage() {
	const router = useRouter();
	const [openAddModal, setOpenAddModal] = React.useState(false);
	const [editIdx, setEditIdx] = React.useState<number | null>(null);
	const [remindersList, setRemindersList] = React.useState<Reminder[]>([]);
	const [search, setSearch] = React.useState('');
	const [draggingId, setDraggingId] = React.useState<string | null>(null);
	const [dragOverId, setDragOverId] = React.useState<string | null>(null);
	const [selectedId, setSelectedId] = React.useState<string | null>(null);
	const [calendarFocus, setCalendarFocus] = React.useState<dayjs.Dayjs | null>(null);
	const [deleted, setDeleted] = React.useState<DeletedReminder | null>(null);
	const [showUndo, setShowUndo] = React.useState(false);
	const [userId, setUserId] = React.useState<string | null>(null);

	const reloadReminders = React.useCallback(async () => {
		const { data: userRes } = await supabase.auth.getUser();
		const user = userRes.user;
		if (!user) {
			setRemindersList([]);
			setUserId(null);
			return;
		}
		setUserId(user.id);
		const { data } = await supabase
			.from('reminders')
			.select(
				'id, name, type, date_created, due_date, occurrence, task_id, project_id, sort_order, tasks(project_id)',
			)
			.eq('user_id', user.id)
			.order('sort_order', { ascending: true, nullsFirst: false })
			.order('due_date', { ascending: true });
		if (!data) return;
		setRemindersList(data.map((row) => mapReminderRow(row)));
	}, []);

	React.useEffect(() => {
		void reloadReminders();
		const onRefresh = () => {
			void reloadReminders();
		};
		const onPageShow = (e: PageTransitionEvent) => {
			if (e.persisted) void reloadReminders();
		};
		window.addEventListener('krona:reminders-updated', onRefresh);
		window.addEventListener('krona:tasks-updated', onRefresh);
		window.addEventListener('focus', onRefresh);
		window.addEventListener('pageshow', onPageShow);
		return () => {
			window.removeEventListener('krona:reminders-updated', onRefresh);
			window.removeEventListener('krona:tasks-updated', onRefresh);
			window.removeEventListener('focus', onRefresh);
			window.removeEventListener('pageshow', onPageShow);
		};
	}, [reloadReminders]);

	const openLinkedReminder = React.useCallback(
		(rem: Reminder) => {
			const navigateToProject = (projectId: string, taskId?: string | null) => {
				try {
					sessionStorage.setItem(
						'krona:projects-focus',
						JSON.stringify({ projectId, taskId: taskId ?? null }),
					);
				} catch {
					/* ignore */
				}
				router.push(projectsDeepLink(projectId, taskId));
			};

			if (rem.projectId) {
				navigateToProject(rem.projectId, rem.taskId);
				return;
			}

			if (rem.taskId) {
				void (async () => {
					const { data } = await supabase
						.from('tasks')
						.select('project_id')
						.eq('id', rem.taskId!)
						.maybeSingle();
					if (data?.project_id) {
						navigateToProject(data.project_id, rem.taskId);
						return;
					}
					setSelectedId(rem.id ?? null);
					setCalendarFocus(dayjs(rem.date));
				})();
				return;
			}

			setSelectedId(rem.id ?? null);
			setCalendarFocus(dayjs(rem.date));
		},
		[router],
	);

	const displayReminders = React.useMemo(() => {
		const filtered = remindersList.filter((rem) =>
			rem.name.toLowerCase().includes(search.toLowerCase()),
		);
		return sortRemindersForDisplay(filtered);
	}, [remindersList, search]);

	const canReorder = !search.trim();

	const mergeReminderUpdates = React.useCallback(
		(updated: Reminder[]) => {
			const byId = new Map(updated.filter((r) => r.id).map((r) => [r.id!, r]));
			setRemindersList((list) =>
				sortRemindersForDisplay(
					list.map((item) => (item.id && byId.has(item.id) ? byId.get(item.id)! : item)),
				),
			);
		},
		[],
	);

	const handleReorder = React.useCallback(
		(targetId: string) => {
			if (!draggingId || draggingId === targetId || !canReorder) return;
			const fromIndex = displayReminders.findIndex((r) => r.id === draggingId);
			const toIndex = displayReminders.findIndex((r) => r.id === targetId);
			if (fromIndex < 0 || toIndex < 0) return;

			const reordered = reorderReminderList(displayReminders, fromIndex, toIndex).map(
				(rem, index) => ({ ...rem, sortOrder: index }),
			);
			mergeReminderUpdates(reordered);
			if (userId) {
				void persistReminderOrder(userId, reordered);
			} else {
				notifyRemindersUpdated();
			}
			setDraggingId(null);
			setDragOverId(null);
		},
		[canReorder, displayReminders, draggingId, mergeReminderUpdates, userId],
	);

	// Handle edit
	const handleEdit = (idx: number) => {
		setEditIdx(idx);
	};

	// Handle delete
	const handleDelete = (idx: number) => {
		const toDelete = displayReminders[idx];
		if (!toDelete) return;

		setDeleted({ ...toDelete, idx });
		setRemindersList((list) =>
			toDelete.id
				? list.filter((r) => r.id !== toDelete.id)
				: list.filter((_, i) => i !== idx),
		);
		setShowUndo(true);

		if (toDelete.id && userId) {
			void (async () => {
				try {
					await deleteUserReminder(userId, {
						id: toDelete.id!,
						taskId: toDelete.taskId,
						projectId: toDelete.projectId,
					});
				} catch {
					void reloadReminders();
				}
			})();
		} else {
			notifyRemindersUpdated();
		}
	};

	// Undo delete
	const handleUndo = () => {
		if (!deleted) return;

		const snapshot = deleted;
		setDeleted(null);
		setShowUndo(false);

		void (async () => {
			let restoredId = snapshot.id;
			if (userId) {
				try {
					restoredId = await restoreUserReminder(userId, {
						name: snapshot.name,
						type: snapshot.type,
						dateCreated: snapshot.created.slice(0, 10),
						dueDate: snapshot.date,
						occurrence: toDbOccurrence(snapshot.occurrence),
						taskId: snapshot.taskId,
						projectId: snapshot.projectId,
					});
				} catch {
					void reloadReminders();
					return;
				}
			} else {
				notifyRemindersUpdated();
			}
			setRemindersList((list) => {
				const newList = [...list];
				newList.splice(snapshot.idx, 0, { ...snapshot, id: restoredId });
				return newList;
			});
		})();
	};

	// Save edit or add
	const handleSaveReminder = (reminder: Reminder) => {
		if (editIdx !== null) {
			const existing = displayReminders[editIdx];
			if (existing?.id && userId) {
				void supabase
					.from('reminders')
					.update({
						name: reminder.name,
						type: reminder.type,
						date_created: reminder.created.slice(0, 10),
						due_date: reminder.date,
						occurrence: toDbOccurrence(reminder.occurrence),
					})
					.eq('id', existing.id)
					.eq('user_id', userId);
			}
			setRemindersList((list) => {
				const newList = [...list];
				const idxInOriginal = remindersList.findIndex((r) =>
					existing?.id ? r.id === existing.id : r.created === existing.created,
				);
				if (idxInOriginal !== -1) {
					newList[idxInOriginal] = {
						...reminder,
						id: existing?.id,
						taskId: existing?.taskId,
						projectId: existing?.projectId,
					};
				}
				return newList;
			});
			setEditIdx(null);
			notifyRemindersUpdated();
		} else {
			const withTimes = recalculateReminderTimes(
				sortRemindersForDisplay([
					...remindersList,
					{ ...reminder, sortOrder: remindersList.length },
				]),
			).map((item, index) => ({ ...item, sortOrder: index }));
			const created = withTimes[withTimes.length - 1];
			if (userId) {
				void (async () => {
					const { data } = await supabase
						.from('reminders')
						.insert([
							{
								user_id: userId,
								name: created.name,
								type: created.type,
								date_created: created.created.slice(0, 10),
								due_date: created.date,
								occurrence: toDbOccurrence(created.occurrence),
								sort_order: created.sortOrder ?? withTimes.length - 1,
							},
						])
						.select('id')
						.single();
					const finalList = withTimes.map((item) =>
						item === created ? { ...created, id: data?.id } : item,
					);
					setRemindersList(finalList);
					await persistReminderOrder(userId, finalList);
				})();
				return;
			}
			setRemindersList(withTimes);
		}
	};

	// Calendar grid helper
	function getMonthMatrix(year: number, month: number) {
		const start = dayjs(new Date(year, month, 1));
		const end = start.endOf('month');
		const startDay = start.day();
		const matrix: dayjs.Dayjs[][] = [];
		let week: dayjs.Dayjs[] = [];
		let day = start.subtract(startDay, 'day');
		for (let i = 0; i < 42; i++) {
			week.push(day);
			day = day.add(1, 'day');
			if (week.length === 7) {
				matrix.push(week);
				week = [];
			}
		}
		return matrix;
	}

	function CalendarView({
		reminders,
		focusDate,
	}: {
		reminders: Reminder[];
		focusDate?: dayjs.Dayjs | null;
	}) {
		const [current, setCurrent] = React.useState(dayjs());

		React.useEffect(() => {
			if (focusDate) {
				setCurrent(focusDate.startOf('month'));
			}
		}, [focusDate]);
		const matrix = getMonthMatrix(current.year(), current.month());

		const remindersByDate = React.useMemo(() => {
			const map: Record<string, Reminder[]> = {};
			reminders.forEach((rem) => {
				const dueDay = dayjs(rem.date).format('YYYY-MM-DD');
				if (!map[dueDay]) map[dueDay] = [];
				map[dueDay].push(rem);

				if (rem.occurrence && rem.occurrence !== 'One time') {
					const repeatStart = dayjs(rem.date);
					const repeatEnd = dayjs(current).endOf('month');
					let interval = 0;
					switch (rem.occurrence) {
						case 'Weekly':
							interval = 7;
							break;
						case 'Monthly':
							interval = 30;
							break;
						case 'Quarterly':
							interval = 91;
							break;
						case 'Yearly':
							interval = 365;
							break;
					}
					if (interval > 0) {
						let d = repeatStart.add(interval, 'day');
						while (d.isBefore(repeatEnd)) {
							const key = d.format('YYYY-MM-DD');
							if (!map[key]) map[key] = [];
							map[key].push(rem);
							d = d.add(interval, 'day');
						}
					}
				}
			});
			return map;
		}, [reminders, current]);

		return (
			<Box sx={{ width: '100%' }}>
								<Box
									sx={{
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'space-between',
							mb: 3,
						}}
					>
					<Button
						variant="soft"
						size="sm"
						onClick={() => setCurrent(current.subtract(1, 'month'))}
						sx={{
							color: '#fff',
							background: 'rgba(255,255,255,0.08)',
							borderRadius: '100px',
							minWidth: '48px',
							height: '48px',
							px: 3,
							'&:hover': {
								background: 'rgba(255,255,255,0.12)',
							},
						}}
					>
						Prev
					</Button>
					<Typography level="h3" sx={{ color: '#fff', fontWeight: 600 }}>
						{current.format('MMMM YYYY')}
					</Typography>
					<Button
						variant="soft"
						size="sm"
						onClick={() => setCurrent(current.add(1, 'month'))}
						sx={{
							color: '#fff',
							background: 'rgba(255,255,255,0.08)',
							borderRadius: '100px',
							minWidth: '48px',
							height: '48px',
							px: 3,
							'&:hover': {
								background: 'rgba(255,255,255,0.12)',
							},
						}}
					>
						Next
					</Button>
				</Box>
				<Box
					sx={{
						display: 'grid',
						gridTemplateColumns: 'repeat(7, 1fr)',
						gap: 1,
						background: 'transparent',
						borderRadius: 2,
						border: '1px solid rgba(255,255,255,0.24)',
					}}
				>
					{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
						<Typography
							key={d}
							level="body-sm"
							sx={{
								textAlign: 'center',
								fontWeight: 600,
								color: '#fff',
								pb: 1,
								pt: 2,
							}}
						>
							{d}
						</Typography>
					))}
					{matrix.flat().map((day, idx) => {
						const isCurrentMonth = day.month() === current.month();
						const key = day.format('YYYY-MM-DD');
						const dayReminders = remindersByDate[key] || [];
						const isToday =
							day.format('YYYY-MM-DD') === dayjs().format('YYYY-MM-DD');
						return (
							<Box
								key={key + idx}
								sx={{
									minHeight: 100,
									borderRadius: 2,
									bgcolor: 'transparent',
									border: isToday
										? '2px solid #6061F3'
										: '1px solid rgba(255,255,255,0.24)',
									p: 1,
									opacity: isCurrentMonth ? 1 : 0.4,
									position: 'relative',
									overflow: 'hidden',
								}}
							>
								<Typography
									level="body-sm"
									sx={{
										fontWeight: 600,
										mb: 0.5,
										color: '#fff',
										fontSize: 14,
									}}
								>
									{day.date()}
								</Typography>
								{dayReminders.map((rem, i) => (
									<Box
										key={rem.name + i}
										sx={{
											mt: 0.5,
											px: 1,
											py: 0.5,
											borderRadius: 1,
											bgcolor: 'rgba(96, 97, 243, 0.2)',
											border: '1px solid rgba(96, 97, 243, 0.4)',
											color: '#fff',
											fontSize: 12,
											whiteSpace: 'nowrap',
											overflow: 'hidden',
											textOverflow: 'ellipsis',
										}}
										title={rem.name}
									>
										<ReminderTypeIcon
											type={rem.type}
											size={14}
											className="shrink-0"
										/>
										{rem.name}
									</Box>
								))}
							</Box>
						);
					})}
				</Box>
			</Box>
		);
	}

	return (
		<CssVarsProvider theme={theme}>
			<CssBaseline />
			<Box
				sx={{
					display: 'flex',
					minHeight: '100vh',
					bgcolor: 'background.body',
					position: 'relative',
					overflow: 'hidden',
					color: '#fff',
				}}
			>
				<Background />
				<Box
					className="krona-main-content"
					sx={{
						flex: 1,
						display: 'flex',
						flexDirection: 'column',
						position: 'relative',
						zIndex: 1,
						minHeight: 0,
						overflow: 'hidden',
					}}
				>
					<Top title="Reminders" />
					<Box
						sx={{
							flex: 1,
							display: 'flex',
							flexDirection: { xs: 'column', md: 'row' },
							minHeight: 0,
							minWidth: 0,
							overflow: 'hidden',
							px: { xs: 2, md: 0 },
							pb: { xs: 2, md: 0 },
						}}
					>
						<Box
							sx={{
								width: { xs: '100%', md: REMINDERS_SIDEBAR_WIDTH },
								maxWidth: { xs: '100%', md: REMINDERS_SIDEBAR_WIDTH },
								flex: {
									xs: '0 0 auto',
									md: `0 0 ${REMINDERS_SIDEBAR_WIDTH}px`,
								},
								display: 'flex',
								flexDirection: 'column',
								minHeight: { xs: 'auto', md: 0 },
								maxHeight: { xs: '42vh', md: 'none' },
								minWidth: 0,
								overflow: 'hidden',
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
									placeholder="Search reminders"
									value={search}
									onChange={(e) => setSearch(e.target.value)}
									sx={{ ...kronaSearchInputSx, flex: 1, minWidth: 0 }}
								/>
								<IconButton
									size="sm"
									aria-label="Add reminder"
									onClick={() => {
										setEditIdx(null);
										setOpenAddModal(true);
									}}
									sx={kronaPrimaryIconButtonSx}
								>
									<Plus size={16} />
								</IconButton>
							</Box>

							<Box
								sx={{
									flex: 1,
									overflowY: 'auto',
									overflowX: 'hidden',
									py: 1,
									minHeight: 0,
								}}
							>
								{displayReminders.length === 0 ? (
									<Box
										sx={{
											display: 'flex',
											flexDirection: 'column',
											alignItems: 'center',
											textAlign: 'center',
											gap: 1.5,
											px: 2,
											py: 4,
										}}
									>
										<Bell
											size={40}
											strokeWidth={1.25}
											color="var(--krona-text)"
											style={{ opacity: 0.48 }}
											aria-hidden
										/>
										<Typography
											level="title-sm"
											sx={{ color: 'var(--krona-text)', fontWeight: 600 }}
										>
											{search.trim() ? 'No matching reminders' : 'No reminders yet'}
										</Typography>
										<Typography
											level="body-sm"
											sx={{ color: 'var(--krona-text-muted)', maxWidth: 240 }}
										>
											{search.trim()
												? 'Try a different search term.'
												: 'Add a reminder to see it here and on the calendar.'}
										</Typography>
									</Box>
								) : (
									displayReminders.map((rem, idx) => {
										const selected = rem.id === selectedId;
										const isDragging = draggingId === rem.id;
										const isDragOver =
											canReorder && dragOverId === rem.id && draggingId !== rem.id;
										return (
											<Box
												key={rem.id ?? `${rem.name}-${idx}`}
												onClick={() => openLinkedReminder(rem)}
												onDragOver={(e) => {
													if (!canReorder || !draggingId || !rem.id) return;
													e.preventDefault();
													setDragOverId(rem.id);
												}}
												onDragLeave={() => {
													if (dragOverId === rem.id) setDragOverId(null);
												}}
												onDrop={(e) => {
													e.preventDefault();
													e.stopPropagation();
													if (rem.id) handleReorder(rem.id);
												}}
												sx={{
													display: 'block',
													width: '100%',
													textAlign: 'left',
													cursor: 'pointer',
													bgcolor: 'transparent',
													color: 'inherit',
													mb: 0.75,
												}}
											>
												<Box
													sx={{
														...kronaWidgetListItemSx,
														position: 'relative',
														display: 'flex',
														alignItems: 'flex-start',
														gap: 1.25,
														p: 2,
														pt: 2.25,
														pr: canReorder ? 6.5 : 2,
														bgcolor: selected
															? 'var(--krona-secondary-bg)'
															: 'var(--krona-widget-bg)',
														opacity: isDragging ? 0.55 : 1,
														borderColor: isDragOver
															? 'rgba(83, 79, 255, 0.65)'
															: undefined,
														boxShadow: isDragOver
															? '0 0 0 1px rgba(83, 79, 255, 0.35)'
															: undefined,
													}}
												>
													{canReorder && rem.id ? (
														<IconButton
															size="sm"
															aria-label={`Reorder ${rem.name}`}
															draggable
															onDragStart={(e) => {
																e.stopPropagation();
																setDraggingId(rem.id!);
																e.dataTransfer.effectAllowed = 'move';
																e.dataTransfer.setData('text/plain', rem.id!);
															}}
															onDragEnd={() => {
																setDraggingId(null);
																setDragOverId(null);
															}}
															onClick={(e) => e.stopPropagation()}
															sx={{
																position: 'absolute',
																top: 10,
																right: 10,
																color: 'var(--krona-text-muted)',
																borderRadius: '8px',
																cursor: 'grab',
																'&:hover': {
																	bgcolor: 'var(--krona-secondary-bg)',
																	color: 'var(--krona-text)',
																},
																'&:active': { cursor: 'grabbing' },
															}}
														>
															<GripVertical size={16} />
														</IconButton>
													) : null}
													<ReminderTypeIcon type={rem.type} size={18} />
													<Box sx={{ flex: 1, minWidth: 0 }}>
														<Typography
															level="title-sm"
															sx={{
																color: 'var(--krona-text)',
																fontWeight: 600,
																overflow: 'hidden',
																textOverflow: 'ellipsis',
																whiteSpace: 'nowrap',
																pr: canReorder ? 2 : 0,
															}}
														>
															{rem.name}
														</Typography>
														<Typography
															level="body-xs"
															sx={{ color: 'var(--krona-text-muted)', mt: 0.5 }}
														>
															{formatReminderDateTime(rem.date)} ·{' '}
															{getDurationLeft(rem.date)}
														</Typography>
														<Typography
															level="body-xs"
															sx={{ color: 'var(--krona-text-muted)', mt: 0.35 }}
														>
															{rem.occurrence}
														</Typography>
													</Box>
													<Dropdown>
														<MenuButton
															slots={{ root: KronaMoreMenuButton }}
															slotProps={{
																root: {
																	onClick: (e: React.MouseEvent) =>
																		e.stopPropagation(),
																},
															}}
														/>
														<Menu
															placement="bottom-end"
															sx={{ ...kronaMenuSx, zIndex: 1500 }}
														>
															<MenuItem
																onClick={(e) => {
																	e.stopPropagation();
																	handleEdit(idx);
																}}
															>
																<Edit size={16} style={{ marginRight: 8 }} />
																Edit
															</MenuItem>
															<MenuItem
																onClick={(e) => {
																	e.stopPropagation();
																	handleDelete(idx);
																}}
																sx={kronaMenuItemDeleteSx}
															>
																<Trash2 size={16} style={{ marginRight: 8 }} />
																Delete
															</MenuItem>
														</Menu>
													</Dropdown>
												</Box>
											</Box>
										);
									})
								)}
							</Box>
						</Box>

						<Box
							sx={{
								flex: 1,
								minWidth: 0,
								minHeight: 0,
								display: 'flex',
								flexDirection: 'column',
								overflow: 'auto',
								pl: { xs: 0, md: '36px' },
								pt: { xs: 2, md: 1.5 },
							}}
						>
							<CalendarView
								reminders={remindersList}
								focusDate={calendarFocus}
							/>
						</Box>
					</Box>

					<AddEditReminderModal
						open={openAddModal || editIdx !== null}
						onClose={() => {
							setOpenAddModal(false);
							setEditIdx(null);
						}}
						onSave={handleSaveReminder}
						initial={editIdx !== null ? displayReminders[editIdx] : undefined}
					/>
					<Snackbar
						open={showUndo}
						autoHideDuration={4000}
						onClose={() => setShowUndo(false)}
						anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
					>
						<Sheet
							variant="soft"
							color="danger"
							sx={{
								borderRadius: 10,
								fontWeight: 500,
								fontSize: 16,
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'space-between',
								gap: 2,
								px: 2,
								py: 1,
							}}
						>
							<span>Reminder deleted</span>
							<Button
								size="sm"
								variant="soft"
								color="primary"
								startDecorator={<Undo2 size={16} />}
								onClick={handleUndo}
								sx={{ color: '#fff' }}
							>
								Revert
							</Button>
						</Sheet>
					</Snackbar>
				</Box>
			</Box>
		</CssVarsProvider>
	);
}
