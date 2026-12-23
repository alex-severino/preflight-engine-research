import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { loadBenchmark } from "./protocol.mjs";
import { paired, score } from "./score.mjs";

const nanos = 1_000_000_000;

export function usageFromLedger(events) {
  const ledger = new Map();
  let stopped = false;
  for (const entry of events) {
    if (entry.event === "reserved") {
      assert.ok(!ledger.has(entry.request), "Duplicate budget reservation");
      ledger.set(entry.request, { reserve: entry.reserveNanos, usage: null, unpriced: false });
    } else if (entry.event === "usage") {
      const request = ledger.get(entry.request);
      assert.ok(request && !request.usage, "Unmatched or duplicate usage entry");
      request.usage = entry.usage;
    } else if (entry.event === "unpriced") {
      const request = ledger.get(entry.request);
      assert.ok(request, "Unmatched unpriced entry");
      request.unpriced = true;
    } else if (entry.event === "blocked") stopped = true;
    else throw new Error("Unknown budget event.");
  }
  const records = [...ledger.values()];
  const measured = records.filter(record => record.usage);
  const total = key => measured.reduce((sum, record) => sum + record.usage[key], 0);
  const missing = records.filter(record => !record.usage);
  const price = total("priced") / nanos;
  const unpricedReservation = missing.reduce((sum, record) => sum + record.reserve, 0);
  const tiers = {};
  for (const { usage } of measured) {
    const tier = usage.tier ?? "unreported";
    tiers[tier] = (tiers[tier] ?? 0) + 1;
  }
  return {
    requests: records.length, requestsWithUsage: measured.length, requestsWithoutUsage: missing.length,
    inputTokens: total("input"), cachedInputTokens: total("cached"), cacheWriteTokens: total("cacheWrites"),
    outputTokens: total("output"), tiers,
    meteredPriceUsd: price, unpricedReservationUsd: unpricedReservation / nanos,
    guardAccountedUsd: (total("ceiling") + unpricedReservation) / nanos, stopped,
  };
}

const json = async path => JSON.parse(await readFile(path, "utf8"));
const lines = async path => (await readFile(path, "utf8")).trim().split("\n").filter(Boolean).map(JSON.parse);
const save = (path, value) => writeFile(path, JSON.stringify(value, null, 2) + "\n");
const plain = value => value.toFixed(2);

function svg(title, description, body, height) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="${height}" viewBox="0 0 720 ${height}" role="img" aria-labelledby="title desc">
<title id="title">${title}</title><desc id="desc">${description}</desc>
<rect width="720" height="${height}" fill="white"/>
<g font-family="system-ui,sans-serif" font-size="14" fill="#1b2e38">
<text x="22" y="33" font-size="20" font-weight="650">${title}</text>
${body}
</g>
</svg>
`;
}

const deterministicColour = "#326f86";
const hybridColour = "#28785c";

function compareFigure(pair) {
  const { deterministic, comparison, cases } = pair;
  const rows = [
    ["Routing accuracy", deterministic.accuracy, comparison.accuracy],
    ["Micro precision", deterministic.micro.precision, comparison.micro.precision],
    ["Micro recall", deterministic.micro.recall, comparison.micro.recall],
    ["Objective review", deterministic.escalationRate, comparison.escalationRate],
  ];
  return svg("Objective routing and findings", "Side-by-side percentages for deterministic and live hybrid on matched cases.", `
<rect x="23" y="51" width="14" height="12" rx="2" fill="${deterministicColour}"/>
<text x="43" y="62">Deterministic</text>
<rect x="155" y="51" width="14" height="12" rx="2" fill="${hybridColour}"/>
<text x="175" y="62">Live hybrid · ${cases} matched cases</text>
${rows.map(([label, left, right], index) => {
    const y = 102 + index * 58;
    return `<text x="23" y="${y + 14}">${label}</text>
${[[left, deterministicColour], [right, hybridColour]].map(([value, colour], offset) => `
<rect x="196" y="${y + offset * 19}" width="${(value ?? 0) * 390}" height="12" rx="2" fill="${colour}"/>
<text x="${204 + (value ?? 0) * 390}" y="${y + 11 + offset * 19}">${value === null ? "N/A" : plain(value * 100) + "%"}</text>`).join("")}`;
  }).join("\n")}`, 342);
}

function latencyFigure(pair, workflow) {
  const values = [
    ["Deterministic median", pair.deterministic.latencyMs.median, deterministicColour],
    ["Deterministic p95", pair.deterministic.latencyMs.p95NearestRank, deterministicColour],
    ["Live hybrid median", pair.comparison.latencyMs.median, hybridColour],
    ["Live hybrid p95", pair.comparison.latencyMs.p95NearestRank, hybridColour],
  ];
  const min = Math.floor(Math.log10(Math.min(...values.map(([, time]) => time))));
  const max = Math.max(min + 1, Math.ceil(Math.log10(Math.max(...values.map(([, time]) => time)))));
  const x = magnitude => 235 + 350 * (magnitude - min) / (max - min);
  const ticks = Array.from({ length: max - min + 1 }, (_, index) => index + min);
  const statuses = Object.entries(workflow).filter(([name]) => name !== "not-applicable");
  return svg("Processing latency and hybrid outcomes", "Median and p95 in milliseconds on a log scale, followed by hybrid terminal status counts.", `
<text x="22" y="60">${pair.cases} matched eligible cases. Milliseconds, log scale.</text>
${ticks.map(value => `<line x1="${x(value)}" x2="${x(value)}" y1="88" y2="231" stroke="#d6dee2"/>
<text x="${x(value)}" y="250" text-anchor="middle">${10 ** value}</text>`).join("\n")}
${values.map(([label, elapsed, colour], index) => {
    const y = 106 + index * 35;
    const left = x(Math.log10(elapsed));
    return `<text x="22" y="${y + 5}">${label}</text>
<circle cx="${left}" cy="${y}" r="6" fill="${colour}"/>
<text x="${left + 11}" y="${y + 5}">${plain(elapsed)}</text>`;
  }).join("\n")}
<text x="22" y="286" font-weight="650">Hybrid outcomes</text>
<text x="22" y="314">${statuses.map(([name, count]) => `${name.replace("-", " ")} ${count}`).join("  ·  ")}</text>`, 340);
}

async function build([detDir, liveDir, smokeDir, ledgerPath]) {
  if (!ledgerPath) throw new Error("Usage: live-artifacts.mjs DETERMINISTIC LIVE SMOKE LEDGER");
  const source = (dir, path) => resolve(dir, path);
  const deterministic = await json(source(detDir, "cases.json"));
  const live = await json(source(liveDir, "cases.json"));
  const smoke = await json(source(smokeDir, "cases.json"));
  const projection = await json(source(smokeDir, "projection.json"));
  const { manifestHash } = await loadBenchmark();
  const metadata = await json(source(liveDir, "metadata.json"));
  assert.equal(metadata.manifestHash, manifestHash);
  const comparison = paired(deterministic, live);
  assert.deepEqual(comparison, await json(source(liveDir, "paired.json")));
  assert.deepEqual(score(live), await json(source(liveDir, "summary.json")));
  const events = await lines(ledgerPath);
  const smokeRequests = smoke.reduce((sum, row) => sum + (row.workflow?.metrics?.requests ?? 0), 0);
  const smokeUsage = usageFromLedger(events.filter(record => record.request <= smokeRequests));
  const liveUsage = usageFromLedger(events.filter(record => record.request > smokeRequests));
  const combinedUsage = usageFromLedger(events);
  assert.equal(smokeUsage.requests, smokeRequests);
  assert.equal(projection.belowLimit, true);
  assert.ok(combinedUsage.guardAccountedUsd <= projection.limitUsd);
  if (liveUsage.requestsWithoutUsage === 0) {
    assert.equal(comparison.comparison.cost.inputTokensWithCompleteUsage, liveUsage.inputTokens);
    assert.equal(comparison.comparison.cost.outputTokensWithCompleteUsage, liveUsage.outputTokens);
  }
  const eligible = live.filter(row => row.workflow?.status !== "not-applicable");
  const coverage = {
    corpusCases: deterministic.length, recordedCases: live.length, modelEligibleObservations: eligible.length,
    completed: eligible.filter(row => row.workflow.status === "complete").length,
    needsInformation: eligible.filter(row => row.workflow.status === "needs-information").length,
    stopped: eligible.filter(row => row.workflow.status === "stopped").length,
    notApplicable: live.length - eligible.length,
    mandatoryHumanReview: live.filter(row => row.workflow.requiresHumanReview).length,
  };
  const issued = projection.limitUsd - combinedUsage.guardAccountedUsd;
  const pricing = {
    basis: "Provider-reported usage at published rates. Billed amount, taxes and project-specific adjustments are not present in inference replies.",
    limitUsd: projection.limitUsd, budgetHeadroomUsd: issued, smokeUsage, liveUsage, combinedUsage,
    fullMeteredUsdPerEligibleCase: liveUsage.requestsWithoutUsage ? null : liveUsage.meteredPriceUsd / eligible.length,
    fullMeteredUsdPerCorrectObjectiveResolution: liveUsage.requestsWithoutUsage ? null :
      liveUsage.meteredPriceUsd / comparison.comparison.correctResolved,
  };
  await save(source(liveDir, "usage-and-budget.json"), { projection, coverage, pricing });
  const figures = source(liveDir, "figures");
  await mkdir(figures, { recursive: true });
  await writeFile(resolve(figures, "paired-objective.svg"), compareFigure(comparison));
  await writeFile(resolve(figures, "paired-latency.svg"), latencyFigure(comparison, comparison.comparison.statusCounts));
  console.log(JSON.stringify({ coverage, pricing }, null, 2));
}

if (import.meta.main) await build(process.argv.slice(2));
