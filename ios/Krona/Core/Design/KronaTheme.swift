import SwiftUI

enum KronaSeason: String, CaseIterable, Identifiable, Codable {
	case autumn, summer, spring, winter

	var id: String { rawValue }

	var label: String {
		switch self {
		case .autumn: return "Autumn"
		case .summer: return "Summer"
		case .spring: return "Spring"
		case .winter: return "Winter"
		}
	}

	/// Accent gradient stops at 45°.
	var accentStops: [Color] {
		switch self {
		case .autumn:
			return [Color(hex: 0x6320DE), Color(hex: 0x534FFF), Color(hex: 0x15A1F1), Color(hex: 0x00BDD3)]
		case .summer:
			return [Color(hex: 0x8A3F06), Color(hex: 0xC9700C), Color(hex: 0xE59A17), Color(hex: 0xF0BB32)]
		case .spring:
			return [Color(hex: 0x14532D), Color(hex: 0x1B7A42), Color(hex: 0x2D8A4E), Color(hex: 0x4CAF70)]
		case .winter:
			return [Color(hex: 0x2C2C2C), Color(hex: 0x3B3B3B), Color(hex: 0x4B4B4B), Color(hex: 0x5C5C5C)]
		}
	}

	var accent: Color {
		switch self {
		case .autumn: return Color(hex: 0x495DFD)
		case .summer: return Color(hex: 0xF2B134)
		case .spring: return Color(hex: 0x3CB371)
		case .winter: return Color(hex: 0x7E7E7E)
		}
	}

	var pageBackground: [Color] {
		switch self {
		case .autumn:
			return [Color(hex: 0x0C091B), Color(hex: 0x141136), Color(hex: 0x0E122D)]
		case .summer:
			return [Color(hex: 0x181005), Color(hex: 0x241607), Color(hex: 0x0D0805)]
		case .spring:
			return [Color(hex: 0x08100C), Color(hex: 0x0B170F), Color(hex: 0x050E09)]
		case .winter:
			return [Color(hex: 0x121212), Color(hex: 0x060606)]
		}
	}

	var text: Color { .white }
	var textMuted: Color { Color.white.opacity(0.64) }
	var placeholder: Color { Color.white.opacity(0.42) }
	var surfaceFill: Color { Color.white.opacity(0.06) }
	var surfaceBorder: Color { Color.white.opacity(0.14) }
	var widgetFill: Color { Color.white.opacity(0.04) }
	var overlayHover: Color { Color.white.opacity(0.08) }
	var secondaryFill: Color { Color.white.opacity(0.11) }
	var progressTrack: Color { Color.white.opacity(0.08) }
	var modalOverlay: Color { Color(hex: 0x060412).opacity(0.5) }
	var gold: Color { Color(hex: 0xFBBF24) }
	var destructive: Color { Color(hex: 0xF87171) }

	var accentGradient: LinearGradient {
		LinearGradient(colors: accentStops, startPoint: .topLeading, endPoint: .bottomTrailing)
	}

	var pageGradient: LinearGradient {
		LinearGradient(colors: pageBackground, startPoint: .topLeading, endPoint: .bottomTrailing)
	}

	static func resolve(_ raw: String?) -> KronaSeason {
		let v = (raw ?? "").lowercased().trimmingCharacters(in: .whitespacesAndNewlines)
		if v == "winter" { return .winter }
		if v == "spring" { return .spring }
		if v == "summer" || v == "light" { return .summer }
		if v == "autumn" || v == "dark" { return .autumn }
		return .autumn
	}
}

enum KronaRadius {
	static let widget: CGFloat = 24
	static let modal: CGFloat = 28
	static let row: CGFloat = 16
	static let task: CGFloat = 12
	static let menu: CGFloat = 20
	static let pill: CGFloat = 999
	static let checkbox: CGFloat = 10
}

enum KronaMetrics {
	static let topBarHeight: CGFloat = 60
	static let controlHeight: CGFloat = 32
	static let controlFont: CGFloat = 14
	static let titleWeight: Font.Weight = .semibold
}

enum KronaFont {
	static func regular(_ size: CGFloat) -> Font { .custom("Poppins-Regular", size: size) }
	static func medium(_ size: CGFloat) -> Font { .custom("Poppins-Medium", size: size) }
	static func semibold(_ size: CGFloat) -> Font { .custom("Poppins-SemiBold", size: size) }
	static func bold(_ size: CGFloat) -> Font { .custom("Poppins-Bold", size: size) }
}

extension Color {
	init(hex: UInt32, alpha: Double = 1) {
		self.init(
			.sRGB,
			red: Double((hex >> 16) & 0xFF) / 255,
			green: Double((hex >> 8) & 0xFF) / 255,
			blue: Double(hex & 0xFF) / 255,
			opacity: alpha
		)
	}
}

private struct SeasonKey: EnvironmentKey {
	static let defaultValue: KronaSeason = .autumn
}

extension EnvironmentValues {
	var kronaSeason: KronaSeason {
		get { self[SeasonKey.self] }
		set { self[SeasonKey.self] = newValue }
	}
}

@MainActor
struct SeasonalBackground: View {
	@Environment(\.kronaSeason) private var season

	var body: some View {
		season.pageGradient
			.ignoresSafeArea()
	}
}

struct GlassSurface: ViewModifier {
	var radius: CGFloat = KronaRadius.widget
	@Environment(\.kronaSeason) private var season

	func body(content: Content) -> some View {
		content
			.background {
				RoundedRectangle(cornerRadius: radius, style: .continuous)
					.fill(.ultraThinMaterial)
					.overlay {
						RoundedRectangle(cornerRadius: radius, style: .continuous)
							.fill(season.widgetFill)
					}
					.overlay {
						RoundedRectangle(cornerRadius: radius, style: .continuous)
							.stroke(season.surfaceBorder, lineWidth: 1)
					}
			}
	}
}

extension View {
	func kronaGlass(radius: CGFloat = KronaRadius.widget) -> some View {
		modifier(GlassSurface(radius: radius))
	}

	func kronaCardPadding() -> some View {
		padding(16)
	}
}

@MainActor
struct KronaPrimaryButton: View {
	let title: String
	var isLoading: Bool = false
	var action: () -> Void
	@Environment(\.kronaSeason) private var season

	var body: some View {
		Button(action: action) {
 marqueeLabel
		}
		.buttonStyle(.plain)
		.disabled(isLoading)
	}

	private var marqueeLabel: some View {
		HStack {
			if isLoading {
				ProgressView().tint(.white)
			} else {
				Text(title)
					.font(KronaFont.semibold(KronaMetrics.controlFont))
					.foregroundStyle(.white)
			}
		}
		.frame(maxWidth: .infinity)
		.frame(height: KronaMetrics.controlHeight)
		.background(season.accentGradient)
		.clipShape(Capsule())
	}
}

@MainActor
struct KronaSecondaryButton: View {
	let title: String
	var action: () -> Void
	@Environment(\.kronaSeason) private var season

	var body: some View {
		Button(action: action) {
			Text(title)
				.font(KronaFont.medium(KronaMetrics.controlFont))
				.foregroundStyle(season.text)
				.frame(maxWidth: .infinity)
				.frame(height: KronaMetrics.controlHeight)
				.background(season.secondaryFill)
				.overlay(Capsule().stroke(season.surfaceBorder, lineWidth: 1))
				.clipShape(Capsule())
		}
		.buttonStyle(.plain)
	}
}

@MainActor
struct KronaField: View {
	let label: String
	var placeholder: String = ""
	@Binding var text: String
	var keyboard: UIKeyboardType = .default
	var textContentType: UITextContentType?
	var isSecure: Bool = false
	@Environment(\.kronaSeason) private var season

	var body: some View {
		VStack(alignment: .leading, spacing: 6) {
			Text(label)
				.font(KronaFont.medium(12))
				.foregroundStyle(season.textMuted)
			Group {
				if isSecure {
					SecureField(placeholder, text: $text)
				} else {
					TextField(placeholder, text: $text)
						.keyboardType(keyboard)
						.textInputAutocapitalization(keyboard == .emailAddress ? .never : .words)
						.autocorrectionDisabled(keyboard == .emailAddress)
				}
			}
			.font(KronaFont.regular(14))
			.foregroundStyle(season.text)
			.textContentType(textContentType)
			.padding(.horizontal, 12)
			.frame(height: 44)
			.background(RoundedRectangle(cornerRadius: 12, style: .continuous).stroke(season.surfaceBorder, lineWidth: 1))
		}
	}
}

@MainActor
struct KronaProBadge: View {
	var compact: Bool = true
	@Environment(\.kronaSeason) private var season

	var body: some View {
		Text("Pro")
			.font(KronaFont.bold(compact ? 9 : 11))
			.foregroundStyle(.white)
			.padding(.horizontal, 6)
			.padding(.vertical, 2)
			.background(season.accentGradient)
			.clipShape(Capsule())
	}
}

@MainActor
struct KronaEmptyState: View {
	let title: String
	var subtitle: String = ""
	@Environment(\.kronaSeason) private var season

	var body: some View {
		VStack(spacing: 8) {
			Text(title)
				.font(KronaFont.semibold(16))
				.foregroundStyle(season.text)
			if !subtitle.isEmpty {
				Text(subtitle)
					.font(KronaFont.regular(13))
					.foregroundStyle(season.textMuted)
					.multilineTextAlignment(.center)
			}
		}
		.frame(maxWidth: .infinity)
		.padding(.vertical, 28)
	}
}

@MainActor
struct KronaSkeleton: View {
	var height: CGFloat = 16
	var radius: CGFloat = 8
	@Environment(\.kronaSeason) private var season

	var body: some View {
		RoundedRectangle(cornerRadius: radius, style: .continuous)
			.fill(season.overlayHover)
			.frame(height: height)
			.redacted(reason: .placeholder)
	}
}

@MainActor
struct KronaCheckbox: View {
	var isOn: Bool
	var action: () -> Void
	@Environment(\.kronaSeason) private var season

	var body: some View {
		Button(action: action) {
			RoundedRectangle(cornerRadius: KronaRadius.checkbox, style: .continuous)
				.stroke(isOn ? Color.clear : season.surfaceBorder, lineWidth: 1.5)
				.background {
					RoundedRectangle(cornerRadius: KronaRadius.checkbox, style: .continuous)
						.fill(isOn ? AnyShapeStyle(season.accentGradient) : AnyShapeStyle(Color.clear))
				}
				.overlay {
					if isOn {
						Image(systemName: "checkmark")
							.font(.system(size: 11, weight: .bold))
							.foregroundStyle(.white)
					}
				}
				.frame(width: 22, height: 22)
		}
		.buttonStyle(.plain)
	}
}

@MainActor
struct KronaToastBanner: View {
	let message: String
	var isError: Bool = false
	@Environment(\.kronaSeason) private var season

	var body: some View {
		Text(message)
			.font(KronaFont.medium(13))
			.foregroundStyle(.white)
			.padding(.horizontal, 16)
			.padding(.vertical, 12)
			.background {
				Capsule()
					.fill(.ultraThinMaterial)
					.overlay(Capsule().fill(isError ? season.destructive.opacity(0.35) : season.widgetFill))
					.overlay(Capsule().stroke(season.surfaceBorder, lineWidth: 1))
			}
			.padding(.bottom, 12)
	}
}
