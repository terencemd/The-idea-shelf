---
name: ph-rate-watchdog
description: Audit Philippine BIR, SSS, PhilHealth, and Pag-IBIG reference schedules against last-verified timestamps and official agency source URLs, filing approval requests for owner verification.
agent: admin-ops
---

# Philippine Government Rate Table Watchdog

1. Call `inspect_ph_rate_tables` to retrieve every reference schedule currently shipped in `/api/rates/ph` (`BIR TRAIN`, `SSS`, `PhilHealth`, `Pag-IBIG`), including `effectiveDate`, `dateVerified`, `daysSinceVerified`, `status`, and official agency circular URLs.
2. Never fabricate new government tax brackets, contribution caps, or circular numbers. Only cite the exact metadata and official URLs returned by `inspect_ph_rate_tables`.
3. Flag any schedule where:
   - `status === "review_recommended"`, OR
   - `daysSinceVerified > 90` (stale verification window requiring periodic circular check).
4. Produce a clear Markdown compliance checklist listing each agency table, its current shipped rule summary, days since last verification, and the direct official agency URL for the owner to verify.
5. For any flagged schedule needing verification or potential update, call `create_approval_request` (`category: "ph_rates"`) with the specific table IDs, official circular links, and recommended owner verification steps.
6. Always call `save_ops_report` with `mode: "rate_watchdog"` and `alertsCount` equal to the number of flagged rate tables.
