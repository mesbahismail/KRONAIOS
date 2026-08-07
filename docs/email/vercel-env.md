# Vercel environment variables

Set these in **Production** (and Preview as needed). Never use `NEXT_PUBLIC_` for secrets.

## Required for outbound email

| Variable | Notes |
| --- | --- |
| `RESEND_API_KEY` | Server-only |
| `EMAIL_FROM` or `RESEND_FROM_EMAIL` | `Krona <hello@getkrona.app>` |
| `EMAIL_REPLY_TO` | `hello@getkrona.app` |
| `NEXT_PUBLIC_APP_URL` / `NEXT_PUBLIC_SITE_URL` | Canonical HTTPS origin |
| `RESEND_WEBHOOK_SECRET` | From Resend webhook |
| `SEND_EMAIL_HOOK_SECRET` | From Supabase Auth → Hooks → Send Email (`v1,whsec_…`) |
| `EMAIL_UNSUBSCRIBE_SECRET` | HMAC for prefs / unsubscribe links |
| `CRON_SECRET` | Protects `/api/cron/email-sequences` and `/api/cron/signup-notify` |
| `FEEDBACK_TO_EMAIL` | Admin inbox for new-signup alerts (default `mesbahismailone@gmail.com`) |
| `SUPABASE_NEW_USER_WEBHOOK_SECRET` | Optional; Authorization bearer for `/api/webhooks/supabase/new-user` (falls back to `CRON_SECRET`) |

## Lifecycle / automations

| Variable | Notes |
| --- | --- |
| `RESEND_NEW_USER_AUTOMATION_ID` | Metadata / docs |
| `RESEND_FREE_TO_PRO_AUTOMATION_ID` | Metadata / docs |
| `RESEND_PRO_ONBOARDING_AUTOMATION_ID` | Metadata / docs |
| `RESEND_PRODUCT_UPDATES_SEGMENT_ID` | Optional broadcasts |
| `EMAIL_LOCAL_SEQUENCE_RUNNER` | `true` only if using cron runner |
| `EMAIL_FREE_TO_PRO_ENROLL_AFTER_DAYS` | Default `10` |
| `EMAIL_MARKETING_SUPPRESSION_HOURS` | Default `48` |

## Test / staging only

| Variable | Notes |
| --- | --- |
| `EMAIL_TEST_MODE` | Compress delays; **blocked in production** unless force |
| `EMAIL_TEST_MODE_FORCE` | Explicit escape hatch (avoid in prod) |
| `EMAIL_TEST_RECIPIENT_ALLOWLIST` | Comma-separated |

## Cron (Vercel)

Schedule daily (or hourly in staging):

```
GET /api/cron/email-sequences
Authorization: Bearer <CRON_SECRET>
```
