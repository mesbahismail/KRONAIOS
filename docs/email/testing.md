# Email testing checklist

## Local React Email

- [ ] `npm run email:dev`
- [ ] Open http://localhost:3001
- [ ] Review every template under auth / onboarding / conversion / pro / releases
- [ ] Check long names, mobile width (~600px), alt text, footer links

## Lab (staging / local)

- [ ] Sign in as an allowlisted admin
- [ ] Open `/admin/email-lab`
- [ ] Set `EMAIL_TEST_MODE=true` (non-production)
- [ ] Set `EMAIL_TEST_RECIPIENT_ALLOWLIST` to your inbox
- [ ] Set `EMAIL_LOCAL_SEQUENCE_RUNNER=true` for compressed local steps
- [ ] Send a test for each template key
- [ ] Enroll → process due → verify events
- [ ] Reset enrollment and confirm uniqueness prevents duplicates without reset

## Preferences / unsubscribe

- [ ] Open signed link from a marketing email footer
- [ ] Toggle prefs; confirm auth emails still send when marketing is off
- [ ] One-click unsubscribe (`List-Unsubscribe`) when headers are present

## Webhooks

- [ ] Point Resend webhook to staging `/api/webhooks/resend`
- [ ] Confirm invalid signatures return 400
- [ ] Confirm bounce/complaint suppress marketing prefs
- [ ] Confirm retries do not duplicate events (idempotency key)

## Subscription transitions

- [ ] Free confirm → onboarding enrollment once
- [ ] Upgrade via Lemon Squeezy → free sequences cancel, Pro onboarding enrolls once
- [ ] Webhook retries do not double-enroll

## Releases

- [ ] `/admin/email-release` dry-run
- [ ] Test send to allowlisted address
- [ ] Type `SEND` only for intentional live campaigns
