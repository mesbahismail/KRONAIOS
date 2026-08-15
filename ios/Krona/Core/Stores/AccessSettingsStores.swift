import Foundation
import Observation

@MainActor
@Observable
final class AccessStore {
	var hasProAccess = false
	var role: String = "user"
	var isAdmin = false
	var blockReason: String?
	var isLoading = false

	var isPro: Bool { hasProAccess || isAdmin }

	func refresh() async {
		isLoading = true
		defer { isLoading = false }
		do {
			let status = try await SubscriptionAPI.status()
			hasProAccess = status.hasAccess
			role = status.role ?? "user"
			isAdmin = status.admin == true
			blockReason = status.blockReason
		} catch KronaAPIError.unauthorized {
			hasProAccess = false
		} catch {
			// Keep last known access if offline.
		}
	}

	func isLocked(_ feature: PremiumFeature?) -> Bool {
		guard let feature else { return false }
		if feature == .notes { return !isPro }
		return !isPro
	}
}

@MainActor
@Observable
final class SettingsStore {
	var settings = AppSettings()
	var season: KronaSeason = .autumn
	private let defaultsKey = "krona-theme"

	init() {
		if let stored = UserDefaults.standard.string(forKey: defaultsKey) {
			season = KronaSeason.resolve(stored)
			settings.theme = season.rawValue
			settings.season = season.rawValue
		}
	}

	func hydrate(from personal: PersonalRow?) {
		if let app = personal?.appSettings {
			settings = app
			season = app.resolvedSeason
			UserDefaults.standard.set(season.rawValue, forKey: defaultsKey)
		}
	}

	func applySeason(_ next: KronaSeason, userId: UUID?, email: String?) async {
		season = next
		settings.theme = next.rawValue
		settings.season = next.rawValue
		UserDefaults.standard.set(next.rawValue, forKey: defaultsKey)
		await persist(userId: userId, email: email)
	}

	func persist(userId: UUID?, email: String?) async {
		guard let userId else { return }
		struct PersonalPatch: Encodable {
			var user_id: UUID
			var email_address: String
			var app_settings: AppSettings
		}
		do {
			try await KronaSupabase.client.from("personal")
				.upsert(
					PersonalPatch(user_id: userId, email_address: email ?? "", app_settings: settings),
					onConflict: "user_id"
				)
				.execute()
		} catch {
			ToastCenter.shared.error("Could not save settings.")
		}
	}

	var vacationActive: Bool { settings.vacation?.isActive == true }

	func setVacation(_ active: Bool, userId: UUID?, email: String?) async {
		var vac = settings.vacation ?? VacationSettings()
		vac.active = active
		if active { vac.startedAt = ISO8601DateFormatter().string(from: Date()) }
		settings.vacation = vac
		await persist(userId: userId, email: email)
	}
}
