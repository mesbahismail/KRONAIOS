# Cloudflare Email Routing (inbound only)

Intended flow:

**User replies → `hello@getkrona.app` → Cloudflare Email Routing → verified personal Gmail**

Cloudflare must **not** send Krona product email or manage automations.

## Checklist

1. [ ] Cloudflare zone for `getkrona.app` is active
2. [ ] Nameservers correctly delegated to Cloudflare
3. [ ] Email Routing enabled
4. [ ] Destination Gmail address verified
5. [ ] Routing rule: `hello@getkrona.app` → verified Gmail
6. [ ] Existing **Resend** SPF/DKIM TXT records remain intact
7. [ ] Cloudflare MX records do not conflict with another mailbox provider
8. [ ] Website DNS still points correctly to Vercel
9. [ ] Resend SPF and DKIM remain valid after MX changes
10. [ ] DMARC configured appropriately after SPF + DKIM confirmed

## Plus-address notes

Addresses like `hello+onboarding1@getkrona.app` depend on Cloudflare/Gmail plus-address behavior. Verify before relying on them for QA.

## Status

Routing is configured in the Cloudflare dashboard only. This repo does not create Cloudflare rules programmatically.
