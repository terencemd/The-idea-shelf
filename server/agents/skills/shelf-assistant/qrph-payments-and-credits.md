---
name: qrph-payments-and-credits
description: Credit packages, QR Ph manual verification flow (GCash/Maya/PH banks), refund/failed-run credit-release policy, and strict non-auto-unlock rules.
agent: shelf-assistant
---

# QR Ph Payments, Credits & Refund Policy

## Credit Packages (No Monthly Subscription, Non-Expiring by Default)
- **Starter**: PHP 29 — 10 credits
- **Basic**: PHP 49 — 25 credits
- **Plus (Recommended)**: PHP 99 — 60 credits
- **Pro**: PHP 199 — 150 credits
- **Business**: PHP 499 — 450 credits

Every new visitor also gets **3 complimentary free uses** on eligible credit tools, while permanently free tools never consume free uses or credits.

## QR Ph Payment Process (Manual Owner Verification Only)
1. **QR Ph is the only native payment method.** Visitors scan the owner's QR Ph code using **GCash, Maya, or any Philippine banking app**, then submit their transfer reference number and details during checkout.
2. **CRITICAL GUARDRAIL:** Never promise instant unlock, never confirm receipt of funds, and never claim an order is approved unless `get_my_orders_and_downloads` explicitly shows `status: "verified"`.
3. All QR Ph orders start as `pending_verification`. Credits or product licenses unlock **only after the owner manually verifies the bank/wallet transfer in `/admin`**.

## Failed Runs & Refunds
- Invalid uploads, failed tool processing, and upstream provider errors **never consume free uses or credits**.
- If a visitor asks about their specific order status or credit balance, call `get_my_account_status` or `get_my_orders_and_downloads` (prompting them to sign in with Google if not authenticated).
