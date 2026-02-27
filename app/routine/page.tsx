'use client';

import * as React from 'react';
import { CssVarsProvider, extendTheme } from '@mui/joy/styles';
import CssBaseline from '@mui/joy/CssBaseline';
import Box from '@mui/joy/Box';
import Typography from '@mui/joy/Typography';
import Chip from '@mui/joy/Chip';
import Sheet from '@mui/joy/Sheet';
import IconButton from '@mui/joy/IconButton';
import ToggleButtonGroup from '@mui/joy/ToggleButtonGroup';
import Button from '@mui/joy/Button';
import Modal from '@mui/joy/Modal';
import ModalDialog from '@mui/joy/ModalDialog';
import FormControl from '@mui/joy/FormControl';
import FormLabel from '@mui/joy/FormLabel';
import Input from '@mui/joy/Input';
import List from '@mui/joy/List';
import ListItem from '@mui/joy/ListItem';
import ListItemDecorator from '@mui/joy/ListItemDecorator';
import ListItemContent from '@mui/joy/ListItemContent';
import Sidemenu from '@/components/Sidemenu';
import Background from '@/components/Background';
import { Sun, MoonIcon, Edit, Plus, Trash2, GripVertical } from 'lucide-react';
import { Divider } from '@mui/joy';
import Top from '@/components/Top';
import { styled } from '@mui/joy/styles';
import { supabase } from '@/lib/supabaseClient';

// Theme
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

// Default routine
const defaultRoutine = [
	{ time: '07:00', activity: '🌅 Wake up' },
	{ time: '07:30', activity: '🚿 Shower' },
	{ time: '08:00', activity: '🥞 Breakfast' },
	{ time: '09:00', activity: '💻 Work/Study' },
	{ time: '10:30', activity: '💪 Workout' },
	{ time: '12:00', activity: '🍽️ Lunch' },
	{ time: '13:00', activity: '💻 Work/Study' },
	{ time: '16:00', activity: '☕ Break' },
	{ time: '18:00', activity: '🏃 Walk' },
	{ time: '19:00', activity: '🍽️ Dinner' },
	{ time: '20:00', activity: '📚 Reading' },
	{ time: '22:00', activity: '🛏️ Sleep' },
];

type RoutineItem = {
	time: string;
	activity: string;
};

// Helper to convert "HH:mm" to minutes since midnight
function timeToMinutes(t: string) {
	const [h, m] = t.split(':').map(Number);
	return h * 60 + m;
}

// Edit Routine Modal
function EditRoutineModal({
	open,
	onClose,
	routine,
	setRoutine,
}: {
	open: boolean;
	onClose: () => void;
	routine: RoutineItem[];
	setRoutine: (r: RoutineItem[]) => void;
}) {
	const [localRoutine, setLocalRoutine] = React.useState([...routine]);
	const [error, setError] = React.useState('');

	React.useEffect(() => {
		setLocalRoutine([...routine]);
		setError('');
	}, [open, routine]);

	const handleChange = (
		idx: number,
		key: 'time' | 'activity',
		value: string,
	) => {
		setLocalRoutine((prev) =>
			prev.map((item, i) => (i === idx ? { ...item, [key]: value } : item)),
		);
	};

	const handleAdd = () => {
		setLocalRoutine((prev) => [
			...prev,
			{ time: '12:00', activity: '🆕 New Activity' },
		]);
	};

	const handleDelete = (idx: number) => {
		setLocalRoutine((prev) => prev.filter((_, i) => i !== idx));
	};

	const handleSave = () => {
		// Validate: times must be valid and sorted, no empty activity
		for (const item of localRoutine) {
			if (!item.time.match(/^\d{2}:\d{2}$/) || !item.activity.trim()) {
				setError('Please enter valid time (HH:mm) and activity for all items.');
				return;
			}
		}
		// Sort by time
		const sorted = [...localRoutine].sort(
			(a, b) => timeToMinutes(a.time) - timeToMinutes(b.time),
		);
		setRoutine(sorted);
		onClose();
	};

	return (
		<Modal
			open={open}
			onClose={onClose}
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
						Edit Routine
					</Typography>
					<List
						sx={{ mb: 2, display: 'flex', flexDirection: 'column', gap: 1 }}
					>
						{localRoutine.map((item, idx) => (
							<ListItem
								key={idx}
								sx={{
									display: 'flex',
									alignItems: 'center',
									gap: 1,
									px: 0,
									bgcolor: 'transparent',
								}}
							>
								<ListItemDecorator sx={{ minWidth: 'auto' }}>
									<GripVertical
										size={18}
										style={{ opacity: 0.5, color: '#fff' }}
									/>
								</ListItemDecorator>
								<Input
									type="time"
									value={item.time}
									onChange={(e) => handleChange(idx, 'time', e.target.value)}
									sx={{
										width: 110,
										bgcolor: 'transparent',
										border: '1px solid rgba(255,255,255,0.64)',
										borderRadius: '110px',
										height: '40px',
										color: '#fff',
										'& input': { color: '#fff' },
									}}
								/>
								<Input
									value={item.activity}
									onChange={(e) =>
										handleChange(idx, 'activity', e.target.value)
									}
									sx={{
										flex: 1,
										bgcolor: 'transparent',
										border: '1px solid rgba(255,255,255,0.64)',
										borderRadius: '110px',
										height: '40px',
										color: '#fff',
										'& input': { color: '#fff' },
										'& input::placeholder': { color: 'rgba(255,255,255,0.64)' },
									}}
									placeholder="Emoji + Name"
								/>
								<IconButton
									color="danger"
									variant="plain"
									onClick={() => handleDelete(idx)}
									sx={{ color: '#f87171' }}
								>
									<Trash2 size={18} />
								</IconButton>
							</ListItem>
						))}
					</List>
					<Button
						variant="soft"
						color="primary"
						startDecorator={<Plus size={18} />}
						onClick={handleAdd}
						sx={{
							mb: 3,
							width: '100%',
							borderRadius: '110px',
							height: '48px',
							bgcolor: 'rgba(96, 97, 243, 0.12)',
							color: '#fff',
							fontSize: 15,
							fontWeight: 500,
							textTransform: 'none',
							'&:hover': {
								bgcolor: 'rgba(96, 97, 243, 0.24)',
							},
						}}
					>
						Add Activity
					</Button>
					{error && (
						<Typography
							level="body-sm"
							sx={{ mb: 2, color: '#f87171', fontSize: 14 }}
						>
							{error}
						</Typography>
					)}
					<Box
						sx={{
							display: 'flex',
							flexDirection: 'column',
							gap: 1.5,
							mt: 4,
						}}
					>
						<Button
							variant="solid"
							color="primary"
							onClick={handleSave}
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
							variant="plain"
							color="neutral"
							onClick={onClose}
							fullWidth
							sx={{
								borderRadius: '110px',
								height: 48,
								color: '#fff !important',
								fontSize: 16,
								fontWeight: 500,
								textTransform: 'none',
								'&:hover': {
									bgcolor: 'rgba(255,255,255,0.08)',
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
			</SlideSheet>
		</Modal>
	);
}

export default function App() {
	const [now, setNow] = React.useState(new Date());
	const [routine, setRoutine] = React.useState<RoutineItem[]>(defaultRoutine);
	const [editOpen, setEditOpen] = React.useState(false);
	const [userId, setUserId] = React.useState<string | null>(null);

	React.useEffect(() => {
		(async () => {
			const { data: userRes } = await supabase.auth.getUser();
			const user = userRes.user;
			if (!user) {
				setRoutine([]);
				setUserId(null);
				return;
			}
			setUserId(user.id);
			const { data } = await supabase
				.from('routine')
				.select('activity_name, activity_start_time')
				.eq('user_id', user.id)
				.order('activity_start_time', { ascending: true });
			if (!data || data.length === 0) return;
			setRoutine(
				data.map((row) => ({
					time: row.activity_start_time.slice(0, 5),
					activity: row.activity_name,
				})),
			);
		})();
	}, []);

	const toEndTime = (startTime: string, nextStartTime?: string) => {
		if (nextStartTime) return `${nextStartTime}:00`;
		const minutes = timeToMinutes(startTime) + 60;
		const h = Math.min(23, Math.floor(minutes / 60));
		const m = minutes % 60;
		const hh = String(h).padStart(2, '0');
		const mm = String(m).padStart(2, '0');
		return `${hh}:${mm}:00`;
	};

	const handleRoutineSave = (items: RoutineItem[]) => {
		setRoutine(items);
		if (!userId) return;
		void (async () => {
			await supabase.from('routine').delete().eq('user_id', userId);
			const rows = items.map((item, idx) => ({
				user_id: userId,
				version: 1,
				activity_name: item.activity,
				activity_start_time: `${item.time}:00`,
				activity_end_time: toEndTime(item.time, items[idx + 1]?.time),
			}));
			if (rows.length > 0) {
				await supabase.from('routine').insert(rows);
			}
		})();
	};

	// Update time every minute
	React.useEffect(() => {
		const interval = setInterval(() => setNow(new Date()), 1000 * 30);
		return () => clearInterval(interval);
	}, []);

	// Calculate the vertical position of the line
	const safeRoutine = routine.length > 0 ? routine : defaultRoutine;
	const routineStart = timeToMinutes(safeRoutine[0].time);
	const routineEnd = timeToMinutes(safeRoutine[safeRoutine.length - 1].time);
	const nowMinutes = now.getHours() * 60 + now.getMinutes();

	// Sleep mode: after last routine until next day's first routine
	const isSleepMode = nowMinutes < routineStart || nowMinutes >= routineEnd;

	// Find which segment the current time is in
	let lineTopPercent = 0;
	if (!isSleepMode) {
		for (let i = 0; i < safeRoutine.length - 1; i++) {
			const t1 = timeToMinutes(safeRoutine[i].time);
			const t2 = timeToMinutes(safeRoutine[i + 1].time);
			if (nowMinutes >= t1 && nowMinutes < t2) {
				// Linear interpolation between t1 and t2
				const segPercent = (nowMinutes - t1) / (t2 - t1);
				lineTopPercent = ((i + segPercent) / (safeRoutine.length - 1)) * 100;
				break;
			}
			if (nowMinutes < routineStart) lineTopPercent = 0;
			if (nowMinutes >= routineEnd) lineTopPercent = 100;
		}
	}

	// Format current time as HH:mm
	const currentTimeStr = now.toLocaleTimeString([], {
		hour: '2-digit',
		minute: '2-digit',
	});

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
				{/* Background */}
				<Background />

				{/* Sidebar */}
				<Sidemenu />

				{/* Main Content */}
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
					{/* Top Bar */}
					<Top title="Routine" />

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
					{/* Routine Section */}
					<Box
						sx={{
							flex: 1,
							display: 'flex',
							flexDirection: 'column',
							alignItems: 'center',
							justifyContent: 'flex-start',
								px: { xs: 2, md: 0 },
								py: { xs: 3, md: 0 },
							gap: 3,
							position: 'relative',
						}}
					>
						{isSleepMode ? (
							<Box
								sx={{
									width: '100%',
									maxWidth: 520,
									display: 'flex',
									flexDirection: 'column',
									alignItems: 'center',
									justifyContent: 'center',
									mt: 8,
									gap: 3,
								}}
							>
								<span style={{ fontSize: 90, marginBottom: 16 }}>😴</span>
								<Typography
									level="h2"
									sx={{
										color: '#fff',
										fontWeight: 700,
										textAlign: 'center',
									}}
								>
									You should be fucking sleeping now
								</Typography>
								<Button
									variant="solid"
									color="primary"
									startDecorator={<Edit size={18} />}
									onClick={() => setEditOpen(true)}
									sx={{
										mt: 4,
										borderRadius: '110px',
										height: 48,
										background: 'var(--krona-accent-gradient)',
										color: '#fff',
										fontSize: 16,
										fontWeight: 500,
										textTransform: 'none',
										px: 3,
										'&:hover': {
											background: 'var(--krona-accent-gradient)',
										},
									}}
								>
									Edit Routine
								</Button>
							</Box>
						) : (
							<Box
								sx={{
									width: '100%',
									maxWidth: 786,
									display: 'flex',
									flexDirection: 'column',
									alignContent: 'center',
									justifyContent: 'center',

									gap: 0,
									position: 'relative',
									mx: 'auto',
								}}
							>
								{/* Time tracker indicator */}
								<Box
									sx={{
										position: 'absolute',
										left: 0,
										top: `calc(${lineTopPercent}% - 12px)`,
										width: 886,
										pointerEvents: 'none',
										zIndex: 2,
										alignItems: 'center',
										justifyContent: 'center',
									}}
								>
									<Box
										sx={{
											width: '100%',
											maxWidth: 886,
											display: 'flex',
											alignItems: 'center',
											justifyContent: 'space-between',
										}}
									>
										{/* Current time, aligned with time column */}
										<Box
											sx={{
												minWidth: 60,
												display: 'flex',
												justifyContent: 'flex-end',
												alignItems: 'center',
												mr: 0,
												position: 'relative',
												zIndex: 2,
											}}
										>
											<Typography
												sx={{
													color: '#ffffff',
													fontWeight: 600,
													fontFamily: 'Poppins, sans-serif',
													fontSize: 20,
													background: 'var(--krona-accent-gradient)',
													borderRadius: 46,
													px: 1.5,
													py: 0.5,

													zIndex: 2,
													textAlign: 'right',
													minWidth: 60,
													lineHeight: '34px',
												}}
											>
												{currentTimeStr}
											</Typography>
										</Box>
										<Box
											sx={{
												position: 'absolute',
												left: 0,
												right: 0,
												top: 22, // aligns with the center of the tracker dot
												width: '100%',
												height: '2px',
												background:
													'linear-gradient(90deg, #fff 100%, #6061F3 100%)',
												opacity: 1,
												zIndex: 1,
											}}
										/>
									</Box>
								</Box>
								{/* Tracker horizontal line */}

								{/* Routine items */}
								{safeRoutine.map((item, idx) => (
									<React.Fragment key={item.time + idx}>
										<Box
											sx={{
												width: '100%',
												display: 'flex',
												alignItems: 'center',
												justifyContent: 'space-between',
												borderRadius: 0,
												boxShadow: 'none',
												bgcolor: 'transparent',
												px: 0,
												py: 0,
												minHeight: 32,
												gap: 0,
											}}
										>
											<Box
												sx={{
													display: 'flex',
													alignItems: 'center',
													gap: '16px',
												}}
											>
												{/* Extract emoji without unicode regex flags */}
												<span
													style={{
														fontSize: 34,
														lineHeight: '34px',
														display: 'inline-block',
													}}
												>
													{(() => {
														// Try to match surrogate pair (emoji) or BMP emoji
														const match = item.activity.match(
															/^([\uD800-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF])/,
														);
														return match ? match[0] : item.activity[0];
													})()}
												</span>
												<Typography
													sx={{
														fontWeight: 500,
														fontFamily: 'Poppins, sans-serif',
														fontSize: 20,
														color: '#fff',
														lineHeight: '34px',
													}}
												>
													{(() => {
														// Remove emoji from start without unicode regex flags
														const match = item.activity.match(
															/^([\uD800-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF])\s*/,
														);
														return match
															? item.activity.slice(match[0].length)
															: item.activity;
													})()}
												</Typography>
											</Box>
											<Typography
												sx={{
													color: '#fff',
													fontWeight: 500,
													fontFamily: 'Poppins, sans-serif',
													fontSize: 20,
													minWidth: 60,
													textAlign: 'right',
													lineHeight: '34px',
												}}
											>
												{item.time}
											</Typography>
										</Box>
										{idx < safeRoutine.length - 1 && (
											<Box
												sx={{
													width: '100%',
													display: 'flex',
													alignItems: 'center',
													mt: '24px',
													mb: '24px',
												}}
											>
												<Divider
													sx={{
														width: '100%',
														borderColor: 'rgba(255,255,255,0.24)',
														borderBottomWidth: 1,
													}}
												/>
											</Box>
										)}
									</React.Fragment>
								))}
							</Box>
						)}
					</Box>
					<EditRoutineModal
						open={editOpen}
						onClose={() => setEditOpen(false)}
						routine={routine}
						setRoutine={handleRoutineSave}
					/>
				</Box>
			</Box>
		</CssVarsProvider>
	);
}
