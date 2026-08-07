# Supabase Auth emails (Krona branding)

Auth emails go out through **Resend SMTP** (`hello@getkrona.app`). Branding/copy come from Krona templates — **not** Supabase defaults.

## Preferred path A — Send Email Hook (React Email live)

Hook endpoint (already in the app):

`POST https://www.getkrona.app/api/webhooks/supabase/send-email`

1. Supabase → **Authentication → Hooks → Send Email** (HTTPS)
2. URL above + generate secret → `SEND_EMAIL_HOOK_SECRET` in `.env` and Vercel
3. Redeploy, then test signup

When the hook is **enabled**, Supabase stops using dashboard HTML templates for those emails.

## Path B — SMTP dashboard templates (Krona HTML)

Rendered from `emails/auth/*` into `supabase/templates/*.html`.

```bash
# regenerate HTML from React Email
npm run email:sync-auth

# push subjects + HTML into hosted Auth config
SUPABASE_ACCESS_TOKEN=sbp_… npm run email:sync-auth -- --push
```

Create the token at: https://supabase.com/dashboard/account/tokens

Subjects pushed:

| Template | Subject |
| --- | --- |
| Confirm signup | Confirm your Krona account |
| Magic link | Your Krona sign-in link |
| Reset password | Reset your Krona password |
| Email change | Confirm your new Krona email |
| Invite | You’re invited to Krona |

Also set SMTP sender name to **Krona** (not “Krona App”):

**Authentication → SMTP** → Sender name = `Krona`, Sender email = `hello@getkrona.app`

## Verify

Sign up with a new address. Subject should be **Confirm your Krona account** and the body should match the React Email preview (logo, gradient button, Security tip card).
