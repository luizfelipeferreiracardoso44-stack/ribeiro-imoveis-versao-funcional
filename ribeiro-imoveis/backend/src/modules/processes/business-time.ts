function parts(date: Date) {
  // São José dos Pinhais usa UTC-3 e não adota horário de verão atualmente.
  const local = new Date(date.getTime() - 3 * 60 * 60 * 1000);
  const year = local.getUTCFullYear();
  const month = String(local.getUTCMonth() + 1).padStart(2, "0");
  const day = String(local.getUTCDate()).padStart(2, "0");
  const weekday = local.getUTCDay();
  return {
    dateKey: `${year}-${month}-${day}`,
    hour: local.getUTCHours(),
    weekday: weekday === 0 || weekday === 6 ? "weekend" : "weekday",
  };
}

export function calculateBusinessMinutes(start: Date, end: Date, holidays: Set<string>) {
  if (end <= start) return 0;
  let total = 0;
  let cursor = new Date(Math.ceil(start.getTime() / 60_000) * 60_000);
  const stop = end.getTime();
  while (cursor.getTime() < stop) {
    const local = parts(cursor);
    const weekday = local.weekday === "weekday";
    const workingHour = local.hour >= 8 && local.hour < 18;
    if (weekday && workingHour && !holidays.has(local.dateKey)) total++;
    cursor = new Date(cursor.getTime() + 60_000);
  }
  return total;
}

export function getSlaStatus(elapsedMinutes: number) {
  if (elapsedMinutes <= 36 * 60) return "GREEN";
  if (elapsedMinutes <= 48 * 60) return "YELLOW";
  return "RED";
}

export function buildProcessSla(visitCompletedAt: Date | null, keysDeliveredAt: Date | null, holidays: Set<string>) {
  if (!visitCompletedAt) return { status: "NOT_STARTED", elapsedMinutes: 0, elapsedHours: 0, targetHours: 48 };
  const elapsedMinutes = calculateBusinessMinutes(visitCompletedAt, keysDeliveredAt ?? new Date(), holidays);
  return {
    status: getSlaStatus(elapsedMinutes),
    elapsedMinutes,
    elapsedHours: Math.round((elapsedMinutes / 60) * 10) / 10,
    targetHours: 48,
    completed: Boolean(keysDeliveredAt),
  };
}
