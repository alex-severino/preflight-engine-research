# Blinded studio review

Work through `worksheet.csv` in row order. The artwork files use the same opaque IDs. Open them in the desktop tools you normally use for manual studio intake. Keep the automated checker, label manifest and research outputs closed until the worksheet is complete.

1. Start a timer just before opening each file. Inspect it against the listed print size in millimetres and placement mode. Include all active inspection and calculation time. Pause for interruptions and stop once you reach a decision.
2. Fill in `decision`, `defects`, `effective_ppi` when established, `active_seconds` and `tool`. Use `notes` for uncertainties, tools that could not open a file or an issue outside the scored scope. Keep the assigned columns intact.
3. Save the worksheet as UTF-8 CSV. Sessions can be split into blocks. If a row is unfinished, leave all its response fields blank. Return only the completed worksheet.

## Studio rubric

Use `fail` if a blocking file or geometry issue is established. Use `needs-review` for unresolved file access, profiles or compression when no blocking issue is established. Use `pass` if this scoped screening reveals no issue. Final approval and aesthetic preference are outside this worksheet.

The target is an uncompressed RGB, 8-bit TIFF with no extra alpha channels and a suitable sRGB or Adobe RGB (1998) profile. Report missing or unrecognised profile as a warning and an explicitly invalid profile as a failure. Use the file pixel dimensions and target print dimensions for effective PPI. For exact placement, both ratios must agree to the nearest-pixel tolerance, with a target of 300 PPI. For fit, preserve the whole art and permit margins. For fill, cover the paper and allow crop. A metadata DPI tag alone does not establish effective PPI. Leave `effective_ppi` blank if there is no meaningful value or the file cannot be inspected.

Enter all observed in-scope findings, joined by a pipe character, or leave the defects cell empty when you established none. Use the following codes.

| Finding | Code |
| --- | --- |
| Identified file is not TIFF | `format:fail` |
| Non-RGB colour mode | `colour:fail` |
| Sample depth differs from 8 bit | `depth:fail` |
| Extra alpha channels | `extra-channels:fail` |
| Explicitly invalid ICC payload | `icc:fail` |
| Missing or unrecognised ICC profile | `icc:warn` |
| Compressed TIFF | `compression:warn` |
| Exact aspect-ratio mismatch | `geometry:fail` |
| Insufficient effective density | `resolution:fail` |
| Invalid or truncated file | `inspection:invalid-file` |
| Unsupported input for studio metadata triage | `inspection:unsupported-format` |
| Inspection exceeded a limit | `inspection:inspection-limit` |
| Input unreadable for an undetermined reason | `inspection:unreadable-file` |

If your tool reports only a generic failure, record the cause you can actually establish and explain the ambiguity in notes. Record the combination of tools and versions when practical. Tell the researcher whether this matches your everyday manual workflow and record deviations in notes.
