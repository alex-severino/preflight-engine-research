import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { decisions, evaluate } from "./evaluate.mjs";

const engineRevision = "780fb76db07baa8b3f91c783b0385975b569ea00";
const engine = resolve(process.env.GICLEECLUB_REPO ?? fileURLToPath(new URL("../../../gicleeclub", import.meta.url)));
const engineFiles = ["src/lib/preflight", "src/lib/pricing.ts"];
const git = (...args) => execFileSync("git", ["-C", engine, ...args], { encoding: "utf8" }).trim();
if (git("diff", engineRevision, "--", ...engineFiles) ||
    git("ls-files", "--others", "--exclude-standard", "--", ...engineFiles)) {
  throw new Error(`Engine files must match the benchmark revision ${engineRevision}.`);
}
const load = (module) => import(pathToFileURL(resolve(engine, "src/lib/preflight", module)));
const [
  { inspectFile }, { evaluateMetadata }, { assessIntent }, { tiffFixture, psdFixture },
  { MetadataError }, { PRINT_REQUIREMENTS }, { runAgentExample },
] = await Promise.all([
  "inspect.ts", "checks.ts", "intent.ts", "test-fixtures.ts", "types.ts", "requirements.ts", "agent-example.ts",
].map(load));

const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const manifestBytes = await readFile(new URL("../data/pilot-v1.json", import.meta.url));
const manifest = JSON.parse(manifestBytes);
const profile = await readFile(resolve(engine, "src/lib/preflight/fixtures/sRGB2014.icc"));
const fileChecks = new Set(["format", "depth", "extra-channels", "icc"]);
const fixtures = new Set(["tiff", "psd", "truncated-tiff", "text"]);
const cases = manifest.cases.map(item => ({ ...manifest.defaults, ...item }));
if (!cases.length || new Set(cases.map(item => item.id)).size !== cases.length || cases.some(item =>
  !item.id || !item.group || !fixtures.has(item.fixture) || !decisions.includes(item.decision) ||
  !Array.isArray(item.expected) || new Set(item.expected).size !== item.expected.length ||
  ![item.width, item.height, item.widthMm, item.heightMm].every(value => Number.isFinite(value) && value > 0) ||
  !["exact", "fit", "fill"].includes(item.mode) ||
  (item.referencePpi !== null && !(Number.isFinite(item.referencePpi) && item.referencePpi > 0))
)) throw new Error("Invalid pilot manifest.");

function makeFixture(item) {
  const dimensions = { width: item.width, height: item.height };
  if (item.fixture === "text") return Buffer.from("Synthetic unsupported input");
  if (item.fixture === "psd") return psdFixture(dimensions).bytes;
  const ppi = item.embeddedPpi ?? 300;
  const { bytes } = tiffFixture({
    ...dimensions,
    resolution: { x: [ppi, 1], y: [ppi, 1], unit: 2 },
    icc: item.omitProfile ? undefined : profile,
    ...item.options,
  });
  return item.fixture === "truncated-tiff" ? bytes.subarray(0, 25) : bytes;
}

async function measure(file, intent) {
  const start = performance.now();
  let observed;
  try {
    const metadata = await inspectFile(file);
    const findings = evaluateMetadata(metadata);
    const assessment = assessIntent(metadata, intent);
    const defects = findings
      .filter(({ id, state }) => fileChecks.has(id) && (state === "fail" || (id === "icc" && state === "warn")))
      .map(({ id, state }) => `${id}:${state}`);
    if (intent.mode === "exact" && !assessment.aspectRatioMatches) defects.push("geometry:fail");
    if (!assessment.meetsResolution) defects.push("resolution:fail");
    const decision = defects.some(defect => defect.endsWith(":fail"))
      ? "fail"
      : defects.length ? "needs-review" : "pass";
    observed = { decision, defects, ppi: assessment.effectivePpi, findings, assessment, metadata };
  } catch (error) {
    if (!(error instanceof MetadataError)) throw error;
    observed = {
      decision: "needs-review", defects: [`inspection:${error.code}`], ppi: null,
      error: { code: error.code, message: error.message },
    };
  }
  return { observed, elapsedMs: performance.now() - start };
}

const rows = [];
for (const item of cases) {
  const bytes = makeFixture(item);
  const intent = { widthMm: item.widthMm, heightMm: item.heightMm, mode: item.mode };
  rows.push({
    id: item.id, group: item.group, fixtureSha256: hash(bytes), intent,
    expected: { decision: item.decision, defects: item.expected, ppi: item.referencePpi },
    ...await measure(new Blob([bytes]), intent),
  });
}
const agentSmoke = await runAgentExample();
const summary = evaluate(rows);
const out = resolve(process.argv[2] ?? "results/pilot-v1");
const save = (name, value) => writeFile(resolve(out, name), JSON.stringify(value, null, 2) + "\n", { flag: "wx" });
await mkdir(out, { recursive: false });
await save("metadata.json", {
  benchmark: manifest.version,
  manifestSha256: hash(manifestBytes),
  engineRevision,
  checkoutHead: git("rev-parse", "HEAD"),
  policyVersion: PRINT_REQUIREMENTS.version,
  targetPpi: PRINT_REQUIREMENTS.targetPpi,
  executedAt: new Date().toISOString(),
  node: process.version,
  platform: process.platform,
  arch: process.arch,
  externalModelRequests: 0,
});
await save("cases.json", rows);
await save("summary.json", summary);
await save("agent-smoke.json", agentSmoke);
console.log(`${summary.matchedDecisions}/${summary.cases} pilot decisions matched. Results saved to ${out}.`);
if (agentSmoke.result.status !== "complete" || agentSmoke.result.requiresHumanReview !== true ||
    !agentSmoke.result.trace.length) process.exitCode = 1;
