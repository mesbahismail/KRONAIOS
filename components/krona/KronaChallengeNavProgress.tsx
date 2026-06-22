'use client';

import * as React from 'react';
import { Box, Button, LinearProgress, Menu, MenuItem, Typography } from '@mui/joy';
import { Trophy } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabaseClient';
import {
	aggregateProgressPercent,
	challengeGift,
	challengeProgressLabel,
	challengeProgressPercent,
	DAILY_CHALLENGE_DESCRIPTION,
	DAILY_CHALLENGE_TITLE,
	ensureRepeatDailyFocusChallenge,
	fetchDailyChallenges,
	pickPrimaryChallenge,
	syncDailyChallengeProgress,
	type DailyChallenge,
} from '@/lib/challenges';
import { kronaMenuSx, kronaPrimaryButtonSx } from '@/lib/kronaStyles';

const MENU_OFFSET_PX = 28;
const NAV_CHALLENGE_WIDTH_PX = 120;

export default function KronaChallengeNavProgress() {
	const router = useRouter();
	const anchorRef = React.useRef<HTMLButtonElement>(null);
	const [open, setOpen] = React.useState(false);
	const [challenges, setChallenges] = React.useState<DailyChallenge[]>([]);
	const [loading, setLoading] = React.useState(true);

	const reload = React.useCallback(async () => {
		const { data: userRes } = await supabase.auth.getUser();
		const user = userRes.user;
		if (!user) {
			setLoading(false);
			return;
		}

		const rows = await fetchDailyChallenges({ userId: user.id });
		setChallenges(rows);
		setLoading(false);

		void (async () => {
			await Promise.all([
				syncDailyChallengeProgress(undefined, { userId: user.id }),
				ensureRepeatDailyFocusChallenge({ userId: user.id }),
			]);
			setChallenges(await fetchDailyChallenges({ userId: user.id }));
		})();
	}, []);

	React.useEffect(() => {
		void reload();
	}, [reload]);

	React.useEffect(() => {
		const onRefresh = () => {
			void reload();
		};
		window.addEventListener('krona:tasks-updated', onRefresh);
		window.addEventListener('krona:sessions-updated', onRefresh);
		window.addEventListener('krona:challenges-updated', onRefresh);
		return () => {
			window.removeEventListener('krona:tasks-updated', onRefresh);
			window.removeEventListener('krona:sessions-updated', onRefresh);
			window.removeEventListener('krona:challenges-updated', onRefresh);
		};
	}, [reload]);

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

	const primary = pickPrimaryChallenge(challenges);
	const progress = aggregateProgressPercent(challenges);
	const gift = primary ? challengeGift(primary) : undefined;

	return (
		<>
			<Box
				component="button"
				type="button"
				ref={anchorRef}
				aria-label={DAILY_CHALLENGE_TITLE}
				aria-expanded={open}
				aria-haspopup="menu"
				onClick={() => {
					setOpen((prev) => !prev);
					void reload();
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
							bgcolor: 'rgba(255,255,255,0.12)',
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

			<Menu
				anchorEl={anchorRef.current}
				open={open}
				onClose={() => setOpen(false)}
				placement="bottom-end"
				modifiers={[
					{
						name: 'offset',
						options: { offset: [0, MENU_OFFSET_PX] },
					},
				]}
				sx={{
					...kronaMenuSx,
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
					challenges.map((challenge) => {
						const pct = challengeProgressPercent(challenge);
						return (
							<MenuItem
								key={challenge.id}
								onClick={() => setOpen(false)}
								sx={{
									flexDirection: 'column',
									alignItems: 'stretch',
									gap: 0.75,
									py: 1.25,
									borderRadius: '12px',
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
											{DAILY_CHALLENGE_TITLE}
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
										bgcolor: 'rgba(255,255,255,0.08)',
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
						onClick={() => {
							setOpen(false);
							router.push('/challenges');
						}}
						sx={kronaPrimaryButtonSx}
					>
						Manage challenges
					</Button>
				</Box>
			</Menu>
		</>
	);
}
