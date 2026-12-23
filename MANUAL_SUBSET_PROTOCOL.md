# Manual subset protocol

The manual baseline uses 20 cases from the existing frozen 80-case synthetic benchmark. Selection reads the manifest's construction categories and source groups without consulting automated outcomes. It covers valid files, distinct blocking defects, a compound defect, and metadata or inspection cases requiring review. Quotas and the selection seed are versioned in the sampling script. For each category the sampler prioritises underrepresented source groups, then uses a fixed seeded tie-break. A separate random assignment order is frozen locally, together with the alias key and the hashes of both 80-case automated archives. Keep the selection details and comparison outputs away from the reviewer until the worksheet is submitted.

The same exact file bytes and print intent are used in all arms. A case starts immediately before opening the file in the reviewer's normal desktop tool. Time includes active inspection, calculation and fallback tools. Pause for interruptions and stop at the routing decision. Enter the worksheet after stopping. The local review page records elapsed active time with a monotonic clock. It stores each saved row on the same browser when available, exports the original worksheet schema, and has no network dependencies. A stopwatch and the supplied CSV provide a fallback. Resuming a saved case for a transcription correction preserves its recorded time.

## Matched comparison

Score the submitted manual observations against the frozen reference with the existing rubric. Use the same completed rows from both automated archives. Compare three-way accuracy and confusion counts, micro and per-defect precision/recall/F1, objective escalation, effective PPI and timing with explicit denominators. Hybrid cases that could not start inference are included as local inspection fallbacks in the end-to-end comparison and counted separately. Clarifications, stops, and mandatory studio review remain distinct from objective routing. If a worksheet is incomplete, label the comparison partial and limit every paired metric to the same submitted cases.

The manual result is a deliberately stratified sample of 20/80. Source groups can contribute multiple versions. One reviewer on synthetic fixtures limits generalisation, and the strata mix does not estimate customer prevalence. One decision changes overall manual accuracy by five percentage points when all 20 cases are complete. On a 20-case sample, nearest-rank p95 is the second-slowest observation. Manual active time includes normal desktop-tool work, while the archived automated timing covers in-process work. Report these together with their different boundaries. The comparison cannot establish labour savings, customer outcomes or perceptual print quality.

The full 80-case deterministic and hybrid results remain the automated benchmark. To score the blinded submission on this workstation, use the local key and freeze record.

```sh
node scripts/phase2/manual-subset.mjs score .local/submitted-manual-review-20.csv \
  .local/manual-20-private/key.json .local/manual-20-private/freeze.json \
  .local/manual-20-private/comparison.json
```

## Round 2

Round 1 showed that the rubric's terminology for placement and routing needed clarification. Round 2 samples 20 cases from the 60 not used in round 1 (`prepare ... PREVIOUS_FREEZE`), with seed `preflight-manual20-v2`, aliases `N001`–`N020` and a fresh assignment order. Both isolated missing-profile cases were in round 1, so that review slot is filled by two further compressed TIFFs, preserving the 6 pass / 9 fail / 5 needs-review mix; round 2 therefore has no case whose only finding is a missing profile. The packet adds [written decision rules](data/MANUAL_SUBSET_GUIDE_R2.md) that clarify the unchanged rubric and exports `manual-review-20-round2.csv`. Score it with the round-2 key and freeze in `.local/manual-20-r2-private/`.
