// Studio routing policy v1, confirmed by the studio specialist on 2026-12-23 after both manual rounds.
// It changes routing only. Findings, PPI and the research rubric's frozen labels are unchanged.
import { readFile, writeFile } from "node:fs/promises";

export const policyVersion = "studio-routing-v1";

const blocking = new Set(["format:fail", "colour:fail", "icc:fail", "resolution:fail", "geometry:fail"]);
const fixable = new Set(["depth:fail", "extra-channels:fail"]);
const warnings = new Set(["icc:warn", "compression:warn"]);

export function studioRoute(defects) {
  const set = new Set(defects);
  if ([...set].some(code => code.startsWith("inspection:"))) return "fail"; // Unopenable: return to customer.
  if ([...set].some(code => blocking.has(code))) return "fail";
  if (set.has("extra-channels:fail") && set.has("icc:warn")) return "fail";
  if ([...set].some(code => fixable.has(code) || warnings.has(code))) return "needs-review";
  if (set.size) throw new Error(`Unmapped finding: ${[...set].join("|")}`);
  return "pass";
}

const routes = ["pass", "fail", "needs-review"];
export function agreement(rows, decide) {
  const confusion = Object.fromEntries(routes.map(r => [r, Object.fromEntries(routes.map(c => [c, 0]))]));
  let matched = 0, cleanRejected = 0, blockingReleased = 0, clean = 0, blockingCases = 0;
  for (const row of rows) {
    const reference = studioRoute(row.expected.defects), decision = decide(row);
    confusion[reference][decision]++;
    if (reference === decision) matched++;
    if (reference === "pass") { clean++; if (decision !== "pass") cleanRejected++; }
    if (reference === "fail") { blockingCases++; if (decision === "pass") blockingReleased++; }
  }
  return { cases: rows.length, matched, accuracy: matched / rows.length, clean, cleanRejected,
    blockingCases, blockingReleased, confusion };
}

const json = async path => JSON.parse(await readFile(path, "utf8"));
async function main(output, ...manualRounds) {
  const root = new URL("../../", import.meta.url);
  const deterministic = await json(new URL("results/held-out-v2-deterministic/cases.json", root));
  const hybrid = await json(new URL("results/held-out-v2-hybrid/cases.json", root));
  const arm = rows => ({
    asEmitted: agreement(rows, row => row.observed.decision),
    policyAppliedToFindings: agreement(rows, row => studioRoute(row.observed.defects)),
  });
  const result = {
    policyVersion,
    note: "Reference routes are derived from the frozen reference findings under the studio policy.",
    fullBenchmark: { deterministic: arm(deterministic), hybrid: arm(hybrid) },
    manualRounds: [],
  };
  for (const [index, path] of manualRounds.entries()) {
    const { observations } = await json(path);
    const ids = new Set(observations.map(row => row.id));
    const subset = rows => rows.filter(row => ids.has(row.id));
    result.manualRounds.push({
      round: index + 1,
      specialistAsRecorded: agreement(observations, row => row.observed.decision),
      specialistPolicyAppliedToFindings: agreement(observations, row => studioRoute(row.observed.defects)),
      deterministic: arm(subset(deterministic)), hybrid: arm(subset(hybrid)),
    });
  }
  await writeFile(output, JSON.stringify(result, null, 2) + "\n");
  return result;
}

if (import.meta.main) {
  const [output, ...rounds] = process.argv.slice(2);
  if (!output || !rounds.length) throw new Error("Use studio-policy.mjs OUTPUT MANUAL_ROUND_1.json [MANUAL_ROUND_2.json]");
  await main(output, ...rounds);
}
