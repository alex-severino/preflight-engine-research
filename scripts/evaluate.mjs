export const decisions = ["pass", "fail", "needs-review"];

export function defectMetrics(rows, defect) {
  const counts = { tp: 0, fp: 0, fn: 0, tn: 0 };
  for (const { expected, observed } of rows) {
    const labelled = expected.defects.includes(defect);
    const detected = observed.defects.includes(defect);
    counts[labelled ? (detected ? "tp" : "fn") : (detected ? "fp" : "tn")]++;
  }
  const { tp, fp, fn } = counts;
  const divide = (numerator, denominator) => denominator ? numerator / denominator : null;
  return {
    ...counts,
    precision: divide(tp, tp + fp),
    recall: divide(tp, tp + fn),
    f1: divide(2 * tp, 2 * tp + fp + fn),
  };
}

export function evaluate(rows) {
  if (!rows.length) throw new Error("The benchmark has no cases.");
  const confusion = Object.fromEntries(decisions.map(expected => [
    expected, Object.fromEntries(decisions.map(actual => [actual, 0])),
  ]));
  const defects = new Set();
  const errors = [];
  let missingPpi = 0;
  let unexpectedPpi = 0;
  for (const { expected, observed } of rows) {
    confusion[expected.decision][observed.decision]++;
    for (const defect of [...expected.defects, ...observed.defects]) defects.add(defect);
    if (expected.ppi === null) unexpectedPpi += Number(observed.ppi !== null);
    else if (observed.ppi === null) missingPpi++;
    else errors.push(Math.abs(expected.ppi - observed.ppi));
  }
  const latency = rows.map(row => row.elapsedMs).sort((a, b) => a - b);
  const middle = Math.floor(latency.length / 2);
  const median = latency.length % 2 ? latency[middle] : (latency[middle - 1] + latency[middle]) / 2;
  return {
    cases: rows.length,
    matchedDecisions: decisions.reduce((sum, decision) => sum + confusion[decision][decision], 0),
    confusion,
    escalated: decisions.reduce((sum, decision) => sum + confusion[decision]["needs-review"], 0),
    cleanCases: rows.filter(row => row.expected.decision === "pass").length,
    cleanFalseRejections: confusion.pass.fail,
    expectedFailures: rows.filter(row => row.expected.decision === "fail").length,
    failuresMarkedPass: confusion.fail.pass,
    perDefect: Object.fromEntries([...defects].sort().map(defect => [defect, defectMetrics(rows, defect)])),
    ppi: {
      compared: errors.length, missingPpi, unexpectedPpi, meanAbsoluteError: errors.length
        ? errors.reduce((sum, error) => sum + error, 0) / errors.length
        : null,
    },
    latencyMs: { median, p95NearestRank: latency[Math.ceil(latency.length * 0.95) - 1] },
  };
}
