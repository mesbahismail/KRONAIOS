'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
	Box,
	Button,
	Checkbox,
	Divider,
	Dropdown,
	FormControl,
	FormLabel,
	IconButton,
	Input,
	Menu,
	MenuButton,
	MenuItem,
	Modal,
	ModalDialog,
	Typography,
} from '@mui/joy';
import {
	Check,
	ChevronDown,
	ChevronLeft,
	Clock,
	LayoutTemplate,
	Pencil,
	Plus,
	Trash2,
} from 'lucide-react';
import Background from '@/components/Background';
import KronaMoreMenuButton from '@/components/krona/KronaMoreMenuButton';
import {
	formatTime12h,
	routineActivityEmoji,
	timeToMinutes,
	type RoutineItem,
} from '@/lib/routine';
import {
	mapDbRowsToRoutineItems,
	resolveActivityEndSql,
	routineItemsToInsertRows,
} from '@/lib/routineDb';
import {
	deleteRoutineTemplate,
	loadRoutineTemplates,
	saveRoutineTemplate,
	type RoutineTemplate,
} from '@/lib/routineTemplates';
import { supabase } from '@/lib/supabaseClient';
import {
	kronaMenuItemDeleteSx,
	kronaMenuSx,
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
		return { items: mapDbRowsToRoutineItems(getRowsForDay(rows, sorted[0])), conflict: false };
	}
	const snapshots = sorted.map((d) => {
		const items = mapDbRowsToRoutineItems(getRowsForDay(rows, d));
		return JSON.stringify(items);
	});
	const allSame = snapshots.every((s) => s === snapshots[0]);
	if (allSame) {
		return { items: JSON.parse(snapshots[0]) as RoutineItem[], conflict: false };
	}
	return { items: [], conflict: true };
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
	const [titleEditOpen, setTitleEditOpen] = React.useState(false);
	const [saving, setSaving] = React.useState(false);
	const [templates, setTemplates] = React.useState<RoutineTemplate[]>([]);
	const [templateModalOpen, setTemplateModalOpen] = React.useState(false);
	const [newTemplateName, setNewTemplateName] = React.useState('');
	const [addModalOpen, setAddModalOpen] = React.useState(false);
	const [addActivity, setAddActivity] = React.useState('New block');
	const [addStart, setAddStart] = React.useState('09:00');
	const [addEnd, setAddEnd] = React.useState('10:00');
	const [addDayTargets, setAddDayTargets] = React.useState<number[]>([]);
	const lastSyncedPrimary = React.useRef<number | null>(null);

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
			setTemplates(loadRoutineTemplates());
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
		if (lastSyncedPrimary.current !== primary) {
			lastSyncedPrimary.current = primary;
			setRoutineTitle(scheduleTitles.get(primary) ?? 'My routine');
		}
	}, [loaded, selectedDays, allRows, scheduleTitles]);

	React.useEffect(() => {
		if (!addModalOpen) return;
		setAddDayTargets([...selectedDays].sort((a, b) => a - b));
	}, [addModalOpen, selectedDays]);

	const toggleDay = (d: number) => {
		setSelectedDays((prev) => {
			const set = new Set(prev);
			if (set.has(d)) {
				if (set.size === 1) return prev;
				set.delete(d);
			} else {
				set.add(d);
			}
			return [...set].sort((a, b) => a - b);
		});
	};

	const persistDayRows = async (uid: string, day: number, nextItems: RoutineItem[]) => {
		await supabase.from('routine').delete().eq('user_id', uid).eq('day_of_week', day);
		if (nextItems.length > 0) {
			await supabase.from('routine').insert(routineItemsToInsertRows(nextItems, uid, day));
		}
	};

	const handleSave = async () => {
		if (!userId || saving) return;
		setSaving(true);
		try {
			await supabase.from('routine').delete().eq('user_id', userId).is('day_of_week', null);
			const sorted = sortItemsByTime(items);
			const days = [...selectedDays].sort((a, b) => a - b);
			for (const d of days) {
				await supabase.from('routine').delete().eq('user_id', userId).eq('day_of_week', d);
			}
			if (sorted.length > 0) {
				const inserts = days.flatMap((d) => routineItemsToInsertRows(sorted, userId, d));
				await supabase.from('routine').insert(inserts);
			}
			const title = routineTitle.trim() || 'My routine';
			for (const d of days) {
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
				for (const d of days) next.set(d, title);
				return next;
			});
			setRoutineTitle(title);
		} finally {
			setSaving(false);
		}
	};

	const applyTemplate = (tpl: RoutineTemplate) => {
		setItems(sortItemsByTime(tpl.items.map((i) => ({ ...i }))));
	};

	const handleSaveAsTemplate = () => {
		const name = newTemplateName.trim();
		if (!name) return;
		saveRoutineTemplate(name, items);
		setTemplates(loadRoutineTemplates());
		setNewTemplateName('');
		setTemplateModalOpen(false);
	};

	const handleDeleteTemplate = (id: string, e: React.MouseEvent) => {
		e.stopPropagation();
		deleteRoutineTemplate(id);
		setTemplates(loadRoutineTemplates());
	};

	const updateItem = (idx: number, patch: Partial<RoutineItem>) => {
		setItems((prev) => {
			const next = [...prev];
			next[idx] = { ...next[idx], ...patch };
			return sortItemsByTime(next);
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

	const toggleAddDay = (d: number) => {
		setAddDayTargets((prev) => {
			const s = new Set(prev);
			if (s.has(d)) {
				if (s.size === 1) return prev;
				s.delete(d);
			} else s.add(d);
			return [...s].sort((a, b) => a - b);
		});
	};

	const handleAddBlock = async () => {
		if (!userId || addDayTargets.length === 0) return;
		const newItem: RoutineItem = {
			time: addStart,
			activity: addActivity.trim() || 'Block',
			endTime: addEnd || undefined,
		};
		setSaving(true);
		try {
			for (const d of addDayTargets) {
				const current = sortItemsByTime([
					...mapDbRowsToRoutineItems(getRowsForDay(allRows, d)),
					newItem,
				]);
				await persistDayRows(userId, d, current);
			}
			await reload(userId);
			setAddModalOpen(false);
			setAddActivity('New block');
			setAddStart('09:00');
			setAddEnd('10:00');
		} finally {
			setSaving(false);
		}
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
					<Link href="/routine" style={{ display: 'inline-flex', color: 'inherit' }}>
						<IconButton
							size="sm"
							aria-label="Back to routine"
							variant="plain"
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
					</Link>
					<Typography
						level="title-lg"
						sx={{ fontFamily: 'Poppins, sans-serif', fontWeight: 700, flex: 1 }}
					>
						Edit routine
					</Typography>

					<Dropdown>
						<MenuButton
							size="sm"
							endDecorator={<ChevronDown size={16} />}
							sx={{
								...kronaSecondaryButtonSx,
								borderRadius: '999px',
								px: 2,
								gap: 0.75,
								flexShrink: 0,
								fontWeight: 600,
								'& .MuiButton-endDecorator': { ml: 0.25 },
							}}
						>
							<LayoutTemplate size={16} />
							Template
						</MenuButton>
						<Menu placement="bottom-end" sx={{ ...kronaMenuSx, minWidth: 220 }}>
							{templates.length === 0 ? (
								<MenuItem disabled>No saved templates</MenuItem>
							) : (
								templates.map((tpl) => (
									<MenuItem
										key={tpl.id}
										onClick={() => applyTemplate(tpl)}
										sx={{ justifyContent: 'space-between', gap: 1 }}
									>
										<span>{tpl.name}</span>
										<IconButton
											size="sm"
											variant="plain"
											color="danger"
											aria-label={`Delete ${tpl.name}`}
											onClick={(e) => handleDeleteTemplate(tpl.id, e)}
										>
											<Trash2 size={14} />
										</IconButton>
									</MenuItem>
								))
							)}
							<Divider />
							<MenuItem onClick={() => setTemplateModalOpen(true)}>
								Save current as template…
							</MenuItem>
						</Menu>
					</Dropdown>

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
									'& input': { color: '#fff', fontWeight: 700, fontSize: '1.25rem' },
								}}
							/>
						) : (
							<>
								<Typography
									level="h3"
									sx={{
										fontFamily: 'Poppins, sans-serif',
										fontWeight: 700,
										color: '#fff',
									}}
								>
									{routineTitle}
								</Typography>
								<IconButton
									size="sm"
									variant="plain"
									aria-label="Edit name"
									onClick={() => setTitleEditOpen(true)}
									sx={{ color: 'rgba(255,255,255,0.72)' }}
								>
									<Pencil size={18} />
								</IconButton>
							</>
						)}
					</Box>

					<Typography level="body-sm" sx={{ color: 'rgba(255,255,255,0.55)', mb: 1.5 }}>
						Select one day to edit its schedule, or multiple days to create the same routine for
						all selected days.
					</Typography>

					<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
						{WEEKDAY_SHORT.map((label, d) => {
							const on = selectedDays.includes(d);
							return (
								<Button
									key={label}
									size="sm"
									variant={on ? 'solid' : 'outlined'}
									onClick={() => toggleDay(d)}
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
							These days have different routines. Choose a single day to edit, or clear blocks
							and build a new shared routine — saving will overwrite all selected days.
						</Typography>
					)}

					<Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
						{items.map((item, idx) => (
							<Box
								key={`${item.time}-${idx}-${item.activity}`}
								sx={{
									display: 'flex',
									alignItems: 'center',
									gap: 1.5,
									px: 2,
									py: 1.5,
									borderRadius: '16px',
									border: '1px solid rgba(255,255,255,0.14)',
									bgcolor: 'rgba(255,255,255,0.06)',
								}}
							>
								<Box
									sx={{
										width: 40,
										height: 40,
										borderRadius: '12px',
										bgcolor: 'rgba(255,255,255,0.1)',
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'center',
										fontSize: 22,
										flexShrink: 0,
									}}
									aria-hidden
								>
									{routineActivityEmoji(item.activity)}
								</Box>
								<Input
									value={item.activity}
									onChange={(e) => updateItem(idx, { activity: e.target.value })}
									variant="plain"
									placeholder="Activity"
									sx={{
										flex: 1,
										minWidth: 0,
										'& input': { color: '#fff', fontWeight: 600 },
									}}
								/>
								<Box
									sx={{
										display: 'flex',
										alignItems: 'center',
										gap: 0.75,
										flexShrink: 0,
										color: 'rgba(255,255,255,0.75)',
									}}
								>
									<Clock size={16} />
									<Input
										type="time"
										value={item.time}
										onChange={(e) => updateItem(idx, { time: e.target.value })}
										variant="plain"
										size="sm"
										sx={{
											width: 100,
											'& input': { color: '#fff', fontWeight: 600, p: 0 },
										}}
									/>
									<Typography sx={{ color: 'rgba(255,255,255,0.45)' }}>•</Typography>
									<Input
										type="time"
										value={displayEnd(item, idx)}
										onChange={(e) => updateItem(idx, { endTime: e.target.value })}
										variant="plain"
										size="sm"
										sx={{
											width: 100,
											'& input': { color: '#fff', fontWeight: 600, p: 0 },
										}}
									/>
								</Box>
								<Dropdown>
									<MenuButton slots={{ root: KronaMoreMenuButton }} />
									<Menu placement="bottom-end" sx={kronaMenuSx}>
										<MenuItem
											onClick={() => removeItem(idx)}
											sx={kronaMenuItemDeleteSx}
										>
											<Trash2 size={16} style={{ marginRight: 8 }} />
											Delete
										</MenuItem>
									</Menu>
								</Dropdown>
							</Box>
						))}
					</Box>

					<Button
						variant="soft"
						color="neutral"
						startDecorator={<Plus size={18} />}
						onClick={() => setAddModalOpen(true)}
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

					<Typography level="body-xs" sx={{ mt: 2, color: 'rgba(255,255,255,0.45)' }}>
						Example: {formatTime12h('09:00')} — times use your device locale.
					</Typography>
				</Box>
			</Box>

			<Modal open={templateModalOpen} onClose={() => setTemplateModalOpen(false)}>
				<ModalDialog sx={{ borderRadius: '16px', maxWidth: 400 }}>
					<Typography level="title-lg" sx={{ mb: 1 }}>
						Save template
					</Typography>
					<Input
						placeholder="Template name"
						value={newTemplateName}
						onChange={(e) => setNewTemplateName(e.target.value)}
						sx={{ mb: 2 }}
					/>
					<Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
						<Button variant="plain" color="neutral" onClick={() => setTemplateModalOpen(false)}>
							Cancel
						</Button>
						<Button onClick={handleSaveAsTemplate} sx={kronaPrimaryButtonSx}>
							Save
						</Button>
					</Box>
				</ModalDialog>
			</Modal>

			<Modal open={addModalOpen} onClose={() => setAddModalOpen(false)}>
				<ModalDialog sx={{ borderRadius: '16px', maxWidth: 440 }}>
					<Typography level="title-lg" sx={{ mb: 1 }}>
						Add block
					</Typography>
					<Typography level="body-sm" sx={{ mb: 1.5, color: 'text.secondary' }}>
						Choose which day(s) receive this block (saved immediately).
					</Typography>
					<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
						{WEEKDAY_SHORT.map((label, d) => (
							<Checkbox
								key={label}
								size="sm"
								label={label}
								checked={addDayTargets.includes(d)}
								onChange={() => toggleAddDay(d)}
							/>
						))}
					</Box>
					<FormControl sx={{ mb: 1.5 }}>
						<FormLabel>Activity</FormLabel>
						<Input
							value={addActivity}
							onChange={(e) => setAddActivity(e.target.value)}
						/>
					</FormControl>
					<Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
						<FormControl sx={{ flex: 1 }}>
							<FormLabel>Start</FormLabel>
							<Input type="time" value={addStart} onChange={(e) => setAddStart(e.target.value)} />
						</FormControl>
						<FormControl sx={{ flex: 1 }}>
							<FormLabel>End</FormLabel>
							<Input type="time" value={addEnd} onChange={(e) => setAddEnd(e.target.value)} />
						</FormControl>
					</Box>
					<Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
						<Button variant="plain" color="neutral" onClick={() => setAddModalOpen(false)}>
							Cancel
						</Button>
						<Button onClick={() => void handleAddBlock()} disabled={saving} sx={kronaPrimaryButtonSx}>
							Add
						</Button>
					</Box>
				</ModalDialog>
			</Modal>
		</Box>
	);
}
