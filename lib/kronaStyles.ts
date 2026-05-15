import type { SxProps } from '@mui/joy/styles/types';

/** Nav-matching glass panel (widgets, cards). */
export const kronaWidgetCardSx: SxProps = {
	borderRadius: '20px',
	border: '1px solid rgba(255,255,255,0.2)',
	background: 'rgba(24,24,28,0.55)',
	backdropFilter: 'blur(20px) saturate(160%)',
	WebkitBackdropFilter: 'blur(20px) saturate(160%)',
	boxShadow: 'none',
	display: 'flex',
	flexDirection: 'column',
	minHeight: 0,
	overflow: 'hidden',
	height: { md: '100%' },
};

export const kronaInputSx: SxProps = {
	'--Input-radius': '999px',
	borderRadius: '999px',
	bgcolor: 'rgba(0,0,0,0.25)',
	borderColor: 'rgba(255,255,255,0.2)',
	color: '#fff',
	'& input': { color: '#fff' },
	'& input::placeholder': { color: 'rgba(255,255,255,0.55)' },
};

export const kronaPrimaryButtonSx: SxProps = {
	borderRadius: '999px',
	fontWeight: 600,
	background: 'var(--krona-accent-gradient)',
	color: '#fff',
	'&:hover': {
		background: 'var(--krona-accent-gradient-hover)',
		boxShadow: 'var(--krona-accent-shadow)',
	},
};

export const kronaSecondaryIconButtonSx: SxProps = {
	borderRadius: '999px',
	color: '#fff',
	border: '1px solid rgba(255,255,255,0.2)',
	background: 'rgba(255,255,255,0.06)',
	'&:hover': { bgcolor: 'rgba(255,255,255,0.12)' },
};

export const kronaHeaderBarSx: SxProps = {
	borderBottom: '1px solid rgba(255,255,255,0.2)',
	background: 'rgba(24,24,28,0.55)',
	backdropFilter: 'blur(20px) saturate(160%)',
	WebkitBackdropFilter: 'blur(20px) saturate(160%)',
};
