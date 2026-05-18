'use client';

import * as React from 'react';

export function HeroDashboardMockup() {
	return (
		<div
			className="krona-float-slow relative w-full max-w-[520px] overflow-hidden rounded-[var(--km-radius-xl)] border border-[var(--km-border)]"
			style={{ background: 'var(--km-mockup-bg)' }}
		>
			<div className="flex h-[min(420px,70vw)] min-h-[320px]">
				<div className="hidden w-14 shrink-0 flex-col gap-2 border-r border-[var(--km-border)] p-2 sm:flex">
					{[0, 1, 2, 3, 4].map((i) => (
						<div
							key={i}
							className="h-8 rounded-lg opacity-40"
							style={{
								background:
									i === 0 ? 'var(--km-gradient)' : 'var(--km-surface)',
							}}
						/>
					))}
				</div>
				<div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
					<div className="mb-4 flex items-center justify-between gap-2">
						<div>
							<p className="text-xs font-medium text-[var(--km-text-muted)]">Today</p>
							<p className="text-lg font-semibold text-[var(--km-text)]">Focus dashboard</p>
						</div>
						<div
							className="rounded-full px-3 py-1 text-xs font-semibold text-white"
							style={{ background: 'var(--km-gradient)' }}
						>
							+12%
						</div>
					</div>
					<div className="grid flex-1 grid-cols-2 gap-3">
						<div
							className="col-span-2 flex flex-col items-center justify-center rounded-2xl border border-[var(--km-border)] p-4 sm:col-span-1"
							style={{ background: 'var(--km-bg-elevated)' }}
						>
							<p className="mb-1 text-xs text-[var(--km-text-muted)]">Pomodoro</p>
							<p className="krona-gradient-text text-4xl font-bold tracking-tight sm:text-5xl">
								24:00
							</p>
							<div className="mt-3 flex gap-2">
								<span className="h-2 w-8 rounded-full bg-emerald-400/80" />
								<span className="h-2 w-8 rounded-full bg-white/15" />
							</div>
						</div>
						<div
							className="col-span-2 flex flex-col rounded-2xl border border-[var(--km-border)] p-3 sm:col-span-1"
							style={{ background: 'var(--km-bg-elevated)' }}
						>
							<p className="mb-2 text-xs font-medium text-[var(--km-text-muted)]">This week</p>
							<div className="flex flex-1 items-end gap-1">
								{[40, 65, 45, 80, 55, 90, 70].map((h, i) => (
									<div
										key={i}
										className="flex-1 rounded-t-md opacity-90"
										style={{
											height: `${h}%`,
											minHeight: '24px',
											background:
												i === 5 ? 'var(--km-gradient)' : 'rgba(99, 32, 222, 0.35)',
										}}
									/>
								))}
							</div>
						</div>
						<div
							className="col-span-2 rounded-2xl border border-[var(--km-border)] p-3"
							style={{ background: 'var(--km-bg-elevated)' }}
						>
							<p className="mb-2 text-xs text-[var(--km-text-muted)]">Tasks</p>
							<div className="space-y-2">
								{['Client proposal', 'Invoice #204', 'Design sprint'].map((t, i) => (
									<div
										key={t}
										className="flex items-center gap-2 rounded-xl px-2 py-1.5"
										style={{
											background:
												i === 0 ? 'rgba(83, 79, 255, 0.15)' : 'transparent',
										}}
									>
										<span
											className="h-3.5 w-3.5 shrink-0 rounded border"
											style={{
												borderColor: i === 0 ? '#534fff' : 'var(--km-border)',
												background: i === 0 ? '#534fff' : 'transparent',
											}}
										/>
										<span className="truncate text-sm text-[var(--km-text)]">{t}</span>
									</div>
								))}
							</div>
						</div>
						<div
							className="col-span-2 grid grid-cols-2 gap-2 rounded-2xl border border-[var(--km-border)] p-3 sm:col-span-2"
							style={{ background: 'var(--km-bg-elevated)' }}
						>
							<div>
								<p className="text-xs text-[var(--km-text-muted)]">Earned</p>
								<p className="text-lg font-bold text-[var(--km-text)]">$4,280</p>
							</div>
							<div className="text-right">
								<p className="text-xs text-[var(--km-text-muted)]">Outstanding</p>
								<p className="text-lg font-bold text-emerald-400">$1,120</p>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}

type FeatureVisualProps = { variant: number };

export function FeatureVisual({ variant }: FeatureVisualProps) {
	const base =
		'relative h-[260px] w-full overflow-hidden rounded-[var(--km-radius-lg)] border border-[var(--km-border)] sm:h-[300px]';
	const inner = 'absolute inset-0 p-4';

	switch (variant) {
		case 0:
			return (
				<div className={base} style={{ background: 'var(--km-mockup-bg)' }}>
					<div className={inner}>
						<p className="text-xs text-[var(--km-text-muted)]">Timer</p>
						<p className="krona-gradient-text mt-2 text-5xl font-bold">25:00</p>
						<div className="mt-6 flex justify-center gap-3">
							<div className="h-12 w-12 rounded-full bg-white/10" />
							<div
								className="h-14 w-14 rounded-full"
								style={{
									background: 'var(--km-gradient)',
									boxShadow: 'var(--krona-accent-shadow)',
								}}
							/>
							<div className="h-12 w-12 rounded-full bg-white/10" />
						</div>
						<div className="mt-8 flex gap-2">
							{['Work', 'Break', 'Long'].map((l, i) => (
								<span
									key={l}
									className="rounded-full px-3 py-1 text-xs font-medium"
									style={{
										background: i === 0 ? 'rgba(83,79,255,0.3)' : 'rgba(255,255,255,0.06)',
										color: 'var(--km-text)',
									}}
								>
									{l}
								</span>
							))}
						</div>
					</div>
				</div>
			);
		case 1:
			return (
				<div className={base} style={{ background: 'var(--km-mockup-bg)' }}>
					<div className={inner}>
						<div className="space-y-2">
							{['Brand refresh', 'Q1 invoices', 'Personal site'].map((t, i) => (
								<div
									key={t}
									className="flex items-center justify-between rounded-xl border border-[var(--km-border)] px-3 py-2.5"
									style={{
										background:
											i === 0 ? 'var(--km-bg-elevated)' : 'rgba(255,255,255,0.03)',
									}}
								>
									<span className="text-sm text-[var(--km-text)]">{t}</span>
									<span className="text-xs text-[var(--km-text-muted)]">●●●</span>
								</div>
							))}
						</div>
					</div>
				</div>
			);
		case 2:
			return (
				<div className={base} style={{ background: 'var(--km-mockup-bg)' }}>
					<div className={inner}>
						<div className="grid grid-cols-7 gap-1 text-center text-[10px] text-[var(--km-text-muted)]">
							{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d) => (
								<span key={d}>{d}</span>
							))}
						</div>
						<div className="mt-2 grid grid-cols-7 gap-1">
							{Array.from({ length: 21 }).map((_, i) => (
								<div
									key={i}
									className="aspect-square rounded-md"
									style={{
										background:
											i % 5 === 0
												? 'linear-gradient(135deg, #6320de55, #00bdd355)'
												: 'rgba(255,255,255,0.04)',
									}}
								/>
							))}
						</div>
					</div>
				</div>
			);
		case 3:
			return (
				<div className={base} style={{ background: 'var(--km-mockup-bg)' }}>
					<div className={inner}>
						<div
							className="absolute left-8 top-10 h-20 w-28 rotate-[-4deg] rounded-lg border border-amber-200/30 p-2"
							style={{ background: '#fef9c3', color: '#422006' }}
						>
							<p className="text-[10px] font-medium">Remember</p>
							<p className="text-xs">Follow up ACME</p>
						</div>
						<div
							className="absolute right-6 top-24 h-16 w-24 rotate-[6deg] rounded-lg border border-white/20 p-2"
							style={{ background: 'var(--km-surface)', color: 'var(--km-text)' }}
						>
							<p className="text-[10px] text-[var(--km-text-muted)]">Ideas</p>
							<p className="text-xs">Landing copy v2</p>
						</div>
					</div>
				</div>
			);
		case 4:
			return (
				<div className={base} style={{ background: 'var(--km-mockup-bg)' }}>
					<div className={inner}>
						<div className="flex h-full flex-col justify-end gap-2">
							<div className="h-24 rounded-xl border border-[var(--km-border)] bg-gradient-to-t from-[#534fff33] to-transparent p-2">
								<div className="flex h-full items-end gap-1">
									{[30, 50, 35, 70, 45, 85, 60].map((h, i) => (
										<div
											key={i}
											className="flex-1 rounded-t"
											style={{
												height: `${h}%`,
												background: 'var(--km-gradient)',
												opacity: 0.5 + i * 0.07,
											}}
										/>
									))}
								</div>
							</div>
							<p className="text-center text-xs text-[var(--km-text-muted)]">
								Consistency · Growth · Rhythm
							</p>
						</div>
					</div>
				</div>
			);
		case 5:
			return (
				<div className={base} style={{ background: 'var(--km-mockup-bg)' }}>
					<div className={inner}>
						<div className="space-y-2">
							{[
								{ label: 'INV-092', amt: '$2,400', st: 'Paid' },
								{ label: 'INV-093', amt: '$890', st: 'Due' },
							].map((row) => (
								<div
									key={row.label}
									className="flex items-center justify-between rounded-xl border border-[var(--km-border)] px-3 py-2"
									style={{ background: 'var(--km-bg-elevated)' }}
								>
									<div>
										<p className="text-xs text-[var(--km-text-muted)]">{row.label}</p>
										<p className="text-sm font-semibold text-[var(--km-text)]">{row.amt}</p>
									</div>
									<span
										className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase"
										style={{
											background:
												row.st === 'Paid'
													? 'rgba(52, 211, 153, 0.2)'
													: 'rgba(251, 191, 36, 0.2)',
											color: row.st === 'Paid' ? '#6ee7b7' : '#fcd34d',
										}}
									>
										{row.st}
									</span>
								</div>
							))}
						</div>
					</div>
				</div>
			);
		default:
			return (
				<div className={base} style={{ background: 'var(--km-mockup-bg)' }}>
					<div className={inner}>
						<div
							className="flex h-full flex-col rounded-xl border border-[var(--km-border)] p-3"
							style={{ background: 'var(--km-bg-elevated)' }}
						>
							<div className="mb-2 flex gap-2">
								<div
									className="h-8 w-8 shrink-0 rounded-full"
									style={{ background: 'var(--km-gradient)' }}
								/>
								<div className="flex-1 space-y-1">
									<div className="h-2 w-[75%] rounded bg-white/10" />
									<div className="h-2 w-[50%] rounded bg-white/10" />
								</div>
							</div>
							<div className="mt-auto space-y-2 rounded-lg bg-black/10 p-2 text-xs leading-relaxed text-[var(--km-text-muted)]">
								<p>
									Try a 90-minute deep work block tomorrow morning. Batch similar tasks to
									reduce context switching.
								</p>
							</div>
						</div>
					</div>
				</div>
			);
	}
}
