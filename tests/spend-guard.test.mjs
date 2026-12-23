import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { spendGuard } from "../scripts/phase2/spend-guard.mjs";

const endpoint = "https://api.openai.com/v1/responses";
const request = { method: "POST", body: JSON.stringify({ model: "gpt-6-luna", max_output_tokens: 1024 }) };

test("does not send requests that exceed the shared spending stop", async () => {
  const ledger = join(mkdtempSync(join(tmpdir(), "preflight-spend-")), "ledger.jsonl");
  let networkCalls = 0;
  const unavailableUsage = async () => {
    networkCalls++;
    return Response.json({ error: "fixture" }, { status: 429 });
  };
  const first = spendGuard(ledger, Error, unavailableUsage);
  for (let iteration = 0; iteration < 8; iteration++) await first.transport(endpoint, request);
  await assert.rejects(first.transport(endpoint, request), /provider-quota/);
  const second = spendGuard(ledger, Error, unavailableUsage);
  await assert.rejects(second.transport(endpoint, request), /provider-quota/);
  assert.equal(networkCalls, 8);
});

test("captures usage and reconciles cache pricing without saving provider response contents", async () => {
  const ledger = join(mkdtempSync(join(tmpdir(), "preflight-spend-")), "ledger.jsonl");
  const fake = async () => Response.json({
    model: "gpt-6-luna", service_tier: "default",
    usage: { input_tokens: 1000, output_tokens: 100,
      input_tokens_details: { cached_tokens: 100, cache_write_tokens: 300 } },
    output: [{ example: "not logged" }],
  });
  const guard = spendGuard(ledger, Error, fake);
  const response = await guard.transport(endpoint, request);
  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).output, [{ example: "not logged" }]);
  const raw = readFileSync(ledger, "utf8");
  const [, metered] = raw.trim().split("\n").map(JSON.parse);
  assert.equal(metered.usage.priced, 148500);
  assert.equal(raw.includes("not logged"), false);
});
