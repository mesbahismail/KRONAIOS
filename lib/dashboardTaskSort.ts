export type DashboardTaskSortKey = 'newest' | 'name';

const TASK_SORT_STORAGE_KEY = 'krona:dashboard-task-sort';

export function readDashboardTaskSort(): DashboardTaskSortKey {
	if (typeof window === 'undefined') return 'newest';
	try {
		const raw = window.localStorage.getItem(TASK_SORT_STORAGE_KEY);
		return raw === 'name' ? 'name' : 'newest';
	} catch {
		return 'newest';
	}
}

export function writeDashboardTaskSort(sortBy: DashboardTaskSortKey) {
	if (typeof window === 'undefined') return;
	try {
		window.localStorage.setItem(TASK_SORT_STORAGE_KEY, sortBy);
	} catch {
		/* ignore quota errors */
	}
}

export function compareDashboardTasksBySortKey<
	T extends { name: string; createdAt: Date },
>(a: T, b: T, sortBy: DashboardTaskSortKey): number {
	if (sortBy === 'name') {
		return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
	}
	return b.createdAt.getTime() - a.createdAt.getTime();
}
