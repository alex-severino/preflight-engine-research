# Pilot protocol

## Research question

Can the current Giclée Club engine reliably identify measurable print-preparation issues, and what additional value could the metadata-based investigation offer over deterministic checks and a timed manual workflow? This pilot exercises deterministic checks and verifies that the existing investigation loop can execute tools with a simulated model.

## Engine audit

| Production modules under `src/lib/preflight/` | Role |
| --- | --- |
| `inspect.ts`, `binary.ts`, `tiff.ts`, `psd.ts`, `raster.ts`, `icc.ts` | Bounded local byte reads and file metadata. Recognises TIFF, PSD/PSB, JPEG, PNG, WebP, GIF and BMP. Compressed pixel data remains undecoded. |
| `checks.ts`, `requirements.ts` | Deterministic file findings against studio policy, including format, colour mode, bit depth, ICC, layer/path/mask evidence, channels, compression and page count. |
| `intent.ts`, `geometry.ts` | Computes exact, fit and fill geometry, including effective PPI, crop and margins. The production target is 300 PPI with nearest-whole-pixel tolerance. Embedded PPI is a separate metadata finding. |
| `packet.ts`, `agent.ts`, `agent-tools.ts`, `provider.ts`, `server.ts` | Consent-gated metadata packet, bounded investigation, deterministic tool execution and a GPT-6 Luna provider adapter restricted to a protected preview. The model can select tools and recommendations. The engine computes figures and findings. |
| `report.ts`, `pdf.ts` | Studio review request and PDF rendering. The studio retains final approval. |

The engine has no computer-vision inspection. Sharpness, compression artefacts visible in the image, colour accuracy, upscaling and content inside the print safe area require a different source of evidence. Metadata can establish declared compression and whether byte ranges are readable, with format-specific limits.

The upstream suite passed 187 tests, including TIFF/PSD and raster inspection, ICC and geometry, agent/tool flow, provider transport mocks, handoff and PDF behavior. Its eight offline agent scenarios use fake models. The Vivian retrieval, claim verification and agentic orchestration labs use versioned datasets, recorded observations, explicit offline/live distinctions and limitations. This pilot follows those conventions at a smaller scale.

## Cases and scoring

The 12 cases are a development pilot. Each declares its expected finding IDs, routing decision and effective PPI in the manifest. Labels come from the synthetic construction and physical dimensions. Most cases share one source group, so future held-out cases should use new source groups. Pixels are zero-filled and carry no meaningful visual ground truth. The ICC profile is read from the existing public reference fixture in the source checkout.

The runner calls `inspectFile`, `evaluateMetadata` and `assessIntent` in process. It preserves the full findings in the case output and applies this lab rubric for routing.

- **Fail** means a format, bit-depth or alpha-channel failure, an invalid ICC finding, insufficient resolution, or an exact aspect-ratio mismatch.
- **Needs review** means an ICC warning without a scored failure, or a typed inspection error. Unexpected execution errors fail the run.
- **Pass** means the scoped automated checks found no issue to route. Studio approval still requires a human.

The protocol scores these selected criteria. Production also reports colour, compression and other observations, which are preserved in the raw output for this pilot. For exact mode, the expected effective PPI is absent when the aspect ratio cannot match. Fit uses the higher of the two candidate axis densities and fill uses the lower. The 300 × 240 pixel example at 25.4 mm square therefore yields 300 PPI when fit and 240 PPI when filled.

Decision agreement, review routing, per-defect counts and available PPI errors are reported separately. Review is its own outcome and never counts as a resolved automatic pass or fail. Timings are one in-process observation per case and exclude fixture creation, writing artifacts and any human review. The p95 uses nearest rank, which is the maximum for 12 cases.

## Follow-on evaluation

| Arm | Status | Required evidence |
| --- | --- | --- |
| Manual | Pending | Studio-approved rubric, independent ground truth where practical, and blinded, timed human reviews on the same held-out cases. |
| Deterministic | Development pilot executed | Studio-confirmed scoring and escalation policy, broader representative synthetic or licensed artwork, and frozen held-out groups. |
| Hybrid | Simulation smoke check executed | Authorization for a fresh paid run through the protected workflow, plus actual model outputs, usage and latency. Compare recommendation quality, correct escalation and operator time. |
| Perceptual defects | Outside current engine scope | Human visual labels or a separately scoped computer-vision system. |

Before a confirmatory run, agree with Alex which findings should block export, which should escalate, how secondary findings should be labelled, and how to handle atypical TIFF/PSD structure and ICC profiles. Record studio-approved cases and reviewer identities or roles locally. The pilot can be extended in roughly one engineering day once the case and policy inputs are available. Human assessment time and review of live-model use depend on reviewer availability and approved scope.
