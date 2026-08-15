import Foundation
import UIKit

enum PasswordPolicy {
	static let minLength = 8

	static func isStrong(_ password: String) -> Bool {
		password.count >= minLength
			&& password.contains(where: { $0.isUppercase })
			&& password.contains(where: { $0.isLowercase })
			&& password.contains(where: { $0.isNumber })
			&& password.contains(where: { !$0.isLetter && !$0.isNumber })
	}

	static func rules(_ password: String) -> [(String, Bool)] {
		[
			("At least 8 characters", password.count >= minLength),
			("One uppercase letter (A–Z)", password.contains(where: \.isUppercase)),
			("One lowercase letter (a–z)", password.contains(where: \.isLowercase)),
			("One number (0–9)", password.contains(where: \.isNumber)),
			("One special character (!@#$…)", password.contains(where: { !$0.isLetter && !$0.isNumber })),
		]
	}
}

enum BirthDateParser {
	static func parse(_ raw: String) -> String? {
		let trimmed = raw.trimmingCharacters(in: .whitespacesAndNewlines)
		if trimmed.range(of: #"^\d{4}-\d{2}-\d{2}$"#, options: .regularExpression) != nil {
			return isValidYMD(trimmed) ? trimmed : nil
		}
		let pattern = #"^(\d{1,2})\s*[\/.-]\s*(\d{1,2})\s*[\/.-]\s*(\d{4})$"#
		guard trimmed.range(of: pattern, options: .regularExpression) != nil else { return nil }
		let parts = trimmed.split { "/.- ".contains($0) }.map(String.init)
		guard parts.count == 3, let day = Int(parts[0]), let month = Int(parts[1]), let year = Int(parts[2]) else { return nil }
		let iso = String(format: "%04d-%02d-%02d", year, month, day)
		return isValidYMD(iso) ? iso : nil
	}

	static func isValidYMD(_ iso: String) -> Bool {
		let f = DateFormatter()
		f.calendar = Calendar(identifier: .gregorian)
		f.locale = Locale(identifier: "en_US_POSIX")
		f.timeZone = TimeZone(secondsFromGMT: 0)
		f.dateFormat = "yyyy-MM-dd"
		guard let date = f.date(from: iso) else { return false }
		return f.string(from: date) == iso
	}

	static func iso(year: Int, month: Int, day: Int) -> String? {
		let iso = String(format: "%04d-%02d-%02d", year, month, day)
		return isValidYMD(iso) ? iso : nil
	}
}

enum KronaDate {
	static let isoFractional: ISO8601DateFormatter = {
		let f = ISO8601DateFormatter()
		f.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
		return f
	}()

	static let iso: ISO8601DateFormatter = {
		let f = ISO8601DateFormatter()
		f.formatOptions = [.withInternetDateTime]
		return f
	}()

	static func parse(_ raw: String?) -> Date? {
		guard let raw, !raw.isEmpty else { return nil }
		return isoFractional.date(from: raw) ?? iso.date(from: raw) ?? ymdDate(raw)
	}

	static func ymd(_ date: Date = Date()) -> String {
		let f = DateFormatter()
		f.calendar = Calendar.current
		f.locale = Locale.current
		f.timeZone = TimeZone.current
		f.dateFormat = "yyyy-MM-dd"
		return f.string(from: date)
	}

	static func ymdDate(_ raw: String) -> Date? {
		let f = DateFormatter()
		f.calendar = Calendar.current
		f.locale = Locale(identifier: "en_US_POSIX")
		f.timeZone = TimeZone.current
		f.dateFormat = "yyyy-MM-dd"
		return f.date(from: String(raw.prefix(10)))
	}

	static func localDayKey(_ date: Date = Date()) -> String { ymd(date) }

	static func formatShort(_ raw: String?) -> String {
		guard let date = parse(raw) ?? ymdDate(raw ?? "") else { return "" }
		let f = DateFormatter()
		f.dateStyle = .medium
		f.timeStyle = .none
		return f.string(from: date)
	}

	static func formatTime(_ seconds: Int) -> String {
		let s = max(0, seconds)
		let m = s / 60
		let r = s % 60
		if m >= 60 {
			let h = m / 60
			let mm = m % 60
			return String(format: "%d:%02d:%02d", h, mm, r)
		}
		return String(format: "%d:%02d", m, r)
	}

	static func formatHours(_ seconds: Int) -> String {
		String(format: "%.1fh", Double(seconds) / 3600)
	}
}

enum Haptics {
	static func tap() {
		UIImpactFeedbackGenerator(style: .light).impactOccurred()
	}

	static func success() {
		UINotificationFeedbackGenerator().notificationOccurred(.success)
	}

	static func warning() {
		UINotificationFeedbackGenerator().notificationOccurred(.warning)
	}
}

@MainActor
final class ToastCenter: ObservableObject {
	static let shared = ToastCenter()
	@Published var message: String?
	@Published var isError = false
	private var hideTask: Task<Void, Never>?

	func show(_ text: String, error: Bool = false) {
		message = text
		isError = error
		hideTask?.cancel()
		hideTask = Task {
			try? await Task.sleep(nanoseconds: 2_800_000_000)
			if !Task.isCancelled { message = nil }
		}
	}

	func error(_ text: String) { show(text, error: true) }
}
