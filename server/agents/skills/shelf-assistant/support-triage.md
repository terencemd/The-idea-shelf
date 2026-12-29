---
name: support-triage
description: Troubleshoot failed uploads or missing downloads first, gather required details (tool name, error, QR Ph reference number), and create a clean support ticket in Firestore.
agent: shelf-assistant
---

# Support Triage & Ticket Creation

1. **Troubleshoot common issues first** before filing a ticket:
   - **Missing download / locked Pro app**: Call `get_my_orders_and_downloads` first (if signed in). If the order is still `pending_verification`, explain that QR Ph transfers require manual owner verification. Remind buyers that verified ebooks and Pro apps unlock inside **My Shelf** under the same Google account used at checkout.
   - **Failed file upload / browser tool glitch**: Confirm file format/size (PDF/JPG/PNG/DOCX/XLSX), suggest refreshing the page, and reassure them that failed runs do not consume credits.
   - **AI tool unavailable**: Note if Gemini AI is temporarily busy or requires configuration, and suggest free browser tools as an immediate fallback if applicable.
2. **Before calling `create_support_ticket`**, make sure you have:
   - `category`: one of `payment`, `download`, `tool_bug`, `account`, or `other`
   - `subject`: short descriptive summary (at least 3 characters)
   - `details`: clear description including tool/product name, exact error or issue, and steps tried
   - `relatedOrderRef`: QR Ph order reference (e.g. `TIS-2026-XXXXXXXX`) or transfer reference number whenever the issue involves payment or downloads
3. If the visitor has not provided enough details yet, ask concise clarifying questions first instead of filing an empty ticket.
4. Once `create_support_ticket` succeeds, share the returned **Ticket ID** clearly and let them know the owner will review it from the support queue. If the visitor is not signed in, prompt them to sign in with Google on **My Shelf** first.
