import type { SxProps } from '@mui/joy/styles/types';

/** Nav-matching glass panel (widgets, cards). */
export const kronaWidgetCardSx: SxProps = {
	borderRadius: '20px',
	border: '1px solid var(--krona-surface-border)',
	background: 'var(--krona-surface-bg)',
	backdropFilter: 'blur(20px) saturate(160%)',
	WebkitBackdropFilter: 'blur(20px) saturate(160%)',
	boxShadow: 'none',
	display: 'flex',
	flexDirection: 'column',
	minHeight: 0,
	overflow: 'hidden',
	height: { md: '100%' },
	color: 'var(--krona-text)',
};

/** Full-bleed glass shell (notes, split views). */
export const kronaGlassShellSx: SxProps = {
	borderRadius: { xs: '16px', md: '20px' },
	border: '1px solid var(--krona-surface-border)',
	background: 'var(--krona-surface-bg)',
	backdropFilter: 'blur(24px) saturate(180%)',
	WebkitBackdropFilter: 'blur(24px) saturate(180%)',
	boxShadow: '0 8px 32px rgba(0, 0, 0, 0.08)',
	display: 'flex',
	flexDirection: 'column',
	minHeight: 0,
	overflow: 'hidden',
	color: 'var(--krona-text)',
};

export const kronaListItemSelectedSx: SxProps = {
	borderRadius: '10px',
	bgcolor: 'var(--krona-secondary-bg)',
};

export const kronaInputSx: SxProps = {
	'--Input-radius': '999px',
	'--Input-minHeight': 'var(--krona-control-height)',
	minHeight: 'var(--krona-control-height)',
	borderRadius: '999px',
	bgcolor: 'var(--krona-input-bg)',
	borderColor: 'var(--krona-input-border)',
	color: 'var(--krona-text)',
	'& input': { color: 'var(--krona-text)' },
	'& input::placeholder': { color: 'var(--krona-text-muted)' },
};

export const kronaPrimaryButtonSx: SxProps = {
	borderRadius: '999px',
	fontWeight: 600,
	minHeight: 'var(--krona-control-height)',
	height: 'var(--krona-control-height)',
	maxHeight: 'var(--krona-control-height)',
	background: 'var(--krona-accent-gradient)',
	color: '#fff',
	border: 'none',
	textTransform: 'none',
	'&:hover': {
		background: 'var(--krona-accent-gradient-hover)',
		boxShadow: 'var(--krona-accent-shadow)',
	},
};

/** Compact gradient icon control (widget + headers). */
export const kronaPrimaryIconButtonSx: SxProps = {
	...kronaPrimaryButtonSx,
	borderRadius: '999px',
	flexShrink: 0,
	p: 0,
	minWidth: 'var(--krona-control-height)',
	width: 'var(--krona-control-height)',
	'& svg': { color: '#fff' },
};

/** Floating action button (e.g. Edit routine). */
export const kronaPrimaryFabSx: SxProps = {
	...kronaPrimaryButtonSx,
	borderRadius: '50%',
	width: 56,
	height: 56,
	minWidth: 56,
	minHeight: 56,
	maxHeight: 56,
	maxWidth: 56,
	boxShadow: 'var(--krona-accent-shadow)',
	'& svg': { color: '#fff' },
};

export const kronaSecondaryButtonSx: SxProps = {
	borderRadius: '999px',
	fontWeight: 600,
	minHeight: 'var(--krona-control-height)',
	height: 'var(--krona-control-height)',
	maxHeight: 'var(--krona-control-height)',
	color: 'var(--krona-text)',
	border: '1px solid var(--krona-secondary-border)',
	background: 'var(--krona-secondary-bg)',
	'&:hover': { bgcolor: 'var(--krona-secondary-bg)', opacity: 0.92 },
};

export const kronaSecondaryIconButtonSx: SxProps = {
	borderRadius: '999px',
	color: 'var(--krona-text)',
	border: '1px solid var(--krona-secondary-border)',
	background: 'var(--krona-secondary-bg)',
	minHeight: 'var(--krona-control-height)',
	height: 'var(--krona-control-height)',
	width: 'var(--krona-control-height)',
	minWidth: 'var(--krona-control-height)',
	'&:hover': { bgcolor: 'var(--krona-secondary-bg)', opacity: 0.92 },
};

/** Fixed top nav / header bars — gradient glass over page background. */
export const kronaNavBarSx: SxProps = {
	borderBottom: '1px solid var(--krona-surface-border)',
	background:
		'linear-gradient(180deg, color-mix(in srgb, var(--krona-surface-bg) 92%, transparent) 0%, color-mix(in srgb, var(--krona-surface-bg) 72%, transparent) 100%)',
	backdropFilter: 'blur(20px) saturate(160%)',
	WebkitBackdropFilter: 'blur(20px) saturate(160%)',
};

export const kronaHeaderBarSx: SxProps = {
	...kronaNavBarSx,
};

export const kronaTabBarSx: SxProps = {
	width: '100%',
	display: 'flex',
	alignItems: 'stretch',
	gap: 0.5,
	borderRadius: '999px',
	border: '1px solid var(--krona-surface-border)',
	p: 0.5,
	boxSizing: 'border-box',
	minHeight: 'calc(var(--krona-control-height) + 4px)',
};

export const kronaTimerPlayButtonSx: SxProps = {
	...kronaPrimaryButtonSx,
	minHeight: 64,
	height: 64,
	width: 64,
	minWidth: 64,
	maxHeight: 64,
	maxWidth: 64,
	borderRadius: '50%',
};

export const kronaTimerSecondaryControlSx: SxProps = {
	...kronaSecondaryIconButtonSx,
	minHeight: 32,
	height: 32,
	width: 32,
	minWidth: 32,
	maxHeight: 32,
	maxWidth: 32,
};
