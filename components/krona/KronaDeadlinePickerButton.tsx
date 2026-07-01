'use client';

import * as React from 'react';
import { Box, IconButton, Input, Menu } from '@mui/joy';
import type { SxProps } from '@mui/joy/styles/types';
import dayjs from 'dayjs';
import { Calendar as CalendarIcon, X } from 'lucide-react';
import { DayPicker } from 'react-day-picker';
import 'react-day-picker/style.css';
import { kronaMenuSx, kronaSearchInputSx } from '@/lib/kronaStyles';

type KronaDeadlinePickerButtonProps = {
	value: string;
	onChange: (value: string) => void;
	placeholder?: string;
	width?: string | number | Record<string, string | number>;
	'aria-label'?: string;
};

function parseDeadlineValue(value: string): Date | undefined {
	if (!value) return undefined;
	const parsed = dayjs(value, 'YYYY-MM-DD', true);
	return parsed.isValid() ? parsed.toDate() : undefined;
}

function formatDeadlineValue(date: Date): string {
	return dayjs(date).format('YYYY-MM-DD');
}

function formatDeadlineLabel(value: string): string {
	const parsed = parseDeadlineValue(value);
	if (!parsed) return '';
	return dayjs(parsed).format('DD/MM/YY');
}

export default function KronaDeadlinePickerButton({
	value,
	onChange,
	placeholder = 'Deadline',
	width = { xs: '100%', md: '125px' },
	'aria-label': ariaLabel = 'Set deadline',
}: KronaDeadlinePickerButtonProps) {
	const selected = parseDeadlineValue(value);
	const hasDeadline = Boolean(selected);
	const [open, setOpen] = React.useState(false);
	const anchorRef = React.useRef<HTMLDivElement>(null);

	React.useEffect(() => {
		if (!open) return;

		const onPointerDown = (event: PointerEvent) => {
			const target = event.target as Element | null;
			if (!target) return;
			if (anchorRef.current?.contains(target)) return;
			if (target.closest('[role="menu"]')) return;
			setOpen(false);
		};

		window.addEventListener('pointerdown', onPointerDown);
		return () => window.removeEventListener('pointerdown', onPointerDown);
	}, [open]);

	const handleSelect = (date: Date | undefined) => {
		if (!date) {
			onChange('');
			return;
		}
		onChange(formatDeadlineValue(date));
		setOpen(false);
	};

	const openCalendar = (event: React.MouseEvent) => {
		event.preventDefault();
		event.stopPropagation();
		setOpen((prev) => !prev);
	};

	const clearDeadline = (event: React.MouseEvent) => {
		event.preventDefault();
		event.stopPropagation();
		onChange('');
		setOpen(false);
	};

	const fieldLabel = hasDeadline ? formatDeadlineLabel(value) : '';
	const iconColor = hasDeadline
		? 'var(--krona-text)'
		: 'rgba(255,255,255,0.64)';

	const fieldSx: SxProps = {
		...kronaSearchInputSx,
		width,
		flexShrink: 0,
		color: '#fff',
		cursor: 'pointer',
		'& input': {
			color: '#fff',
			cursor: 'pointer',
		},
		'& input::placeholder': {
			color: 'rgba(255,255,255,0.64)',
		},
		...(hasDeadline
			? {
					borderColor: 'color-mix(in srgb, #534fff 55%, transparent)',
					bgcolor: 'color-mix(in srgb, #534fff 16%, transparent)',
				}
			: {}),
	};

	return (
		<>
			<Input
				ref={anchorRef}
				readOnly
				placeholder={placeholder}
				value={fieldLabel}
				aria-label={
					hasDeadline ? `Change deadline: ${fieldLabel}` : ariaLabel
				}
				aria-expanded={open}
				aria-haspopup="menu"
				onClick={openCalendar}
				onKeyDown={(event) => {
					if (event.key === 'Enter' || event.key === ' ') {
						event.preventDefault();
						setOpen((prev) => !prev);
					}
				}}
				startDecorator={
					<CalendarIcon size={16} color={iconColor} aria-hidden />
				}
				endDecorator={
					hasDeadline ? (
						<IconButton
							size="sm"
							variant="plain"
							type="button"
							aria-label="Remove deadline"
							onClick={clearDeadline}
							sx={{
								minWidth: 24,
								minHeight: 24,
								width: 24,
								height: 24,
								flexShrink: 0,
								color: 'var(--krona-text-muted)',
								'&:hover': {
									bgcolor: 'rgba(255,255,255,0.1)',
									color: 'var(--krona-text)',
								},
							}}
						>
							<X size={12} />
						</IconButton>
					) : undefined
				}
				sx={fieldSx}
			/>
			<Menu
				anchorEl={anchorRef.current}
				open={open}
				onClose={() => setOpen(false)}
				placement="bottom-end"
				sx={{
					...kronaMenuSx,
					p: 1.25,
					minWidth: 0,
				}}
			>
				<Box
					onMouseDown={(event) => event.stopPropagation()}
					onClick={(event) => event.stopPropagation()}
					sx={{
						'& .rdp-root': {
							'--rdp-accent-color': '#534fff',
							'--rdp-accent-background-color':
								'color-mix(in srgb, #534fff 24%, transparent)',
							color: 'var(--krona-text)',
						},
						'& .rdp-months': { justifyContent: 'center' },
						'& .rdp-month': { gap: 0.75 },
						'& .rdp-month_caption': {
							display: 'flex',
							justifyContent: 'center',
							alignItems: 'center',
							fontWeight: 600,
							fontSize: 13,
							mb: 0.5,
							minHeight: 28,
						},
						'& .rdp-nav': {
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'space-between',
							width: '100%',
							mb: 0.5,
						},
						'& .rdp-button_previous, & .rdp-button_next': {
							border: 'none',
							bgcolor: 'transparent',
							color: 'var(--krona-text)',
							borderRadius: '8px',
							width: 28,
							height: 28,
							cursor: 'pointer',
							'&:hover': { bgcolor: 'var(--krona-secondary-bg)' },
						},
						'& .rdp-weekdays, & .rdp-week': {
							display: 'flex',
							width: '100%',
						},
						'& .rdp-weekday': {
							flex: 1,
							textAlign: 'center',
							fontSize: 11,
							color: 'var(--krona-text-muted)',
							fontWeight: 500,
						},
						'& .rdp-day': {
							flex: 1,
							display: 'flex',
							justifyContent: 'center',
							p: 0.125,
						},
						'& .rdp-day_button': {
							border: 'none',
							borderRadius: '8px',
							width: 32,
							height: 32,
							bgcolor: 'transparent',
							color: 'var(--krona-text)',
							fontSize: 13,
							cursor: 'pointer',
							'&:hover': { bgcolor: 'var(--krona-secondary-bg)' },
						},
						'& .rdp-selected .rdp-day_button': {
							bgcolor: '#534fff',
							color: '#fff',
							'&:hover': { bgcolor: '#4338ca' },
						},
						'& .rdp-today:not(.rdp-selected) .rdp-day_button': {
							border: '1px solid color-mix(in srgb, #534fff 45%, transparent)',
						},
						'& .rdp-outside .rdp-day_button': {
							color: 'var(--krona-text-muted)',
							opacity: 0.55,
						},
					}}
				>
					<DayPicker
						mode="single"
						selected={selected}
						onSelect={handleSelect}
					/>
				</Box>
			</Menu>
		</>
	);
}
