import SwiftUI

@MainActor
struct AppShellView: View {
	@Environment(AppModel.self) private var app
	@Environment(\.kronaSeason) private var season
	@Environment(\.horizontalSizeClass) private var sizeClass

	var body: some View {
		@Bindable var app = app
		NavigationStack {
			ZStack(alignment: .bottom) {
				Group {
					if app.subscribeFeature != nil {
						SubscribeView()
					} else {
						switch app.selectedTab {
						case .home: HomeView()
						case .projects: ProjectsView()
						case .challenges: ChallengesView()
						case .reminders: RemindersView()
						case .more:
							switch app.moreDestination {
							case .performance: PerformanceView()
							case .settings: SettingsView()
							case .help: HelpView()
							case .notes: NotesView()
							case .none: MoreLandingView()
							}
						}
					}
				}
				.padding(.bottom, 88)
				if app.subscribeFeature == nil {
					TabBarView()
				}
			}
			.background(SeasonalBackground())
			.safeAreaInset(edge: .top) { TopBarView() }
			.sheet(isPresented: $app.moreOpen) { MoreSheet() }
			.sheet(isPresented: $app.aiOpen) { AIChatView() }
			.navigationDestination(item: $app.selectedProject) { project in
				ProjectDetailView(project: project)
			}
		}
		.task { await app.appearRefresh() }
		.refreshable { await app.appearRefresh() }
	}
}

@MainActor
struct TopBarView: View {
	@Environment(AppModel.self) private var app
	@Environment(\.kronaSeason) private var season
	@State private var avatarOpen = false

	var body: some View {
		HStack(spacing: 10) {
			if app.subscribeFeature != nil || app.moreDestination != nil || app.selectedTab != .home {
				Button {
					app.subscribeFeature = nil
					app.moreDestination = nil
					app.selectedTab = .home
				} label: {
					Image(systemName: "chevron.left")
						.font(.system(size: 16, weight: .semibold))
						.foregroundStyle(season.text)
						.frame(width: 32, height: 32)
				}
			} else {
				KronaMark(size: 28)
			}
			Text(title)
				.font(KronaFont.semibold(18))
				.foregroundStyle(season.text)
				.lineLimit(1)
			Spacer()
			timerChip
			if !app.access.isPro {
				Button("Upgrade") { app.subscribeFeature = .ai }
					.font(KronaFont.bold(11))
					.foregroundStyle(.white)
					.padding(.horizontal, 10)
					.frame(height: 28)
					.background(season.accentGradient)
					.clipShape(Capsule())
			}
			Button { app.open(.ai) } label: {
				Image(systemName: "sparkles")
					.font(.system(size: 16, weight: .semibold))
					.foregroundStyle(season.text)
					.frame(width: 32, height: 32)
			}
			Button { avatarOpen = true } label: {
				Circle()
					.fill(season.accentGradient)
					.frame(width: 32, height: 32)
					.overlay {
						Text(initials)
							.font(KronaFont.semibold(12))
							.foregroundStyle(.white)
					}
			}
		}
		.padding(.horizontal, 16)
		.frame(height: KronaMetrics.topBarHeight)
		.background(.ultraThinMaterial)
		.overlay(alignment: .bottom) {
			Rectangle().fill(season.surfaceBorder).frame(height: 1)
		}
		.confirmationDialog("Account", isPresented: $avatarOpen, titleVisibility: .visible) {
			Button("Settings") { app.openMore(.settings) }
			Button("Subscribe") { app.subscribeFeature = .ai }
			Button("Sign out", role: .destructive) {
				Task { await app.session.signOut() }
			}
			Button("Cancel", role: .cancel) {}
		}
	}

	private var title: String {
		if app.subscribeFeature != nil { return "Subscribe" }
		if app.selectedTab == .more, let dest = app.moreDestination { return dest.title }
		return app.selectedTab.title
	}

	private var initials: String {
		let name = app.session.personal?.displayName ?? app.session.email ?? "K"
		let parts = name.split(separator: " ")
		let letters = parts.prefix(2).compactMap { $0.first }
		return String(letters).uppercased()
	}

	private var timerChip: some View {
		Text(app.timer.chipLabel)
			.font(KronaFont.medium(11))
			.foregroundStyle(season.text)
			.padding(.horizontal, 10)
			.frame(height: 28)
			.background(Capsule().fill(season.secondaryFill))
			.overlay(Capsule().stroke(season.surfaceBorder, lineWidth: 1))
	}
}

@MainActor
struct TabBarView: View {
	@Environment(AppModel.self) private var app
	@Environment(\.kronaSeason) private var season

	var body: some View {
		HStack(spacing: 4) {
			ForEach([KronaTab.home, .projects, .challenges, .reminders], id: \.self) { tab in
				tabButton(tab)
			}
			Button { app.moreOpen = true } label: {
				VStack(spacing: 4) {
					Image(systemName: KronaTab.more.systemImage)
					Text("More").font(KronaFont.medium(11))
				}
				.foregroundStyle(app.selectedTab == .more ? season.accent : season.textMuted)
				.frame(maxWidth: .infinity)
				.frame(minHeight: 57)
				.background(
					RoundedRectangle(cornerRadius: 16, style: .continuous)
						.fill(app.selectedTab == .more ? season.accent.opacity(0.14) : .clear)
				)
			}
			.buttonStyle(.plain)
		}
		.padding(.horizontal, 16)
		.padding(.top, 12)
		.padding(.bottom, 12)
		.background(.ultraThinMaterial)
		.overlay(alignment: .top) { Rectangle().fill(season.surfaceBorder).frame(height: 1) }
		.clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous))
	}

	private func tabButton(_ tab: KronaTab) -> some View {
		let locked = app.access.isLocked(tab.premiumFeature)
		let active = app.selectedTab == tab && !locked
		return Button { app.selectTab(tab) } label: {
			ZStack(alignment: .topTrailing) {
				VStack(spacing: 4) {
					Image(systemName: tab.systemImage)
						.font(.system(size: 18, weight: active ? .semibold : .regular))
					Text(tab.title)
						.font(KronaFont.medium(11))
						.lineLimit(1)
						.minimumScaleFactor(0.8)
				}
				.foregroundStyle(active ? season.accent : season.textMuted)
				.opacity(locked ? 0.72 : 1)
				.frame(maxWidth: .infinity)
				.frame(minHeight: 57)
				.background(
					RoundedRectangle(cornerRadius: 16, style: .continuous)
						.fill(active ? season.accent.opacity(0.14) : .clear)
				)
				if locked { KronaProBadge().padding(4) }
			}
		}
		.buttonStyle(.plain)
	}
}

@MainActor
struct MoreSheet: View {
	@Environment(AppModel.self) private var app
	@Environment(\.kronaSeason) private var season
	@Environment(\.dismiss) private var dismiss

	var body: some View {
		VStack(alignment: .leading, spacing: 8) {
			Capsule().fill(season.surfaceBorder).frame(width: 40, height: 4).frame(maxWidth: .infinity)
			Text("More").font(KronaFont.semibold(16)).padding(.horizontal, 8)
			ForEach([MoreDestination.performance, .notes, .settings, .help]) { dest in
				Button {
					app.openMore(dest)
					dismiss()
				} label: {
					HStack {
						Image(systemName: dest.systemImage)
						Text(dest.title).font(KronaFont.semibold(14))
						Spacer()
						if app.access.isLocked(dest.premiumFeature) { KronaProBadge() }
					}
					.foregroundStyle(season.text)
					.padding(14)
					.background(RoundedRectangle(cornerRadius: 16).fill(app.moreDestination == dest ? AnyShapeStyle(season.accentGradient) : AnyShapeStyle(Color.clear)))
				}
				.buttonStyle(.plain)
			}
		}
		.padding(16)
		.presentationDetents([.medium])
		.presentationDragIndicator(.hidden)
	}
}

@MainActor
struct MoreLandingView: View {
	@Environment(AppModel.self) private var app
	var body: some View {
		List {
			ForEach([MoreDestination.performance, .notes, .settings, .help]) { dest in
				Button { app.openMore(dest) } label: {
					HStack {
						Text(dest.title)
						Spacer()
						if app.access.isLocked(dest.premiumFeature) { KronaProBadge() }
					}
				}
			}
		}
		.scrollContentBackground(.hidden)
	}
}
