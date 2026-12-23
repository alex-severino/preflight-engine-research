import { appendFileSync, existsSync, readFileSync } from "node:fs";

const nanos = 1_000_000_000;
const spendLimit = 5 * nanos;
const requestReserve = Math.round(0.60 * nanos);
const positive = value => Number.isSafeInteger(value) && value >= 0;

function tokenUsage(data) {
  const usage = data.usage;
  if (!positive(usage?.input_tokens) || !positive(usage?.output_tokens)) return null;
  const input = usage.input_tokens;
  const output = usage.output_tokens;
  const reportedCached = usage.input_tokens_details?.cached_tokens;
  const reportedWrites = usage.input_tokens_details?.cache_write_tokens;
  const cached = positive(reportedCached) && reportedCached <= input ? reportedCached : 0;
  const cacheWrites = positive(reportedWrites) && reportedWrites <= input - cached ? reportedWrites : 0;
  const tier = ["default", "standard", "flex", "priority", "scale"].includes(data.service_tier) ? data.service_tier : null;
  const inputRate = input > 272_000 ? 2 : 1;
  const outputRate = input > 272_000 ? 1.5 : 1;
  const tierRate = tier === "flex" ? 0.5 : tier === "priority" ? 2 : 1;
  const priced = Math.ceil(((input - cached - cacheWrites) * 100 * inputRate +
    cached * 10 * inputRate + cacheWrites * 125 * inputRate + output * 500 * outputRate) * tierRate);
  const ceiling = Math.ceil((input * 125 * inputRate + output * 500 * outputRate) * 2.2);
  return { input, output, cached, cacheWrites, tier, priced, ceiling };
}

async function readBounded(body) {
  if (!body) throw new Error("Provider response body is missing.");
  const reader = body.getReader();
  const chunks = [];
  let length = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > 65536) throw new Error("Provider response exceeds its configured limit.");
      chunks.push(Buffer.from(value));
    }
  } finally {
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  return Buffer.concat(chunks, length);
}

export function spendGuard(path, CountFailure, network = fetch) {
  const reservations = new Map();
  let held = 0;
  let last = 0;
  let blocked = false;
  if (existsSync(path)) {
    for (const line of readFileSync(path, "utf8").split("\n").filter(Boolean)) {
      const entry = JSON.parse(line);
      last = Math.max(last, entry.request);
      if (entry.event === "reserved") {
        reservations.set(entry.request, entry.reserveNanos);
        held += entry.reserveNanos;
      } else if (entry.event === "usage") {
        if (!reservations.has(entry.request)) throw new Error("Spend ledger has an unmatched usage entry.");
        held += entry.usage.ceiling - reservations.get(entry.request);
        reservations.delete(entry.request);
      }
    }
  }
  const write = event => appendFileSync(path, JSON.stringify(event) + "\n", { mode: 0o600 });
  const policy = { limitUsd: spendLimit / nanos, reserveUsd: requestReserve / nanos };
  return {
    policy,
    get blocked() { return blocked; },
    async transport(url, request) {
      if (url !== "https://api.openai.com/v1/responses" || request.method !== "POST") {
        throw new Error("Spend guard only permits the pinned provider endpoint.");
      }
      const config = JSON.parse(request.body);
      if (config.model !== "gpt-6-luna" || config.max_output_tokens > 1024 ||
          !Number.isSafeInteger(config.max_output_tokens) || config.max_output_tokens < 1) {
        throw new Error("Provider model or output allowance differs from the budget assumptions.");
      }
      if (held + requestReserve > spendLimit) {
        blocked = true;
        write({ event: "blocked", request: last + 1, heldNanos: held, time: new Date().toISOString() });
        throw new CountFailure("provider-quota");
      }
      const number = ++last;
      write({ event: "reserved", request: number, reserveNanos: requestReserve, requestBytes: Buffer.byteLength(request.body),
        time: new Date().toISOString() });
      held += requestReserve;
      const start = performance.now();
      let response;
      try {
        response = await network(url, request);
        if (!response.ok) {
          write({ event: "unpriced", request: number, status: response.status, elapsedMs: performance.now() - start });
          return response;
        }
        const bytes = await readBounded(response.body);
        const data = JSON.parse(bytes.toString("utf8"));
        const usage = tokenUsage(data);
        if (usage) {
          write({ event: "usage", request: number, status: response.status, model: data.model ?? config.model,
            elapsedMs: performance.now() - start, usage });
          held += usage.ceiling - requestReserve;
        } else {
          write({ event: "unpriced", request: number, status: response.status, elapsedMs: performance.now() - start });
        }
        return new Response(bytes, { status: response.status, headers: response.headers });
      } catch (error) {
        write({ event: "unpriced", request: number, status: response?.status ?? null,
          elapsedMs: performance.now() - start, aborted: Boolean(request.signal?.aborted) });
        throw error;
      }
    },
  };
}
