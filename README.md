# Preflight Engine Research

An offline research lab that exercises the existing Giclée Club print preflight engine. The first pilot measures how well its metadata checks and print geometry agree with reference labels on synthetic files.

- [Pilot report](REPORT.md)
- [Protocol and engine audit](PROTOCOL.md)
- [Case manifest](data/pilot-v1.json)
- [Recorded pilot output](results/pilot-v1/summary.json)

## Reproduce

Use Node.js 24 or later and a local Giclée Club Git checkout containing commit `780fb76db07baa8b3f91c783b0385975b569ea00`. The runner checks that the relevant engine files match that revision, so a different checkout HEAD is fine when those files agree. The default path assumes this research clone lives inside `lovelace-brief`, with `gicleeclub` beside it. For any other layout, set `GICLEECLUB_REPO` to the local source path.

```sh
npm test
GICLEECLUB_REPO=/path/to/gicleeclub npm run pilot -- results/pilot-reproduction
node scripts/plot-latency.mjs results/pilot-reproduction
```

Choose a fresh output directory under `results/`, or supply an absolute path whose parent exists. The runner writes case observations and fixture hashes, a summary, environment metadata and the upstream simulated agent trace. Fixture generation and labels are fixed. Timing and run metadata will vary. The run requires no package installation, browser, API key or network access. Source access is required because the research repository uses the existing engine in place.

## Phase 2

- [Technical report](PHASE2_REPORT.md)
- [Frozen protocol](PHASE2_PROTOCOL.md) and [dataset](data/held-out-v2.json)
- [Pilot label audit](data/PILOT_LABEL_AUDIT.md) and [first expansion audit](data/EXPANSION_LABEL_AUDIT.md)
- [Local engine adapter contract](LOCAL_ADAPTER.md)

Use the archived v2 observations to reproduce scores and charts without engine access.

```sh
npm test
node scripts/phase2/report-artifacts.mjs results/held-out-v2-deterministic
```

To rerun the actual deterministic engine, point at a local adapter and use a fresh destination.

```sh
PREFLIGHT_ADAPTER=.local/giclee-adapter.mjs node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/phase2/run.mjs deterministic .local/deterministic-reproduction
```

The public fixture generator needs the [ICC sRGB2014 profile](https://registry.color.org/rgb-registry/srgbprofiles) at `PREFLIGHT_ICC`. Use the February 2015 v2 version matching the manifest's SHA-256 digest. The artworks are original procedural patterns. The ICC keeps its own rights and copyright tags. For exact PNG compressed-byte reproduction use the recorded Node.js and zlib versions. The primary manifest was frozen before execution in commit `5df0185`. The first expansion's frozen code and results are at `e5ce0fc`.

For an authorized local live run, first configure the credential described in the adapter contract. Keep live output in the ignored local directory.

```sh
PREFLIGHT_ADAPTER=.local/giclee-adapter.mjs PREFLIGHT_LIVE_EXPERIMENT=held-out-v2 \
  node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/phase2/run.mjs live .local/live-v2 results/held-out-v2-deterministic/cases.json
node scripts/phase2/report-artifacts.mjs results/held-out-v2-deterministic .local/live-v2
```

The reviewer receives only the artwork, worksheet and [manual instructions](data/MANUAL_REVIEW_GUIDE.md). Keep the assignment key and the completed worksheet local. Once the reviewer returns the CSV, the prepared evaluator joins it to the matched deterministic cases and scores both arms.

```sh
node scripts/phase2/manual.mjs score .local/completed.csv .local/manual-key-v2.json \
  results/held-out-v2-deterministic/cases.json .local/manual-results-v2.json
```
