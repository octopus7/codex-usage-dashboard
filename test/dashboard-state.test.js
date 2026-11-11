import assert from "node:assert/strict";
import test from "node:test";

import {
  availableUsageTypes,
  hasUsageDataInRange
} from "../public/dashboard-state.js";

test("hides the five-hour series when the selected range has no five-hour records", () => {
  const data = {
    counts: { "5h": 0, week: 14 },
    series: { "5h": [], week: [{ id: 1 }] }
  };

  assert.equal(hasUsageDataInRange(data, "5h"), false);
  assert.deepEqual(availableUsageTypes(data, ["5h", "week"]), ["week"]);
});

test("shows the five-hour series again for a historical range with records", () => {
  const data = {
    counts: { "5h": 8, week: 5 },
    series: { "5h": [{ id: 2 }], week: [{ id: 3 }] }
  };

  assert.equal(hasUsageDataInRange(data, "5h"), true);
  assert.deepEqual(availableUsageTypes(data, ["5h", "week"]), ["5h", "week"]);
});

test("accepts numeric string counts and falls back to real series rows", () => {
  assert.equal(hasUsageDataInRange({ counts: { "5h": "2" } }, "5h"), true);
  assert.equal(
    hasUsageDataInRange({ series: { "5h": [{ id: 4 }] } }, "5h"),
    true
  );
  assert.equal(hasUsageDataInRange({ series: { "5h": [] } }, "5h"), false);
});
