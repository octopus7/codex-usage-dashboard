export function hasUsageDataInRange(data, usageType) {
  const count = Number(data?.counts?.[usageType]);
  if (Number.isFinite(count)) return count > 0;
  return Array.isArray(data?.series?.[usageType]) && data.series[usageType].length > 0;
}

export function availableUsageTypes(data, usageTypes) {
  return usageTypes.filter((usageType) => hasUsageDataInRange(data, usageType));
}
