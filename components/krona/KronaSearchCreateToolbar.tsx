'use client';

import * as React from 'react';
import { Box, Button, IconButton, Input, Tooltip } from '@mui/joy';
import type { SxProps } from '@mui/joy/styles/types';
import { Plus, Search } from 'lucide-react';
import {
	kronaPrimaryIconButtonSx,
	kronaSearchToolbarButtonSx,
	kronaSearchToolbarInputSx,
	kronaToolbarRowSx,
} from '@/lib/kronaStyles';

export type KronaSearchCreateToolbarProps = {
	searchPlaceholder: string;
	searchValue: string;
	onSearchChange: (value: string) => void;
	createLabel?: string;
	/** Icon-only create button (Notes-style) instead of labeled button. */
	createIconOnly?: boolean;
	/** When omitted, only search (+ optional endSlot) is shown. */
	onCreate?: () => void;
	endSlot?: React.ReactNode;
	sx?: SxProps;
};

/** Search on the left, primary “Create New” action beside it — shared across Tasks & Projects. */
export default function KronaSearchCreateToolbar({
	searchPlaceholder,
	searchValue,
	onSearchChange,
	createLabel = 'Create New',
	createIconOnly = false,
	onCreate,
	endSlot,
	sx,
}: KronaSearchCreateToolbarProps) {
	return (
		<Box
			sx={
				sx
					? ([kronaToolbarRowSx, sx] as SxProps)
					: kronaToolbarRowSx
			}
		>
			<Input
				startDecorator={<Search size={16} aria-hidden />}
				placeholder={searchPlaceholder}
				slotProps={{
					input: {
						placeholder: searchPlaceholder,
						'aria-label': searchPlaceholder,
					},
				}}
				value={searchValue}
				onChange={(e) => onSearchChange(e.target.value)}
				sx={kronaSearchToolbarInputSx}
			/>
			{onCreate ? (
				createIconOnly ? (
					<Tooltip title={createLabel}>
						<IconButton
							aria-label={createLabel}
							onClick={onCreate}
							sx={kronaPrimaryIconButtonSx}
						>
							<Plus size={16} />
						</IconButton>
					</Tooltip>
				) : (
					<Button
						startDecorator={<Plus size={16} aria-hidden />}
						onClick={onCreate}
						sx={kronaSearchToolbarButtonSx}
					>
						{createLabel}
					</Button>
				)
			) : null}
			{endSlot ? <Box sx={{ flexShrink: 0 }}>{endSlot}</Box> : null}
		</Box>
	);
}
