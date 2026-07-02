'use client';

import * as React from 'react';
import {
	Box,
	Button,
	Checkbox,
	FormControl,
	FormHelperText,
	FormLabel,
	IconButton,
	Input,
	Modal,
	ModalDialog,
	Typography,
} from '@mui/joy';
import { X } from 'lucide-react';
import dayjs from 'dayjs';
import KronaDatePickerButton from '@/components/krona/KronaDatePickerButton';
import { kronaPlaceholders } from '@/lib/kronaPlaceholders';
import {
	kronaInputSx,
	kronaModalCloseButtonSx,
	kronaModalDialogSx,
	kronaPrimaryButtonSx,
} from '@/lib/kronaStyles';

export type NewProjectInput = {
	name: string;
	deadline: Date | null;
	reminder: boolean;
};

type NewProjectModalProps = {
	open: boolean;
	onClose: () => void;
	onSubmit: (input: NewProjectInput) => void | Promise<void>;
	submitting?: boolean;
	submitLabel?: string;
};

export default function NewProjectModal({
	open,
	onClose,
	onSubmit,
	submitting = false,
	submitLabel = 'Create project',
}: NewProjectModalProps) {
	const [name, setName] = React.useState('');
	const [deadline, setDeadline] = React.useState<Date | null>(null);
	const [reminder, setReminder] = React.useState(false);
	const [nameError, setNameError] = React.useState('');

	React.useEffect(() => {
		if (!open) return;
		setName('');
		setDeadline(null);
		setReminder(false);
		setNameError('');
	}, [open]);

	const handleSubmit = () => {
		const trimmed = name.trim();
		if (!trimmed) {
			setNameError('Project name is required.');
			return;
		}
		setNameError('');
		void onSubmit({ name: trimmed, deadline, reminder });
	};

	const handleClose = () => {
		if (submitting) return;
		onClose();
	};

	return (
		<Modal open={open} onClose={handleClose}>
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
					onClick={handleClose}
					sx={kronaModalCloseButtonSx}
				>
					<X size={18} />
				</IconButton>
				<Typography
					level="h4"
					sx={{ mb: 1.5, pr: 4, color: 'var(--krona-text)' }}
				>
					New project
				</Typography>
				<FormControl sx={{ mb: 1.25 }} error={Boolean(nameError)}>
					<FormLabel sx={{ color: 'var(--krona-text)' }}>Project name</FormLabel>
					<Input
						placeholder={kronaPlaceholders.projects.name}
						value={name}
						onChange={(e) => {
							setName(e.target.value);
							if (nameError) setNameError('');
						}}
						onKeyDown={(e) => {
							if (e.key === 'Enter') handleSubmit();
						}}
						autoFocus
						sx={kronaInputSx}
					/>
					{nameError ? <FormHelperText>{nameError}</FormHelperText> : null}
				</FormControl>
				<FormControl sx={{ mb: 1.25 }}>
					<FormLabel sx={{ color: 'var(--krona-text)' }}>Deadline</FormLabel>
					<KronaDatePickerButton
						width="100%"
						placeholder={kronaPlaceholders.projects.deadline}
						value={deadline ? dayjs(deadline).format('YYYY-MM-DD') : ''}
						onChange={(value) => {
							setDeadline(value ? new Date(value) : null);
							if (!value) setReminder(false);
						}}
					/>
				</FormControl>
				<Box
					sx={{
						display: 'flex',
						alignItems: 'center',
						gap: 1,
						mb: 1.25,
					}}
				>
					<Checkbox
						checked={reminder}
						disabled={!deadline}
						onChange={(e) => setReminder(e.target.checked)}
						sx={{ color: 'var(--krona-text)' }}
					/>
					<Typography level="body-sm" sx={{ color: 'var(--krona-text)' }}>
						Add to reminders
					</Typography>
				</Box>
				<Button
					type="button"
					fullWidth
					onClick={handleSubmit}
					loading={submitting}
					sx={kronaPrimaryButtonSx}
				>
					{submitLabel}
				</Button>
			</ModalDialog>
		</Modal>
	);
}
