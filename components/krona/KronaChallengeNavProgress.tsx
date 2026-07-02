'use client';

import * as React from 'react';
import { Box, Button, LinearProgress, Menu, MenuItem, Typography } from '@mui/joy';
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
import { taskDeepLink } from '@/lib/reminderSync';
import { supabase } from '@/lib/supabaseClient';
import { kronaMenuSx, kronaPrimaryButtonSx } from '@/lib/kronaStyles';

const MENU_OFFSET_PX = 28;
const NAV_CHALLENGE_WIDTH_PX = 120;

export default function KronaChallengeNavProgress() {
	const router = useRouter();
	const anchorRef = React.useRef<HTMLButtonElement>(null);
	const [open, setOpen] = React.useState(false);
	const { challenges, progress, loading } = useChallengesSync();
	const [taskNavById, setTaskNavById] = React.useState(
		new Map<string, { projectId: string | null; status: string | null }>(),
	);

	const challengeTaskIds = React.useMemo(() => {
		const ids = new Set<string>();
		for (const challenge of challenges) {
			if (challenge.challenge_type !== 'tasks') continue;
			for (const taskId of challenge.task_ids) ids.add(taskId);
		}
		return [...ids];
	}, [challenges]);

	const challengeTaskIdsKey = React.useMemo(
		() => challengeTaskIds.slice().sort().join(','),
		[challengeTaskIds],
	);

	React.useEffect(() => {
		if (!challengeTaskIdsKey) {
			setTaskNavById(new Map());
			return;
		}

		const taskIds = challengeTaskIdsKey.split(',');
		let cancelled = false;

		const loadTaskNav = async () => {
			const { data: userRes } = await supabase.auth.getUser();
			const user = userRes.user;
			if (!user || cancelled) return;

			const { data, error } = await supabase
				.from('tasks')
				.select('id, project_id, status')
				.eq('user_id', user.id)
				.in('id', taskIds);

			if (cancelled || error) return;

			setTaskNavById(
				new Map(
					(data ?? []).map((row) => [
						row.id,
						{ projectId: row.project_id ?? null, status: row.status ?? null },
					]),
				),
			);
		};

		void loadTaskNav();

		const onTasksUpdated = () => {
			void loadTaskNav();
		};
		window.addEventListener('krona:tasks-updated', onTasksUpdated);

		return () => {
			cancelled = true;
			window.removeEventListener('krona:tasks-updated', onTasksUpdated);
		};
	}, [challengeTaskIdsKey]);

	const primary = challenges[0];
	const gift = primary ? challengeGift(primary) : undefined;

	const goalHref = React.useCallback(
		(challenge: DailyChallenge) => {
			if (challenge.challenge_type !== 'tasks' || challenge.task_ids.length === 0) {
				return '/challenges';
			}

			const taskId =
				challenge.task_ids.find((id) => taskNavById.get(id)?.status !== 'done') ??
				challenge.task_ids[0];
			const projectId = taskNavById.get(taskId)?.projectId ?? null;
			return taskDeepLink(projectId, taskId) ?? '/challenges';
		},
		[taskNavById],
	);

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
		router.push('/challenges');
	};

	const goToGoal = (challenge: DailyChallenge) => {
		setOpen(false);
		router.push(goalHref(challenge));
	};

	return (
		<>
			<Box
				component="button"
				type="button"
				ref={anchorRef}
				aria-label={DAILY_CHALLENGE_TITLE}
				aria-expanded={open}
				aria-haspopup="menu"
				onClick={() => setOpen((prev) => !prev)}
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
					challenges.map((challenge: DailyChallenge) => {
						const pct = challengeProgressPercent(challenge);
						return (
							<MenuItem
								key={challenge.id}
								onClick={() => goToGoal(challenge)}
								sx={{
									flexDirection: 'column',
									alignItems: 'stretch',
									gap: 0.75,
									py: 1.25,
									borderRadius: '12px',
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
