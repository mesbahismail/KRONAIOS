'use client';

import * as React from 'react';
import { useState, useEffect, useRef } from 'react';
import { CssVarsProvider, extendTheme } from '@mui/joy/styles';
import CssBaseline from '@mui/joy/CssBaseline';
import Box from '@mui/joy/Box';
import Typography from '@mui/joy/Typography';
import Button from '@mui/joy/Button';
import Sheet from '@mui/joy/Sheet';
import IconButton from '@mui/joy/IconButton';
import Table from '@mui/joy/Table';
import Modal from '@mui/joy/Modal';
import Input from '@mui/joy/Input';
import FormControl from '@mui/joy/FormControl';
import FormLabel from '@mui/joy/FormLabel';
import Menu from '@mui/joy/Menu';
import MenuItem from '@mui/joy/MenuItem';
import {
	Play,
	Edit,
	Search,
	Clock,
	FolderPlus,
	ArrowUpDown,
	Plus,
	ChevronDown,
	MoveHorizontal,
} from 'lucide-react';
import { styled } from '@mui/joy/styles';

// Components
import Sidemenu from '@/components/Sidemenu';
import Background from '@/components/Background';
import { usePomodoro } from '@/components/PomodoroContext';
import Top from '@/components/Top';
import { supabase } from '@/lib/supabaseClient';
import { logEventSync } from '@/lib/telemetry';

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
	components: {
		JoyInput: {
			styleOverrides: {
				root: {
					boxShadow: 'none',
					'&:focus-within': {
						boxShadow: 'none',
					},
					'&:hover': {
						boxShadow: 'none',
					},
				},
			},
		},
	},
});

// Custom styled Sheet for sliding modal
const SlideSheet = styled(Sheet)(({ theme }) => ({
	position: 'fixed',
	top: 0,
	right: 0,
	height: '100vh',
	width: 400,
	maxWidth: '100vw',
	borderRadius: 0,
	boxShadow: 'lg',
	background: 'rgba(113,90,123,0.24)',
	backdropFilter: 'blur(16px)',
	WebkitBackdropFilter: 'blur(16px)',
	zIndex: 1400,
	display: 'flex',
	flexDirection: 'column',
	transition: 'transform 0.35s cubic-bezier(.4,0,.2,1)',
	transform: 'translateX(0)',
	color: '#fff',
}));

// Sample tasks data
interface Task {
	id: string;
	name: string;
	project: string;
	totalTime: number; // worked time in seconds
	assignedSeconds?: number; // planned/assigned time in seconds
	priority?: 'low' | 'medium' | 'high';
	createdAt: Date;
}

type TaskRow = {
	id: string;
	name: string;
	assigned_seconds: number | null;
	total_time_seconds: number | null;
	priority: 'low' | 'medium' | 'high' | null;
	created_at: string;
	project_id: string | null;
};

const initialTasks: Task[] = [];

function TimerPageContent() {
	const {
		mode,
		setMode,
		remaining,
		running,
		start,
		pause,
		skip,
		reset,
		format,
		todayTotal,
		last7Days,
		formatHours,
		resetTimerForMode,
	} = usePomodoro();

	// Edit modal state
	const [editOpen, setEditOpen] = useState(false);
	const [workMinutes, setWorkMinutes] = useState(25);
	const [breakMinutes, setBreakMinutes] = useState(5);
	const [longBreakMinutes, setLongBreakMinutes] = useState(15);

	// Tasks state
	const [tasks, setTasks] = useState<Task[]>(initialTasks);
	const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
	const [taskSearch, setTaskSearch] = useState('');
	const [elapsedWorkTime, setElapsedWorkTime] = useState(0);
	const [taskSort, setTaskSort] = useState<'latest' | 'priority' | 'name'>(
		'latest',
	);
	const [sortAnchor, setSortAnchor] = useState<null | HTMLElement>(null);
	const [addTaskOpen, setAddTaskOpen] = useState(false);
	const [newTaskName, setNewTaskName] = useState('');
	const [newTaskAssigned, setNewTaskAssigned] = useState<number | ''>('');
	const [statsRange, setStatsRange] = useState<'daily' | 'monthly' | 'yearly'>(
		'daily',
	);
	const [statsAnchor, setStatsAnchor] = useState<null | HTMLElement>(null);
	const prevModeRef = useRef(mode);
	const [mounted, setMounted] = useState(false);

	useEffect(() => {
		setMounted(true);
	}, []);

	// Resizable layout state (md+ only)
	const containerRef = useRef<HTMLDivElement | null>(null);
	const [leftPct, setLeftPct] = useState<number>(60); // timer section width in % on md+
	const [dragging, setDragging] = useState<boolean>(false);

	// Drag handlers for divider
	useEffect(() => {
		if (!dragging) return;
		const onMove = (e: MouseEvent) => {
			const el = containerRef.current;
			if (!el) return;
			const rect = el.getBoundingClientRect();
			const x = Math.max(rect.left, Math.min(e.clientX, rect.right));
			const pct = ((x - rect.left) / rect.width) * 100;
			const clamped = Math.max(30, Math.min(70, pct));
			setLeftPct(clamped);
		};
		const onUp = () => {
			setDragging(false);
			document.body.style.userSelect = '';
			document.body.style.cursor = '';
		};
		document.addEventListener('mousemove', onMove);
		document.addEventListener('mouseup', onUp, { once: true });
		// Improve UX while dragging
		document.body.style.userSelect = 'none';
		document.body.style.cursor = 'col-resize';
		return () => {
			document.removeEventListener('mousemove', onMove);
			document.removeEventListener('mouseup', onUp);
			document.body.style.userSelect = '';
			document.body.style.cursor = '';
		};
	}, [dragging]);

	// Invoice modal state
	const [invoiceOpen, setInvoiceOpen] = useState(false);
	const [newInvoice, setNewInvoice] = useState({
		clientName: '',
		amount: 0,
		dueDate: '',
	});

	// Save handler for routine edit
	const handleSave = () => {
		setEditOpen(false);
	};

	// Load tasks from Supabase
	useEffect(() => {
		(async () => {
			try {
				const { data: userRes } = await supabase.auth.getUser();
				if (!userRes.user) return;
				const { data, error } = await supabase
					.from('tasks')
					.select(
						'id,name,assigned_seconds,total_time_seconds,priority,created_at,project_id',
					)
					.order('created_at', { ascending: false });
				if (error) return;
				const mapped: Task[] = ((data as TaskRow[] | null) || []).map((t) => ({
					id: t.id,
					name: t.name,
					project: t.project_id ? 'Project' : 'Unassigned',
					totalTime: Number(t.total_time_seconds || 0),
					assignedSeconds: t.assigned_seconds ?? undefined,
					priority: t.priority ?? undefined,
					createdAt: new Date(t.created_at),
				}));
				setTasks(mapped);
			} catch {}
		})();
	}, []);

	// Track elapsed work time when timer is running in work mode
	useEffect(() => {
		if (running && mode === 'work' && selectedTaskId) {
			const interval = setInterval(() => {
				setElapsedWorkTime((prev) => prev + 1);
			}, 1000);
			return () => clearInterval(interval);
		}
	}, [running, mode, selectedTaskId]);

	// When timer stops or mode changes, add elapsed time to selected task
	useEffect(() => {
		if (!running && elapsedWorkTime > 0 && selectedTaskId) {
			setTasks((prev) =>
				prev.map((task) =>
					task.id === selectedTaskId
						? { ...task, totalTime: task.totalTime + elapsedWorkTime }
						: task,
				),
			);
			setElapsedWorkTime(0);
		}
	}, [running, selectedTaskId, elapsedWorkTime]);

	// If mode switches away from work (e.g., auto-start break), flush elapsed work time
	useEffect(() => {
		const prevMode = prevModeRef.current;
		if (
			prevMode === 'work' &&
			mode !== 'work' &&
			elapsedWorkTime > 0 &&
			selectedTaskId
		) {
			setTasks((prev) =>
				prev.map((task) =>
					task.id === selectedTaskId
						? { ...task, totalTime: task.totalTime + elapsedWorkTime }
						: task,
				),
			);
			setElapsedWorkTime(0);
		}
		prevModeRef.current = mode;
	}, [mode, elapsedWorkTime, selectedTaskId]);

	// Initial sync (optional): ensure timer has valid duration on first mount
	useEffect(() => {
		resetTimerForMode(mode);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	const safeTodayTotal =
		typeof todayTotal === 'object' &&
		todayTotal !== null &&
		'work' in todayTotal &&
		'rest' in todayTotal
			? todayTotal
			: { work: 0, rest: 0 };

	// Normalize last 7 days from context (avoid non-deterministic date generation in render).
	const daysArray =
		Array.isArray(last7Days) && last7Days.length > 0
			? last7Days
					.slice(0, 7)
					.map((d) => ({
						date:
							typeof d.key === 'string'
								? d.key
								: d.date instanceof Date
									? d.date.toISOString().slice(0, 10)
									: String(d.date),
						work: d.work || 0,
						rest: d.rest || 0,
					}))
					.reverse()
			: Array.from({ length: 7 }, (_, i) => ({
					date: `1970-01-${String(i + 1).padStart(2, '0')}`,
					work: 0,
					rest: 0,
				}));

	const totalWork = daysArray.reduce((sum, d) => sum + (d.work || 0), 0);
	const totalRest = daysArray.reduce((sum, d) => sum + (d.rest || 0), 0);

	// Filter tasks
	const filteredTasks = tasks.filter(
		(task) =>
			task.name.toLowerCase().includes(taskSearch.toLowerCase()) ||
			task.project.toLowerCase().includes(taskSearch.toLowerCase()),
	);

	// Sort tasks based on selection
	const sortedTasks = [...filteredTasks].sort((a, b) => {
		if (taskSort === 'latest') {
			return b.createdAt.getTime() - a.createdAt.getTime();
		}
		const rank = { high: 3, medium: 2, low: 1 } as const;
		const ar = rank[a.priority || 'low'];
		const br = rank[b.priority || 'low'];
		if (br !== ar) return br - ar; // high first
		return b.createdAt.getTime() - a.createdAt.getTime();
	});

	const selectedTask = tasks.find((t) => t.id === selectedTaskId);

	// Implemented (was throwing)
	function handleAddInvoice() {
		// Replace with API integration if needed
		console.log('Invoice created:', newInvoice);
		setInvoiceOpen(false);
		setNewInvoice({ clientName: '', amount: 0, dueDate: '' });
	}

	// Persist selected task for session linkage
	useEffect(() => {
		try {
			if (selectedTaskId) {
				window.localStorage.setItem('krona:selectedTaskId', selectedTaskId);
				logEventSync('task_select', { task_id: selectedTaskId });
			} else {
				window.localStorage.removeItem('krona:selectedTaskId');
			}
		} catch {}
	}, [selectedTaskId]);

	// Add Task modal submit helper
	const handleAddTask = () => {
		if (!newTaskName.trim()) return;
		const t: Task = {
			id: String(Date.now()),
			name: newTaskName.trim(),
			project: 'Unassigned',
			totalTime: 0,
			assignedSeconds:
				newTaskAssigned === '' ? undefined : Number(newTaskAssigned),
			createdAt: new Date(),
		};
		setTasks((prev) => [t, ...prev]);
		logEventSync('task_create', {
			id: t.id,
			name: t.name,
			assigned_seconds: t.assignedSeconds ?? null,
		});
		setNewTaskName('');
		setNewTaskAssigned('');
		setAddTaskOpen(false);

		// Persist to Supabase
		(async () => {
			try {
				const { data: userRes } = await supabase.auth.getUser();
				if (!userRes.user) return;
				const insert = {
					user_id: userRes.user.id,
					name: t.name,
					assigned_seconds: t.assignedSeconds ?? null,
					priority: t.priority ?? null,
					total_time_seconds: 0,
				};
				const { data, error } = await supabase
					.from('tasks')
					.insert([insert])
					.select('id,created_at');
				if (!error && data && data[0]) {
					setTasks((prev) =>
						prev.map((x) =>
							x.id === t.id
								? {
										...t,
										id: data[0].id,
										createdAt: new Date(data[0].created_at),
									}
								: x,
						),
					);
					// Persist selection for linkage
					setSelectedTaskId(data[0].id);
				}
			} catch {}
		})();
	};

	// Wrap timer controls to log
	const onStart = () => {
		logEventSync('timer_start', { mode });
		start();
	};
	const onPause = () => {
		logEventSync('timer_pause', { mode, remaining });
		pause();
	};
	const onSkip = () => {
		logEventSync('timer_skip', { from: mode, remaining });
		skip();
	};
	const onReset = () => {
		logEventSync('timer_reset', { mode });
		reset();
	};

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
				}}
			>
				<Background />
				<Sidemenu />

				{/* MAIN */}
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
					<Top title="Timer" />

					{/* Floating Edit Routine Button */}
					<IconButton
						variant="solid"
						color="primary"
						onClick={() => setEditOpen(true)}
						sx={{
							position: 'fixed',
							right: 24,
							bottom: 24,
							width: 56,
							height: 56,
							borderRadius: '50%',
							background: 'var(--krona-accent-gradient)',
							boxShadow: '0 4px 16px 0 rgba(99,102,241,0.18)',
							zIndex: 1300,
							'&:hover': {
								background: 'var(--krona-accent-gradient)',
							},
						}}
					>
						<Edit size={28} color="#fff" />
					</IconButton>

					{/* Edit Routine Modal */}
					<Modal
						open={editOpen}
						onClose={() => setEditOpen(false)}
						sx={{
							zIndex: 1400,
							p: 0,
							m: 0,
							display: 'flex',
							alignItems: 'flex-start',
							justifyContent: 'flex-end',
						}}
						slotProps={{
							backdrop: {
								sx: {
									background: 'rgba(0,0,0,0.12)',
									backdropFilter: 'blur(2px)',
								},
							},
						}}
					>
						<SlideSheet>
							<Box sx={{ p: 4, flex: 1, overflowY: 'auto' }}>
								<Typography level="h4" sx={{ mb: 2, color: '#fff' }}>
									Edit Pomodoro Routine
								</Typography>
								<form
									onSubmit={(e) => {
										e.preventDefault();
										setEditOpen(false);
										handleSave();
									}}
								>
									<Box
										sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
									>
										<FormControl>
											<FormLabel sx={{ color: '#fff' }}>
												Work (minutes)
											</FormLabel>
											<Input
												value={workMinutes}
												onChange={(e) => setWorkMinutes(Number(e.target.value))}
												required
												slotProps={{
													input: {
														type: 'number',
														min: 1,
													},
												}}
												sx={{
													bgcolor: 'transparent',
													border: '1px solid rgba(255,255,255,0.64)',
													borderRadius: '110px',
													height: '48px',
													color: '#fff',
													'& input': { color: '#fff' },
												}}
											/>
										</FormControl>
										<FormControl>
											<FormLabel sx={{ color: '#fff' }}>
												Short Break (minutes)
											</FormLabel>
											<Input
												value={breakMinutes}
												onChange={(e) =>
													setBreakMinutes(Number(e.target.value))
												}
												required
												slotProps={{
													input: {
														type: 'number',
														min: 1,
													},
												}}
												sx={{
													bgcolor: 'transparent',
													border: '1px solid rgba(255,255,255,0.64)',
													borderRadius: '110px',
													height: '48px',
													color: '#fff',
													'& input': { color: '#fff' },
												}}
											/>
										</FormControl>
										<FormControl>
											<FormLabel sx={{ color: '#fff' }}>
												Long Break (minutes)
											</FormLabel>
											<Input
												value={longBreakMinutes}
												onChange={(e) =>
													setLongBreakMinutes(Number(e.target.value))
												}
												required
												slotProps={{
													input: {
														type: 'number',
														min: 1,
													},
												}}
												sx={{
													bgcolor: 'transparent',
													border: '1px solid rgba(255,255,255,0.64)',
													borderRadius: '110px',
													height: '48px',
													color: '#fff',
													'& input': { color: '#fff' },
												}}
											/>
										</FormControl>
										<Box
											sx={{
												display: 'flex',
												flexDirection: 'column',
												gap: 1.5,
												mt: 4,
											}}
										>
											<Button
												type="submit"
												variant="solid"
												color="primary"
												fullWidth
												sx={{
													borderRadius: '110px',
													height: 48,
													background: 'var(--krona-accent-gradient)',
													color: '#fff',
													fontSize: 16,
													fontWeight: 500,
													textTransform: 'none',
													'&:hover': {
														background: 'var(--krona-accent-gradient)',
													},
												}}
											>
												Save
											</Button>
											<Button
												type="button"
												variant="plain"
												color="neutral"
												onClick={() => setEditOpen(false)}
												fullWidth
												sx={{
													borderRadius: '110px',
													height: 48,
													color: '#fff !important',
													fontSize: 16,
													fontWeight: 500,
													textTransform: 'none',
													'&:hover': {
														backgroundColor: 'rgba(255,255,255,0.08)',
														color: '#fff !important',
													},
													'&:active': {
														color: '#fff !important',
													},
													'&:focus': {
														color: '#fff !important',
													},
												}}
											>
												Cancel
											</Button>
										</Box>
									</Box>
								</form>
							</Box>
						</SlideSheet>
					</Modal>

					{/* New Invoice Modal */}
					<Modal
						open={invoiceOpen}
						onClose={() => setInvoiceOpen(false)}
						sx={{
							zIndex: 1400,
							p: 0,
							m: 0,
							display: 'flex',
							alignItems: 'flex-start',
							justifyContent: 'flex-end',
						}}
						slotProps={{
							backdrop: {
								sx: {
									background: 'rgba(0,0,0,0.12)',
									backdropFilter: 'blur(2px)',
								},
							},
						}}
					>
						<SlideSheet>
							<Box sx={{ p: 4, flex: 1, overflowY: 'auto' }}>
								<Typography level="h4" sx={{ mb: 3, color: '#fff' }}>
									New Invoice
								</Typography>
								<form
									onSubmit={(e) => {
										e.preventDefault();
										handleAddInvoice();
									}}
								>
									<Box
										sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
									>
										<FormControl>
											<FormLabel sx={{ color: '#fff' }}>Client Name</FormLabel>
											<Input
												value={newInvoice.clientName}
												onChange={(e) =>
													setNewInvoice({
														...newInvoice,
														clientName: e.target.value,
													})
												}
												required
												sx={{
													bgcolor: 'transparent',
													border: '1px solid rgba(255,255,255,0.64)',
													borderRadius: '110px',
													height: '48px',
													color: '#fff',
													'& input': { color: '#fff' },
													'& input::placeholder': {
														color: 'rgba(255,255,255,0.64)',
													},
												}}
											/>
										</FormControl>
										<FormControl>
											<FormLabel sx={{ color: '#fff' }}>Amount ($)</FormLabel>
											<Input
												type="number"
												value={newInvoice.amount || ''}
												onChange={(e) =>
													setNewInvoice({
														...newInvoice,
														amount: Number(e.target.value),
													})
												}
												required
												slotProps={{
													input: {
														min: 0,
														step: 0.01,
													},
												}}
												sx={{
													bgcolor: 'transparent',
													border: '1px solid rgba(255,255,255,0.64)',
													borderRadius: '110px',
													height: '48px',
													color: '#fff',
													'& input': { color: '#fff' },
													'& input::placeholder': {
														color: 'rgba(255,255,255,0.64)',
													},
												}}
											/>
										</FormControl>
										<FormControl>
											<FormLabel sx={{ color: '#fff' }}>Due Date</FormLabel>
											<Input
												type="date"
												value={newInvoice.dueDate}
												onChange={(e) =>
													setNewInvoice({
														...newInvoice,
														dueDate: e.target.value,
													})
												}
												required
												sx={{
													bgcolor: 'transparent',
													border: '1px solid rgba(255,255,255,0.64)',
													borderRadius: '110px',
													height: '48px',
													color: '#fff',
													'& input': { color: '#fff' },
													'& input::placeholder': {
														color: 'rgba(255,255,255,0.64)',
													},
												}}
											/>
										</FormControl>
										<Box
											sx={{
												display: 'flex',
												flexDirection: 'column',
												gap: 1.5,
												mt: 4,
											}}
										>
											<Button
												type="submit"
												variant="solid"
												color="primary"
												fullWidth
												sx={{
													borderRadius: '110px',
													height: 48,
													background: 'var(--krona-accent-gradient)',
													color: '#fff',
													fontSize: 16,
													fontWeight: 500,
													textTransform: 'none',
													'&:hover': {
														background: 'var(--krona-accent-gradient)',
													},
												}}
											>
												Create Invoice
											</Button>
											<Button
												type="button"
												variant="plain"
												color="neutral"
												onClick={() => setInvoiceOpen(false)}
												fullWidth
												sx={{
													borderRadius: '110px',
													height: 48,
													color: '#fff !important',
													fontSize: 16,
													fontWeight: 500,
													textTransform: 'none',
													'&:hover': {
														backgroundColor: 'rgba(255,255,255,0.08)',
														color: '#fff !important',
													},
													'&:active': {
														color: '#fff !important',
													},
													'&:focus': {
														color: '#fff !important',
													},
												}}
											>
												Cancel
											</Button>
										</Box>
									</Box>
								</form>
							</Box>
						</SlideSheet>
					</Modal>

					{/* Main Content - Timer and Tasks Side by Side */}
					<Box
						sx={{
							flex: 1,
							display: 'flex',
							flexDirection: { xs: 'column', md: 'row' },
							px: { xs: 2, md: 3 },
							pt: { xs: 2, md: 3 },
							gap: { xs: 2, md: 0 },
						}}
						ref={containerRef}
					>
						{/* Timer Section - 60% */}
						<Box
							sx={{
								width: { xs: '100%', md: `${leftPct}%` },
								display: 'flex',
								flexDirection: 'column',
								alignItems: 'center',
								pr: { xs: 0, md: 3 },
								gap: '24px',
							}}
						>
							{/* Mode Selector */}
							<Box
								sx={{
									minWidth: 220,
									height: 48,
									display: 'flex',
									alignItems: 'center',
									gap: '8px',
									background: 'transparent',
									borderRadius: '100px',
									border: '1px solid rgba(255,255,255,0.48)',
									boxShadow: 'none',
									p: 0.5,
								}}
							>
								<Button
									variant={mode === 'work' ? 'solid' : 'plain'}
									color="primary"
									sx={{
										fontWeight: 600,
										fontSize: 16,
										display: 'flex',
										alignItems: 'center',
										height: 40,
										minHeight: 40,
										maxHeight: 40,
										borderRadius: '100px',
										px: 2.5,
										color: '#fff',
										background:
											mode === 'work'
												? 'var(--krona-accent-gradient)'
												: 'transparent',
										'&:hover': {
											background:
												mode === 'work'
													? 'var(--krona-accent-gradient)'
													: 'rgba(255,255,255,0.08)',
										},
									}}
									onClick={() => setMode('work')}
								>
									Work
								</Button>
								<Button
									variant={mode === 'break' ? 'solid' : 'plain'}
									color="primary"
									sx={{
										fontWeight: 600,
										fontSize: 16,
										display: 'flex',
										alignItems: 'center',
										height: 40,
										minHeight: 40,
										maxHeight: 40,
										borderRadius: '100px',
										px: 2.5,
										color: '#fff',
										background:
											mode === 'break'
												? 'var(--krona-accent-gradient)'
												: 'transparent',
										'&:hover': {
											background:
												mode === 'break'
													? 'var(--krona-accent-gradient)'
													: 'rgba(255,255,255,0.08)',
										},
									}}
									onClick={() => setMode('break')}
								>
									Short Break
								</Button>
								<Button
									variant={mode === 'longBreak' ? 'solid' : 'plain'}
									color="primary"
									sx={{
										fontWeight: 600,
										fontSize: 16,
										display: 'flex',
										alignItems: 'center',
										height: 40,
										minHeight: 40,
										maxHeight: 40,
										borderRadius: '100px',
										px: 2.5,
										color: '#fff',
										background:
											mode === 'longBreak'
												? 'var(--krona-accent-gradient)'
												: 'transparent',
										'&:hover': {
											background:
												mode === 'longBreak'
													? 'var(--krona-accent-gradient)'
													: 'rgba(255,255,255,0.08)',
										},
									}}
									onClick={() => setMode('longBreak')}
								>
									Long Break
								</Button>
							</Box>

							{/* Timer Display */}
							<Box
								sx={{
									display: 'flex',
									flexDirection: 'column',
									alignItems: 'center',
								}}
							>
								<Typography
									sx={{
										fontSize: '24px',
										display: 'flex',
										alignItems: 'center',
										gap: 1,
										color: '#fff',
									}}
								>
									{(() => {
										switch (mode) {
											case 'work':
												return (
													<>
														<span role="img" aria-label="muscle">
															💪
														</span>
														Work that ass off buddy!
													</>
												);
											case 'break':
												return (
													<>
														<span role="img" aria-label="battery">
															🔋
														</span>
														It&apos;s time to recharge
													</>
												);
											case 'longBreak':
												return (
													<>
														<span role="img" aria-label="coffee">
															☕
														</span>
														Enjoy your break!
													</>
												);
											default:
												return null;
										}
									})()}
								</Typography>
								<Typography
									level="h1"
									sx={{
										fontSize: { xs: '64px', sm: '80px', md: '104px' },
										lineHeight: { xs: '72px', sm: '88px', md: '120px' },
										background:
											'linear-gradient(to bottom, #ffffffff, rgba(220, 220, 220, 0.64))',
										WebkitBackgroundClip: 'text',
										WebkitTextFillColor: 'transparent',
										letterSpacing: '-2px',
										textAlign: 'center',
									}}
								>
									{format(remaining)}
								</Typography>
							</Box>

							{/* Selected Task Display */}
							{selectedTask && mode === 'work' && (
								<Box
									sx={{
										display: 'flex',
										alignItems: 'center',
										gap: 1,
										px: 3,
										py: 1.5,
										borderRadius: '100px',
										bgcolor: 'rgba(96, 97, 243, 0.12)',
										border: '1px solid rgba(96, 97, 243, 0.24)',
									}}
								>
									<Clock size={18} color="#6061F3" />
									<Typography
										level="body-md"
										sx={{ color: '#fff', fontWeight: 500 }}
									>
										Tracking: {selectedTask.name}
									</Typography>
								</Box>
							)}

							{/* Controls */}
							<Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
								{/* Reset (small) */}
								<IconButton
									size="lg"
									onClick={onReset}
									sx={{
										width: 56,
										height: 56,
										backgroundColor: 'rgba(255,255,255,0.16)',
										borderRadius: '100px',
										color: '#fff',
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'center',
									}}
								>
									<svg width="24" height="24" viewBox="0 0 24 24" fill="#fff">
										<path d="M12 5V1L7 6l5 5V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z" />
									</svg>
								</IconButton>

								{/* Play/Pause (large) */}
								<IconButton
									size="lg"
									onClick={running ? onPause : onStart}
									sx={{
										width: 80,
										height: 80,
										borderRadius: '50%',
										background: 'var(--krona-accent-gradient)',
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'center',
										p: 0,
										minWidth: 0,
										minHeight: 0,
										color: '#fff',
									}}
								>
									{!running ? (
										<Play size={36} fill="#fff" color="#fff" />
									) : (
										<svg width="36" height="36" viewBox="0 0 24 24" fill="#fff">
											<rect x="5" y="4" width="4" height="16" />
											<rect x="15" y="4" width="4" height="16" />
										</svg>
									)}
								</IconButton>

								{/* Skip (small) */}
								<IconButton
									size="lg"
									onClick={onSkip}
									sx={{
										width: 56,
										height: 56,
										backgroundColor: 'rgba(255,255,255,0.16)',
										borderRadius: '100px',
										color: '#fff',
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'center',
									}}
								>
									<svg width="24" height="24" viewBox="0 0 24 24" fill="#fff">
										<path d="M5 4v16l11-8L5 4z" />
										<rect x="18" y="4" width="2" height="16" rx="0.5" />
									</svg>
								</IconButton>
							</Box>

							{/* Stats */}
							<Box sx={{ width: '100%', maxWidth: 600 }}>
								<Box
									sx={{
										display: 'flex',
										gap: 2,
										py: '24px',
										borderTop: '1px solid rgba(255, 255, 255, 0.24)',
										borderBottom: '1px solid rgba(255, 255, 255, 0.24)',
									}}
								>
									<Box sx={{ flex: 1, textAlign: 'center' }}>
										<Typography level="body-md" sx={{ color: '#fff' }}>
											Worked today
										</Typography>
										<Typography level="h3" sx={{ color: '#fff' }}>
											{safeTodayTotal.work >= 3600
												? formatHours(safeTodayTotal.work)
												: format(safeTodayTotal.work)}
										</Typography>
									</Box>

									<Box
										sx={{
											width: '1px',
											bgcolor: 'rgba(255, 255, 255, 0.24)',
										}}
									/>

									<Box sx={{ flex: 1, textAlign: 'center' }}>
										<Typography level="body-md" sx={{ color: '#fff' }}>
											Rested today
										</Typography>
										<Typography level="h3" sx={{ color: '#fff' }}>
											{safeTodayTotal.rest >= 3600
												? formatHours(safeTodayTotal.rest)
												: format(safeTodayTotal.rest)}
										</Typography>
									</Box>
								</Box>
							</Box>

							{/* Recorded Days Table */}
							<Box
								sx={{
									display: { xs: 'none', md: 'flex' },
									alignItems: 'center',
									justifyContent: 'space-between',
									width: '100%',
									maxWidth: 600,
									mt: 2,
								}}
							>
								<Typography
									level="h4"
									sx={{ color: '#fff', fontWeight: 600, fontSize: 18 }}
								>
									Recorded days
								</Typography>
								<IconButton
									aria-label="Range"
									onClick={(e) => setStatsAnchor(e.currentTarget)}
									sx={{
										width: 40,
										height: 40,
										borderRadius: 20,
										bgcolor: 'transparent',
										border: '1px solid rgba(255,255,255,0.48)',
										color: '#fff',
										'&:hover': { bgcolor: 'rgba(255,255,255,0.08)' },
									}}
								>
									<ChevronDown size={18} />
								</IconButton>
								<Menu
									anchorEl={statsAnchor}
									open={Boolean(statsAnchor)}
									onClose={() => setStatsAnchor(null)}
									placement="bottom-end"
								>
									{(['daily', 'monthly', 'yearly'] as const).map((opt) => (
										<MenuItem
											key={opt}
											selected={statsRange === opt}
											onClick={() => {
												setStatsRange(opt);
												setStatsAnchor(null);
												logEventSync('stats_range_change', { range: opt });
											}}
										>
											{opt.charAt(0).toUpperCase() + opt.slice(1)}
										</MenuItem>
									))}
								</Menu>
							</Box>
							{/* Desktop/Tablet: always visible stats table */}
							<Sheet
								variant="outlined"
								sx={{
									width: '100%',
									maxWidth: 600,
									borderRadius: 'md',
									overflow: 'auto',
									background: 'transparent',
									border: 'none',
									display: { xs: 'none', md: 'block' },
								}}
							>
								<Table
									borderAxis="xBetween"
									sx={{
										'& th': {
											color: '#fff',
											backgroundColor: 'transparent',
											borderColor: 'rgba(255,255,255,0.24)',
											fontWeight: 700,
										},
										'& td': {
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
											<th>Date</th>
											<th>Worked</th>
											<th>Rested</th>
										</tr>
									</thead>
									<tbody>
										{daysArray.every((d) => d.work === 0 && d.rest === 0) ? (
											<tr>
												<td
													colSpan={3}
													style={{
														padding: '12px',
														textAlign: 'center',
														fontFamily: 'Poppins, sans-serif',
														fontWeight: 500,
														fontSize: '18px',
														paddingTop: '24px',
														verticalAlign: 'middle',
													}}
												>
													<span
														role="img"
														aria-label="calendar"
														style={{ marginRight: 8 }}
													>
														📅
													</span>
													No records in the last 7 days
												</td>
											</tr>
										) : (
											daysArray.map((d) => (
												<tr key={String(d.date)}>
													<td>
														{mounted
															? new Date(d.date).toLocaleDateString('en-US', {
																	weekday: 'short',
																	month: 'short',
																	day: 'numeric',
																})
															: '—'}
													</td>
													<td>
														{d.work >= 3600
															? formatHours(d.work)
															: format(d.work)}
													</td>
													<td>
														{d.rest >= 3600
															? formatHours(d.rest)
															: format(d.rest)}
													</td>
												</tr>
											))
										)}
										{!daysArray.every((d) => d.work === 0 && d.rest === 0) && (
											<tr>
												<td>
													<strong>Total</strong>
												</td>
												<td>
													<strong>
														{totalWork >= 3600
															? formatHours(totalWork)
															: format(totalWork)}
													</strong>
												</td>
												<td>
													<strong>
														{totalRest >= 3600
															? formatHours(totalRest)
															: format(totalRest)}
													</strong>
												</td>
											</tr>
										)}
									</tbody>
								</Table>
							</Sheet>

							{/* Add Task Modal */}
							<Modal
								open={addTaskOpen}
								onClose={() => setAddTaskOpen(false)}
								sx={{ zIndex: 1400 }}
							>
								<SlideSheet>
									<Box sx={{ p: 4, flex: 1, overflowY: 'auto' }}>
										<Typography level="h4" sx={{ mb: 2, color: '#fff' }}>
											Add Task
										</Typography>
										<Box
											sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
										>
											<Input
												placeholder="Task name"
												value={newTaskName}
												onChange={(e) => setNewTaskName(e.target.value)}
												sx={{
													bgcolor: 'transparent',
													border: '1px solid rgba(255,255,255,0.64)',
													borderRadius: '110px',
													height: 48,
													color: '#fff',
													'& input': { color: '#fff' },
												}}
											/>
											<Input
												placeholder="Assigned seconds (optional)"
												type="number"
												value={newTaskAssigned}
												onChange={(e) =>
													setNewTaskAssigned(
														e.target.value === '' ? '' : Number(e.target.value),
													)
												}
												sx={{
													bgcolor: 'transparent',
													border: '1px solid rgba(255,255,255,0.64)',
													borderRadius: '110px',
													height: 48,
													color: '#fff',
													'& input': { color: '#fff' },
												}}
											/>
											<Button
												onClick={handleAddTask}
												sx={{
													borderRadius: '110px',
													height: 48,
													background: 'var(--krona-accent-gradient)',
													color: '#fff',
													fontWeight: 600,
												}}
											>
												Add
											</Button>
											<Button
												variant="plain"
												onClick={() => setAddTaskOpen(false)}
												sx={{ color: '#fff' }}
											>
												Cancel
											</Button>
										</Box>
									</Box>
								</SlideSheet>
							</Modal>

							{/* Mobile: stats removed entirely */}
						</Box>

						{/* Resizable Vertical Divider */}
						<Box
							role="separator"
							aria-orientation="vertical"
							aria-label="Resize timer and tasks panels"
							onMouseDown={(e) => {
								if (e.button !== 0) return; // left click only
								setDragging(true);
							}}
							sx={{
								position: 'relative',
								// Wider hit target, but render a 1px line centered
								width: { xs: 0, md: 12 },
								alignSelf: 'stretch',
								display: { xs: 'none', md: 'block' },
								cursor: 'col-resize',
								'&:hover .divider-handle': { opacity: 1 },
								// Visual 1px line
								'&::before': {
									content: '""',
									position: 'absolute',
									left: '50%',
									top: 0,
									bottom: 0,
									width: '1px',
									transform: 'translateX(-50%)',
									backgroundColor: dragging
										? 'rgba(255,255,255,0.48)'
										: 'rgba(255,255,255,0.24)',
									transition: 'background-color 0.2s ease',
								},
								'&:hover::before': {
									backgroundColor: 'rgba(255,255,255,0.48)',
								},
							}}
						>
							{/* Centered handle icon */}
							<Box
								sx={{
									position: 'absolute',
									top: '50%',
									left: '50%',
									transform: 'translate(-50%, -50%)',
									background: 'rgba(255,255,255,0.16)',
									border: '1px solid rgba(255,255,255,0.24)',
									borderRadius: '999px',
									padding: '4px 6px',
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
									opacity: dragging ? 1 : 0,
									transition: 'opacity 0.2s ease',
									pointerEvents: 'none',
									color: '#fff',
								}}
								className="divider-handle"
							>
								<MoveHorizontal size={14} />
							</Box>
						</Box>

						{/* Tasks Section - 40% */}
						<Box
							sx={{
								width: {
									xs: '100%',
									md: `${Math.max(30, Math.min(70, 100 - leftPct))}%`,
								},
								display: 'flex',
								flexDirection: 'column',
								pl: { xs: 0, md: 3 },
								mt: { xs: 2, md: 0 },
								gap: 2,
							}}
						>
							<Box
								sx={{
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'space-between',
									gap: 1,
								}}
							>
								<Typography
									level="h4"
									sx={{ color: '#fff', fontWeight: 600, fontSize: 20 }}
								>
									Select a task to work on
								</Typography>
								<IconButton
									aria-label="Add task"
									onClick={() => setAddTaskOpen(true)}
									sx={{
										width: 48,
										height: 48,
										borderRadius: '100px',
										bgcolor: 'transparent',
										border: '1px solid rgba(255,255,255,0.48)',
										color: '#fff',
										'&:hover': { bgcolor: 'rgba(255,255,255,0.08)' },
									}}
								>
									<Plus size={18} />
								</IconButton>
							</Box>

							{/* Search + Sort */}
							<Box
								sx={{
									display: 'flex',
									gap: 1.5,
									flexWrap: 'wrap',
									alignItems: 'center',
								}}
							>
								<Input
									placeholder="Search tasks"
									startDecorator={
										<Search size={18} color="rgba(255,255,255,0.64)" />
									}
									value={taskSearch}
									onChange={(e) => setTaskSearch(e.target.value)}
									sx={{
										flex: 1,
										minWidth: 200,
										borderRadius: '100px',
										bgcolor: 'transparent',
										border: '1px solid rgba(255,255,255,0.48)',
										height: '48px',
										fontSize: 15,
										color: '#fff',
										'& input': { color: '#fff' },
										'& input::placeholder': {
											color: 'rgba(255,255,255,0.64)',
										},
									}}
								/>
								<IconButton
									aria-label="Sort"
									onClick={(e) => setSortAnchor(e.currentTarget)}
									sx={{
										width: 48,
										height: 48,
										borderRadius: '100px',
										bgcolor: 'transparent',
										border: '1px solid rgba(255,255,255,0.48)',
										color: '#fff',
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'center',
										'&:hover': { bgcolor: 'rgba(255,255,255,0.08)' },
									}}
								>
									<ArrowUpDown size={18} />
								</IconButton>
								<Menu
									anchorEl={sortAnchor}
									open={Boolean(sortAnchor)}
									onClose={() => setSortAnchor(null)}
									placement="bottom-end"
									sx={{ zIndex: 1600 }}
								>
									{(['latest', 'priority', 'name'] as const).map((opt) => (
										<MenuItem
											key={opt}
											selected={taskSort === opt}
											onClick={() => {
												setTaskSort(opt);
												setSortAnchor(null);
												logEventSync('task_sort_change', { sort: opt });
											}}
										>
											{opt.charAt(0).toUpperCase() + opt.slice(1)}
										</MenuItem>
									))}
								</Menu>
							</Box>

							{/* Tasks List */}
							<Box
								sx={{
									flex: 1,
									overflowY: 'auto',
									display: 'flex',
									flexDirection: 'column',
									gap: 1,
								}}
							>
								{filteredTasks.length === 0 ? (
									<Box
										sx={{
											flex: 1,
											display: 'flex',
											flexDirection: 'column',
											alignItems: 'center',
											justifyContent: 'center',
											minHeight: 300,
											color: '#fff',
											gap: 2,
											px: 3,
										}}
									>
										<Box
											sx={{
												width: 80,
												height: 80,
												borderRadius: '50%',
												bgcolor: 'rgba(96, 97, 243, 0.12)',
												border: '2px solid rgba(96, 97, 243, 0.24)',
												display: 'flex',
												alignItems: 'center',
												justifyContent: 'center',
											}}
										>
											<FolderPlus size={36} color="#6061F3" />
										</Box>
										<Box sx={{ textAlign: 'center' }}>
											<Typography
												level="h4"
												sx={{
													color: '#fff',
													fontWeight: 600,
													fontSize: 18,
													mb: 1,
												}}
											>
												No Tasks Available
											</Typography>
											<Typography
												level="body-md"
												sx={{
													color: 'rgba(255,255,255,0.64)',
													fontSize: 14,
													lineHeight: 1.6,
													maxWidth: 280,
												}}
											>
												Create a project with tasks to start tracking your work
												time
											</Typography>
										</Box>
										<Button
											variant="solid"
											startDecorator={<FolderPlus size={20} />}
											onClick={() => (window.location.href = '/Projects')}
											sx={{
												borderRadius: '100px',
												height: 48,
												px: 3,
												background: 'var(--krona-accent-gradient)',
												color: '#fff',
												fontSize: 15,
												fontWeight: 500,
												textTransform: 'none',
												'&:hover': {
													background: 'var(--krona-accent-gradient)',
												},
											}}
										>
											Go to Projects
										</Button>
									</Box>
								) : (
									sortedTasks.map((task) => (
										<Box
											key={task.id}
											onClick={() =>
												setSelectedTaskId(
													selectedTaskId === task.id ? null : task.id,
												)
											}
											sx={{
												p: 2,
												borderRadius: '12px',
												border:
													selectedTaskId === task.id
														? '2px solid #6061F3'
														: '1px solid rgba(255,255,255,0.24)',
												bgcolor:
													selectedTaskId === task.id
														? 'rgba(96, 97, 243, 0.08)'
														: 'transparent',
												cursor: 'pointer',
												transition: 'all 0.2s',
												'&:hover': {
													bgcolor:
														selectedTaskId === task.id
															? 'rgba(96, 97, 243, 0.12)'
															: 'rgba(255,255,255,0.04)',
													borderColor:
														selectedTaskId === task.id
															? '#6061F3'
															: 'rgba(255,255,255,0.48)',
												},
											}}
										>
											<Typography
												level="body-md"
												sx={{
													color: '#fff',
													fontWeight: 600,
													mb: 0.5,
													fontSize: 15,
												}}
											>
												{task.name}
											</Typography>
											{/* Show only title and assigned/tracked time (stacked) */}
											<Box
												sx={{
													display: 'flex',
													alignItems: 'center',
													gap: 0.75,
												}}
											>
												<Clock size={14} color="rgba(255,255,255,0.64)" />
												<Typography
													level="body-sm"
													sx={{ color: 'rgba(255,255,255,0.64)', fontSize: 13 }}
												>
													{/* Assigned */}
													{typeof task.assignedSeconds === 'number'
														? task.assignedSeconds >= 3600
															? formatHours(task.assignedSeconds)
															: format(task.assignedSeconds)
														: '—'}
													{/* Separator */}
													<span style={{ margin: '0 6px' }}>•</span>
													{/* Worked */}
													{task.totalTime >= 3600
														? formatHours(task.totalTime)
														: format(task.totalTime)}
												</Typography>
											</Box>
										</Box>
									))
								)}
							</Box>
						</Box>
					</Box>
				</Box>
			</Box>
		</CssVarsProvider>
	);
}

// Export TimerPageContent directly; global provider supplies context.
export default TimerPageContent;
