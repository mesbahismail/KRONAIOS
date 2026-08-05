'use client';

import * as React from 'react';
import { Box, IconButton, Input, Menu } from '@mui/joy';
import type { SxProps } from '@mui/joy/styles/types';
import dayjs from 'dayjs';
import { Calendar as CalendarIcon, X } from 'lucide-react';
import KronaCalendar from '@/components/krona/KronaCalendar';
import { kronaAccentColorMix } from '@/lib/kronaAccent';
import { kronaCalendarPopoverSx } from '@/lib/kronaCalendarStyles';
import { kronaSearchInputSx } from '@/lib/kronaStyles';

export type KronaDatePickerButtonProps = {
	value: string;
	onChange: (value: string) => void;
	placeholder?: string;
	width?: string | number | Record<string, string | number>;
	'aria-label'?: string;
	clearable?: boolean;
};

export function parseKronaDateValue(value: string): Date | undefined {
	if (!value) return undefined;
	const parsed = dayjs(value, 'YYYY-MM-DD', true);
	return parsed.isValid() ? parsed.toDate() : undefined;
}

export function formatKronaDateValue(date: Date): string {
	return dayjs(date).format('YYYY-MM-DD');
}

function formatKronaDateLabel(value: string): string {
	const parsed = parseKronaDateValue(value);
	if (!parsed) return '';
	return dayjs(parsed).format('DD/MM/YY');
}

export default function KronaDatePickerButton({
	value,
	onChange,
	placeholder = 'Select date',
	width = { xs: '100%', md: '125px' },
	'aria-label': ariaLabel = 'Select date',
	clearable = true,
}: KronaDatePickerButtonProps) {
	const selected = parseKronaDateValue(value);
	const hasDate = Boolean(selected);
	const [open, setOpen] = React.useState(false);
	const anchorRef = React.useRef<HTMLDivElement>(null);
	const [anchorEl, setAnchorEl] = React.useState<HTMLDivElement | null>(null);

	const setAnchorNode = React.useCallback((node: HTMLDivElement | null) => {
		anchorRef.current = node;
		setAnchorEl(node);
	}, []);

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
		onChange(formatKronaDateValue(date));
		setOpen(false);
	};

	const openCalendar = (event: React.MouseEvent) => {
		event.preventDefault();
		event.stopPropagation();
		setOpen((prev) => !prev);
	};

	const clearDate = (event: React.MouseEvent) => {
		event.preventDefault();
		event.stopPropagation();
		onChange('');
		setOpen(false);
	};

	const fieldLabel = hasDate ? formatKronaDateLabel(value) : '';
	const iconColor = hasDate ? 'var(--krona-text)' : 'var(--krona-text-64)';

	const fieldSx: SxProps = {
		...kronaSearchInputSx,
		width,
		flexShrink: 0,
		color: 'var(--krona-text)',
		cursor: 'pointer',
		'& input': {
			color: 'var(--krona-text)',
			cursor: 'pointer',
		},
		'& input::placeholder': {
			color: 'var(--krona-text-64)',
		},
		...(hasDate
			? {
					borderColor: kronaAccentColorMix(55),
					bgcolor: kronaAccentColorMix(16),
				}
			: {}),
	};

	return (
		<>
			<Input
				ref={setAnchorNode}
				readOnly
				placeholder={placeholder}
				value={fieldLabel}
				aria-label={hasDate ? `Change date: ${fieldLabel}` : ariaLabel}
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
					clearable && hasDate ? (
						<IconButton
							size="sm"
							variant="plain"
							type="button"
							aria-label="Clear date"
							onClick={clearDate}
							sx={{
								minWidth: 24,
								minHeight: 24,
								width: 24,
								height: 24,
								flexShrink: 0,
								color: 'var(--krona-text-muted)',
								'&:hover': {
									bgcolor: 'var(--krona-overlay-hover)',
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
				anchorEl={anchorEl}
				open={open}
				onClose={() => setOpen(false)}
				placement="bottom-end"
				className="krona-calendar-menu"
				sx={kronaCalendarPopoverSx}
			>
				<Box
					onMouseDown={(event) => event.stopPropagation()}
					onClick={(event) => event.stopPropagation()}
				>
					<KronaCalendar mode="single" selected={selected} onSelect={handleSelect} />
				</Box>
			</Menu>
		</>
	);
}
