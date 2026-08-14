'use client';

import * as React from 'react';
import { Box, Button, LinearProgress, Menu, MenuItem, Tooltip, Typography } from '@mui/joy';
import { Trophy } from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
	challengeGift,
	challengeGoalTitle,
	challengeProgressLabel,
	challengeProgressPercent,
	DAILY_CHALLENGE_DESCRIPTION,
	DAILY_CHALLENGE_TITLE,
	type DailyChallenge,
} from '@/lib/challenges';
import { useChallengesSync } from '@/components/challenges/ChallengesSyncContext';
import { useAiChat } from '@/components/ai/AiChatProvider';
import { kronaMenuSx, kronaPrimaryButtonSx } from '@/lib/kronaStyles';

const MENU_OFFSET_PX = 12;
const NAV_CHALLENGE_WIDTH_PX = 120;

export default function KronaChallengeNavProgress() {
	const router = useRouter();
	const { hasAccess } = useAiChat();
	const anchorRef = React.useRef<HTMLButtonElement>(null);
	const [open, setOpen] = React.useState(false);
	const [tooltipOpen, setTooltipOpen] = React.useState(false);
	const { challenges, progress, loading } = useChallengesSync();

	const primary = challenges[0];
	const gift = primary ? challengeGift(primary) : undefined;

	React.useEffect(() => {
		if (!open) return;

		const onPointerDown = (event: PointerEvent) => {
			const target = event.target as Element | null;
			if (!target) return;
			if (anchorRef.current?.contains(target)) return;
			if (target.closest('[role="menu"]')) return;
			setOpen(false);
		};

		window.addEventListener('pointerdown', onPointerDown);
		return () => window.removeEventListener('pointerdown', onPointerDown);
	}, [open]);

	const goToChallenges = () => {
		setOpen(false);
		router.push(hasAccess === false ? '/subscribe?feature=challenges' : '/challenges');
	};

	if (hasAccess === false) {
		return null;
	}

	return (
		<>
			<Tooltip
				title={DAILY_CHALLENGE_TITLE}
				open={tooltipOpen}
				onOpen={() => {
					if (!open) setTooltipOpen(true);
				}}
				onClose={() => setTooltipOpen(false)}
				disableHoverListener={open}
				disableFocusListener={open}
				disableTouchListener
			>
				<Box
					component="button"
					type="button"
					ref={anchorRef}
					data-tour="dashboard-challenges"
					aria-label={DAILY_CHALLENGE_TITLE}
					aria-expanded={open}
					aria-haspopup="menu"
					onClick={() => {
						setTooltipOpen(false);
						setOpen((prev) => !prev);
					}}
					sx={{
						display: 'inline-flex',
						alignItems: 'center',
						justifyContent: 'center',
						width: NAV_CHALLENGE_WIDTH_PX,
						minWidth: NAV_CHALLENGE_WIDTH_PX,
						height: 'var(--krona-control-height)',
						minHeight: 'var(--krona-control-height)',
						px: 0.75,
						borderRadius: '999px',
						border: '1px solid var(--krona-secondary-border)',
						background: 'var(--krona-secondary-bg)',
						cursor: 'pointer',
						flexShrink: 0,
						position: 'relative',
						overflow: 'hidden',
						'&:hover': { opacity: 0.92 },
					}}
				>
					<Box
						sx={{
							position: 'absolute',
							inset: 0,
							width: `${progress}%`,
							background: 'var(--krona-accent-gradient)',
							opacity: 0.35,
							transition: 'width 0.35s ease',
						}}
					/>
					<Box
						sx={{
							position: 'relative',
							zIndex: 1,
							display: 'flex',
							alignItems: 'center',
							gap: 0.5,
							width: '100%',
							px: 0.25,
						}}
					>
						<Trophy size={14} color="var(--krona-text)" aria-hidden />
						<Box
							sx={{
								flex: 1,
								height: 6,
								borderRadius: 999,
								bgcolor: 'var(--krona-progress-track)',
								overflow: 'hidden',
							}}
						>
							<Box
								sx={{
									height: '100%',
									width: `${progress}%`,
									borderRadius: 999,
									background: 'var(--krona-accent-gradient)',
									transition: 'width 0.35s ease',
								}}
							/>
						</Box>
						<Typography
							level="body-xs"
							sx={{
								fontSize: 10,
								fontWeight: 700,
								color: 'var(--krona-text)',
								minWidth: 24,
								textAlign: 'right',
							}}
						>
							{loading ? '…' : `${progress}%`}
						</Typography>
					</Box>
				</Box>
			</Tooltip>

			<Menu
				anchorEl={anchorRef.current}
				open={open}
				onClose={() => setOpen(false)}
				placement="bottom-end"
				slotProps={{
					root: {
						modifiers: [
							{
								name: 'offset',
								options: { offset: [0, MENU_OFFSET_PX] },
							},
						],
					},
				}}
				sx={{
					...kronaMenuSx,
					zIndex: 1400,
					minWidth: 300,
					maxWidth: 360,
					p: 1,
				}}
			>
				<Box sx={{ px: 1.25, pt: 0.75, pb: 1 }}>
					<Typography level="title-sm" sx={{ color: 'var(--krona-text)' }}>
						{DAILY_CHALLENGE_TITLE}
					</Typography>
					<Typography level="body-xs" sx={{ color: 'var(--krona-text-muted)', mt: 0.25 }}>
						{gift
							? `${gift.label} — ${gift.description}`
							: DAILY_CHALLENGE_DESCRIPTION}
					</Typography>
				</Box>

				{challenges.length === 0 ? (
					<MenuItem disabled sx={{ opacity: 0.8 }}>
						No goals yet today
					</MenuItem>
				) : (
					challenges.map((challenge: DailyChallenge) => {
						const pct = challengeProgressPercent(challenge);
						return (
							<MenuItem
								key={challenge.id}
								onClick={goToChallenges}
								sx={{
									flexDirection: 'column',
									alignItems: 'stretch',
									gap: 0.75,
									py: 1.25,
									borderRadius: '16px',
									cursor: 'pointer',
									'&:hover': { bgcolor: 'var(--krona-secondary-bg)' },
								}}
							>
								<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
									<Trophy size={16} color="var(--krona-text)" aria-hidden />
									<Box sx={{ flex: 1, minWidth: 0 }}>
										<Typography
											level="body-sm"
											sx={{
												color: 'var(--krona-text)',
												fontWeight: 600,
												overflow: 'hidden',
												textOverflow: 'ellipsis',
												whiteSpace: 'nowrap',
											}}
										>
											{challengeGoalTitle(challenge)}
										</Typography>
										<Typography level="body-xs" sx={{ color: 'var(--krona-text-muted)' }}>
											{challengeProgressLabel(challenge)}
											{challenge.status === 'completed' ? ' · Done!' : ''}
										</Typography>
									</Box>
									<Typography
										level="body-xs"
										sx={{ color: 'var(--krona-text)', fontWeight: 700 }}
									>
										{pct}%
									</Typography>
								</Box>
								<LinearProgress
									determinate
									value={pct}
									sx={{
										'--LinearProgress-radius': '999px',
										'--LinearProgress-thickness': '6px',
										bgcolor: 'var(--krona-progress-track)',
										'& .MuiLinearProgress-bar': {
											background: 'var(--krona-accent-gradient)',
										},
									}}
								/>
							</MenuItem>
						);
					})
				)}

				<Box sx={{ px: 1, pt: 0.5, pb: 0.75 }}>
					<Button
						size="sm"
						fullWidth
						onClick={goToChallenges}
						sx={kronaPrimaryButtonSx}
					>
						Manage challenges
					</Button>
				</Box>
			</Menu>
		</>
	);
}
