import Foundation
import Observation

enum TimerMode: String, CaseIterable, Identifiable {
	case work, `break`, longBreak
	var id: String { rawValue }

	var label: String {
		switch self {
		case .work: return "Work"
		case .break: return "Break"
		case .longBreak: return "Long break"
		}
	}

	var sessionKind: String { self == .work ? "work" : "rest" }
}

@MainActor
@Observable
final class TimerStore {
	var mode: TimerMode = .work
	var running = false
	var remaining: Int = 25 * 60
	var selectedTaskId: UUID?
	var pomodorosCompleted = 0

	private var endsAt: Date?
	private var ticker: Task<Void, Never>?
	private var startedAt: Date?
	private weak var workspace: WorkspaceStore?
	private weak var settings: SettingsStore?
	private var userId: UUID?

	func attach(workspace: WorkspaceStore, settings: SettingsStore) {
		self.workspace = workspace
		self.settings = settings
		applyDurations()
	}

	func applyDurations() {
		guard !running else { return }
		remaining = duration(for: mode)
	}

	func duration(for mode: TimerMode) -> Int {
		let t = settings?.settings.timer ?? .default
		switch mode {
		case .work: return t.work * 60
		case .break: return t.shortBreak * 60
		case .longBreak: return t.longBreak * 60
		}
	}

	func setMode(_ next: TimerMode) {
		mode = next
		if !running { remaining = duration(for: next) }
	}

	func start(userId: UUID) {
		self.userId = userId
		if remaining <= 0 { remaining = duration(for: mode) }
		running = true
		startedAt = Date()
		endsAt = Date().addingTimeInterval(TimeInterval(remaining))
		NotificationScheduler.shared.scheduleTimerEnd(at: endsAt!, mode: mode)
		tick()
		Haptics.tap()
	}

	func pause() {
		running = false
		ticker?.cancel()
		syncRemainingFromWallClock()
		endsAt = nil
		NotificationScheduler.shared.cancelTimerEnd()
	}

	func reset() {
		pause()
		remaining = duration(for: mode)
		startedAt = nil
	}

	func skip(userId: UUID) async {
		pause()
		await completePeriod(userId: userId, skipped: true)
	}

	private func tick() {
		ticker?.cancel()
		ticker = Task { [weak self] in
			while !Task.isCancelled {
				try? await Task.sleep(nanoseconds: 250_000_000)
				await MainActor.run { self?.syncRemainingFromWallClock() }
			}
		}
	}

	private func syncRemainingFromWallClock() {
		guard running, let endsAt else { return }
		let left = Int(ceil(endsAt.timeIntervalSinceNow))
		remaining = max(0, left)
		if remaining == 0 {
			running = false
			ticker?.cancel()
			NotificationScheduler.shared.cancelTimerEnd()
			if let userId {
				Task { await completePeriod(userId: userId, skipped: false) }
			}
		}
	}

	private func completePeriod(userId: UUID, skipped: Bool) async {
		let durationUsed = duration(for: mode) - remaining
		let seconds = skipped ? max(0, durationUsed) : duration(for: mode)
		let vacation = settings?.vacationActive == true
		if seconds >= 15, !vacation {
			await persistSession(userId: userId, seconds: seconds)
			if mode == .work, let taskId = selectedTaskId {
				await workspace?.addWorkedMinutes(taskId: taskId, minutes: max(1, seconds / 60), userId: userId)
			}
		} else if vacation && seconds >= 15 {
			ToastCenter.shared.show("Vacation mode — session not saved.")
		}

		if mode == .work {
			pomodorosCompleted += 1
			let style = settings?.settings.timer?.style ?? "pomodoro"
			if style == "workFree" {
				mode = .break
			} else {
				mode = pomodorosCompleted % 4 == 0 ? .longBreak : .break
			}
		} else {
			mode = .work
		}
		remaining = duration(for: mode)
		let notify = settings?.settings.pomodoro?.notifyTimerResolved != false
		if notify {
			Haptics.success()
			ToastCenter.shared.show("\(mode.label) is next.")
		}
		if settings?.settings.pomodoro?.autoAdvanceResolved != false {
			start(userId: userId)
		}
	}

	private func persistSession(userId: UUID, seconds: Int) async {
		let start = startedAt ?? Date().addingTimeInterval(TimeInterval(-seconds))
		struct Insert: Encodable {
			var user_id: UUID
			var started_at: String
			var duration_seconds: Int
			var session_kind: String
			var task_id: UUID?
		}
		do {
			let row: FocusSession = try await KronaSupabase.client.from("sessions")
				.insert(Insert(
					user_id: userId,
					started_at: ISO8601DateFormatter().string(from: start),
					duration_seconds: seconds,
					session_kind: mode.sessionKind,
					task_id: mode == .work ? selectedTaskId : nil
				))
				.select()
				.single()
				.execute()
				.value
			workspace?.sessions.insert(row, at: 0)
			await upsertWorkDay(userId: userId, seconds: seconds, kind: mode.sessionKind)
		} catch {
			/* unique index may reject duplicates — ignore */
		}
	}

	private func upsertWorkDay(userId: UUID, seconds: Int, kind: String) async {
		let date = KronaDate.localDayKey()
		let hours = Double(seconds) / 3600
		if let idx = workspace?.workDays.firstIndex(where: { $0.workDate == date }) {
			if kind == "work" {
				workspace?.workDays[idx].hoursWorkedDaily += hours
			} else {
				workspace?.workDays[idx].hoursRestedDaily += hours
			}
			if let day = workspace?.workDays[idx] {
				struct Patch: Encodable {
					var hours_worked_daily: Double
					var hours_rested_daily: Double
				}
				try? await KronaSupabase.client.from("work")
					.update(Patch(hours_worked_daily: day.hoursWorkedDaily, hours_rested_daily: day.hoursRestedDaily))
					.eq("id", value: day.id)
					.execute()
			}
		} else {
			struct Insert: Encodable {
				var user_id: UUID
				var work_date: String
				var hours_worked_daily: Double
				var hours_rested_daily: Double
			}
			let worked = kind == "work" ? hours : 0
			let rested = kind == "rest" ? hours : 0
			if let row: WorkDay = try? await KronaSupabase.client.from("work")
				.insert(Insert(user_id: userId, work_date: date, hours_worked_daily: worked, hours_rested_daily: rested))
				.select()
				.single()
				.execute()
				.value {
				workspace?.workDays.insert(row, at: 0)
			}
		}
	}

	var chipLabel: String {
		"\(mode == .work ? "Focus" : "Break") \(KronaDate.formatTime(remaining))"
	}
}
