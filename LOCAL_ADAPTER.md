# Local engine adapter

The benchmark sources and archived observations support rescoring and chart rendering without engine access. End-to-end engine runs require the private Giclée Club checkout and a local adapter implementing this contract. On the current workstation the adapter is at `.local/giclee-adapter.mjs`, and the research repository ignores that directory.

The adapter uses the preflight implementation pinned to source revision `780fb76db07baa8b3f91c783b0385975b569ea00`. It checks that the relevant production modules match the revision and that the requirements version is `2026-11-16`. Its exported `identity` object contains run-relevant revision metadata and, for live work, the model ID and limits. Do not include secrets or workstation paths in identity metadata.

| Export | Contract |
| --- | --- |
| `ready({ live, policyVersion })` | Validate source, print policy and credential presence when required. |
| `inspect(blob, intent)` | Return `{ findings, print, packet }` or `{ error }` for a typed inspection failure. The findings expose IDs and states, and the assessment exposes the public measurement fields. The packet remains in memory. |
| `investigate(packet)` | Return `{ findings, print, workflow }`. Workflow includes status, typed stop reason, human-review requirement, structured recommendation/question IDs, tool IDs and provider usage when available. |
| `profilePath` | Optional path to the upstream reference ICC file. `PREFLIGHT_ICC` can supply it instead. |

The optional live runner needs a local project-scoped OpenAI API key permitted to call `gpt-6-luna` through the Responses API, an enabled project billing or inference allowance, and HTTPS access from the research process. Set `PREFLIGHT_OPENAI_API_KEY` through an approved local secret store or in the git-ignored research file `.local/live.env`. The local entry point can read that file using `GICLEECLUB_AUTH_ENV_FILE=.local/live.env`. The local adapter deliberately avoids loading project environment files or fetching remote credentials. The source's provider calls and cost estimates remain version-pinned. There is no Vercel dependency for this local path.

At most 76 of the 80 files can reach live inference because four cannot yield an inspection packet. Each investigation uses at most eight model requests and eight tool calls under the engine's 10-second budget. Keep the normal platform quota in force. For this run the local transport shares a USD 5 spend ledger between the smoke and full arms. It reserves USD 0.60 before sending each request, based on the published model context and the engine's 1,024-token output limit with pricing premiums included. It reconciles reported usage and retains reservations for requests without usage. A request that cannot fit the remaining budget is blocked before network transmission. The runner uses one case at a time and accepts `PREFLIGHT_MAX_LIVE_CASES` for an authorized partial run. The reproducibility recipe uses a fresh ignored output directory so live artifacts can be reviewed before any release.

On this workstation, `.local/live-preflight.mjs` verifies access to the pinned model before inference and estimates spend from a three-case smoke run. The estimate includes the smoke and twice the largest observed case cost for each of the 76 eligible full-run cases. The full run requires a projected total below USD 5 or separate approval. The four cases without a metadata packet remain in the benchmark as inference-inapplicable.
