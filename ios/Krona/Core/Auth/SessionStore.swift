import Foundation
import AuthenticationServices
import Auth
import Observation
import Supabase
import UIKit

enum AppRoute: Equatable {
	case splash
	case needsConfig
	case auth
	case completeProfile
	case home
}

@MainActor
@Observable
final class SessionStore {
	var route: AppRoute = .splash
	var userId: UUID?
	var email: String?
	var metaFirstName = ""
	var metaLastName = ""
	var personal: PersonalRow?
	var isBusy = false
	var authMessage: String?
	var needsEmailVerification = false
	var recoveryMode = false

	private var presenter = WebAuthPresenter()

	func bootstrap() async {
		guard AppConfig.isConfigured else {
			route = .needsConfig
			return
		}
		do {
			let session = try await KronaSupabase.auth.session
			await apply(session: session)
		} catch {
			userId = nil
			route = .auth
		}
	}

	func handleOpenURL(_ url: URL) async {
		guard url.scheme == AppConfig.authCallbackScheme else { return }
		do {
			let session = try await KronaSupabase.auth.session(from: url)
			if url.absoluteString.contains("type=recovery") {
				recoveryMode = true
			}
			await apply(session: session)
		} catch {
			authMessage = error.localizedDescription
		}
	}

	func signIn(email: String, password: String) async {
		isBusy = true
		authMessage = nil
		defer { isBusy = false }
		do {
			let session = try await KronaSupabase.auth.signIn(email: email, password: password)
			await apply(session: session)
		} catch {
			authMessage = friendlyAuthError(error)
		}
	}

	func signUp(
		firstName: String,
		lastName: String,
		email: String,
		password: String,
		birthDate: String,
		marketingEmails: Bool
	) async {
		isBusy = true
		authMessage = nil
		defer { isBusy = false }
		guard PasswordPolicy.isStrong(password) else {
			authMessage = "Choose a stronger password that meets all requirements below."
			return
		}
		guard let normalized = BirthDateParser.parse(birthDate) else {
			authMessage = "Birth date format is invalid."
			return
		}
		do {
			let fullName = "\(firstName) \(lastName)".trimmingCharacters(in: .whitespaces)
			let result = try await KronaSupabase.auth.signUp(
				email: email,
				password: password,
				data: [
					"full_name": .string(fullName),
					"first_name": .string(firstName),
					"last_name": .string(lastName),
					"birth_date": .string(normalized),
					"working_days": .array([.integer(1), .integer(2), .integer(3), .integer(4), .integer(5)]),
					"marketing_emails": .bool(marketingEmails),
				],
				redirectTo: AppConfig.authCallbackURL
			)
			if result.session != nil {
				await apply(session: try await KronaSupabase.auth.session)
			} else {
				needsEmailVerification = true
				authMessage = "Check your email to confirm your account."
			}
		} catch {
			authMessage = friendlyAuthError(error)
		}
	}

	func sendMagicLink(email: String) async {
		isBusy = true
		authMessage = nil
		defer { isBusy = false }
		do {
			try await KronaSupabase.auth.signInWithOTP(
				email: email,
				redirectTo: AppConfig.authCallbackURL,
				shouldCreateUser: false
			)
			authMessage = "Magic link sent. Check your inbox."
		} catch {
			authMessage = friendlyAuthError(error)
		}
	}

	func sendPasswordReset(email: String) async {
		isBusy = true
		authMessage = nil
		defer { isBusy = false }
		do {
			try await KronaSupabase.auth.resetPasswordForEmail(email, redirectTo: AppConfig.authCallbackURL)
			authMessage = "Password reset email sent."
		} catch {
			authMessage = friendlyAuthError(error)
		}
	}

	func updatePassword(_ password: String) async -> Bool {
		guard PasswordPolicy.isStrong(password) else {
			authMessage = "Choose a stronger password that meets all requirements below."
			return false
		}
		isBusy = true
		defer { isBusy = false }
		do {
			try await KronaSupabase.auth.update(user: UserAttributes(password: password))
			recoveryMode = false
			ToastCenter.shared.show("Password updated.")
			return true
		} catch {
			authMessage = friendlyAuthError(error)
			return false
		}
	}

	func signInWithGoogle() async {
		isBusy = true
		authMessage = nil
		defer { isBusy = false }
		do {
			let url = try KronaSupabase.auth.getOAuthSignInURL(
				provider: .google,
				redirectTo: AppConfig.authCallbackURL
			)
			let callback = try await presenter.start(url: url)
			let session = try await KronaSupabase.auth.session(from: callback)
			await apply(session: session)
		} catch {
			if (error as NSError).code == ASWebAuthenticationSessionError.canceledLogin.rawValue { return }
			authMessage = friendlyAuthError(error)
		}
	}

	func signOut() async {
		try? await KronaSupabase.auth.signOut()
		userId = nil
		email = nil
		personal = nil
		route = .auth
	}

	func completeProfile(
		firstName: String,
		lastName: String,
		email: String,
		birthDate: String,
		job: String,
		country: String
	) async -> Bool {
		guard let userId else { return false }
		let firstName = firstName.trimmingCharacters(in: .whitespacesAndNewlines)
		let lastName = lastName.trimmingCharacters(in: .whitespacesAndNewlines)
		let email = email.trimmingCharacters(in: .whitespacesAndNewlines)
		let job = job.trimmingCharacters(in: .whitespacesAndNewlines)
		let country = country.trimmingCharacters(in: .whitespacesAndNewlines)
		guard let normalized = BirthDateParser.parse(birthDate) else {
			authMessage = "Please enter a valid birth date."
			return false
		}
		isBusy = true
		defer { isBusy = false }
		do {
			struct PersonalPatch: Encodable {
				var email_address: String
				var first_name: String
				var last_name: String
				var birthday: String
				var profession: String?
				var country: String?
			}
			struct SavedRow: Decodable {
				var userId: UUID
				enum CodingKeys: String, CodingKey { case userId = "user_id" }
			}
			let patch = PersonalPatch(
				email_address: email,
				first_name: firstName,
				last_name: lastName,
				birthday: normalized,
				profession: job.isEmpty ? nil : job,
				country: country.isEmpty ? nil : country
			)
			// Signup already inserts a `personal` row. UPDATE avoids PostgREST
			// ON CONFLICT + RLS failures that look like a generic save error.
			let updated: [SavedRow] = try await KronaSupabase.client.from("personal")
				.update(patch)
				.eq("user_id", value: userId)
				.select("user_id")
				.execute()
				.value
			if updated.isEmpty {
				struct PersonalInsert: Encodable {
					var user_id: String
					var email_address: String
					var first_name: String
					var last_name: String
					var birthday: String
					var profession: String?
					var country: String?
				}
				try await KronaSupabase.client.from("personal")
					.insert([
						PersonalInsert(
							user_id: userId.uuidString.lowercased(),
							email_address: email,
							first_name: firstName,
							last_name: lastName,
							birthday: normalized,
							profession: patch.profession,
							country: patch.country
						)
					])
					.execute()
			}

			try? await KronaSupabase.auth.update(user: UserAttributes(data: [
				"first_name": .string(firstName),
				"last_name": .string(lastName),
				"full_name": .string("\(firstName) \(lastName)".trimmingCharacters(in: .whitespaces)),
				"birth_date": .string(normalized),
			]))

			struct ProfileUpsert: Encodable {
				var id: String
				var email: String
				var first_name: String
				var last_name: String
				var birthday: String
				var full_name: String
			}
			try? await KronaSupabase.client.from("profiles")
				.upsert(
					[
						ProfileUpsert(
							id: userId.uuidString.lowercased(),
							email: email,
							first_name: firstName,
							last_name: lastName,
							birthday: normalized,
							full_name: "\(firstName) \(lastName)".trimmingCharacters(in: .whitespaces)
						)
					],
					onConflict: "id"
				)
				.execute()

			await refreshPersonal()
			route = .home
			return true
		} catch {
			authMessage = Self.profileSaveMessage(error)
			return false
		}
	}

	@discardableResult
	func refreshPersonal() async -> Bool {
		guard let userId else { return false }
		do {
			let rows: [PersonalRow] = try await KronaSupabase.client.from("personal")
				.select("id,user_id,email_address,first_name,last_name,birthday,profession,country,city,timezone,goal,app_settings,created_at,updated_at")
				.eq("user_id", value: userId)
				.limit(1)
				.execute()
				.value
			personal = rows.first
			return true
		} catch {
			personal = nil
			return false
		}
	}

	private static func profileSaveMessage(_ error: Error) -> String {
		let text: String
		if let postgrest = error as? PostgrestError {
			text = postgrest.message
		} else {
			text = error.localizedDescription
		}
		if text.localizedCaseInsensitiveContains("jwt") || text.localizedCaseInsensitiveContains("unauthorized") {
			return "Your session expired. Sign in again, then continue."
		}
		if text.localizedCaseInsensitiveContains("row-level security") || text.localizedCaseInsensitiveContains("42501") {
			return "Could not save your profile (permission denied). Try signing out and back in."
		}
		if text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
			return "Could not save your profile. Please try again."
		}
		return text
	}

	private func apply(session: Session) async {
		userId = session.user.id
		email = session.user.email
		if case let .string(v) = session.user.userMetadata["first_name"] { metaFirstName = v }
		if case let .string(v) = session.user.userMetadata["given_name"] { if metaFirstName.isEmpty { metaFirstName = v } }
		if case let .string(v) = session.user.userMetadata["last_name"] { metaLastName = v }
		if case let .string(v) = session.user.userMetadata["family_name"] { if metaLastName.isEmpty { metaLastName = v } }
		var loaded = await refreshPersonal()
		if !loaded {
			loaded = await refreshPersonal()
		}
		// Same rule as the website: only ask for Complete Profile when we successfully
		// loaded `personal` and it has no birthday. A failed read must not look like a new user.
		if personal?.hasBirthday == true {
			route = .home
		} else if loaded {
			route = .completeProfile
		} else {
			route = .home
		}
	}

	private func friendlyAuthError(_ error: Error) -> String {
		let text = error.localizedDescription
		if text.localizedCaseInsensitiveContains("invalid login") {
			return "Invalid email or password."
		}
		if text.localizedCaseInsensitiveContains("network") {
			return "Cannot reach Krona. Check your connection."
		}
		return text
	}
}

@MainActor
final class WebAuthPresenter: NSObject, ASWebAuthenticationPresentationContextProviding {
	private var session: ASWebAuthenticationSession?

	func start(url: URL) async throws -> URL {
		try await withCheckedThrowingContinuation { continuation in
			let session = ASWebAuthenticationSession(
				url: url,
				callbackURLScheme: AppConfig.authCallbackScheme
			) { callbackURL, error in
				if let error {
					continuation.resume(throwing: error)
					return
				}
				guard let callbackURL else {
					continuation.resume(throwing: URLError(.badURL))
					return
				}
				continuation.resume(returning: callbackURL)
			}
			session.presentationContextProvider = self
			session.prefersEphemeralWebBrowserSession = false
			self.session = session
			session.start()
		}
	}

	func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
		UIApplication.shared.connectedScenes
			.compactMap { $0 as? UIWindowScene }
			.flatMap(\.windows)
			.first(where: \.isKeyWindow) ?? ASPresentationAnchor()
	}
}
