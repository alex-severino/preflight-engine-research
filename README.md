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
