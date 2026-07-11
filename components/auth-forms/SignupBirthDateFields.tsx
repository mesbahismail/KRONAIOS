'use client';

import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

const MONTHS = [
	{ value: 1, label: 'January' },
	{ value: 2, label: 'February' },
	{ value: 3, label: 'March' },
	{ value: 4, label: 'April' },
	{ value: 5, label: 'May' },
	{ value: 6, label: 'June' },
	{ value: 7, label: 'July' },
	{ value: 8, label: 'August' },
	{ value: 9, label: 'September' },
	{ value: 10, label: 'October' },
	{ value: 11, label: 'November' },
	{ value: 12, label: 'December' },
] as const;

function daysInMonth(month: number, year: number): number {
	if (!month) return 31;
	const y = year >= 1000 ? year : 2000;
	return new Date(Date.UTC(y, month, 0)).getUTCDate();
}

function isValidYmd(year: number, month: number, day: number): boolean {
	if (month < 1 || month > 12 || day < 1 || day > 31) return false;
	if (year < 1900 || year > new Date().getFullYear()) return false;
	const date = new Date(Date.UTC(year, month - 1, day));
	return (
		date.getUTCFullYear() === year &&
		date.getUTCMonth() === month - 1 &&
		date.getUTCDate() === day
	);
}

function parseIso(value: string): { month: string; day: string; year: string } {
	const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
	if (!match) return { month: '', day: '', year: '' };
	return {
		year: match[1],
		month: String(Number(match[2])),
		day: String(Number(match[3])),
	};
}

function toIso(month: string, day: string, year: string): string {
	const m = Number(month);
	const d = Number(day);
	const y = Number(year);
	if (!month || !day || year.length !== 4) return '';
	if (!isValidYmd(y, m, d)) return '';
	return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

type SignupBirthDateFieldsProps = {
	value: string;
	onChange: (value: string) => void;
	disabled?: boolean;
	id?: string;
	name?: string;
	required?: boolean;
};

const fieldShell =
	'relative flex h-12 items-center rounded-md border border-[color-mix(in_srgb,var(--km-text)_28%,transparent)] bg-transparent transition-[border-color,box-shadow] focus-within:border-[var(--krona-accent)] focus-within:shadow-[inset_0_-2px_0_0_var(--krona-accent)]';

const floatingLabel =
	'pointer-events-none absolute -top-2 left-2.5 z-10 bg-[var(--km-surface)] px-1 text-[11px] leading-none text-[var(--km-text-muted)]';

const selectClass =
	'h-full w-full appearance-none bg-transparent py-2 pl-3 pr-8 text-sm text-[var(--km-text)] outline-none disabled:cursor-not-allowed disabled:opacity-50';

const yearClass =
	'h-full w-full bg-transparent px-3 py-2 text-sm text-[var(--km-text)] outline-none placeholder:text-[var(--km-text-muted)] disabled:cursor-not-allowed disabled:opacity-50';

export default function SignupBirthDateFields({
	value,
	onChange,
	disabled = false,
	id = 'birth_date',
	name = 'birth_date',
	required = false,
}: SignupBirthDateFieldsProps) {
	const initial = React.useMemo(() => parseIso(value), [value]);
	const [month, setMonth] = React.useState(initial.month);
	const [day, setDay] = React.useState(initial.day);
	const [year, setYear] = React.useState(initial.year);

	React.useEffect(() => {
		const next = parseIso(value);
		setMonth(next.month);
		setDay(next.day);
		setYear(next.year);
	}, [value]);

	const maxDay = daysInMonth(Number(month) || 0, Number(year) || 0);
	const dayOptions = React.useMemo(
		() => Array.from({ length: maxDay }, (_, i) => i + 1),
		[maxDay],
	);

	const emit = React.useCallback(
		(nextMonth: string, nextDay: string, nextYear: string) => {
			onChange(toIso(nextMonth, nextDay, nextYear));
		},
		[onChange],
	);

	React.useEffect(() => {
		if (day && Number(day) > maxDay) {
			const next = String(maxDay);
			setDay(next);
			emit(month, next, year);
		}
	}, [day, maxDay, month, year, emit]);

	return (
		<div
			className="grid grid-cols-[minmax(0,1.35fr)_minmax(0,0.85fr)_minmax(0,0.95fr)] gap-2"
			role="group"
			aria-labelledby={`${id}-label`}
		>
			<span id={`${id}-label`} className="sr-only">
				Birth date
			</span>

			<div className={cn(fieldShell)}>
				<label htmlFor={`${id}-month`} className={floatingLabel}>
					Month
				</label>
				<select
					id={`${id}-month`}
					disabled={disabled}
					value={month}
					aria-label="Month"
					onChange={(e) => {
						const next = e.target.value;
						setMonth(next);
						emit(next, day, year);
					}}
					className={selectClass}
					required={required}
				>
					<option value="" disabled hidden />
					{MONTHS.map((m) => (
						<option key={m.value} value={m.value}>
							{m.label}
						</option>
					))}
				</select>
				<ChevronDown
					size={16}
					aria-hidden
					className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--km-text-muted)]"
				/>
			</div>

			<div className={cn(fieldShell)}>
				<label htmlFor={`${id}-day`} className={floatingLabel}>
					Day
				</label>
				<select
					id={`${id}-day`}
					disabled={disabled}
					value={day}
					aria-label="Day"
					onChange={(e) => {
						const next = e.target.value;
						setDay(next);
						emit(month, next, year);
					}}
					className={selectClass}
					required={required}
				>
					<option value="" disabled hidden />
					{dayOptions.map((d) => (
						<option key={d} value={d}>
							{d}
						</option>
					))}
				</select>
				<ChevronDown
					size={16}
					aria-hidden
					className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--km-text-muted)]"
				/>
			</div>

			<div className={cn(fieldShell)}>
				<input
					id={`${id}-year`}
					type="text"
					inputMode="numeric"
					autoComplete="bday-year"
					disabled={disabled}
					placeholder="Year"
					aria-label="Year"
					maxLength={4}
					value={year}
					required={required}
					onChange={(e) => {
						const next = e.target.value.replace(/\D/g, '').slice(0, 4);
						setYear(next);
						emit(month, day, next);
					}}
					className={yearClass}
				/>
			</div>

			<input type="hidden" name={name} value={value} />
		</div>
	);
}
