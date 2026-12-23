import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { fixture, loadProfile, sha256 } from "./fixtures.mjs";
import { loadBenchmark, project } from "./protocol.mjs";
import { paired, score } from "./score.mjs";

const [arm, directory, deterministicCases] = process.argv.slice(2);
if (!["deterministic", "live"].includes(arm) || !directory ||
    (arm === "live" && (!deterministicCases || !process.env.PREFLIGHT_LIVE_EXPERIMENT))) {
  throw new Error("Use run.mjs deterministic OUT or run.mjs live OUT DETERMINISTIC_CASES with PREFLIGHT_LIVE_EXPERIMENT set.");
}
if (!process.env.PREFLIGHT_ADAPTER) throw new Error("Set PREFLIGHT_ADAPTER to your local adapter path.");
const adapter = await import(pathToFileURL(resolve(process.env.PREFLIGHT_ADAPTER)));
const { manifest, manifestHash } = await loadBenchmark();
await adapter.ready({ live: arm === "live", policyVersion: manifest.policyVersion });
const base = arm === "live" ? JSON.parse(await readFile(deterministicCases, "utf8")) : [];
const profile = await loadProfile(process.env.PREFLIGHT_ICC ?? adapter.profilePath, manifest.profile);
const prior = new Map(base.map(row => [row.id, row]));
const out = resolve(directory);
await mkdir(out);
const save = (name, value) => writeFile(resolve(out, name), JSON.stringify(value, null, 2) + "\n", { flag: "wx" });
const order = [...manifest.cases].sort((a, b) => sha256(`arm-order-v1:${a.id}`).localeCompare(sha256(`arm-order-v1:${b.id}`)));
const limit = arm === "live" ? Number(process.env.PREFLIGHT_MAX_LIVE_CASES ?? order.length) : 0;
if (arm === "live" && (!Number.isInteger(limit) || limit < 1 || limit > order.length)) throw new Error("Invalid live case limit.");
await save("metadata.json", {
  arm, manifestHash, engine: adapter.identity, policy: manifest.policyVersion, time: new Date().toISOString(),
  node: process.version, zlib: process.versions.zlib, platform: process.platform, arch: process.arch,
  ...(arm === "live" ? { liveCaseLimit: limit } : { externalModelRequests: 0 }),
});
const rows = [];
let attempted = 0;
for (const item of order) {
  const bytes = fixture(item.fixture, profile);
  const fixtureSha256 = sha256(bytes);
  const matching = prior.get(item.id);
  if (arm === "live" && (!matching || matching.fixtureSha256 !== fixtureSha256 ||
    JSON.stringify(matching.expected) !== JSON.stringify(item.reference))) throw new Error(`Missing matched deterministic observation for ${item.id}.`);
  const expected = item.reference;
  const start = performance.now();
  const local = await adapter.inspect(new Blob([bytes]), item.intent);
  let projected = local;
  let workflow;
  let guidance;
  if (arm === "live") {
    if (local.error) workflow = { status: "not-applicable", reason: local.error, requiresHumanReview: true };
    else {
      if (attempted >= limit) continue;
      attempted++;
      projected = await adapter.investigate(local.packet);
      workflow = projected.workflow;
      const targets = [];
      if (expected.defects.includes("geometry:fail")) targets.push("placement");
      if (expected.defects.includes("icc:warn")) targets.push("confirm-profile");
      if (expected.defects.some(defect => /^(format|colour|depth|extra-channels|icc):fail$/.test(defect)) ||
          expected.defects.includes("compression:warn")) targets.push("export-tiff");
      guidance = { expected: targets, matched: targets.filter(target =>
        [...workflow.recommendations, ...workflow.questions].includes(target)) };
    }
  }
  const elapsedMs = performance.now() - start;
  const row = {
    id: item.id, group: item.sourceGroup, fixtureSha256, expected, observed: project(projected), elapsedMs,
    ...(local.error ? { error: local.error } : {}),
    ...(workflow ? { workflow } : {}),
    ...(guidance ? { guidance } : {}),
    evidence: { checks: projected.findings ?? [], print: projected.print ?? null },
  };
  rows.push(row);
  await appendFile(resolve(out, "observations.jsonl"), JSON.stringify(row) + "\n");
  if (["provider-authentication", "provider-quota", "provider-rejected"].includes(workflow?.reason)) break;
}
await save("cases.json", rows);
await save("summary.json", score(rows));
if (arm === "live") await save("paired.json", paired(base, rows));
console.log(`${arm}: recorded ${rows.length} observations in ${out}`);
