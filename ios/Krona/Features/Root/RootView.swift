import SwiftUI

@MainActor
struct RootView: View {
	@Environment(AppModel.self) private var app
	@Environment(\.kronaSeason) private var season

	var body: some View {
		ZStack {
			SeasonalBackground()
			switch app.session.route {
			case .splash:
				SplashView()
			case .needsConfig:
				ConfigMissingView()
			case .auth:
				AuthView()
			case .completeProfile:
				CompleteProfileView()
			case .home:
				AppShellView()
			}
		}
		.tint(season.accent)
	}
}

@MainActor
struct SplashView: View {
	@Environment(\.kronaSeason) private var season

	var body: some View {
		VStack(spacing: 16) {
			KronaMark(size: 72)
			Text("Krona")
				.font(KronaFont.semibold(28))
				.foregroundStyle(season.text)
		}
	}
}

@MainActor
struct ConfigMissingView: View {
	@Environment(\.kronaSeason) private var season

	var body: some View {
		VStack(spacing: 16) {
			KronaMark(size: 56)
			Text("Add your secrets")
				.font(KronaFont.semibold(22))
			Text(AppConfig.missingSecretHint)
				.font(KronaFont.regular(14))
				.foregroundStyle(season.textMuted)
				.multilineTextAlignment(.center)
				.padding(.horizontal, 28)
		}
	}
}

@MainActor
struct KronaMark: View {
	var size: CGFloat = 32
	@Environment(\.kronaSeason) private var season

	var body: some View {
		Image("KronaLogo")
			.resizable()
			.scaledToFit()
			.frame(width: size, height: size)
	}
}
