'use client';

import * as React from 'react';
import { supabase } from '@/lib/supabaseClient';
import { reminderDueIso, type DashboardReminderRow } from '@/lib/reminders';

const WIDGET_LIMIT = 4;

export function useDashboardReminders() {
	const [reminders, setReminders] = React.useState<DashboardReminderRow[]>([]);
	const [loading, setLoading] = React.useState(true);

	React.useEffect(() => {
		let cancelled = false;

		(async () => {
			try {
				const { data: userRes } = await supabase.auth.getUser();
				const user = userRes.user;
				if (!user) return;

				const { data } = await supabase
					.from('reminders')
					.select('id, name, type, due_date, date_created')
					.eq('user_id', user.id);

				if (!cancelled && data) {
					const rows = (data as DashboardReminderRow[])
						.sort(
							(a, b) =>
								new Date(reminderDueIso(a)).getTime() -
								new Date(reminderDueIso(b)).getTime(),
						)
						.slice(0, WIDGET_LIMIT);
					setReminders(rows);
				}
			} catch {
				/* ignore */
			} finally {
				if (!cancelled) setLoading(false);
			}
		})();

		return () => {
			cancelled = true;
		};
	}, []);

	return { reminders, loading };
}
