'use client';

import * as React from 'react';
import { supabase } from '@/lib/supabaseClient';
import { reminderDueIso, type DashboardReminderRow } from '@/lib/reminders';
import { useDashboardDataOptional } from '@/components/dashboard/DashboardDataProvider';

const WIDGET_LIMIT = 4;

export function useDashboardReminders() {
	const dashboard = useDashboardDataOptional();
	const [reminders, setReminders] = React.useState<DashboardReminderRow[]>(
		dashboard?.reminders ?? [],
	);
	const [loading, setLoading] = React.useState(dashboard ? dashboard.loading : true);

	const reload = React.useCallback(async () => {
		if (dashboard) return;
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
				.eq('user_id', user.id)
				.order('due_date', { ascending: true, nullsFirst: false })
				.limit(WIDGET_LIMIT);

			setReminders((data as DashboardReminderRow[]) || []);
		} catch {
			/* ignore */
		} finally {
			setLoading(false);
		}
	}, [dashboard]);

	React.useEffect(() => {
		if (!dashboard) return;
		setReminders(dashboard.reminders);
		setLoading(dashboard.loading);
	}, [dashboard?.reminders, dashboard?.loading, dashboard]);

	React.useEffect(() => {
		if (dashboard) return;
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
	}, [reload, dashboard]);

	return { reminders, loading };
}
