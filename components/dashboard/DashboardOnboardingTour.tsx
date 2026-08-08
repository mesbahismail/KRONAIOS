'use client';

import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
	Box,
	Button,
	FormControl,
	FormLabel,
	IconButton,
	Input,
	Modal,
	ModalDialog,
	Typography,
} from '@mui/joy';
import {
	FolderKanban,
	Sparkles,
	Timer,
	TrendingUp,
	UserRound,
	X,
	type LucideIcon,
} from 'lucide-react';
import { saveOnboardingExtrasAction } from '@/app/onboarding/actions';
import {
	kronaModalCloseButtonSx,
	kronaModalDialogSx,
	kronaPrimaryButtonSx,
	kronaSecondaryButtonSx,
} from '@/lib/kronaStyles';
import {
	clearOnboardingDone,
	markOnboardingDone,
	ONBOARDING_QUERY_PARAM,
	ONBOARDING_STEPS,
	shouldLaunchOnboarding,
	type OnboardingStepIcon,
} from '@/lib/onboarding';

const STEP_ICONS: Record<OnboardingStepIcon, LucideIcon> = {
	sparkles: Sparkles,
	folderKanban: FolderKanban,
	timer: Timer,
	trendingUp: TrendingUp,
};

type Phase = 'about' | 'guide';

export default function DashboardOnboardingTour() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const [open, setOpen] = React.useState(false);
	const [phase, setPhase] = React.useState<Phase>('about');
	const [stepIndex, setStepIndex] = React.useState(0);
	const [mounted, setMounted] = React.useState(false);
	const [job, setJob] = React.useState('');
	const [country, setCountry] = React.useState('');
	const [savingExtras, setSavingExtras] = React.useState(false);

	const step = ONBOARDING_STEPS[stepIndex];
	const isFirst = stepIndex <= 0;
	const isLast = stepIndex >= ONBOARDING_STEPS.length - 1;
	const Icon = step ? STEP_ICONS[step.icon] : Sparkles;

	const stripOnboardingQuery = React.useCallback(() => {
		if (searchParams.get(ONBOARDING_QUERY_PARAM) !== '1') return;
		const url = new URL(window.location.href);
		url.searchParams.delete(ONBOARDING_QUERY_PARAM);
		router.replace(url.pathname + (url.search ? url.search : ''), {
			scroll: false,
		});
	}, [router, searchParams]);

	const finish = React.useCallback(() => {
		markOnboardingDone();
		setOpen(false);
		stripOnboardingQuery();
	}, [stripOnboardingQuery]);

	const continueToGuide = React.useCallback(async () => {
		setSavingExtras(true);
		try {
			await saveOnboardingExtrasAction({ job, country });
		} catch {
			// Non-blocking — tour should still continue.
		} finally {
			setSavingExtras(false);
			setPhase('guide');
			setStepIndex(0);
		}
	}, [job, country]);

	const goNext = React.useCallback(() => {
		if (isLast) {
			finish();
			return;
		}
		setStepIndex((i) => Math.min(i + 1, ONBOARDING_STEPS.length - 1));
	}, [finish, isLast]);

	const goPrev = React.useCallback(() => {
		if (isFirst) {
			setPhase('about');
			return;
		}
		setStepIndex((i) => Math.max(i - 1, 0));
	}, [isFirst]);

	React.useEffect(() => {
		setMounted(true);
	}, []);

	React.useEffect(() => {
		if (!mounted) return;
		const params = new URLSearchParams(searchParams.toString());
		if (!shouldLaunchOnboarding(params)) {
			setOpen(false);
			return;
		}
		// New signup / email confirm signals beat a stale "done" from a prior account.
		clearOnboardingDone();
		const t = window.setTimeout(() => {
			setPhase('about');
			setStepIndex(0);
			setJob('');
			setCountry('');
			setOpen(true);
		}, 350);
		return () => window.clearTimeout(t);
	}, [mounted, searchParams]);

	React.useEffect(() => {
		if (!open) return;
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') finish();
			if (phase === 'about') {
				if (e.key === 'Enter') void continueToGuide();
				return;
			}
			if (e.key === 'ArrowRight' || e.key === 'Enter') goNext();
			if (e.key === 'ArrowLeft') goPrev();
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, [open, phase, finish, goNext, goPrev, continueToGuide]);

	if (!mounted) return null;
	if (phase === 'guide' && !step) return null;

	return (
		<Modal
			open={open}
			onClose={(_event, reason) => {
				if (reason === 'backdropClick') return;
				finish();
			}}
		>
			<ModalDialog
				sx={{
					...kronaModalDialogSx,
					position: 'relative',
					textAlign: phase === 'about' ? 'left' : 'center',
					overflow: 'hidden',
					maxWidth: 440,
				}}
				aria-labelledby="get-started-guide-title"
				aria-describedby="get-started-guide-body"
			>
				<IconButton
					variant="plain"
					onClick={finish}
					aria-label="Close get started guide"
					sx={kronaModalCloseButtonSx}
				>
					<X size={18} />
				</IconButton>

				{phase === 'about' ? (
					<>
						<Box
							sx={{
								mx: 'auto',
								mt: 1,
								mb: 2.5,
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								width: 64,
								height: 64,
								borderRadius: '20px',
								border: '1px solid var(--krona-surface-border)',
								background: 'var(--krona-secondary-bg)',
								color: '#fff',
							}}
						>
							<UserRound size={28} strokeWidth={1.75} aria-hidden />
						</Box>

						<Typography
							id="get-started-guide-title"
							level="h3"
							sx={{
								color: 'var(--krona-text)',
								fontWeight: 600,
								mb: 0.5,
								pr: 3,
								textAlign: 'center',
							}}
						>
							A bit about you
						</Typography>
						<Typography
							id="get-started-guide-body"
							level="body-md"
							sx={{
								color: 'var(--krona-text-muted)',
								lineHeight: 1.6,
								mb: 2.5,
								textAlign: 'center',
							}}
						>
							Optional — helps personalize Krona. You can skip and change this
							later in settings.
						</Typography>

						<Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.75, mb: 3 }}>
							<FormControl>
								<FormLabel sx={{ color: 'var(--krona-text-muted)' }}>
									Job / role
								</FormLabel>
								<Input
									value={job}
									onChange={(e) => setJob(e.target.value)}
									placeholder="e.g. Freelance designer"
									disabled={savingExtras}
									sx={{
										bgcolor: 'var(--krona-secondary-bg)',
										borderColor: 'var(--krona-surface-border)',
									}}
								/>
							</FormControl>
							<FormControl>
								<FormLabel sx={{ color: 'var(--krona-text-muted)' }}>
									Country
								</FormLabel>
								<Input
									value={country}
									onChange={(e) => setCountry(e.target.value)}
									placeholder="e.g. United States"
									disabled={savingExtras}
									sx={{
										bgcolor: 'var(--krona-secondary-bg)',
										borderColor: 'var(--krona-surface-border)',
									}}
								/>
							</FormControl>
						</Box>

						<Box sx={{ display: 'flex', gap: 1.5 }}>
							<Button
								variant="outlined"
								onClick={() => {
									setJob('');
									setCountry('');
									setPhase('guide');
									setStepIndex(0);
								}}
								disabled={savingExtras}
								sx={{ ...kronaSecondaryButtonSx, flex: 1 }}
							>
								Skip
							</Button>
							<Button
								onClick={() => void continueToGuide()}
								loading={savingExtras}
								sx={{ ...kronaPrimaryButtonSx, flex: 1 }}
							>
								Continue
							</Button>
						</Box>
					</>
				) : (
					<>
						<Box
							sx={{
								mx: 'auto',
								mt: 1,
								mb: 2.5,
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								width: 64,
								height: 64,
								borderRadius: '20px',
								border: '1px solid var(--krona-surface-border)',
								background: 'var(--krona-secondary-bg)',
								color: '#fff',
							}}
						>
							<Icon size={28} strokeWidth={1.75} aria-hidden />
						</Box>

						<Typography
							id="get-started-guide-title"
							level="h3"
							sx={{
								color: 'var(--krona-text)',
								fontWeight: 600,
								mb: 0.5,
								pr: 3,
							}}
						>
							{step.title}
						</Typography>
						<Typography
							id="get-started-guide-body"
							level="body-md"
							sx={{
								color: 'var(--krona-text-muted)',
								lineHeight: 1.6,
								minHeight: '4.8em',
								mb: 3,
							}}
						>
							{step.body}
						</Typography>

						<Box
							sx={{
								display: 'flex',
								alignItems: 'center',
								gap: 4,
							}}
						>
							<Button
								variant="outlined"
								onClick={goPrev}
								sx={{
									...kronaSecondaryButtonSx,
									flex: 1,
								}}
							>
								Previous
							</Button>
							<Box
								sx={{
									display: 'flex',
									justifyContent: 'center',
									alignItems: 'center',
									gap: 1,
									flexShrink: 0,
									px: 2.5,
								}}
								role="tablist"
								aria-label="Guide slides"
							>
								{ONBOARDING_STEPS.map((s, i) => {
									const active = i === stepIndex;
									return (
										<Box
											key={s.id}
											component="button"
											type="button"
											aria-label={`Go to slide ${i + 1}`}
											aria-current={active ? 'step' : undefined}
											onClick={() => setStepIndex(i)}
											sx={{
												width: active ? 18 : 8,
												height: 8,
												borderRadius: 999,
												border: 'none',
												p: 0,
												cursor: 'pointer',
												bgcolor: active
													? 'var(--krona-accent)'
													: 'color-mix(in srgb, var(--krona-text-muted) 45%, transparent)',
												transition:
													'width 0.2s ease, background-color 0.2s ease',
											}}
										/>
									);
								})}
							</Box>
							<Button onClick={goNext} sx={{ ...kronaPrimaryButtonSx, flex: 1 }}>
								{isLast ? 'Get started' : 'Next'}
							</Button>
						</Box>
					</>
				)}
			</ModalDialog>
		</Modal>
	);
}
