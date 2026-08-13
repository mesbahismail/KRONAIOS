'use client';

import * as React from 'react';
import { Box, Tooltip, Typography } from '@mui/joy';
import { Check } from 'lucide-react';
import {
	applyKronaTheme,
	getKronaTheme,
	KRONA_THEME_CHANGE_EVENT,
	KRONA_THEME_LABELS,
	KRONA_THEME_PRIMARIES,
	KRONA_THEME_SEASONS,
	type KronaThemeChangeDetail,
	type KronaThemeSeason,
} from '@/lib/kronaTheme';
import { KRONA_DROPDOWN_POPOVER_Z_INDEX } from '@/lib/kronaStyles';

const DISC_SIZE = 28;
const RING_PX = 1;

export default function KronaThemePicker() {
	const [season, setSeason] = React.useState<KronaThemeSeason>('autumn');

	React.useEffect(() => {
		setSeason(getKronaTheme());
		const onThemeChange = (event: Event) => {
			const detail = (event as CustomEvent<KronaThemeChangeDetail>).detail;
			setSeason(detail?.theme ?? getKronaTheme());
		};
		window.addEventListener(KRONA_THEME_CHANGE_EVENT, onThemeChange);
		return () =>
			window.removeEventListener(KRONA_THEME_CHANGE_EVENT, onThemeChange);
	}, []);

	return (
		<Box
			sx={{
				px: 2,
				py: 1.25,
				display: 'flex',
				flexDirection: 'column',
				alignItems: 'flex-start',
				gap: 1,
			}}
			onClick={(e) => e.stopPropagation()}
			onMouseDown={(e) => e.stopPropagation()}
		>
			<Typography
				level="body-sm"
				sx={{ color: 'var(--krona-text)', fontSize: '14px' }}
			>
				Theme
			</Typography>
			<Box
				role="radiogroup"
				aria-label="Theme"
				sx={{
					display: 'flex',
					alignItems: 'center',
					gap: 1.25,
				}}
			>
				{KRONA_THEME_SEASONS.map((id) => {
					const selected = season === id;
					const label = KRONA_THEME_LABELS[id];
					const primary = KRONA_THEME_PRIMARIES[id];
					return (
						<Tooltip
							key={id}
							title={label}
							placement="top"
							arrow
							disableInteractive
							enterDelay={120}
							slotProps={{
								root: {
									sx: {
										zIndex: KRONA_DROPDOWN_POPOVER_Z_INDEX + 20,
										pointerEvents: 'none',
									},
								},
							}}
						>
							<span style={{ display: 'inline-flex', lineHeight: 0 }}>
								<Box
									component="button"
									type="button"
									role="radio"
									aria-checked={selected}
									aria-label={label}
									onClick={() => {
										if (season === id) return;
										setSeason(id);
										applyKronaTheme(id);
									}}
									sx={{
										width: DISC_SIZE + RING_PX * 2,
										height: DISC_SIZE + RING_PX * 2,
										p: `${RING_PX}px`,
										border: 'none',
										borderRadius: '999px',
										cursor: 'pointer',
										flexShrink: 0,
										background: 'transparent',
										transition: 'background 0.15s ease',
										'&:hover, &:focus-visible': {
											outline: 'none',
											background:
												'color-mix(in srgb, var(--krona-text) 55%, transparent)',
										},
									}}
								>
									<Box
										sx={{
											position: 'relative',
											width: DISC_SIZE,
											height: DISC_SIZE,
											borderRadius: 'inherit',
											display: 'flex',
											alignItems: 'center',
											justifyContent: 'center',
											background: primary,
											boxShadow:
											'inset 0 0 0 1px color-mix(in srgb, #000 18%, transparent)',
										}}
									>
										{selected ? (
											<Check
												size={14}
												strokeWidth={2.75}
												color="#fff"
												aria-hidden
												style={{
												filter: 'drop-shadow(0 1px 1px rgba(0,0,0,0.45))',
												}}
											/>
										) : null}
									</Box>
								</Box>
							</span>
						</Tooltip>
					);
				})}
			</Box>
		</Box>
	);
}
