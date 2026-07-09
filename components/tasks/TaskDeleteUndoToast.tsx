'use client';

import { Box, Button, Snackbar, Typography } from '@mui/joy';
import { Undo2 } from 'lucide-react';
import { TASK_DELETE_UNDO_MS } from '@/lib/taskDeleteCommit';

type TaskDeleteUndoToastProps = {
	open: boolean;
	onClose: (event: React.SyntheticEvent | Event | null, reason?: string) => void;
	onRevert: () => void;
	message?: string;
	bottomOffset?: number | string;
};

export default function TaskDeleteUndoToast({
	open,
	onClose,
	onRevert,
	message = 'Task deleted',
	bottomOffset = 24,
}: TaskDeleteUndoToastProps) {
	return (
		<Snackbar
			open={open}
			autoHideDuration={TASK_DELETE_UNDO_MS}
			onClose={onClose}
			anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
			sx={{
				bottom: `${bottomOffset}px !important`,
				'& .MuiSnackbar-root': {
					backgroundColor: 'transparent',
				},
			}}
			slotProps={{
				root: {
					sx: {
						backgroundColor: 'transparent',
						border: 'none',
						boxShadow: 'none',
					},
				},
			}}
		>
			<Box
				sx={{
					display: 'flex',
					alignItems: 'center',
					gap: 2,
					px: 3,
					py: 1.5,
					background: 'rgba(255, 255, 255, 0.24)',
					backdropFilter: 'blur(16px)',
					WebkitBackdropFilter: 'blur(16px)',
					borderRadius: '100px',
					border: '1px solid rgba(255, 255, 255, 0.48)',
					color: '#fff',
				}}
			>
				<Typography level="body-md" sx={{ color: '#fff', fontWeight: 500 }}>
					{message}
				</Typography>
				<Button
					variant="plain"
					size="sm"
					startDecorator={<Undo2 size={16} />}
					onClick={onRevert}
					sx={{
						color: '#fff',
						minHeight: '32px',
						px: 2,
						borderRadius: '100px',
						fontWeight: 500,
						textTransform: 'none',
						'&:hover': {
							bgcolor: 'rgba(255, 255, 255, 0.12)',
						},
					}}
				>
					Revert
				</Button>
			</Box>
		</Snackbar>
	);
}
