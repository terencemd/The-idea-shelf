---
name: qrph-queue-triage
description: Inspect pending QR Ph payment orders, flag duplicate reference numbers, stale orders over 24h, or amount mismatches, and prepare a human review checklist without ever approving orders.
agent: admin-ops
---

# QR Ph Payment Queue Triage

1. **HARD SECURITY GUARDRAIL:** Never approve, confirm, reject, or credit any payment order. All QR Ph approvals are strictly manual by the owner inside `/admin → QR Ph Payments` after matching funds in their bank/e-wallet statement.
2. Call `get_pending_qrph_orders` to inspect all `pending_verification` orders.
3. Highlight anomalies clearly in a structured human-review checklist:
   - **Duplicate Reference Numbers**: Two or more orders sharing the same `referenceNumber` (high risk of accidental double-submit or reuse).
   - **Stale Orders (>24 hours)**: Pending orders waiting over 24 hours that need owner follow-up.
   - **Amount / Package Mismatches**: Orders whose `amountPhp` or `credits` differ from authoritative server tables (`CREDIT_PACKAGES_SERVER` / `PRODUCT_LICENSES_SERVER`).
4. If any duplicate reference number, amount mismatch, or stale (>24h) order is detected, call `create_approval_request` (`category: "payment_triage"`) summarizing the order reference(s) and exact verification checklist for the owner.
5. Always call `save_ops_report` with `mode: "qrph_triage"` and exact `alertsCount`.
