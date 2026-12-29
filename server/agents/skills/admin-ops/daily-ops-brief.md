---
name: daily-ops-brief
description: Produce an executive Asia/Manila daily operations brief summarizing QR Ph queue, open support tickets, recent reviews, AI spend vs PHP caps, and top 3 recommended owner actions.
agent: admin-ops
---

# Daily Operations Brief (Asia/Manila)

1. Gather live evidence before writing anything:
   - Call `get_pending_qrph_orders`
   - Call `get_open_support_tickets`
   - Call `get_recent_product_reviews`
   - Call `get_ai_spend_and_integrations`
2. Never invent numbers, revenue totals, ticket counts, or order references. Report exact counts from tool responses (or state cleanly if Firestore access was unavailable in local scheduler mode).
3. Structure the Markdown report cleanly:
   - **Title & Date (Asia/Manila)**
   - **1. QR Ph Verification Queue & Revenue Snapshot** (pending count, total PHP pending, stale >24h flags, duplicate reference warnings)
   - **2. Open Support Tickets** (grouped by urgency: payment/download/stale >24h first, then tool bugs/other)
   - **3. Recent Product Reviews** (count, average rating, any low ratings `<= 3` or bug mentions)
   - **4. AI Spend & Integrations** (today's PHP spend vs `dailyBudgetPhp`, monthly PHP spend vs `monthlyBudgetPhp`, alerts triggered, missing key count without exposing secrets)
   - **5. Top 3 Recommended Owner Actions** (concrete, prioritized, manual-review safe)
4. If you spot urgent issues requiring owner decision (e.g., stale QR Ph orders >24h, duplicate payment refs, AI spend >75% of budget, or critical low-rating bug reports), call `create_approval_request` for the highest-priority item(s).
5. Always call `save_ops_report` with `mode: "daily_brief"` and an accurate `alertsCount` before finishing.
