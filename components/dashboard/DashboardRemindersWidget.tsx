'use client';

import * as React from 'react';
import NextLink from 'next/link';
import { Box, Chip, IconButton, Typography } from '@mui/joy';
import { ArrowRight, Bell, Plus } from 'lucide-react';
import ReminderTypeIcon from '@/components/ReminderTypeIcon';
import { daysUntilLabel, formatReminderDue, reminderDueIso } from '@/lib/reminders';
import {
	kronaPrimaryIconButtonSx,
	kronaWidgetHorizontalCardSx,
} from '@/lib/kronaStyles';
import DashboardWidgetEmpty from '@/components/dashboard/DashboardWidgetEmpty';
import { ReminderListSkeleton } from '@/components/dashboard/DashboardWidgetSkeletons';
import {
	DashboardWidgetHeader,
	DashboardWidgetShell,
} from '@/components/dashboard/DashboardWidgetChrome';
import KronaHorizontalScrollStrip from '@/components/krona/KronaHorizontalScrollStrip';
import { useDashboardReminders } from '@/components/dashboard/useDashboardReminders';

export default function DashboardRemindersWidget() {
	const { reminders, loading } = useDashboardReminders();

	return (
		<DashboardWidgetShell
			id="reminders"
			sx={{
				minHeight: 0,
				display: 'flex',
				flexDirection: 'column',
			}}
		>
			<DashboardWidgetHeader
				widgetId="reminders"
				title="Reminders"
				href="/reminders"
				mb={1}
				actions={
					<NextLink href="/reminders" style={{ display: 'inline-flex' }}>
						<IconButton
							component="span"
							size="sm"
							aria-label="Add reminder"
							sx={kronaPrimaryIconButtonSx}
						>
							<Plus size={16} />
						</IconButton>
					</NextLink>
				}
			/>

			{loading ? (
				<ReminderListSkeleton />
			) : reminders.length > 0 ? (
				<KronaHorizontalScrollStrip
					sx={{
						gap: 1.25,
						pb: 0.5,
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
								style={{ textDecoration: 'none', flexShrink: 0 }}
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
									<Box
										sx={{
											display: 'flex',
											alignItems: 'flex-start',
											gap: 0.75,
											minWidth: 0,
										}}
									>
										<Box sx={{ mt: 0.125, flexShrink: 0 }}>
											<ReminderTypeIcon type={reminder.type} size={16} />
										</Box>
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
												flex: 1,
												minWidth: 0,
											}}
										>
											{reminder.name}
										</Typography>
									</Box>
									<Box
										sx={{
											display: 'flex',
											alignItems: 'center',
											justifyContent: 'space-between',
											gap: 0.75,
										}}
									>
										<Typography
											level="body-xs"
											sx={{ color: 'var(--krona-text-muted)', minWidth: 0 }}
										>
											{formatReminderDue(dueIso)}
										</Typography>
										<Chip
											size="sm"
											color="neutral"
											variant="soft"
											sx={{ fontWeight: 600, flexShrink: 0 }}
										>
											{badge}
										</Chip>
									</Box>
								</Box>
							</NextLink>
						);
					})}
					<NextLink href="/reminders" style={{ textDecoration: 'none', flexShrink: 0 }}>
						<Box
							sx={{
								...kronaWidgetHorizontalCardSx,
								width: 104,
								minHeight: 108,
								p: 1.5,
								display: 'flex',
								flexDirection: 'column',
								alignItems: 'center',
								justifyContent: 'center',
								gap: 0.75,
								color: 'var(--krona-text-muted)',
							}}
						>
							<Typography level="body-sm" sx={{ fontWeight: 600, color: 'inherit' }}>
								View all
							</Typography>
							<ArrowRight size={18} aria-hidden />
						</Box>
					</NextLink>
				</KronaHorizontalScrollStrip>
			) : (
				<DashboardWidgetEmpty icon={Bell}>
					Stay on top of deadlines and events with reminders.
				</DashboardWidgetEmpty>
			)}
		</DashboardWidgetShell>
	);
}
