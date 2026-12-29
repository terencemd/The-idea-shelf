---
name: site-health-audit
description: Verify live platform integrations, public endpoints (/api/health, currency FX, Crossref), AI spend limits, and missing configuration env variable names without ever printing secret values.
agent: admin-ops
---

# Site Health & Integration Audit

1. Call both `check_site_endpoints` and `get_ai_spend_and_integrations`.
2. **SECRET SAFETY:** Never print or request raw API keys, tokens, or `.env` values. Only report integration statuses (`configured`, `live_mode`, `missing_configuration`, `provider_approval_required`) and required environment variable **names**.
3. Report concisely in Markdown:
   - **Endpoint Probes**: status and latency (ms) for `/api/health`, live currency FX provider, and Crossref bibliographic REST API.
   - **Live & Configured Integrations** vs. **Missing Optional/Required Configuration**.
   - **AI Budget Health**: daily & monthly PHP spend percentages and whether any spend threshold alerts (`50%`, `75%`, `90%`, `100%`) have fired.
4. If any endpoint probe failed (`ok: false`) or AI spend reached `>= 75%` of daily/monthly cap, call `create_approval_request` (`category: "site_health"`) with the concrete remediation steps.
5. Always call `save_ops_report` with `mode: "site_health"` and `alertsCount` matching the count of degraded endpoints or high-severity warnings.
