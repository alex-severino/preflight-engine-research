import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { decisions } from "../evaluate.mjs";
import { loadBenchmark } from "./protocol.mjs";
import { paired, score } from "./score.mjs";

const [directory = "results/held-out-v2-deterministic", liveDirectory] = process.argv.slice(2);
const read = async (directory, filename) => JSON.parse(await readFile(resolve(directory, filename), "utf8"));
const { manifest, manifestHash } = await loadBenchmark();
const metadata = await read(directory, "metadata.json");
assert.equal(metadata.manifestHash, manifestHash);
const rows = await read(directory, "cases.json");
const references = new Map(manifest.cases.map(item => [item.id, item.reference]));
assert.equal(rows.length, references.size);
assert.equal(new Set(rows.map(row => row.id)).size, references.size);
for (const row of rows) assert.deepEqual(row.expected, references.get(row.id));
const summary = score(rows);
assert.deepEqual(summary, await read(directory, "summary.json"));

const figures = resolve(directory, "figures");
await mkdir(figures, { recursive: true });
const svg = (title, description, body, height = 340) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="620" height="${height}" viewBox="0 0 620 ${height}" role="img" aria-labelledby="title desc">
<title id="title">${title}</title><desc id="desc">${description}</desc>
<rect width="620" height="${height}" fill="white"/>
<g font-family="system-ui, sans-serif" font-size="14" fill="#172b34">
<text x="24" y="32" font-size="20" font-weight="650">${title}</text>
${body}
</g>
</svg>
`;

const labels = ["Pass", "Fail", "Needs review"];
const cells = [];
for (const [y, expected] of decisions.entries()) {
  for (const [x, observed] of decisions.entries()) {
    const count = summary.confusion[expected][observed];
    const left = 170 + x * 130, top = 102 + y * 65;
    const fill = count ? observed === expected ? "#d1e9df" : "#f8d9c5" : "#f0f3f4";
    cells.push(`<rect x="${left}" y="${top}" width="120" height="57" rx="4" fill="${fill}"/>
<text x="${left + 60}" y="${top + 34}" text-anchor="middle" font-size="19">${count}</text>`);
  }
}
await writeFile(resolve(figures, "confusion.svg"), svg("Deterministic routing", "Three-way confusion matrix for all benchmark cases.",
  `<text x="24" y="87" font-weight="600">Reference</text><text x="360" y="58" text-anchor="middle" font-weight="600">Observed</text>
${labels.map((label, i) => `<text x="${230 + i * 130}" y="87" text-anchor="middle">${label}</text>
<text x="24" y="${136 + i * 65}">${label}</text>`).join("\n")}
${cells.join("\n")}`, 315));

const bins = [[0, 1], [1, 2], [2, 4], [4, 8], [8, 16], [16, Infinity]];
const counts = bins.map(([start, end]) => rows.filter(({ elapsedMs }) => elapsedMs >= start && elapsedMs < end).length);
const ceiling = Math.max(...counts);
await writeFile(resolve(figures, "latency.svg"), svg("Local deterministic latency", "Counts by latency band in milliseconds.",
  `<text x="24" y="57">One in-process observation per synthetic case</text>
${counts.map((count, index) => {
    const x = 74 + index * 80, height = count * 155 / ceiling;
    const [from, to] = bins[index], label = Number.isFinite(to) ? `${from}–&lt;${to}` : `${from}+`;
    return `<rect x="${x}" y="${240 - height}" width="49" height="${height}" rx="3" fill="#26746d"/>
<text x="${x + 24}" y="${230 - height}" text-anchor="middle">${count}</text>
<text x="${x + 24}" y="266" text-anchor="middle">${label}</text>`;
  }).join("\n")}
<line x1="57" x2="555" y1="241" y2="241" stroke="#a1aeb6"/>
<text x="306" y="298" text-anchor="middle">Elapsed time (ms)</text>`, 320));

const csv = rows => rows.map(row => row.join(",")).join("\n") + "\n";
await writeFile(resolve(directory, "defects.csv"), csv([
  ["defect", "tp", "fp", "fn", "tn", "precision", "recall", "f1"],
  ...Object.entries(summary.perDefect).map(([defect, values]) => [defect, ...Object.values(values)]),
]));
if (liveDirectory) {
  const live = await read(liveDirectory, "cases.json");
  const liveMetadata = await read(liveDirectory, "metadata.json");
  assert.equal(liveMetadata.manifestHash, metadata.manifestHash);
  const compare = paired(rows, live);
  assert.deepEqual(compare, await read(liveDirectory, "paired.json"));
  if (compare.cases) {
    await writeFile(resolve(liveDirectory, "comparison.csv"), csv([
      ["measure", "deterministic", "hybrid", "absolute_change", "relative_change", "paired_cases"],
      ...Object.entries(compare.deltas).map(([measure, delta]) => {
        const metric = arm => ({
          accuracy: arm.accuracy, microPrecision: arm.micro.precision, microRecall: arm.micro.recall,
          escalationRate: arm.escalationRate, medianLatencyMs: arm.latencyMs.median,
        })[measure];
        return [measure, metric(compare.deterministic), metric(compare.comparison), delta.absolute, delta.relative, compare.cases];
      }),
    ]));
  }
}
console.log(`Verified ${rows.length} frozen references and regenerated report artifacts.`);
