'use client';

import * as React from 'react';
import {
	Box,
	Button,
	IconButton,
	Input,
	Modal,
	Sheet,
	Typography,
} from '@mui/joy';
import { Plus, Trash2, X } from 'lucide-react';
import {
	formatRoutineDuration,
	formatTime12h,
	midpointTime,
	minutesToTime,
	routineActivityEmoji,
	routineSegmentDurationMinutes,
	timeToMinutes,
	type RoutineItem,
} from '@/lib/routine';
import { kronaPrimaryButtonSx } from '@/lib/kronaStyles';

function sortRoutine(items: RoutineItem[]): RoutineItem[] {
	return [...items].sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time));
}

function RoutineEventBlock({
	item,
	durationLabel,
	onTimeChange,
	onActivityChange,
	onDelete,
}: {
	item: RoutineItem;
	durationLabel: string;
	onTimeChange: (value: string) => void;
	onActivityChange: (value: string) => void;
	onDelete: () => void;
}) {
	return (
		<Box
			sx={{
				display: 'flex',
				alignItems: 'center',
				gap: 1.5,
				px: 1.75,
				py: 1.5,
				borderRadius: '14px',
				background: 'var(--krona-accent-gradient)',
				boxShadow: 'var(--krona-accent-shadow)',
				minHeight: 72,
			}}
		>
			<Box
				sx={{
					width: 40,
					height: 40,
					borderRadius: '12px',
					bgcolor: 'rgba(255,255,255,0.18)',
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					fontSize: 22,
					lineHeight: 1,
					flexShrink: 0,
				}}
				aria-hidden
			>
				{routineActivityEmoji(item.activity)}
			</Box>

			<Box sx={{ flex: 1, minWidth: 0 }}>
				<Input
					value={item.activity}
					onChange={(e) => onActivityChange(e.target.value)}
					placeholder="Activity name"
					variant="plain"
					sx={{
						'--Input-focusedThickness': '0px',
						'--Input-radius': '8px',
						px: 0,
						py: 0,
						minHeight: 28,
						fontSize: 15,
						fontWeight: 700,
						fontFamily: 'Poppins, sans-serif',
						color: '#fff',
						bgcolor: 'transparent',
						'& input': {
							color: '#fff',
							fontWeight: 700,
							'&::placeholder': { color: 'rgba(255,255,255,0.55)' },
						},
					}}
				/>
				<Typography
					level="body-xs"
					sx={{
						color: 'rgba(255,255,255,0.82)',
						fontWeight: 500,
						mt: 0.25,
						pl: 0.25,
					}}
				>
					{durationLabel}
				</Typography>
			</Box>

			<Box
				sx={{
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'flex-end',
					gap: 0.5,
					flexShrink: 0,
				}}
			>
				<Input
					type="time"
					value={item.time}
					onChange={(e) => onTimeChange(e.target.value)}
					variant="plain"
					sx={{
						'--Input-focusedThickness': '0px',
						minWidth: 108,
						p: 0,
						bgcolor: 'transparent',
						'& input': {
							color: '#fff',
							fontWeight: 700,
							fontSize: 17,
							fontFamily: 'Poppins, sans-serif',
							textAlign: 'right',
							p: 0,
							cursor: 'pointer',
						},
						'& input::-webkit-calendar-picker-indicator': {
							filter: 'invert(1)',
							opacity: 0.85,
							cursor: 'pointer',
						},
					}}
				/>
				<Typography
					level="body-xs"
					sx={{ color: 'rgba(255,255,255,0.72)', fontWeight: 500, pr: 0.25 }}
				>
					{formatTime12h(item.time)}
				</Typography>
			</Box>

			<IconButton
				size="sm"
				variant="plain"
				aria-label="Remove activity"
				onClick={onDelete}
				sx={{
					color: 'rgba(255,255,255,0.85)',
					flexShrink: 0,
					'&:hover': { bgcolor: 'rgba(255,255,255,0.12)' },
				}}
			>
				<Trash2 size={16} />
			</IconButton>
		</Box>
	);
}

function AddEventBlock({ time, onClick }: { time: string; onClick: () => void }) {
	return (
		<Box
			component="button"
			type="button"
			onClick={onClick}
			sx={{
				display: 'flex',
				alignItems: 'center',
				gap: 1.5,
				width: '100%',
				px: 1.75,
				py: 1.35,
				borderRadius: '14px',
				border: '1px solid var(--krona-surface-border)',
				bgcolor: 'var(--krona-widget-bg)',
				color: 'var(--krona-text)',
				cursor: 'pointer',
				textAlign: 'left',
				transition: 'background-color 0.2s ease, border-color 0.2s ease',
				'&:hover': {
					bgcolor: 'var(--krona-widget-list-item-hover)',
					borderColor: 'var(--krona-widget-border-hover)',
				},
			}}
		>
			<Box
				sx={{
					width: 36,
					height: 36,
					borderRadius: '10px',
					border: '1px dashed var(--krona-surface-border)',
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					color: 'var(--krona-text-muted)',
					flexShrink: 0,
				}}
			>
				<Plus size={18} strokeWidth={2.25} />
			</Box>
			<Typography
				level="title-sm"
				sx={{
					flex: 1,
					color: 'var(--krona-text-muted)',
					fontWeight: 600,
					fontFamily: 'Poppins, sans-serif',
				}}
			>
				Add event
			</Typography>
			<Typography
				level="title-md"
				sx={{
					color: 'var(--krona-text)',
					fontWeight: 700,
					fontFamily: 'Poppins, sans-serif',
					flexShrink: 0,
				}}
			>
				{formatTime12h(time)}
			</Typography>
		</Box>
	);
}

export default function EditRoutineModal({
	open,
	onClose,
	routine,
	setRoutine,
}: {
	open: boolean;
	onClose: () => void;
	routine: RoutineItem[];
	setRoutine: (items: RoutineItem[]) => void;
}) {
	const [localRoutine, setLocalRoutine] = React.useState<RoutineItem[]>([]);
	const [error, setError] = React.useState('');

	React.useEffect(() => {
		if (!open) return;
		setLocalRoutine(sortRoutine([...routine]));
		setError('');
	}, [open, routine]);

	const sortedRoutine = React.useMemo(
		() => sortRoutine(localRoutine),
		[localRoutine],
	);

	const handleChange = (
		sortedIndex: number,
		key: 'time' | 'activity',
		value: string,
	) => {
		const target = sortedRoutine[sortedIndex];
		setLocalRoutine((prev) =>
			sortRoutine(
				prev.map((item) =>
					item === target ? { ...item, [key]: value } : item,
				),
			),
		);
	};

	const handleInsertAt = (index: number, time: string) => {
		setLocalRoutine((prev) =>
			sortRoutine([
				...prev.slice(0, index),
				{ time, activity: 'New activity' },
				...prev.slice(index),
			]),
		);
	};

	const handleDelete = (sortedIndex: number) => {
		const target = sortedRoutine[sortedIndex];
		setLocalRoutine((prev) => prev.filter((item) => item !== target));
	};

	const handleSave = () => {
		for (const item of localRoutine) {
			if (!item.time.match(/^\d{2}:\d{2}$/) || !item.activity.trim()) {
				setError('Enter a valid time (HH:mm) and name for every activity.');
				return;
			}
		}
		setRoutine(sortRoutine(localRoutine));
		onClose();
	};

	return (
		<Modal
			open={open}
			onClose={onClose}
			sx={{
				display: 'flex',
				alignItems: 'flex-end',
				justifyContent: 'center',
				p: 0,
			}}
			slotProps={{
				backdrop: {
					sx: {
						background: 'rgba(0,0,0,0.45)',
						backdropFilter: 'blur(4px)',
					},
				},
			}}
		>
			<Sheet
				variant="outlined"
				sx={{
					width: '100%',
					maxWidth: 560,
					height: '50vh',
					minHeight: 320,
					maxHeight: '50dvh',
					borderRadius: '24px 24px 0 0',
					border: '1px solid var(--krona-surface-border)',
					borderBottom: 'none',
					bgcolor: 'var(--krona-surface-bg)',
					backdropFilter: 'blur(24px) saturate(180%)',
					WebkitBackdropFilter: 'blur(24px) saturate(180%)',
					display: 'flex',
					flexDirection: 'column',
					overflow: 'hidden',
					boxShadow: 'none',
					'@media (min-width: 900px)': {
						borderRadius: '24px',
						borderBottom: '1px solid var(--krona-surface-border)',
						mb: '25vh',
						maxHeight: 'min(50vh, 520px)',
					},
				}}
			>
				<Box
					sx={{
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'space-between',
						px: 2.5,
						pt: 2,
						pb: 1.5,
						flexShrink: 0,
						borderBottom: '1px solid var(--krona-surface-border)',
					}}
				>
					<Typography
						level="h4"
						sx={{
							fontFamily: 'Poppins, sans-serif',
							fontWeight: 700,
							color: 'var(--krona-text)',
						}}
					>
						Edit Routine
					</Typography>
					<IconButton
						size="sm"
						variant="plain"
						aria-label="Close"
						onClick={onClose}
						sx={{ color: 'var(--krona-text-muted)' }}
					>
						<X size={20} />
					</IconButton>
				</Box>

				<Box
					sx={{
						flex: 1,
						minHeight: 0,
						overflowY: 'auto',
						px: 2,
						py: 2,
						display: 'flex',
						flexDirection: 'column',
						gap: 1.25,
					}}
				>
					{sortedRoutine.length === 0 ? (
						<AddEventBlock
							time="09:00"
							onClick={() => handleInsertAt(0, '09:00')}
						/>
					) : (
						sortedRoutine.map((item, idx) => {
							const next = sortedRoutine[idx + 1];
							const durationLabel = formatRoutineDuration(
								routineSegmentDurationMinutes(item, next),
							);
							const insertTime = next
								? midpointTime(item.time, next.time)
								: minutesToTime(timeToMinutes(item.time) + 30);

							return (
								<React.Fragment key={`${item.time}-${item.activity}-${idx}`}>
									<RoutineEventBlock
										item={item}
										durationLabel={durationLabel}
										onTimeChange={(value) => handleChange(idx, 'time', value)}
										onActivityChange={(value) =>
											handleChange(idx, 'activity', value)
										}
										onDelete={() => handleDelete(idx)}
									/>
									<AddEventBlock
										time={insertTime}
										onClick={() => handleInsertAt(idx + 1, insertTime)}
									/>
								</React.Fragment>
							);
						})
					)}

					{error ? (
						<Typography level="body-sm" sx={{ color: '#f87171', px: 0.5 }}>
							{error}
						</Typography>
					) : null}
				</Box>

				<Box
					sx={{
						display: 'flex',
						gap: 1.25,
						px: 2.5,
						py: 2,
						flexShrink: 0,
						borderTop: '1px solid var(--krona-surface-border)',
					}}
				>
					<Button
						variant="outlined"
						color="neutral"
						onClick={onClose}
						sx={{
							flex: 1,
							borderRadius: '12px',
							height: 48,
							borderColor: 'var(--krona-surface-border)',
							color: 'var(--krona-text)',
							fontWeight: 600,
							'&:hover': { bgcolor: 'var(--krona-secondary-bg)' },
						}}
					>
						Cancel
					</Button>
					<Button onClick={handleSave} sx={{ ...kronaPrimaryButtonSx, flex: 1, height: 48 }}>
						Save routine
					</Button>
				</Box>
			</Sheet>
		</Modal>
	);
}
