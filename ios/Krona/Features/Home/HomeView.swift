import SwiftUI

@MainActor
struct HomeView: View {
	@Environment(AppModel.self) private var app
	@Environment(\.kronaSeason) private var season
	@State private var showCreateTask = false

	var body: some View {
		ScrollView {
			VStack(spacing: 16) {
				if app.workspace.isLoading && app.workspace.tasks.isEmpty {
					KronaSkeleton(height: 180, radius: 24)
					KronaSkeleton(height: 140, radius: 24)
				} else {
					tasksWidget
					timerWidget
					if app.access.isPro { remindersStrip }
					todayProgress
					performanceTeaser
				}
			}
			.padding(16)
		}
		.refreshable { await app.appearRefresh() }
		.sheet(isPresented: $showCreateTask) { NewTaskSheet() }
	}

	private var tasksWidget: some View {
		VStack(alignment: .leading, spacing: 10) {
			HStack {
				Text("Tasks").font(KronaFont.semibold(16))
				Spacer()
				Button("See all") { app.selectedTab = .projects }
					.font(KronaFont.medium(13))
				Button { showCreateTask = true } label: {
					Image(systemName: "plus")
						.font(.system(size: 13, weight: .semibold))
						.foregroundStyle(.white)
						.frame(width: 28, height: 28)
						.background(season.accentGradient)
						.clipShape(Circle())
				}
			}
			let items = Array(app.workspace.todayPendingTasks().prefix(6))
			if items.isEmpty {
				KronaEmptyState(title: "No open tasks", subtitle: "Create one from Projects.")
			} else {
				ForEach(items) { task in
					HStack(spacing: 10) {
						KronaCheckbox(isOn: task.isDone) {
							guard let userId = app.session.userId else { return }
							Task { await app.workspace.toggleTask(task, userId: userId) }
						}
						VStack(alignment: .leading, spacing: 2) {
							Text(task.name).font(KronaFont.medium(14)).strikethrough(task.isDone)
							Text(app.workspace.projectName(for: task.projectId))
								.font(KronaFont.regular(11))
								.foregroundStyle(season.textMuted)
						}
						Spacer()
						if task.prioritized {
							Image(systemName: "star.fill").foregroundStyle(Color(hex: 0xF5C842)).font(.system(size: 12))
						}
						Button {
							app.timer.selectedTaskId = task.id
							ToastCenter.shared.show("Timer attached to \(task.name)")
						} label: {
							Image(systemName: "timer").foregroundStyle(season.accent)
						}
					}
					.padding(10)
					.background(RoundedRectangle(cornerRadius: KronaRadius.task).fill(season.overlayHover))
				}
			}
		}
		.kronaCardPadding()
		.kronaGlass()
	}

	private var timerWidget: some View {
		VStack(spacing: 12) {
			HStack {
				Text("Timer").font(KronaFont.semibold(16))
				Spacer()
				if app.settings.vacationActive {
					Text("Vacation").font(KronaFont.medium(11)).foregroundStyle(season.gold)
				}
			}
			HStack {
				ForEach(timerModes, id: \.self) { mode in
					Button(mode.label) { app.timer.setMode(mode) }
						.font(KronaFont.medium(12))
						.padding(.horizontal, 10)
						.frame(height: 28)
						.background(Capsule().fill(app.timer.mode == mode ? AnyShapeStyle(season.accentGradient) : AnyShapeStyle(season.secondaryFill)))
						.foregroundStyle(.white)
				}
			}
			Text(KronaDate.formatTime(app.timer.remaining))
				.font(KronaFont.semibold(40))
				.monospacedDigit()
			HStack(spacing: 10) {
				KronaPrimaryButton(title: app.timer.running ? "Pause" : "Start") {
					guard let userId = app.session.userId else { return }
					if app.timer.running { app.timer.pause() } else { app.timer.start(userId: userId) }
				}
				KronaSecondaryButton(title: "Reset") { app.timer.reset() }
			}
			if let id = app.timer.selectedTaskId {
				Text("Tracking: \(app.workspace.tasks.first(where: { $0.id == id })?.name ?? "Task")")
					.font(KronaFont.regular(12))
					.foregroundStyle(season.textMuted)
			}
		}
		.kronaCardPadding()
		.kronaGlass()
	}

	private var timerModes: [TimerMode] {
		if app.settings.settings.timer?.isWorkFree == true { return [.work, .break] }
		return [.work, .break, .longBreak]
	}

	private var remindersStrip: some View {
		VStack(alignment: .leading, spacing: 8) {
			HStack {
				Text("Reminders").font(KronaFont.semibold(16))
				Spacer()
				Button("Open") { app.selectTab(.reminders) }.font(KronaFont.medium(13))
			}
			ScrollView(.horizontal, showsIndicators: false) {
				HStack {
					ForEach(app.workspace.reminders.prefix(8)) { reminder in
						VStack(alignment: .leading, spacing: 4) {
							Text(reminder.name).font(KronaFont.medium(13)).lineLimit(1)
							Text(KronaDate.formatShort(reminder.dueDate)).font(KronaFont.regular(11)).foregroundStyle(season.textMuted)
						}
						.padding(12)
						.background(RoundedRectangle(cornerRadius: 16).fill(season.overlayHover))
					}
				}
			}
			if app.workspace.reminders.isEmpty {
				KronaEmptyState(title: "No reminders", subtitle: "Add one from the Reminders tab.")
			}
		}
		.kronaCardPadding()
		.kronaGlass()
	}

	private var todayProgress: some View {
		VStack(alignment: .leading, spacing: 10) {
			Text("Today’s progress").font(KronaFont.semibold(16))
			HStack {
				stat("Tasks", "\(app.workspace.tasksFinishedToday())")
				stat("Focus", KronaDate.formatHours(app.workspace.todayFocusSeconds() + (app.timer.running && app.timer.mode == .work ? app.timer.duration(for: .work) - app.timer.remaining : 0)))
				stat("Rest", KronaDate.formatHours(app.workspace.todayRestSeconds()))
			}
		}
		.kronaCardPadding()
		.kronaGlass()
	}

	private func stat(_ label: String, _ value: String) -> some View {
		VStack(spacing: 4) {
			Text(value).font(KronaFont.semibold(18))
			Text(label).font(KronaFont.regular(11)).foregroundStyle(season.textMuted)
		}
		.frame(maxWidth: .infinity)
	}

	private var performanceTeaser: some View {
		Button {
			app.openMore(.performance)
		} label: {
			HStack {
				VStack(alignment: .leading, spacing: 4) {
					HStack {
						Text("Performance").font(KronaFont.semibold(16)).foregroundStyle(season.text)
						if !app.access.isPro { KronaProBadge() }
					}
					Text("See focus trends and finished tasks.")
						.font(KronaFont.regular(12))
						.foregroundStyle(season.textMuted)
				}
				Spacer()
				Image(systemName: "chevron.right").foregroundStyle(season.textMuted)
			}
			.kronaCardPadding()
			.kronaGlass()
		}
		.buttonStyle(.plain)
	}
}
