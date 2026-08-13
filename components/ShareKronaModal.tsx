'use client';

import * as React from 'react';
import {
	Box,
	Button,
	IconButton,
	Modal,
	ModalDialog,
	Typography,
} from '@mui/joy';
import {
	Check,
	Copy,
	Facebook,
	Linkedin,
	Share2,
	X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
	kronaModalCloseButtonSx,
	kronaModalDialogSx,
	kronaPrimaryButtonSx,
	kronaSecondaryButtonSx,
} from '@/lib/kronaStyles';
import { SITE_NAME, SITE_URL } from '@/lib/seo';
import { withAcquisitionParams } from '@/lib/acquisition';

const SHARE_TITLE = `${SITE_NAME} — focus timer, projects & performance`;
const SHARE_TEXT =
	'I’ve been using Krona to stay focused and track my work. Try it:';
const SHARE_URL = withAcquisitionParams(SITE_URL, {
	source: 'share',
	medium: 'referral',
	campaign: 'in_app_share',
});

type ShareKronaModalProps = {
	open: boolean;
	onClose: () => void;
};

function XIcon({ size = 16 }: { size?: number }) {
	return (
		<svg
			width={size}
			height={size}
			viewBox="0 0 24 24"
			fill="currentColor"
			aria-hidden
		>
			<path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.727-8.829L1.254 2.25H8.08l4.253 5.622L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77z" />
		</svg>
	);
}

function WhatsAppIcon({ size = 16 }: { size?: number }) {
	return (
		<svg
			width={size}
			height={size}
			viewBox="0 0 24 24"
			fill="currentColor"
			aria-hidden
		>
			<path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.435 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
		</svg>
	);
}

export default function ShareKronaModal({ open, onClose }: ShareKronaModalProps) {
	const [copied, setCopied] = React.useState(false);
	const canNativeShare =
		typeof navigator !== 'undefined' && typeof navigator.share === 'function';

	React.useEffect(() => {
		if (!open) setCopied(false);
	}, [open]);

	const copyLink = React.useCallback(async () => {
		try {
			await navigator.clipboard.writeText(SHARE_URL);
			setCopied(true);
			toast.success('Link copied');
			window.setTimeout(() => setCopied(false), 2000);
		} catch {
			toast.error('Couldn’t copy link');
		}
	}, []);

	const shareNative = React.useCallback(async () => {
		try {
			await navigator.share({
				title: SHARE_TITLE,
				text: SHARE_TEXT,
				url: SHARE_URL,
			});
		} catch (error) {
			if (error instanceof DOMException && error.name === 'AbortError') return;
			await copyLink();
		}
	}, [copyLink]);

	const openShareUrl = (url: string) => {
		window.open(url, '_blank', 'noopener,noreferrer');
	};

	const socialActions = [
		{
			label: 'X',
			icon: <XIcon size={16} />,
			onClick: () =>
				openShareUrl(
					`https://twitter.com/intent/tweet?text=${encodeURIComponent(
						`${SHARE_TEXT} ${SHARE_URL}`,
					)}`,
				),
		},
		{
			label: 'LinkedIn',
			icon: <Linkedin size={16} aria-hidden />,
			onClick: () =>
				openShareUrl(
					`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
						SHARE_URL,
					)}`,
				),
		},
		{
			label: 'Facebook',
			icon: <Facebook size={16} aria-hidden />,
			onClick: () =>
				openShareUrl(
					`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
						SHARE_URL,
					)}`,
				),
		},
		{
			label: 'WhatsApp',
			icon: <WhatsAppIcon size={16} />,
			onClick: () =>
				openShareUrl(
					`https://wa.me/?text=${encodeURIComponent(
						`${SHARE_TEXT} ${SHARE_URL}`,
					)}`,
				),
		},
	] as const;

	return (
		<Modal open={open} onClose={onClose}>
			<ModalDialog
				sx={{
					...kronaModalDialogSx,
					position: 'relative',
					overflow: 'hidden',
					textAlign: 'center',
					pt: '26.4px',
				}}
				aria-labelledby="share-krona-title"
				aria-describedby="share-krona-body"
			>
				<IconButton
					variant="plain"
					onClick={onClose}
					aria-label="Close share modal"
					sx={kronaModalCloseButtonSx}
				>
					<X size={18} />
				</IconButton>

				<Typography
					id="share-krona-title"
					level="h3"
					sx={{
						color: 'var(--krona-text)',
						fontWeight: 600,
						fontSize: 28,
						mb: 0.4,
						mt: 0.5,
					}}
				>
					Share Krona
				</Typography>
				<Typography
					id="share-krona-body"
					level="body-md"
					sx={{
						color: 'var(--krona-text-muted)',
						lineHeight: 1.6,
						mb: 2.5,
					}}
				>
					Invite your friends to improve their work with Krona.
				</Typography>

				<Box
					sx={{
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						gap: 1,
						mb: 2,
						p: 1,
						pl: 1.5,
						borderRadius: '18px',
						border: '1px solid var(--krona-surface-border)',
						background: 'var(--krona-secondary-bg)',
					}}
				>
					<Typography
						level="body-sm"
						sx={{
							flex: 1,
							minWidth: 0,
							color: 'var(--krona-text)',
							overflow: 'hidden',
							textOverflow: 'ellipsis',
							whiteSpace: 'nowrap',
							textAlign: 'center',
						}}
					>
						{SITE_URL.replace(/^https?:\/\//, '')}
					</Typography>
					<IconButton
						size="sm"
						variant="plain"
						aria-label={copied ? 'Link copied' : 'Copy link'}
						onClick={() => void copyLink()}
						sx={{
							borderRadius: '14px',
							color: 'var(--krona-text)',
							'&:hover': { bgcolor: 'var(--krona-overlay-hover)' },
						}}
					>
						{copied ? <Check size={16} /> : <Copy size={16} />}
					</IconButton>
				</Box>

				<Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
					{canNativeShare ? (
						<Button
							onClick={() => void shareNative()}
							sx={{ ...kronaPrimaryButtonSx, justifyContent: 'center' }}
							startDecorator={<Share2 size={16} />}
						>
							Share
						</Button>
					) : (
						<Button
							onClick={() => void copyLink()}
							sx={{ ...kronaPrimaryButtonSx, justifyContent: 'center' }}
							startDecorator={copied ? <Check size={16} /> : <Copy size={16} />}
						>
							{copied ? 'Copied' : 'Copy link'}
						</Button>
					)}

					<Box
						sx={{
							display: 'grid',
							gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
							gap: 1,
						}}
					>
						{socialActions.map((action) => (
							<Button
								key={action.label}
								variant="outlined"
								onClick={action.onClick}
								sx={{
									...kronaSecondaryButtonSx,
									minWidth: 0,
									px: 1,
									justifyContent: 'center',
								}}
								startDecorator={action.icon}
							>
								{action.label}
							</Button>
						))}
					</Box>
				</Box>
			</ModalDialog>
		</Modal>
	);
}
