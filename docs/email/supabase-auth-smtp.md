# Supabase Auth SMTP (Resend)

Auth emails (confirm signup, magic link, reset password, email change) are sent by **Supabase Auth**, not by Next.js. Brand them by pointing Supabase Custom SMTP at Resend.

This repository includes React Email templates under `emails/auth/` as the visual source of truth for copy and design. Supabase dashboard templates should be updated to match (HTML can be exported from `npm run email:dev` / React Email).

## Dashboard fields (do not claim complete until verified)

In **Supabase → Project Settings → Authentication → SMTP settings**:

| Field | Value |
| --- | --- |
| Enable custom SMTP | On |
| Sender email | `hello@getkrona.app` |
| Sender name | `Krona` |
| Host | `smtp.resend.com` |
| Port | `465` (SSL) or `587` (STARTTLS) |
| Username | `resend` |
| Password | Resend API key (`re_…`) — store only in Supabase secrets, never in git |

Also confirm:

- Site URL and redirect URLs include production + local callback routes (`/auth/callback`, `/auth/oauth-callback`, `/auth/reset_password`)
- Email confirmations / magic link settings match product policy
- Rate limits are acceptable for signup volume

## Security

- Do not log confirmation tokens or magic links
- Keep Auth emails transactional (no marketing unsubscribe required)
- Use clear security copy (see `emails/auth/*`)

## Status

Dashboard SMTP configuration is **manual** and must be verified in Supabase + a real signup/reset test. Code cannot complete this step.
