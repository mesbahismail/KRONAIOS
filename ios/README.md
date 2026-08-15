# Krona iOS

Native SwiftUI client for [Krona](https://www.getkrona.app). Same Supabase project, same Vercel APIs (`https://www.getkrona.app`), same users and data as the web app. This is **not** a WKWebView wrapper.

Open `ios/Krona.xcodeproj` in Xcode 15.4+ (iOS 17). Select a Simulator or a physical device with your Apple Developer team, then Run.

## The three secrets to paste

Client-safe only. Copy `ios/Config/Secrets.xcconfig.example` → `ios/Config/Secrets.xcconfig` and fill:

| Key | Paste this from Vercel / `.env.local` |
|-----|----------------------------------------|
| `SUPABASE_URL` | `NEXT_PUBLIC_SUPABASE_URL` |
| `SUPABASE_ANON_KEY` | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` or `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
| `API_BASE_URL` | `NEXT_PUBLIC_SITE_URL` (production: `https://www.getkrona.app`) |

Optional fourth key: `LEMONSQUEEZY_CHECKOUT_URL` = `NEXT_PUBLIC_LEMONSQUEEZY_CHECKOUT_URL` (used if `POST /api/subscription/checkout` fails).

**Never** put `SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`, `CRON_SECRET`, Lemon/Resend webhook secrets, or MailerLite keys in the iOS app.

`xcconfig` treats `//` as a comment, so write URLs as `https:/$()/www.getkrona.app`.

### Alternative: Xcode scheme environment

In the **Krona** scheme → Run → Arguments → Environment Variables, you can set the same keys. Process environment wins over Info.plist.

## Supabase Auth redirect URL

In **Supabase Dashboard → Authentication → URL Configuration**:

1. Add redirect URL: `kronaios://auth/callback`
2. Keep existing web URLs (`https://www.getkrona.app/auth/callback`, etc.)
3. Site URL can stay the web origin

The app registers the `kronaios` URL scheme in Info.plist. Magic links, email confirmations, password recovery, and Google OAuth must redirect to that scheme so the session returns to iOS.

Google OAuth: add the same redirect in the Google Cloud / Supabase Google provider settings if you use a custom redirect allow-list.

## Run in Xcode

1. `cp ios/Config/Secrets.xcconfig.example ios/Config/Secrets.xcconfig` and paste secrets.
2. Open `ios/Krona.xcodeproj` (or regenerate with `/opt/homebrew/bin/xcodegen --spec ios/project.yml` from the repo root).
3. Signing & Capabilities → select your **Team** (Automatic signing, bundle id `app.getkrona.ios`).
4. Run on iPhone Simulator or a device.
5. Sign in with an existing web account (same email) or create a new one. Projects and tasks are the same rows.

Regenerate the Xcode project after adding Swift files:

```bash
cd ios && /opt/homebrew/bin/xcodegen generate
```

## Architecture

```
ios/Krona/
  Core/          Config, theme, models, Supabase, HTTP, stores
  Features/      Auth, shell, Home, Projects, Pro screens, Settings, AI
```

MVVM-ish: SwiftUI views + `@Observable` stores (`SessionStore`, `WorkspaceStore`, `TimerStore`, `AIChatStore`, `AccessStore`, `SettingsStore`) coordinated by `AppModel`.

## What is implemented

- Auth: email/password, magic link, Google (ASWebAuthenticationSession), password recovery, complete profile (`personal.birthday` gate)
- Session restore via Supabase Swift secure storage
- Pro gating via `GET /api/subscription/status` (JWT). Free: Home, Projects/Tasks, Settings, Help. Pro: Reminders, Challenges, Performance, Notes, AI
- Seasonal dark chrome (autumn default) persisted to `personal.app_settings` + `krona-theme`
- Projects + tasks CRUD, Undefined project, repeatable daily reset, Home tasks widget
- Pomodoro / work-free timer with wall-clock deadlines, `sessions` + `work` writes, vacation suppress
- Reminders + `UNUserNotificationCenter`
- Daily Challenges, Performance (7-day bars), Notes editor
- AI chat SSE (`POST /api/ai/chat`), local cache, cloud merge, delete tombstones
- Subscribe checkout (`POST /api/subscription/checkout` → Safari) then `POST /api/subscription/sync`
- Account delete, feedback, help request, FAQs

## Known gaps

- Notes are plain text / markdown-friendly, not TipTap HTML parity
- Routine editor, finances, invoices, admin, marketing site: out of scope
- Home Widget / Live Activity: not in v1
- Help videos skipped (hidden on web)
- X / GA pixels skipped
- AI TTS and image attach are not wired in v1
- Google OAuth requires the custom scheme on the Supabase redirect allow-list; first-time Google users still hit Complete Profile until `personal.birthday` is saved
- Physical device needs a paid Apple Developer team for signing
- If `Secrets.xcconfig` is missing, the app shows a “Add your secrets” screen instead of crashing into Supabase

Poppins is bundled under the SIL Open Font License.

## Tests to try

- Fresh signup → verify email if required → complete profile → Home
- Sign in with an existing web user → same projects and tasks
- Pro user: Reminders / Challenges / AI unlock; free user: Subscribe sheet
- Send one AI message (Pro)
- Start a timer, background the app, confirm remaining time uses wall-clock
- Create a reminder and confirm a Simulator notification (enable notifications in Settings)
