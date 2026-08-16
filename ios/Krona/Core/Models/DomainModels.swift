import Foundation

struct ProfileRow: Codable, Hashable {
	var id: UUID
	var email: String?
	var firstName: String?
	var lastName: String?
	var fullName: String?
	var birthday: String?
	var avatarUrl: String?
	var role: String?
	var username: String?

	enum CodingKeys: String, CodingKey {
		case id, email, birthday, role, username
		case firstName = "first_name"
		case lastName = "last_name"
		case fullName = "full_name"
		case avatarUrl = "avatar_url"
	}
}

struct PersonalRow: Codable, Hashable {
	var id: UUID?
	var userId: UUID
	var emailAddress: String
	var firstName: String
	var lastName: String
	var birthday: String?
	var profession: String?
	var country: String?
	var city: String?
	var timezone: String?
	var goal: String?
	var vacationDays: Int?
	var workHoursTargetDaily: Double?
	var workingDays: [Int]?
	var appSettings: AppSettings?
	var createdAt: String?
	var updatedAt: String?

	enum CodingKeys: String, CodingKey {
		case id, birthday, profession, country, city, timezone, goal
		case userId = "user_id"
		case emailAddress = "email_address"
		case firstName = "first_name"
		case lastName = "last_name"
		case vacationDays = "vacation_days"
		case workHoursTargetDaily = "work_hours_target_daily"
		case workingDays = "working_days"
		case appSettings = "app_settings"
		case createdAt = "created_at"
		case updatedAt = "updated_at"
	}

	var displayName: String {
		let n = "\(firstName) \(lastName)".trimmingCharacters(in: .whitespaces)
		return n.isEmpty ? emailAddress : n
	}

	var hasBirthday: Bool {
		Self.looksLikeBirthday(birthday)
	}

	static func looksLikeBirthday(_ raw: String?) -> Bool {
		guard let raw else { return false }
		let value = raw.trimmingCharacters(in: .whitespacesAndNewlines)
		guard value.count >= 10 else { return false }
		return String(value.prefix(10)).range(of: #"^\d{4}-\d{2}-\d{2}"#, options: .regularExpression) != nil
	}

	init(from decoder: Decoder) throws {
		let c = try decoder.container(keyedBy: CodingKeys.self)
		id = try c.decodeIfPresent(UUID.self, forKey: .id)
		if let uuid = try? c.decode(UUID.self, forKey: .userId) {
			userId = uuid
		} else {
			let raw = try c.decode(String.self, forKey: .userId)
			guard let uuid = UUID(uuidString: raw) else {
				throw DecodingError.dataCorruptedError(forKey: .userId, in: c, debugDescription: "Invalid user_id")
			}
			userId = uuid
		}
		emailAddress = try c.decodeIfPresent(String.self, forKey: .emailAddress) ?? ""
		firstName = try c.decodeIfPresent(String.self, forKey: .firstName) ?? ""
		lastName = try c.decodeIfPresent(String.self, forKey: .lastName) ?? ""
		if let raw = try c.decodeIfPresent(String.self, forKey: .birthday) {
			let trimmed = raw.trimmingCharacters(in: .whitespacesAndNewlines)
			birthday = trimmed.count >= 10 ? String(trimmed.prefix(10)) : trimmed
		} else {
			birthday = nil
		}
		profession = try c.decodeIfPresent(String.self, forKey: .profession)
		country = try c.decodeIfPresent(String.self, forKey: .country)
		city = try c.decodeIfPresent(String.self, forKey: .city)
		timezone = try c.decodeIfPresent(String.self, forKey: .timezone)
		goal = try c.decodeIfPresent(String.self, forKey: .goal)
		vacationDays = try c.decodeIfPresent(Int.self, forKey: .vacationDays)
		if let value = try? c.decode(Double.self, forKey: .workHoursTargetDaily) {
			workHoursTargetDaily = value
		} else if let raw = try? c.decode(String.self, forKey: .workHoursTargetDaily) {
			workHoursTargetDaily = Double(raw)
		} else {
			workHoursTargetDaily = nil
		}
		workingDays = try c.decodeIfPresent([Int].self, forKey: .workingDays)
		appSettings = try? c.decode(AppSettings.self, forKey: .appSettings)
		createdAt = try c.decodeIfPresent(String.self, forKey: .createdAt)
		updatedAt = try c.decodeIfPresent(String.self, forKey: .updatedAt)
	}
}

struct AppSettings: Codable, Hashable {
	var pomodoro: PomodoroPreferences?
	var timer: TimerDurationSettings?
	var notifications: NotificationPreferences?
	var theme: String?
	var season: String?
	var onboardingDone: Bool?
	var vacation: VacationSettings?
	var ai: AiAssistantSettings?

	var resolvedSeason: KronaSeason {
		KronaSeason.resolve(season ?? theme)
	}
}

struct PomodoroPreferences: Codable, Hashable {
	var allowSound: Bool?
	var notifyTimer: Bool?
	var autoAdvance: Bool?

	static let `default` = PomodoroPreferences(allowSound: true, notifyTimer: true, autoAdvance: true)

	var allowSoundResolved: Bool { allowSound != false }
	var notifyTimerResolved: Bool { notifyTimer != false }
	var autoAdvanceResolved: Bool { autoAdvance != false }
}

struct TimerDurationSettings: Codable, Hashable {
	var workMinutes: Int?
	var breakMinutes: Int?
	var longBreakMinutes: Int?
	var style: String?

	static let `default` = TimerDurationSettings(workMinutes: 25, breakMinutes: 5, longBreakMinutes: 15, style: "pomodoro")

	var work: Int { max(1, workMinutes ?? 25) }
	var shortBreak: Int { max(1, breakMinutes ?? 5) }
	var longBreak: Int { max(1, longBreakMinutes ?? 15) }
	var isWorkFree: Bool { style == "workFree" }
}

struct NotificationPreferences: Codable, Hashable {
	var allowAll: Bool?
	var notifyReminders: Bool?
	var notifyRoutine: Bool?
	var notifyDeadlines: Bool?
	var notifyTaskComplete: Bool?

	static let `default` = NotificationPreferences(
		allowAll: true,
		notifyReminders: true,
		notifyRoutine: true,
		notifyDeadlines: true,
		notifyTaskComplete: true
	)

	var allowAllResolved: Bool { allowAll != false }
	var remindersResolved: Bool { notifyReminders != false }
	var deadlinesResolved: Bool { notifyDeadlines != false }
	var timerResolved: Bool { true }
}

struct VacationSettings: Codable, Hashable {
	var active: Bool?
	var days: [String]?
	var startedAt: String?
	var scheduledDays: [String]?
	var activatedBySchedule: Bool?
	var suppressScheduledActivation: Bool?

	var isActive: Bool { active == true }
}

struct AiAssistantSettings: Codable, Hashable {
	var assistantName: String?
	var preferences: String?
	var tone: String?
	var voiceEnabled: Bool?
	var wakeWordEnabled: Bool?
	var hintsEnabled: Bool?
	var voiceId: String?

	static let `default` = AiAssistantSettings(
		assistantName: "Carmen",
		tone: "concise",
		voiceEnabled: false,
		hintsEnabled: true
	)
}

struct Project: Codable, Identifiable, Hashable {
	var id: UUID
	var userId: UUID
	var name: String
	var deadline: String?
	var reminder: Bool
	var timeAssignedMinutes: Int
	var timeWorkedMinutes: Int
	var createdAt: String?
	var updatedAt: String?

	enum CodingKeys: String, CodingKey {
		case id, name, deadline, reminder
		case userId = "user_id"
		case timeAssignedMinutes = "time_assigned_minutes"
		case timeWorkedMinutes = "time_worked_minutes"
		case createdAt = "created_at"
		case updatedAt = "updated_at"
	}

	var isUndefined: Bool { name.trimmingCharacters(in: .whitespaces).lowercased() == "undefined" }
}

struct TaskItem: Codable, Identifiable, Hashable {
	var id: UUID
	var userId: UUID
	var projectId: UUID?
	var name: String
	var status: String
	var completedAt: String?
	var deadline: String?
	var scheduleMode: String
	var dailyGoalMinutes: Int
	var timeAssignedMinutes: Int
	var totalTimeWorkedMinutes: Int
	var reminder: Bool
	var repeatable: Bool
	var prioritized: Bool
	var createdAt: String?
	var updatedAt: String?

	enum CodingKeys: String, CodingKey {
		case id, name, status, deadline, reminder, repeatable, prioritized
		case userId = "user_id"
		case projectId = "project_id"
		case completedAt = "completed_at"
		case scheduleMode = "schedule_mode"
		case dailyGoalMinutes = "daily_goal_minutes"
		case timeAssignedMinutes = "time_assigned_minutes"
		case totalTimeWorkedMinutes = "total_time_worked_minutes"
		case createdAt = "created_at"
		case updatedAt = "updated_at"
	}

	var isDone: Bool { status == "done" }
}

struct ReminderItem: Codable, Identifiable, Hashable {
	var id: UUID
	var userId: UUID
	var name: String
	var type: String
	var dateCreated: String
	var dueDate: String?
	var occurrence: String
	var taskId: UUID?
	var projectId: UUID?
	var sortOrder: Int?
	var subscriptionValue: Double?
	var vacationEndDate: String?
	var activateVacationMode: Bool?
	var emailNotify: Bool?
	var emailNotifiedAt: String?
	var createdAt: String?
	var updatedAt: String?

	enum CodingKeys: String, CodingKey {
		case id, name, type, occurrence
		case userId = "user_id"
		case dateCreated = "date_created"
		case dueDate = "due_date"
		case taskId = "task_id"
		case projectId = "project_id"
		case sortOrder = "sort_order"
		case subscriptionValue = "subscription_value"
		case vacationEndDate = "vacation_end_date"
		case activateVacationMode = "activate_vacation_mode"
		case emailNotify = "email_notify"
		case emailNotifiedAt = "email_notified_at"
		case createdAt = "created_at"
		case updatedAt = "updated_at"
	}
}

struct NoteItem: Codable, Identifiable, Hashable {
	var id: UUID
	var userId: UUID
	var title: String
	var body: String
	var createdAt: String?
	var updatedAt: String?

	enum CodingKeys: String, CodingKey {
		case id, title, body
		case userId = "user_id"
		case createdAt = "created_at"
		case updatedAt = "updated_at"
	}

	var plainBody: String {
		body
			.replacingOccurrences(of: "<[^>]+>", with: "", options: .regularExpression)
			.replacingOccurrences(of: "&nbsp;", with: " ")
			.replacingOccurrences(of: "&amp;", with: "&")
	}
}

struct DailyChallenge: Codable, Identifiable, Hashable {
	var id: UUID
	var userId: UUID
	var title: String
	var challengeType: String
	var targetValue: Int
	var progressValue: Int
	var taskIds: [UUID]
	var giftKey: String
	var challengeDate: String
	var status: String
	var repeatDaily: Bool
	var completedAt: String?
	var createdAt: String?
	var updatedAt: String?

	enum CodingKeys: String, CodingKey {
		case id, title, status
		case userId = "user_id"
		case challengeType = "challenge_type"
		case targetValue = "target_value"
		case progressValue = "progress_value"
		case taskIds = "task_ids"
		case giftKey = "gift_key"
		case challengeDate = "challenge_date"
		case repeatDaily = "repeat_daily"
		case completedAt = "completed_at"
		case createdAt = "created_at"
		case updatedAt = "updated_at"
	}

	var progress: Double {
		guard targetValue > 0 else { return 0 }
		return min(1, Double(progressValue) / Double(targetValue))
	}
}

struct FocusSession: Codable, Identifiable, Hashable {
	var id: UUID
	var userId: UUID
	var startedAt: String
	var durationSeconds: Int
	var sessionKind: String
	var taskId: UUID?
	var createdAt: String?

	enum CodingKeys: String, CodingKey {
		case id
		case userId = "user_id"
		case startedAt = "started_at"
		case durationSeconds = "duration_seconds"
		case sessionKind = "session_kind"
		case taskId = "task_id"
		case createdAt = "created_at"
	}
}

struct WorkDay: Codable, Identifiable, Hashable {
	var id: UUID
	var userId: UUID
	var workDate: String
	var hoursWorkedDaily: Double
	var hoursRestedDaily: Double
	var createdAt: String?
	var updatedAt: String?

	enum CodingKeys: String, CodingKey {
		case id
		case userId = "user_id"
		case workDate = "work_date"
		case hoursWorkedDaily = "hours_worked_daily"
		case hoursRestedDaily = "hours_rested_daily"
		case createdAt = "created_at"
		case updatedAt = "updated_at"
	}
}

struct UserSubscription: Codable, Hashable {
	var userId: UUID
	var status: String
	var trialEndsAt: String?
	var currentPeriodEnd: String?
	var endsAt: String?
	var lemonSubscriptionId: String?
	var portalUrl: String?

	enum CodingKeys: String, CodingKey {
		case status
		case userId = "user_id"
		case trialEndsAt = "trial_ends_at"
		case currentPeriodEnd = "current_period_end"
		case endsAt = "ends_at"
		case lemonSubscriptionId = "lemon_subscription_id"
		case portalUrl = "portal_url"
	}
}

struct AiConversation: Codable, Identifiable, Hashable {
	var id: String
	var userId: UUID?
	var title: String
	var messages: [AiChatMessage]
	var createdAt: String
	var updatedAt: String

	enum CodingKeys: String, CodingKey {
		case id, title, messages
		case userId = "user_id"
		case createdAt = "created_at"
		case updatedAt = "updated_at"
	}
}

struct AiChatMessage: Codable, Identifiable, Hashable {
	var id: String
	var role: String
	var content: String
	var createdAt: String
	var actions: [String]?

	static func make(role: String, content: String) -> AiChatMessage {
		AiChatMessage(
			id: "\(role)-\(Int(Date().timeIntervalSince1970 * 1000))-\(UUID().uuidString.prefix(6))",
			role: role,
			content: content,
			createdAt: ISO8601DateFormatter().string(from: Date())
		)
	}
}

struct SubscriptionStatusResponse: Codable {
	var hasAccess: Bool
	var role: String?
	var admin: Bool?
	var blockReason: String?
}

struct CheckoutResponse: Codable {
	var url: String?
	var checkoutUrl: String?
	var error: String?
}

enum AccessBlockReason: String {
	case none
	case no_subscription
	case trial_expired
	case payment_required
	case subscription_ended
}

enum PremiumFeature: String, CaseIterable, Identifiable {
	case reminders, challenges, performance, notes, ai
	var id: String { rawValue }

	var label: String {
		switch self {
		case .reminders: return "Reminders"
		case .challenges: return "Daily Challenges"
		case .performance: return "Performance"
		case .notes: return "Notes"
		case .ai: return "Krona AI"
		}
	}

	var subscribeQuery: String { rawValue }
}

enum KronaTab: String, CaseIterable, Identifiable {
	case home, projects, challenges, reminders, more
	var id: String { rawValue }

	var title: String {
		switch self {
		case .home: return "Home"
		case .projects: return "My projects"
		case .challenges: return "Challenges"
		case .reminders: return "Reminders"
		case .more: return "More"
		}
	}

	var systemImage: String {
		switch self {
		case .home: return "house"
		case .projects: return "folder"
		case .challenges: return "trophy"
		case .reminders: return "bell"
		case .more: return "square.grid.2x2"
		}
	}

	var premiumFeature: PremiumFeature? {
		switch self {
		case .challenges: return .challenges
		case .reminders: return .reminders
		default: return nil
		}
	}
}

enum MoreDestination: String, Identifiable {
	case performance, settings, help, notes
	var id: String { rawValue }

	var title: String {
		switch self {
		case .performance: return "Performance"
		case .settings: return "Settings"
		case .help: return "Help Center"
		case .notes: return "Notes"
		}
	}

	var systemImage: String {
		switch self {
		case .performance: return "chart.bar"
		case .settings: return "gearshape"
		case .help: return "questionmark.circle"
		case .notes: return "note.text"
		}
	}

	var premiumFeature: PremiumFeature? {
		switch self {
		case .performance: return .performance
		case .notes: return .notes
		default: return nil
		}
	}
}
