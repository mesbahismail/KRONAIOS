import SwiftUI

enum AuthPane {
	case signIn, signUp, magicLink, forgot, verify, updatePassword
}

@MainActor
struct AuthView: View {
	@Environment(AppModel.self) private var app
	@Environment(\.kronaSeason) private var season
	@State private var pane: AuthPane = .signIn

	var body: some View {
		ScrollView {
			VStack(spacing: 20) {
				KronaMark(size: 56)
					.padding(.top, 24)
				Text(title)
					.font(KronaFont.semibold(24))
					.foregroundStyle(season.text)

				if let message = app.session.authMessage {
					Text(message)
						.font(KronaFont.regular(13))
						.foregroundStyle(message.contains("sent") || message.contains("Check") ? season.accent : season.destructive)
						.multilineTextAlignment(.center)
				}

				Group {
					switch pane {
					case .signIn: SignInForm(pane: $pane)
					case .signUp: SignUpForm(pane: $pane)
					case .magicLink: MagicLinkForm(pane: $pane)
					case .forgot: ForgotForm(pane: $pane)
					case .verify: VerifyForm(pane: $pane)
					case .updatePassword: UpdatePasswordForm()
					}
				}
				.kronaGlass(radius: KronaRadius.modal)
				.padding(18)

				if pane != .signUp {
					Button("Create an account") { pane = .signUp }
						.font(KronaFont.medium(14))
						.foregroundStyle(season.textMuted)
				} else {
					Button("Already have an account? Sign in") { pane = .signIn }
						.font(KronaFont.medium(14))
						.foregroundStyle(season.textMuted)
				}
			}
			.padding(.horizontal, 20)
			.padding(.bottom, 40)
		}
		.onAppear {
			if app.session.needsEmailVerification { pane = .verify }
			if app.session.recoveryMode { pane = .updatePassword }
		}
		.onChange(of: app.session.needsEmailVerification) { _, v in
			if v { pane = .verify }
		}
	}

	private var title: String {
		switch pane {
		case .signIn: return "Welcome back"
		case .signUp: return "Create your Krona"
		case .magicLink: return "Magic link"
		case .forgot: return "Reset password"
		case .verify: return "Check your email"
		case .updatePassword: return "New password"
		}
	}
}

@MainActor
struct SignInForm: View {
	@Environment(AppModel.self) private var app
	@Binding var pane: AuthPane
	@State private var email = ""
	@State private var password = ""

	var body: some View {
		VStack(spacing: 14) {
			KronaField(label: "Email", placeholder: "you@email.com", text: $email, keyboard: .emailAddress, textContentType: .username)
			KronaField(label: "Password", placeholder: "••••••••", text: $password, textContentType: .password, isSecure: true)
			KronaPrimaryButton(title: "Sign in", isLoading: app.session.isBusy) {
				Task { await app.session.signIn(email: email, password: password); if app.session.route == .home { await app.loadSignedIn() } }
			}
			KronaSecondaryButton(title: "Continue with Google") {
				Task { await app.session.signInWithGoogle(); if app.session.route == .home { await app.loadSignedIn() } }
			}
			HStack {
				Button("Magic link") { pane = .magicLink }
				Spacer()
				Button("Forgot password") { pane = .forgot }
			}
			.font(KronaFont.medium(13))
		}
	}
}

@MainActor
struct SignUpForm: View {
	@Environment(AppModel.self) private var app
	@Binding var pane: AuthPane
	@State private var firstName = ""
	@State private var lastName = ""
	@State private var email = ""
	@State private var password = ""
	@State private var month = 1
	@State private var day = 1
	@State private var year = 2000
	@State private var marketing = true

	var body: some View {
		VStack(spacing: 14) {
			KronaField(label: "First name", placeholder: "Ada", text: $firstName, textContentType: .givenName)
			KronaField(label: "Last name", placeholder: "Lovelace", text: $lastName, textContentType: .familyName)
			KronaField(label: "Email", placeholder: "you@email.com", text: $email, keyboard: .emailAddress, textContentType: .emailAddress)
			birthRow
			KronaField(label: "Password", placeholder: "••••••••", text: $password, textContentType: .newPassword, isSecure: true)
			passwordRules
			Toggle("Send me product tips and updates", isOn: $marketing)
				.font(KronaFont.regular(13))
			KronaPrimaryButton(title: "Create account", isLoading: app.session.isBusy) {
				Task {
					let iso = BirthDateParser.iso(year: year, month: month, day: day) ?? ""
					await app.session.signUp(
						firstName: firstName,
						lastName: lastName,
						email: email,
						password: password,
						birthDate: iso,
						marketingEmails: marketing
					)
					if app.session.needsEmailVerification { pane = .verify }
					if app.session.route == .home || app.session.route == .completeProfile {
						await app.loadSignedIn()
					}
				}
			}
			KronaSecondaryButton(title: "Sign up with Google") {
				Task { await app.session.signInWithGoogle(); if app.session.route != .auth { await app.loadSignedIn() } }
			}
		}
	}

	private var birthRow: some View {
		VStack(alignment: .leading, spacing: 6) {
			Text("Birth date")
				.font(KronaFont.medium(12))
			HStack {
				Picker("Month", selection: $month) {
					ForEach(1...12, id: \.self) { Text(DateFormatter().monthSymbols[$0 - 1]).tag($0) }
				}
				Picker("Day", selection: $day) {
					ForEach(1...31, id: \.self) { Text("\($0)").tag($0) }
				}
				Picker("Year", selection: $year) {
					ForEach((1900...Calendar.current.component(.year, from: Date())).reversed(), id: \.self) { Text("\($0)").tag($0) }
				}
			}
			.font(KronaFont.regular(14))
		}
	}

	private var passwordRules: some View {
		VStack(alignment: .leading, spacing: 4) {
			ForEach(PasswordPolicy.rules(password), id: \.0) { rule in
				HStack(spacing: 6) {
					Image(systemName: rule.1 ? "checkmark.circle.fill" : "circle")
						.foregroundStyle(rule.1 ? Color.green : Color.white.opacity(0.35))
					Text(rule.0)
						.font(KronaFont.regular(12))
				}
			}
		}
		.frame(maxWidth: .infinity, alignment: .leading)
	}
}

@MainActor
struct MagicLinkForm: View {
	@Environment(AppModel.self) private var app
	@Binding var pane: AuthPane
	@State private var email = ""

	var body: some View {
		VStack(spacing: 14) {
			KronaField(label: "Email", placeholder: "you@email.com", text: $email, keyboard: .emailAddress, textContentType: .emailAddress)
			KronaPrimaryButton(title: "Send magic link", isLoading: app.session.isBusy) {
				Task { await app.session.sendMagicLink(email: email) }
			}
			Button("Back to sign in") { pane = .signIn }
				.font(KronaFont.medium(13))
		}
	}
}

@MainActor
struct ForgotForm: View {
	@Environment(AppModel.self) private var app
	@Binding var pane: AuthPane
	@State private var email = ""

	var body: some View {
		VStack(spacing: 14) {
			KronaField(label: "Email", placeholder: "you@email.com", text: $email, keyboard: .emailAddress, textContentType: .emailAddress)
			KronaPrimaryButton(title: "Send reset email", isLoading: app.session.isBusy) {
				Task { await app.session.sendPasswordReset(email: email) }
			}
			Button("Back to sign in") { pane = .signIn }
				.font(KronaFont.medium(13))
		}
	}
}

@MainActor
struct VerifyForm: View {
	@Binding var pane: AuthPane

	var body: some View {
		VStack(spacing: 12) {
			Text("We sent a confirmation link. Open it on this device to finish signing in.")
				.font(KronaFont.regular(14))
				.multilineTextAlignment(.center)
			Button("Back to sign in") { pane = .signIn }
				.font(KronaFont.medium(13))
		}
	}
}

@MainActor
struct UpdatePasswordForm: View {
	@Environment(AppModel.self) private var app
	@State private var password = ""

	var body: some View {
		VStack(spacing: 14) {
			KronaField(label: "New password", text: $password, textContentType: .newPassword, isSecure: true)
			KronaPrimaryButton(title: "Update password", isLoading: app.session.isBusy) {
				Task {
					if await app.session.updatePassword(password) {
						await app.loadSignedIn()
					}
				}
			}
		}
	}
}

@MainActor
struct CompleteProfileView: View {
	@Environment(AppModel.self) private var app
	@State private var firstName = ""
	@State private var lastName = ""
	@State private var email = ""
	@State private var job = ""
	@State private var country = ""
	@State private var month = 1
	@State private var day = 1
	@State private var year = 2000

	var body: some View {
		ScrollView {
			VStack(spacing: 16) {
				Text("Complete your profile")
					.font(KronaFont.semibold(24))
					.padding(.top, 32)
				VStack(spacing: 14) {
					KronaField(label: "First name", text: $firstName, textContentType: .givenName)
					KronaField(label: "Last name", text: $lastName, textContentType: .familyName)
					KronaField(label: "Email", text: $email, keyboard: .emailAddress, textContentType: .emailAddress)
					HStack {
						Picker("Month", selection: $month) {
							ForEach(1...12, id: \.self) { Text(DateFormatter().monthSymbols[$0 - 1]).tag($0) }
						}
						Picker("Day", selection: $day) { ForEach(1...31, id: \.self) { Text("\($0)").tag($0) } }
						Picker("Year", selection: $year) {
							ForEach((1900...Calendar.current.component(.year, from: Date())).reversed(), id: \.self) { Text("\($0)").tag($0) }
						}
					}
					KronaField(label: "Job (optional)", text: $job)
					KronaField(label: "Country (optional)", text: $country)
					if let message = app.session.authMessage {
						Text(message).font(KronaFont.regular(13)).foregroundStyle(.red)
					}
					KronaPrimaryButton(title: "Continue", isLoading: app.session.isBusy) {
						Task {
							let iso = BirthDateParser.iso(year: year, month: month, day: day) ?? ""
							if await app.session.completeProfile(
								firstName: firstName,
								lastName: lastName,
								email: email,
								birthDate: iso,
								job: job,
								country: country
							) {
								await app.loadSignedIn()
							}
						}
					}
				}
				.kronaGlass(radius: KronaRadius.modal)
				.padding(18)
			}
			.padding(.horizontal, 20)
		}
		.onAppear {
			firstName = app.session.personal?.firstName ?? app.session.metaFirstName
			lastName = app.session.personal?.lastName ?? app.session.metaLastName
			email = app.session.personal?.emailAddress ?? app.session.email ?? ""
		}
	}
}
