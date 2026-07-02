import type { SxProps } from '@mui/joy/styles/types';
import { kronaMenuSx } from '@/lib/kronaStyles';

export const KRONA_CALENDAR_ACCENT = '#534fff';

export const kronaCalendarPopoverSx: SxProps = {
	...kronaMenuSx,
	borderRadius: '24px',
	border: '1px solid color-mix(in srgb, #534fff 36%, transparent)',
	bgcolor: '#0f1129',
	p: 3,
	minWidth: 0,
	boxShadow: '0 24px 48px rgba(0, 0, 0, 0.32)',
};

/** Shared react-day-picker styling for Krona calendar popovers. */
export const kronaCalendarDayPickerSx: SxProps = {
	'& .rdp-root': {
		'--rdp-accent-color': KRONA_CALENDAR_ACCENT,
		'--rdp-accent-background-color':
			'color-mix(in srgb, #534fff 16%, transparent)',
		color: '#fff',
	},
	'& .rdp-months': { justifyContent: 'center' },
	'& .rdp-month': { gap: 1 },
	'& .rdp-month_caption': {
		display: 'flex',
		justifyContent: 'center',
		alignItems: 'center',
		fontWeight: 700,
		fontSize: 15,
		mb: 0.75,
		minHeight: 32,
		color: '#fff',
	},
	'& .rdp-nav': {
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'space-between',
		width: '100%',
		mb: 0.75,
	},
	'& .rdp-button_previous, & .rdp-button_next': {
		border: 'none',
		bgcolor: 'transparent',
		color: KRONA_CALENDAR_ACCENT,
		borderRadius: '10px',
		width: 32,
		height: 32,
		cursor: 'pointer',
		'&:hover': {
			bgcolor: 'color-mix(in srgb, #534fff 14%, transparent)',
		},
	},
	'& .rdp-weekdays, & .rdp-week': {
		display: 'flex',
		width: '100%',
	},
	'& .rdp-weekday': {
		flex: 1,
		textAlign: 'center',
		fontSize: 12,
		color: 'rgba(255,255,255,0.48)',
		fontWeight: 500,
		textTransform: 'capitalize',
	},
	'& .rdp-day': {
		flex: 1,
		display: 'flex',
		justifyContent: 'center',
		p: 0.25,
	},
	'& .rdp-day_button': {
		border: '1px solid transparent',
		borderRadius: '10px',
		width: 36,
		height: 36,
		bgcolor: 'transparent',
		color: '#fff',
		fontSize: 14,
		fontWeight: 500,
		cursor: 'pointer',
		'&:hover': {
			bgcolor: 'color-mix(in srgb, #534fff 12%, transparent)',
		},
	},
	'& .rdp-selected .rdp-day_button': {
		border: `1px solid ${KRONA_CALENDAR_ACCENT}`,
		bgcolor: 'color-mix(in srgb, #534fff 14%, transparent)',
		color: '#fff',
		'&:hover': {
			bgcolor: 'color-mix(in srgb, #534fff 22%, transparent)',
		},
	},
	'& .rdp-today:not(.rdp-selected) .rdp-day_button': {
		border: '1px solid color-mix(in srgb, #534fff 45%, transparent)',
	},
	'& .rdp-outside .rdp-day_button': {
		color: 'rgba(255,255,255,0.36)',
		opacity: 1,
	},
	'& .rdp-disabled .rdp-day_button': {
		color: 'rgba(255,255,255,0.24)',
		cursor: 'not-allowed',
	},
};

/** Tailwind classes for shadcn Popover calendar surfaces. */
export const kronaCalendarPopoverClassName =
	'rounded-3xl border border-[color-mix(in_srgb,#534fff_36%,transparent)] bg-[#0f1129] p-6 text-white shadow-[0_24px_48px_rgba(0,0,0,0.32)]';
