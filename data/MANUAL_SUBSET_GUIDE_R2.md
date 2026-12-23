# Review 20 cases: round 2

These are 20 files you haven't seen before. The page, timer and rubric (`START_HERE.md`) work as they did in round 1. The only additions are the decision rules below. They clarify the rubric and don't change it.

## Workflow

1. Unzip this packet to a new folder outside the research folder. Open `REVIEW.html` from there, and keep the `artwork` folder open in Finder.
2. Enter your tools once, such as `Adobe Photoshop 2026 + sips`.
3. For each case, click **Start** *before* you open the file. Click **Stop** only after you've opened it, checked it and decided. Then enter the route, defects, PPI and any notes, and click **Save and next**.
4. Finish by clicking **Export worksheet** and returning `manual-review-20-round2.csv`.

## What to check in each file

| Check | Where to find it | Code if wrong |
| --- | --- | --- |
| Really a TIFF | `sips -g format FILE`. Ignore the extension. | `format:fail` |
| RGB | Photoshop **Image → Mode** or `sips` `space` | `colour:fail` |
| 8 bits per channel | **Image → Mode** or `sips` `bitsPerSample` | `depth:fail` |
| No extra alpha channel | **Channels** panel or `sips` `hasAlpha` | `extra-channels:fail` |
| Colour profile | **Edit → Assign Profile** or `sips` `profile` | missing: `icc:warn`; corrupt or rejected: `icc:fail` |
| Uncompressed | Preview **Tools → Show Inspector → More Info → TIFF** | `compression:warn` |
| Size and density | See below | `geometry:fail` / `resolution:fail` |

Photoshop silently converts or repairs some of these when it opens a file, for example 16-bit, non-TIFF or bad profiles. Check `sips -g all FILE` in Terminal as well as Photoshop.

## Size and density

Inches = mm ÷ 25.4. PPI on each axis = pixels ÷ inches.

- **exact**: the width PPI and height PPI must be the same, within rounding. If they differ, record `geometry:fail` and leave PPI blank. If they match, that number is the effective PPI. **`geometry:fail` is only about the shape. It has nothing to do with whether the PPI is 300.**
- **fit**: the effective PPI is the *higher* of the two.
- **fill**: the effective PPI is the *lower* of the two.
- After that, if the effective PPI is below 300, record `resolution:fail`. A PPI of 300 or more passes.
- Enter the effective PPI whenever you can calculate it. Leave it blank only for an exact mismatch or a file you can't read.

## Choosing the route

The codes you ticked decide the route:

1. **fail** if any code ends in `:fail`.
2. Otherwise **needs-review** if you ticked a warning (`icc:warn`, `compression:warn`) or an inspection code (`inspection:…`). A broken, truncated or unsupported file is **needs-review**, not fail.
3. Otherwise **pass**. A pass has no codes.

Before you click **Save and next**, check that the route and the codes agree.
