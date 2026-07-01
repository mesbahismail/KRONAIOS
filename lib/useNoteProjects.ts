'use client';

import * as React from 'react';
import { supabase } from '@/lib/supabaseClient';
import { notifyTasksUpdated } from '@/lib/kronaDataEvents';
import { syncProjectDeadlineReminder } from '@/lib/reminderSync';

export type NoteProject = {
	id: string;
	name: string;
	tasks: { name: string; status: string }[];
};

export type CreateNoteProjectInput = {
	name: string;
	deadline?: Date | null;
	reminder?: boolean;
};

export function useNoteProjects() {
	const [projects, setProjects] = React.useState<NoteProject[]>([]);
	const [loading, setLoading] = React.useState(false);

	const loadProjects = React.useCallback(async () => {
		setLoading(true);
		try {
			const { data: userRes } = await supabase.auth.getUser();
			const user = userRes.user;
			if (!user) {
				setProjects([]);
				return;
			}

			const [{ data: projectRows }, { data: taskRows }] = await Promise.all([
				supabase
					.from('projects')
					.select('id, name')
					.eq('user_id', user.id)
					.order('name'),
				supabase
					.from('tasks')
					.select('name, project_id, status')
					.eq('user_id', user.id)
					.order('created_at'),
			]);

			const tasksByProject = new Map<string, { name: string; status: string }[]>();
			for (const task of taskRows ?? []) {
				if (!task.project_id) continue;
				if (!tasksByProject.has(task.project_id)) {
					tasksByProject.set(task.project_id, []);
				}
				tasksByProject.get(task.project_id)!.push({
					name: task.name,
					status: task.status,
				});
			}

			setProjects(
				(projectRows ?? []).map((project) => ({
					id: project.id,
					name: project.name,
					tasks: tasksByProject.get(project.id) ?? [],
				})),
			);
		} catch {
			setProjects([]);
		} finally {
			setLoading(false);
		}
	}, []);

	const createProject = React.useCallback(async (input: CreateNoteProjectInput) => {
		const trimmed = input.name.trim();
		if (!trimmed) return null;

		const { data: userRes } = await supabase.auth.getUser();
		const user = userRes.user;
		if (!user) return null;

		const deadline = input.deadline ?? null;
		const reminder = Boolean(input.reminder && deadline);

		const { data, error } = await supabase
			.from('projects')
			.insert({
				user_id: user.id,
				name: trimmed,
				deadline: deadline ? deadline.toISOString() : null,
				reminder,
			})
			.select('id, name')
			.single();

		if (error || !data) return null;

		if (deadline && reminder) {
			try {
				await syncProjectDeadlineReminder(user.id, {
					projectId: data.id,
					name: data.name,
					deadline,
					reminderEnabled: reminder,
				});
			} catch {
				/* ignore */
			}
		}

		const project: NoteProject = {
			id: data.id,
			name: data.name,
			tasks: [],
		};
		setProjects((prev) =>
			[...prev, project].sort((a, b) => a.name.localeCompare(b.name)),
		);
		notifyTasksUpdated();
		return project;
	}, []);

	return { projects, loading, loadProjects, createProject };
}
