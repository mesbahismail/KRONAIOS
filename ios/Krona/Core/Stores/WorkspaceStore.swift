import Foundation
import Observation

@MainActor
@Observable
final class WorkspaceStore {
	var projects: [Project] = []
	var tasks: [TaskItem] = []
	var reminders: [ReminderItem] = []
	var notes: [NoteItem] = []
	var challenges: [DailyChallenge] = []
	var sessions: [FocusSession] = []
	var workDays: [WorkDay] = []
	var isLoading = false
	var search = ""

	func refresh(userId: UUID, includePro: Bool) async {
		isLoading = true
		defer { isLoading = false }
		await resetStaleRepeatable(userId: userId)
		async let p: Void = loadProjects(userId: userId)
		async let t: Void = loadTasks(userId: userId)
		_ = await (p, t)
		if includePro {
			async let r: Void = loadReminders(userId: userId)
			async let n: Void = loadNotes(userId: userId)
			async let c: Void = loadChallenges(userId: userId)
			async let s: Void = loadSessions(userId: userId)
			_ = await (r, n, c, s)
		}
	}

	func loadProjects(userId: UUID) async {
		do {
			let rows: [Project] = try await KronaSupabase.client.from("projects")
				.select()
				.eq("user_id", value: userId)
				.order("created_at", ascending: false)
				.execute()
				.value
			projects = rows.sorted { lhs, rhs in
				if lhs.isUndefined != rhs.isUndefined { return !lhs.isUndefined }
				return (lhs.createdAt ?? "") > (rhs.createdAt ?? "")
			}
		} catch {
			ToastCenter.shared.error("Could not load projects.")
		}
	}

	func loadTasks(userId: UUID) async {
		do {
			let rows: [TaskItem] = try await KronaSupabase.client.from("tasks")
				.select()
				.eq("user_id", value: userId)
				.order("created_at", ascending: false)
				.execute()
				.value
			tasks = rows
		} catch {
			ToastCenter.shared.error("Could not load tasks.")
		}
	}

	func loadReminders(userId: UUID) async {
		do {
			let rows: [ReminderItem] = try await KronaSupabase.client.from("reminders")
				.select()
				.eq("user_id", value: userId)
				.order("sort_order", ascending: true)
				.execute()
				.value
			reminders = rows
			NotificationScheduler.shared.resyncReminders(rows)
		} catch KronaAPIError.forbidden {
			reminders = []
		} catch {
			reminders = []
		}
	}

	func loadNotes(userId: UUID) async {
		do {
			notes = try await KronaSupabase.client.from("notes")
				.select()
				.eq("user_id", value: userId)
				.order("updated_at", ascending: false)
				.execute()
				.value
		} catch {
			notes = []
		}
	}

	func loadChallenges(userId: UUID) async {
		do {
			let today = KronaDate.localDayKey()
			challenges = try await KronaSupabase.client.from("daily_challenges")
				.select()
				.eq("user_id", value: userId)
				.eq("challenge_date", value: today)
				.execute()
				.value
			await recomputeChallengeProgress(userId: userId)
		} catch {
			challenges = []
		}
	}

	func loadSessions(userId: UUID, days: Int = 30) async {
		let start = Calendar.current.date(byAdding: .day, value: -days, to: Date()) ?? Date()
		do {
			sessions = try await KronaSupabase.client.from("sessions")
				.select()
				.eq("user_id", value: userId)
				.gte("started_at", value: ISO8601DateFormatter().string(from: start))
				.execute()
				.value
			workDays = try await KronaSupabase.client.from("work")
				.select()
				.eq("user_id", value: userId)
				.gte("work_date", value: KronaDate.ymd(start))
				.execute()
				.value
		} catch {
			sessions = []
		}
	}

	func ensureUndefinedProject(userId: UUID) async -> UUID? {
		if let existing = projects.first(where: \.isUndefined) { return existing.id }
		do {
			struct Insert: Encodable { var user_id: UUID; var name: String }
			let row: Project = try await KronaSupabase.client.from("projects")
				.insert(Insert(user_id: userId, name: "Undefined"))
				.select()
				.single()
				.execute()
				.value
			projects.append(row)
			return row.id
		} catch {
			await loadProjects(userId: userId)
			return projects.first(where: \.isUndefined)?.id
		}
	}

	func createProject(userId: UUID, name: String, deadline: String?, reminder: Bool) async {
		do {
			struct Insert: Encodable {
				var user_id: UUID
				var name: String
				var deadline: String?
				var reminder: Bool
			}
			let row: Project = try await KronaSupabase.client.from("projects")
				.insert(Insert(user_id: userId, name: name, deadline: deadline, reminder: reminder))
				.select()
				.single()
				.execute()
				.value
			projects.insert(row, at: 0)
			Haptics.success()
		} catch {
			ToastCenter.shared.error("Could not create project.")
		}
	}

	func updateProject(_ project: Project) async {
		do {
			struct Patch: Encodable {
				var name: String
				var deadline: String?
				var reminder: Bool
			}
			try await KronaSupabase.client.from("projects")
				.update(Patch(name: project.name, deadline: project.deadline, reminder: project.reminder))
				.eq("id", value: project.id)
				.execute()
			if let idx = projects.firstIndex(where: { $0.id == project.id }) {
				projects[idx] = project
			}
		} catch {
			ToastCenter.shared.error("Could not update project.")
		}
	}

	func deleteProject(_ project: Project, userId: UUID) async {
		do {
			try await KronaSupabase.client.from("projects")
				.delete()
				.eq("id", value: project.id)
				.eq("user_id", value: userId)
				.execute()
			projects.removeAll { $0.id == project.id }
			tasks.removeAll { $0.projectId == project.id }
		} catch {
			ToastCenter.shared.error("Could not delete project.")
		}
	}

	func createTask(
		userId: UUID,
		name: String,
		projectId: UUID?,
		deadline: String?,
		prioritized: Bool,
		repeatable: Bool,
		reminder: Bool
	) async {
		do {
			let pid: UUID?
			if let projectId {
				pid = projectId
			} else {
				pid = await ensureUndefinedProject(userId: userId)
			}
			struct Insert: Encodable {
				var user_id: UUID
				var name: String
				var project_id: UUID?
				var deadline: String?
				var prioritized: Bool
				var repeatable: Bool
				var reminder: Bool
				var status: String
				var schedule_mode: String
			}
			let row: TaskItem = try await KronaSupabase.client.from("tasks")
				.insert(Insert(
					user_id: userId,
					name: name,
					project_id: pid,
					deadline: deadline,
					prioritized: prioritized,
					repeatable: repeatable,
					reminder: reminder,
					status: "pending",
					schedule_mode: deadline == nil ? "manual" : "deadline"
				))
				.select()
				.single()
				.execute()
				.value
			tasks.insert(row, at: 0)
			Haptics.success()
		} catch {
			ToastCenter.shared.error("Could not create task.")
		}
	}

	func toggleTask(_ task: TaskItem, userId: UUID) async {
		let completed = !task.isDone
		var next = task
		next.status = completed ? "done" : "pending"
		next.completedAt = completed ? ISO8601DateFormatter().string(from: Date()) : nil
		if let idx = tasks.firstIndex(where: { $0.id == task.id }) { tasks[idx] = next }
		Haptics.tap()
		do {
			struct Patch: Encodable { var status: String; var completed_at: String? }
			try await KronaSupabase.client.from("tasks")
				.update(Patch(status: next.status, completed_at: next.completedAt))
				.eq("id", value: task.id)
				.eq("user_id", value: userId)
				.execute()
		} catch {
			if let idx = tasks.firstIndex(where: { $0.id == task.id }) { tasks[idx] = task }
			ToastCenter.shared.error("Could not update task.")
		}
	}

	func updateTask(_ task: TaskItem, userId: UUID) async {
		do {
			struct Patch: Encodable {
				var name: String
				var project_id: UUID?
				var deadline: String?
				var prioritized: Bool
				var repeatable: Bool
				var reminder: Bool
			}
			try await KronaSupabase.client.from("tasks")
				.update(Patch(
					name: task.name,
					project_id: task.projectId,
					deadline: task.deadline,
					prioritized: task.prioritized,
					repeatable: task.repeatable,
					reminder: task.reminder
				))
				.eq("id", value: task.id)
				.eq("user_id", value: userId)
				.execute()
			if let idx = tasks.firstIndex(where: { $0.id == task.id }) { tasks[idx] = task }
		} catch {
			ToastCenter.shared.error("Could not update task.")
		}
	}

	func deleteTask(_ task: TaskItem, userId: UUID) async {
		let snapshot = task
		tasks.removeAll { $0.id == task.id }
		do {
			try await KronaSupabase.client.from("tasks")
				.delete()
				.eq("id", value: task.id)
				.eq("user_id", value: userId)
				.execute()
		} catch {
			tasks.insert(snapshot, at: 0)
			ToastCenter.shared.error("Could not delete task.")
		}
	}

	func addWorkedMinutes(taskId: UUID, minutes: Int, userId: UUID) async {
		guard minutes > 0 else { return }
		if let idx = tasks.firstIndex(where: { $0.id == taskId }) {
			tasks[idx].totalTimeWorkedMinutes += minutes
			let pid = tasks[idx].projectId
			if let pid, let pidx = projects.firstIndex(where: { $0.id == pid }) {
				projects[pidx].timeWorkedMinutes += minutes
			}
			do {
				struct TaskPatch: Encodable { var total_time_worked_minutes: Int }
				try await KronaSupabase.client.from("tasks")
					.update(TaskPatch(total_time_worked_minutes: tasks[idx].totalTimeWorkedMinutes))
					.eq("id", value: taskId)
					.execute()
				if let pid, let project = projects.first(where: { $0.id == pid }) {
					struct ProjectPatch: Encodable { var time_worked_minutes: Int }
					try await KronaSupabase.client.from("projects")
						.update(ProjectPatch(time_worked_minutes: project.timeWorkedMinutes))
						.eq("id", value: pid)
						.execute()
				}
			} catch {
				/* keep optimistic minutes */
			}
		}
	}

	func resetStaleRepeatable(userId: UUID) async {
		let today = KronaDate.localDayKey()
		let stale = tasks.filter { task in
			guard task.repeatable, task.isDone else { return false }
			let stamp = KronaDate.parse(task.completedAt ?? task.updatedAt)
			guard let stamp else { return false }
			return KronaDate.localDayKey(stamp) < today
		}
		guard !stale.isEmpty else { return }
		do {
			struct Patch: Encodable { var status: String; var completed_at: String? }
			try await KronaSupabase.client.from("tasks")
				.update(Patch(status: "pending", completed_at: nil))
				.in("id", values: stale.map(\.id))
				.eq("user_id", value: userId)
				.execute()
			for id in stale.map(\.id) {
				if let idx = tasks.firstIndex(where: { $0.id == id }) {
					tasks[idx].status = "pending"
					tasks[idx].completedAt = nil
				}
			}
		} catch { }
	}

	func recomputeChallengeProgress(userId: UUID) async {
		let today = KronaDate.localDayKey()
		for (index, challenge) in challenges.enumerated() {
			var progress = 0
			switch challenge.challengeType {
			case "tasks":
				progress = tasks.filter { task in
					challenge.taskIds.contains(task.id) && task.isDone
				}.count
			case "focus_minutes":
				progress = sessions.filter { session in
					session.sessionKind == "work" && KronaDate.localDayKey(KronaDate.parse(session.startedAt) ?? Date()) == today
				}.reduce(0) { $0 + $1.durationSeconds } / 60
			case "rest_minutes":
				progress = sessions.filter { session in
					session.sessionKind == "rest" && KronaDate.localDayKey(KronaDate.parse(session.startedAt) ?? Date()) == today
				}.reduce(0) { $0 + $1.durationSeconds } / 60
			default:
				progress = challenge.progressValue
			}
			if progress != challenge.progressValue {
				challenges[index].progressValue = progress
				let done = progress >= challenge.targetValue
				if done { challenges[index].status = "completed" }
				struct Patch: Encodable { var progress_value: Int; var status: String; var completed_at: String? }
				try? await KronaSupabase.client.from("daily_challenges")
					.update(Patch(
						progress_value: progress,
						status: done ? "completed" : challenge.status,
						completed_at: done ? ISO8601DateFormatter().string(from: Date()) : challenge.completedAt
					))
					.eq("id", value: challenge.id)
					.execute()
			}
		}
	}

	func filteredProjects() -> [Project] {
		let q = search.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
		guard !q.isEmpty else { return projects }
		return projects.filter { $0.name.lowercased().contains(q) }
	}

	func tasks(for projectId: UUID) -> [TaskItem] {
		tasks.filter { $0.projectId == projectId }
			.sorted { lhs, rhs in
				if lhs.prioritized != rhs.prioritized { return lhs.prioritized }
				if lhs.isDone != rhs.isDone { return !lhs.isDone }
				return lhs.name.localizedCaseInsensitiveCompare(rhs.name) == .orderedAscending
			}
	}

	func todayPendingTasks() -> [TaskItem] {
		tasks.filter { !$0.isDone }
			.sorted { lhs, rhs in
				if lhs.prioritized != rhs.prioritized { return lhs.prioritized }
				return lhs.name.localizedCaseInsensitiveCompare(rhs.name) == .orderedAscending
			}
	}

	func tasksFinishedToday() -> Int {
		let today = KronaDate.localDayKey()
		return tasks.filter { task in
			guard task.isDone, let stamp = KronaDate.parse(task.completedAt ?? task.updatedAt) else { return false }
			return KronaDate.localDayKey(stamp) == today
		}.count
	}

	func todayFocusSeconds() -> Int {
		let today = KronaDate.localDayKey()
		return sessions.filter { $0.sessionKind == "work" && KronaDate.localDayKey(KronaDate.parse($0.startedAt) ?? .distantPast) == today }
			.reduce(0) { $0 + $1.durationSeconds }
	}

	func todayRestSeconds() -> Int {
		let today = KronaDate.localDayKey()
		return sessions.filter { $0.sessionKind == "rest" && KronaDate.localDayKey(KronaDate.parse($0.startedAt) ?? .distantPast) == today }
			.reduce(0) { $0 + $1.durationSeconds }
	}

	func projectName(for id: UUID?) -> String {
		guard let id else { return "Undefined" }
		return projects.first(where: { $0.id == id })?.name ?? "Undefined"
	}
}
