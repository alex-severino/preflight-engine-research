import assert from "node:assert/strict";
import test from "node:test";
import { usageFromLedger } from "../scripts/phase2/live-artifacts.mjs";

test("separates metered spend from unresolved reservations and records budget stops", () => {
  const events = [
    { event: "reserved", request: 1, reserveNanos: 600000000 },
    { event: "usage", request: 1, usage: { input: 110, output: 30, cached: 50, cacheWrites: 0,
      tier: "default", priced: 21500, ceiling: 68750 } },
    { event: "reserved", request: 2, reserveNanos: 600000000 },
    { event: "unpriced", request: 2 },
    { event: "blocked", request: 3 },
  ];
  assert.deepEqual(usageFromLedger(events), {
    requests: 2, requestsWithUsage: 1, requestsWithoutUsage: 1, inputTokens: 110,
    cachedInputTokens: 50, cacheWriteTokens: 0, outputTokens: 30, tiers: { default: 1 },
    meteredPriceUsd: 0.0000215, unpricedReservationUsd: 0.6, guardAccountedUsd: 0.60006875, stopped: true,
  });
});
