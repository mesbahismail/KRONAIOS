import SwiftUI

@MainActor
struct RemindersView: View {
	@Environment(AppModel.self) private var app
	@Environment(\.kronaSeason) private var season
	@State private var showCreate = false
	@State private var selectedDay = Date()

	var body: some View {
		VStack(spacing: 12) {
			DatePicker("Day", selection: $selectedDay, displayedComponents: .date)
				.datePickerStyle(.compact)
				.padding(.horizontal, 16)
			if app.workspace.reminders.isEmpty {
				KronaEmptyState(title: "No reminders", subtitle: "Add a reminder for a due date or habit.")
				Spacer()
			} else {
				List {
					ForEach(filtered) { reminder in
						HStack {
							VStack(alignment: .leading, spacing: 4) {
								Text(reminder.name).font(KronaFont.semibold(14))
								Text(KronaDate.formatShort(reminder.dueDate)).font(KronaFont.regular(12)).foregroundStyle(season.textMuted)
							}
							Spacer()
							Text(reminder.occurrence).font(KronaFont.regular(11)).foregroundStyle(season.textMuted)
						}
						.listRowBackground(RoundedRectangle(cornerRadius: 16).fill(season.widgetFill).padding(.vertical, 3))
					}
					.onDelete { offsets in
						for i in offsets { Task { await delete(filtered[i]) } }
					}
				}
				.scrollContentBackground(.hidden)
			}
		}
		.overlay(alignment: .bottomTrailing) {
			Button { showCreate = true } label: {
				Image(systemName: "plus").foregroundStyle(.white)
					.frame(width: 48, height: 48)
					.background(season.accentGradient)
					.clipShape(Circle())
			}
			.padding(24)
		}
		.sheet(isPresented: $showCreate) { NewReminderSheet() }
	}

	private var filtered: [ReminderItem] {
		let key = KronaDate.ymd(selectedDay)
		return app.workspace.reminders.filter { reminder in
			guard let due = reminder.dueDate else { return true }
			return due.hasPrefix(key) || reminder.occurrence != "none"
		}
	}

	private func delete(_ reminder: ReminderItem) async {
		guard let userId = app.session.userId else { return }
		app.workspace.reminders.removeAll { $0.id == reminder.id }
		NotificationScheduler.shared.cancelReminder(reminder.id)
		try? await KronaSupabase.client.from("reminders").delete().eq("id", value: reminder.id).eq("user_id", value: userId).execute()
	}
}

@MainActor
struct NewReminderSheet: View {
	@Environment(AppModel.self) private var app
	@Environment(\.dismiss) private var dismiss
	@State private var name = ""
	@State private var due = Date().addingTimeInterval(3600)
	@State private var occurrence = "none"
	@State private var emailNotify = false

	var body: some View {
		NavigationStack {
			Form {
				TextField("Reminder", text: $name)
				DatePicker("Due", selection: $due)
				Picker("Repeat", selection: $occurrence) {
					ForEach(["none", "daily", "weekly", "monthly", "yearly"], id: \.self) { Text($0.capitalized).tag($0) }
				}
				Toggle("Email notify", isOn: $emailNotify)
			}
			.navigationTitle("New reminder")
			.toolbar {
				ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
				ToolbarItem(placement: .confirmationAction) {
					Button("Add") {
						guard let userId = app.session.userId else { return }
						Task {
							struct Insert: Encodable {
								var user_id: UUID
								var name: String
								var type: String
								var date_created: String
								var due_date: String
								var occurrence: String
								var email_notify: Bool
							}
							do {
								let row: ReminderItem = try await KronaSupabase.client.from("reminders")
									.insert(Insert(
										user_id: userId,
										name: name,
										type: "general",
										date_created: KronaDate.ymd(),
										due_date: ISO8601DateFormatter().string(from: due),
										occurrence: occurrence,
										email_notify: emailNotify
									))
									.select()
									.single()
									.execute()
									.value
								app.workspace.reminders.append(row)
								await NotificationScheduler.shared.requestIfNeeded()
								NotificationScheduler.shared.scheduleReminder(row)
								dismiss()
							} catch {
								ToastCenter.shared.error("Could not create reminder.")
							}
						}
					}
					.disabled(name.isEmpty)
				}
			}
		}
		.presentationDetents([.medium])
	}
}

@MainActor
struct ChallengesView: View {
	@Environment(AppModel.self) private var app
	@Environment(\.kronaSeason) private var season
	@State private var showCreate = false

	var body: some View {
		ScrollView {
			VStack(alignment: .leading, spacing: 12) {
				Text("Daily Challenges").font(KronaFont.semibold(20))
				Text("Complete your daily quests and earn the rewards you’ve worked for.")
					.font(KronaFont.regular(13))
					.foregroundStyle(season.textMuted)
				if app.workspace.challenges.isEmpty {
					KronaEmptyState(title: "No goals yet", subtitle: "Add up to 3 goals — one per type.")
				}
				ForEach(app.workspace.challenges) { challenge in
					VStack(alignment: .leading, spacing: 8) {
						HStack {
							Text(challenge.title).font(KronaFont.semibold(15))
							Spacer()
							Text("\(challenge.progressValue)/\(challenge.targetValue)")
								.font(KronaFont.medium(12))
								.foregroundStyle(season.textMuted)
						}
						GeometryReader { geo in
							ZStack(alignment: .leading) {
								Capsule().fill(season.progressTrack)
								Capsule().fill(season.accentGradient).frame(width: geo.size.width * challenge.progress)
							}
						}
						.frame(height: 8)
					}
					.kronaCardPadding()
					.kronaGlass()
				}
				if app.workspace.challenges.count < 3 {
					KronaPrimaryButton(title: "Add goal") { showCreate = true }
				}
			}
			.padding(16)
		}
		.sheet(isPresented: $showCreate) { NewChallengeSheet() }
	}
}

@MainActor
struct NewChallengeSheet: View {
	@Environment(AppModel.self) private var app
	@Environment(\.dismiss) private var dismiss
	@State private var type = "focus_minutes"
	@State private var target = 25
	@State private var title = "Focus time"

	var body: some View {
		NavigationStack {
			Form {
				Picker("Type", selection: $type) {
					Text("Focus minutes").tag("focus_minutes")
					Text("Rest minutes").tag("rest_minutes")
					Text("Tasks").tag("tasks")
				}
				.disabled(app.workspace.challenges.contains(where: { $0.challengeType == type }))
				Stepper("Target: \(target)", value: $target, in: 1...240)
				TextField("Title", text: $title)
			}
			.navigationTitle("New goal")
			.toolbar {
				ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
				ToolbarItem(placement: .confirmationAction) {
					Button("Add") {
						guard let userId = app.session.userId else { return }
						if app.workspace.challenges.contains(where: { $0.challengeType == type }) {
							ToastCenter.shared.error("You can only have one \(type.replacingOccurrences(of: "_", with: " ")) goal per day.")
							return
						}
						Task {
							struct Insert: Encodable {
								var user_id: UUID
								var title: String
								var challenge_type: String
								var target_value: Int
								var progress_value: Int
								var task_ids: [UUID]
								var gift_key: String
								var challenge_date: String
								var status: String
								var repeat_daily: Bool
							}
							do {
								let row: DailyChallenge = try await KronaSupabase.client.from("daily_challenges")
									.insert(Insert(
										user_id: userId,
										title: title,
										challenge_type: type,
										target_value: target,
										progress_value: 0,
										task_ids: [],
										gift_key: "trophy",
										challenge_date: KronaDate.ymd(),
										status: "active",
										repeat_daily: false
									))
									.select()
									.single()
									.execute()
									.value
								app.workspace.challenges.append(row)
								dismiss()
							} catch {
								ToastCenter.shared.error("Could not create challenge.")
							}
						}
					}
				}
			}
		}
		.presentationDetents([.medium])
	}
}

@MainActor
struct PerformanceView: View {
	@Environment(AppModel.self) private var app
	@Environment(\.kronaSeason) private var season

	var body: some View {
		ScrollView {
			VStack(alignment: .leading, spacing: 16) {
				Text("Last 7 days").font(KronaFont.semibold(18))
				chart
				HStack {
					metric("Focus", KronaDate.formatHours(focusSeconds))
					metric("Rest", KronaDate.formatHours(restSeconds))
					metric("Tasks", "\(finished)")
				}
			}
			.padding(16)
		}
	}

	private var focusSeconds: Int {
		app.workspace.sessions.filter { $0.sessionKind == "work" }.reduce(0) { $0 + $1.durationSeconds }
	}

	private var restSeconds: Int {
		app.workspace.sessions.filter { $0.sessionKind == "rest" }.reduce(0) { $0 + $1.durationSeconds }
	}

	private var finished: Int { app.workspace.tasksFinishedToday() }

	private var chart: some View {
		let days = (0..<7).reversed().map { Calendar.current.date(byAdding: .day, value: -$0, to: Date()) ?? Date() }
		let maxV = max(1, days.map { seconds(on: $0) }.max() ?? 1)
		return HStack(alignment: .bottom, spacing: 8) {
			ForEach(days, id: \.self) { day in
				VStack {
					RoundedRectangle(cornerRadius: 6)
						.fill(season.accentGradient)
						.frame(height: max(8, CGFloat(seconds(on: day)) / CGFloat(maxV) * 120))
					Text(short(day)).font(KronaFont.regular(10)).foregroundStyle(season.textMuted)
				}
				.frame(maxWidth: .infinity)
			}
		}
		.kronaCardPadding()
		.kronaGlass()
	}

	private func seconds(on day: Date) -> Int {
		let key = KronaDate.ymd(day)
		return app.workspace.sessions.filter { $0.sessionKind == "work" && KronaDate.localDayKey(KronaDate.parse($0.startedAt) ?? .distantPast) == key }
			.reduce(0) { $0 + $1.durationSeconds }
	}

	private func short(_ date: Date) -> String {
		let f = DateFormatter(); f.dateFormat = "EEE"; return f.string(from: date)
	}

	private func metric(_ label: String, _ value: String) -> some View {
		VStack {
			Text(value).font(KronaFont.semibold(18))
			Text(label).font(KronaFont.regular(12)).foregroundStyle(season.textMuted)
		}
		.frame(maxWidth: .infinity)
		.kronaCardPadding()
		.kronaGlass(radius: 16)
	}
}

@MainActor
struct NotesView: View {
	@Environment(AppModel.self) private var app
	@State private var selected: NoteItem?
	@State private var showCreate = false

	var body: some View {
		Group {
			if app.workspace.notes.isEmpty {
				KronaEmptyState(title: "No notes", subtitle: "Notes are a Pro space for writing.")
			} else {
				List(app.workspace.notes) { note in
					Button {
						selected = note
					} label: {
						VStack(alignment: .leading, spacing: 4) {
							Text(note.title.isEmpty ? "Untitled" : note.title).font(KronaFont.semibold(15))
							Text(note.plainBody).font(KronaFont.regular(12)).lineLimit(2).foregroundStyle(.secondary)
						}
					}
				}
				.scrollContentBackground(.hidden)
			}
		}
		.overlay(alignment: .bottomTrailing) {
			Button { showCreate = true } label: {
				Image(systemName: "plus").foregroundStyle(.white)
					.frame(width: 48, height: 48)
					.background(Color.accentColor)
					.clipShape(Circle())
			}
			.padding(24)
		}
		.sheet(item: $selected) { NoteEditorView(note: $0) }
		.sheet(isPresented: $showCreate) { NoteEditorView(note: nil) }
	}
}

@MainActor
struct NoteEditorView: View {
	@Environment(AppModel.self) private var app
	@Environment(\.dismiss) private var dismiss
	var note: NoteItem?
	@State private var title = ""
	@State private var bodyText = ""
	@State private var saveTask: Task<Void, Never>?

	var body: some View {
		NavigationStack {
			VStack(alignment: .leading, spacing: 12) {
				TextField("Title", text: $title).font(KronaFont.semibold(20))
				TextEditor(text: $bodyText)
					.font(KronaFont.regular(14))
					.scrollContentBackground(.hidden)
			}
			.padding(16)
			.navigationTitle(note == nil ? "New note" : "Note")
			.toolbar {
				ToolbarItem(placement: .cancellationAction) { Button("Close") { dismiss() } }
			}
			.onChange(of: title) { _, _ in scheduleSave() }
			.onChange(of: bodyText) { _, _ in scheduleSave() }
		}
		.onAppear {
			title = note?.title ?? ""
			bodyText = note?.plainBody ?? note?.body ?? ""
		}
	}

	private func scheduleSave() {
		saveTask?.cancel()
		saveTask = Task {
			try? await Task.sleep(nanoseconds: 600_000_000)
			guard !Task.isCancelled else { return }
			await persist()
		}
	}

	private func persist() async {
		guard let userId = app.session.userId else { return }
		do {
			if let note {
				struct Patch: Encodable { var title: String; var body: String }
				try await KronaSupabase.client.from("notes").update(Patch(title: title, body: bodyText)).eq("id", value: note.id).execute()
				if let idx = app.workspace.notes.firstIndex(where: { $0.id == note.id }) {
					app.workspace.notes[idx].title = title
					app.workspace.notes[idx].body = bodyText
				}
			} else {
				struct Insert: Encodable { var user_id: UUID; var title: String; var body: String }
				let row: NoteItem = try await KronaSupabase.client.from("notes")
					.insert(Insert(user_id: userId, title: title.isEmpty ? "Untitled" : title, body: bodyText))
					.select().single().execute().value
				if !app.workspace.notes.contains(where: { $0.id == row.id }) {
					app.workspace.notes.insert(row, at: 0)
				}
			}
		} catch {
			ToastCenter.shared.error("Could not save note.")
		}
	}
}
