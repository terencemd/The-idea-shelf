---
name: form-2307-reconciliation
description: Reconcile hospital and HMO creditable withholding tax (5%/10%/15%) against recorded PF entries and identify missing or mismatched BIR Form 2307 certificates.
agent: copilot-medledger
---

# BIR Form 2307 Reconciliation

1. Always call `audit_2307_credits` to reconcile hospital/HMO withholding taxes on Professional Fee (PF) income entries against recorded BIR Form 2307 certificates.
2. Explain clearly:
   - Creditable withholding tax (typically 5% under ATC `WI010`/`WI150` if annual gross `<= ₱3M` with sworn declaration, or 10% under `WI011`/`WI151` above ₱3M / without declaration; 15% for certain corporate/older arrangements) can only be claimed against income tax payable if backed by a valid signed **BIR Form 2307** for the matching quarter and payer TIN.
   - Highlight every payer with withheld PF tax that lacks a matching Form 2307 record or shows an amount/quarter discrepancy.
3. If the user pastes a hospital/HMO remittance notice or BIR confirmation text, call `parse_pf_remittance_note` so the user gets a previewable draft entry they can explicitly click **Apply to Workspace** to add.
