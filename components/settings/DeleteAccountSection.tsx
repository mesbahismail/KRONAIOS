'use client';

import * as React from 'react';
import {
	Box,
	Button,
	FormControl,
	FormHelperText,
	FormLabel,
	IconButton,
	Input,
	Modal,
	ModalDialog,
	Typography,
} from '@mui/joy';
import { Trash2, X } from 'lucide-react';
import { useRouter } from 'next/navigation';

import { supabase } from '@/lib/supabaseClient';
import { showKronaError, showKronaSuccess } from '@/lib/kronaToast';
import {
	kronaDeleteButtonSx,
	kronaInputSx,
	kronaModalCloseButtonSx,
	kronaModalDialogSx,
	kronaSecondaryButtonSx,
	kronaSettingsButtonSx,
} from '@/lib/kronaStyles';

const CONFIRM_WORD = 'delete';

export default function DeleteAccountSection() {
	const router = useRouter();
	const [open, setOpen] = React.useState(false);
	const [confirmText, setConfirmText] = React.useState('');
	const [deleting, setDeleting] = React.useState(false);
	const [error, setError] = React.useState<string | null>(null);

	const canDelete =
		confirmText.trim().toLowerCase() === CONFIRM_WORD && !deleting;

	const close = () => {
		if (deleting) return;
		setOpen(false);
		setConfirmText('');
		setError(null);
	};

	const handleDelete = async () => {
		if (!canDelete) return;
		setDeleting(true);
		setError(null);
		try {
			const res = await fetch('/api/account/delete', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ confirm: confirmText.trim() }),
			});
			const data = (await res.json()) as { ok?: boolean; error?: string };
			if (!res.ok || !data.ok) {
				setError(data.error || 'Could not delete account.');
				showKronaError(data.error || 'Could not delete account.');
				return;
			}

			await supabase.auth.signOut();
			showKronaSuccess('Your account has been deleted.');
			setOpen(false);
			router.push('/');
			router.refresh();
		} catch {
			setError('Could not delete account.');
			showKronaError('Could not delete account.');
		} finally {
			setDeleting(false);
		}
	};

	return (
		<>
			<Box
				sx={{
					mt: 2,
					pt: 2,
					borderTop: '1px solid var(--krona-surface-border)',
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'flex-start',
					gap: 1,
				}}
			>
				<Typography level="title-md" sx={{ color: 'var(--krona-text)' }}>
					Delete account
				</Typography>
				<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)' }}>
					Permanently remove your Krona account and all associated data. This
					cannot be undone.
				</Typography>
				<Button
					type="button"
					startDecorator={<Trash2 size={16} />}
					onClick={() => {
						setConfirmText('');
						setError(null);
						setOpen(true);
					}}
					sx={{
						...kronaDeleteButtonSx,
						...kronaSettingsButtonSx,
						mt: 0.5,
					}}
				>
					Delete account
				</Button>
			</Box>

			<Modal open={open} onClose={close}>
				<ModalDialog
					sx={{
						...kronaModalDialogSx,
						position: 'relative',
						px: { xs: '20px', sm: '24px' },
						py: '18px',
						maxWidth: 440,
					}}
				>
					<IconButton
						size="sm"
						aria-label="Close"
						onClick={close}
						disabled={deleting}
						sx={kronaModalCloseButtonSx}
					>
						<X size={18} />
					</IconButton>
					<Typography
						level="h4"
						sx={{ mb: 1, pr: 4, color: 'var(--krona-text)' }}
					>
						Delete account?
					</Typography>
					<Typography
						level="body-md"
						sx={{ mb: 2, color: 'var(--krona-text-muted)', lineHeight: 1.5 }}
					>
						This permanently deletes your account, projects, tasks, notes, and
						all other Krona data. Type <strong>delete</strong> to confirm.
					</Typography>
					<FormControl error={Boolean(error)} sx={{ mb: 2 }}>
						<FormLabel sx={{ color: 'var(--krona-text)' }}>
							Type delete to confirm
						</FormLabel>
						<Input
							placeholder="delete"
							value={confirmText}
							disabled={deleting}
							autoFocus
							onChange={(e) => {
								setConfirmText(e.target.value);
								if (error) setError(null);
							}}
							onKeyDown={(e) => {
								if (e.key === 'Enter' && canDelete) {
									e.preventDefault();
									void handleDelete();
								}
							}}
							sx={{
								...kronaInputSx,
								color: 'var(--krona-text)',
								'& input': { color: 'var(--krona-text)' },
							}}
						/>
						{error ? <FormHelperText>{error}</FormHelperText> : null}
					</FormControl>
					<Box sx={{ display: 'flex', gap: 1 }}>
						<Button
							fullWidth
							onClick={close}
							disabled={deleting}
							sx={kronaSecondaryButtonSx}
						>
							Cancel
						</Button>
						<Button
							fullWidth
							loading={deleting}
							disabled={!canDelete}
							onClick={() => void handleDelete()}
							sx={kronaDeleteButtonSx}
						>
							Delete account
						</Button>
					</Box>
				</ModalDialog>
			</Modal>
		</>
	);
}
