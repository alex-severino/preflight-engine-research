import { readFile } from "node:fs/promises";
import { design } from "./design.mjs";
import { sha256 } from "./fixtures.mjs";

const root = new URL("../../", import.meta.url);
export const frozenFiles = [
  "data/held-out-v2.json", "scripts/phase2/design.mjs", "scripts/phase2/fixtures.mjs",
  "scripts/phase2/protocol.mjs", "scripts/phase2/score.mjs", "scripts/phase2/run.mjs",
  "scripts/evaluate.mjs", "PHASE2_PROTOCOL.md",
];

export async function freeze() {
  return Object.fromEntries(await Promise.all(frozenFiles.map(async path =>
    [path, sha256(await readFile(new URL(path, root)))])));
}

export async function loadBenchmark() {
  const bytes = await readFile(new URL("data/held-out-v2.json", root));
  const manifest = JSON.parse(bytes);
  const regenerated = JSON.stringify(design(), null, 2) + "\n";
  if (bytes.toString() !== regenerated) throw new Error("Manifest differs from the reproducible design.");
  const frozen = JSON.parse(await readFile(new URL("data/held-out-v2.freeze.json", root)));
  if (JSON.stringify(frozen.files) !== JSON.stringify(await freeze())) throw new Error("Frozen benchmark hash mismatch.");
  return { manifest, frozen, manifestHash: sha256(bytes) };
}

export const defectCodes = [
  "format:fail", "colour:fail", "depth:fail", "extra-channels:fail", "icc:fail", "icc:warn",
  "compression:warn", "geometry:fail", "resolution:fail", "inspection:invalid-file",
  "inspection:unsupported-format", "inspection:inspection-limit", "inspection:unreadable-file",
];

export function project(observation) {
  const defects = observation.error
    ? [`inspection:${observation.error}`]
    : observation.findings.map(({ id, state }) => `${id}:${state}`).filter(value => defectCodes.includes(value));
  if (observation.print?.mode === "exact" && !observation.print.aspectRatioMatches) defects.push("geometry:fail");
  if (observation.print && !observation.print.meetsResolution) defects.push("resolution:fail");
  return {
    defects,
    decision: defects.some(defect => defect.endsWith(":fail")) ? "fail" : defects.length ? "needs-review" : "pass",
    ppi: observation.print?.effectivePpi ?? null,
  };
}

if (import.meta.main) {
  process.stdout.write(JSON.stringify({ version: "held-out-v2", frozenAt: new Date().toISOString(),
    files: await freeze() }, null, 2) + "\n");
}
