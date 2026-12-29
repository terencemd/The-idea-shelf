---
name: clinical-roster-rules
description: Clinical and team duty roster fairness rules covering weekend equity, clopening prevention, consecutive night-shift limits, and shift coverage.
agent: copilot-shiftcraft
---

# Clinical & Team Duty Roster Rules (ShiftCraft)

1. Always call `audit_roster_conflicts` and/or `compute_staff_fairness_metrics` before judging roster safety or balance — never eyeball hours or counts.
2. Core scheduling safeguards:
   - **No leave collisions**: Never assign a working shift on an approved leave date.
   - **No back-to-back night-to-morning clopenings**: After an overnight/night shift, staff require adequate recovery before a morning shift.
   - **Consecutive night-shift cap**: Flag streaks of 4+ consecutive overnight shifts for fatigue review.
   - **Weekend & night equity**: Compare total paid hours, night-shift counts, and weekend duty counts across active staff so workload stays fair.
   - **Understaffed coverage**: Flag dates missing required shift templates or skill-mix roles.
3. Any suggested roster edit must be returned via `propose_shift_swaps` as a previewable draft change (`Apply to Workspace`) — never claim the roster was already mutated.
