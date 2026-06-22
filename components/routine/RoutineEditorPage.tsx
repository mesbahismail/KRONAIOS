'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
	Box,
	Button,
	IconButton,
	Input,
	Modal,
	ModalDialog,
	Typography,
} from '@mui/joy';
import {
	Check,
	ChevronLeft,
	Clock,
	GripVertical,
	ListChecks,
	ListPlus,
	Pencil,
	Plus,
	Trash2,
	X,
} from 'lucide-react';
import Background from '@/components/Background';
import {
	createRoutineEditorKey,
	formatRoutineActivity,
	formatRoutineRepeatDays,
	minutesToTime,
	normalizeRoutineRepeatDays,
	reorderRoutineItemsByDrag,
	routineActivityEmoji,
	routineActivityLabel,
	sortRoutineItemsByTime,
	suggestRoutineActivityEmoji,
	timeToMinutes,
	type RoutineItem,
} from '@/lib/routine';
import RoutineActivityEmojiPicker from '@/components/routine/RoutineActivityEmojiPicker';
import RoutineRepeatDaysPicker from '@/components/routine/RoutineRepeatDaysPicker';
import { notifyRoutinesUpdated } from '@/lib/kronaDataEvents';
import { kronaPlaceholders } from '@/lib/kronaPlaceholders';
import { showKronaError, showKronaSuccess } from '@/lib/kronaToast';
import {
	fetchUserRoutineRows,
	getRoutineRowsForDay,
	mapDbRowsToRoutineItems,
	resolveActivityEndSql,
	saveUserRoutine,
	type RoutineDbRow,
} from '@/lib/routineDb';
import { attachRoutineRepeatDays } from '@/lib/routineRepeat';
import {
	createDailyRoutineTask,
	DAILY_ROUTINE_PROJECT_NAME,
	fetchDailyRoutineTasks,
	type DailyRoutineTaskOption,
} from '@/lib/dailyRoutineTasks';
import { supabase } from '@/lib/supabaseClient';
import {
	kronaModalCloseButtonSx,
	kronaModalDialogSx,
	kronaPrimaryButtonSx,
	kronaSecondaryButtonSx,
	ROUTINE_EDITOR_PAGE_MAX_WIDTH,
} from '@/lib/kronaStyles';

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

const routineActivityInputSx = {
	width: '100%',
	minHeight: 'unset',
	height: 'auto',
	p: 0,
	bgcolor: 'transparent',
	'--Input-minHeight': '28px',
	'--Input-paddingInline': '0px',
	'--Input-focusedThickness': '1px',
	'&::before, &::after': { display: 'none' },
	'& input': {
		color: '#fff',
		fontWeight: 600,
		p: 0,
		m: 0,
		textAlign: 'left',
	},
	'& input::placeholder': {
		color: 'rgba(255,255,255,0.45)',
		opacity: 1,
	},
	'& input:not(:placeholder-shown)::placeholder': {
		opacity: 0,
	},
} as const;

function RoutineActivityNameInput({
	activity,
	repeatDays,
	anchorDay,
	onLabelChange,
}: {
	activity: string;
	repeatDays: number[] | undefined;
	anchorDay: number;
	onLabelChange: (label: string) => void;
}) {
	const [draft, setDraft] = React.useState(() => routineActivityLabel(activity));
	const [focused, setFocused] = React.useState(false);
	const focusedRef = React.useRef(false);

	React.useEffect(() => {
		if (!focusedRef.current) {
			setDraft(routineActivityLabel(activity));
		}
	}, [activity]);

	const repeatLabel = formatRoutineRepeatDays(
		normalizeRoutineRepeatDays(repeatDays, anchorDay),
	);
	const showPlaceholder = !focused && draft.length === 0;

	return (
		<Box sx={{ flex: 1, minWidth: 0, alignSelf: 'center' }}>
			<Input
				value={draft}
				onChange={(e) => {
					const next = e.target.value;
					setDraft(next);
					onLabelChange(next);
				}}
				onFocus={() => {
					focusedRef.current = true;
					setFocused(true);
				}}
				onBlur={() => {
					focusedRef.current = false;
					setFocused(false);
					setDraft(routineActivityLabel(activity));
				}}
				onKeyDown={(e) => e.stopPropagation()}
				variant="plain"
				placeholder={showPlaceholder ? kronaPlaceholders.routine.activity : undefined}
				sx={routineActivityInputSx}
			/>
			{!focused && repeatLabel ? (
				<Typography
					level="body-xs"
					sx={{
						color: 'rgba(255,255,255,0.45)',
						mt: 0.25,
						lineHeight: 1.3,
						textAlign: 'left',
					}}
				>
					{repeatLabel}
				</Typography>
			) : null}
		</Box>
	);
}

const routineTimeInputSx = {
	width: 92,
	'& input': {
		color: '#fff',
		fontWeight: 600,
		p: 0,
		pl: 0.25,
	},
	'& input::-webkit-calendar-picker-indicator': {
		display: 'none',
	},
} as const;

function pickForEditor(
	days: number[],
	rows: RoutineDbRow[],
): { items: RoutineItem[]; conflict: boolean } {
	const sorted = [...days].sort((a, b) => a - b);
	if (sorted.length === 0) return { items: [], conflict: false };
	if (sorted.length === 1) {
		const day = sorted[0]!;
		const raw = mapDbRowsToRoutineItems(getRoutineRowsForDay(rows, day));
		return {
			items: attachRoutineRepeatDays(raw, day, rows),
			conflict: false,
		};
	}
	const snapshots = sorted.map((d) => {
		const dayItems = mapDbRowsToRoutineItems(getRoutineRowsForDay(rows, d));
		return JSON.stringify(dayItems);
	});
	const allSame = snapshots.every((s) => s === snapshots[0]);
	if (allSame) {
		const day = sorted[0]!;
		const parsed = JSON.parse(snapshots[0]) as RoutineItem[];
		return {
			items: attachRoutineRepeatDays(parsed, day, rows),
			conflict: false,
		};
	}
	return { items: [], conflict: true };
}

type EditorSnapshot = {
	days: number[];
	title: string;
	items: RoutineItem[];
};

function normalizeSnapshot(
	days: number[],
	title: string,
	items: RoutineItem[],
): EditorSnapshot {
	return {
		days: [...days].sort((a, b) => a - b),
		title: title.trim() || 'My routine',
		items: sortRoutineItemsByTime(items).map(({ time, activity, endTime, repeatDays }) => ({
			time,
			activity,
			endTime,
			repeatDays: [...(repeatDays ?? [])].sort((a, b) => a - b),
		})),
	};
}

function defaultNewBlock(items: RoutineItem[], anchorDay: number): RoutineItem {
	if (items.length === 0) {
		return {
			time: '09:00',
			endTime: '10:00',
			activity: formatRoutineActivity('✨', 'New block'),
			repeatDays: [anchorDay],
			editorKey: createRoutineEditorKey(),
		};
	}
	const sorted = sortRoutineItemsByTime(items);
	const last = sorted[sorted.length - 1];
	const start = last.endTime ?? resolveActivityEndSql(last, undefined).slice(0, 5);
	const startMinutes = timeToMinutes(start);
	const endMinutes = (startMinutes + 60) % (24 * 60);
	return {
		time: start,
		endTime: minutesToTime(endMinutes),
		activity: formatRoutineActivity('✨', 'New block'),
		repeatDays: [anchorDay],
		editorKey: createRoutineEditorKey(),
	};
}

export default function RoutineEditorPage() {
	const router = useRouter();
	const [userId, setUserId] = React.useState<string | null>(null);
	const [loaded, setLoaded] = React.useState(false);
	const [allRows, setAllRows] = React.useState<RoutineDbRow[]>([]);
	const [scheduleTitles, setScheduleTitles] = React.useState<Map<number, string>>(new Map());
	const [selectedDays, setSelectedDays] = React.useState<number[]>(() => [
		new Date().getDay(),
	]);
	const [items, setItems] = React.useState<RoutineItem[]>([]);
	const [scheduleConflict, setScheduleConflict] = React.useState(false);
	const [routineTitle, setRoutineTitle] = React.useState('My routine');
	const [baseline, setBaseline] = React.useState<EditorSnapshot | null>(null);
	const [titleEditOpen, setTitleEditOpen] = React.useState(false);
	const [saving, setSaving] = React.useState(false);
	const [unsavedModalOpen, setUnsavedModalOpen] = React.useState(false);
	const [unsavedAction, setUnsavedAction] = React.useState<'back' | 'days'>('back');
	const [pendingDayToggle, setPendingDayToggle] = React.useState<number | null>(null);
	const [draggingIndex, setDraggingIndex] = React.useState<number | null>(null);
	const [dragOverIndex, setDragOverIndex] = React.useState<number | null>(null);
	const [taskPickerOpen, setTaskPickerOpen] = React.useState(false);
	const [repeatableTasks, setRepeatableTasks] = React.useState<DailyRoutineTaskOption[]>(
		[],
	);
	const [repeatableTasksLoading, setRepeatableTasksLoading] = React.useState(false);
	const [savingRoutineTaskKey, setSavingRoutineTaskKey] = React.useState<string | null>(
		null);
	const skipItemsResetRef = React.useRef(false);

	const reload = React.useCallback(async (uid: string) => {
		try {
			setAllRows(await fetchUserRoutineRows(uid));
		} catch (error) {
			console.warn('[routine] fetch failed', error);
			setAllRows([]);
		}

		const { data: sData, error: scheduleErr } = await supabase
			.from('routine_schedule')
			.select('day_of_week, title')
			.eq('user_id', uid);
		if (!scheduleErr && sData) {
			const m = new Map<number, string>();
			for (const row of sData) {
				m.set(row.day_of_week as number, row.title as string);
			}
			setScheduleTitles(m);
		} else {
			setScheduleTitles(new Map());
		}
	}, []);

	React.useEffect(() => {
		let cancelled = false;
		(async () => {
			const {
				data: { user },
			} = await supabase.auth.getUser();
			if (!user) {
				router.replace('/login');
				return;
			}
			if (cancelled) return;
			setUserId(user.id);
			await reload(user.id);
			setLoaded(true);
		})();
		return () => {
			cancelled = true;
		};
	}, [reload, router]);

	React.useEffect(() => {
		if (!loaded) return;
		if (skipItemsResetRef.current) {
			skipItemsResetRef.current = false;
			return;
		}
		try {
			const { items: next, conflict } = pickForEditor(selectedDays, allRows);
			setItems(next);
			setScheduleConflict(conflict);
			const primary = [...selectedDays].sort((a, b) => a - b)[0];
			const title = scheduleTitles.get(primary) ?? 'My routine';
			setRoutineTitle(title);
			setBaseline(normalizeSnapshot(selectedDays, title, next));
		} catch (error) {
			console.error('[routine] editor load failed', error);
			setItems([]);
			setScheduleConflict(false);
			setRoutineTitle('My routine');
			setBaseline(normalizeSnapshot(selectedDays, 'My routine', []));
		}
	}, [loaded, selectedDays, allRows, scheduleTitles]);

	const isDirty = React.useMemo(() => {
		if (!baseline) return false;
		return (
			JSON.stringify(normalizeSnapshot(selectedDays, routineTitle, items)) !==
			JSON.stringify(baseline)
		);
	}, [baseline, selectedDays, routineTitle, items]);

	const selectDay = (d: number) => {
		setSelectedDays([d]);
	};

	const handleBack = () => {
		if (isDirty) {
			setUnsavedAction('back');
			setPendingDayToggle(null);
			setUnsavedModalOpen(true);
			return;
		}
		router.push('/routine');
	};

	const handleToggleDay = (day: number) => {
		const alreadySelected = selectedDays.includes(day);
		if (alreadySelected && selectedDays.length === 1) return;

		if (isDirty) {
			setUnsavedAction('days');
			setPendingDayToggle(day);
			setUnsavedModalOpen(true);
			return;
		}
		selectDay(day);
	};

	const confirmDiscardUnsaved = () => {
		setUnsavedModalOpen(false);
		if (unsavedAction === 'back') {
			router.push('/routine');
			return;
		}
		if (pendingDayToggle != null) {
			selectDay(pendingDayToggle);
			setPendingDayToggle(null);
		}
	};

	const persistRoutine = React.useCallback(
		async (options?: { navigateAfter?: boolean; quiet?: boolean }) => {
			if (!userId || saving) return false;
			if (scheduleConflict) {
				if (!options?.quiet) {
					showKronaError('Resolve the day conflict before saving.');
				}
				return false;
			}

			setSaving(true);
			try {
				const sorted = sortRoutineItemsByTime(items);
				const anchorDay = selectedDays[0] ?? new Date().getDay();
				const result = await saveUserRoutine({
					userId,
					items: sorted,
					baselineItems: baseline?.items ?? [],
					selectedDays,
					anchorDay,
					title: routineTitle,
				});

				if (!result.ok) {
					showKronaError(result.message || 'Could not save your routine.');
					return false;
				}

				if (!options?.quiet) {
					await reload(userId);
				} else {
					skipItemsResetRef.current = true;
				}
				const title = routineTitle.trim() || 'My routine';
				setRoutineTitle(title);
				setBaseline(normalizeSnapshot(selectedDays, title, sorted));
				notifyRoutinesUpdated();

				if (options?.navigateAfter) {
					showKronaSuccess('Routine saved.');
					router.push('/routine');
				} else if (!options?.quiet) {
					showKronaSuccess('Routine saved.');
				}
				return true;
			} finally {
				setSaving(false);
			}
		},
		[
			userId,
			saving,
			scheduleConflict,
			items,
			baseline,
			selectedDays,
			routineTitle,
			reload,
			router,
		],
	);

	const handleSave = () => {
		void persistRoutine({ navigateAfter: true });
	};

	React.useEffect(() => {
		if (
			!loaded ||
			!userId ||
			!isDirty ||
			saving ||
			scheduleConflict ||
			draggingIndex != null
		) {
			return;
		}
		const timer = window.setTimeout(() => {
			void persistRoutine({ quiet: true });
		}, 2000);
		return () => window.clearTimeout(timer);
	}, [loaded, userId, isDirty, saving, scheduleConflict, draggingIndex, persistRoutine]);

	const updateItemByKey = (editorKey: string | undefined, patch: Partial<RoutineItem>) => {
		if (!editorKey) return;
		setItems((prev) => {
			const next = prev.map((item) =>
				item.editorKey === editorKey ? { ...item, ...patch } : item,
			);
			if ('time' in patch) return sortRoutineItemsByTime(next);
			return next;
		});
	};

	const removeItemByKey = (editorKey: string | undefined) => {
		if (!editorKey) return;
		setItems((prev) => prev.filter((item) => item.editorKey !== editorKey));
	};

	const displayEnd = (item: RoutineItem, idx: number, ordered: RoutineItem[]) => {
		if (item.endTime) return item.endTime;
		const next = ordered[idx + 1];
		if (next) return next.time;
		return resolveActivityEndSql(item, next).slice(0, 5);
	};

	const updateActivityLabel = (editorKey: string | undefined, label: string) => {
		if (!editorKey) return;
		setItems((prev) =>
			prev.map((item) => {
				if (item.editorKey !== editorKey) return item;
				const current = item.activity ?? '';
				const emoji = routineActivityLabel(current).trim()
					? routineActivityEmoji(current)
					: label.trim()
						? suggestRoutineActivityEmoji(label)
						: routineActivityEmoji(current);
				return { ...item, activity: formatRoutineActivity(emoji, label) };
			}),
		);
	};

	const updateActivityEmoji = (editorKey: string | undefined, emoji: string) => {
		if (!editorKey) return;
		setItems((prev) =>
			prev.map((item) => {
				if (item.editorKey !== editorKey) return item;
				const label = routineActivityLabel(item.activity ?? '');
				return { ...item, activity: formatRoutineActivity(emoji, label) };
			}),
		);
	};

	const anchorDay = selectedDays[0] ?? new Date().getDay();
	const sortedItems = React.useMemo(() => sortRoutineItemsByTime(items), [items]);

	const addNewBlock = () => {
		setItems((prev) => sortRoutineItemsByTime([...prev, defaultNewBlock(prev, anchorDay)]));
	};

	const openTaskPicker = () => {
		setTaskPickerOpen(true);
		if (!userId) return;
		setRepeatableTasksLoading(true);
		void fetchDailyRoutineTasks(userId)
			.then(setRepeatableTasks)
			.finally(() => setRepeatableTasksLoading(false));
	};

	const addRepeatableTaskBlock = (task: DailyRoutineTaskOption) => {
		setItems((prev) =>
			sortRoutineItemsByTime([
				...prev,
				{
					...defaultNewBlock(prev, anchorDay),
					activity: formatRoutineActivity('✅', task.name),
				},
			]),
		);
		setTaskPickerOpen(false);
	};

	const addRoutineItemAsTask = async (item: RoutineItem, idx: number) => {
		if (!userId) return;
		const label = routineActivityLabel(item.activity ?? '').trim();
		if (!label) {
			showKronaError('Add an activity name before saving it as a task.');
			return;
		}
		const key = item.editorKey ?? String(idx);
		setSavingRoutineTaskKey(key);
		try {
			const created = await createDailyRoutineTask(userId, label);
			if (!created) {
				showKronaError('Could not add this routine item to tasks.');
				return;
			}
			showKronaSuccess(`Added to ${DAILY_ROUTINE_PROJECT_NAME}`);
		} finally {
			setSavingRoutineTaskKey(null);
		}
	};

	const updateRepeatDays = (editorKey: string | undefined, repeatDays: number[]) => {
		updateItemByKey(editorKey, { repeatDays });
	};

	const handleReorder = (fromIndex: number, toIndex: number) => {
		if (fromIndex < 0 || fromIndex === toIndex) return;
		setItems((prev) => reorderRoutineItemsByDrag(prev, fromIndex, toIndex));
		setDraggingIndex(null);
		setDragOverIndex(null);
	};

	if (!loaded) {
		return (
			<Box
				sx={{
					minHeight: '100vh',
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					color: '#fff',
				}}
			>
				<Background />
				<Typography level="body-md">Loading…</Typography>
			</Box>
		);
	}

	return (
		<Box
			sx={{
				display: 'flex',
				minHeight: '100dvh',
				flexDirection: 'column',
				position: 'relative',
				overflow: 'hidden',
				color: '#fff',
			}}
		>
			<Background />
			<Box sx={{ position: 'relative', zIndex: 1, flex: 1, display: 'flex', flexDirection: 'column' }}>
				<Box
					component="header"
					sx={{
						display: 'flex',
						alignItems: 'center',
						gap: 1.5,
						px: { xs: 2, md: 3 },
						py: 1.5,
						pt: 'max(12px, env(safe-area-inset-top, 0px))',
						borderBottom: '1px solid rgba(255,255,255,0.12)',
						flexShrink: 0,
					}}
				>
					<IconButton
						size="sm"
						aria-label="Back to routine"
						variant="plain"
						onClick={handleBack}
						sx={{
							borderRadius: '999px',
							color: 'var(--krona-text)',
							border: '1px solid rgba(255,255,255,0.22)',
							background: 'rgba(255,255,255,0.06)',
							'&:hover': { background: 'rgba(255,255,255,0.12)' },
						}}
					>
						<ChevronLeft size={20} />
					</IconButton>
					<Typography
						level="title-lg"
						sx={{ fontFamily: 'Poppins, sans-serif', flex: 1 }}
					>
						Edit routine
					</Typography>

					<Button
						size="sm"
						onClick={() => void handleSave()}
						disabled={saving}
						sx={{ ...kronaPrimaryButtonSx, px: 2 }}
						startDecorator={<Check size={16} />}
					>
						Save changes
					</Button>
				</Box>

				<Box
					sx={{
						flex: 1,
						overflowY: 'auto',
						px: { xs: 2, md: 3 },
						py: 3,
						maxWidth: ROUTINE_EDITOR_PAGE_MAX_WIDTH,
						mx: 'auto',
						width: '100%',
					}}
				>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
						{titleEditOpen ? (
							<Input
								placeholder={kronaPlaceholders.routine.title}
								value={routineTitle}
								onChange={(e) => setRoutineTitle(e.target.value)}
								onBlur={() => setTitleEditOpen(false)}
								onKeyDown={(e) => {
									if (e.key === 'Enter') setTitleEditOpen(false);
								}}
								autoFocus
								sx={{
									flex: 1,
									'--Input-focusedThickness': '1px',
									borderRadius: '12px',
									color: '#fff',
									'& input': { color: '#fff', fontWeight: 600, fontSize: '1.25rem' },
								}}
							/>
						) : (
							<Box
								component="button"
								type="button"
								aria-label="Edit routine name"
								onClick={() => setTitleEditOpen(true)}
								sx={{
									display: 'inline-flex',
									alignItems: 'center',
									gap: 1,
									p: 0,
									border: 'none',
									bgcolor: 'transparent',
									cursor: 'text',
									textAlign: 'left',
									borderRadius: '8px',
									color: '#fff',
									'&:hover': { color: 'rgba(255,255,255,0.82)' },
									'&:focus-visible': {
										outline: '2px solid rgba(83, 79, 255, 0.55)',
										outlineOffset: 2,
									},
								}}
							>
								<Typography
									component="span"
									level="h3"
									sx={{
										fontFamily: 'Poppins, sans-serif',
										fontWeight: 600,
										color: 'inherit',
									}}
								>
									{routineTitle}
								</Typography>
								<Pencil size={18} aria-hidden style={{ flexShrink: 0, opacity: 0.72 }} />
							</Box>
						)}
					</Box>

					<Typography level="body-sm" sx={{ color: 'rgba(255,255,255,0.55)', mb: 1.5 }}>
						Select a day to view and edit its schedule.
					</Typography>

					<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
						{WEEKDAY_SHORT.map((label, d) => {
							const on = selectedDays.includes(d);
							return (
								<Button
									key={label}
									size="sm"
									variant={on ? 'solid' : 'outlined'}
									onClick={() => handleToggleDay(d)}
									sx={{
										borderRadius: '999px',
										minWidth: 72,
										fontWeight: 700,
										...(on
											? { ...kronaPrimaryButtonSx, border: 'none' }
											: {
													borderColor: 'rgba(255,255,255,0.28)',
													color: '#fff',
													bgcolor: 'rgba(255,255,255,0.06)',
												}),
									}}
								>
									{label}
								</Button>
							);
						})}
					</Box>

					{scheduleConflict && (
						<Typography
							level="body-sm"
							sx={{
								mb: 2,
								p: 1.5,
								borderRadius: '12px',
								bgcolor: 'rgba(251, 191, 36, 0.12)',
								color: '#fde68a',
								border: '1px solid rgba(251, 191, 36, 0.35)',
							}}
						>
							These days have different routines. Adjust your day selection, or build a new
							shared routine — saving will overwrite all selected days.
						</Typography>
					)}

					<Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
						{sortedItems.map((item, idx) => {
							const isDragging = draggingIndex === idx;
							const isDragOver = dragOverIndex === idx && draggingIndex !== idx;
							return (
							<Box
								key={item.editorKey ?? `routine-block-${idx}`}
								data-routine-block
								onDragOver={(e) => {
									if (draggingIndex == null) return;
									e.preventDefault();
									setDragOverIndex(idx);
								}}
								onDragLeave={() => {
									if (dragOverIndex === idx) setDragOverIndex(null);
								}}
								onDrop={(e) => {
									e.preventDefault();
									const raw = e.dataTransfer.getData('text/plain');
									const fromIndex =
										raw !== '' ? Number(raw) : draggingIndex ?? Number.NaN;
									if (Number.isNaN(fromIndex)) return;
									handleReorder(fromIndex, idx);
								}}
								sx={{
									display: 'flex',
									alignItems: 'center',
									gap: 1.5,
									px: 2,
									py: 1.5,
									borderRadius: '16px',
									border: isDragOver
										? '1px solid rgba(83, 79, 255, 0.65)'
										: '1px solid rgba(255,255,255,0.14)',
									bgcolor: 'rgba(255,255,255,0.06)',
									opacity: isDragging ? 0.55 : 1,
									boxShadow: isDragOver
										? '0 0 0 1px rgba(83, 79, 255, 0.35)'
										: 'none',
									transition: 'border-color 0.15s, box-shadow 0.15s, opacity 0.15s',
								}}
							>
								<RoutineActivityEmojiPicker
									emoji={routineActivityEmoji(item.activity)}
									onEmojiChange={(emoji) =>
										updateActivityEmoji(item.editorKey, emoji)
									}
								/>
								<RoutineActivityNameInput
									key={item.editorKey}
									activity={item.activity}
									repeatDays={item.repeatDays}
									anchorDay={anchorDay}
									onLabelChange={(label) =>
										updateActivityLabel(item.editorKey, label)
									}
								/>
								<Box
									sx={{
										display: 'flex',
										alignItems: 'center',
										gap: 0.5,
										flexShrink: 0,
										color: 'rgba(255,255,255,0.75)',
									}}
								>
									<Box
										sx={{
											display: 'flex',
											alignItems: 'center',
											gap: 0.25,
										}}
									>
										<Clock size={14} style={{ flexShrink: 0 }} />
										<Input
											type="time"
											value={item.time}
											onChange={(e) =>
												updateItemByKey(item.editorKey, { time: e.target.value })
											}
											variant="plain"
											size="sm"
											sx={routineTimeInputSx}
										/>
									</Box>
									<Typography sx={{ color: 'rgba(255,255,255,0.45)', mx: 0.25 }}>
										•
									</Typography>
									<Input
										type="time"
										value={displayEnd(item, idx, sortedItems)}
										onChange={(e) =>
											updateItemByKey(item.editorKey, { endTime: e.target.value })
										}
										variant="plain"
										size="sm"
										sx={routineTimeInputSx}
									/>
								</Box>
								<Box
									sx={{
										display: 'flex',
										alignItems: 'center',
										gap: 0.25,
										flexShrink: 0,
										ml: 0.25,
									}}
								>
									<RoutineRepeatDaysPicker
										repeatDays={item.repeatDays}
										anchorDay={anchorDay}
										onRepeatDaysChange={(days) => updateRepeatDays(item.editorKey, days)}
									/>
									<IconButton
										size="sm"
										aria-label={`Add ${routineActivityLabel(item.activity)} to tasks`}
										disabled={savingRoutineTaskKey === (item.editorKey ?? String(idx))}
										onClick={() => void addRoutineItemAsTask(item, idx)}
										sx={{
											color: 'rgba(129, 140, 248, 0.95)',
											borderRadius: '8px',
											flexShrink: 0,
											'&:hover': {
												bgcolor: 'rgba(83, 79, 255, 0.18)',
												color: '#c7d2fe',
											},
											'&:disabled': { opacity: 0.45 },
										}}
									>
										<ListPlus size={16} />
									</IconButton>
									<IconButton
										size="sm"
										aria-label={`Reorder ${routineActivityLabel(item.activity)}`}
										draggable
										onDragStart={(e) => {
											setDraggingIndex(idx);
											e.dataTransfer.effectAllowed = 'move';
											e.dataTransfer.setData('text/plain', String(idx));
											if (e.dataTransfer.setDragImage && e.currentTarget) {
												const row = e.currentTarget.closest('[data-routine-block]');
												if (row instanceof HTMLElement) {
													e.dataTransfer.setDragImage(row, 24, 24);
												}
											}
										}}
										onDragEnd={() => {
											setDraggingIndex(null);
											setDragOverIndex(null);
										}}
										sx={{
											color: 'rgba(255,255,255,0.45)',
											borderRadius: '8px',
											cursor: 'grab',
											'&:hover': {
												bgcolor: 'rgba(255,255,255,0.08)',
												color: 'rgba(255,255,255,0.85)',
											},
											'&:active': { cursor: 'grabbing' },
										}}
									>
										<GripVertical size={16} />
									</IconButton>
									<IconButton
										size="sm"
										aria-label={`Delete ${routineActivityLabel(item.activity)}`}
										onClick={() => removeItemByKey(item.editorKey)}
										sx={{
											color: '#f87171',
											borderRadius: '8px',
											'&:hover': {
												bgcolor: 'rgba(248, 113, 113, 0.14)',
												color: '#ef4444',
											},
										}}
									>
										<Trash2 size={16} />
									</IconButton>
								</Box>
							</Box>
							);
						})}
					</Box>

					<Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 1, mt: 2 }}>
						<Button
							variant="soft"
							color="neutral"
							startDecorator={<Plus size={18} />}
							onClick={addNewBlock}
							sx={{
								flex: 1,
								borderRadius: '14px',
								height: 48,
								fontWeight: 700,
								border: '1px solid rgba(255,255,255,0.2)',
								bgcolor: 'rgba(255,255,255,0.06)',
								color: '#fff',
							}}
						>
							Add new block
						</Button>
						<Button
							variant="soft"
							color="neutral"
							startDecorator={<ListChecks size={18} />}
							onClick={openTaskPicker}
							sx={{
								flex: 1,
								borderRadius: '14px',
								height: 48,
								fontWeight: 700,
								border: '1px solid rgba(255,255,255,0.2)',
								bgcolor: 'rgba(255,255,255,0.06)',
								color: '#fff',
							}}
						>
							Add task
						</Button>
					</Box>

				</Box>
			</Box>

			<Modal open={taskPickerOpen} onClose={() => setTaskPickerOpen(false)}>
				<ModalDialog
					sx={{
						...kronaModalDialogSx,
						position: 'relative',
						px: { xs: '20px', sm: '24px' },
						py: '18px',
						maxWidth: 420,
					}}
				>
					<IconButton
						size="sm"
						aria-label="Close"
						onClick={() => setTaskPickerOpen(false)}
						sx={kronaModalCloseButtonSx}
					>
						<X size={18} />
					</IconButton>
					<Typography level="h4" sx={{ mb: 0.5, pr: 4, color: 'var(--krona-text)' }}>
						Add from {DAILY_ROUTINE_PROJECT_NAME}
					</Typography>
					<Typography
						level="body-sm"
						sx={{ mb: 2, color: 'var(--krona-text-muted)', lineHeight: 1.5 }}
					>
						Choose a task from your {DAILY_ROUTINE_PROJECT_NAME} folder, or use the
						list icon on a routine block to save it as a task.
					</Typography>
					{repeatableTasksLoading ? (
						<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)' }}>
							Loading tasks…
						</Typography>
					) : repeatableTasks.length === 0 ? (
						<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)' }}>
							No tasks in {DAILY_ROUTINE_PROJECT_NAME} yet. Use the list icon on a
							routine block to add one.
						</Typography>
					) : (
						<Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
							{repeatableTasks.map((task) => (
								<Button
									key={task.id}
									variant="soft"
									onClick={() => addRepeatableTaskBlock(task)}
									sx={{
										justifyContent: 'flex-start',
										borderRadius: '12px',
										color: 'var(--krona-text)',
										bgcolor: 'rgba(255,255,255,0.06)',
										border: '1px solid rgba(255,255,255,0.12)',
										'&:hover': { bgcolor: 'rgba(255,255,255,0.1)' },
									}}
								>
									<ListChecks size={16} style={{ marginRight: 8, flexShrink: 0 }} />
									{task.name}
								</Button>
							))}
						</Box>
					)}
				</ModalDialog>
			</Modal>

			<Modal open={unsavedModalOpen} onClose={() => setUnsavedModalOpen(false)}>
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
						onClick={() => setUnsavedModalOpen(false)}
						sx={kronaModalCloseButtonSx}
					>
						<X size={18} />
					</IconButton>
					<Typography level="h4" sx={{ mb: 0.5, pr: 4, color: 'var(--krona-text)' }}>
						Unsaved changes
					</Typography>
					<Typography level="body-sm" sx={{ mb: 2, color: 'var(--krona-text-muted)' }}>
						Your changes will not be saved if you leave now.
					</Typography>
					<Box sx={{ display: 'flex', gap: 1 }}>
						<Button
							variant="outlined"
							onClick={() => setUnsavedModalOpen(false)}
							sx={{ ...kronaSecondaryButtonSx, flex: 1 }}
						>
							Keep editing
						</Button>
						<Button
							onClick={confirmDiscardUnsaved}
							sx={{ ...kronaPrimaryButtonSx, flex: 1 }}
						>
							Leave without saving
						</Button>
					</Box>
				</ModalDialog>
			</Modal>

		</Box>
	);
}
