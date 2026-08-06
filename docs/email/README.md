# Krona email system — setup checklists

This folder documents outbound email (Resend + React Email), Supabase Auth SMTP, inbound Cloudflare Email Routing, and launch steps.

**Sender for all Krona product email:** `Krona <hello@getkrona.app>`  
**Reply-To:** `hello@getkrona.app`  
Cloudflare Email Routing is **inbound only** (replies → Gmail). Do not use Cloudflare to send.

## Documents

1. [Supabase Auth SMTP](./supabase-auth-smtp.md)
2. [Resend dashboard](./resend-dashboard.md)
3. [Cloudflare Email Routing](./cloudflare-email-routing.md)
4. [Vercel environment variables](./vercel-env.md)
5. [Testing](./testing.md)
6. [Production launch](./production-launch.md)

## Local preview

```bash
npm run email:dev
```

Opens React Email previews at http://localhost:3001 (app stays on its normal Next port).

## Admin tools (authenticated admins only)

- `/admin/email-lab` — template test sends, sequence enroll/reset, recent events
- `/admin/email-release` — manual product release campaigns

## Code entry points

- `lib/email/*` — send, enroll, prefs, webhooks, release
- `emails/*` — React Email source of truth
- `app/api/webhooks/resend` — delivery events
- `app/api/cron/email-sequences` — optional local runner + free-to-pro enrollment
- Migration: `supabase/migrations/20260806140000_email_lifecycle.sql`
