import type { SxProps } from '@mui/joy/styles/types';
import { kronaAccentColorMix } from '@/lib/kronaAccent';

/** Semibold — unified weight for page, section, and widget titles. */
export const KRONA_TITLE_FONT_WEIGHT = 600;

export const kronaTitleSx: SxProps = {
	fontWeight: KRONA_TITLE_FONT_WEIGHT,
};

/** Light downward shadow beneath in-widget card rows (8% opacity). */
export const kronaWidgetItemShadow = 'var(--krona-widget-item-shadow)';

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
		stroke: 'currentColor',
		width: 16,
		height: 16,
		flexShrink: 0,
	},
};

/** Compact task row action icons (star, timer, ⋯) — shared hover chip; pair with kronaTaskRowActionsSx gap. */
export const kronaTaskRowActionButtonSize = 26;

export const kronaTaskRowActionButtonBaseSx: SxProps = {
	flexShrink: 0,
	minWidth: kronaTaskRowActionButtonSize,
	width: kronaTaskRowActionButtonSize,
	minHeight: kronaTaskRowActionButtonSize,
	height: kronaTaskRowActionButtonSize,
	p: 0,
	lineHeight: 0,
	borderRadius: '8px',
	color: 'rgba(255, 255, 255, 0.64)',
	bgcolor: 'transparent',
	backgroundColor: 'transparent',
	boxShadow: 'none',
	transition: 'color 0.15s ease, background-color 0.15s ease',
	'&:hover': {
		color: '#fff',
		bgcolor: 'rgba(255, 255, 255, 0.08)',
	},
	'&:active': {
		bgcolor: 'rgba(255, 255, 255, 0.12)',
	},
};

/** No chip background when star/timer toggle is active (pressed). */
export const kronaTaskRowActionActiveNoBgSx: SxProps = {
	bgcolor: 'transparent',
	backgroundColor: 'transparent',
	boxShadow: 'none',
	'&[aria-pressed="true"]': {
		bgcolor: 'transparent',
		backgroundColor: 'transparent',
		boxShadow: 'none',
	},
	'&[aria-pressed="true"]:hover': {
		bgcolor: 'transparent',
		backgroundColor: 'transparent',
		boxShadow: 'none',
	},
	'&[aria-pressed="true"]:active': {
		bgcolor: 'transparent',
		backgroundColor: 'transparent',
		boxShadow: 'none',
	},
	'&[aria-pressed="true"]:focus-visible': {
		bgcolor: 'transparent',
		backgroundColor: 'transparent',
		boxShadow: 'none',
	},
};

export const kronaTaskRowMoreMenuButtonSx: SxProps = {
	...kronaTaskRowActionButtonBaseSx,
};

export const kronaTaskPriorityStarButtonSx = (
	prioritized: boolean,
): SxProps => ({
	...kronaTaskRowActionButtonBaseSx,
	...(prioritized
		? {
				color: '#F5C842',
				'&:hover': {
					color: '#F5C842',
					bgcolor: 'rgba(255, 255, 255, 0.08)',
				},
				'&:active': {
					bgcolor: 'rgba(255, 255, 255, 0.12)',
				},
				'&[aria-pressed="true"]': {
					color: '#F5C842',
					bgcolor: 'transparent',
					backgroundColor: 'transparent',
				},
				'&[aria-pressed="true"]:hover': {
					color: '#F5C842',
					bgcolor: 'rgba(255, 255, 255, 0.08)',
					backgroundColor: 'rgba(255, 255, 255, 0.08)',
				},
				'&[aria-pressed="true"]:active': {
					bgcolor: 'rgba(255, 255, 255, 0.12)',
					backgroundColor: 'rgba(255, 255, 255, 0.12)',
				},
			}
		: {
				color: 'rgba(255,255,255,0.36)',
				'&:hover': {
					color: '#fff',
					bgcolor: 'rgba(255, 255, 255, 0.08)',
				},
				'&:active': {
					bgcolor: 'rgba(255, 255, 255, 0.12)',
				},
			}),
});

/** Projects task row — select task for timer (between star and ⋯). */
export const kronaTaskTimerTrackButtonSx = (active: boolean): SxProps => ({
	...kronaTaskRowActionButtonBaseSx,
	...(active
		? {
				...kronaTaskRowActionActiveNoBgSx,
				color: kronaAccentColorMix(92),
				'&:hover': {
					color: kronaAccentColorMix(92),
					bgcolor: 'transparent',
					backgroundColor: 'transparent',
				},
				'&:active': {
					bgcolor: 'transparent',
					backgroundColor: 'transparent',
				},
				'&[aria-pressed="true"]': {
					color: kronaAccentColorMix(92),
					bgcolor: 'transparent',
					backgroundColor: 'transparent',
				},
			}
		: {
				color: 'rgba(255,255,255,0.36)',
				'&:hover': {
					color: 'rgba(255,255,255,0.72)',
					bgcolor: 'rgba(255, 255, 255, 0.08)',
				},
			}),
});

/** Projects task row: checkbox → name/details (+50% vs base flex gap 1). */
export const kronaTaskListCheckboxContentGap = 0.5;

/** Projects task row: task name → time/deadline (+30% vs previous 0.25). */
export const kronaTaskListNameDetailsGap = 0.325;

/** Task name in projects list — wraps to a second line instead of truncating. */
export const kronaTaskListItemNameSx: SxProps = {
	minWidth: 0,
	width: '100%',
	userSelect: 'text',
	color: '#fff',
	whiteSpace: 'normal',
	wordBreak: 'break-word',
	overflowWrap: 'anywhere',
	lineHeight: 1.35,
	maxHeight: 'calc(1.35em * 2)',
	overflow: 'hidden',
	cursor: 'pointer',
};

/** Star + timer + ⋯ grouped at the end of a task row — 4px gap keeps hover chips from touching. */
export const kronaTaskRowActionsSx: SxProps = {
	display: 'flex',
	alignItems: 'center',
	gap: '4px',
	flexShrink: 0,
};

/** Shimmer placeholders in dashboard widgets. */
export const kronaSkeletonSx: SxProps = {
	bgcolor: 'color-mix(in srgb, var(--krona-text) 8%, transparent)',
	'&::after': {
		background:
			'linear-gradient(90deg, transparent, color-mix(in srgb, var(--krona-text) 12%, transparent), transparent)',
	},
};

/** “All projects” / “All notes” chip on widget title links (revealed on widget hover). */
export const kronaWidgetNavHintSx: SxProps = {
	display: 'inline-flex',
	alignItems: 'center',
	gap: 0.5,
	flexShrink: 0,
	borderRadius: '999px',
	border: '1px solid transparent',
	maxWidth: 0,
	minWidth: 0,
	overflow: 'hidden',
	opacity: 0,
	visibility: 'hidden',
	ml: 0,
	px: 0,
	py: 0.35,
	bgcolor: 'rgba(255, 255, 255, 0.08)',
	color: 'rgba(255, 255, 255, 0.64)',
	pointerEvents: 'none',
	transition:
		'opacity 0.15s ease, visibility 0.15s ease, max-width 0.15s ease, margin 0.15s ease, padding 0.15s ease, border-color 0.15s ease, background-color 0.2s ease, color 0.2s ease',
	'& .krona-widget-nav-hint-label': {
		color: 'inherit',
		fontSize: 11,
		fontWeight: 500,
		whiteSpace: 'nowrap',
		lineHeight: 1.2,
	},
	'& .krona-widget-nav-arrow': {
		color: 'inherit',
		flexShrink: 0,
		transition: 'color 0.2s ease',
	},
};

/** Applied from `.krona-dashboard-widget:hover` / `:focus-within`. */
export const kronaWidgetNavHintRevealSx: SxProps = {
	opacity: 1,
	visibility: 'visible',
	maxWidth: 280,
	ml: 0.75,
	px: 1,
	pointerEvents: 'auto',
	borderColor: 'color-mix(in srgb, var(--krona-text) 12%, transparent)',
	'&:hover': {
		bgcolor: 'rgba(255, 255, 255, 0.16)',
		color: 'rgba(255, 255, 255, 1)',
		borderColor: 'color-mix(in srgb, var(--krona-text) 18%, transparent)',
	},
};

/** In-widget list rows (tasks, reminders, notes). */
export const kronaWidgetListItemSx: SxProps = {
	borderRadius: '12px',
	border: '1px solid var(--krona-surface-border)',
	bgcolor: 'var(--krona-widget-bg)',
	boxShadow: kronaWidgetItemShadow,
	position: 'relative',
	isolation: 'isolate',
	transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
	'&::before': {
		content: '""',
		position: 'absolute',
		inset: 0,
		borderRadius: 'inherit',
		pointerEvents: 'none',
		transition: 'background-color 0.2s ease',
		bgcolor: 'transparent',
		zIndex: 0,
	},
	'&:hover::before': {
		bgcolor: 'var(--krona-widget-list-item-hover)',
	},
};

/** Horizontal bleed for projects task row bg (::before). Matches list container `px: 1.5`. */
const kronaTaskListRowBgBleedX = 12;

/** Timer-selected task — border + fill only (matches dashboard timer task chip). */
export const kronaTimerSelectedTaskBorder = `1px solid ${kronaAccentColorMix(36)}`;

export const kronaTimerSelectedTaskBg = kronaAccentColorMix(
	12,
	'var(--krona-widget-bg)',
);

/** Border + background only — same as the active task chip in the timer widget. */
export const kronaTimerSelectedTaskAccentSx: SxProps = {
	border: kronaTimerSelectedTaskBorder,
	bgcolor: kronaTimerSelectedTaskBg,
};

/** Flat task rows (projects page) — bg on ::before so sides can extend without shifting content. */
export const kronaTaskListRowSx = (options?: {
	highlighted?: boolean;
	selected?: boolean;
}): SxProps => {
	const highlighted = options?.highlighted ?? false;
	const selected = options?.selected ?? false;

	const baseBg = selected
		? kronaTimerSelectedTaskBg
		: highlighted
			? 'var(--krona-secondary-bg)'
			: 'transparent';

	const hoverBg = selected
		? kronaTimerSelectedTaskBg
		: highlighted
			? 'var(--krona-secondary-bg)'
			: 'var(--krona-widget-list-item-hover)';

	return {
		position: 'relative',
		boxSizing: 'border-box',
		width: '100%',
		borderRadius: '8px',
		bgcolor: 'transparent',
		border: '1px solid transparent',
		'&::before': {
			content: '""',
			position: 'absolute',
			top: 0,
			bottom: 0,
			left: -kronaTaskListRowBgBleedX,
			right: -kronaTaskListRowBgBleedX,
			borderRadius: 'inherit',
			pointerEvents: 'none',
			zIndex: 0,
			boxSizing: 'border-box',
			transition: 'background-color 0.15s ease',
			bgcolor: baseBg,
			border: selected ? kronaTimerSelectedTaskBorder : '1px solid transparent',
		},
		'&:hover::before': {
			bgcolor: hoverBg,
		},
	};
};

/** Fixed-width cards in horizontal widget strips (notes, reminders). */
export const kronaWidgetHorizontalCardSx: SxProps = {
	...kronaWidgetListItemSx,
	flex: '0 0 auto',
	width: 140,
	minHeight: 108,
	boxSizing: 'border-box',
	borderRadius: '16px',
};

/** NextLink wrapper so strip cards share the tallest row height. */
export const kronaWidgetHorizontalStripLinkStyle = {
	textDecoration: 'none',
	flexShrink: 0,
	alignSelf: 'stretch',
	display: 'flex',
} as const;

/** Trailing “View all” card in notes / reminders strips. */
export const kronaWidgetViewAllCardSx: SxProps = {
	...kronaWidgetHorizontalCardSx,
	width: 104,
	height: '100%',
	p: 1.5,
	display: 'flex',
	flexDirection: 'column',
	alignItems: 'center',
	justifyContent: 'center',
	gap: 0.75,
	color: 'var(--krona-text-muted)',
};

/** Widget chrome padding (top reduced for tighter dashboard layout). */
export const kronaWidgetPaddingSx: SxProps = {
	pt: '16px',
	px: { xs: '12px', md: '24px' },
	pb: '24px',
	boxSizing: 'border-box',
};

/** Unified dropdown / action menu surface — matches calendar popover (`--krona-dropdown-bg`). */
export const KRONA_DROPDOWN_POPOVER_Z_INDEX = 1700;

export const kronaDropdownSurfaceSx: SxProps = {
	borderRadius: '16px',
	background: 'var(--krona-dropdown-bg)',
	border: '1px solid rgba(255, 255, 255, 0.16)',
	color: 'var(--krona-text)',
	backdropFilter: 'blur(24px) saturate(180%)',
	WebkitBackdropFilter: 'blur(24px) saturate(180%)',
	boxShadow: '0 24px 48px rgba(0, 0, 0, 0.32)',
	overflow: 'hidden',
	'--List-padding': '6px',
	'--List-radius': '16px',
	'--ListItem-radius': '10px',
};

export const kronaMenuSx: SxProps = {
	...kronaDropdownSurfaceSx,
	zIndex: KRONA_DROPDOWN_POPOVER_Z_INDEX,
};

/** Joy Select listbox popover — above modals, scrollable options. */
export const kronaSelectListboxSx: SxProps = {
	...kronaDropdownSurfaceSx,
	zIndex: KRONA_DROPDOWN_POPOVER_Z_INDEX,
	maxHeight: 'min(50vh, 360px)',
	overflow: 'auto',
};

export const kronaSelectSlotProps = {
	listbox: {
		sx: kronaSelectListboxSx,
		modifiers: [{ name: 'offset', options: { offset: [0, 8] } }],
	},
};

/** Standard menu / option row inside dropdown surfaces. */
export const kronaMenuItemSx: SxProps = {
	color: 'var(--krona-text)',
	borderRadius: '10px',
	'&:hover': {
		bgcolor: 'var(--krona-secondary-bg)',
	},
};

/** Mobile nav / action drawer — same glass tokens as dropdowns. */
export const kronaActionDrawerSx: SxProps = {
	background: 'var(--krona-dropdown-bg)',
	backdropFilter: 'blur(24px) saturate(180%)',
	WebkitBackdropFilter: 'blur(24px) saturate(180%)',
	borderRight: '1px solid rgba(255, 255, 255, 0.16)',
	boxShadow: 'none',
	color: 'var(--krona-text)',
};

/** Standard modal shell (~40vw, 24px radius). Dark: #000 8%; light: white 8%. */
export const kronaModalDialogSx: SxProps = {
	borderRadius: '24px',
	border: '1px solid rgba(255, 255, 255, 0.16)',
	background: 'var(--krona-modal-bg)',
	backdropFilter: 'blur(32px) saturate(200%)',
	WebkitBackdropFilter: 'blur(32px) saturate(200%)',
	color: 'var(--krona-text)',
	boxShadow: '0 24px 64px rgba(0, 0, 0, 0.2)',
	width: { xs: 'min(92vw, 420px)', sm: '40vw' },
	minWidth: { xs: 280, sm: 320 },
	maxWidth: 520,
	px: '32px',
	py: '24px',
	boxSizing: 'border-box',
};

export const kronaModalCloseButtonSx: SxProps = {
	position: 'absolute',
	top: 16,
	right: 16,
	color: 'rgba(255, 255, 255, 0.48)',
	borderRadius: '999px',
	'&:hover': {
		bgcolor: 'rgba(255, 255, 255, 0.08)',
		color: 'rgba(255, 255, 255, 0.72)',
	},
};

/** Settings page content row — matches main app column width. */
export const SETTINGS_PAGE_MAX_WIDTH = 960;

/** Shared side-list split (Projects, Notes, Reminders). */
export const KRONA_SIDE_LIST_DEFAULT_LEFT_PCT = 30;
export const KRONA_SIDE_LIST_MIN_LEFT_PCT = 30;
export const KRONA_SIDE_LIST_MAX_LEFT_PCT = 70;
export const KRONA_SIDE_LIST_MIN_WIDTH_PX = 220;
export const KRONA_SIDE_LIST_MAX_WIDTH_PX = 600;
export const KRONA_SIDE_LIST_SIDEBAR_PR = '24px';
export const KRONA_SIDE_LIST_DETAIL_PL = '24px';

/** Search + create row above a page side list. */
export const kronaSideListToolbarRowSx: SxProps = {
	py: 1.5,
	display: 'flex',
	alignItems: 'center',
	gap: 1,
	flexShrink: 0,
};

/** Scrollable body below the side-list toolbar. */
export const kronaSideListScrollSx: SxProps = {
	flex: 1,
	minHeight: 0,
	overflowY: 'auto',
	overflowX: 'hidden',
	overscrollBehavior: 'contain',
	py: 1.5,
	minWidth: 0,
};

/** Settings top nav — horizontal tabs, left-aligned flush with content. */
export const kronaSettingsNavListSx: SxProps = {
	'--List-padding': '0px',
	'--List-gap': '8px',
	'--ListItem-paddingY': '0px',
	'--ListItem-paddingX': '0px',
	'--ListItem-minHeight': '0px',
	gap: 1,
	p: '0 !important',
	m: 0,
	bgcolor: 'transparent',
	border: 'none',
	boxShadow: 'none',
	display: 'flex',
	flexDirection: 'row',
	flexWrap: 'wrap',
	width: '100%',
	alignItems: 'center',
	justifyContent: 'flex-start',
};

/** Shared 14px type for buttons, inputs, tabs, and toolbar controls. */
export const kronaControlTextSx: SxProps = {
	fontSize: 'var(--krona-control-font-size)',
	fontFamily: 'Poppins, sans-serif',
	lineHeight: 1.25,
};

export const kronaToolbarRowSx: SxProps = {
	display: 'flex',
	alignItems: 'center',
	gap: 1,
	flexWrap: 'wrap',
	width: '100%',
};

/** Placeholder visible when empty; hidden only after the user types. */
export const kronaPlaceholderSx: SxProps = {
	'& input::placeholder, & textarea::placeholder': {
		color: 'var(--krona-placeholder-color, var(--krona-text-muted))',
		opacity: 1,
		transition: 'opacity 0.15s ease',
	},
	'& input:not(:placeholder-shown)::placeholder, & textarea:not(:placeholder-shown)::placeholder':
		{
			opacity: 0,
		},
};

export const kronaInputSx: SxProps = {
	...kronaControlTextSx,
	...kronaPlaceholderSx,
	'--Input-radius': '999px',
	'--Input-minHeight': 'var(--krona-control-height)',
	minHeight: 'var(--krona-control-height)',
	height: 'var(--krona-control-height)',
	maxHeight: 'var(--krona-control-height)',
	borderRadius: '999px',
	bgcolor: 'transparent',
	border: '1px solid var(--krona-input-border)',
	borderColor: 'var(--krona-input-border)',
	color: 'var(--krona-text)',
	boxShadow: 'none',
	'& input': {
		...kronaControlTextSx,
		color: 'var(--krona-text)',
		bgcolor: 'transparent',
	},
};

/** Search fields — same 48% control border as inputs. */
export const kronaSearchInputSx: SxProps = {
	...kronaInputSx,
	boxShadow: 'none',
	'& input::placeholder': {
		color: 'var(--krona-placeholder-color, rgba(255, 255, 255, 0.48))',
		opacity: 1,
	},
};

/** Search field in `KronaSearchCreateToolbar`. */
export const kronaSearchToolbarInputSx: SxProps = {
	...kronaSearchInputSx,
	flex: 1,
	minWidth: 140,
};

/** Select / sort controls — 16px radius, 8% fill, 24% hover. */
export const kronaDropdownControlSx: SxProps = {
	...kronaInputSx,
	borderRadius: '16px',
	bgcolor: 'var(--krona-dropdown-bg)',
	boxShadow: 'none',
	'&:hover': { bgcolor: 'rgba(255, 255, 255, 0.24)' },
	'& .MuiSelect-button': { ...kronaControlTextSx },
};

/** Shared nav-bar numeric/label type (timer countdown + date). */
export const kronaNavBarTimeTextSx: SxProps = {
	fontFamily: 'Poppins, sans-serif',
	fontSize: { xs: 14, sm: 16 },
	fontWeight: 600,
	lineHeight: 1.25,
	color: 'var(--krona-text)',
	fontVariantNumeric: 'tabular-nums',
};

export const kronaDateChipSx: SxProps = {
	gap: 0.5,
	display: 'inline-flex',
	alignItems: 'center',
	...kronaNavBarTimeTextSx,
	'& .MuiChip-label': {
		pl: 0,
		lineHeight: 1.25,
		display: 'flex',
		alignItems: 'center',
		...kronaNavBarTimeTextSx,
	},
	'& .MuiChip-startDecorator': {
		marginInlineEnd: '2px',
		display: 'inline-flex',
		alignItems: 'center',
		justifyContent: 'center',
		lineHeight: 0,
		'& svg': { display: 'block' },
	},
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

/** Class paired with global menu rules — overrides default menu text color for delete rows. */
export const KRONA_MENU_ITEM_DELETE_CLASS = 'krona-menu-item-delete';

export const kronaMenuItemDeleteSx: SxProps = {
	color: '#f87171',
	'& svg': {
		color: 'inherit',
		stroke: 'currentColor',
	},
	'&:hover': {
		bgcolor: 'rgba(248, 113, 113, 0.12)',
		color: '#ef4444',
	},
};

export const kronaDeleteMenuItemProps = {
	className: KRONA_MENU_ITEM_DELETE_CLASS,
	sx: kronaMenuItemDeleteSx,
} as const;

/** Hide native browser spin buttons on number inputs (pair with custom +/- controls). */
export const kronaNumberInputHideSpinnersSx: SxProps = {
	'& input[type="number"]': {
		MozAppearance: 'textfield',
	},
	'& input[type="number"]::-webkit-outer-spin-button, & input[type="number"]::-webkit-inner-spin-button':
		{
			WebkitAppearance: 'none',
			margin: 0,
		},
};

/** 4px separator dot for task meta lines (project · assigned · worked). */
export const kronaMetaDotSx: SxProps = {
	width: 4,
	height: 4,
	borderRadius: '50%',
	bgcolor: 'rgba(255, 255, 255, 0.24)',
	flexShrink: 0,
};

/** Settings / profile panels — glass surface; allow full-height scroll content. */
export const kronaSettingsPanelSx: SxProps = {
	...kronaWidgetCardSx,
	borderRadius: '24px',
	boxShadow: 'none',
	height: 'auto',
	minHeight: 0,
	overflow: 'visible',
	'& .MuiInput-root, & .MuiTextarea-root, & .MuiSelect-root': {
		width: '100%',
		maxWidth: 480,
	},
	'& .MuiButton-root': {
		width: 'fit-content',
		maxWidth: '100%',
		alignSelf: 'flex-start',
	},
	'& .MuiButton-root[data-krona-fill="true"]': {
		width: '100%',
		alignSelf: 'stretch',
		minWidth: 0,
	},
};

export const kronaSettingsInputSx: SxProps = {
	...kronaSearchInputSx,
	width: '100%',
	maxWidth: 480,
	boxShadow: 'none',
	'--Input-focusedThickness': '0px',
	'&::before': { boxShadow: 'none' },
	'&::after': { boxShadow: 'none' },
};

/** Settings form field stack — caps control width on web. */
export const kronaSettingsFieldSx = {
	display: 'flex',
	flexDirection: 'column',
	gap: 0.5,
	width: '100%',
	maxWidth: { xs: '100%', md: 480 },
} as const;

/** Settings action buttons — width hugs content. */
export const kronaSettingsButtonSx = {
	width: 'fit-content',
	maxWidth: '100%',
	alignSelf: 'flex-start',
} as const;

/** Active task / timer tracking chip (dashboard timer widget). */
export const kronaActiveTaskChipSx: SxProps = {
	display: 'inline-flex',
	alignItems: 'center',
	gap: 0.75,
	borderRadius: '999px',
	...kronaTimerSelectedTaskAccentSx,
	px: 1.25,
	py: 0.75,
	maxWidth: '100%',
	minWidth: 0,
	color: '#fff',
	'& svg': {
		flexShrink: 0,
		width: 16,
		height: 16,
	},
};

/** Task name badge in the top nav timer (max 30% of top bar width). */
export const kronaNavTimerTaskBadgeSx: SxProps = {
	display: 'inline-flex',
	alignItems: 'center',
	gap: 0.75,
	minWidth: 0,
	maxWidth: 'calc(var(--krona-top-width, 100vw) * 0.3)',
	borderRadius: '999px',
	border: `1px solid ${kronaAccentColorMix(45)}`,
	bgcolor: kronaAccentColorMix(18, 'var(--krona-widget-bg)'),
	px: 1,
	py: 0.35,
	color: '#fff',
	flexShrink: 1,
	'& svg': {
		flexShrink: 0,
		width: 16,
		height: 16,
	},
};

export const kronaSettingsTabButtonSx = (selected: boolean): SxProps => ({
	...kronaControlTextSx,
	width: 'fit-content',
	maxWidth: '100%',
	borderRadius: '999px',
	fontWeight: 600,
	flexDirection: 'row',
	alignItems: 'center',
	justifyContent: 'center',
	textAlign: 'center',
	py: 1,
	px: { xs: 1.25, md: 2 },
	gap: 0.75,
	minHeight: 40,
	boxShadow: 'none !important',
	outline: 'none',
	border: 'none',
	boxSizing: 'border-box',
	overflow: 'hidden',
	color: selected ? '#fff' : 'var(--krona-text)',
	background: selected ? 'var(--krona-accent-gradient)' : 'transparent',
	backgroundClip: 'border-box',
	'&:hover': {
		background: selected
			? 'var(--krona-accent-gradient-hover)'
			: 'rgba(255, 255, 255, 0.08)',
		border: 'none',
		boxShadow: 'none',
	},
});

/** Routine page content column max widths (view is narrower than editor) */
export const ROUTINE_VIEW_PAGE_MAX_WIDTH = 700;
export const ROUTINE_EDITOR_PAGE_MAX_WIDTH = 720;

export const kronaPrimaryButtonSx: SxProps = {
	...kronaControlTextSx,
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
	'&:disabled, &.Mui-disabled': {
		opacity: 1,
		color: 'rgba(255, 255, 255, 0.48)',
		background:
			'linear-gradient(45deg, color-mix(in srgb, #6320de 24%, transparent) 0%, color-mix(in srgb, #534fff 24%, transparent) 34%, color-mix(in srgb, #15a1f1 24%, transparent) 68%, color-mix(in srgb, #00bdd3 24%, transparent) 100%)',
		boxShadow: 'none',
		cursor: 'not-allowed',
	},
	'&:disabled:hover, &.Mui-disabled:hover': {
		background:
			'linear-gradient(45deg, color-mix(in srgb, #6320de 24%, transparent) 0%, color-mix(in srgb, #534fff 24%, transparent) 34%, color-mix(in srgb, #15a1f1 24%, transparent) 68%, color-mix(in srgb, #00bdd3 24%, transparent) 100%)',
		boxShadow: 'none',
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

export const kronaSearchToolbarButtonSx: SxProps = {
	...kronaPrimaryButtonSx,
	flexShrink: 0,
	whiteSpace: 'nowrap',
	px: 2,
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
	...kronaControlTextSx,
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

/** Destructive action button — red fill for confirm-delete modals and similar. */
export const kronaDeleteButtonSx: SxProps = {
	...kronaControlTextSx,
	borderRadius: '999px',
	fontWeight: 600,
	minHeight: 'var(--krona-control-height)',
	height: 'var(--krona-control-height)',
	maxHeight: 'var(--krona-control-height)',
	bgcolor: '#ef4444',
	color: '#fff',
	border: 'none',
	textTransform: 'none',
	boxShadow: 'none',
	'&:hover': {
		bgcolor: '#dc2626',
		boxShadow: 'none',
	},
	'&:disabled, &.Mui-disabled': {
		opacity: 0.48,
		bgcolor: '#ef4444',
		color: '#fff',
		cursor: 'not-allowed',
	},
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

/** Active / selected state for secondary toggle icon buttons (folder filter, repeatable, etc.). */
export const kronaToggleIconButtonActiveSx: SxProps = {
	color: '#fff',
	borderColor: kronaAccentColorMix(55),
	bgcolor: kronaAccentColorMix(28),
	'&:hover': {
		bgcolor: kronaAccentColorMix(36),
	},
};

export const kronaToggleIconButtonSx = (active: boolean): SxProps => ({
	...kronaSecondaryIconButtonSx,
	...(active ? kronaToggleIconButtonActiveSx : {}),
});

/** Nav bar timer transport controls and matching header icon actions (e.g. feedback). */
export const kronaNavTimerControlSx: SxProps = {
	...kronaSecondaryIconButtonSx,
	flexShrink: 0,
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
	overflow: 'hidden',
};

/** Pill tab inside `kronaTabBarSx` — white label on gradient when active. */
export const kronaTabButtonSx = (active: boolean): SxProps => ({
	...kronaControlTextSx,
	flex: 1,
	minWidth: 0,
	border: 'none',
	outline: 'none',
	cursor: 'pointer',
	fontWeight: 600,
	borderRadius: '999px',
	px: 1,
	fontFamily: 'Poppins, sans-serif',
	color: active ? '#fff' : 'var(--krona-text)',
	background: active ? 'var(--krona-accent-gradient)' : 'transparent',
	backgroundClip: 'border-box',
	boxShadow: 'none',
	transition: 'background 0.2s, color 0.2s',
	'&:hover': {
		background: active
			? 'var(--krona-accent-gradient-hover)'
			: 'var(--krona-secondary-bg)',
		border: 'none',
		boxShadow: 'none',
	},
});

/** Gradient display type shared by timer counter and widget metrics. */
export const kronaMetricGradientTextSx: SxProps = {
	lineHeight: 1.05,
	fontFamily: 'Poppins, sans-serif',
	fontWeight: 600,
	background:
		'linear-gradient(to bottom, var(--krona-text), color-mix(in srgb, var(--krona-text) 64%, transparent))',
	WebkitBackgroundClip: 'text',
	WebkitTextFillColor: 'transparent',
	backgroundClip: 'text',
};

/** Pomodoro timer digits. */
export const kronaTimerCounterSx: SxProps = {
	...kronaMetricGradientTextSx,
	fontSize: { xs: '56px', sm: '68px', md: '76px' },
	letterSpacing: '-1px',
};

/** Single hero metric (e.g. performance widget). */
export const kronaWidgetMetricValueSx: SxProps = {
	...kronaMetricGradientTextSx,
	fontSize: { xs: '36px', md: '44px' },
	letterSpacing: '-0.75px',
};

/** Compact metric in a multi-column widget (e.g. today's progress). */
export const kronaWidgetMetricValueCompactSx: SxProps = {
	...kronaMetricGradientTextSx,
	fontSize: { xs: '28px', md: '34px' },
	letterSpacing: '-0.5px',
};

export const kronaWidgetMetricUnitSx: SxProps = {
	...kronaMetricGradientTextSx,
	fontSize: '0.42em',
	fontWeight: 600,
	letterSpacing: '-0.02em',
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
