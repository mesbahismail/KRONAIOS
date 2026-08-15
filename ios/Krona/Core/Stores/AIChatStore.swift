import Foundation
import Observation

@MainActor
@Observable
final class AIChatStore {
	var conversations: [AiConversation] = []
	var activeId: String?
	var draft = ""
	var streaming = false
	var errorText: String?
	var usageLabel: String?

	private var streamTask: Task<Void, Never>?
	private var userId: UUID?
	private let defaults = UserDefaults.standard
	private let maxConversations = 30
	private let maxMessages = 40
	private let maxTitle = 120
	private let maxId = 80

	var active: AiConversation? {
		conversations.first(where: { $0.id == activeId })
	}

	func hydrate(userId: UUID) async {
		self.userId = userId
		let local = loadLocal(userId: userId)
		var merged = local
		do {
			let remote: [AiConversation] = try await KronaSupabase.client.from("ai_chat_conversations")
				.select()
				.eq("user_id", value: userId)
				.order("updated_at", ascending: false)
				.limit(maxConversations)
				.execute()
				.value
			merged = merge(local: local, remote: remote, userId: userId)
		} catch { }
		let tombstones = loadTombstones(userId: userId)
		merged.removeAll { tombstones.contains($0.id) }
		for id in tombstones {
			try? await KronaSupabase.client.from("ai_chat_conversations")
				.delete()
				.eq("user_id", value: userId)
				.eq("id", value: id)
				.execute()
		}
		conversations = Array(merged.prefix(maxConversations))
		saveLocal(userId: userId)
		if activeId == nil { activeId = conversations.first?.id }
	}

	func newChat() {
		guard let userId else { return }
		let id = String("conv-\(Int(Date().timeIntervalSince1970))-\(UUID().uuidString.prefix(6))".prefix(maxId))
		let now = ISO8601DateFormatter().string(from: Date())
		let conv = AiConversation(id: id, userId: userId, title: "New chat", messages: [], createdAt: now, updatedAt: now)
		conversations.insert(conv, at: 0)
		conversations = Array(conversations.prefix(maxConversations))
		activeId = id
		clearTombstone(id, userId: userId)
		saveLocal(userId: userId)
	}

	func deleteChat(_ id: String) async {
		guard let userId else { return }
		conversations.removeAll { $0.id == id }
		if activeId == id { activeId = conversations.first?.id }
		addTombstone(id, userId: userId)
		saveLocal(userId: userId)
		do {
			try await KronaSupabase.client.from("ai_chat_conversations")
				.delete()
				.eq("user_id", value: userId)
				.eq("id", value: id)
				.execute()
			clearTombstone(id, userId: userId)
		} catch {
			/* keep tombstone so hydrate won't resurrect */
		}
	}

	func cancelStream() {
		streamTask?.cancel()
		streamTask = nil
		streaming = false
	}

	func send(projectContext: String?) async {
		guard let userId, !draft.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { return }
		if activeId == nil { newChat() }
		guard let index = conversations.firstIndex(where: { $0.id == activeId }) else { return }
		let text = draft.trimmingCharacters(in: .whitespacesAndNewlines)
		draft = ""
		conversations[index].messages.append(.make(role: "user", content: text))
		if conversations[index].title == "New chat" {
			conversations[index].title = String(text.prefix(maxTitle))
		}
		let assistant = AiChatMessage.make(role: "assistant", content: "")
		conversations[index].messages.append(assistant)
		trimMessages(at: index)
		touch(index)
		saveLocal(userId: userId)
		streaming = true
		errorText = nil

		streamTask?.cancel()
		streamTask = Task { [weak self] in
			guard let self else { return }
			do {
				var payload: [String: Any] = [
					"messages": self.conversations[index].messages.dropLast().map {
						["role": $0.role, "content": $0.content]
					},
					"context": [
						"localDate": KronaDate.localDayKey(),
					],
				]
				if let projectContext, !projectContext.isEmpty {
					payload["preferences"] = projectContext
				}
				try await KronaAPIClient.shared.streamSSE("/api/ai/chat", json: payload) { data in
					Task { @MainActor in
						self.handleSSE(data, conversationIndex: index)
					}
				}
			} catch is CancellationError {
				/* dismissed */
			} catch KronaAPIError.unauthorized {
				await MainActor.run { ToastCenter.shared.error("Please sign in again.") }
			} catch KronaAPIError.forbidden {
				await MainActor.run { ToastCenter.shared.error("Krona AI is a Pro feature.") }
			} catch {
				await MainActor.run {
					self.errorText = error.localizedDescription
					ToastCenter.shared.error(error.localizedDescription)
				}
			}
			await MainActor.run {
				self.streaming = false
				self.persistActive()
			}
		}
	}

	private func handleSSE(_ data: Data, conversationIndex: Int) {
		guard conversations.indices.contains(conversationIndex) else { return }
		guard let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
		      let type = obj["type"] as? String else { return }
		switch type {
		case "delta":
			if let text = obj["text"] as? String, let last = conversations[conversationIndex].messages.indices.last {
				conversations[conversationIndex].messages[last].content += text
			}
		case "error":
			errorText = obj["error"] as? String
			ToastCenter.shared.error(errorText ?? "Krona AI error.")
		case "done":
			streaming = false
		case "meta":
			break
		default:
			break
		}
		touch(conversationIndex)
	}

	private func persistActive() {
		guard let userId, let index = conversations.firstIndex(where: { $0.id == activeId }) else { return }
		saveLocal(userId: userId)
		let conv = conversations[index]
		struct Row: Encodable {
			var user_id: UUID
			var id: String
			var title: String
			var messages: [AiChatMessage]
			var updated_at: String
		}
		Task {
			try? await KronaSupabase.client.from("ai_chat_conversations")
				.upsert(Row(
					user_id: userId,
					id: conv.id,
					title: String(conv.title.prefix(120)),
					messages: Array(conv.messages.suffix(40)),
					updated_at: conv.updatedAt
				), onConflict: "user_id,id")
				.execute()
		}
	}

	private func touch(_ index: Int) {
		conversations[index].updatedAt = ISO8601DateFormatter().string(from: Date())
		let item = conversations.remove(at: index)
		conversations.insert(item, at: 0)
		activeId = item.id
	}

	private func trimMessages(at index: Int) {
		if conversations[index].messages.count > maxMessages {
			conversations[index].messages = Array(conversations[index].messages.suffix(maxMessages))
		}
	}

	private func merge(local: [AiConversation], remote: [AiConversation], userId: UUID) -> [AiConversation] {
		var byId: [String: AiConversation] = [:]
		for item in local + remote {
			if let existing = byId[item.id] {
				if item.updatedAt > existing.updatedAt { byId[item.id] = item }
			} else {
				byId[item.id] = item
			}
		}
		return byId.values.sorted { $0.updatedAt > $1.updatedAt }
	}

	private func key(_ userId: UUID, _ suffix: String) -> String {
		"krona:ai-chat-\(suffix):\(userId.uuidString)"
	}

	private func loadLocal(userId: UUID) -> [AiConversation] {
		guard let data = defaults.data(forKey: key(userId, "conversations")),
		      let rows = try? JSONDecoder().decode([AiConversation].self, from: data) else { return [] }
		return rows
	}

	private func saveLocal(userId: UUID) {
		if let data = try? JSONEncoder().encode(Array(conversations.prefix(maxConversations))) {
			defaults.set(data, forKey: key(userId, "conversations"))
		}
	}

	private func loadTombstones(userId: UUID) -> Set<String> {
		Set(defaults.stringArray(forKey: key(userId, "deleted")) ?? [])
	}

	private func addTombstone(_ id: String, userId: UUID) {
		var set = loadTombstones(userId: userId)
		set.insert(id)
		defaults.set(Array(set), forKey: key(userId, "deleted"))
	}

	private func clearTombstone(_ id: String, userId: UUID) {
		var set = loadTombstones(userId: userId)
		set.remove(id)
		defaults.set(Array(set), forKey: key(userId, "deleted"))
	}
}
