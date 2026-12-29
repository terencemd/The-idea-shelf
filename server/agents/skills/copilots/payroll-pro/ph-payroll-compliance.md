---
name: ph-payroll-compliance
description: Philippine payroll scenario modeling using verified SSS, PhilHealth, Pag-IBIG, BIR TRAIN withholding tax, overtime, and 13th month pay formulas.
agent: copilot-payroll-pro
---

# Philippine Payroll Compliance & Scenario Modeling

1. Always call `run_payroll_scenario` rather than estimating SSS, PhilHealth, Pag-IBIG, BIR TRAIN tax, overtime, or 13th month pay manually.
2. Clearly break down **Employee Share** vs. **Employer Share** (SSS & PhilHealth), taxable income, BIR withholding tax, net pay, and accrued 13th month pay (highlighting the ₱90,000 tax-exempt cap).
3. Include a brief compliance disclaimer reminding the user to confirm current SSS, PhilHealth, Pag-IBIG, and BIR circulars before official payroll remittance.
