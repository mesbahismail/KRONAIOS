'use client';

import * as React from 'react';
import {
	Box,
	Button,
	CssBaseline,
	CssVarsProvider,
	Input,
	Sheet,
	Table,
	Typography,
	Tab,
	TabList,
	Tabs,
	FormHelperText,
	IconButton,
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
	ArrowDown,
	ArrowUp,
	List as ListIcon,
	Calendar as CalendarIcon,
	Search,
	MoreVertical,
	Edit,
	Trash2,
	Undo2,
} from 'lucide-react';
import Top from '@/components/Top';
import Sidemenu from '@/components/Sidemenu';
import Background from '@/components/Background';
import dayjs from 'dayjs';
import { supabase } from '@/lib/supabaseClient';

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
	typeEmoji: string;
	date: string;
	created: string;
	occurrence: string;
};

// Example reminders data
const reminders: Reminder[] = [
	{
		name: 'Doctor Appointment',
		type: 'Health',
		typeEmoji: '🩺',
		date: '2025-11-05T10:00:00.000Z',
		created: '2025-10-25T09:00:00.000Z',
		occurrence: 'One time',
	},
	{
		name: 'Project Deadline',
		type: 'Work',
		typeEmoji: '💼',
		date: '2025-11-10T12:00:00.000Z',
		created: '2025-10-26T09:00:00.000Z',
		occurrence: 'Monthly',
	},
	{
		name: 'Buy Groceries',
		type: 'Personal',
		typeEmoji: '🛒',
		date: '2025-10-30T18:00:00.000Z',
		created: '2025-10-24T09:00:00.000Z',
		occurrence: 'Weekly',
	},
	{
		name: 'Call Mom',
		type: 'Family',
		typeEmoji: '👩‍👧',
		date: '2025-10-29T20:00:00.000Z',
		created: '2025-10-23T09:00:00.000Z',
		occurrence: 'Yearly',
	},
	{
		name: 'Pay Rent',
		type: 'Finance',
		typeEmoji: '🏠',
		date: '2025-11-01T09:00:00.000Z',
		created: '2025-10-22T09:00:00.000Z',
		occurrence: 'One time',
	},
];
type DeletedReminder = Reminder & { idx: number };

const typeEmojiMap: Record<string, string> = {
	Health: '🩺',
	Work: '💼',
	Personal: '🛒',
	Family: '👩‍👧',
	Finance: '🏠',
};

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
	const [typeEmoji, setTypeEmoji] = React.useState(initial?.typeEmoji || '🛒');
	const [occurrence, setOccurrence] = React.useState(
		initial?.occurrence || 'One time',
	);
	const [error, setError] = React.useState('');

	React.useEffect(() => {
		setName(initial?.name || '');
		setType(initial?.type || 'Personal');
		setDate(initial?.date ? initial.date.slice(0, 10) : '');
		setTypeEmoji(initial?.typeEmoji || '🛒');
		setOccurrence(initial?.occurrence || 'One time');
		setError('');
	}, [open, initial]);

	const typeOptions = [
		{ value: 'Health', emoji: '🩺' },
		{ value: 'Work', emoji: '💼' },
		{ value: 'Personal', emoji: '🛒' },
		{ value: 'Family', emoji: '👩‍👧' },
		{ value: 'Finance', emoji: '🏠' },
	];

	const occurrenceOptions = [
		'One time',
		'Weekly',
		'Monthly',
		'Quarterly',
		'Yearly',
	];

	const handleSave = () => {
		if (!name.trim() || !date.trim()) {
			setError('Please enter all required fields.');
			return;
		}
		setError('');
		onSave({
			...initial,
			name,
			type,
			typeEmoji,
			date: new Date(date).toISOString(),
			created: initial?.created || new Date().toISOString(),
			occurrence,
		});
		onClose();
	};

	return (
		<Modal open={open} onClose={onClose}>
			<ModalDialog>
				<Typography level="h4" sx={{ mb: 2, color: '#fff' }}>
					{initial ? 'Edit Reminder' : 'Add New Reminder'}
				</Typography>
				<FormControl sx={{ mb: 2 }} error={!!error && !name.trim()}>
					<FormLabel sx={{ color: '#fff' }}>Name</FormLabel>
					<Input
						value={name}
						onChange={(e) => setName(e.target.value)}
						sx={{
							color: '#fff',
							'& input': { color: '#fff' },
						}}
					/>
					{!!error && !name.trim() && <FormHelperText>{error}</FormHelperText>}
				</FormControl>
				<FormControl sx={{ mb: 2 }}>
					<FormLabel sx={{ color: '#fff' }}>Type</FormLabel>
					<Select
						value={type}
						onChange={(_, v) => {
							const found = typeOptions.find((opt) => opt.value === v);
							setType(v || 'Personal');
							setTypeEmoji(found ? found.emoji : '🛒');
						}}
					>
						{typeOptions.map((opt) => (
							<Option key={opt.value} value={opt.value}>
								<span style={{ marginRight: 8 }}>{opt.emoji}</span>
								{opt.value}
							</Option>
						))}
					</Select>
				</FormControl>
				<FormControl sx={{ mb: 2 }}>
					<FormLabel sx={{ color: '#fff' }}>Occurrence</FormLabel>
					<Select
						value={occurrence}
						onChange={(_, v) => setOccurrence(v || 'One time')}
					>
						{occurrenceOptions.map((opt) => (
							<Option key={opt} value={opt}>
								{opt}
							</Option>
						))}
					</Select>
				</FormControl>
				<FormControl sx={{ mb: 2 }} error={!!error && !date.trim()}>
					<FormLabel sx={{ color: '#fff' }}>Date</FormLabel>
					<Input
						type="date"
						value={date}
						onChange={(e) => setDate(e.target.value)}
						sx={{
							color: '#fff',
							'& input': { color: '#fff' },
						}}
					/>
					{!!error && !date.trim() && <FormHelperText>{error}</FormHelperText>}
				</FormControl>
				<Button
					onClick={handleSave}
					variant="solid"
					color="primary"
					fullWidth
					sx={{ color: '#fff' }}
				>
					{initial ? 'Save Changes' : 'Add Reminder'}
				</Button>
			</ModalDialog>
		</Modal>
	);
}

type SortKey = 'name' | 'type' | 'date' | 'duration' | 'occurrence';
type SortOrder = 'asc' | 'desc';

export default function RemindersPage() {
	const [openAddModal, setOpenAddModal] = React.useState(false);
	const [editIdx, setEditIdx] = React.useState<number | null>(null);
	const [remindersList, setRemindersList] = React.useState(reminders);
	const [sortKey, setSortKey] = React.useState<SortKey>('date');
	const [sortOrder, setSortOrder] = React.useState<SortOrder>('asc');
	const [tab, setTab] = React.useState(0);
	const [search, setSearch] = React.useState('');
	const [menuAnchor, setMenuAnchor] = React.useState<null | HTMLElement>(null);
	const [menuIdx, setMenuIdx] = React.useState<number | null>(null);
	const [deleted, setDeleted] = React.useState<DeletedReminder | null>(null);
	const [showUndo, setShowUndo] = React.useState(false);
	const [userId, setUserId] = React.useState<string | null>(null);

	React.useEffect(() => {
		(async () => {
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
				.select('id, name, type, date_created, due_date, occurrence')
				.eq('user_id', user.id)
				.order('created_at', { ascending: true });
			if (!data) return;
			setRemindersList(
				data.map((row) => ({
					id: row.id,
					name: row.name,
					type: row.type,
					typeEmoji: typeEmojiMap[row.type] || '🛒',
					date: row.due_date ?? new Date(row.date_created).toISOString(),
					created: new Date(row.date_created).toISOString(),
					occurrence: fromDbOccurrence(row.occurrence),
				})),
			);
		})();
	}, []);

	// Sorting logic
	const sortedReminders = React.useMemo(() => {
		const arr = remindersList.filter((rem) =>
			rem.name.toLowerCase().includes(search.toLowerCase()),
		);
		arr.sort((a, b) => {
			let aVal: string | number;
			let bVal: string | number;
			switch (sortKey) {
				case 'name':
					aVal = a.name.toLowerCase();
					bVal = b.name.toLowerCase();
					break;
				case 'type':
					aVal = a.type.toLowerCase();
					bVal = b.type.toLowerCase();
					break;
				case 'date':
					aVal = new Date(a.created).getTime();
					bVal = new Date(b.created).getTime();
					break;
				case 'duration':
					const aDur =
						getDurationLeft(a.date) === 'Overdue'
							? sortOrder === 'asc'
								? Infinity
								: -Infinity
							: parseInt(getDurationLeft(a.date));
					const bDur =
						getDurationLeft(b.date) === 'Overdue'
							? sortOrder === 'asc'
								? Infinity
								: -Infinity
							: parseInt(getDurationLeft(b.date));
					aVal = aDur;
					bVal = bDur;
					break;
				case 'occurrence':
					aVal = a.occurrence || '';
					bVal = b.occurrence || '';
					break;
				default:
					aVal = a.name;
					bVal = b.name;
			}
			if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
			if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
			return 0;
		});
		return arr;
	}, [remindersList, sortKey, sortOrder, search]);

	// Handle sort click
	const handleSort = (key: SortKey) => {
		if (sortKey === key) {
			setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
		} else {
			setSortKey(key);
			setSortOrder('asc');
		}
	};

	// Handle menu open/close
	const handleMenuOpen = (
		event: React.MouseEvent<HTMLButtonElement>,
		idx: number,
	) => {
		setMenuAnchor(event.currentTarget);
		setMenuIdx(idx);
	};
	const handleMenuClose = () => {
		setMenuAnchor(null);
		setMenuIdx(null);
	};

	// Handle edit
	const handleEdit = (idx: number) => {
		setEditIdx(idx);
		handleMenuClose();
	};

	// Handle delete
	const handleDelete = (idx: number) => {
		const toDelete = sortedReminders[idx];
		setDeleted({ ...toDelete, idx });
		if (toDelete?.id && userId) {
			void supabase
				.from('reminders')
				.delete()
				.eq('id', toDelete.id)
				.eq('user_id', userId);
		}
		setRemindersList((list) =>
			toDelete?.id
				? list.filter((r) => r.id !== toDelete.id)
				: list.filter((_, i) => i !== idx),
		);
		setShowUndo(true);
		handleMenuClose();
	};

	// Undo delete
	const handleUndo = () => {
		if (deleted) {
			void (async () => {
				let restoredId = deleted.id;
				if (userId) {
					const { data } = await supabase
						.from('reminders')
						.insert([
							{
								user_id: userId,
								name: deleted.name,
								type: deleted.type,
								date_created: deleted.created.slice(0, 10),
								due_date: deleted.date,
								occurrence: toDbOccurrence(deleted.occurrence),
							},
						])
						.select('id')
						.single();
					restoredId = data?.id;
				}
				setRemindersList((list) => {
					const newList = [...list];
					newList.splice(deleted.idx, 0, { ...deleted, id: restoredId });
					return newList;
				});
			})();
			setDeleted(null);
			setShowUndo(false);
		}
	};

	// Save edit or add
	const handleSaveReminder = (reminder: Reminder) => {
		if (editIdx !== null) {
			const existing = sortedReminders[editIdx];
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
					newList[idxInOriginal] = { ...reminder, id: existing?.id };
				}
				return newList;
			});
			setEditIdx(null);
		} else {
			if (userId) {
				void (async () => {
					const { data } = await supabase
						.from('reminders')
						.insert([
							{
								user_id: userId,
								name: reminder.name,
								type: reminder.type,
								date_created: reminder.created.slice(0, 10),
								due_date: reminder.date,
								occurrence: toDbOccurrence(reminder.occurrence),
							},
						])
						.select('id')
						.single();
					setRemindersList((prev) => [...prev, { ...reminder, id: data?.id }]);
				})();
				return;
			}
			setRemindersList((prev) => [...prev, reminder]);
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

	function CalendarView({ reminders }: { reminders: Reminder[] }) {
		const [current, setCurrent] = React.useState(dayjs());
		const matrix = getMonthMatrix(current.year(), current.month());

		const remindersByDate = React.useMemo(() => {
			const map: Record<string, Reminder[]> = {};
			reminders.forEach((rem) => {
				const createdDay = dayjs(rem.created).format('YYYY-MM-DD');
				if (!map[createdDay]) map[createdDay] = [];
				map[createdDay].push(rem);

				if (rem.occurrence && rem.occurrence !== 'One time') {
					const repeatStart = dayjs(rem.created);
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
								fontWeight: 700,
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
										<span style={{ marginRight: 4 }}>{rem.typeEmoji}</span>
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
				<Sidemenu />
				<Box
					className="krona-main-content"
					sx={{
						flex: 1,
						display: 'flex',
						flexDirection: 'column',
						position: 'relative',
						zIndex: 1,
					}}
				>
					<Top title="Reminders" />
						<Box sx={{ px: { xs: 2, md: 0 }, pb: { xs: 2, md: 0 }, flex: 1 }}>
						{/* Tabs, Search, Add Button */}
						<Box
							sx={{
								display: 'flex',
								flexDirection: { xs: 'column', md: 'row' },
								alignItems: { xs: 'stretch', md: 'center' },
								gap: { xs: 2, md: 0 },
								bgcolor: 'transparent',
								minHeight: { md: 96 },
								position: 'relative',
							}}
						>
							{/* Custom Toggle Tabs */}
							<Box
								sx={{
									minWidth: 220,
									height: 48,
									display: 'flex',
									alignItems: 'center',
									gap: '8px',
									flexWrap: { xs: 'wrap', md: 'nowrap' },
									background: 'transparent',
									borderRadius: '100px',
										border: '1px solid rgba(255,255,255,0.24)',
										boxShadow: 'none',
										p: 0.5,
									}}
							>
								<Button
									variant={tab === 0 ? 'solid' : 'plain'}
									color="primary"
									sx={{
										fontWeight: 600,
										fontSize: 16,
										display: 'flex',
										alignItems: 'center',
										gap: 1,
										height: 40,
										minHeight: 40,
										maxHeight: 40,
										borderRadius: '100px',
										px: 2.5,
										color: '#fff',
										background:
											tab === 0
												? 'var(--krona-accent-gradient)'
												: 'transparent',
											'&:hover': {
												backgroundColor:
													tab === 0
														? 'var(--krona-accent-gradient-hover)'
														: 'rgba(255,255,255,0.08)',
											},
									}}
									onClick={() => setTab(0)}
									startDecorator={<ListIcon size={18} />}
								>
									List
								</Button>
								<Button
									variant={tab === 1 ? 'solid' : 'plain'}
									color="primary"
									sx={{
										fontWeight: 600,
										fontSize: 16,
										display: 'flex',
										alignItems: 'center',
										gap: 1,
										height: 40,
										minHeight: 40,
										maxHeight: 40,
										borderRadius: '100px',
										px: 2.5,
										color: '#fff',
										background:
											tab === 1
												? 'var(--krona-accent-gradient)'
												: 'transparent',
											'&:hover': {
												backgroundColor:
													tab === 1
														? 'var(--krona-accent-gradient-hover)'
														: 'rgba(255,255,255,0.08)',
											},
									}}
									onClick={() => setTab(1)}
									startDecorator={<CalendarIcon size={18} />}
								>
									Calendar
								</Button>
							</Box>
							{/* Centered Search */}
							<Box
								sx={{
									flex: 1,
									display: 'flex',
									justifyContent: { xs: 'stretch', md: 'center' },
								}}
							>
								{tab === 0 ? (
									<Input
										placeholder="Search reminders…"
										value={search}
										onChange={(e) => setSearch(e.target.value)}
										startDecorator={
											<Search size={18} color="rgba(255,255,255,0.64)" />
										}
										sx={{
											borderRadius: '100px',
											width: 600,
											maxWidth: '100%',
											bgcolor: 'transparent',
											border: '1px solid rgba(255,255,255,0.48)',
											fontSize: 16,
											height: 48,
											minHeight: 48,
											maxHeight: 48,
											display: 'flex',
											alignItems: 'center',
											color: '#fff',
											'& input': { color: '#fff' },
											'& input::placeholder': {
												color: 'rgba(255,255,255,0.64)',
											},
										}}
									/>
								) : null}
							</Box>
							{/* Add Button */}
							<Button
								variant="solid"
								color="primary"
								startDecorator={<Plus size={20} />}
								sx={{
									borderRadius: '100px',
									fontWeight: 600,
									fontSize: 16,
									px: 3,
									py: 1.25,
									height: 48,
									minHeight: 48,
									maxHeight: 48,
									display: 'flex',
									alignItems: 'center',
									background: 'var(--krona-accent-gradient)',
									color: '#fff',
									width: { xs: '100%', md: 'auto' },
									'&:hover': {
background: 'var(--krona-accent-gradient-hover)',
},
								}}
								onClick={() => {
									setEditIdx(null);
									setOpenAddModal(true);
								}}
							>
								Add New
							</Button>
						</Box>
						<AddEditReminderModal
							open={openAddModal || editIdx !== null}
							onClose={() => {
								setOpenAddModal(false);
								setEditIdx(null);
							}}
							onSave={handleSaveReminder}
							initial={editIdx !== null ? sortedReminders[editIdx] : undefined}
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
						{tab === 0 && (
							<Box sx={{ overflowX: { xs: 'auto', md: 'visible' } }}>
								<Table
									borderAxis="xBetween"
									size="lg"
									sx={{
										borderRadius: '16px',
										background: 'transparent',
										boxShadow: 'none',
										minWidth: 1100,
										mt: 3,
										'& th': {
											fontWeight: 700,
											fontSize: 16,
											cursor: 'pointer',
											userSelect: 'none',
											color: '#fff',
											backgroundColor: 'transparent',
											borderColor: 'rgba(255,255,255,0.24)',
										},
										'& td': {
											fontSize: 15,
											color: '#fff',
											backgroundColor: 'transparent',
											borderColor: 'rgba(255,255,255,0.24)',
										},
										'& tr': {
											backgroundColor: 'transparent',
										},
									}}
								>
									<thead>
										<tr>
											<th
												onClick={() => handleSort('name')}
												style={{ width: '30%' }}
											>
												<Box
													sx={{
														display: 'flex',
														alignItems: 'center',
														gap: 0.5,
													}}
												>
													Name
													{sortKey === 'name' ? (
														sortOrder === 'asc' ? (
															<ArrowUp size={16} color="#6366f1" />
														) : (
															<ArrowDown size={16} color="#6366f1" />
														)
													) : (
														<ArrowUp
															size={16}
															color="#bbb"
															style={{ opacity: 0.5 }}
														/>
													)}
												</Box>
											</th>
											<th onClick={() => handleSort('type')}>
												<Box
													sx={{
														display: 'flex',
														alignItems: 'center',
														gap: 0.5,
													}}
												>
													Type
													{sortKey === 'type' ? (
														sortOrder === 'asc' ? (
															<ArrowUp size={16} color="#6366f1" />
														) : (
															<ArrowDown size={16} color="#6366f1" />
														)
													) : (
														<ArrowUp
															size={16}
															color="#bbb"
															style={{ opacity: 0.5 }}
														/>
													)}
												</Box>
											</th>
											<th onClick={() => handleSort('occurrence')}>
												<Box
													sx={{
														display: 'flex',
														alignItems: 'center',
														gap: 0.5,
													}}
												>
													Occurrence
													{sortKey === 'occurrence' ? (
														sortOrder === 'asc' ? (
															<ArrowUp size={16} color="#6366f1" />
														) : (
															<ArrowDown size={16} color="#6366f1" />
														)
													) : (
														<ArrowUp
															size={16}
															color="#bbb"
															style={{ opacity: 0.5 }}
														/>
													)}
												</Box>
											</th>
											<th onClick={() => handleSort('date')}>
												<Box
													sx={{
														display: 'flex',
														alignItems: 'center',
														gap: 0.5,
													}}
												>
													Date Created
													{sortKey === 'date' ? (
														sortOrder === 'asc' ? (
															<ArrowUp size={16} color="#6366f1" />
														) : (
															<ArrowDown size={16} color="#6366f1" />
														)
													) : (
														<ArrowUp
															size={16}
															color="#bbb"
															style={{ opacity: 0.5 }}
														/>
													)}
												</Box>
											</th>
											<th onClick={() => handleSort('duration')}>
												<Box
													sx={{
														display: 'flex',
														alignItems: 'center',
														gap: 0.5,
													}}
												>
													Days Left
													{sortKey === 'duration' ? (
														sortOrder === 'asc' ? (
															<ArrowUp size={16} color="#6366f1" />
														) : (
															<ArrowDown size={16} color="#6366f1" />
														)
													) : (
														<ArrowUp
															size={16}
															color="#bbb"
															style={{ opacity: 0.5 }}
														/>
													)}
												</Box>
											</th>
										</tr>
									</thead>
									<tbody>
										{sortedReminders.map((rem, idx) => (
											<tr key={rem.name + idx}>
												<td style={{ width: '30%' }}>{rem.name}</td>
												<td>
													<span style={{ fontSize: 20, marginRight: 8 }}>
														{rem.typeEmoji}
													</span>
													{rem.type}
												</td>
												<td>{rem.occurrence}</td>
												<td>
													{new Date(rem.created).toLocaleDateString(undefined, {
														year: 'numeric',
														month: 'short',
														day: 'numeric',
													})}
												</td>
												<td>
													<Box
														sx={{
															display: 'flex',
															alignItems: 'center',
															justifyContent: 'space-between',
														}}
													>
														<span>{getDurationLeft(rem.date)}</span>
														<IconButton
															variant="plain"
															color="neutral"
															onClick={(
																e: React.MouseEvent<HTMLButtonElement>,
															) => handleMenuOpen(e, idx)}
															sx={{
																color: '#fff',
																ml: 2,
															}}
														>
															<MoreVertical size={20} />
														</IconButton>
														{menuIdx === idx && (
															<Menu
																open={Boolean(menuAnchor)}
																anchorEl={menuAnchor}
																onClose={handleMenuClose}
																placement="bottom-end"
																sx={{ zIndex: 1500 }}
															>
																<MenuItem onClick={() => handleEdit(idx)}>
																	<Edit size={16} style={{ marginRight: 8 }} />
																	Edit
																</MenuItem>
																<MenuItem
																	color="danger"
																	onClick={() => handleDelete(idx)}
																>
																	<Trash2
																		size={16}
																		style={{ marginRight: 8 }}
																	/>
																	Delete
																</MenuItem>
															</Menu>
														)}
													</Box>
												</td>
											</tr>
										))}
									</tbody>
								</Table>
							</Box>
						)}
						{tab === 1 && (
							<Box
								sx={{
									borderRadius: '16px',
									background: 'transparent',
									minHeight: 300,
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
								}}
							>
								<CalendarView reminders={remindersList} />
							</Box>
						)}
					</Box>
				</Box>
			</Box>
		</CssVarsProvider>
	);
}
