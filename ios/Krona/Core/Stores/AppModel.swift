import Foundation
import Observation

@MainActor
@Observable
final class AppModel {
	let session = SessionStore()
	let access = AccessStore()
	let settings = SettingsStore()
	let workspace = WorkspaceStore()
	let timer = TimerStore()
	let ai = AIChatStore()

	var selectedTab: KronaTab = .home
	var moreOpen = false
	var aiOpen = false
	var subscribeFeature: PremiumFeature?
	var moreDestination: MoreDestination?
	var selectedProject: Project?

	init() {
		timer.attach(workspace: workspace, settings: settings)
	}

	func bootstrap() async {
		await session.bootstrap()
		if session.route == .home {
			await loadSignedIn()
		}
	}

	func loadSignedIn() async {
		settings.hydrate(from: session.personal)
		await access.refresh()
		guard let userId = session.userId else { return }
		await workspace.refresh(userId: userId, includePro: access.isPro)
		if access.isPro {
			await NotificationScheduler.shared.requestIfNeeded()
		}
		await ai.hydrate(userId: userId)
	}

	func handleOpenURL(_ url: URL) async {
		if url.host == "billing" || url.path.contains("success") {
			try? await SubscriptionAPI.sync()
			await access.refresh()
			ToastCenter.shared.show("Subscription updated.")
			subscribeFeature = nil
			return
		}
		await session.handleOpenURL(url)
		if session.route == .home {
			await loadSignedIn()
		}
	}

	func appearRefresh() async {
		guard session.route == .home, let userId = session.userId else { return }
		await access.refresh()
		await workspace.refresh(userId: userId, includePro: access.isPro)
	}

	func open(_ feature: PremiumFeature) {
		if access.isLocked(feature) {
			subscribeFeature = feature
		} else if feature == .ai {
			aiOpen = true
		}
	}

	func selectTab(_ tab: KronaTab) {
		if let feature = tab.premiumFeature, access.isLocked(feature) {
			subscribeFeature = feature
			return
		}
		selectedTab = tab
		if tab != .more { moreDestination = nil }
	}

	func openMore(_ dest: MoreDestination) {
		if let feature = dest.premiumFeature, access.isLocked(feature) {
			subscribeFeature = feature
			moreOpen = false
			return
		}
		moreDestination = dest
		selectedTab = .more
		moreOpen = false
	}
}
