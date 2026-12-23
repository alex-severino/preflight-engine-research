# Preflight Lab phase 2 technical report

The existing deterministic and GPT-6 Luna-assisted Giclée Club workflows produced **the same objective decisions on all 80 frozen synthetic cases**, including the four files that could not enter model inference. The hybrid made guidance available, asked for more information on 22 cases, and added about **1.92 seconds to median processing time**. A first timed manual round, completed by a non-specialist reviewer on a stratified 20-case subset, routed 6 of 20 cases correctly. A second blinded round on 20 unseen cases, with written decision rules, routed 15 of 20 correctly, against 20 of 20 for both automated arms.

## Matched comparison

The primary paired comparison uses the 76 cases that could produce a metadata packet. Both arms used the existing engine and policy `2026-11-16`, pinned at source revision `780fb76db07baa8b3f91c783b0385975b569ea00`. The hybrid used the production model and tool configuration in a local research process.

| Measure | Deterministic | Live hybrid |
| --- | ---: | ---: |
| Correct routing | 76/76 | 76/76 |
| Findings (true positives / false positives / false negatives) | 58 / 0 / 0 | 58 / 0 / 0 |
| Micro precision / recall / F1 | 100% / 100% / 100% | 100% / 100% / 100% |
| Objective review routing | 6/76 (7.89%) | 6/76 (7.89%) |
| Automated pass or fail | 70/76 | 70/76 |
| Errors among automated pass or fail | 0/70 | 0/70 |
| Effective PPI agreement | 72/72 | 72/72 |
| Processing p50 / p95 | 1.94 ms / 6.76 ms | 1,922.82 ms / 3,089.26 ms |

On the full 80-case benchmark, each arm returned 32 passes, 38 failures and 10 objective review routes. Each matched 62/62 annotated findings with zero false positives or false negatives. The four extra review routes were two truncated TIFFs and two unsupported PPM files. The hybrid applied the same local inspection fallback on those files without calling the model.

![Paired objective metrics](results/held-out-v2-hybrid/figures/paired-objective.svg)

![Paired processing latency and hybrid outcomes](results/held-out-v2-hybrid/figures/paired-latency.svg)

## Hybrid workflow and escalation

Of 76 model-eligible cases, **53 completed without a question**, **22 asked for more information (28.95%)** and **one stopped on invalid model output (1.32%)**. The questions were 18 about the colour-profile workflow and four about placement. The stopped case retained the deterministic findings used for the objective comparison. Across the 38 predeclared guidance opportunities, the hybrid returned 31 expected actions or questions, including 12/12 profile confirmations, 4/4 placement questions and 15/22 TIFF re-export recommendations.

Objective routing, agent clarification, and final studio approval measure different outcomes. The same deterministic code produced the measured findings and calculations in both arms. The investigation selected tools and guidance from those findings, with studio review required for all 80 cases. The 70 automated pass/fail outcomes are lab routes. Evidence that the extra guidance saves reviewer time or improves studio decisions requires a timed human comparison.

## Usage and spending stop

Verified access to `gpt-6-luna` before inference. The three-case smoke test produced a conservative **USD 0.06379** projection including the smoke test, using twice the highest observed engine base-rate case cost for each of the 76 model-eligible cases. The full run reused the model settings and used a shared **USD 5** spending stop that reserved budget before every request and reconciled each reservation with reported usage. No request hit the stop, and no reservation remained unresolved.

| Run | Requests with usage | Input tokens | Of which cache writes | Output tokens | Cost at published rates |
| --- | ---: | ---: | ---: | ---: | ---: |
| Three-case smoke | 7/7 | 8,002 | 5,397 | 362 | USD 0.001116 |
| Full hybrid | 199/199 | 248,267 | 171,064 | 10,354 | USD 0.034280 |
| Combined | 206/206 | 256,269 | 176,461 | 10,716 | USD 0.035396 |

The provider reported no cached-input reads and returned the default service tier on all requests. The cost uses actual token counts, including reported cache writes, at published rates. It excludes invoice-level billing adjustments and taxes. The engine's input/output-only estimate for the full run was USD 0.030004. Adding the cache-write premium yields USD 0.034280, or USD 0.000451 per model-eligible case. The conservative budget ledger accounted for USD 0.082262 across both runs. [GPT-6 Luna pricing](https://developers.openai.com/api/docs/models/gpt-6-luna)

## Manual baseline, round 1 (non-specialist)

One reviewer completed the blinded 20-case subset ([protocol](MANUAL_SUBSET_PROTOCOL.md)) in Adobe Photoshop. The reviewer does not normally perform studio file intake, so **this round measures a non-specialist applying the written rubric, not expert studio practice**. Both automated arms are scored on the same 20 files and print requests.

| Measure (20 cases) | Manual, non-specialist | Deterministic | Hybrid |
| --- | --- | --- | --- |
| Correct route | 6/20 | 20/20 | 20/20 |
| Clean files rejected | 4/6 | 0/6 | 0/6 |
| Blocking files passed | 2/9 | 0/9 | 0/9 |
| Finding precision / recall (micro) | 11/26 / 11/16 | 16/16 / 16/16 | 16/16 / 16/16 |
| Effective PPI established (of 17) | 9, mean absolute error 25.7 | 17, exact | 17, exact |
| Median / nearest-rank p95 time | 24.7 s / 68.0 s | 1.8 ms / 4.6 ms | 1.46 s / 2.81 s |

Errors were concentrated rather than random. `geometry:fail` was recorded on 8 cases and correct on 1, apparently read as "not 300 PPI" rather than an aspect-ratio mismatch; this caused most clean-file rejections. Bit depth, non-TIFF format and the invalid ICC profile were missed, consistent with Photoshop converting or accepting those files on open. Unreadable and unsupported inputs were routed to fail where the rubric routes unresolved file access to needs-review.

The worksheet has data-quality problems that are reported, not corrected: five rows pair a route with codes that contradict it, two active times (1.07 s and 1.15 s) are too short to include opening the file, and the tool field gives no version. With 20 cases one decision moves accuracy by five percentage points. The round should not be read as an estimate of expert manual accuracy or labour cost. A second round on 20 unseen cases, with written decision rules that clarify but do not change the rubric, is prepared; because the reviewer saw round-1 feedback, round 2 measures a guided non-specialist and is not independent of round 1.

## Manual baseline, round 2 (guided non-specialist)

The same reviewer completed 20 cases not used in round 1, with [written decision rules](data/MANUAL_SUBSET_GUIDE_R2.md) that clarify the unchanged rubric. The reviewer had seen round-1 feedback, so round 2 measures a guided non-specialist and is not independent of round 1. Tools were recorded as Adobe software and Figma, without versions.

| Measure (20 cases) | Manual, guided | Deterministic | Hybrid |
| --- | --- | --- | --- |
| Correct route | 15/20 | 20/20 | 20/20 |
| Clean files rejected | 0/6 | 0/6 | 0/6 |
| Blocking files passed | 0/9 | 0/9 | 0/9 |
| Finding precision / recall (micro) | 14/20 / 14/16 | 16/16 / 16/16 | 16/16 / 16/16 |
| Effective PPI established (of 17) | 17, mean absolute error 3.1 | 17, exact | 17, exact |
| Median / nearest-rank p95 time | 28.6 s / 61.9 s | 1.9 ms / 5.6 ms | 1.60 s / 2.57 s |

The hybrid asked for clarification on 5 of these cases, at a provider-reported cost of USD 0.0064 for the subset. Round 2 had no unsafe errors: no clean file was rejected and no blocking file was released. Four of the five routing errors applied the written route rule inconsistently to otherwise correct findings: two files with a blocking code were routed to needs-review, and two unreadable or unsupported inputs were routed to fail. The fifth was a fit-placement case where the reviewer was unsure whether fit permits margins (it does) and escalated with a note. The remaining finding errors were an added `inspection:inspection-limit` on the three compressed TIFFs and imprecise inspection codes on the two inputs that could not be opened. All active times were plausible (minimum 15.4 s).

Between rounds, accuracy rose from 6/20 to 15/20 and unsafe errors fell from six to none, mainly through clarified placement and routing rules. Different cases, prior feedback and one reviewer mean this is not a controlled training effect. Neither round estimates expert studio accuracy or labour cost; the automated advantage that holds across both rounds is consistency of rule application and roughly four orders of magnitude lower deterministic latency.

## Evidence integrity and limitations

The original 12-case pilot reproduced apart from timing and run metadata. Its missing PSD ICC label was corrected in an explicit audit, with the raw result preserved. The first expansion exposed eight reference PPI errors, four of which changed routing labels and accounted for its 76/80 agreement. The primary set uses 16 fresh source groups and was frozen before execution. A second deterministic run reproduced the primary fixtures and normalized observations.

The 80 synthetic variants or print requests represent 16 related artwork groups. Labels follow known encodings and print geometry. The set provides no test of perceptual quality or real customer workflows. The deterministic and model-backed timings are local processing measurements without human review time. The hybrid model was measured once across the held-out set, plus the separately archived smoke test. Manual observations cover one non-specialist reviewer on two disjoint 20-case subsets; see the round-1 and round-2 sections above.

## Evidence

- [Frozen dataset](data/held-out-v2.json), [freeze hashes](data/held-out-v2.freeze.json) and [protocol](PHASE2_PROTOCOL.md)
- [Deterministic case observations](results/held-out-v2-deterministic/cases.json), [metrics](results/held-out-v2-deterministic/summary.json) and [run metadata](results/held-out-v2-deterministic/metadata.json)
- [Hybrid case observations](results/held-out-v2-hybrid/cases.json), [paired metrics](results/held-out-v2-hybrid/paired.json), [comparison CSV](results/held-out-v2-hybrid/comparison.csv) and [run metadata](results/held-out-v2-hybrid/metadata.json)
- [Smoke observations](results/held-out-v2-smoke/cases.json), [projection](results/held-out-v2-smoke/projection.json), [provider usage ledger](results/held-out-v2-hybrid/provider-usage.jsonl) and [spend summary](results/held-out-v2-hybrid/usage-and-budget.json)
- [Manual round 1 worksheet](results/manual-subset-r1/worksheet.csv), [matched comparison](results/manual-subset-r1/comparison.json) and [subset freeze](results/manual-subset-r1/freeze.json)
- [Manual round 2 worksheet](results/manual-subset-r2/worksheet.csv), [matched comparison](results/manual-subset-r2/comparison.json) and [subset freeze](results/manual-subset-r2/freeze.json)
- [Pilot label audit](data/PILOT_LABEL_AUDIT.md), [first expansion audit](data/EXPANSION_LABEL_AUDIT.md) and [manual review instructions](data/MANUAL_REVIEW_GUIDE.md)
