import type { SoldMarketEvidence } from "./market-model"

const DAY_MS = 86_400_000
const CURRENT_SOLD_MAX_AGE_DAYS = 365

function dateMs(value: string): number {
  const parsed = Date.parse(`${value}T00:00:00Z`)
  if (!Number.isFinite(parsed)) throw new Error(`Invalid date: ${value}`)
  return parsed
}

function ageDays(date: string, asOfDate: string): number {
  return Math.max(0, (dateMs(asOfDate) - dateMs(date)) / DAY_MS)
}

function canFeedCurrentSoldAnchor(evidence: SoldMarketEvidence, asOfDate: string): boolean {
  if (evidence.grain === "full_history") return false
  if (ageDays(evidence.periodEnd, asOfDate) > CURRENT_SOLD_MAX_AGE_DAYS) return false
  return evidence.salesCount > 0 && evidence.averagePriceEUR > 0
}

function spanDays(row: SoldMarketEvidence): number {
  return Math.max(0, (dateMs(row.periodEnd) - dateMs(row.periodStart)) / DAY_MS)
}

function totalSales(rows: SoldMarketEvidence[]): number {
  return rows.reduce((sum, row) => sum + Math.max(0, row.salesCount), 0)
}

function chooseHistoricalFallback(rows: SoldMarketEvidence[], asOfDate: string): SoldMarketEvidence | null {
  return rows
    .filter(
      (row) =>
        row.grain === "full_history" &&
        row.salesCount >= 5 &&
        row.averagePriceEUR > 0 &&
        ageDays(row.periodEnd, asOfDate) <= CURRENT_SOLD_MAX_AGE_DAYS,
    )
    .sort((a, b) => {
      const dateCompare = b.periodEnd.localeCompare(a.periodEnd)
      if (dateCompare !== 0) return dateCompare
      if ((a.sellerCount ?? 0) !== (b.sellerCount ?? 0)) return (b.sellerCount ?? 0) - (a.sellerCount ?? 0)
      return b.salesCount - a.salesCount
    })[0] ?? null
}

function preserveKnownSingleSellerConcentration(
  row: SoldMarketEvidence,
  sourceRows: SoldMarketEvidence[],
): SoldMarketEvidence {
  if (row.sellerCount != null) return row

  const provesSingleSeller = sourceRows.some(
    (candidate) =>
      candidate.grain === "full_history" &&
      candidate.sellerCount === 1 &&
      candidate.periodStart <= row.periodStart &&
      candidate.periodEnd >= row.periodEnd,
  )

  return provesSingleSeller ? { ...row, sellerCount: 1 } : row
}

function chooseRollingWindow(rows: SoldMarketEvidence[], asOfDate: string): SoldMarketEvidence | null {
  const rolling = rows
    .filter(
      (row) =>
        row.grain === "rolling_window" &&
        row.salesCount >= 3 &&
        canFeedCurrentSoldAnchor(row, asOfDate),
    )
    .sort((a, b) => {
      const dateCompare = b.periodEnd.localeCompare(a.periodEnd)
      if (dateCompare !== 0) return dateCompare
      if (a.salesCount !== b.salesCount) return b.salesCount - a.salesCount
      return spanDays(a) - spanDays(b)
    })

  const tiers = [
    (row: SoldMarketEvidence) => row.salesCount >= 5 && spanDays(row) <= 120,
    (row: SoldMarketEvidence) => row.salesCount >= 3 && spanDays(row) <= 210,
    (row: SoldMarketEvidence) => row.salesCount >= 3 && spanDays(row) <= 400,
  ]

  for (const eligible of tiers) {
    const match = rolling.find(eligible)
    if (match) return match
  }

  return null
}

export function selectCurrentSoldEvidence(input: {
  granular: SoldMarketEvidence[]
  aggregate: SoldMarketEvidence[]
  asOfDate: string
}): SoldMarketEvidence[] {
  const bySource = new Map<string, SoldMarketEvidence[]>()
  for (const row of input.aggregate.filter((item) => item.grain !== "event")) {
    const bucket = bySource.get(row.sourceId) ?? []
    bucket.push(row)
    bySource.set(row.sourceId, bucket)
  }

  const chosen: SoldMarketEvidence[] = []

  for (const rows of bySource.values()) {
    const currentMonthly = rows
      .filter(
        (row) =>
          row.grain === "monthly" &&
          canFeedCurrentSoldAnchor(row, input.asOfDate),
      )
      .sort((a, b) => a.periodEnd.localeCompare(b.periodEnd))
    const latestMonthly = currentMonthly[currentMonthly.length - 1]

    if (latestMonthly && ageDays(latestMonthly.periodEnd, input.asOfDate) <= 180) {
      const latestSix = currentMonthly.slice(-6)
      const selected = totalSales(latestSix) >= 3 ? latestSix : currentMonthly.slice(-12)
      if (selected.length) {
        chosen.push(...selected)
      }
      continue
    }

    const currentRolling = chooseRollingWindow(rows, input.asOfDate)
    if (currentRolling) {
      chosen.push(preserveKnownSingleSellerConcentration(currentRolling, rows))
      continue
    }

    // Market Method v3: broad history may be used as a conservative fallback
    // only when it is itself recent enough, contains meaningful volume, and no
    // fresher monthly/rolling sample is available. The publication layer keeps
    // this fallback lower-confidence than a true recent window.
    const historicalFallback = !latestMonthly ? chooseHistoricalFallback(rows, input.asOfDate) : null
    if (historicalFallback) {
      chosen.push(historicalFallback)
      continue
    }

    // A current-but-thin monthly trace can remain evidence.
    if (latestMonthly) {
      const selected = currentMonthly.slice(-6)
      if (selected.length) {
        chosen.push(...selected)
      }
    }
  }

  // A selected aggregate may already contain individual sales through its
  // period end (including that day). Add only current events strictly after
  // the latest selected aggregate for the same source. Events inside or before
  // the covered period stay out of the headline; they remain stored as history.
  const aggregateEndBySource = new Map<string, string>()
  for (const row of chosen) {
    const previousEnd = aggregateEndBySource.get(row.sourceId)
    if (previousEnd == null || row.periodEnd > previousEnd) {
      aggregateEndBySource.set(row.sourceId, row.periodEnd)
    }
  }

  chosen.push(
    ...input.granular.filter((row) => {
      const coveredThrough = aggregateEndBySource.get(row.sourceId)
      return row.periodEnd <= input.asOfDate &&
        canFeedCurrentSoldAnchor(row, input.asOfDate) &&
        (coveredThrough == null || row.periodStart > coveredThrough)
    }),
  )
  return chosen
}
