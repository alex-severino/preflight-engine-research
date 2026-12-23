import { decisions, evaluate } from "../evaluate.mjs";

const ratio = (numerator, denominator) => denominator ? numerator / denominator : null;

export function score(rows) {
  const base = evaluate(rows);
  const aggregate = { tp: 0, fp: 0, fn: 0 };
  for (const counts of Object.values(base.perDefect)) {
    for (const label of Object.keys(aggregate)) aggregate[label] += counts[label];
  }
  const { tp, fp, fn } = aggregate;
  const resolved = base.cases - base.escalated;
  const correctResolved = base.confusion.pass.pass + base.confusion.fail.fail;
  const missedBlocking = rows.filter(row =>
    row.observed.decision === "pass" && row.expected.defects.some(defect => defect.endsWith(":fail"))).length;
  const usage = rows.filter(row => row.workflow?.metrics?.usageComplete && row.workflow.metrics.requests > 0);
  const attempted = rows.filter(row => row.workflow && row.workflow.status !== "not-applicable");
  const estimate = usage.reduce((sum, row) => sum + row.workflow.metrics.estimatedUsd, 0);
  const completeCostCoverage = usage.length === attempted.length && attempted.length > 0;
  const statusCounts = {};
  for (const row of rows) {
    if (row.workflow) statusCounts[row.workflow.status] = (statusCounts[row.workflow.status] ?? 0) + 1;
    else if (row.error) statusCounts[row.error] = (statusCounts[row.error] ?? 0) + 1;
  }
  return {
    ...base,
    accuracy: ratio(base.matchedDecisions, base.cases),
    escalationRate: ratio(base.escalated, base.cases),
    resolved, correctResolved,
    resolvedCoverage: ratio(resolved, base.cases),
    resolvedErrorRate: ratio(resolved - correctResolved, resolved),
    blockingCasesReleased: missedBlocking,
    blockingCaseReleaseRate: ratio(missedBlocking, base.expectedFailures),
    cleanFalseRejectionRate: ratio(base.cleanFalseRejections, base.cleanCases),
    micro: { ...aggregate, precision: ratio(tp, tp + fp), recall: ratio(tp, tp + fn), f1: ratio(2 * tp, 2 * tp + fp + fn) },
    statusCounts,
    workflowHumanReview: rows.filter(row => row.workflow?.requiresHumanReview).length,
    workflowClarification: rows.filter(row => row.workflow?.status === "needs-information").length,
    workflowStops: rows.filter(row => row.workflow?.status === "stopped").length,
    guidance: {
      opportunities: rows.reduce((sum, row) => sum + (row.guidance?.expected.length ?? 0), 0),
      provided: rows.reduce((sum, row) => sum + (row.guidance?.matched.length ?? 0), 0),
    },
    cost: {
      attemptedCases: attempted.length, usageCoveredCases: usage.length,
      requestCountWithCompleteUsage: usage.reduce((sum, row) => sum + row.workflow.metrics.requests, 0),
      inputTokensWithCompleteUsage: usage.reduce((sum, row) => sum + row.workflow.metrics.inputTokens, 0),
      outputTokensWithCompleteUsage: usage.reduce((sum, row) => sum + row.workflow.metrics.outputTokens, 0),
      knownEstimateUsd: usage.length ? estimate : null,
      estimatePerAttemptUsd: completeCostCoverage ? ratio(estimate, attempted.length) : null,
      estimatePerCorrectlyResolvedLiveCaseUsd: completeCostCoverage ? ratio(estimate,
        attempted.filter(row => row.observed.decision !== "needs-review" && row.observed.decision === row.expected.decision).length) : null,
    },
  };
}

export function paired(left, right) {
  const rightById = new Map(right.filter(row => row.workflow?.status !== "not-applicable").map(row => [row.id, row]));
  const pairs = left.filter(row => rightById.has(row.id)).map(row => [row, rightById.get(row.id)]);
  for (const [a, b] of pairs) {
    if (a.fixtureSha256 !== b.fixtureSha256 || JSON.stringify(a.expected) !== JSON.stringify(b.expected)) {
      throw new Error(`Incompatible paired observation for ${a.id}.`);
    }
  }
  if (!pairs.length) return { cases: 0 };
  const [a, b] = [0, 1].map(index => score(pairs.map(pair => pair[index])));
  const change = (from, to) => ({
    absolute: from === null || to === null ? null : to - from,
    relative: from === null || to === null || !from ? null : (to - from) / from,
  });
  const agreement = Object.fromEntries(decisions.map(decision => [decision, 0]));
  let decisionChanges = 0;
  for (const [first, second] of pairs) {
    if (first.observed.decision === second.observed.decision) agreement[first.observed.decision]++;
    else decisionChanges++;
  }
  return { cases: pairs.length, agreement, decisionChanges, deterministic: a, comparison: b,
    deltas: {
      accuracy: change(a.accuracy, b.accuracy),
      microPrecision: change(a.micro.precision, b.micro.precision),
      microRecall: change(a.micro.recall, b.micro.recall),
      escalationRate: change(a.escalationRate, b.escalationRate),
      medianLatencyMs: change(a.latencyMs.median, b.latencyMs.median),
    } };
}
