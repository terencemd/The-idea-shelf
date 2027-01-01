# SEO & Growth Backlog — Deferred Items

Items intentionally deferred from the initial 10-task SEO & conversion sprint on branch `seo-tool-content`.

---

## 1. Competitor Comparison Pages (Deferred per Brief)

Do **not** build yet until core tool pages, `/id-picture/*`, and `/ple/*` have indexed and gathered initial Search Console query data.

- `/compare/ilovepdf-alternative-philippines` — Local-first browser privacy (no server uploads for sensitive PRC/BIR/medical PDFs) vs. cloud-upload workflows on iLovePDF; highlight all 15 permanently free PDF utilities on The Idea Shelf PH.
- `/compare/smallpdf-alternative-philippines` — Permanently free browser PDF tools with zero 2-file daily limit or USD subscription paywall vs. Smallpdf.

---

## 2. Post-Deploy Operational Follow-Ups

- **Deploy `firestore.rules`:** Explicitly run `firebase deploy --only firestore:rules` alongside the Cloud Run deploy so the updated `freeUsesRemaining <= 10` ceiling takes effect in production Firestore (otherwise signed-in new user writes with `freeUsesRemaining: 10` will be rejected by old `<= 3` rules).
- **Configure Resend Keys:** Set `RESEND_API_KEY` and `EMAIL_FROM` in Cloud Run environment variables when ready to switch `/api/orders/notify-submitted` and `/api/admin/orders/notify-verified` from dry-run logging to live email delivery.
- **Reconcile 2 Pre-Existing Stale Assertions in `server/seo.test.ts`:** Update line 44 (`["Product","Book"]`) and line 67 (no `Disallow: /admin` so Google can read `noindex`) once ready.
