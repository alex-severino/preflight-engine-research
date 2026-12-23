# Preflight Lab phase 2 technical report

The existing deterministic and GPT-6 Luna-assisted Giclée Club workflows produced **the same objective decisions on all 80 frozen synthetic cases**, including the four files that could not enter model inference. The hybrid made guidance available, asked for more information on 22 cases, and added about **1.92 seconds to median processing time**. In a timed blinded review of 20 unseen cases, a studio specialist reached the same file findings as both automated arms on all 20. Under the studio's own routing policy, confirmed afterwards, the specialist's routes agreed on 19 of 20 and the engine's findings on 80 of 80; the engine's current routing configuration agrees on 72 of 80.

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

## Manual baseline (studio specialist)

One studio specialist completed two disjoint blinded 20-case subsets ([protocol](MANUAL_SUBSET_PROTOCOL.md)) in their normal desktop tools. Both automated arms are scored on the same files and print requests. "Route agreement" below means agreement with the research rubric's routing policy. That policy was written for this benchmark and was not set by the studio, so a disagreement is not necessarily an error.

| Measure (20 cases each) | Specialist R1 | Specialist R2 | Deterministic (R2) | Hybrid (R2) |
| --- | --- | --- | --- | --- |
| Findings matching the reference (case level)¹ | 10/20 | **20/20** | 20/20 | 20/20 |
| Effective PPI established (of 17) | 9, MAE 25.7 | 17, MAE 3.1 | 17, exact | 17, exact |
| Route agreement with research rubric | 6/20 | 15/20 | 20/20 | 20/20 |
| Clean files rejected / blocking files released | 4 / 2 | 0 / 0 | 0 / 0 | 0 / 0 |
| Median / nearest-rank p95 time | 24.7 s / 68.0 s | 28.6 s / 61.9 s | 1.9 ms / 5.6 ms | 1.60 s / 2.57 s |

¹ Ignores the choice between inspection sub-codes for unopenable files and the extra `inspection:inspection-limit` code. Strict code-level micro precision/recall was 11/26 and 11/16 in R1, and 14/20 and 14/16 in R2. The automated arms were 16/16 in both. The R1 automated arms were also 20/20 on routes and findings.

**Round 1** was the specialist's first use of the research rubric's terminology. Most disagreements came from that terminology rather than from file assessment: `geometry:fail` was recorded on 8 cases and matched the reference once, consistent with reading `exact` placement as a PPI target rather than an aspect-ratio requirement. Bit depth, non-TIFF format and the invalid ICC profile were not recorded, consistent with Photoshop converting or accepting those files on open. Five rows pair a route with codes that the rubric routes differently, and two active times (1.07 s and 1.15 s) are too short to include opening the file. These are reported, not corrected.

**Round 2** used 20 unseen cases, with [written decision rules](data/MANUAL_SUBSET_GUIDE_R2.md) that clarify the rubric's terminology. The specialist had seen round-1 feedback, so the rounds are not independent. The specialist identified every reference finding and released no blocking file. All five route disagreements are studio-policy judgements, not missed findings:

- 16-bit and single-extra-alpha files were sent to studio review. The rubric rejects them, but a studio can correct both in-house.
- Two inputs that could not be opened were rejected. The rubric routes them to review.
- One fit-placement case was escalated with a note, because the reviewer was unsure whether fit permits margins.

Under the specialist's policy, the automated arms would disagree on the same cases, so route agreement measures conformance to a policy, not correctness. A studio-defined routing policy, applied equally to all three arms, would make the comparison symmetrical.

The robust findings across both rounds:
- **Detection:** the specialist and the automated arms reached the same file findings in round 2.
- **Consistency:** the automated arms apply a routing policy identically every time.
- **Speed:** deterministic inspection is about four orders of magnitude faster per file.
- **Hybrid clarifications:** the hybrid asked for clarification on 5 round-2 cases, at a provider-reported cost of USD 0.0064 for the subset.

This is one reviewer on synthetic fixtures. It does not estimate labour savings. Tools were recorded without versions.

## Studio routing policy

After both rounds, the specialist confirmed the studio's routing policy (`studio-routing-v1`, [rule](scripts/phase2/studio-policy.mjs)):
- **Fail:** wrong format, non-RGB, corrupt profile, insufficient density, exact-shape mismatch, an extra alpha channel combined with a missing profile, and any file that cannot be opened (returned to the customer).
- **Studio review:** fixable 16-bit or single-extra-alpha files, a missing profile alone, and compressed TIFFs.
- **Placement:** fit permits margins.

Reference routes are derived from the unchanged frozen findings under this policy. The policy was set after the specialist had seen their own results, so it is a post-hoc secondary analysis; the research-rubric scores above remain the primary result.

| Route agreement under studio policy | Specialist (as recorded) | Engine as currently configured | Engine findings with studio policy applied |
| --- | --- | --- | --- |
| Round 1 subset (20) | 8/20 | 16/20 | 20/20 |
| Round 2 subset (20) | **19/20** | 16/20 | 20/20 |
| Full benchmark (80) | n/a | 72/80 | 80/80 |

Deterministic and hybrid results are identical in every cell. Under the studio's own policy, the specialist's round-2 routes agree on 19 of 20; the one difference is the fit case escalated with a note. The engine as currently configured differs on eight of 80 cases, all conservative: it rejects fixable 16-bit and alpha files and sends unopenable files to review. It released no blocking file and rejected no clean file. Because its findings were complete, applying the studio policy to them agrees on 80 of 80. Adopting the studio policy is therefore a routing-configuration change, not a detection change.

## Evidence integrity and limitations

The original 12-case pilot reproduced apart from timing and run metadata. Its missing PSD ICC label was corrected in an explicit audit, with the raw result preserved. The first expansion exposed eight reference PPI errors, four of which changed routing labels and accounted for its 76/80 agreement. The primary set uses 16 fresh source groups and was frozen before execution. A second deterministic run reproduced the primary fixtures and normalized observations.

The 80 synthetic variants or print requests represent 16 related artwork groups. Labels follow known encodings and print geometry. The set provides no test of perceptual quality or real customer workflows. The deterministic and model-backed timings are local processing measurements without human review time. The hybrid model was measured once across the held-out set, plus the separately archived smoke test. Manual observations cover one studio specialist on two disjoint 20-case subsets; see the manual baseline section above.

## Evidence

- [Frozen dataset](data/held-out-v2.json), [freeze hashes](data/held-out-v2.freeze.json) and [protocol](PHASE2_PROTOCOL.md)
- [Deterministic case observations](results/held-out-v2-deterministic/cases.json), [metrics](results/held-out-v2-deterministic/summary.json) and [run metadata](results/held-out-v2-deterministic/metadata.json)
- [Hybrid case observations](results/held-out-v2-hybrid/cases.json), [paired metrics](results/held-out-v2-hybrid/paired.json), [comparison CSV](results/held-out-v2-hybrid/comparison.csv) and [run metadata](results/held-out-v2-hybrid/metadata.json)
- [Smoke observations](results/held-out-v2-smoke/cases.json), [projection](results/held-out-v2-smoke/projection.json), [provider usage ledger](results/held-out-v2-hybrid/provider-usage.jsonl) and [spend summary](results/held-out-v2-hybrid/usage-and-budget.json)
- [Manual round 1 worksheet](results/manual-subset-r1/worksheet.csv), [matched comparison](results/manual-subset-r1/comparison.json) and [subset freeze](results/manual-subset-r1/freeze.json)
- [Manual round 2 worksheet](results/manual-subset-r2/worksheet.csv), [matched comparison](results/manual-subset-r2/comparison.json) and [subset freeze](results/manual-subset-r2/freeze.json)
- [Studio routing policy rescoring](results/studio-policy/summary.json) and per-case manual observations ([round 1](results/manual-subset-r1/observations.json), [round 2](results/manual-subset-r2/observations.json))
- [Pilot label audit](data/PILOT_LABEL_AUDIT.md), [first expansion audit](data/EXPANSION_LABEL_AUDIT.md) and [manual review instructions](data/MANUAL_REVIEW_GUIDE.md)
