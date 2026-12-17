export const CREDIT_LIMIT = 62500;
const START = Date.parse("2026-12-18T00:00:00+09:00") / 1000;
export const CREDIT_END = Date.parse("2027-01-01T00:00:00+09:00") / 1000;

export function creditPercent(remaining) {
  if ((typeof remaining !== "number" && typeof remaining !== "string") ||
      String(remaining).trim() === "" || !Number.isFinite(Number(remaining)) ||
      remaining < 0 || remaining > CREDIT_LIMIT) {
    throw new Error("크레딧 잔여량(balance)은 0 이상 62500 이하여야 합니다.");
  }
  return (CREDIT_LIMIT - Number(remaining)) * 100 / CREDIT_LIMIT;
}

// Apply simultaneous readings together, regardless of ingestion order.
export function creditSegments(weeks, credits, range, now = Date.now() / 1000) {
  if (now < START || now >= CREDIT_END || range.end <= START) return [];
  const changes = new Map();
  for (const point of [...weeks, ...credits]) {
    if (point.usageType === "credit" && point.actualRecordedAt < START) continue;
    const time = point.timestamp;
    if (!changes.has(time)) changes.set(time, {});
    changes.get(time)[point.usageType] = point;
  }

  const segments = [];
  let full = false;
  let latest;
  let active;
  const end = Math.min(range.end, CREDIT_END);
  for (const time of [...changes.keys()].sort((a, b) => a - b)) {
    if (time >= end) break;
    const { week, credit } = changes.get(time);
    if (week) full = week.value === 100;
    if (credit) latest = credit;
    if (!full || !latest) {
      if (active) active.end = time;
      active = null;
      continue;
    }
    if (!active) {
      active = { points: [], end };
      segments.push(active);
    }
    if (credit) active.points.push(credit);
    else if (!active.points.length) {
      active.points.push({ ...latest, timestamp: time, synthetic: true });
    }
  }
  return segments;
}
