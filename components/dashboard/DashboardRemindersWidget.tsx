'use client';

import * as React from 'react';
import NextLink from 'next/link';
import { Box, Button, Chip, IconButton, Typography } from '@mui/joy';
import { Bell, Plus } from 'lucide-react';
import ReminderTypeIcon from '@/components/ReminderTypeIcon';
import { daysUntilLabel, formatReminderDue, reminderDueIso } from '@/lib/reminders';
import {
	kronaPrimaryIconButtonSx,
	kronaWidgetListItemSx,
	kronaWidgetListScrollSx,
} from '@/lib/kronaStyles';
import DashboardWidgetEmpty from '@/components/dashboard/DashboardWidgetEmpty';
import { ReminderListSkeleton } from '@/components/dashboard/DashboardWidgetSkeletons';
import {
	DashboardWidgetHeader,
	DashboardWidgetShell,
} from '@/components/dashboard/DashboardWidgetChrome';
import DashboardWidgetScrollArea from '@/components/dashboard/DashboardWidgetScrollArea';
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
				<Box
					sx={{
						flex: 1,
						minHeight: 0,
						display: 'flex',
						flexDirection: 'column',
					}}
				>
					<DashboardWidgetScrollArea sx={kronaWidgetListScrollSx}>
					{reminders.map((reminder) => {
						const dueIso = reminderDueIso(reminder);
						const badge = daysUntilLabel(dueIso);

						return (
							<NextLink
								key={reminder.id}
								href="/reminders"
								style={{ textDecoration: 'none' }}
							>
								<Box
									sx={{
										...kronaWidgetListItemSx,
										p: 1.25,
										display: 'flex',
										alignItems: 'flex-start',
										justifyContent: 'space-between',
										gap: 1,
									}}
								>
									<Box
										sx={{
											display: 'flex',
											alignItems: 'flex-start',
											gap: 0.75,
											minWidth: 0,
											flex: 1,
										}}
									>
										<Box sx={{ mt: 0.125, flexShrink: 0 }}>
											<ReminderTypeIcon type={reminder.type} size={16} />
										</Box>
										<Box sx={{ minWidth: 0, flex: 1 }}>
											<Typography
												level="title-sm"
												sx={{
													color: 'var(--krona-text)',
													fontWeight: 600,
													overflow: 'hidden',
													textOverflow: 'ellipsis',
													whiteSpace: 'nowrap',
												}}
											>
												{reminder.name}
											</Typography>
											<Typography
												level="body-xs"
												sx={{
													color: 'var(--krona-text-muted)',
													mt: 0.25,
												}}
											>
												{formatReminderDue(dueIso)}
											</Typography>
										</Box>
									</Box>
									<Chip
										size="sm"
										color="danger"
										variant="soft"
										sx={{ fontWeight: 600, flexShrink: 0 }}
									>
										{badge}
									</Chip>
								</Box>
							</NextLink>
						);
					})}
						<Button
							component={NextLink}
							href="/reminders"
							size="sm"
							variant="plain"
							sx={{
								color: 'var(--krona-text-muted)',
								mt: 'auto',
								flexShrink: 0,
								alignSelf: 'center',
							}}
						>
							View all reminders
						</Button>
					</DashboardWidgetScrollArea>
				</Box>
			) : (
				<DashboardWidgetEmpty icon={Bell}>
					Stay on top of deadlines and events with reminders.
				</DashboardWidgetEmpty>
			)}
		</DashboardWidgetShell>
	);
}
