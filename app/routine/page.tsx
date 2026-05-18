'use client';

import * as React from 'react';
import { CssVarsProvider, extendTheme } from '@mui/joy/styles';
import CssBaseline from '@mui/joy/CssBaseline';
import Box from '@mui/joy/Box';
import Typography from '@mui/joy/Typography';
import Button from '@mui/joy/Button';
import Link from 'next/link';
import Background from '@/components/Background';
import { Clock, MoonIcon, Pencil } from 'lucide-react';
import { Divider } from '@mui/joy';
import Top from '@/components/Top';
import { supabase } from '@/lib/supabaseClient';
import { localDateKey } from '@/lib/localDate';
import {
	getRoutineTimeState,
	routineActivityEmoji,
	routineActivityLabel,
	type RoutineItem,
} from '@/lib/routine';
import { resolveActivityEndSql } from '@/lib/routineDb';
import { kronaPrimaryButtonSx, kronaSecondaryButtonSx } from '@/lib/kronaStyles';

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

const defaultRoutine: RoutineItem[] = [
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

const WEEKDAY_LABEL = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

function startOfLocalDay(d: Date): Date {
	return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
}

function startOfWeekSunday(ref: Date): Date {
	const t = startOfLocalDay(ref);
	const s = new Date(t);
	s.setDate(t.getDate() - t.getDay());
	return s;
}

function sameLocalDay(a: Date, b: Date): boolean {
	return localDateKey(a) === localDateKey(b);
}

function formatChipDate(d: Date): string {
	return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function formatSlotRange(item: RoutineItem, idx: number, items: RoutineItem[]): string {
	const end = resolveActivityEndSql(item, items[idx + 1]).slice(0, 5);
	return `${formatTimeLabel(item.time)} · ${formatTimeLabel(end)}`;
}

/** HH:mm — zero-padded hours and minutes */
function formatTimeLabel(t: string): string {
	const [h, m] = t.split(':').map(Number);
	return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function mapRows(
	rows: Array<{
		activity_name: string;
		activity_start_time: string;
		activity_end_time: string | null;
		day_of_week: number | null;
	}>,
	dow: number,
): RoutineItem[] {
	const forDay = rows.filter((r) => r.day_of_week === dow);
	const legacy = rows.filter((r) => r.day_of_week === null);
	const use = forDay.length ? forDay : legacy;
	return use.map((row) => ({
		time: row.activity_start_time.slice(0, 5),
		endTime: row.activity_end_time?.slice(0, 5),
		activity: row.activity_name,
	}));
}

export default function RoutinePage() {
	const [now, setNow] = React.useState(() => new Date());
	const [viewDate, setViewDate] = React.useState(() => startOfLocalDay(new Date()));
	const [routineTitle, setRoutineTitle] = React.useState('My routine');
	const [routine, setRoutine] = React.useState<RoutineItem[]>(defaultRoutine);
	const [allRows, setAllRows] = React.useState<
		Array<{
			activity_name: string;
			activity_start_time: string;
			activity_end_time: string | null;
			day_of_week: number | null;
		}>
	>([]);

	React.useEffect(() => {
		const interval = setInterval(() => setNow(new Date()), 30_000);
		return () => clearInterval(interval);
	}, []);

	React.useEffect(() => {
		let cancelled = false;
		(async () => {
			const { data: userRes } = await supabase.auth.getUser();
			const user = userRes.user;
			if (!user) {
				setRoutine([]);
				setAllRows([]);
				return;
			}
			const { data } = await supabase
				.from('routine')
				.select('activity_name, activity_start_time, activity_end_time, day_of_week')
				.eq('user_id', user.id)
				.order('activity_start_time', { ascending: true });
			if (cancelled) return;
			if (!data?.length) {
				setRoutine(defaultRoutine);
				setAllRows([]);
				return;
			}
			setAllRows(data);
		})();
		return () => {
			cancelled = true;
		};
	}, []);

	const viewDow = viewDate.getDay();

	React.useEffect(() => {
		let cancelled = false;
		(async () => {
			if (!allRows.length) {
				setRoutine(defaultRoutine);
				return;
			}
			setRoutine(mapRows(allRows, viewDow));
			const { data: userRes } = await supabase.auth.getUser();
			const user = userRes.user;
			if (!user || cancelled) return;
			const { data: schedule } = await supabase
				.from('routine_schedule')
				.select('title')
				.eq('user_id', user.id)
				.eq('day_of_week', viewDow)
				.maybeSingle();
			if (!cancelled) {
				setRoutineTitle(schedule?.title?.trim() || 'My routine');
			}
		})();
		return () => {
			cancelled = true;
		};
	}, [allRows, viewDow]);

	const todayDow = now.getDay();
	const todayRoutine = React.useMemo(
		() => (allRows.length ? mapRows(allRows, todayDow) : defaultRoutine),
		[allRows, todayDow],
	);
	const { isSleepMode: isSleepForToday } = getRoutineTimeState(
		todayRoutine.length ? todayRoutine : defaultRoutine,
		now,
	);

	const { safeRoutine, lineTopPercent, currentTimeStr } = getRoutineTimeState(
		routine.length ? routine : defaultRoutine,
		now,
	);

	const viewingToday = sameLocalDay(viewDate, now);
	const showSleepOverlay = viewingToday && isSleepForToday;

	const weekStart = React.useMemo(() => startOfWeekSunday(now), [now]);
	const weekDays = React.useMemo(() => {
		return Array.from({ length: 7 }, (_, i) => {
			const d = new Date(weekStart);
			d.setDate(weekStart.getDate() + i);
			return d;
		});
	}, [weekStart]);

	const listMinHeightPx = Math.max(240, safeRoutine.length * 64 + Math.max(0, safeRoutine.length - 1));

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
					}}
				>
					<Top title="Routine" />

					<Box
						sx={{
							flex: 1,
							display: 'flex',
							flexDirection: 'column',
							alignItems: 'stretch',
							px: { xs: 2, sm: 3 },
							pb: 4,
							pt: { xs: 1, sm: 2 },
							maxWidth: 560,
							mx: 'auto',
							width: '100%',
							gap: 2.5,
						}}
					>
						{/* Week date strip */}
						<Box
							sx={{
								display: 'flex',
								gap: 1,
								overflowX: 'auto',
								pb: 0.5,
								mx: { xs: -1, sm: 0 },
								'&::-webkit-scrollbar': { height: 4 },
								'&::-webkit-scrollbar-thumb': {
									borderRadius: 4,
									bgcolor: 'rgba(255,255,255,0.15)',
								},
							}}
						>
							{weekDays.map((d) => {
								const selected = sameLocalDay(d, viewDate);
								const isTodayChip = sameLocalDay(d, now);
								return (
									<Button
										key={localDateKey(d)}
										variant="plain"
										onClick={() => setViewDate(startOfLocalDay(d))}
										sx={{
											flex: '1 0 auto',
											minWidth: 76,
											py: 1.25,
											px: 1.5,
											borderRadius: '14px',
											display: 'flex',
											flexDirection: 'column',
											alignItems: 'center',
											gap: 0.35,
											border: selected
												? '2px solid rgba(99, 102, 241, 0.95)'
												: '1px solid rgba(255,255,255,0.14)',
											background: selected
												? 'rgba(255,255,255,0.1)'
												: 'rgba(255,255,255,0.05)',
											color: selected ? '#fff' : 'rgba(255,255,255,0.55)',
											boxShadow: selected
												? '0 0 0 1px rgba(83, 79, 255, 0.5), 0 0 22px rgba(83, 79, 255, 0.28)'
												: 'none',
											transition: 'border-color 0.2s, color 0.2s, box-shadow 0.2s, background 0.2s',
											'&:hover': {
												bgcolor: selected ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.08)',
												color: selected ? '#fff' : 'rgba(255,255,255,0.78)',
											},
										}}
									>
										<Typography
											level="body-xs"
											sx={{
												fontWeight: 700,
												fontFamily: 'Poppins, sans-serif',
												letterSpacing: '0.02em',
												color: 'inherit',
											}}
										>
											{WEEKDAY_LABEL[d.getDay()]}
										</Typography>
										<Typography
											level="body-sm"
											sx={{
												fontWeight: isTodayChip ? 700 : 600,
												fontFamily: 'Poppins, sans-serif',
												color: 'inherit',
												opacity: 0.92,
											}}
										>
											{formatChipDate(d)}
										</Typography>
									</Button>
								);
							})}
						</Box>

						{/* Title + edit */}
						<Box
							sx={{
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'space-between',
								gap: 2,
							}}
						>
							<Typography
								level="h2"
								sx={{
									fontFamily: 'Poppins, sans-serif',
									fontWeight: 800,
									color: '#fff',
									fontSize: { xs: '1.5rem', sm: '1.75rem' },
									lineHeight: 1.2,
									minWidth: 0,
								}}
							>
								{routineTitle}
							</Typography>
							<Button
								component={Link}
								href="/routine/edit"
								size="sm"
								startDecorator={<Pencil size={16} />}
								sx={{
									...kronaSecondaryButtonSx,
									borderRadius: '999px',
									px: 2,
									flexShrink: 0,
									textDecoration: 'none',
								}}
							>
								Edit routine
							</Button>
						</Box>

						{showSleepOverlay ? (
							<Box
								sx={{
									display: 'flex',
									flexDirection: 'column',
									alignItems: 'center',
									justifyContent: 'center',
									py: 6,
									px: 2,
									borderRadius: '20px',
									border: '1px solid rgba(255,255,255,0.12)',
									bgcolor: 'rgba(255,255,255,0.04)',
								}}
							>
								<MoonIcon size={72} style={{ marginBottom: 16, opacity: 0.9 }} aria-hidden />
								<Typography
									level="title-lg"
									sx={{
										color: '#fff',
										fontWeight: 700,
										textAlign: 'center',
										fontFamily: 'Poppins, sans-serif',
									}}
								>
									Sleep mode
								</Typography>
								<Typography
									level="body-sm"
									sx={{ color: 'rgba(255,255,255,0.6)', textAlign: 'center', mt: 1, maxWidth: 320 }}
								>
									You’re outside today’s routine window. Pick another day above to preview, or edit
									your schedule.
								</Typography>
								<Button
									component={Link}
									href="/routine/edit"
									startDecorator={<Pencil size={18} />}
									sx={{ ...kronaPrimaryButtonSx, mt: 3, height: 48, px: 3 }}
								>
									Edit routine
								</Button>
							</Box>
						) : (
							<Box
								sx={{
									position: 'relative',
									borderRadius: '20px',
									border: '1px solid rgba(255,255,255,0.14)',
									bgcolor: 'rgba(255,255,255,0.04)',
									backdropFilter: 'blur(12px)',
									px: { xs: 2, sm: 2.5 },
									py: { xs: 1.5, sm: 2 },
									overflow: 'hidden',
								}}
							>
								<Box
									sx={{
										position: 'relative',
										minHeight: listMinHeightPx,
									}}
								>
									{safeRoutine.map((item, idx) => (
										<Box key={`${item.time}-${idx}-${item.activity}`}>
											<Box
												sx={{
													display: 'flex',
													alignItems: 'center',
													justifyContent: 'space-between',
													gap: 2,
													py: 1.75,
													minHeight: 56,
												}}
											>
												<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
													<Box
														component="span"
														sx={{
															fontSize: 28,
															lineHeight: 1,
															flexShrink: 0,
														}}
														aria-hidden
													>
														{routineActivityEmoji(item.activity)}
													</Box>
													<Typography
														level="title-md"
														sx={{
															fontWeight: 600,
															fontFamily: 'Poppins, sans-serif',
															color: '#fff',
															overflow: 'hidden',
															textOverflow: 'ellipsis',
															whiteSpace: 'nowrap',
														}}
													>
														{routineActivityLabel(item.activity)}
													</Typography>
												</Box>
												<Box
													sx={{
														display: 'flex',
														alignItems: 'center',
														gap: 0.75,
														flexShrink: 0,
														color: 'rgba(255,255,255,0.92)',
													}}
												>
													<Clock size={17} strokeWidth={2} aria-hidden />
													<Typography
														level="body-sm"
														sx={{
															fontWeight: 600,
															fontFamily: 'Poppins, sans-serif',
															color: 'inherit',
															whiteSpace: 'nowrap',
														}}
													>
														{formatSlotRange(item, idx, safeRoutine)}
													</Typography>
												</Box>
											</Box>
											{idx < safeRoutine.length - 1 && (
												<Divider sx={{ borderColor: 'rgba(255,255,255,0.1)' }} />
											)}
										</Box>
									))}

									{viewingToday && !showSleepOverlay && safeRoutine.length > 0 && (
										<Box
											sx={{
												position: 'absolute',
												left: 0,
												right: 0,
												top: `${lineTopPercent}%`,
												transform: 'translateY(-50%)',
												display: 'flex',
												alignItems: 'center',
												justifyContent: 'center',
												pointerEvents: 'none',
												zIndex: 2,
											}}
										>
											<Box
												sx={{
													position: 'absolute',
													left: 12,
													right: 12,
													height: '2px',
													background:
														'linear-gradient(90deg, rgba(255,255,255,0.15) 0%, #fff 18%, #534fff 50%, #15a1f1 82%, rgba(255,255,255,0.12) 100%)',
													borderRadius: 1,
													boxShadow: '0 0 12px rgba(83, 79, 255, 0.45)',
												}}
											/>
											<Box
												sx={{
													position: 'relative',
													display: 'inline-flex',
													alignItems: 'center',
													gap: 0.75,
													px: 1.5,
													py: 0.5,
													borderRadius: '999px',
													background: 'var(--krona-accent-gradient)',
													boxShadow: '0 4px 20px rgba(21, 161, 241, 0.35)',
													border: '1px solid rgba(255,255,255,0.2)',
												}}
											>
												<Clock size={14} color="#fff" strokeWidth={2.5} aria-hidden />
												<Typography
													level="body-sm"
													sx={{
														color: '#fff',
														fontWeight: 700,
														fontFamily: 'Poppins, sans-serif',
														fontVariantNumeric: 'tabular-nums',
													}}
												>
													{currentTimeStr}
												</Typography>
											</Box>
										</Box>
									)}
								</Box>
							</Box>
						)}

						<Typography level="body-xs" sx={{ color: 'rgba(255,255,255,0.45)', textAlign: 'center' }}>
							{viewingToday
								? `Today · ${currentTimeStr}`
								: `Viewing ${formatChipDate(viewDate)} · weekday schedule`}
						</Typography>
					</Box>
				</Box>
			</Box>
		</CssVarsProvider>
	);
}
