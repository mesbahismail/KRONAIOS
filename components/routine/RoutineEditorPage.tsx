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
	Pencil,
	Plus,
	Trash2,
	X,
} from 'lucide-react';
import Background from '@/components/Background';
import {
	formatRoutineActivity,
	formatRoutineRepeatDays,
	minutesToTime,
	normalizeRoutineRepeatDays,
	routineActivityEmoji,
	routineActivityLabel,
	suggestRoutineActivityEmoji,
	timeToMinutes,
	type RoutineItem,
} from '@/lib/routine';
import RoutineActivityEmojiPicker from '@/components/routine/RoutineActivityEmojiPicker';
import RoutineRepeatDaysPicker from '@/components/routine/RoutineRepeatDaysPicker';
import { showKronaSuccess } from '@/lib/kronaToast';
import {
	mapDbRowsToRoutineItems,
	resolveActivityEndSql,
	routineItemsToInsertRows,
} from '@/lib/routineDb';
import {
	attachRoutineRepeatDays,
	collectAffectedRoutineDays,
	itemsForRoutineDay,
} from '@/lib/routineRepeat';
import { supabase } from '@/lib/supabaseClient';
import {
	kronaModalCloseButtonSx,
	kronaModalDialogSx,
	kronaPrimaryButtonSx,
	kronaSecondaryButtonSx,
	ROUTINE_EDITOR_PAGE_MAX_WIDTH,
} from '@/lib/kronaStyles';

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

type RoutineRow = {
	activity_name: string;
	activity_start_time: string;
	activity_end_time: string | null;
	day_of_week: number | null;
};

function sortItemsByTime(items: RoutineItem[]): RoutineItem[] {
	return [...items].sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));
}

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
} as const;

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

function reorderRoutineItemsByDrag(
	items: RoutineItem[],
	fromIndex: number,
	toIndex: number,
): RoutineItem[] {
	const ordered = sortItemsByTime(items);
	if (
		fromIndex < 0 ||
		toIndex < 0 ||
		fromIndex >= ordered.length ||
		toIndex >= ordered.length ||
		fromIndex === toIndex
	) {
		return items;
	}
	const timeSlots = ordered.map((item) => ({
		time: item.time,
		endTime: item.endTime,
	}));
	const next = [...ordered];
	const [moved] = next.splice(fromIndex, 1);
	next.splice(toIndex, 0, moved);
	return next.map((item, index) => ({
		...item,
		time: timeSlots[index]!.time,
		endTime: timeSlots[index]!.endTime,
	}));
}

function getRowsForDay(rows: RoutineRow[], day: number): RoutineRow[] {
	const specific = rows.filter((r) => r.day_of_week === day);
	if (specific.length) return specific;
	return rows.filter((r) => r.day_of_week === null);
}

function pickForEditor(
	days: number[],
	rows: RoutineRow[],
): { items: RoutineItem[]; conflict: boolean } {
	const sorted = [...days].sort((a, b) => a - b);
	if (sorted.length === 0) return { items: [], conflict: false };
	if (sorted.length === 1) {
		const day = sorted[0]!;
		const raw = mapDbRowsToRoutineItems(getRowsForDay(rows, day));
		return {
			items: attachRoutineRepeatDays(raw, day, rows),
			conflict: false,
		};
	}
	const snapshots = sorted.map((d) => {
		const dayItems = mapDbRowsToRoutineItems(getRowsForDay(rows, d));
		return JSON.stringify(dayItems);
	});
	const allSame = snapshots.every((s) => s === snapshots[0]);
	if (allSame) {
		return { items: JSON.parse(snapshots[0]) as RoutineItem[], conflict: false };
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
		items: sortItemsByTime(items).map(({ time, activity, endTime, repeatDays }) => ({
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
			editorKey: `rb-${crypto.randomUUID()}`,
		};
	}
	const sorted = sortItemsByTime(items);
	const last = sorted[sorted.length - 1];
	const start = last.endTime ?? resolveActivityEndSql(last, undefined).slice(0, 5);
	const startMinutes = timeToMinutes(start);
	const endMinutes = (startMinutes + 60) % (24 * 60);
	return {
		time: start,
		endTime: minutesToTime(endMinutes),
		activity: formatRoutineActivity('✨', 'New block'),
		repeatDays: [anchorDay],
		editorKey: `rb-${crypto.randomUUID()}`,
	};
}

export default function RoutineEditorPage() {
	const router = useRouter();
	const [userId, setUserId] = React.useState<string | null>(null);
	const [loaded, setLoaded] = React.useState(false);
	const [allRows, setAllRows] = React.useState<RoutineRow[]>([]);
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

	const reload = React.useCallback(async (uid: string) => {
		const { data: rData } = await supabase
			.from('routine')
			.select('activity_name, activity_start_time, activity_end_time, day_of_week')
			.eq('user_id', uid)
			.order('activity_start_time', { ascending: true });
		setAllRows((rData as RoutineRow[]) ?? []);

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
		const { items: next, conflict } = pickForEditor(selectedDays, allRows);
		setItems(next);
		setScheduleConflict(conflict);
		const primary = [...selectedDays].sort((a, b) => a - b)[0];
		const title = scheduleTitles.get(primary) ?? 'My routine';
		setRoutineTitle(title);
		setBaseline(normalizeSnapshot(selectedDays, title, next));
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

	const handleSave = async () => {
		if (!userId || saving) return;
		setSaving(true);
		try {
			await supabase.from('routine').delete().eq('user_id', userId).is('day_of_week', null);
			const anchorDay = selectedDays[0] ?? new Date().getDay();
			const sorted = sortItemsByTime(items);
			const affectedDays = collectAffectedRoutineDays(sorted, baseline?.items ?? [], anchorDay);
			for (const d of affectedDays) {
				await supabase.from('routine').delete().eq('user_id', userId).eq('day_of_week', d);
			}
			const inserts = affectedDays.flatMap((d) =>
				routineItemsToInsertRows(itemsForRoutineDay(sorted, d, anchorDay), userId, d),
			);
			if (inserts.length > 0) {
				await supabase.from('routine').insert(inserts);
			}
			const title = routineTitle.trim() || 'My routine';
			const scheduleDays = [...selectedDays].sort((a, b) => a - b);
			for (const d of scheduleDays) {
				await supabase.from('routine_schedule').upsert(
					{
						user_id: userId,
						day_of_week: d,
						title,
					},
					{ onConflict: 'user_id,day_of_week' },
				);
			}
			await reload(userId);
			setScheduleTitles((prev) => {
				const next = new Map(prev);
				for (const d of scheduleDays) next.set(d, title);
				return next;
			});
			setRoutineTitle(title);
			setBaseline(normalizeSnapshot(selectedDays, title, sorted));
			showKronaSuccess('Routine saved.');
			router.push('/routine');
		} finally {
			setSaving(false);
		}
	};

	const updateItem = (idx: number, patch: Partial<RoutineItem>) => {
		setItems((prev) => {
			const next = [...prev];
			next[idx] = { ...next[idx], ...patch };
			if ('time' in patch) return sortItemsByTime(next);
			return next;
		});
	};

	const removeItem = (idx: number) => {
		setItems((prev) => prev.filter((_, i) => i !== idx));
	};

	const displayEnd = (item: RoutineItem, idx: number) => {
		if (item.endTime) return item.endTime;
		const next = items[idx + 1];
		if (next) return next.time;
		return resolveActivityEndSql(item, next).slice(0, 5);
	};

	const updateActivityLabel = (idx: number, label: string) => {
		const emoji = suggestRoutineActivityEmoji(label);
		updateItem(idx, { activity: formatRoutineActivity(emoji, label || 'Block') });
	};

	const updateActivityEmoji = (idx: number, emoji: string) => {
		const label = routineActivityLabel(items[idx]?.activity ?? '');
		updateItem(idx, { activity: formatRoutineActivity(emoji, label || 'Block') });
	};

	const anchorDay = selectedDays[0] ?? new Date().getDay();

	const addNewBlock = () => {
		setItems((prev) => sortItemsByTime([...prev, defaultNewBlock(prev, anchorDay)]));
	};

	const updateRepeatDays = (idx: number, repeatDays: number[]) => {
		updateItem(idx, { repeatDays });
	};

	const handleReorder = (toIndex: number) => {
		if (draggingIndex == null || draggingIndex === toIndex) return;
		setItems((prev) => reorderRoutineItemsByDrag(prev, draggingIndex, toIndex));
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
						{items.map((item, idx) => {
							const isDragging = draggingIndex === idx;
							const isDragOver = dragOverIndex === idx && draggingIndex !== idx;
							return (
							<Box
								key={item.editorKey ?? `routine-block-${idx}`}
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
									handleReorder(idx);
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
									onEmojiChange={(emoji) => updateActivityEmoji(idx, emoji)}
								/>
								<Box sx={{ flex: 1, minWidth: 0, alignSelf: 'center' }}>
									<Input
										value={routineActivityLabel(item.activity)}
										onChange={(e) => updateActivityLabel(idx, e.target.value)}
										variant="plain"
										placeholder="Activity"
										sx={routineActivityInputSx}
									/>
									<Typography
										level="body-xs"
										sx={{
											color: 'rgba(255,255,255,0.45)',
											mt: 0.25,
											lineHeight: 1.3,
											textAlign: 'left',
										}}
									>
										{formatRoutineRepeatDays(
											normalizeRoutineRepeatDays(item.repeatDays, anchorDay),
										)}
									</Typography>
								</Box>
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
											onChange={(e) => updateItem(idx, { time: e.target.value })}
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
										value={displayEnd(item, idx)}
										onChange={(e) => updateItem(idx, { endTime: e.target.value })}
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
										onRepeatDaysChange={(days) => updateRepeatDays(idx, days)}
									/>
									<IconButton
										size="sm"
										aria-label={`Reorder ${routineActivityLabel(item.activity)}`}
										draggable
										onDragStart={(e) => {
											setDraggingIndex(idx);
											e.dataTransfer.effectAllowed = 'move';
											e.dataTransfer.setData('text/plain', String(idx));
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
										onClick={() => removeItem(idx)}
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

					<Button
						variant="soft"
						color="neutral"
						startDecorator={<Plus size={18} />}
						onClick={addNewBlock}
						sx={{
							mt: 2,
							width: '100%',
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

				</Box>
			</Box>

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
