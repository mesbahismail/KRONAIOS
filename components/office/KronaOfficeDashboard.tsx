'use client';

import * as React from 'react';
import { Box, Button, LinearProgress, Sheet, Typography } from '@mui/joy';
import {
	Briefcase,
	Globe2,
	Percent,
	RefreshCw,
	UserCheck,
	Users,
	Crown,
	Cake,
	Megaphone,
	MousePointerClick,
	Target,
	CalendarDays,
} from 'lucide-react';

import type {
	OfficeLeadRow,
	OfficeMetrics,
	OfficeRankItem,
} from '@/lib/officeMetricsTypes';
import {
	kronaPrimaryButtonSx,
	kronaWidgetCardSx,
	kronaWidgetPaddingSx,
} from '@/lib/kronaStyles';
import type { SxProps } from '@mui/joy/styles/types';

function formatCount(n: number): string {
	return new Intl.NumberFormat('en-US').format(n);
}

function formatPercent(n: number): string {
	return `${n.toFixed(n % 1 === 0 ? 0 : 1)}%`;
}

function formatLeadWhen(iso: string): string {
	const ms = Date.parse(iso);
	if (!Number.isFinite(ms)) return '—';
	try {
		return new Intl.DateTimeFormat(undefined, {
			month: 'short',
			day: 'numeric',
			hour: 'numeric',
			minute: '2-digit',
		}).format(new Date(ms));
	} catch {
		return iso;
	}
}

const officeMetricCardSx = {
	...kronaWidgetCardSx,
	...kronaWidgetPaddingSx,
	minHeight: 128,
	display: 'flex',
	flexDirection: 'column',
	gap: 1,
} as SxProps;

const officeRankCardSx = {
	...kronaWidgetCardSx,
	...kronaWidgetPaddingSx,
	minHeight: 280,
	display: 'flex',
	flexDirection: 'column',
} as SxProps;

function MetricCard({
	label,
	value,
	hint,
	icon: Icon,
}: {
	label: string;
	value: string;
	hint?: string;
	icon: React.ComponentType<{ size?: number; color?: string; 'aria-hidden'?: boolean }>;
}) {
	return (
		<Sheet variant="plain" sx={officeMetricCardSx}>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
				<Box
					sx={{
						width: 32,
						height: 32,
						borderRadius: '10px',
						display: 'grid',
						placeItems: 'center',
						bgcolor: 'color-mix(in srgb, var(--krona-accent) 16%, transparent)',
						color: 'var(--krona-accent)',
						flexShrink: 0,
					}}
				>
					<Icon size={16} aria-hidden />
				</Box>
				<Typography
					level="body-xs"
					sx={{
						color: 'var(--krona-text-muted)',
						fontWeight: 600,
						textTransform: 'uppercase',
						letterSpacing: '0.06em',
					}}
				>
					{label}
				</Typography>
			</Box>
			<Typography
				level="h2"
				sx={{
					color: 'var(--krona-text)',
					fontWeight: 700,
					fontSize: { xs: '1.75rem', md: '2rem' },
					lineHeight: 1.15,
					mt: 0.5,
				}}
			>
				{value}
			</Typography>
			{hint ? (
				<Typography level="body-xs" sx={{ color: 'var(--krona-text-muted)' }}>
					{hint}
				</Typography>
			) : null}
		</Sheet>
	);
}

function RankWidget({
	title,
	subtitle,
	items,
	emptyLabel,
	icon: Icon,
}: {
	title: string;
	subtitle?: string;
	items: OfficeRankItem[];
	emptyLabel: string;
	icon: React.ComponentType<{ size?: number; 'aria-hidden'?: boolean }>;
}) {
	const max = Math.max(1, ...items.map((item) => item.count));

	return (
		<Sheet variant="plain" sx={officeRankCardSx}>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
				<Icon size={16} aria-hidden />
				<Typography
					level="title-md"
					sx={{ color: 'var(--krona-text)', fontWeight: 650 }}
				>
					{title}
				</Typography>
			</Box>
			{subtitle ? (
				<Typography level="body-xs" sx={{ color: 'var(--krona-text-muted)', mb: 2 }}>
					{subtitle}
				</Typography>
			) : (
				<Box sx={{ mb: 2 }} />
			)}

			{items.length === 0 ? (
				<Box
					sx={{
						flex: 1,
						display: 'grid',
						placeItems: 'center',
						color: 'var(--krona-text-muted)',
						textAlign: 'center',
						px: 2,
					}}
				>
					<Typography level="body-sm">{emptyLabel}</Typography>
				</Box>
			) : (
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
					{items.map((item) => (
						<Box key={item.label}>
							<Box
								sx={{
									display: 'flex',
									alignItems: 'baseline',
									justifyContent: 'space-between',
									gap: 1,
									mb: 0.5,
								}}
							>
								<Typography
									level="body-sm"
									sx={{
										color: 'var(--krona-text)',
										fontWeight: 550,
										overflow: 'hidden',
										textOverflow: 'ellipsis',
										whiteSpace: 'nowrap',
									}}
								>
									{item.label}
								</Typography>
								<Typography
									level="body-xs"
									sx={{ color: 'var(--krona-text-muted)', flexShrink: 0 }}
								>
									{formatCount(item.count)} · {formatPercent(item.percent)}
								</Typography>
							</Box>
							<LinearProgress
								determinate
								value={Math.max(4, (item.count / max) * 100)}
								sx={{
									'--LinearProgress-radius': '999px',
									'--LinearProgress-thickness': '8px',
									bgcolor: 'var(--krona-progress-track)',
									'&::before': {
										background: 'var(--krona-accent-gradient)',
										backgroundColor: 'transparent',
									},
								}}
							/>
						</Box>
					))}
				</Box>
			)}
		</Sheet>
	);
}

function RecentLeadsTable({ rows }: { rows: OfficeLeadRow[] }) {
	return (
		<Sheet variant="plain" sx={{ ...officeRankCardSx, minHeight: 320 }}>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
				<Megaphone size={16} aria-hidden />
				<Typography
					level="title-md"
					sx={{ color: 'var(--krona-text)', fontWeight: 650 }}
				>
					Recent attributed signups
				</Typography>
			</Box>
			<Typography level="body-xs" sx={{ color: 'var(--krona-text-muted)', mb: 2 }}>
				First-touch source from the krona_acq cookie (UTMs, twclid, gclid, fbclid, referrer).
			</Typography>
			{rows.length === 0 ? (
				<Box
					sx={{
						flex: 1,
						display: 'grid',
						placeItems: 'center',
						color: 'var(--krona-text-muted)',
						textAlign: 'center',
						px: 2,
					}}
				>
					<Typography level="body-sm">
						No attributed signups yet. After deploy, new ad signups will list here.
					</Typography>
				</Box>
			) : (
				<Box sx={{ overflowX: 'auto', mx: -0.5 }}>
					<Box
						component="table"
						sx={{
							width: '100%',
							borderCollapse: 'collapse',
							'& th': {
								color: 'var(--krona-text-muted)',
								fontSize: '0.7rem',
								fontWeight: 650,
								textTransform: 'uppercase',
								letterSpacing: '0.06em',
								textAlign: 'left',
								pb: 1,
								px: 0.75,
								borderBottom: '1px solid var(--krona-surface-border)',
							},
							'& td': {
								color: 'var(--krona-text)',
								fontSize: '0.8125rem',
								py: 1,
								px: 0.75,
								borderBottom: '1px solid var(--krona-surface-border)',
								verticalAlign: 'top',
							},
							'& tr:last-child td': { borderBottom: 'none' },
						}}
					>
						<thead>
							<tr>
								<th>When</th>
								<th>Email</th>
								<th>Source</th>
								<th>Campaign</th>
								<th>Medium</th>
							</tr>
						</thead>
						<tbody>
							{rows.map((row, index) => (
								<tr key={`${row.email}-${row.capturedAt}-${index}`}>
									<td style={{ whiteSpace: 'nowrap', color: 'inherit' }}>
										{formatLeadWhen(row.capturedAt)}
									</td>
									<td
										style={{
											maxWidth: 220,
											overflow: 'hidden',
											textOverflow: 'ellipsis',
											whiteSpace: 'nowrap',
										}}
										title={row.email}
									>
										{row.email}
									</td>
									<td>{row.source}</td>
									<td>{row.campaign || '—'}</td>
									<td>{row.medium || '—'}</td>
								</tr>
							))}
						</tbody>
					</Box>
				</Box>
			)}
		</Sheet>
	);
}

export default function KronaOfficeDashboard({
	initialMetrics,
}: {
	initialMetrics: OfficeMetrics;
}) {
	const [metrics, setMetrics] = React.useState(initialMetrics);
	const [refreshing, setRefreshing] = React.useState(false);
	const [error, setError] = React.useState<string | null>(null);

	const refresh = React.useCallback(async () => {
		setRefreshing(true);
		setError(null);
		try {
			const res = await fetch('/api/office/metrics');
			const data = (await res.json()) as OfficeMetrics & { error?: string };
			if (!res.ok) {
				setError(data.error || 'Could not refresh metrics.');
				return;
			}
			setMetrics(data);
		} catch {
			setError('Could not refresh metrics.');
		} finally {
			setRefreshing(false);
		}
	}, []);

	const updatedLabel = React.useMemo(() => {
		try {
			return new Intl.DateTimeFormat(undefined, {
				dateStyle: 'medium',
				timeStyle: 'short',
			}).format(new Date(metrics.generatedAt));
		} catch {
			return metrics.generatedAt;
		}
	}, [metrics.generatedAt]);

	return (
		<Box sx={{ width: '100%', minWidth: 0 }}>
			<Box
				sx={{
					display: 'flex',
					flexWrap: 'wrap',
					alignItems: 'flex-start',
					justifyContent: 'space-between',
					gap: 2,
					mb: 3,
				}}
			>
				<Box sx={{ minWidth: 0 }}>
					<Typography
						level="h2"
						sx={{
							color: 'var(--krona-text)',
							fontWeight: 700,
							fontSize: { xs: '1.75rem', sm: '2.125rem' },
							lineHeight: 1.2,
						}}
					>
						Krona Office
					</Typography>
					<Typography
						level="body-sm"
						sx={{ color: 'var(--krona-text-muted)', mt: 0.75, maxWidth: 520 }}
					>
						Live product metrics from the Krona database. Updated {updatedLabel}.
					</Typography>
					{error ? (
						<Typography level="body-sm" sx={{ color: '#f87171', mt: 1 }}>
							{error}
						</Typography>
					) : null}
				</Box>
				<Button
					type="button"
					onClick={() => void refresh()}
					disabled={refreshing}
					startDecorator={<RefreshCw size={16} />}
					sx={kronaPrimaryButtonSx}
				>
					{refreshing ? 'Refreshing…' : 'Refresh'}
				</Button>
			</Box>

			<Box
				sx={{
					display: 'grid',
					gridTemplateColumns: {
						xs: '1fr',
						sm: '1fr 1fr',
						lg: 'repeat(4, minmax(0, 1fr))',
					},
					gap: 2,
					mb: 2,
				}}
			>
				<MetricCard
					label="Total users"
					value={formatCount(metrics.totalUsers)}
					hint="All Krona accounts"
					icon={Users}
				/>
				<MetricCard
					label="Active users"
					value={formatCount(metrics.activeUsers)}
					hint={`Focus sessions in last ${metrics.activeWindowDays} days`}
					icon={UserCheck}
				/>
				<MetricCard
					label="Pro users"
					value={formatCount(metrics.proUsers)}
					hint="Active trial or paid Pro"
					icon={Crown}
				/>
				<MetricCard
					label="Pro conversion"
					value={formatPercent(metrics.proConversionPercent)}
					hint="Pro users ÷ total users"
					icon={Percent}
				/>
			</Box>

			<Box sx={{ mb: 3 }}>
				<Typography
					level="title-lg"
					sx={{ color: 'var(--krona-text)', fontWeight: 700, mb: 0.5 }}
				>
					Lead Generation Tracker
				</Typography>
				<Typography
					level="body-sm"
					sx={{ color: 'var(--krona-text-muted)', mb: 2, maxWidth: 640 }}
				>
					First-touch signups stored on the profile. Paid ads = Google / Meta / X click
					ids or utm_medium cpc / paid_social. Returning sign-ins are not leads.
				</Typography>
				<Box
					sx={{
						display: 'grid',
						gridTemplateColumns: {
							xs: '1fr',
							sm: '1fr 1fr',
							lg: 'repeat(4, minmax(0, 1fr))',
						},
						gap: 2,
						mb: 2,
					}}
				>
					<MetricCard
						label="Attributed leads"
						value={formatCount(metrics.leads.attributed)}
						hint={`${formatCount(metrics.leads.unattributed)} untracked · ${formatCount(metrics.leads.direct)} direct`}
						icon={Target}
					/>
					<MetricCard
						label="Paid ads"
						value={formatCount(metrics.leads.paid)}
						hint={`${formatCount(metrics.leads.paidLast7Days)} in last 7 days`}
						icon={MousePointerClick}
					/>
					<MetricCard
						label="Last 7 days"
						value={formatCount(metrics.leads.last7Days)}
						hint="Non-direct attributed signups"
						icon={CalendarDays}
					/>
					<MetricCard
						label="Last 30 days"
						value={formatCount(metrics.leads.last30Days)}
						hint={`${formatCount(metrics.leads.paidLast30Days)} paid ads`}
						icon={CalendarDays}
					/>
				</Box>
				<Box
					sx={{
						display: 'grid',
						gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
						gap: 2,
						mb: 2,
					}}
				>
					<RankWidget
						title="Lead sources"
						subtitle={
							metrics.leads.tracked > 0
								? `${formatCount(metrics.leads.tracked)} tracked signups (incl. Direct)`
								: undefined
						}
						items={metrics.topAcquisitionSources}
						emptyLabel="No acquisition data yet. New ad signups will appear here after deploy."
						icon={Megaphone}
					/>
					<RankWidget
						title="Campaigns"
						subtitle={
							metrics.leads.topCampaigns.length > 0
								? 'utm_campaign on attributed signups'
								: undefined
						}
						items={metrics.leads.topCampaigns}
						emptyLabel="No campaign tags yet. Add utm_campaign to ad URLs."
						icon={Megaphone}
					/>
				</Box>
				<RecentLeadsTable rows={metrics.leads.recent} />
			</Box>

			<Box
				sx={{
					display: 'grid',
					gridTemplateColumns: {
						xs: '1fr',
						md: '1fr 1fr',
						xl: 'repeat(3, minmax(0, 1fr))',
					},
					gap: 2,
				}}
			>
				<RankWidget
					title="Top countries"
					subtitle={
						metrics.profileCoverage.withCountry > 0
							? `From ${formatCount(metrics.profileCoverage.withCountry)} profiles with country`
							: undefined
					}
					items={metrics.topCountries}
					emptyLabel="No country data yet. Users add this on complete profile."
					icon={Globe2}
				/>
				<RankWidget
					title="Top jobs"
					subtitle={
						metrics.profileCoverage.withJob > 0
							? `From ${formatCount(metrics.profileCoverage.withJob)} profiles with job`
							: undefined
					}
					items={metrics.topJobs}
					emptyLabel="No job / role data yet."
					icon={Briefcase}
				/>
				<RankWidget
					title="Top age"
					subtitle={
						metrics.profileCoverage.withBirthday > 0
							? `From ${formatCount(metrics.profileCoverage.withBirthday)} profiles with birthday`
							: undefined
					}
					items={metrics.topAges}
					emptyLabel="No birthday data yet."
					icon={Cake}
				/>
			</Box>
		</Box>
	);
}
