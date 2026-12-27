import type { SoldMarketEvidence } from "./market-model"

const day = 86_400_000

/** Build recent completed-month evidence from accepted individual sales already
 * loaded by the valuation worker. Do not mix an event with an overlapping
 * aggregate (even across sources), nor extrapolate a month from a rolling total. */
export function buildExternalMonthlySoldEvidence(
  events: SoldMarketEvidence[],
  aggregates: SoldMarketEvidence[],
  asOfDate: string,
): SoldMarketEvidence[] {
  const asOf = Date.parse(asOfDate + "T00:00:00Z")
  const cutoff = new Date(asOf)
  const oldest = Date.UTC(cutoff.getUTCFullYear(), cutoff.getUTCMonth() - 6, 1)
  const monthStartNow = Date.UTC(cutoff.getUTCFullYear(), cutoff.getUTCMonth(), 1)
  const groups = new Map<string, SoldMarketEvidence[]>()
  const seen = new Set<string>()
  for (const event of events) {
    const date = Date.parse(event.periodEnd + "T00:00:00Z")
    if (event.grain !== "event" || event.periodStart !== event.periodEnd ||
        !Number.isFinite(date) || date < oldest || date >= monthStartNow ||
        !Number.isFinite(event.averagePriceEUR) || event.averagePriceEUR <= 0 ||
        event.salesCount !== 1 || seen.has(event.stableId)) continue
    if (aggregates.some((row) => row.periodStart <= event.periodEnd && row.periodEnd >= event.periodStart)) continue
    seen.add(event.stableId)
    const month = event.periodEnd.slice(0, 7)
    const key = event.sourceId + "|" + month
    const bucket = groups.get(key) ?? []
    bucket.push(event)
    groups.set(key, bucket)
  }
  return [...groups.values()].map((rows) => {
    const sourceId = rows[0].sourceId
    const month = rows[0].periodEnd.slice(0, 7)
    const [y, m] = month.split("-").map(Number)
    const prices = rows.map((row) => row.averagePriceEUR).sort((a, b) => a - b)
    const middle = Math.floor(prices.length / 2)
    const median = prices.length % 2 ? prices[middle] : (prices[middle - 1] + prices[middle]) / 2
    return {
      stableId: "external-month|" + sourceId + "|" + month, sourceId,
      averagePriceEUR: Math.round(median * 100) / 100, salesCount: rows.length,
      periodStart: month + "-01", periodEnd: new Date(Date.UTC(y, m, 1) - day).toISOString().slice(0, 10),
      grain: "monthly" as const,
      evidenceGrade: rows.every((row) => row.evidenceGrade === "verified") ? "verified" as const : "indicative" as const,
    }
  })
}

/** Multiple research queries for the same source/month may cover the same
 * sales. Prefer one verified or broader sample instead of counting it twice. */
export function uniqueMonthlySoldEvidence(rows: SoldMarketEvidence[]): SoldMarketEvidence[] {
  const groups = new Map<string, SoldMarketEvidence>()
  for (const row of rows) {
    if (row.grain !== "monthly" || row.salesCount <= 0 ||
        !Number.isFinite(row.averagePriceEUR) || row.averagePriceEUR <= 0) continue
    const key = row.sourceId + "|" + row.periodStart.slice(0, 7)
    const previous = groups.get(key)
    const quality = (value: SoldMarketEvidence) => value.evidenceGrade === "verified" ? 1 : 0
    if (!previous || quality(row) > quality(previous) ||
      (quality(row) === quality(previous) && (row.salesCount > previous.salesCount ||
        (row.salesCount === previous.salesCount && row.stableId < previous.stableId)))) groups.set(key, row)
  }
  return [...groups.values()]
}
