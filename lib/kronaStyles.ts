import type { SxProps } from '@mui/joy/styles/types';

/** Nav-matching glass panel (widgets, cards). */
export const kronaWidgetCardSx: SxProps = {
	borderRadius: '20px',
	border: '1px solid var(--krona-surface-border)',
	background: 'var(--krona-widget-bg)',
	backdropFilter: 'blur(20px) saturate(160%)',
	WebkitBackdropFilter: 'blur(20px) saturate(160%)',
	boxShadow: 'none',
	display: 'flex',
	flexDirection: 'column',
	minHeight: 0,
	overflow: 'hidden',
	height: { md: '100%' },
	color: 'var(--krona-text)',
	transition: 'border-color 0.25s ease',
	'&:hover': {
		borderColor: 'var(--krona-widget-border-hover)',
	},
};

/** Full-bleed glass shell (notes, split views). */
export const kronaGlassShellSx: SxProps = {
	borderRadius: { xs: '16px', md: '20px' },
	border: '1px solid var(--krona-surface-border)',
	background: 'var(--krona-surface-bg)',
	backdropFilter: 'blur(24px) saturate(180%)',
	WebkitBackdropFilter: 'blur(24px) saturate(180%)',
	boxShadow: 'none',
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

/** Vertical gap between rows in widget scroll lists (8px with default Joy spacing). */
export const kronaWidgetListGap = 1;

export const kronaWidgetListScrollSx: SxProps = {
	display: 'flex',
	flexDirection: 'column',
	gap: kronaWidgetListGap,
};

/** Task completion checkbox in dashboard tasks widget. */
export const kronaTaskCheckboxSx: SxProps = {
	width: 24,
	height: 24,
	minWidth: 24,
	minHeight: 24,
	flexShrink: 0,
	borderRadius: '6px',
	overflow: 'visible',
	'--Checkbox-size': '24px',
	'& .MuiCheckbox-checkbox': {
		width: 24,
		height: 24,
		border: 'none',
		backgroundColor: 'transparent',
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
	},
	'& svg': {
		color: '#fff',
		fill: '#fff',
		width: 16,
		height: 16,
	},
};

/** Shimmer placeholders in dashboard widgets. */
export const kronaSkeletonSx: SxProps = {
	bgcolor: 'color-mix(in srgb, var(--krona-text) 8%, transparent)',
	'&::after': {
		background:
			'linear-gradient(90deg, transparent, color-mix(in srgb, var(--krona-text) 12%, transparent), transparent)',
	},
};

/** Edge overlay when horizontally scrolling widget strips (matches tasks toolbar fade). */
export const kronaWidgetHorizontalEdgeFadeSx: SxProps = {
	position: 'absolute',
	top: 0,
	bottom: 0,
	width: '2.75rem',
	pointerEvents: 'none',
	zIndex: 2,
};

export const kronaWidgetHorizontalEdgeFadeLeftSx: SxProps = {
	...kronaWidgetHorizontalEdgeFadeSx,
	left: 0,
	background: 'linear-gradient(to right, var(--krona-widget-bg) 0%, transparent 100%)',
};

export const kronaWidgetHorizontalEdgeFadeRightSx: SxProps = {
	...kronaWidgetHorizontalEdgeFadeSx,
	right: 0,
	background: 'linear-gradient(to left, var(--krona-widget-bg) 0%, transparent 100%)',
};

/** In-widget list rows (tasks, reminders, notes). */
export const kronaWidgetListItemSx: SxProps = {
	borderRadius: '12px',
	border: '1px solid var(--krona-surface-border)',
	bgcolor: 'var(--krona-widget-bg)',
	transition: 'background-color 0.2s ease, border-color 0.2s ease',
	'&:hover': {
		bgcolor: 'var(--krona-widget-list-item-hover)',
	},
};

/** 24px padding on widget top and horizontal edges. */
export const kronaWidgetPaddingSx: SxProps = {
	pt: '24px',
	px: '24px',
	pb: '24px',
	boxSizing: 'border-box',
};

export const kronaMenuSx: SxProps = {
	borderRadius: '20px',
	background: 'var(--krona-surface-bg)',
	border: '1px solid var(--krona-surface-border)',
	color: 'var(--krona-text)',
	backdropFilter: 'blur(20px) saturate(160%)',
	WebkitBackdropFilter: 'blur(20px) saturate(160%)',
	boxShadow: 'none',
	overflow: 'hidden',
};

export const kronaInputSx: SxProps = {
	'--Input-radius': '999px',
	'--Input-minHeight': 'var(--krona-control-height)',
	minHeight: 'var(--krona-control-height)',
	height: 'var(--krona-control-height)',
	maxHeight: 'var(--krona-control-height)',
	borderRadius: '999px',
	bgcolor: 'transparent',
	borderColor: 'var(--krona-input-border)',
	color: 'var(--krona-text)',
	boxShadow: 'none',
	'& input': { color: 'var(--krona-text)', bgcolor: 'transparent' },
	'& input::placeholder': { color: 'var(--krona-text-muted)' },
};

/** Search fields — 64% white border, no shadow. */
export const kronaSearchInputSx: SxProps = {
	...kronaInputSx,
	border: '1px solid rgba(255, 255, 255, 0.64)',
	boxShadow: 'none',
};

/** Select / sort controls — 16px radius, 8% fill, 24% hover. */
export const kronaDropdownControlSx: SxProps = {
	...kronaInputSx,
	borderRadius: '16px',
	border: '1px solid rgba(255, 255, 255, 0.64)',
	bgcolor: 'rgba(255, 255, 255, 0.08)',
	boxShadow: 'none',
	'&:hover': { bgcolor: 'rgba(255, 255, 255, 0.24)' },
};

export const kronaDateChipSx: SxProps = {
	gap: 0.75,
	'& .MuiChip-label': { pl: 0.25 },
	'& .MuiChip-startDecorator': { marginInlineEnd: '6px' },
};

export const kronaMoreIconButtonSx: SxProps = {
	flexShrink: 0,
	minWidth: 'var(--krona-control-height)',
	width: 'var(--krona-control-height)',
	minHeight: 'var(--krona-control-height)',
	height: 'var(--krona-control-height)',
	color: 'rgba(255, 255, 255, 0.64)',
	transition: 'color 0.15s ease, background-color 0.15s ease',
	'&:hover': {
		color: '#fff',
		bgcolor: 'rgba(255, 255, 255, 0.08)',
	},
};

export const kronaMenuItemDeleteSx: SxProps = {
	color: '#f87171 !important',
	'&:hover': { bgcolor: 'rgba(248, 113, 113, 0.12) !important' },
};

/** 4px separator dot for task meta lines (project · assigned · worked). */
export const kronaMetaDotSx: SxProps = {
	width: 4,
	height: 4,
	borderRadius: '50%',
	bgcolor: 'rgba(255, 255, 255, 0.24)',
	flexShrink: 0,
};

/** Settings / profile panels — same glass as dashboard widgets. */
export const kronaSettingsPanelSx: SxProps = {
	...kronaWidgetCardSx,
	borderRadius: '24px',
	boxShadow: 'none',
};

export const kronaSettingsInputSx: SxProps = {
	...kronaSearchInputSx,
	boxShadow: 'none',
	'--Input-focusedThickness': '0px',
	'&::before': { boxShadow: 'none' },
	'&::after': { boxShadow: 'none' },
};

/** Active task / timer tracking chip (dashboard timer widget). */
export const kronaActiveTaskChipSx: SxProps = {
	display: 'inline-flex',
	alignItems: 'center',
	gap: 0.75,
	borderRadius: '999px',
	border: '1px solid color-mix(in srgb, #534fff 50%, transparent)',
	bgcolor: 'color-mix(in srgb, #534fff 22%, var(--krona-widget-bg))',
	px: 1.25,
	py: 0.75,
	maxWidth: '100%',
	color: '#fff',
};

export const kronaSettingsTabButtonSx = (selected: boolean): SxProps => ({
	borderRadius: '999px',
	fontWeight: 600,
	fontSize: 16,
	py: 1.5,
	px: 2,
	boxShadow: 'none !important',
	outline: 'none',
	border: '1px solid transparent',
	boxSizing: 'border-box',
	color: selected ? '#fff' : 'var(--krona-text)',
	background: selected ? 'var(--krona-accent-gradient)' : 'transparent',
	'&:hover': {
		background: selected
			? 'var(--krona-accent-gradient-hover)'
			: 'rgba(255, 255, 255, 0.08)',
		border: selected ? '1px solid transparent' : '1px solid rgba(255, 255, 255, 0.16)',
		boxShadow: 'none',
	},
	'&.Mui-selected': {
		border: '1px solid transparent',
		boxShadow: 'none',
		background: 'var(--krona-accent-gradient)',
	},
	'&.Mui-selected:hover': {
		border: '1px solid transparent',
		boxShadow: 'none',
		background: 'var(--krona-accent-gradient-hover)',
	},
});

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

/** Fixed top nav / header bars — matches dashboard widget glass. */
export const kronaNavBarSx: SxProps = {
	borderBottom: '1px solid var(--krona-surface-border)',
	background: 'var(--krona-widget-bg)',
	backdropFilter: 'blur(20px) saturate(160%)',
	WebkitBackdropFilter: 'blur(20px) saturate(160%)',
};

export const kronaHeaderBarSx: SxProps = {
	...kronaNavBarSx,
};

/** Date chip, theme toggle, and account avatar in the top bar. */
export const kronaHeaderActionsSx: SxProps = {
	display: 'flex',
	alignItems: 'center',
	flexShrink: 0,
	gap: { xs: 2, md: 3 },
	'& .krona-header-account': {
		marginLeft: { md: 0.5 },
	},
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

/** Pill tab inside `kronaTabBarSx` — white label on gradient when active. */
export const kronaTabButtonSx = (active: boolean): SxProps => ({
	flex: 1,
	minWidth: 0,
	border: 'none',
	cursor: 'pointer',
	fontWeight: 600,
	fontSize: { xs: 12, sm: 13 },
	borderRadius: '999px',
	px: 1,
	fontFamily: 'Poppins, sans-serif',
	color: active ? '#fff' : 'var(--krona-text)',
	background: active ? 'var(--krona-accent-gradient)' : 'transparent',
	transition: 'background 0.2s, color 0.2s',
	'&:hover': {
		background: active
			? 'var(--krona-accent-gradient-hover)'
			: 'var(--krona-secondary-bg)',
	},
});

export const kronaTimerPlayButtonSx: SxProps = {
	...kronaPrimaryButtonSx,
	minHeight: 64,
	height: 64,
	width: 64,
	minWidth: 64,
	maxHeight: 64,
	maxWidth: 64,
	borderRadius: '50%',
	boxShadow: 'var(--krona-accent-shadow)',
};

export const kronaTimerSecondaryControlSx: SxProps = {
	...kronaSecondaryIconButtonSx,
	minHeight: 48,
	height: 48,
	width: 48,
	minWidth: 48,
	maxHeight: 48,
	maxWidth: 48,
	borderRadius: '50%',
};
