import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { sha256 } from "./fixtures.mjs";
import { create, readCsv, evaluateManual } from "./manual.mjs";
import { loadBenchmark } from "./protocol.mjs";
import { paired, score } from "./score.mjs";

export const design = [
  ["valid", "clean-exact", 2], ["valid", "clean-fit", 1], ["valid", "clean-fill", 1],
  ["valid", "clean-threshold", 2],
  ["blocking", "misleading-600-ppi", 1], ["blocking", "exact-ratio-mismatch", 1],
  ["blocking", "fill-density-failure", 1], ["blocking", "sixteen-bit", 1],
  ["blocking", "alpha-tiff", 1], ["blocking", "png-export", 1],
  ["blocking", "greyscale-tiff", 1], ["blocking", "invalid-profile", 1], ["blocking", "alpha-missing-profile", 1],
  ["review", "missing-profile", 2], ["review", "compressed-tiff", 1],
  ["review", "truncated-tiff", 1], ["review", "unsupported-ppm", 1],
];
export const selectionSeed = "preflight-manual20-v1";
export function sample(manifest) {
  const pools = design.map(([stratum, kind, count]) => ({
    stratum, kind, count, items: manifest.cases.filter(item => item.transformation === kind),
  })).sort((a, b) => a.items.length - a.count - (b.items.length - b.count));
  const groups = new Map(), selected = [];
  const used = item => groups.get(item.sourceGroup) ?? 0;
  for (const { stratum, kind, count, items } of pools) {
    if (items.length < count) throw new Error(`Insufficient candidates for ${kind}.`);
    const pool = [...items];
    for (let index = 0; index < count; index++) {
      pool.sort((a, b) => used(a) - used(b) ||
        sha256(`${selectionSeed}:${a.id}`).localeCompare(sha256(`${selectionSeed}:${b.id}`)));
      const chosen = pool.shift();
      groups.set(chosen.sourceGroup, used(chosen) + 1);
      selected.push({ id: chosen.id, stratum, transformation: kind, sourceGroup: chosen.sourceGroup });
    }
  }
  assert.equal(new Set(selected.map(item => item.id)).size, 20);
  return selected;
}

const root = new URL("../../", import.meta.url);
const json = async path => JSON.parse(await readFile(path, "utf8"));
const write = (path, value) => writeFile(path, JSON.stringify(value, null, 2) + "\n", { flag: "wx", mode: 0o600 });
const deterministicPath = new URL("results/held-out-v2-deterministic/cases.json", root);
const hybridPath = new URL("results/held-out-v2-hybrid/cases.json", root);

async function prepare(directory, keyPath, freezePath) {
  const { manifest, manifestHash } = await loadBenchmark();
  const selected = sample(manifest);
  await create(directory, keyPath, { ids: selected.map(row => row.id), prefix: "M" });
  const key = await json(keyPath);
  const assignments = readCsv(await readFile(resolve(directory, "worksheet.csv"), "utf8"));
  const template = await readFile(new URL("scripts/phase2/manual-recorder.html", root), "utf8");
  const review = JSON.stringify({ packet: sha256(JSON.stringify(assignments)), assignments }).replaceAll("<", "\\u003c");
  const html = template.replace("/* PACKET */", () => review);
  await writeFile(resolve(directory, "REVIEW.html"), html, { flag: "wx" });
  const archives = await Promise.all([deterministicPath, hybridPath].map(async path => {
    const bytes = await readFile(path);
    return { sha256: sha256(bytes), cases: JSON.parse(bytes) };
  }));
  for (const archive of archives) {
    assert.equal(archive.cases.length, manifest.cases.length);
    const indexed = new Map(archive.cases.map(row => [row.id, row]));
    for (const row of Object.values(key.rows)) assert.equal(indexed.get(row.id)?.fixtureSha256, row.fixtureSha256);
  }
  const guide = await readFile(new URL("data/MANUAL_SUBSET_GUIDE.md", root), "utf8");
  await writeFile(resolve(directory, "REVIEW_FIRST.md"), guide, { flag: "wx" });
  await write(freezePath, {
    manifestHash, selectionSeed, frozenAt: new Date().toISOString(), selected,
    assignmentSeed: process.env.PREFLIGHT_MANUAL_SEED,
    assignmentHash: sha256(await readFile(keyPath)),
    deterministicArchiveHash: archives[0].sha256, hybridArchiveHash: archives[1].sha256,
  });
}

export function compareManualSample(manual, deterministic, hybrid) {
  if (!manual.length) throw new Error("No completed manual observations.");
  const matched = automated => {
    const byId = new Map(automated.map(row => [row.id, row]));
    return manual.map(row => {
      const match = byId.get(row.id);
      assert.ok(match, "A reviewed case has no automated match.");
      assert.equal(match.fixtureSha256, row.fixtureSha256);
      assert.deepEqual(match.expected, row.expected);
      return match;
    });
  };
  const local = matched(deterministic), live = matched(hybrid);
  const against = arm => {
    // The manual rows are on the right. Keep hybrid's local inspection fallback in the pair.
    const result = paired(arm, manual);
    return { cases: result.cases, automated: result.deterministic, manual: result.comparison,
      decisionChanges: result.decisionChanges, deltasManualMinusAutomated: result.deltas };
  };
  const eligible = new Set(live.filter(row => row.workflow?.status !== "not-applicable").map(row => row.id));
  return {
    completed: manual.length, sourceGroups: new Set(manual.map(row => row.group)).size,
    manual: score(manual), deterministic: against(local), hybridWorkflow: against(live),
    hybridInferencingCases: eligible.size, hybridInspectionFallbacks: manual.length - eligible.size,
  };
}

async function evaluate(worksheet, key, freeze, output) {
  const frozen = await json(freeze);
  const { manifestHash } = await loadBenchmark();
  assert.equal(frozen.manifestHash, manifestHash);
  const [assignmentBytes, deterministicBytes, hybridBytes] = await Promise.all(
    [key, deterministicPath, hybridPath].map(path => readFile(path)));
  assert.equal(sha256(assignmentBytes), frozen.assignmentHash);
  assert.equal(sha256(deterministicBytes), frozen.deterministicArchiveHash);
  assert.equal(sha256(hybridBytes), frozen.hybridArchiveHash);
  const { rows } = JSON.parse(assignmentBytes);
  assert.deepEqual(new Set(Object.values(rows).map(item => item.id)), new Set(frozen.selected.map(item => item.id)));
  const imported = output + ".manual.json";
  await evaluateManual(worksheet, key, deterministicPath, imported);
  const { assigned, observations } = await json(imported);
  await write(output, {
    assigned, fullAutomatedCorpus: 80,
    status: observations.length === assigned ? "complete" : "partial",
    ...compareManualSample(observations, JSON.parse(deterministicBytes), JSON.parse(hybridBytes)),
  });
}

if (import.meta.main) {
  const [command, ...args] = process.argv.slice(2);
  if (command === "prepare" && args.length === 3) await prepare(...args);
  else if (command === "score" && args.length === 4) await evaluate(...args);
  else throw new Error("Use manual-subset.mjs prepare DIRECTORY KEY FREEZE or score WORKSHEET KEY FREEZE OUTPUT.");
}
