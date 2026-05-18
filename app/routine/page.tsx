'use client';

import * as React from 'react';
import { CssVarsProvider, extendTheme } from '@mui/joy/styles';
import CssBaseline from '@mui/joy/CssBaseline';
import Box from '@mui/joy/Box';
import Typography from '@mui/joy/Typography';
import Chip from '@mui/joy/Chip';
import IconButton from '@mui/joy/IconButton';
import ToggleButtonGroup from '@mui/joy/ToggleButtonGroup';
import Button from '@mui/joy/Button';
import Background from '@/components/Background';
import EditRoutineModal from '@/components/routine/EditRoutineModal';
import { Sun, MoonIcon, Edit, Plus } from 'lucide-react';
import { Divider } from '@mui/joy';
import Top from '@/components/Top';
import { supabase } from '@/lib/supabaseClient';
import { getRoutineTimeState, timeToMinutes } from '@/lib/routine';
import { kronaPrimaryButtonSx, kronaPrimaryFabSx } from '@/lib/kronaStyles';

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

// Default routine
const defaultRoutine = [
	{ time: '07:00', activity: 'Wake up' },
	{ time: '07:30', activity: 'Shower' },
	{ time: '08:00', activity: 'Breakfast' },
	{ time: '09:00', activity: 'Work/Study' },
	{ time: '10:30', activity: 'Workout' },
	{ time: '12:00', activity: 'Lunch' },
	{ time: '13:00', activity: 'Work/Study' },
	{ time: '16:00', activity: 'Break' },
	{ time: '18:00', activity: 'Walk' },
	{ time: '19:00', activity: 'Dinner' },
	{ time: '20:00', activity: 'Reading' },
	{ time: '22:00', activity: 'Sleep' },
];

type RoutineItem = {
	time: string;
	activity: string;
	endTime?: string;
};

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
				.select('activity_name, activity_start_time, activity_end_time')
				.eq('user_id', user.id)
				.order('activity_start_time', { ascending: true });
			if (!data || data.length === 0) return;
			setRoutine(
				data.map((row) => ({
					time: row.activity_start_time.slice(0, 5),
					endTime: row.activity_end_time?.slice(0, 5),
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

	const { safeRoutine, isSleepMode, lineTopPercent, currentTimeStr } =
		getRoutineTimeState(routine, now);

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

					{!isSleepMode && (
						<IconButton
							variant="solid"
							color="primary"
							aria-label="Edit routine"
							onClick={() => setEditOpen(true)}
							sx={{
								...kronaPrimaryFabSx,
								position: 'fixed',
								right: 24,
								bottom: 24,
								zIndex: 1300,
							}}
						>
							<Edit size={28} />
						</IconButton>
					)}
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
								<MoonIcon size={90} style={{ marginBottom: 16 }} aria-hidden />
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
									sx={{ ...kronaPrimaryButtonSx, mt: 4, height: 48, minHeight: 48, px: 3 }}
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
