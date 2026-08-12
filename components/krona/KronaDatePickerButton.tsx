'use client';

import * as React from 'react';
import { Box, IconButton, Input } from '@mui/joy';
import type { SxProps } from '@mui/joy/styles/types';
import dayjs from 'dayjs';
import { Calendar as CalendarIcon, X } from 'lucide-react';
import KronaCalendar from '@/components/krona/KronaCalendar';
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from '@/components/ui/popover';
import { kronaAccentColorMix } from '@/lib/kronaAccent';
import { kronaCalendarPopoverClassName } from '@/lib/kronaCalendarStyles';
import {
	KRONA_DROPDOWN_POPOVER_Z_INDEX,
	kronaSearchInputSx,
} from '@/lib/kronaStyles';
import { cn } from '@/lib/utils';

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

	const handleSelect = (date: Date | undefined) => {
		if (!date) {
			onChange('');
			return;
		}
		onChange(formatKronaDateValue(date));
		setOpen(false);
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
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger asChild>
				<Box
					sx={{
						width,
						display: 'inline-flex',
						flexShrink: 0,
						cursor: 'pointer',
					}}
				>
					<Input
						readOnly
						placeholder={placeholder}
						value={fieldLabel}
						aria-label={hasDate ? `Change date: ${fieldLabel}` : ariaLabel}
						aria-expanded={open}
						aria-haspopup="dialog"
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
						sx={{ ...fieldSx, width: '100%' }}
					/>
				</Box>
			</PopoverTrigger>
			<PopoverContent
				align="end"
				side="bottom"
				sideOffset={8}
				collisionPadding={16}
				avoidCollisions
				className={cn(
					kronaCalendarPopoverClassName,
					'w-auto border p-0 shadow-none',
				)}
				style={{ zIndex: KRONA_DROPDOWN_POPOVER_Z_INDEX }}
				onOpenAutoFocus={(event) => event.preventDefault()}
			>
				<Box
					onMouseDown={(event) => event.stopPropagation()}
					onClick={(event) => event.stopPropagation()}
					sx={{ p: 3 }}
				>
					<KronaCalendar
						mode="single"
						selected={selected}
						onSelect={handleSelect}
					/>
				</Box>
			</PopoverContent>
		</Popover>
	);
}
