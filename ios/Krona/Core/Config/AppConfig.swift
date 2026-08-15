import Foundation

enum AppConfig {
	static let authScheme = "kronaios"
	static let authCallbackScheme = "kronaios"
	static let authCallbackPath = "/auth/callback"
	static var authRedirectURL: URL {
		URL(string: "\(authScheme)://auth/callback")!
	}

	static var authCallbackURL: URL { authRedirectURL }

	static var missingSecretHint: String {
		let missing = missingKeys.isEmpty ? "SUPABASE_URL, SUPABASE_ANON_KEY, API_BASE_URL" : missingKeys.joined(separator: ", ")
		return "Copy ios/Config/Secrets.xcconfig.example to Secrets.xcconfig and paste \(missing). See ios/README.md."
	}

	static var supabaseURL: URL {
		url(for: "SUPABASE_URL")
	}

	static var supabaseAnonKey: String {
		string(for: "SUPABASE_ANON_KEY")
	}

	static var apiBaseURL: URL {
		url(for: "API_BASE_URL")
	}

	static var lemonCheckoutURL: URL? {
		optionalURL(for: "LEMONSQUEEZY_CHECKOUT_URL")
	}

	static var isConfigured: Bool {
		!string(for: "SUPABASE_URL").isEmpty
			&& !supabaseAnonKey.isEmpty
			&& !string(for: "API_BASE_URL").isEmpty
			&& URL(string: string(for: "SUPABASE_URL")) != nil
	}

	static var missingKeys: [String] {
		var keys: [String] = []
		if string(for: "SUPABASE_URL").isEmpty { keys.append("SUPABASE_URL") }
		if supabaseAnonKey.isEmpty { keys.append("SUPABASE_ANON_KEY") }
		if string(for: "API_BASE_URL").isEmpty { keys.append("API_BASE_URL") }
		return keys
	}

	private static func string(for key: String) -> String {
		if let env = ProcessInfo.processInfo.environment[key]?.trimmingCharacters(in: .whitespacesAndNewlines),
		   !env.isEmpty
		{
			return env
		}
		if let plist = Bundle.main.object(forInfoDictionaryKey: key) as? String {
			let trimmed = plist.trimmingCharacters(in: .whitespacesAndNewlines)
			if !trimmed.isEmpty, !trimmed.hasPrefix("$(") { return trimmed }
		}
		return ""
	}

	private static func url(for key: String) -> URL {
		guard let url = URL(string: string(for: key)) else {
			preconditionFailure("Invalid \(key). Set it in Secrets.xcconfig or the scheme environment.")
		}
		return url
	}

	private static func optionalURL(for key: String) -> URL? {
		let raw = string(for: key)
		guard !raw.isEmpty else { return nil }
		return URL(string: raw)
	}
}
