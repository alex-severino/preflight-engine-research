import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { decisions } from "../evaluate.mjs";
import { extension, fixture, loadProfile, sha256 } from "./fixtures.mjs";
import { defectCodes, loadBenchmark } from "./protocol.mjs";
import { paired, score } from "./score.mjs";

const columns = ["case", "artwork", "width_mm", "height_mm", "placement",
  "decision", "defects", "effective_ppi", "active_seconds", "tool", "notes"];

export function readCsv(text) {
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (char === '"') {
      if (quoted && text[index + 1] === '"') { cell += '"'; index++; }
      else quoted = !quoted;
    } else if (!quoted && char === ",") { row.push(cell); cell = ""; }
    else if (!quoted && char === "\n") {
      row.push(cell.replace(/\r$/, "")); rows.push(row); row = []; cell = "";
    } else cell += char;
  }
  if (quoted) throw new Error("Incomplete quoted CSV field.");
  if (row.length || cell.length) { row.push(cell.replace(/\r$/, "")); rows.push(row); }
  return rows;
}

export async function create(directory, keyPath, { ids, prefix = "R" } = {}) {
  const { manifest, manifestHash } = await loadBenchmark();
  const profile = await loadProfile(process.env.PREFLIGHT_ICC, manifest.profile);
  const seed = process.env.PREFLIGHT_MANUAL_SEED;
  if (!seed) throw new Error("Set PREFLIGHT_MANUAL_SEED to a retained local random seed.");
  const selection = ids ? new Set(ids) : null;
  const cases = manifest.cases.filter(item => !selection || selection.has(item.id));
  if (!cases.length || (selection && (selection.size !== ids.length || cases.length !== selection.size))) {
    throw new Error("Invalid manual case selection.");
  }
  await mkdir(directory);
  await mkdir(resolve(directory, "artwork"));
  const key = {};
  const order = cases.sort((a, b) =>
    sha256(`order:${seed}:${a.id}`).localeCompare(sha256(`order:${seed}:${b.id}`)));
  const rows = [columns.join(",")];
  for (let index = 0; index < order.length; index++) {
    const item = order[index];
    const alias = `${prefix}${String(index + 1).padStart(3, "0")}`;
    const name = `artwork/${alias}.${extension(item.fixture)}`;
    const bytes = fixture(item.fixture, profile);
    await writeFile(resolve(directory, name), bytes, { flag: "wx" });
    const { widthMm, heightMm, mode } = item.intent;
    rows.push([alias, name, widthMm, heightMm, mode, "", "", "", "", "", ""].join(","));
    key[alias] = { id: item.id, name, widthMm, heightMm, mode, fixtureSha256: sha256(bytes) };
  }
  await writeFile(resolve(directory, "worksheet.csv"), rows.join("\n") + "\n", { flag: "wx" });
  const instructions = await readFile(new URL("../../data/MANUAL_REVIEW_GUIDE.md", import.meta.url));
  await writeFile(resolve(directory, "START_HERE.md"), instructions, { flag: "wx" });
  await writeFile(keyPath, JSON.stringify({ manifestHash, rows: key }, null, 2) + "\n", { flag: "wx", mode: 0o600 });
}

function metric(raw, allowMissing = false) {
  if (!raw.trim() && allowMissing) return null;
  const value = Number(raw);
  if (!raw.trim() || !Number.isFinite(value) || value <= 0) throw new Error("Expected a positive number.");
  return value;
}

export async function evaluateManual(worksheetPath, keyPath, deterministicPath, outputPath) {
  const worksheet = readCsv((await readFile(worksheetPath, "utf8")).replace(/^\uFEFF/, ""));
  const key = JSON.parse(await readFile(keyPath, "utf8"));
  const { manifestHash } = await loadBenchmark();
  if (key.manifestHash !== manifestHash) throw new Error("Manual packet and benchmark hash differ.");
  const deterministic = JSON.parse(await readFile(deterministicPath, "utf8"));
  const available = new Map(deterministic.map(row => [row.id, row]));
  if (worksheet.shift()?.join(",") !== columns.join(",")) throw new Error("Unexpected worksheet columns.");
  const seen = new Set(), rows = [];
  for (const row of worksheet) {
    if (row.every(cell => !cell)) continue;
    const [alias, name, width, height, mode, decision, defectText, ppi, seconds, tool] = row;
    const assignment = key.rows[alias];
    if (row.length !== columns.length || !assignment || seen.has(alias) || name !== assignment.name ||
      Math.abs(Number(width) - assignment.widthMm) > 1e-8 || Math.abs(Number(height) - assignment.heightMm) > 1e-8 ||
      !width || !height || !Number.isFinite(Number(width)) || !Number.isFinite(Number(height)) ||
      mode !== assignment.mode) throw new Error(`Invalid or duplicate manual assignment: ${alias}.`);
    seen.add(alias);
    if (!decision && !defectText && !ppi && !seconds && !tool) continue;
    if (!decisions.includes(decision) || !tool.trim()) throw new Error(`Incomplete manual observation: ${alias}.`);
    const defects = defectText.split("|").map(value => value.trim()).filter(Boolean);
    if (defects.some(value => !defectCodes.includes(value)) || defects.length !== new Set(defects).size) {
      throw new Error(`Invalid defect code for ${alias}.`);
    }
    const matched = available.get(assignment.id);
    if (!matched || matched.fixtureSha256 !== assignment.fixtureSha256) throw new Error(`Missing matched case for ${alias}.`);
    rows.push({ id: matched.id, group: matched.group, fixtureSha256: matched.fixtureSha256, expected: matched.expected,
      observed: { decision, defects, ppi: metric(ppi, true) }, elapsedMs: metric(seconds) * 1000 });
  }
  if (!rows.length) throw new Error("The worksheet has no completed manual observations.");
  await writeFile(outputPath, JSON.stringify({ assigned: Object.keys(key.rows).length, completed: rows.length,
    summary: score(rows), pairs: paired(deterministic, rows), observations: rows }, null, 2) + "\n", { flag: "wx" });
}

if (import.meta.main) {
  const [command, ...args] = process.argv.slice(2);
  if (command === "create" && args.length === 2) await create(...args);
  else if (command === "score" && args.length === 4) await evaluateManual(...args);
  else throw new Error("Use manual.mjs create DIRECTORY KEY or manual.mjs score WORKSHEET KEY DETERMINISTIC OBSERVATIONS.");
}
