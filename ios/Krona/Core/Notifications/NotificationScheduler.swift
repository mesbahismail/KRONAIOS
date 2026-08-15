import Foundation
import UserNotifications

@MainActor
final class NotificationScheduler {
	static let shared = NotificationScheduler()
	private let center = UNUserNotificationCenter.current()
	private let timerId = "krona.timer.end"

	func requestIfNeeded() async {
		let settings = await center.notificationSettings()
		if settings.authorizationStatus == .notDetermined {
			_ = try? await center.requestAuthorization(options: [.alert, .sound, .badge])
		}
	}

	func scheduleTimerEnd(at date: Date, mode: TimerMode) {
		center.removePendingNotificationRequests(withIdentifiers: [timerId])
		let content = UNMutableNotificationContent()
		content.title = "Krona"
		content.body = mode == .work ? "Focus session complete." : "Break is over."
		content.sound = .default
		let seconds = max(1, date.timeIntervalSinceNow)
		let trigger = UNTimeIntervalNotificationTrigger(timeInterval: seconds, repeats: false)
		center.add(UNNotificationRequest(identifier: timerId, content: content, trigger: trigger))
	}

	func cancelTimerEnd() {
		center.removePendingNotificationRequests(withIdentifiers: [timerId])
	}

	func resyncReminders(_ reminders: [ReminderItem]) {
		center.getPendingNotificationRequests { [weak self] pending in
			let reminderIds = pending.map(\.identifier).filter { $0.hasPrefix("krona.reminder.") }
			self?.center.removePendingNotificationRequests(withIdentifiers: reminderIds)
			for reminder in reminders {
				self?.scheduleReminder(reminder)
			}
		}
	}

	func scheduleReminder(_ reminder: ReminderItem) {
		guard let due = KronaDate.parse(reminder.dueDate) ?? KronaDate.ymdDate(reminder.dueDate ?? ""),
		      due > Date() else { return }
		let content = UNMutableNotificationContent()
		content.title = "Reminder"
		content.body = reminder.name
		content.sound = .default
		let comps = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute], from: due)
		var repeats = false
		var triggerComps = comps
		switch reminder.occurrence {
		case "daily":
			triggerComps = Calendar.current.dateComponents([.hour, .minute], from: due)
			repeats = true
		case "weekly":
			triggerComps = Calendar.current.dateComponents([.weekday, .hour, .minute], from: due)
			repeats = true
		case "monthly":
			triggerComps = Calendar.current.dateComponents([.day, .hour, .minute], from: due)
			repeats = true
		case "yearly":
			triggerComps = Calendar.current.dateComponents([.month, .day, .hour, .minute], from: due)
			repeats = true
		default:
			break
		}
		let trigger = UNCalendarNotificationTrigger(dateMatching: triggerComps, repeats: repeats)
		center.add(UNNotificationRequest(identifier: "krona.reminder.\(reminder.id.uuidString)", content: content, trigger: trigger))
	}

	func cancelReminder(_ id: UUID) {
		center.removePendingNotificationRequests(withIdentifiers: ["krona.reminder.\(id.uuidString)"])
	}
}
