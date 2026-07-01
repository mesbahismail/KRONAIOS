'use client';

import * as React from 'react';
import { IconButton, Tooltip } from '@mui/joy';
import { ListChecks } from 'lucide-react';
import { insertTodoListGroup } from '@/lib/notes';
import { kronaSecondaryIconButtonSx } from '@/lib/kronaStyles';

type NoteTodoListButtonProps = {
	body: string;
	onBodyChange: (next: string) => void;
};

export default function NoteTodoListButton({
	body,
	onBodyChange,
}: NoteTodoListButtonProps) {
	return (
		<Tooltip title="Add to-do list">
			<IconButton
				size="sm"
				aria-label="Add to-do list"
				onClick={() => onBodyChange(insertTodoListGroup(body))}
				sx={kronaSecondaryIconButtonSx}
			>
				<ListChecks size={16} />
			</IconButton>
		</Tooltip>
	);
}
