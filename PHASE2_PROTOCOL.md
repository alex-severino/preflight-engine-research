# Phase 2 protocol

## Scope and freeze

Compare the existing Giclée Club deterministic print checks with the existing live AI-assisted investigation on the same synthetic artwork files and print requests. The 12-case pilot is development evidence. The 80-case held-out set uses 16 new procedurally generated source groups, with five requests or variants per group. None uses pilot bytes. The first frozen expansion exposed a reference design error in fit and fill geometry. Its archive and annotation audit are separate from the primary `held-out-v2` set, which uses 16 fresh artwork groups. The primary design, labels, engine revision, scoring and run order are fixed before its first execution. The freeze records hashes. Analytical labels use recipe parameters and geometry. Independent studio confirmation and manual timing are separate tasks.

The scoped labels cover TIFF delivery format, RGB colour, 8-bit depth, extra alpha channels, ICC status, compression, exact aspect ratio, effective PPI and typed inspection errors. Expected pass cases include exact, fit, fill and exactly 300 PPI. Low-density cases include deliberately misleading embedded PPI. Multiple findings are labelled independently. Defects such as blur and sharpness, colour rendition and visual safe area require decoded artwork or studio judgement and sit outside the scope of this engine.

## Shared observation and decision rubric

- **Fail.** One or more scoped blocking findings. These are a non-TIFF format where metadata was readable, a non-RGB colour mode, wrong depth, extra channels, invalid ICC, wrong exact aspect ratio or insufficient PPI.
- **Needs review.** A scoped ICC or compression warning without a blocking finding, or a typed file-inspection error.
- **Pass.** The scoped automated criteria permit the next processing step. Both upstream workflows leave final print approval to the studio.
- **Unknown.** Preserve unchecked source observations in the evidence without inventing a positive defect. Embedded PPI is advisory. Some raster readers return only header observations.

Reference effective PPI uses independently specified physical dimensions. Exact accepts matching ratios under the engine's whole-pixel tolerance. Fit uses the density of the axis that first meets the paper edge. Fill uses the axis that fills the paper. A geometry mismatch in exact mode has no numeric effective PPI. The only pass/fail density boundary in this set is exactly 300 PPI.

## Comparison and execution

**Deterministic.** The adapter calls the production metadata inspector, file rules and geometry locally. The runner scores the allowlisted IDs plus geometry. Local timing includes the adapter's metadata-packet preparation, which is also part of the hybrid path. It excludes file synthesis, Blob disk loading, browser rendering and human work.

**Hybrid.** A local-only adapter calls the same production agent and provider with the production metadata packet. No image bytes, filenames, customer data, notes, or truth labels are sent. The research harness calls the existing provider integration directly in a research process. The website preview/production configuration is untouched. The engine provides the scored findings and calculations in both arms. The model selects tools and recommendations. A stopped or clarifying workflow is recorded as such and its deterministic findings remain scoreable. Compare both the shared objective findings and the hybrid-specific guidance/completion layer. A genuinely incorrect objective finding remains incorrect regardless of agent completion. Report on the matched executed subset as well as the deterministic full set. The four typed inspection failures cannot produce a packet and are recorded separately as inapplicable to inference.

Guidance is scored separately for predeclared opportunities. `placement` for exact geometry conflicts. `confirm-profile` for an ICC warning. `export-tiff` for blocking file/configuration findings or compression. More than one recommendation can be useful per case. Guidance is a secondary rubric and requires studio judgement before drawing a product conclusion. Always report upstream mandatory studio review separately from objective routing and model asking for information.

The live arm uses one in-flight case at a time. It stops on authentication, provider quota or model rejection. A predeclared run limit, if used, takes the first eligible cases in a fixed hash order. Usage and estimates come from the engine provider's telemetry and pinned base-rate assumptions. Complete usage is required to compute mean cost for all attempted cases. Partial usage and stopped calls may prevent billing reconciliation. Timed manual review is required before estimating human labour.

**Manual.** An opaque, randomized packet contains the same bytes and print requests. The reviewer works with their normal metadata tools and records active time, route and defect IDs before viewing labels or automated output. Independent adjudication is preferable for future subjective labels. Paired manual statistics require matching packet assignment and a completed observation for each included case.

## Endpoints

Report three-way accuracy, confusion counts, resolved coverage and error, review routing, clean false rejection, blocking cases routed to pass, micro and per-defect precision/recall/F1, PPI error and time p50/p95. Each value carries its case or defect denominator. Paired deltas use the same cases. For hybrid report terminal status, human-review requirement, actionable guidance, provider request count, tokens and estimated USD by denominator. Manual active time stays distinct from in-process automated wall-clock time.

The corpus is a controlled synthetic benchmark. Five related variants/requests share each artwork group. Case counts are valid for this corpus. Future inferential intervals should resample by source group. This run provides no evidence of real-world customer adoption, print approval, cost savings or perceptual defect detection.
