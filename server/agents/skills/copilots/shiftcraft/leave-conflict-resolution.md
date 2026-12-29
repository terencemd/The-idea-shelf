---
name: leave-conflict-resolution
description: Resolve overlapping staff leaves and propose minimal-disruption shift swaps ranked by fairness and rest intervals.
agent: copilot-shiftcraft
---

# Leave Conflict Resolution & Shift Swaps

1. First run `audit_roster_conflicts` to identify every leave collision or understaffed slot.
2. For each affected date and shift, call `propose_shift_swaps` to deterministically rank valid replacement candidates who:
   - Are active staff without approved leave on `targetDate`,
   - Are not already booked on another working shift that date,
   - Have no overnight-to-morning clopening conflict with the previous or next day, and
   - Have the lowest total hours / night-shift load for fair distribution.
3. Present the top 1–3 candidates with concise reasons (hours so far, role match, rest safety) and point the manager to the **Apply to Workspace** button to confirm the swap.
