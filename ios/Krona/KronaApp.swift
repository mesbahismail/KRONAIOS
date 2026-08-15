import SwiftUI

@main
struct KronaApp: App {
	@State private var appModel = AppModel()
	@ObservedObject private var toasts = ToastCenter.shared

	var body: some Scene {
		WindowGroup {
			RootView()
				.environment(appModel)
				.environment(\.kronaSeason, appModel.settings.season)
				.preferredColorScheme(.dark)
				.overlay(alignment: .bottom) {
					if let message = toasts.message {
						KronaToastBanner(message: message, isError: toasts.isError)
							.padding(.bottom, 24)
							.transition(.move(edge: .bottom).combined(with: .opacity))
					}
				}
				.animation(.easeInOut(duration: 0.2), value: toasts.message)
				.task { await appModel.bootstrap() }
				.onOpenURL { url in
					Task { await appModel.handleOpenURL(url) }
				}
		}
	}
}
