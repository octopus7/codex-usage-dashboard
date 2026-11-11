import assert from "node:assert/strict";
import test from "node:test";

import { estimateUsagePercent } from "../src/usage-interpolation.js";

const row = (recordedAt, usedPercent, note = null) => ({ recordedAt, usedPercent, note });

test("linearly interpolates between adjacent usage measurements", () => {
  assert.deepEqual(
    estimateUsagePercent(row(100, 10), row(200, 30), 150),
    { usedPercent: 20, method: "interpolated" }
  );
});

test("uses the exact measured value at a known timestamp", () => {
  const exact = row(200, 17);
  assert.deepEqual(
    estimateUsagePercent(exact, exact, 200),
    { usedPercent: 17, method: "exact" }
  );
});

test("does not estimate before the first known measurement", () => {
  assert.equal(estimateUsagePercent(null, row(200, 17), 150), null);
});

test("carries the latest value forward when no later measurement exists", () => {
  assert.deepEqual(
    estimateUsagePercent(row(100, 17), null, 250),
    { usedPercent: 17, method: "carried" }
  );
});

test("does not interpolate across a numeric reset", () => {
  assert.equal(estimateUsagePercent(row(100, 80), row(200, 5), 150), null);
});

test("does not interpolate across a reset note", () => {
  assert.equal(
    estimateUsagePercent(row(100, 10), row(200, 30, "티보리셋"), 150),
    null
  );
});
