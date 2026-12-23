# Preflight Lab phase 2 technical report

## Result

The existing deterministic Giclée Club engine matched **80/80** objective routing labels on the fresh synthetic set. It matched **62/62** annotated findings with **0 false positives**. Ten cases required a studio-review route. Final studio approval applies to all real artwork, independently of these lab routes.

| Measure | Deterministic validation | Live hybrid | Blinded manual |
| --- | ---: | --- | --- |
| Evaluated cases | 80 | 0 | 0 completed, 80 assigned |
| Route accuracy | 80/80 (100%) | Pending local model access | Pending review |
| Micro precision / recall / F1 | 100% / 100% / 100% | Pending | Pending |
| Resolved automated coverage | 70/80 (87.5%) | Pending | Pending |
| Errors among resolved cases | 0/70 | Pending | Pending |
| Objective review routing | 10/80 (12.5%) | Pending | Pending |
| Blocking cases routed to pass | 0/38 | Pending | Pending |
| Clean false rejections | 0/32 | Pending | Pending |
| Numeric effective-PPI matches | 72/72 to floating-point precision | Pending | Pending |
| Local processing p50 / p95 | 1.91 ms / 5.64 ms | Pending | Pending |
| Model API cost | No model calls | Unmeasured | No model calls in protocol |

The resolution and geometry controls included eight 300 PPI threshold cases, misleading embedded density, fit and fill, and exact aspect-ratio mismatch. The ten review routes comprised four compressed TIFFs, two TIFFs with a missing ICC profile, two truncated TIFFs and two unsupported PPM files. Those last four cannot produce metadata packets for hybrid inference. The remaining review warnings on cases with blocking issues were separately scored as secondary findings.

![Deterministic confusion matrix](results/held-out-v2-deterministic/figures/confusion.svg)

![Deterministic latency by band](results/held-out-v2-deterministic/figures/latency.svg)

Latency covers one local in-memory execution per case with Node.js 26.7.0 on macOS x64. The engine used policy `2026-11-16` and the pinned production revision. Total model requests were zero. Cost and end-to-end manual effort need live usage and timed manual observations.

## Evidence integrity

The original 12-case pilot reproduced, excluding variable timing and run metadata. Its missing PSD ICC label was corrected in an explicit audit, with the raw result preserved. The first expansion separately exposed eight reference PPI errors. Four of those errors changed a routing label and accounted for the first expansion's 76/80 agreement. This was an issue in case construction, with the reported engine output consistent with physical geometry. The primary set used 16 fresh source groups and independent reference tests, and was frozen before execution.

The benchmark contains 80 variants or print requests from 16 original procedural source groups. Labels follow known encodings and physical print geometry. Related variants share sources, and the source groups contain no real artwork, perceptual labels or independently adjudicated studio judgement. The perfect agreement is the result for the selected deterministic policy and this corpus. It provides no estimate of general defect detection or operational adoption. The charts, raw observations, summary, configuration and metrics are regenerable from archived data. The private production engine is required for fresh end-to-end runs.

## Hybrid and manual status

The local live command stopped at credential validation before making a network request. The checkout and shell had no configured local key. A git-ignored `.local/live.env` template is ready for the project's `PREFLIGHT_OPENAI_API_KEY`. Once the key is configured, the run will verify model access, execute a three-case smoke test and project the cost of the full run from provider-reported usage. The full run requires a projected total below USD 5 or separate approval. The hybrid comparison is designed to report objective agreement alongside tool completion, clarifications, actual guidance, token and USD usage estimates and the upstream human-review requirement. It cannot establish incremental value without actual model observations.

The randomized manual packet is ready with 80 artwork files, print requests and a worksheet. It carries no benchmark labels, automated predictions or alias-to-case mapping. The manual worksheet supplies active duration, routing, defects, effective PPI and tools. Timed manual review and later hybrid-escalation time are necessary to measure total human effort.

## Evidence

- [Frozen dataset](data/held-out-v2.json), [freeze hashes](data/held-out-v2.freeze.json) and [protocol](PHASE2_PROTOCOL.md)
- [Case observations](results/held-out-v2-deterministic/cases.json), [metrics](results/held-out-v2-deterministic/summary.json), [per-defect CSV](results/held-out-v2-deterministic/defects.csv) and [run metadata](results/held-out-v2-deterministic/metadata.json)
- [Pilot label audit](data/PILOT_LABEL_AUDIT.md) and [first expansion audit](data/EXPANSION_LABEL_AUDIT.md)
- [Local adapter contract](LOCAL_ADAPTER.md) and [manual review instructions](data/MANUAL_REVIEW_GUIDE.md)
