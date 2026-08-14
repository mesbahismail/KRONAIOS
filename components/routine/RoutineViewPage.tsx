'use client';

import * as React from 'react';
import { CssVarsProvider, extendTheme } from '@mui/joy/styles';
import CssBaseline from '@mui/joy/CssBaseline';
import Box from '@mui/joy/Box';
import Typography from '@mui/joy/Typography';
import Button from '@mui/joy/Button';
import IconButton from '@mui/joy/IconButton';
import Link from 'next/link';
import Background from '@/components/Background';
import { Clock, MoonIcon, Pencil } from 'lucide-react';
import Top from '@/components/Top';
import { supabase } from '@/lib/supabaseClient';
import { localDateKey } from '@/lib/localDate';
import {
	getRoutineTimeState,
	routineActivityEmoji,
	routineActivityLabel,
	type RoutineItem,
} from '@/lib/routine';
import {
	fetchUserRoutineRows,
	getRoutineRowsForDay,
	mapDbRowsToRoutineItems,
	resolveActivityEndSql,
	type RoutineDbRow,
} from '@/lib/routineDb';
import KronaHorizontalScrollStrip from '@/components/krona/KronaHorizontalScrollStrip';
import { RoutineViewPageSkeleton } from '@/components/krona/KronaPageSkeletons';
import {
	kronaPrimaryButtonSx,
	kronaSecondaryButtonSx,
	kronaSecondaryIconButtonSx,
	ROUTINE_VIEW_PAGE_MAX_WIDTH,
} from '@/lib/kronaStyles';
import { KRONA_JOY_PRIMARY } from '@/lib/kronaAccent';

const theme = extendTheme({
	colorSchemes: {
		light: {
			palette: {
				primary: KRONA_JOY_PRIMARY,
				text: {
					primary: 'var(--krona-text)',
					secondary: 'var(--krona-text-muted)',
				},
			},
		},
		dark: {
			palette: {
				primary: KRONA_JOY_PRIMARY,
				text: {
					primary: 'var(--krona-text)',
					secondary: 'var(--krona-text-muted)',
				},
			},
		},
	},
	fontFamily: {
		display: 'Poppins, sans-serif',
		body: 'Poppins, sans-serif',
	},
});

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

export default function RoutinePage() {
	const [now, setNow] = React.useState(() => new Date());
	const [viewDate, setViewDate] = React.useState(() => startOfLocalDay(new Date()));
	const [routineTitle, setRoutineTitle] = React.useState('My routine');
	const [routine, setRoutine] = React.useState<RoutineItem[]>([]);
	const [allRows, setAllRows] = React.useState<RoutineDbRow[]>([]);
	const [loading, setLoading] = React.useState(true);
	const [isLoggedIn, setIsLoggedIn] = React.useState(false);

	const loadRoutine = React.useCallback(async () => {
		const { data: userRes } = await supabase.auth.getUser();
		const user = userRes.user;
		if (!user) {
			setIsLoggedIn(false);
			setAllRows([]);
			setLoading(false);
			return;
		}

		setIsLoggedIn(true);
		try {
			setAllRows(await fetchUserRoutineRows(user.id));
		} catch {
			setAllRows([]);
		} finally {
			setLoading(false);
		}
	}, []);

	React.useEffect(() => {
		const interval = setInterval(() => setNow(new Date()), 30_000);
		return () => clearInterval(interval);
	}, []);

	React.useEffect(() => {
		void loadRoutine();
	}, [loadRoutine]);

	React.useEffect(() => {
		const onRefresh = () => {
			void loadRoutine();
		};
		window.addEventListener('krona:routines-updated', onRefresh);
		return () => window.removeEventListener('krona:routines-updated', onRefresh);
	}, [loadRoutine]);

	const viewDow = viewDate.getDay();

	React.useEffect(() => {
		let cancelled = false;
		(async () => {
			if (!allRows.length) {
				setRoutine([]);
				if (!isLoggedIn) return;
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
				return;
			}

			setRoutine(mapDbRowsToRoutineItems(getRoutineRowsForDay(allRows, viewDow)));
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
	}, [allRows, viewDow, isLoggedIn]);

	const todayDow = now.getDay();
	const todayRoutine = React.useMemo(
		() =>
			allRows.length
				? mapDbRowsToRoutineItems(getRoutineRowsForDay(allRows, todayDow))
				: [],
		[allRows, todayDow],
	);
	const { isSleepMode: isSleepForToday } = getRoutineTimeState(todayRoutine, now);

	const { safeRoutine, currentItemIndex } = getRoutineTimeState(routine, now);

	const viewingToday = sameLocalDay(viewDate, now);
	const showSleepOverlay = viewingToday && isSleepForToday && routine.length > 0;

	const weekStart = React.useMemo(() => startOfWeekSunday(now), [now]);
	const weekDays = React.useMemo(() => {
		const start = new Date(weekStart);
		start.setDate(weekStart.getDate() - 7);
		return Array.from({ length: 21 }, (_, i) => {
			const d = new Date(start);
			d.setDate(start.getDate() + i);
			return d;
		});
	}, [weekStart]);

	const dateStripRef = React.useRef<HTMLDivElement>(null);

	React.useEffect(() => {
		const strip = dateStripRef.current;
		if (!strip) return;
		const key = localDateKey(viewDate);
		const scrollSelected = () => {
			const selected = strip.querySelector<HTMLElement>(`[data-routine-date="${key}"]`);
			selected?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
		};
		requestAnimationFrame(scrollSelected);
	}, [viewDate, weekDays]);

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
					color: 'var(--krona-text)',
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
						minWidth: 0,
					}}
				>
					<Top title="Routine" />

					<Box
						sx={{
							flex: 1,
							display: 'flex',
							flexDirection: 'column',
							alignItems: 'stretch',
							px: { xs: 0, md: 3 },
							pb: 4,
							pt: { xs: 1, sm: 2 },
							maxWidth: ROUTINE_VIEW_PAGE_MAX_WIDTH,
							mx: 'auto',
							width: '100%',
							minWidth: 0,
							gap: 2.5,
						}}
					>
						{/* Week date strip */}
						<KronaHorizontalScrollStrip
							ref={dateStripRef}
							sx={{
								gap: 1,
										scrollPaddingInline: 4,
							}}
						>
							{weekDays.map((d) => {
								const selected = sameLocalDay(d, viewDate);
								const isTodayChip = sameLocalDay(d, now);
								const dateKey = localDateKey(d);
								return (
									<Button
										key={dateKey}
										data-routine-date={dateKey}
										className="krona-routine-date-chip"
										variant="plain"
										onClick={() => setViewDate(startOfLocalDay(d))}
										sx={{
											flex: '0 0 auto',
											width: 96,
											minWidth: 96,
											scrollSnapAlign: 'center',
											touchAction: 'pan-x',
											borderRadius: '18px',
											display: 'flex',
											flexDirection: 'column',
											alignItems: 'center',
											gap: 0.35,
											border: selected
													? '2px solid rgba(73, 93, 253, 0.95)'
													: '1px solid var(--krona-surface-border)',
											background: selected
												? 'var(--krona-overlay-active)'
												: 'var(--krona-overlay-hover)',
											color: selected ? 'var(--krona-text)' : 'var(--krona-text-muted)',
											boxShadow: selected
													? '0 0 0 1px rgba(73, 93, 253, 0.5), 0 0 22px rgba(73, 93, 253, 0.28)'
												: 'none',
											transition: 'border-color 0.2s, color 0.2s, box-shadow 0.2s, background 0.2s',
											'&:hover': {
												bgcolor: selected
													? 'var(--krona-overlay-active)'
													: 'var(--krona-overlay-hover)',
												color: selected
													? 'var(--krona-text)'
													: 'color-mix(in srgb, var(--krona-text) 78%, transparent)',
											},
										}}
									>
										<Typography
											level="body-xs"
											sx={{
												m: 0,
												lineHeight: 1.2,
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
												m: 0,
												lineHeight: 1.2,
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
						</KronaHorizontalScrollStrip>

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
									fontWeight: 600,
									color: 'var(--krona-text)',
									fontSize: { xs: '1.5rem', sm: '1.75rem' },
									lineHeight: 1.2,
									minWidth: 0,
								}}
							>
								{routineTitle}
							</Typography>
							{/* Mobile: icon-only edit. Desktop: labeled button. */}
							<IconButton
								component={Link}
								href="/routine/edit"
								size="sm"
								aria-label="Edit routine"
								sx={{
									...kronaSecondaryIconButtonSx,
									display: { xs: 'inline-flex', md: 'none' },
									textDecoration: 'none',
								}}
							>
								<Pencil size={16} />
							</IconButton>
							<Button
								component={Link}
								href="/routine/edit"
								size="sm"
								startDecorator={<Pencil size={16} />}
								sx={{
									...kronaSecondaryButtonSx,
									display: { xs: 'none', md: 'inline-flex' },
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
									borderRadius: '24px',
									border: '1px solid var(--krona-surface-border)',
									bgcolor: 'var(--krona-widget-bg)',
								}}
							>
								<MoonIcon size={72} style={{ marginBottom: 16, opacity: 0.9 }} aria-hidden />
								<Typography
									level="title-lg"
									sx={{
										color: 'var(--krona-text)',
										textAlign: 'center',
										fontFamily: 'Poppins, sans-serif',
									}}
								>
									Sleep mode
								</Typography>
								<Typography
									level="body-sm"
									sx={{ color: 'var(--krona-text-muted)', textAlign: 'center', mt: 1, maxWidth: 320 }}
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
						) : loading ? (
							<RoutineViewPageSkeleton />
						) : routine.length === 0 ? (
							<Box
								sx={{
									display: 'flex',
									flexDirection: 'column',
									alignItems: 'center',
									justifyContent: 'center',
									py: 6,
									px: 2,
									borderRadius: '24px',
									border: '1px solid var(--krona-surface-border)',
									bgcolor: 'var(--krona-widget-bg)',
								}}
							>
								<Typography
									level="title-lg"
									sx={{
										color: 'var(--krona-text)',
										textAlign: 'center',
										fontFamily: 'Poppins, sans-serif',
									}}
								>
									No routine yet
								</Typography>
								<Typography
									level="body-sm"
									sx={{ color: 'var(--krona-text-muted)', textAlign: 'center', mt: 1, maxWidth: 320 }}
								>
									Create your daily schedule — activities and times are saved automatically as you
									edit.
								</Typography>
								<Button
									component={Link}
									href="/routine/edit"
									startDecorator={<Pencil size={18} />}
									sx={{ ...kronaPrimaryButtonSx, mt: 3, height: 48, px: 3 }}
								>
									Create routine
								</Button>
							</Box>
						) : (
							<Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
								{safeRoutine.map((item, idx) => {
									const isActive = viewingToday && idx === currentItemIndex;
									return (
										<Box
											key={`${item.time}-${idx}-${item.activity}`}
											aria-current={isActive ? 'true' : undefined}
											sx={{
												py: '8px',
												px: '12px',
												borderRadius: '20px',
												display: 'flex',
												alignItems: 'center',
												justifyContent: 'space-between',
												gap: 2,
												border: isActive
													? '2px solid rgba(73, 93, 253, 0.95)'
													: '1px solid var(--krona-surface-border)',
												bgcolor: isActive
													? 'var(--krona-overlay-active)'
													: 'var(--krona-widget-bg)',
												boxShadow: isActive
													? '0 0 0 1px rgba(73, 93, 253, 0.5), 0 0 22px rgba(73, 93, 253, 0.28)'
													: 'none',
												transition:
													'border-color 0.2s, background 0.2s, box-shadow 0.2s',
											}}
										>
											<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
												<Box
													component="span"
													sx={{
														fontSize: { xs: 26, md: 28 },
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
														fontSize: { xs: '14px', md: '16px' },
														color: 'var(--krona-text)',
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
													color: isActive
														? 'var(--krona-text)'
														: 'color-mix(in srgb, var(--krona-text) 92%, transparent)',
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
									);
								})}
							</Box>
						)}
					</Box>
				</Box>
			</Box>
		</CssVarsProvider>
	);
}
