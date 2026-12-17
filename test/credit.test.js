import assert from "node:assert/strict";
import test from "node:test";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { CREDIT_END, creditPercent, creditSegments } from "../public/credit.js";
import worker from "../src/worker.js";

const start = Date.parse("2026-12-18T00:00:00+09:00") / 1000;
const range = { start, end: start + 100 };
const point = (usageType, offset, value) => ({
  usageType, timestamp: start + offset, actualRecordedAt: start + offset, value
});

test("credit usage spans the same 0–100 scale as weekly usage", () => {
  assert.deepEqual([62500, 31250, 0].map(creditPercent), [0, 50, 100]);
  for (const invalid of [-1, 62501, null, undefined, " ", false, "bad"]) {
    assert.throws(() => creditPercent(invalid));
  }
});

test("split credits at weekly resets and expire at midnight KST", () => {
  const weeks = [[0, 99], [10, 100], [40, 0], [60, 100]].map(([t,v]) => point("week", t, v));
  const credits = [0, 20, 40, 60].map((t) => point("credit", t, t));
  const segments = creditSegments(weeks, credits, range, start);
  assert.deepEqual(segments.map(s => [s.points.map(p => p.timestamp - start), s.end - start]),
    [[[10, 20], 40], [[60], 100]]);
  assert.deepEqual(creditSegments(weeks, credits, range, start - 1), []);
  assert.deepEqual(creditSegments(weeks, credits, range, CREDIT_END), []);
  assert.deepEqual(creditSegments(weeks, [point("credit", -1, 20)], range, start), []);
  assert.deepEqual(creditSegments([], credits, range, start), []);
  assert.equal(creditSegments(weeks, credits, { start, end: CREDIT_END + 60 }, CREDIT_END - 1).at(-1).end, CREDIT_END);
});

test("migrate existing data, ingest balances and retain the first full week reading in a bucket", async (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  for (const file of readdirSync("migrations").sort()) {
    if (file.startsWith("0005")) {
      db.exec(`INSERT INTO codex_usage (usage_type, recorded_at, used_percent) VALUES ('week', ${start}, 99)`);
    }
    db.exec(readFileSync("migrations/" + file, "utf8"));
  }
  const env = {
    INGEST_TOKEN: "test",
    DB: {
      prepare: sql => ({ bind: (...args) => () => ({ results: db.prepare(sql).all(...args) }) }),
      batch: statements => statements.map(run => run())
    }
  };
  const url = "https://example.com/api/usage";
  const post = items => worker.fetch(new Request(url, {
    method: "POST", headers: { Authorization: "Bearer test", "Content-Type": "application/json" },
    body: JSON.stringify(items)
  }), env);
  const response = await post([
    { usageType: "week", recordedAt: start + 1, usedPercent: 100 },
    { usageType: "week", recordedAt: start + 2, usedPercent: 100 },
    { usageType: "credit", recordedAt: start + 1, balance: 31250 },
    { usageType: "credit", recordedAt: start + 2, balance: 0 }
  ]);
  assert.equal(response.status, 201);
  assert.equal((await response.json()).acceptedByType.credit, 2);
  assert.equal((await post({ usageType: "credit", balance: -1 })).status, 400);
  assert.equal((await post({ usageType: "credit", balance: 56093.8975, recordedAt: 1797521102 })).status, 201);
  const row = db.prepare("SELECT balance, used_percent FROM codex_usage WHERE recorded_at = 1797521102").get();
  assert.equal(row.balance, 56093.8975);
  assert.ok(Math.abs(row.used_percent - 10.249764) < 1e-10);
  const result = await worker.fetch(new Request(`${url}?start=${start}&end=${range.end}&bucket=60`), env);
  const data = await result.json();
  assert.equal(data.totalCount, 5);
  assert.deepEqual(data.series.week.map(r => r.usedPercent), [99, 100, 100]);
  assert.deepEqual(data.series.credit.map(r => r.usedPercent), [50, 100]);
});
