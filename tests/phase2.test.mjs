import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { design } from "../scripts/phase2/design.mjs";
import { readCsv } from "../scripts/phase2/manual.mjs";
import { project } from "../scripts/phase2/protocol.mjs";
import { paired, score } from "../scripts/phase2/score.mjs";

test("fresh groups and independent effective-PPI reference on fit, fill and exact", () => {
  const { cases } = design();
  const archived = JSON.parse(readFileSync(new URL("../data/held-out-v1.json", import.meta.url)));
  const oldGroups = new Set(archived.cases.map(item => item.sourceGroup));
  assert.equal(cases.length, 80);
  assert.equal(new Set(cases.map(item => item.sourceGroup)).size, 16);
  assert.ok(cases.every(item => !oldGroups.has(item.sourceGroup)));
  for (const { fixture, intent, reference, transformation } of cases) {
    if (reference.ppi === null) continue;
    const scale = (intent.mode === "fit" ? Math.min : Math.max)(
      intent.widthMm / fixture.width, intent.heightMm / fixture.height);
    assert.ok(Math.abs(25.4 / scale - reference.ppi) < 1e-9, transformation);
    assert.equal(reference.defects.includes("resolution:fail"), reference.ppi < 300, transformation);
  }
});

test("preserves objective decisions and independent workflow status", () => {
  const expected = { decision: "pass", defects: [], ppi: 320 };
  const observed = project({ findings: [{ id: "embedded-resolution", state: "warn" }],
    print: { mode: "fit", meetsResolution: true, effectivePpi: 320 } });
  const deterministic = { id: "H001", fixtureSha256: "same", expected, observed, elapsedMs: 2 };
  const live = { ...deterministic, elapsedMs: 10, workflow: {
    status: "stopped", requiresHumanReview: true, metrics: { requests: 3, usageComplete: false },
  } };
  assert.equal(score([live]).workflowStops, 1);
  assert.equal(score([live]).cost.estimatePerAttemptUsd, null);
  assert.equal(paired([deterministic], [live]).deltas.medianLatencyMs.absolute, 8);
  assert.throws(() => paired([deterministic], [{ ...live, fixtureSha256: "other" }]), /Incompatible/);
});

test("reads ordinary CSV quoting, CRLF and multiline notes", () => {
  assert.deepEqual(readCsv('id,notes\r\nR001,"comma, quote "" and\nnew line"\r\n'),
    [["id", "notes"], ["R001", 'comma, quote " and\nnew line']]);
});
