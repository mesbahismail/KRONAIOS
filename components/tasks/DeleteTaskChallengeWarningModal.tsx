'use client';

import * as React from 'react';
import { Box, Button, IconButton, Modal, ModalDialog, Typography } from '@mui/joy';
import { X } from 'lucide-react';
import { DAILY_CHALLENGE_TITLE } from '@/lib/challenges';
import {
	kronaDeleteButtonSx,
	kronaModalCloseButtonSx,
	kronaModalDialogSx,
	kronaSecondaryButtonSx,
} from '@/lib/kronaStyles';

type DeleteTaskChallengeWarningModalProps = {
	open: boolean;
	taskName: string;
	challengeCount?: number;
	onClose: () => void;
	onConfirm: () => void;
};

export default function DeleteTaskChallengeWarningModal({
	open,
	taskName,
	challengeCount = 1,
	onClose,
	onConfirm,
}: DeleteTaskChallengeWarningModalProps) {
	const challengeLabel =
		challengeCount === 1
			? `today's ${DAILY_CHALLENGE_TITLE.toLowerCase()}`
			: `today's ${DAILY_CHALLENGE_TITLE.toLowerCase()}s`;

	return (
		<Modal open={open} onClose={onClose}>
			<ModalDialog
				sx={{
					...kronaModalDialogSx,
					position: 'relative',
					px: { xs: '20px', sm: '24px' },
					py: '18px',
				}}
			>
				<IconButton
					size="sm"
					aria-label="Close"
					onClick={onClose}
					sx={kronaModalCloseButtonSx}
				>
					<X size={18} />
				</IconButton>
				<Typography level="h4" sx={{ mb: 1, pr: 4, color: 'var(--krona-text)' }}>
					Delete task?
				</Typography>
				<Typography
					level="body-md"
					sx={{
						mb: 2,
						color: 'var(--krona-text-muted)',
						lineHeight: 1.5,
					}}
				>
					<strong style={{ color: 'var(--krona-text)' }}>{taskName}</strong> is part of{' '}
					{challengeLabel}. Deleting it will remove it from {challengeLabel} and cannot be
					undone.
				</Typography>
				<Box sx={{ display: 'flex', gap: 1 }}>
					<Button fullWidth onClick={onClose} sx={kronaSecondaryButtonSx}>
						Cancel
					</Button>
					<Button fullWidth onClick={onConfirm} sx={kronaDeleteButtonSx}>
						Delete task
					</Button>
				</Box>
			</ModalDialog>
		</Modal>
	);
}
