'use client';

import * as React from 'react';
import { Box, Button, Dropdown, IconButton, Menu, MenuButton, Typography } from '@mui/joy';
import { Repeat } from 'lucide-react';
import {
	ROUTINE_WEEKDAY_LABELS,
	normalizeRoutineRepeatDays,
	toggleRoutineRepeatDay,
} from '@/lib/routine';
import { kronaMenuSx, kronaPrimaryButtonSx } from '@/lib/kronaStyles';

type RoutineRepeatDaysPickerProps = {
	repeatDays: number[] | undefined;
	anchorDay: number;
	onRepeatDaysChange: (days: number[]) => void;
};

export default function RoutineRepeatDaysPicker({
	repeatDays,
	anchorDay,
	onRepeatDaysChange,
}: RoutineRepeatDaysPickerProps) {
	const [open, setOpen] = React.useState(false);
	const selected = normalizeRoutineRepeatDays(repeatDays, anchorDay);

	return (
		<Dropdown open={open} onOpenChange={(_, isOpen) => setOpen(isOpen)}>
			<MenuButton
				slots={{ root: IconButton }}
				aria-label="Choose repeat days"
				sx={{
					color: selected.length > 1 ? 'rgba(129, 140, 248, 0.95)' : 'rgba(255,255,255,0.45)',
					borderRadius: '8px',
					flexShrink: 0,
					'&:hover': {
						bgcolor: 'rgba(255,255,255,0.08)',
						color: 'rgba(255,255,255,0.85)',
					},
				}}
			>
				<Repeat size={16} />
			</MenuButton>
			<Menu
				placement="bottom-end"
				sx={{
					...kronaMenuSx,
					p: 1.25,
					minWidth: 220,
				}}
			>
				<Typography
					level="body-xs"
					sx={{ color: 'var(--krona-text-muted)', mb: 1, px: 0.25 }}
				>
					Repeat on
				</Typography>
				<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mb: 1 }}>
					{ROUTINE_WEEKDAY_LABELS.map((label, day) => {
						const on = selected.includes(day);
						return (
							<Button
								key={label}
								size="sm"
								variant={on ? 'solid' : 'outlined'}
								onClick={() => {
									onRepeatDaysChange(
										toggleRoutineRepeatDay(repeatDays, day, anchorDay),
									);
								}}
								sx={{
									borderRadius: '999px',
									minWidth: 52,
									px: 1.25,
									fontWeight: 600,
									fontSize: 12,
									...(on
										? { ...kronaPrimaryButtonSx, border: 'none', minHeight: 32, height: 32 }
										: {
												borderColor: 'var(--krona-surface-border)',
												color: 'var(--krona-text)',
												bgcolor: 'transparent',
												minHeight: 32,
												height: 32,
											}),
								}}
							>
								{label}
							</Button>
						);
					})}
				</Box>
				<Button
					size="sm"
					fullWidth
					onClick={() => setOpen(false)}
					sx={{ ...kronaPrimaryButtonSx, minHeight: 34, height: 34 }}
				>
					Done
				</Button>
			</Menu>
		</Dropdown>
	);
}
