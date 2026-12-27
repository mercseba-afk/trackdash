// UI-only provenance for an observed SOLD trend. Not another price engine.
// Only explicitly stored, corroborated before/after sold windows can be used.
// Never reverse-calculate a historical price from current Market Value or ASK.
export type CollectorSoldTrendComparison = {
  previousAverageEUR: number
  recentAverageEUR: number
  previousSaleCount: number
  recentSaleCount: number
  windowMonths: 1 | 3 | 6 | 12
  capturedAt: string
}

type StoredCollectorTrend = {
  percent: number | null
  windowMonths: number | null
  basis: "sold" | "market_value" | null
  updatedAt: string | null
}

function object(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null
}

function positive(value: unknown): number | null {
  if (typeof value !== "number" && typeof value !== "string") return null
  const n = Number(value)
  return Number.isFinite(n) && n > 0 ? n : null
}

export function getCollectorSoldTrendComparison(
  rawPayload: unknown,
  capturedAt: string,
  trend: StoredCollectorTrend,
): CollectorSoldTrendComparison | null {
  if (trend.basis !== "sold" || trend.percent == null || trend.windowMonths == null || !trend.updatedAt) return null

  // Compare to the exact audit that originated the persisted trend. A new scan
  // must not silently assign old baseline prices to a newer trend.
  const evidenceTimestamp = Date.parse(capturedAt)
  const trendTimestamp = Date.parse(trend.updatedAt)
  if (!Number.isFinite(evidenceTimestamp) || !Number.isFinite(trendTimestamp) ||
      Math.abs(evidenceTimestamp - trendTimestamp) > 60_000) return null

  const evidence = object(object(rawPayload)?.trend_evidence)
  const before = object(evidence?.previous_window)
  const after = object(evidence?.recent_window)
  const previousAverageEUR = positive(before?.average_eur)
  const recentAverageEUR = positive(after?.average_eur)
  const previousSaleCount = positive(before?.sales_count)
  const recentSaleCount = positive(after?.sales_count)
  const recordedPercent = evidence?.trend_percent
  const windowMonths = evidence?.trend_window_months

  if (previousAverageEUR == null || recentAverageEUR == null ||
      previousSaleCount == null || recentSaleCount == null ||
      typeof recordedPercent !== "number" ||
      windowMonths !== trend.windowMonths ||
      ![1, 3, 6, 12].includes(windowMonths)) return null

  const calculatedPercent = ((recentAverageEUR - previousAverageEUR) / previousAverageEUR) * 100
  if (!Number.isFinite(calculatedPercent) ||
      Math.abs(calculatedPercent - recordedPercent) > 0.25 ||
      Math.abs(recordedPercent - trend.percent) > 0.025) return null

  return {
    previousAverageEUR,
    recentAverageEUR,
    previousSaleCount,
    recentSaleCount,
    windowMonths: windowMonths as 1 | 3 | 6 | 12,
    capturedAt,
  }
}


export type SoldTrendMonth = { month: string; soldAnchorEUR: number; salesCount: number }
export const SOLD_TREND_MAX_AGE_MS = 90 * 86_400_000

/** Compare two non-overlapping calendar windows from observed SOLD only.
 * Missing months are unknown, not zero sales. Require at least three observed
 * sales in each window and a completed, recent latest month. */
export function compareSoldMonths(points: SoldTrendMonth[], now: number): CollectorSoldTrendComparison | null {
  const valid = new Map<number, SoldTrendMonth>()
  for (const point of points) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(point.month) ||
      !Number.isFinite(point.soldAnchorEUR) || point.soldAnchorEUR <= 0 ||
      !Number.isInteger(point.salesCount) || point.salesCount <= 0) continue
    const [year, month] = point.month.split("-").map(Number)
    const end = Date.UTC(year, month, 1) - 1
    if (end >= now) continue
    const index = year * 12 + month - 1
    if (valid.has(index)) return null // ambiguous duplicate month
    valid.set(index, point)
  }
  if (!valid.size) return null
  const latest = Math.max(...valid.keys())
  const end = Date.UTC(Math.floor(latest / 12), latest % 12 + 1, 1) - 1
  if (now - end > SOLD_TREND_MAX_AGE_MS) return null
  function window(from: number, to: number) {
    const rows = [...valid.entries()].filter(([index]) => index >= from && index <= to).map(([, row]) => row)
    const count = rows.reduce((sum, row) => sum + row.salesCount, 0)
    // Keep established sqrt-volume weighting of monthly SOLD anchors.
    const weight = rows.reduce((sum, row) => sum + Math.sqrt(row.salesCount), 0)
    const value = rows.reduce((sum, row) => sum + row.soldAnchorEUR * Math.sqrt(row.salesCount), 0) / weight
    return { count, average: Math.round(value * 100) / 100 }
  }
  for (const months of [3, 1] as const) {
    const recent = window(latest - months + 1, latest)
    const previous = window(latest - 2 * months + 1, latest - months)
    if (recent.count < 3 || previous.count < 3 || previous.average <= 0) continue
    return {
      previousAverageEUR: previous.average, recentAverageEUR: recent.average,
      previousSaleCount: previous.count, recentSaleCount: recent.count,
      windowMonths: months, capturedAt: new Date(end).toISOString(),
    }
  }
  return null
}

export function soldComparisonPercent(comparison: CollectorSoldTrendComparison): number {
  return Math.round((comparison.recentAverageEUR / comparison.previousAverageEUR - 1) * 10000) / 100
}

export function soldTrendDeadline(comparison: CollectorSoldTrendComparison | null | undefined): number | null {
  if (!comparison) return null
  const end = Date.parse(comparison.capturedAt)
  return Number.isFinite(end) ? end + SOLD_TREND_MAX_AGE_MS : 0
}
