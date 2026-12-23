# Pilot v1 annotation audit

Reviewed against local commit `bb68bfd` and a fresh run using the original manifest and engine revision. Excluding timing and run metadata, all 12 observations and the simulated trace reproduced exactly. The archived pilot remains immutable.

| Case | Original expected defects | Corrected review labels | Decision |
| --- | --- | --- | --- |
| `psd-export` | `format:fail` | `format:fail`, `icc:warn` | Fail in both versions |

The generator creates a synthetic PSD without an ICC resource. Its format is a blocking failure and the absent profile is independently reviewable. The original manifest omitted this secondary finding. With the archived labels, ICC precision was 1/2 and recall was 1/1. With the analytically corrected label, both are 2/2. The correction was made after inspecting results. It is an exploratory annotation audit and has no place in the held-out score.

Other pilot exclusions were intentional under its rubric. Embedded density is advisory when assessing actual resolution, file-inspection errors take a review route, and studio review is universal. The extended set includes secondary defects explicitly and uses new procedural artwork source groups without pilot inputs.
