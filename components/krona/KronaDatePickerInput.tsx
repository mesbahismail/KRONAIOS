'use client';

import * as React from 'react';
import dayjs from 'dayjs';
import { Calendar as CalendarIcon } from 'lucide-react';
import KronaCalendar from '@/components/krona/KronaCalendar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from '@/components/ui/popover';
import {
	formatKronaDateValue,
	parseKronaDateValue,
} from '@/components/krona/KronaDatePickerButton';
import { kronaCalendarPopoverClassName } from '@/lib/kronaCalendarStyles';
import { cn } from '@/lib/utils';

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
	placeholder = 'Select date',
	disabled = false,
	required = false,
	className,
}: KronaDatePickerInputProps) {
	const [open, setOpen] = React.useState(false);
	const selected = parseKronaDateValue(value);
	const label = selected ? dayjs(selected).format('DD/MM/YYYY') : '';

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger asChild>
				<Button
					type="button"
					id={id}
					variant="outline"
					disabled={disabled}
					className={cn(
						'h-10 w-full justify-start gap-2 border-[color-mix(in_srgb,var(--krona-accent)_36%,transparent)] bg-transparent px-3 font-normal text-[var(--krona-text)] hover:bg-[color-mix(in_srgb,var(--krona-accent)_10%,transparent)]',
						!value && 'text-[var(--krona-text-muted)]',
						className,
					)}
				>
					<CalendarIcon size={16} className="text-[var(--krona-accent)]" aria-hidden />
					{label || placeholder}
				</Button>
			</PopoverTrigger>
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
							return;
						}
						onChange(formatKronaDateValue(date));
						setOpen(false);
					}}
				/>
			</PopoverContent>
			{name ? (
				<Input type="hidden" name={name} value={value} required={required} readOnly />
			) : null}
		</Popover>
	);
}
