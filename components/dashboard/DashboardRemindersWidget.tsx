'use client';

import * as React from 'react';
import NextLink from 'next/link';
import { Box, Chip, IconButton, Tooltip, Typography } from '@mui/joy';
import { ArrowRight, Bell, Plus } from 'lucide-react';
import { daysUntilLabel, formatReminderDue, reminderDueIso } from '@/lib/reminders';
import {
	kronaPrimaryIconButtonSx,
	kronaWidgetHorizontalCardSx,
	kronaWidgetHorizontalStripLinkStyle,
	kronaWidgetViewAllCardSx,
} from '@/lib/kronaStyles';
import DashboardWidgetEmpty from '@/components/dashboard/DashboardWidgetEmpty';
import { ReminderListSkeleton } from '@/components/dashboard/DashboardWidgetSkeletons';
import {
	DashboardWidgetHeader,
	DashboardWidgetShell,
} from '@/components/dashboard/DashboardWidgetChrome';
import KronaHorizontalScrollStrip from '@/components/krona/KronaHorizontalScrollStrip';
import { useDashboardReminders } from '@/components/dashboard/useDashboardReminders';
import { useKronaLayoutMode } from '@/components/KronaLayoutModeProvider';
import { useAiChat } from '@/components/ai/AiChatProvider';

export default function DashboardRemindersWidget() {
	const { isDesktopDashboard } = useKronaLayoutMode();
	const { hasAccess } = useAiChat();
	const locked = hasAccess === false;
	const { reminders, loading } = useDashboardReminders();
	const remindersHref = locked
		? '/subscribe?feature=reminders'
		: '/reminders';

	return (
		<DashboardWidgetShell
			id="reminders"
			sx={{
				minHeight: 0,
				height: isDesktopDashboard ? '100%' : 'auto',
				display: 'flex',
				flexDirection: 'column',
			}}
		>
			<DashboardWidgetHeader
				widgetId="reminders"
				title="Reminders"
				href={remindersHref}
				actions={
					locked ? null : (
						<Tooltip title="Add reminder">
							<IconButton
								component={NextLink}
								href="/reminders"
								size="sm"
								aria-label="Add reminder"
								sx={kronaPrimaryIconButtonSx}
							>
								<Plus size={16} />
							</IconButton>
						</Tooltip>
					)
				}
			/>

			{locked ? (
				<Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
					<DashboardWidgetEmpty icon={Bell}>
						Never miss a deadline.
					</DashboardWidgetEmpty>
				</Box>
			) : loading ? (
				<Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
					<ReminderListSkeleton />
				</Box>
			) : reminders.length > 0 ? (
				<KronaHorizontalScrollStrip
					sx={{
						gap: 1.25,
						flex: 1,
						minHeight: 0,
						alignItems: 'stretch',
					}}
				>
					{reminders.map((reminder) => {
						const dueIso = reminderDueIso(reminder);
						const badge = daysUntilLabel(dueIso);

						return (
							<NextLink
								key={reminder.id}
								href="/reminders"
								style={kronaWidgetHorizontalStripLinkStyle}
							>
								<Box
									sx={{
										...kronaWidgetHorizontalCardSx,
										width: 154,
										p: 1.5,
										display: 'flex',
										flexDirection: 'column',
										justifyContent: 'space-between',
										gap: 1,
										height: '100%',
									}}
								>
									<Typography
										level="title-sm"
										sx={{
											color: 'var(--krona-text)',
											fontWeight: 600,
											overflow: 'hidden',
											display: '-webkit-box',
											WebkitLineClamp: 2,
											WebkitBoxOrient: 'vertical',
											lineHeight: 1.35,
											minWidth: 0,
										}}
									>
										{reminder.name}
									</Typography>
									<Box
										sx={{
											display: 'flex',
											flexDirection: 'row',
											alignItems: 'center',
											gap: '12px',
											minWidth: 0,
										}}
									>
										<Chip
											size="sm"
											variant="soft"
											sx={{
												fontWeight: 600,
												flexShrink: 0,
												...(badge === 'Today'
													? {
															bgcolor: 'var(--krona-accent-soft-bg)',
															color: 'var(--krona-accent-soft-text)',
															border:
																'1px solid var(--krona-accent-soft-border)',
														}
													: {
															bgcolor: 'var(--krona-overlay-hover)',
															color: 'var(--krona-text-muted)',
															border: '1px solid var(--krona-surface-border)',
														}),
											}}
										>
											{badge}
										</Chip>
										<Typography
											level="body-xs"
											sx={{
												color: 'var(--krona-text-muted)',
												minWidth: 0,
												overflow: 'hidden',
												textOverflow: 'ellipsis',
												whiteSpace: 'nowrap',
											}}
										>
											{formatReminderDue(dueIso)}
										</Typography>
									</Box>
								</Box>
							</NextLink>
						);
					})}
					<NextLink href="/reminders" style={kronaWidgetHorizontalStripLinkStyle}>
						<Box sx={kronaWidgetViewAllCardSx}>
							<Typography level="body-sm" sx={{ fontWeight: 600, color: 'inherit' }}>
								View all
							</Typography>
							<ArrowRight size={18} aria-hidden />
						</Box>
					</NextLink>
				</KronaHorizontalScrollStrip>
			) : (
				<Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
					<DashboardWidgetEmpty icon={Bell}>
						Never miss a deadline.
					</DashboardWidgetEmpty>
				</Box>
			)}
		</DashboardWidgetShell>
	);
}
