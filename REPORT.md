# Preflight Lab pilot results

The deterministic engine matched **12 of 12 expected routing decisions** on a small synthetic development set. Effective PPI matched the reference on **all 9 cases with a numeric reference**, with zero mean absolute error. The engine did not treat an embedded 600 PPI tag as print resolution. The file in that case yielded 150 effective PPI at the requested size.

| Reference decision | Lab pass | Lab fail | Lab needs review |
| --- | ---: | ---: | ---: |
| Pass | 2 | 0 | 0 |
| Fail | 0 | 7 | 0 |
| Needs review | 0 | 0 | 3 |

Nine cases received an automated pass or fail and three were routed to review. The reviewed cases were a missing ICC profile, a truncated TIFF and unsupported input. No case labelled fail received an automated pass, and neither of the two pass-labelled cases was rejected. These are pilot counts. The pass label covers the scoped automated criteria and carries no studio approval.

The ICC label had one true positive and one extra finding, giving 50% precision against the frozen labels. The PSD fixture carries no ICC profile, so its raw output reports a legitimate ICC warning alongside the expected format failure. The expected labels omitted that secondary warning. The recorded run preserves the original labels and discrepancy. Future manifests should enumerate secondary findings before scoring.

Local inspection and scoring took **0.86 ms median** and **6.49 ms at the nearest-rank p95** in this run. With 12 cases, p95 is the slowest observed case. These measurements cover small in-memory fixtures. They provide no estimate of browser, production or reviewer time.

![Latency in milliseconds for each of the 12 cases](results/pilot-v1/latency.svg)

The production investigation loop also completed its existing synthetic example with a scripted model. It executed effective-PPI calculation, export-issue checks and compatible-size search and retained mandatory human review. This was a separate smoke check. It made zero live model requests, and no timed manual baseline was run. The pilot therefore establishes behavior on measurable cases and leaves hybrid benefit, live cost and residual human effort open.

The small set reuses fixture families and lacks real artwork. Its ground truth comes from fixture construction, with no independent studio review. See the [case observations](results/pilot-v1/cases.json), [per-defect counts](results/pilot-v1/summary.json), [run metadata](results/pilot-v1/metadata.json) and [simulated investigation trace](results/pilot-v1/agent-smoke.json).
