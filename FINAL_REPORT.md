# Preflight Evaluation Lab: final report

**Question.** Can an automated preflight engine route fine-art print files as reliably as a studio specialist, and what does adding a live LLM to that workflow actually buy?

**Answer.** Yes, on this benchmark. The deterministic Giclée Club engine found every planted defect in 80 frozen test files and calculated effective resolution exactly on all 72 files where it applies. It made no false findings, and it took a median of 1.9 ms per file. A studio specialist, reviewing blind, reached the same findings on all 20 unseen files, at a median of 28.6 s per file. A live GPT-6 Luna hybrid matched every objective decision, added guidance and clarifying questions, and cost USD 0.035 for the entire run.

**Decision.** Keep deterministic code as the decision-maker and use the model for guidance and clarification, not for verdicts. Adopt the studio's routing policy as a configuration change: detection already agrees on 80 of 80 files.

## Headline results

| Measure | Deterministic engine | Live AI hybrid | Studio specialist (blind, 20 files) |
| --- | ---: | ---: | ---: |
| Routing decisions vs frozen reference | **80/80** | **80/80** | 15/20 |
| Planted defects found (recall) | **62/62** | **62/62** | **20/20 files**² |
| False findings | **0** | **0** | n/a |
| Effective PPI exact | **72/72** | **72/72** | 17/17, mean error 3 PPI |
| Routing under the studio's own policy | **80/80**¹ | **80/80**¹ | **19/20** |
| Median time per file | **1.9 ms** | 1.9 s | 28.6 s |
| Model cost | none | **USD 0.035** for 206 requests | none |

² Same findings as the reference on every file; for the two unopenable files the specialist chose a different inspection sub-code.

¹ The studio policy applied to the engine's findings. The engine as currently configured agrees on 72 of 80; all eight differences are conservative (see [Studio policy](#studio-policy)).

![Paired objective metrics](results/held-out-v2-hybrid/figures/paired-objective.svg)

## What was built

- **Benchmark.** 80 synthetic print files across 16 original artwork groups, covering 4 clean placements and 16 defect types. The defect types include wrong format, CMYK and greyscale, 16-bit, extra alpha channels, missing and corrupt ICC profiles, compression, aspect-ratio mismatch, low effective resolution (including files *tagged* 600 PPI that print at 150), truncated files and unsupported formats. Every file has a frozen SHA-256 hash and a reference label. The manifest was frozen before any engine run.
- **Three arms on identical bytes.**
  1. The production deterministic engine, pinned at a fixed source revision.
  2. The same engine with the production GPT-6 Luna investigation agent, run live with a USD 5 hard spending stop.
  3. A blinded, timed manual review by a studio specialist, using a purpose-built local review page with a monotonic timer.
- **Metrics.** Three-way routing accuracy with confusion matrices; per-defect and micro precision, recall and F1; effective-PPI agreement; p50/p95 latency; escalation and clarification rates; provider-reported token cost.

## Findings

### 1. Deterministic detection is complete and fast
The engine matched 62/62 labelled findings with zero false positives. It routed 80/80 files correctly: 32 pass, 38 fail and 10 studio review. Median processing was 1.94 ms, p95 6.76 ms. A second independent run reproduced all 80 fixture hashes and observations.

### 2. The LLM adds guidance, not accuracy
The hybrid produced the same objective decision on every file. Its value was in the conversation:
- **Guidance:** it returned 31 of 38 pre-declared guidance actions, including 12/12 colour-profile confirmations and 4/4 placement questions.
- **Clarification:** it asked for more information on 22 of 76 eligible files, mostly about colour-profile workflow.
- **Invalid output:** one invalid model response was caught and fell back safely to the deterministic findings.
- **Cost:** about USD 0.00045 per file, with a median latency cost of 1.9 s.

![Paired processing latency and hybrid outcomes](results/held-out-v2-hybrid/figures/paired-latency.svg)

### 3. A specialist finds the same problems, about 15,000× more slowly
On 20 unseen, stratified files, the blinded specialist identified every reference finding and released no faulty file. Median time was 28.6 s per file, against 1.9 ms for the engine. The five routing differences were studio-policy judgements, not missed defects:
- **Fixable files:** 16-bit and single-alpha files were sent to in-house correction rather than rejected.
- **Unopenable files:** these were returned to the customer rather than reviewed.

### <a id="studio-policy"></a>4. Policy is a configuration problem, not a detection problem
The specialist's routing rules were recorded as a versioned policy, `studio-routing-v1`.

| Route agreement under the studio policy | Result |
| --- | ---: |
| Specialist, as recorded | 19/20 |
| Engine findings with the policy applied | 80/80 |
| Engine as currently configured | 72/80, all eight conservative |

The engine's eight differences are conservative: it rejects files the studio would fix, and it reviews files the studio would return. It never passed a faulty file or rejected a clean one. Moving production to the studio's policy changes routing configuration only.

## Rigour

- **Label audits caught reference errors, not engine errors.**
  - The pilot's labels missed an ICC warning that the engine correctly raised.
  - The first expansion exposed eight reference PPI errors. The primary benchmark was then rebuilt on fresh artwork groups and frozen before execution.
  - Both audits are preserved.
- **Blinding.** The reviewer saw only opaque IDs, artwork and print requests. Assignment keys and archive hashes were frozen before review and checked at scoring.
- **Calibration round.** The first manual round (6/20 on routes) showed the rubric's placement and routing terms were ambiguous; for example, "exact" was read as a PPI target. Clarified decision rules raised agreement to 15/20 on unseen files, and to 19/20 under the studio's own policy. Both rounds are reported.
- **Cost control.** A three-case smoke test projected the full cost first, at USD 0.064 against a USD 5 stop. Every request was metered against a shared ledger.

## Scope

The files are synthetic and the manual baseline is one specialist on 20-case samples, so the results establish detection and routing accuracy on known defect types, not customer prevalence or perceptual print quality. Labour savings follow from the timing difference but were not measured in production. The specialist's routing policy was confirmed after review and is reported as a secondary analysis next to the frozen reference.

## Evidence

- [Full technical report](PHASE2_REPORT.md) · [frozen protocol](PHASE2_PROTOCOL.md) · [manual protocol](MANUAL_SUBSET_PROTOCOL.md)
- [Frozen dataset](data/held-out-v2.json) · [freeze hashes](data/held-out-v2.freeze.json)
- [Deterministic results](results/held-out-v2-deterministic/) · [hybrid results](results/held-out-v2-hybrid/) · [usage and spending](results/held-out-v2-hybrid/usage-and-budget.json)
- [Manual round 1](results/manual-subset-r1/) · [manual round 2](results/manual-subset-r2/) · [studio policy rescoring](results/studio-policy/summary.json)
- [Pilot report](REPORT.md) · [label audits](data/PILOT_LABEL_AUDIT.md)
