import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { defectMetrics, evaluate } from "../scripts/evaluate.mjs";

test("scores secondary findings and undefined precision explicitly", () => {
  const rows = [
    { expected: { defects: ["icc:warn"] }, observed: { defects: ["icc:warn"] } },
    { expected: { defects: [] }, observed: { defects: ["icc:warn"] } },
  ];
  assert.deepEqual(defectMetrics(rows, "icc:warn"), {
    tp: 1, fp: 1, fn: 0, tn: 0, precision: 0.5, recall: 1, f1: 2 / 3,
  });
  assert.equal(defectMetrics(rows, "format:fail").precision, null);
});

test("keeps escalations separate and counts missing or unexpected PPI", () => {
  const rows = [
    { expected: { decision: "fail", defects: [], ppi: 150 },
      observed: { decision: "needs-review", defects: [], ppi: null }, elapsedMs: 1 },
    { expected: { decision: "needs-review", defects: [], ppi: null },
      observed: { decision: "pass", defects: [], ppi: 300 }, elapsedMs: 3 },
  ];
  const result = evaluate(rows);
  assert.equal(result.matchedDecisions, 0);
  assert.equal(result.escalated, 1);
  assert.equal(result.confusion.fail["needs-review"], 1);
  assert.deepEqual(result.ppi, {
    compared: 0, missingPpi: 1, unexpectedPpi: 1, meanAbsoluteError: null,
  });
  assert.deepEqual(result.latencyMs, { median: 2, p95NearestRank: 3 });
});

test("reconstructs the archived summary from case observations", () => {
  const read = name => JSON.parse(readFileSync(new URL(`../results/pilot-v1/${name}.json`, import.meta.url)));
  assert.deepEqual(evaluate(read("cases")), read("summary"));
});
