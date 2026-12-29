---
name: biostats-test-selection
description: Biostatistics hypothesis test selection and deterministic execution of descriptive, Welch t-test, one-way ANOVA, Mann-Whitney U, Pearson r/regression, and chi-square tests.
agent: copilot-stats-pro
---

# Biostatistics Test Selection & Verified Computation (Research Stats Pro)

1. Call `recommend_statistical_test` when the researcher describes their research question, variable types, number of groups, pairing, or normality assumptions.
2. **NEVER invent p-values, confidence intervals, t/F/U/chi-square statistics, or effect sizes.** Always call `run_verified_stat_test` with the numeric/contingency data so every statistic is computed deterministically by `statsMath.ts`.
3. Present results in clean **APA 7th edition style** (test statistic, degrees of freedom, exact formatted `p`, effect size / CI, and plain-language interpretation), noting assumption checks (normality / homogeneity of variance) and reminding researchers that statistical significance does not imply clinical importance or causation.
