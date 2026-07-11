'use client';

import * as React from 'react';
import dayjs from 'dayjs';
import { Calendar as CalendarIcon } from 'lucide-react';
import KronaCalendar from '@/components/krona/KronaCalendar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
	Popover,
	PopoverAnchor,
	PopoverContent,
	PopoverTrigger,
} from '@/components/ui/popover';
import {
	formatKronaDateValue,
	parseKronaDateValue,
} from '@/components/krona/KronaDatePickerButton';
import { kronaCalendarPopoverClassName } from '@/lib/kronaCalendarStyles';
import { parseBirthDateInput } from '@/lib/profileBirthday';
import { cn } from '@/lib/utils';

const DISPLAY_FORMAT = 'DD/MM/YYYY';

function isoToDisplay(value: string): string {
	const selected = parseKronaDateValue(value);
	return selected ? dayjs(selected).format(DISPLAY_FORMAT) : '';
}

type KronaDatePickerInputProps = {
	value: string;
	onChange: (value: string) => void;
	id?: string;
	name?: string;
	placeholder?: string;
	disabled?: boolean;
	required?: boolean;
	className?: string;
};

export default function KronaDatePickerInput({
	value,
	onChange,
	id,
	name,
	placeholder = 'DD/MM/YYYY',
	disabled = false,
	required = false,
	className,
}: KronaDatePickerInputProps) {
	const [open, setOpen] = React.useState(false);
	const [draft, setDraft] = React.useState(() => isoToDisplay(value));
	const selected = parseKronaDateValue(value);

	React.useEffect(() => {
		setDraft(isoToDisplay(value));
	}, [value]);

	const commitDraft = React.useCallback(
		(raw: string) => {
			const trimmed = raw.trim();
			if (!trimmed) {
				onChange('');
				setDraft('');
				return;
			}
			const iso = parseBirthDateInput(trimmed);
			if (iso) {
				onChange(iso);
				setDraft(isoToDisplay(iso));
				return;
			}
			// Invalid typing — keep draft visible but restore committed value on blur.
			setDraft(isoToDisplay(value));
		},
		[onChange, value],
	);

	const handleTextChange = (next: string) => {
		setDraft(next);
		const trimmed = next.trim();
		if (!trimmed) {
			onChange('');
			return;
		}
		// Commit as soon as a full valid date is typed.
		if (/^\d{1,2}[\/.-]\d{1,2}[\/.-]\d{4}$/.test(trimmed)) {
			const iso = parseBirthDateInput(trimmed);
			if (iso) onChange(iso);
		}
	};

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverAnchor asChild>
				<div className={cn('relative w-full', className)}>
					<PopoverTrigger asChild>
						<Button
							type="button"
							variant="ghost"
							disabled={disabled}
							aria-label="Open calendar"
							className="absolute left-1 top-1/2 z-10 h-8 w-8 -translate-y-1/2 p-0 text-[var(--krona-accent)] hover:bg-[color-mix(in_srgb,var(--krona-accent)_10%,transparent)]"
						>
							<CalendarIcon size={16} aria-hidden />
						</Button>
					</PopoverTrigger>
					<Input
						id={id}
						type="text"
						inputMode="numeric"
						autoComplete="bday"
						disabled={disabled}
						required={required && !value}
						placeholder={placeholder}
						value={draft}
						onChange={(e) => handleTextChange(e.target.value)}
						onBlur={() => commitDraft(draft)}
						onKeyDown={(e) => {
							if (e.key === 'Enter') {
								e.preventDefault();
								commitDraft(draft);
							}
						}}
						className={cn(
							'h-10 border-[color-mix(in_srgb,var(--krona-accent)_36%,transparent)] bg-transparent pl-10 text-[var(--krona-text)] placeholder:text-[var(--krona-text-muted)] focus-visible:border-[color-mix(in_srgb,var(--krona-accent)_55%,transparent)]',
						)}
					/>
					{name ? (
						<input type="hidden" name={name} value={value} required={required} />
					) : null}
				</div>
			</PopoverAnchor>
			<PopoverContent
				align="start"
				className={cn(kronaCalendarPopoverClassName, 'w-auto border p-0')}
			>
				<KronaCalendar
					mode="single"
					selected={selected}
					onSelect={(date) => {
						if (!date) {
							onChange('');
							setDraft('');
							return;
						}
						const iso = formatKronaDateValue(date);
						onChange(iso);
						setDraft(isoToDisplay(iso));
						setOpen(false);
					}}
				/>
			</PopoverContent>
		</Popover>
	);
}
