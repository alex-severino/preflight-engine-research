# First expansion label audit

The first 80-case expansion was frozen and run at `e5ce0fc`. Its 76/80 routing agreement and raw findings remain archived. Eight reference values used the wrong side of the square target. The production engine's values agree with independent pixel-to-paper geometry.

| Case IDs | Mode | Original reference | Audited reference | Original route → audited route |
| --- | --- | ---: | ---: | --- |
| H002, H022, H042, H062 | Fit | 310 PPI | 372 PPI | Pass → pass |
| H007, H027, H047, H067 | Fill | 310 PPI | 221.428571 PPI | Pass → fail |

The fit packages set the target's square side using the shorter image axis, so the longer image axis reaches that side and yields 372 PPI. The fill packages set the square side using the longer image axis, so the shorter image axis controls coverage and yields about 221.43 PPI. The four fill reference rows should also contain `resolution:fail` and blocking severity. The discrepancy concerns the analytical reference, with no changes to production thresholds or code.

These corrections were identified after viewing outcomes. The scored primary `held-out-v2` set instead uses new source groups `art-17` through `art-32`, new dimensions and a reproducible independent-reference test. The v2 design uses the long image side to construct clean square fit targets and the short image side to construct clean square fill targets. It was committed before its case outcomes were generated.
