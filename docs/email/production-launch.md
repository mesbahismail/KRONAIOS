# Production launch checklist

## Do not auto-enroll existing users on deploy

New enrollments happen only on:

- Confirmed signup / new OAuth user (`notifyUserConfirmed`)
- Free→Pro access transition (`notifyUserUpgradedToPro`)
- Cron free-to-pro eligibility (after delay)
- Manual admin lab actions

If a backfill is needed later, use a separate dry-run script (not included as an automatic migration).

## Pre-launch

- [ ] Apply migration `20260806140000_email_lifecycle.sql`
- [ ] Vercel env vars set (see `vercel-env.md`)
- [ ] Resend domain + webhook verified
- [ ] Supabase SMTP configured and tested (see `supabase-auth-smtp.md`)
- [ ] Cloudflare inbound routing verified without breaking Resend DNS
- [ ] Automations published OR local runner + cron enabled intentionally
- [ ] `EMAIL_TEST_MODE` is **false** in production
- [ ] Admin pages restricted to admin allowlist / role
- [ ] From address is `Krona <hello@getkrona.app>`
- [ ] Reply-To is `hello@getkrona.app`

## Smoke tests in production

- [ ] Signup confirmation email arrives branded
- [ ] Password reset works
- [ ] New confirmed user creates one onboarding enrollment
- [ ] Webhook receives delivered/bounced events
- [ ] Unsubscribe link works without exposing raw user ids
- [ ] Paid upgrade enrolls Pro onboarding once

## Rollback notes

- Disable Automations in Resend dashboard
- Set `EMAIL_LOCAL_SEQUENCE_RUNNER=false`
- Pause cron
- Auth SMTP can temporarily revert to Supabase default if needed (users will see unbranded mail)
