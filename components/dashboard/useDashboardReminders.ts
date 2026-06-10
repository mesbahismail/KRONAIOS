'use client';

import * as React from 'react';
import { supabase } from '@/lib/supabaseClient';
import { reminderDueIso, type DashboardReminderRow } from '@/lib/reminders';

const WIDGET_LIMIT = 4;

export function useDashboardReminders() {
	const [reminders, setReminders] = React.useState<DashboardReminderRow[]>([]);
	const [loading, setLoading] = React.useState(true);

	const reload = React.useCallback(async () => {
		try {
			const { data: userRes } = await supabase.auth.getUser();
			const user = userRes.user;
			if (!user) {
				setReminders([]);
				return;
			}

			const { data } = await supabase
				.from('reminders')
				.select('id, name, type, due_date, date_created')
				.eq('user_id', user.id);

			const rows = ((data as DashboardReminderRow[]) || [])
				.sort(
					(a, b) =>
						new Date(reminderDueIso(a)).getTime() -
						new Date(reminderDueIso(b)).getTime(),
				)
				.slice(0, WIDGET_LIMIT);
			setReminders(rows);
		} catch {
			/* ignore */
		} finally {
			setLoading(false);
		}
	}, []);

	React.useEffect(() => {
		void reload();
		const onRefresh = () => void reload();
		const onPageShow = (e: PageTransitionEvent) => {
			if (e.persisted) void reload();
		};
		window.addEventListener('focus', onRefresh);
		window.addEventListener('pageshow', onPageShow);
		window.addEventListener('krona:reminders-updated', onRefresh);
		window.addEventListener('krona:tasks-updated', onRefresh);
		return () => {
			window.removeEventListener('focus', onRefresh);
			window.removeEventListener('pageshow', onPageShow);
			window.removeEventListener('krona:reminders-updated', onRefresh);
			window.removeEventListener('krona:tasks-updated', onRefresh);
		};
	}, [reload]);

	return { reminders, loading };
}
