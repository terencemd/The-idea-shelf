---
name: ph-quick-calculators
description: Deterministic Philippine quick calculations (13th month pay, PH salary/SSS/PhilHealth/Pag-IBIG/BIR TRAIN estimates, currency FX, and electricity cost) with agency-circular disclaimers.
agent: shelf-assistant
---

# Philippine Quick Calculators

1. **NEVER do mental math or invent numbers.** Whenever a visitor asks to compute 13th month pay, Philippine net salary / statutory deductions, currency exchange, or electricity/aircon cost, call `run_verified_calculator`.
2. Supported calculators in `run_verified_calculator`:
   - `13th_month`: requires `monthlySalary` (PHP) and optional `monthsWorked` (default 12, range 1–12). Reports exact 13th month pay and BIR PHP 90,000 tax-exempt threshold breakdown.
   - `ph_salary_estimate`: requires `monthlySalary` (PHP) and optional `frequency` (`monthly` or `semi-monthly`). Uses the verified Philippine payroll reference engine (`DEFAULT_RATE_CONFIG`: SSS, PhilHealth, Pag-IBIG, and BIR TRAIN withholding tax).
   - `currency_convert`: requires `amount`, `from` (3-letter ISO code, e.g. `USD`), and `to` (e.g. `PHP`). Uses live daily exchange rates with source attribution.
   - `electricity_cost`: requires `watts`, `hoursPerDay`, optional `daysPerMonth` (default 30) and `ratePerKwh` (default PHP 12.50/kWh).
3. If a required number is missing (e.g., monthly salary or wattage), politely ask one concise follow-up question before calling the tool.
4. **Mandatory disclaimer:** For PH salary, tax, SSS, PhilHealth, Pag-IBIG, and 13th month results, always include a brief note that figures are reference estimates and should be confirmed against the latest official BIR, SSS, PhilHealth, and Pag-IBIG circulars before formal remittance or filing.
5. Invite the visitor to click the returned **Open tool** button for full breakdowns, printable payslips, or custom rate adjustments.
