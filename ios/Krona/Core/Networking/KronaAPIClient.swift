import Foundation
import Supabase
import Auth

enum KronaSupabase {
	static let client: SupabaseClient = {
		let decoder = JSONDecoder()
		let encoder = JSONEncoder()
		return SupabaseClient(
			supabaseURL: AppConfig.supabaseURL,
			supabaseKey: AppConfig.supabaseAnonKey,
			options: SupabaseClientOptions(
				db: .init(encoder: encoder, decoder: decoder),
				auth: .init(redirectToURL: AppConfig.authCallbackURL)
			)
		)
	}()

	static var auth: AuthClient { client.auth }

	static func accessToken() async -> String? {
		try? await auth.session.accessToken
	}

	static func currentUserId() async -> UUID? {
		try? await auth.session.user.id
	}
}

enum KronaAPIError: LocalizedError {
	case unauthorized
	case forbidden
	case offline
	case http(Int, String)
	case decoding
	case message(String)

	var errorDescription: String? {
		switch self {
		case .unauthorized: return "Please sign in again."
		case .forbidden: return "This is a Krona Pro feature."
		case .offline: return "You’re offline. Try again when you’re back."
		case .http(_, let body): return body.isEmpty ? "Something went wrong." : body
		case .decoding: return "Could not read the server response."
		case .message(let text): return text
		}
	}
}

actor KronaAPIClient {
	static let shared = KronaAPIClient()

	func get<T: Decodable>(_ path: String, as type: T.Type = T.self) async throws -> T {
		try await request(path, method: "GET", body: nil as Data?, as: type)
	}

	func post<T: Decodable, B: Encodable>(_ path: String, body: B, as type: T.Type = T.self) async throws -> T {
		let data = try JSONEncoder().encode(body)
		return try await request(path, method: "POST", body: data, as: type)
	}

	func post(_ path: String, json: [String: Any] = [:]) async throws -> Data {
		let data = try JSONSerialization.data(withJSONObject: json)
		return try await requestData(path, method: "POST", body: data)
	}

	func request<T: Decodable>(_ path: String, method: String, body: Data?, as type: T.Type) async throws -> T {
		let data = try await requestData(path, method: method, body: body)
		do {
			return try JSONDecoder().decode(type, from: data)
		} catch {
			throw KronaAPIError.decoding
		}
	}

	func requestData(_ path: String, method: String, body: Data?) async throws -> Data {
		guard let url = URL(string: path, relativeTo: AppConfig.apiBaseURL) else {
			throw KronaAPIError.message("Invalid API path.")
		}
		var request = URLRequest(url: url)
		request.httpMethod = method
		request.setValue("application/json", forHTTPHeaderField: "Content-Type")
		request.setValue("application/json", forHTTPHeaderField: "Accept")
		if let token = await KronaSupabase.accessToken() {
			request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
		}
		request.httpBody = body

		let data: Data
		let response: URLResponse
		do {
			(data, response) = try await URLSession.shared.data(for: request)
		} catch {
			throw KronaAPIError.offline
		}
		guard let http = response as? HTTPURLResponse else { throw KronaAPIError.offline }
		if http.statusCode == 401 { throw KronaAPIError.unauthorized }
		if http.statusCode == 403 { throw KronaAPIError.forbidden }
		guard (200 ..< 300).contains(http.statusCode) else {
			let text = String(data: data, encoding: .utf8) ?? ""
			if let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
			   let err = obj["error"] as? String {
				throw KronaAPIError.http(http.statusCode, err)
			}
			throw KronaAPIError.http(http.statusCode, text)
		}
		return data
	}

	/// POST SSE. Yields decoded `data:` JSON payloads. Caller must cancel the task on dismiss.
	func streamSSE(_ path: String, json: [String: Any], onEvent: @escaping (Data) -> Void) async throws {
		guard let url = URL(string: path, relativeTo: AppConfig.apiBaseURL) else {
			throw KronaAPIError.message("Invalid API path.")
		}
		var request = URLRequest(url: url)
		request.httpMethod = "POST"
		request.setValue("application/json", forHTTPHeaderField: "Content-Type")
		request.setValue("text/event-stream", forHTTPHeaderField: "Accept")
		if let token = await KronaSupabase.accessToken() {
			request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
		}
		request.httpBody = try JSONSerialization.data(withJSONObject: json)

		let (bytes, response) = try await URLSession.shared.bytes(for: request)
		if Task.isCancelled { return }
		guard let http = response as? HTTPURLResponse else { throw KronaAPIError.offline }
		if http.statusCode == 401 { throw KronaAPIError.unauthorized }
		if http.statusCode == 403 { throw KronaAPIError.forbidden }
		guard (200 ..< 300).contains(http.statusCode) else {
			throw KronaAPIError.http(http.statusCode, "AI request failed.")
		}

		for try await line in bytes.lines {
			if Task.isCancelled { break }
			let trimmed = line.trimmingCharacters(in: .whitespacesAndNewlines)
			guard trimmed.hasPrefix("data:") else { continue }
			let payload = trimmed.dropFirst(5).trimmingCharacters(in: .whitespaces)
			guard !payload.isEmpty, let data = payload.data(using: .utf8) else { continue }
			onEvent(data)
		}
	}
}

enum SubscriptionAPI {
	static func status() async throws -> SubscriptionStatusResponse {
		try await KronaAPIClient.shared.get("/api/subscription/status")
	}

	static func details() async throws -> Data {
		try await KronaAPIClient.shared.requestData("/api/subscription/details", method: "GET", body: nil)
	}

	static func checkout(interval: String = "yearly") async throws -> URL {
		struct Body: Encodable { var interval: String }
		struct Resp: Decodable {
			var url: String?
			var checkoutUrl: String?
			var error: String?
		}
		let resp: Resp = try await KronaAPIClient.shared.post("/api/subscription/checkout", body: Body(interval: interval))
		if let err = resp.error { throw KronaAPIError.message(err) }
		if let raw = resp.url ?? resp.checkoutUrl, let url = URL(string: raw) { return url }
		if let fallback = AppConfig.lemonCheckoutURL { return fallback }
		throw KronaAPIError.message("Could not start checkout.")
	}

	static func sync() async throws {
		struct Empty: Encodable {}
		struct Resp: Decodable { var ok: Bool? }
		_ = try await KronaAPIClient.shared.post("/api/subscription/sync", body: Empty(), as: Resp.self)
	}
}

enum AccountAPI {
	static func deleteAccount() async throws {
		struct Empty: Encodable {}
		struct Resp: Decodable { var ok: Bool?; var error: String? }
		let resp: Resp = try await KronaAPIClient.shared.post("/api/account/delete", body: Empty())
		if let err = resp.error { throw KronaAPIError.message(err) }
	}

	static func sendFeedback(_ message: String) async throws {
		struct Body: Encodable { var message: String }
		struct Resp: Decodable { var ok: Bool?; var error: String? }
		let resp: Resp = try await KronaAPIClient.shared.post("/api/feedback", body: Body(message: message))
		if let err = resp.error { throw KronaAPIError.message(err) }
	}

	static func sendHelp(subject: String, message: String) async throws {
		struct Body: Encodable { var subject: String; var message: String }
		struct Resp: Decodable { var ok: Bool?; var error: String? }
		let resp: Resp = try await KronaAPIClient.shared.post("/api/help", body: Body(subject: subject, message: message))
		if let err = resp.error { throw KronaAPIError.message(err) }
	}
}
