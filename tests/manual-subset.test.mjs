import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { compareManualSample, sample } from "../scripts/phase2/manual-subset.mjs";

test("sampling is reproducible and spans the specified strata without inspecting results", async () => {
  const path = new URL("../data/held-out-v2.json", import.meta.url);
  const manifest = JSON.parse(await readFile(path, "utf8"));
  const onlySamplingFields = { cases: manifest.cases.map(({ id, sourceGroup, transformation }) =>
    ({ id, sourceGroup, transformation })) };
  const selected = sample(onlySamplingFields);
  assert.deepEqual(selected, sample(manifest));
  assert.equal(selected.length, 20);
  assert.equal(new Set(selected.map(item => item.id)).size, 20);
  assert.ok(new Set(selected.map(item => item.sourceGroup)).size >= 14);
  assert.deepEqual(Object.fromEntries(Object.entries(Object.groupBy(selected, item => item.stratum))
    .map(([stratum, rows]) => [stratum, rows.length])), { review: 5, blocking: 9, valid: 6 });
});

test("manual matching scores only reviewed cases and includes the hybrid inspection fallback", () => {
  const expected = { decision: "needs-review", defects: ["inspection:invalid-file"], ppi: null };
  const local = { id: "test", group: "group", fixtureSha256: "same", expected, observed: expected, elapsedMs: 1 };
  const manual = { ...local, elapsedMs: 20000 };
  const hybrid = { ...local, workflow: { status: "not-applicable", requiresHumanReview: true } };
  const extra = { ...local, id: "unreviewed" };
  const result = compareManualSample([manual], [local, extra], [hybrid, extra]);
  assert.equal(result.completed, 1);
  assert.equal(result.deterministic.cases, 1);
  assert.equal(result.hybridWorkflow.cases, 1);
  assert.equal(result.hybridInspectionFallbacks, 1);
  assert.equal(result.hybridInferencingCases, 0);
  assert.equal(result.hybridWorkflow.manual.latencyMs.median, 20000);
  assert.throws(() => compareManualSample([manual], [local], [{ ...hybrid, fixtureSha256: "other" }]));
});
