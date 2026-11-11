const RESET_NOTE = "리셋";

export function estimateUsagePercent(previous, next, timestamp) {
  const target = Number(timestamp);
  const previousTime = Number(previous?.recordedAt);
  const previousValue = Number(previous?.usedPercent);
  if (!Number.isFinite(target) || !Number.isFinite(previousTime) || !Number.isFinite(previousValue)) {
    return null;
  }
  if (target < previousTime) return null;
  if (target === previousTime) return result(previousValue, "exact");

  const nextTime = Number(next?.recordedAt);
  const nextValue = Number(next?.usedPercent);
  if (!Number.isFinite(nextTime) || !Number.isFinite(nextValue)) {
    return result(previousValue, "carried");
  }
  if (target === nextTime) return result(nextValue, "exact");
  if (nextTime <= previousTime || target > nextTime) return null;
  if (nextValue < previousValue || String(next?.note || "").includes(RESET_NOTE)) return null;

  const ratio = (target - previousTime) / (nextTime - previousTime);
  return result(previousValue + (nextValue - previousValue) * ratio, "interpolated");
}

function result(value, method) {
  return {
    usedPercent: Math.round(value * 100) / 100,
    method
  };
}
