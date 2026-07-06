'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';
import { useRouter, useSearchParams } from 'next/navigation';
import { Box, Button, Typography } from '@mui/joy';
import { kronaPrimaryButtonSx, kronaSecondaryButtonSx } from '@/lib/kronaStyles';
import {
	markOnboardingDone,
	ONBOARDING_QUERY_PARAM,
	ONBOARDING_STEPS,
	readOnboardingDone,
	shouldLaunchOnboarding,
	type OnboardingStep,
} from '@/lib/onboarding';

type SpotlightRect = {
	top: number;
	left: number;
	width: number;
	height: number;
};

function getTargetRect(selector: string | undefined): SpotlightRect | null {
	if (!selector || typeof document === 'undefined') return null;
	const el = document.querySelector(`[data-tour="${selector}"]`);
	if (!el) return null;
	const r = el.getBoundingClientRect();
	const pad = 8;
	return {
		top: Math.max(8, r.top - pad),
		left: Math.max(8, r.left - pad),
		width: r.width + pad * 2,
		height: r.height + pad * 2,
	};
}

function tooltipPosition(
	rect: SpotlightRect | null,
	placement: OnboardingStep['placement'],
) {
	const margin = 16;
	const cardW = 320;
	const cardH = 200;
	const vw = typeof window !== 'undefined' ? window.innerWidth : 1200;
	const vh = typeof window !== 'undefined' ? window.innerHeight : 800;

	if (!rect || placement === 'center') {
		return {
			top: Math.max(margin, (vh - cardH) / 2),
			left: Math.max(margin, (vw - cardW) / 2),
			maxWidth: Math.min(cardW, vw - margin * 2),
		};
	}

	let top = rect.top + rect.height + 12;
	let left = rect.left;

	if (placement === 'top') {
		top = rect.top - cardH - 12;
	}
	if (placement === 'left') {
		left = rect.left - cardW - 12;
		top = rect.top;
	}
	if (placement === 'right') {
		left = rect.left + rect.width + 12;
		top = rect.top;
	}
	if (placement === 'bottom') {
		top = rect.top + rect.height + 12;
		left = rect.left;
	}

	top = Math.min(Math.max(margin, top), vh - cardH - margin);
	left = Math.min(Math.max(margin, left), vw - cardW - margin);

	return { top, left, maxWidth: Math.min(cardW, vw - margin * 2) };
}

export default function DashboardOnboardingTour() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const [active, setActive] = React.useState(false);
	const [stepIndex, setStepIndex] = React.useState(0);
	const [rect, setRect] = React.useState<SpotlightRect | null>(null);
	const [mounted, setMounted] = React.useState(false);

	const step = ONBOARDING_STEPS[stepIndex];
	const isLast = stepIndex >= ONBOARDING_STEPS.length - 1;

	const finish = React.useCallback(() => {
		markOnboardingDone();
		setActive(false);
		if (searchParams.get(ONBOARDING_QUERY_PARAM) === '1') {
			const url = new URL(window.location.href);
			url.searchParams.delete(ONBOARDING_QUERY_PARAM);
			router.replace(url.pathname + (url.search ? url.search : ''), { scroll: false });
		}
	}, [router, searchParams]);

	const goNext = React.useCallback(() => {
		if (isLast) {
			finish();
			return;
		}
		setStepIndex((i) => i + 1);
	}, [finish, isLast]);

	const skip = React.useCallback(() => {
		finish();
	}, [finish]);

	React.useEffect(() => {
		setMounted(true);
	}, []);

	React.useEffect(() => {
		if (!mounted) return;
		if (readOnboardingDone()) {
			setActive(false);
			return;
		}
		const params = new URLSearchParams(searchParams.toString());
		if (shouldLaunchOnboarding(params)) {
			const t = window.setTimeout(() => {
				setStepIndex(0);
				setActive(true);
			}, 400);
			return () => window.clearTimeout(t);
		}
		setActive(false);
	}, [mounted, searchParams]);

	React.useEffect(() => {
		if (!active || !step) return;

		const update = () => {
			const target = step.placement === 'center' ? undefined : step.target;
			const next = getTargetRect(target);
			setRect(next);
			if (target) {
				const el = document.querySelector(`[data-tour="${target}"]`);
				el?.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
			}
		};

		update();
		const t = window.setTimeout(update, 350);
		window.addEventListener('resize', update);
		window.addEventListener('scroll', update, true);
		return () => {
			window.clearTimeout(t);
			window.removeEventListener('resize', update);
			window.removeEventListener('scroll', update, true);
		};
	}, [active, step, stepIndex]);

	React.useEffect(() => {
		if (!active) return;
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') skip();
			if (e.key === 'Enter') goNext();
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, [active, goNext, skip]);

	if (!mounted || !active || !step) return null;

	const tooltip = tooltipPosition(rect, step.placement);
	const showSpotlight = step.placement !== 'center' && rect;

	return createPortal(
		<Box
			sx={{
				position: 'fixed',
				inset: 0,
				zIndex: 1600,
				pointerEvents: 'none',
			}}
			role="dialog"
			aria-modal="true"
			aria-label="Getting started tour"
		>
			{showSpotlight && rect ? (
				<Box
					sx={{
						position: 'fixed',
						top: rect.top,
						left: rect.left,
						width: rect.width,
						height: rect.height,
						borderRadius: '16px',
						boxShadow: '0 0 0 9999px rgba(8, 6, 18, 0.62)',
						pointerEvents: 'none',
						transition: 'top 0.25s ease, left 0.25s ease, width 0.25s ease, height 0.25s ease',
						zIndex: 1601,
					}}
				/>
			) : (
				<Box
					sx={{
						position: 'fixed',
						inset: 0,
						bgcolor: 'rgba(8, 6, 18, 0.62)',
						zIndex: 1601,
					}}
				/>
			)}

			<Box
				sx={{
					position: 'fixed',
					top: tooltip.top,
					left: tooltip.left,
					maxWidth: tooltip.maxWidth,
					zIndex: 1602,
					borderRadius: '16px',
					border: '1px solid var(--krona-surface-border)',
					background: 'var(--krona-surface-bg)',
					backdropFilter: 'blur(20px) saturate(160%)',
					p: 2.5,
					boxShadow: 'none',
					transition: 'top 0.25s ease, left 0.25s ease',
					pointerEvents: 'auto',
				}}
			>
				<Typography
					level="body-xs"
					sx={{ color: 'var(--krona-text-muted)', mb: 0.75, fontWeight: 600 }}
				>
					Step {stepIndex + 1} of {ONBOARDING_STEPS.length}
				</Typography>
				<Typography level="title-lg" sx={{ color: 'var(--krona-text)', mb: 1 }}>
					{step.title}
				</Typography>
				<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)', lineHeight: 1.55 }}>
					{step.body}
				</Typography>
				<Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, mt: 2.5 }}>
					<Button variant="plain" onClick={skip} sx={{ color: 'var(--krona-text-muted)' }}>
						Skip tour
					</Button>
					<Box sx={{ display: 'flex', gap: 1 }}>
						{stepIndex > 0 && (
							<Button
								variant="outlined"
								onClick={() => setStepIndex((i) => i - 1)}
								sx={kronaSecondaryButtonSx}
							>
								Back
							</Button>
						)}
						<Button onClick={goNext} sx={kronaPrimaryButtonSx}>
							{isLast ? 'Get started' : 'Next'}
						</Button>
					</Box>
				</Box>
			</Box>
		</Box>,
		document.body,
	);
}
