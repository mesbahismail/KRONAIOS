import SwiftUI
import SafariServices
import UIKit

@MainActor
struct SettingsView: View {
	@Environment(AppModel.self) private var app
	@Environment(\.kronaSeason) private var season

	var body: some View {
		List {
			Section("General") {
				Picker("Season", selection: seasonBinding) {
					ForEach(KronaSeason.allCases) { Text($0.label).tag($0) }
				}
				Toggle("Vacation mode", isOn: vacationBinding)
			}
			Section("Timer") {
				Stepper("Work \(app.settings.settings.timer?.work ?? 25)m", value: workBinding, in: 1...180)
				Stepper("Break \(app.settings.settings.timer?.shortBreak ?? 5)m", value: breakBinding, in: 1...60)
				Stepper("Long break \(app.settings.settings.timer?.longBreak ?? 15)m", value: longBinding, in: 1...60)
				Toggle("Pomodoro style", isOn: pomodoroStyleBinding)
				Toggle("Sounds", isOn: soundBinding)
				Toggle("Timer alerts", isOn: timerNotifyBinding)
				Toggle("Auto-advance", isOn: autoBinding)
			}
			Section("Notifications") {
				Toggle("Allow alerts", isOn: notifAllBinding)
				Toggle("Reminders", isOn: notifRemindersBinding)
			}
			Section("AI") {
				TextField("Assistant name", text: aiNameBinding)
				Toggle("Voice", isOn: voiceBinding)
				Toggle("Hints", isOn: hintsBinding)
			}
			Section("Subscription") {
				HStack {
					Text("Plan")
					Spacer()
					Text(app.access.isPro ? "Pro" : "Free").foregroundStyle(season.textMuted)
				}
				if !app.access.isPro {
					Button("Upgrade to Pro") { app.subscribeFeature = .ai }
				}
				Button("Refresh status") { Task { await app.access.refresh() } }
			}
			Section("Account") {
				Text(app.session.personal?.displayName ?? "")
				Text(app.session.email ?? "").foregroundStyle(season.textMuted)
				Button("Delete account", role: .destructive) {
					Task {
						do {
							try await AccountAPI.deleteAccount()
							await app.session.signOut()
						} catch {
							ToastCenter.shared.error(error.localizedDescription)
						}
					}
				}
			}
		}
		.scrollContentBackground(.hidden)
		.onChange(of: app.settings.settings.notifications?.allowAllResolved) { _, enabled in
			if enabled == true {
				Task { await NotificationScheduler.shared.requestIfNeeded() }
			}
		}
	}

	private var seasonBinding: Binding<KronaSeason> {
		Binding(
			get: { app.settings.season },
			set: { next in
				Task { await app.settings.applySeason(next, userId: app.session.userId, email: app.session.email) }
			}
		)
	}

	private var vacationBinding: Binding<Bool> {
		Binding(
			get: { app.settings.vacationActive },
			set: { next in Task { await app.settings.setVacation(next, userId: app.session.userId, email: app.session.email) } }
		)
	}

	private func timerInt(_ keyPath: WritableKeyPath<TimerDurationSettings, Int?>) -> Binding<Int> {
		Binding(
			get: { app.settings.settings.timer?[keyPath: keyPath] ?? 25 },
			set: { value in
				var timer = app.settings.settings.timer ?? .default
				timer[keyPath: keyPath] = value
				app.settings.settings.timer = timer
				app.timer.applyDurations()
				Task { await app.settings.persist(userId: app.session.userId, email: app.session.email) }
			}
		)
	}

	private var workBinding: Binding<Int> { timerInt(\.workMinutes) }
	private var breakBinding: Binding<Int> { timerInt(\.breakMinutes) }
	private var longBinding: Binding<Int> { timerInt(\.longBreakMinutes) }

	private var pomodoroStyleBinding: Binding<Bool> {
		Binding(
			get: { app.settings.settings.timer?.style != "workFree" },
			set: { pomodoro in
				var timer = app.settings.settings.timer ?? .default
				timer.style = pomodoro ? "pomodoro" : "workFree"
				app.settings.settings.timer = timer
				Task { await app.settings.persist(userId: app.session.userId, email: app.session.email) }
			}
		)
	}

	private var soundBinding: Binding<Bool> {
		prefBinding(\.allowSound, default: true)
	}

	private var timerNotifyBinding: Binding<Bool> {
		prefBinding(\.notifyTimer, default: true)
	}

	private var autoBinding: Binding<Bool> {
		prefBinding(\.autoAdvance, default: true)
	}

	private func prefBinding(_ key: WritableKeyPath<PomodoroPreferences, Bool?>, default def: Bool) -> Binding<Bool> {
		Binding(
			get: { app.settings.settings.pomodoro?[keyPath: key] ?? def },
			set: { value in
				var p = app.settings.settings.pomodoro ?? .default
				p[keyPath: key] = value
				app.settings.settings.pomodoro = p
				Task { await app.settings.persist(userId: app.session.userId, email: app.session.email) }
			}
		)
	}

	private var notifAllBinding: Binding<Bool> {
		Binding(
			get: { app.settings.settings.notifications?.allowAllResolved ?? true },
			set: { value in
				var n = app.settings.settings.notifications ?? .default
				n.allowAll = value
				app.settings.settings.notifications = n
				Task {
					if value { await NotificationScheduler.shared.requestIfNeeded() }
					await app.settings.persist(userId: app.session.userId, email: app.session.email)
				}
			}
		)
	}

	private var notifRemindersBinding: Binding<Bool> {
		Binding(
			get: { app.settings.settings.notifications?.remindersResolved ?? true },
			set: { value in
				var n = app.settings.settings.notifications ?? .default
				n.notifyReminders = value
				app.settings.settings.notifications = n
				Task { await app.settings.persist(userId: app.session.userId, email: app.session.email) }
			}
		)
	}

	private var aiNameBinding: Binding<String> {
		Binding(
			get: { app.settings.settings.ai?.assistantName ?? "Carmen" },
			set: { value in
				var ai = app.settings.settings.ai ?? .default
				ai.assistantName = value
				app.settings.settings.ai = ai
				Task { await app.settings.persist(userId: app.session.userId, email: app.session.email) }
			}
		)
	}

	private var voiceBinding: Binding<Bool> {
		Binding(
			get: { app.settings.settings.ai?.voiceEnabled ?? false },
			set: { value in
				var ai = app.settings.settings.ai ?? .default
				ai.voiceEnabled = value
				app.settings.settings.ai = ai
				Task { await app.settings.persist(userId: app.session.userId, email: app.session.email) }
			}
		)
	}

	private var hintsBinding: Binding<Bool> {
		Binding(
			get: { app.settings.settings.ai?.hintsEnabled ?? true },
			set: { value in
				var ai = app.settings.settings.ai ?? .default
				ai.hintsEnabled = value
				app.settings.settings.ai = ai
				Task { await app.settings.persist(userId: app.session.userId, email: app.session.email) }
			}
		)
	}
}

@MainActor
struct HelpView: View {
	@Environment(\.kronaSeason) private var season
	@State private var subject = ""
	@State private var message = ""
	@State private var feedback = ""
	@State private var openFAQ: String?

	private let faqs: [(String, String)] = [
		("How do I start a focus session?", "On Home, use the timer widget. Choose Work or a break mode, then press Start. Time is tracked automatically. Attach a task with the timer icon."),
		("How do I organize projects and tasks?", "Open My projects, create a project, then add tasks inside it. Star important ones and set deadlines."),
		("What is included in Krona Pro?", "Free covers Home, the focus timer, Projects & tasks, and Settings. Pro unlocks Reminders, Daily Challenges, Performance, Notes, and Krona AI."),
		("How do I create and manage reminders?", "Reminders are Pro. Open Reminders, add a title and time, and Krona will notify you on this device."),
		("How do I update my profile or password?", "Open your avatar menu → Settings for theme, timer, and account. Use Sign in → Forgot password to reset."),
	]

	var body: some View {
		ScrollView {
			VStack(alignment: .leading, spacing: 16) {
				Text("FAQs").font(KronaFont.semibold(20))
				ForEach(faqs, id: \.0) { item in
					VStack(alignment: .leading, spacing: 8) {
						Button {
							openFAQ = openFAQ == item.0 ? nil : item.0
						} label: {
							HStack {
								Text(item.0).font(KronaFont.medium(15)).foregroundStyle(season.text).multilineTextAlignment(.leading)
								Spacer()
								Image(systemName: openFAQ == item.0 ? "minus" : "plus")
							}
						}
						if openFAQ == item.0 {
							Text(item.1).font(KronaFont.regular(13)).foregroundStyle(season.textMuted)
						}
					}
					.kronaCardPadding()
					.kronaGlass(radius: 16)
				}

				Text("Help request").font(KronaFont.semibold(16))
				KronaField(label: "Subject", text: $subject)
				KronaField(label: "Message", text: $message)
				KronaPrimaryButton(title: "Send") {
					Task {
						do {
							try await AccountAPI.sendHelp(subject: subject, message: message)
							ToastCenter.shared.show("Help request sent.")
							subject = ""; message = ""
						} catch {
							ToastCenter.shared.error(error.localizedDescription)
						}
					}
				}

				Text("Feedback").font(KronaFont.semibold(16))
				KronaField(label: "Message", text: $feedback)
				KronaSecondaryButton(title: "Send feedback") {
					Task {
						do {
							try await AccountAPI.sendFeedback(feedback)
							ToastCenter.shared.show("Thanks for the feedback.")
							feedback = ""
						} catch {
							ToastCenter.shared.error(error.localizedDescription)
						}
					}
				}
			}
			.padding(16)
		}
	}
}

@MainActor
struct SubscribeView: View {
	@Environment(AppModel.self) private var app
	@Environment(\.kronaSeason) private var season
	@State private var interval = "yearly"
	@State private var safari: URL?

	var body: some View {
		ScrollView {
			VStack(spacing: 16) {
				Text("Krona Pro")
					.font(KronaFont.semibold(28))
				if let feature = app.subscribeFeature {
					Text("Unlock \(feature.label)")
						.font(KronaFont.regular(14))
						.foregroundStyle(season.textMuted)
				}
				HStack {
					plan("Monthly", "$16", "monthly")
					plan("Yearly", "$134", "yearly")
				}
				VStack(alignment: .leading, spacing: 8) {
					ForEach(["Reminders", "Daily Challenges", "Performance", "Notes", "Krona AI"], id: \.self) { item in
						Label(item, systemImage: "checkmark")
							.font(KronaFont.medium(14))
					}
				}
				.kronaCardPadding()
				.kronaGlass()
				KronaPrimaryButton(title: "Continue to checkout") {
					Task {
						do {
							let url = try await SubscriptionAPI.checkout(interval: interval)
							safari = url
						} catch {
							if let fallback = AppConfig.lemonCheckoutURL {
								safari = fallback
							} else {
								ToastCenter.shared.error(error.localizedDescription)
							}
						}
					}
				}
				Button("I’ve already subscribed") {
					Task {
						try? await SubscriptionAPI.sync()
						await app.access.refresh()
						if app.access.isPro {
							app.subscribeFeature = nil
							ToastCenter.shared.show("Pro unlocked.")
						} else {
							ToastCenter.shared.error("No active Pro subscription yet.")
						}
					}
				}
				.font(KronaFont.medium(13))
			}
			.padding(20)
		}
		.sheet(item: $safari) { SafariView(url: $0) }
	}

	private func plan(_ title: String, _ price: String, _ value: String) -> some View {
		Button {
			interval = value
		} label: {
			VStack(spacing: 6) {
				Text(title).font(KronaFont.medium(13))
				Text(price).font(KronaFont.semibold(22))
			}
			.frame(maxWidth: .infinity)
			.padding(16)
			.background(
				RoundedRectangle(cornerRadius: 20)
					.stroke(interval == value ? season.accent : season.surfaceBorder, lineWidth: interval == value ? 2 : 1)
			)
		}
		.buttonStyle(.plain)
		.foregroundStyle(season.text)
	}
}

extension URL: Identifiable {
	public var id: String { absoluteString }
}

struct SafariView: UIViewControllerRepresentable {
	let url: URL
	func makeUIViewController(context: Context) -> SFSafariViewController {
		SFSafariViewController(url: url)
	}
	func updateUIViewController(_ uiViewController: SFSafariViewController, context: Context) {}
}

@MainActor
struct AIChatView: View {
	@Environment(AppModel.self) private var app
	@Environment(\.kronaSeason) private var season
	@Environment(\.dismiss) private var dismiss
	@State private var showHistory = false

	var body: some View {
		NavigationStack {
			VStack(spacing: 0) {
				ScrollViewReader { proxy in
					ScrollView {
						LazyVStack(alignment: .leading, spacing: 12) {
							ForEach(app.ai.active?.messages ?? []) { message in
								messageBubble(message)
									.id(message.id)
							}
						}
						.padding(16)
					}
					.onChange(of: app.ai.active?.messages.last?.content) { _, _ in
						if let last = app.ai.active?.messages.last?.id {
							proxy.scrollTo(last, anchor: .bottom)
						}
					}
				}
				composer
			}
			.background(SeasonalBackground())
			.navigationTitle(app.ai.active?.title ?? "Krona AI")
			.navigationBarTitleDisplayMode(.inline)
			.toolbar {
				ToolbarItem(placement: .cancellationAction) { Button("Close") { app.ai.cancelStream(); dismiss() } }
				ToolbarItem(placement: .topBarTrailing) {
					HStack {
						Button("History") { showHistory = true }
						Button { app.ai.newChat() } label: { Image(systemName: "square.and.pencil") }
					}
				}
			}
			.sheet(isPresented: $showHistory) {
				List {
					ForEach(app.ai.conversations) { conv in
						Button {
							app.ai.activeId = conv.id
							showHistory = false
						} label: {
							VStack(alignment: .leading) {
								Text(conv.title).font(KronaFont.medium(14))
								Text(conv.updatedAt).font(KronaFont.regular(11)).foregroundStyle(.secondary)
							}
						}
					}
					.onDelete { index in
						for i in index { Task { await app.ai.deleteChat(app.ai.conversations[i].id) } }
					}
				}
			}
		}
		.onDisappear { app.ai.cancelStream() }
	}

	private func messageBubble(_ message: AiChatMessage) -> some View {
		let isUser = message.role == "user"
		return HStack {
			if isUser { Spacer(minLength: 40) }
			VStack(alignment: .leading, spacing: 8) {
				if let attributed = try? AttributedString(markdown: message.content) {
					Text(attributed)
				} else {
					Text(message.content)
				}
				if message.content.contains("```") {
					Button("Copy") {
						UIPasteboard.general.string = message.content
						ToastCenter.shared.show("Copied")
					}
					.font(KronaFont.medium(12))
				}
			}
			.font(KronaFont.regular(14))
			.padding(12)
			.background(
				RoundedRectangle(cornerRadius: 16)
					.fill(isUser ? season.accent.opacity(0.25) : season.widgetFill)
			)
			if !isUser { Spacer(minLength: 40) }
		}
	}

	private var composer: some View {
		HStack(alignment: .bottom, spacing: 8) {
			TextField("Message", text: Binding(
					get: { app.ai.draft },
					set: { app.ai.draft = $0 }
				), axis: .vertical)
				.font(KronaFont.regular(14))
				.lineLimit(1...6)
				.padding(10)
				.background(RoundedRectangle(cornerRadius: 16).stroke(season.surfaceBorder))
			Button {
				Task { await app.ai.send(projectContext: projectContext) }
			} label: {
				Image(systemName: "arrow.up")
					.foregroundStyle(.white)
					.frame(width: 32, height: 32)
					.background(season.accentGradient)
					.clipShape(Circle())
			}
			.disabled(app.ai.streaming || app.ai.draft.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
		}
		.padding(12)
	}

	private var projectContext: String? {
		let names = app.workspace.projects.prefix(3).map(\.name)
		guard !names.isEmpty else { return nil }
		return "Projects: " + names.joined(separator: ", ")
	}
}
