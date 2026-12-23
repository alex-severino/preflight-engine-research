const profile = {
  source: "https://registry.color.org/rgb-registry/profiles/sRGB2014.icc",
  sha256: "384b832de3412066743b52a75ee906b6fb9fb8d9e09e936fc2c43223815c6e0a",
};

const files = [
  ["missing-profile", { profile: "missing" }, ["icc:warn"]],
  ["alpha-tiff", { channels: 4 }, ["extra-channels:fail"]],
  ["sixteen-bit", { bits: 16 }, ["depth:fail"]],
  ["png-export", { format: "png" }, ["format:fail"]],
  ["greyscale-tiff", { channels: 1, profile: "missing" }, ["colour:fail", "icc:warn"]],
  ["invalid-profile", { profile: "invalid" }, ["icc:fail"]],
  ["truncated-tiff", { truncated: true }, ["inspection:invalid-file"]],
  ["unsupported-ppm", { format: "ppm" }, ["inspection:unsupported-format"]],
];
const mixed = [
  ["png-low-density", { format: "png" }, ["format:fail", "resolution:fail"], 250],
  ["missing-profile-low-density", { profile: "missing" }, ["icc:warn", "resolution:fail"], 235],
  ["alpha-missing-profile", { channels: 4, profile: "missing" }, ["extra-channels:fail", "icc:warn"], 320],
  ["compressed-tiff", { compression: "packbits" }, ["compression:warn"], 320],
];

export function design() {
  const cases = [];
  for (let group = 0; group < 16; group++) {
    const [x, y] = [[6, 5], [5, 7], [7, 5], [5, 5]][group % 4];
    const unit = 129 + 7 * group;
    const width = unit * x;
    const height = unit * y;
    const base = { format: "tiff", channels: 3, bits: 8, profile: "reference", embeddedPpi: 300,
      compression: "none", width, height, group: group + 16 };
    const mm = (pixels, ppi) => pixels * 25.4 / ppi;
    const target = (ppi, mode = "exact", targetWidth = width, targetHeight = height) => (
      { widthMm: mm(targetWidth, ppi), heightMm: mm(targetHeight, ppi), mode }
    );
    const add = (transformation, overrides, intent, defects, ppi) => {
      const decision = defects.some(value => value.endsWith(":fail")) ? "fail" : defects.length ? "needs-review" : "pass";
      cases.push({
        id: `H${String(cases.length + 1).padStart(3, "0")}`,
        sourceGroup: `art-${String(group + 17).padStart(2, "0")}`,
        provenance: "Original procedural geometric artwork generated in this lab.",
        transformation, fixture: { ...base, ...overrides }, intent,
        reference: { decision, defects, ppi, severity: decision === "fail" ? "blocking" : decision === "needs-review" ? "review" : "none",
          reviewer: "Analytical reference by case design; no independent studio annotation." },
      });
    };
    add("clean-exact", {}, target(320), [], 320);
    const short = Math.min(width, height);
    const long = Math.max(width, height);
    if (group % 4 === 0) add("clean-fit", {}, target(310, "fit", long, long), [], 310);
    else if (group % 4 === 1) add("clean-fill", {}, target(310, "fill", short, short), [], 310);
    else add("clean-threshold", {}, target(300), [], 300);

    const [formatName, file, fileDefects] = files[group % files.length];
    add(formatName, file, target(320), fileDefects, file.truncated || file.format === "ppm" ? null : 320);

    if (group % 4 === 0) add("low-density", {}, target(240), ["resolution:fail"], 240);
    else if (group % 4 === 1) add("misleading-600-ppi", { embeddedPpi: 600 }, target(220), ["resolution:fail"], 220);
    else if (group % 4 === 2) add("exact-ratio-mismatch", {}, target(320, "exact", width, height * 1.04), ["geometry:fail"], null);
    else add("fill-density-failure", {}, target(280, "fill", long, long * 1.08), ["resolution:fail"], 280 / 1.08);

    const [mixedName, overrides, compoundDefects, ppi] = mixed[group % mixed.length];
    add(mixedName, overrides, target(ppi), compoundDefects, ppi);
  }
  return { version: "held-out-v2", policyVersion: "2026-11-16", profile, cases };
}

if (import.meta.main) process.stdout.write(JSON.stringify(design(), null, 2) + "\n");
