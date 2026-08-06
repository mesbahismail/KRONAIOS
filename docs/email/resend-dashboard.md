# Resend dashboard checklist

## Domain & DNS

- [ ] Domain `getkrona.app` verified in Resend
- [ ] SPF + DKIM records present and valid
- [ ] DMARC configured after SPF/DKIM are healthy
- [ ] Do **not** remove Resend sending DNS when enabling Cloudflare Email Routing

## API & webhooks

- [ ] `RESEND_API_KEY` set in Vercel (server-only)
- [ ] Webhook endpoint: `https://www.getkrona.app/api/webhooks/resend`
- [ ] Subscribe to: `email.sent`, `email.delivered`, `email.bounced`, `email.complained` (optionally opened/clicked if legally appropriate)
- [ ] Copy Svix signing secret → `RESEND_WEBHOOK_SECRET`

## Events (Automations triggers)

Create these custom events (names must match code in `lib/email/config.ts`):

| Event | Purpose |
| --- | --- |
| `krona.user.confirmed` | New free-user onboarding |
| `krona.user.still_free` | Free → Pro conversion sequence |
| `krona.user.upgraded_to_pro` | Pro onboarding |
| `krona.user.became_pro` | Exit condition for free sequences |
| `krona.sequence.cancel` | Optional cancel signal |

## Automations

Build three automations in Resend (delays/conditions in the dashboard):

1. **New user onboarding** — trigger `krona.user.confirmed`
2. **Free to Pro** — trigger `krona.user.still_free`
3. **Pro onboarding** — trigger `krona.user.upgraded_to_pro`

Store automation IDs in:

- `RESEND_NEW_USER_AUTOMATION_ID`
- `RESEND_FREE_TO_PRO_AUTOMATION_ID`
- `RESEND_PRO_ONBOARDING_AUTOMATION_ID`

Publish Resend templates from the React Email designs when the dashboard requires hosted templates. Keep `emails/` as source of truth; do not silently overwrite production templates.

## Broadcasts (releases)

Optional: create a **Product updates** segment → `RESEND_PRODUCT_UPDATES_SEGMENT_ID`.  
Admin UI at `/admin/email-release` can use Broadcasts when the segment is set, otherwise sends directly with preference checks.

## Local fallback

If Automations are not ready, set `EMAIL_LOCAL_SEQUENCE_RUNNER=true` and schedule:

`GET /api/cron/email-sequences` with `Authorization: Bearer $CRON_SECRET`
