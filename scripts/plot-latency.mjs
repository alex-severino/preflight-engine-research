import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const directory = resolve(process.argv[2] ?? "results/pilot-v1");
const rows = JSON.parse(await readFile(resolve(directory, "cases.json"), "utf8"));
const maximum = Math.max(1, Math.ceil(Math.max(...rows.map(row => row.elapsedMs))));
const chartHeight = 94 + rows.length * 28;
const plotLeft = 220;
const plotWidth = 380;
const scale = value => plotLeft + value * plotWidth / maximum;
const escape = value => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const bars = rows.map(({ id, elapsedMs }, index) => {
  const y = 64 + index * 28;
  const right = scale(elapsedMs);
  return `  <text x="204" y="${y + 5}" text-anchor="end">${escape(id)}</text>
  <rect x="${plotLeft}" y="${y - 7}" width="${right - plotLeft}" height="14" rx="2" fill="#1d6f72"/>
  <text x="${right + 8}" y="${y + 5}">${elapsedMs.toFixed(2)}</text>`;
}).join("\n");
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="680" height="${chartHeight}" viewBox="0 0 680 ${chartHeight}" role="img" aria-labelledby="title desc">
  <title id="title">Deterministic pilot latency per case</title>
  <desc id="desc">Milliseconds for one in-memory run per synthetic case. Exact values are also stored in cases.json.</desc>
  <rect width="680" height="${chartHeight}" fill="white"/>
  <g font-family="system-ui, sans-serif" font-size="13" fill="#233139">
  <text x="20" y="29" font-size="18" font-weight="600">Deterministic pilot latency (ms)</text>
  <line x1="${plotLeft}" x2="${plotLeft}" y1="53" y2="${chartHeight - 47}" stroke="#afb8bd"/>
${bars}
  </g>
</svg>
`;
await writeFile(resolve(directory, "latency.svg"), svg);
