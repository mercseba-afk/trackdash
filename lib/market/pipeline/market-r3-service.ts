import "server-only"

import type { MarketCondition } from "./types"
import {
  applyAskTrend,
  computeCurrentMarketSignal,
  type MarketSignalDraft,
} from "./market-model"
import {
  applyPublicMarketPublicationPolicy,
  filterFreshCurrentOffers,
} from "./market-publication-policy"
import { MarketR3Repository } from "./market-r3-repository"
import { selectCurrentSoldEvidence } from "./sold-selection"
import { buildTrackDashMonthlySaleEvidence, loadConfirmedTrackDashSales } from "./trackdash-sales"
import { buildExternalMonthlySoldEvidence, uniqueMonthlySoldEvidence } from "./external-monthly-sold"
import { compareSoldMonths, soldComparisonPercent } from "../collector-sold-trend-comparison"

export async function recomputeReleaseMarketSignal(
  releaseId: string,
  condition: MarketCondition = "new_complete_unbuilt",
  now = new Date(),
  repo = new MarketR3Repository(),
): Promise<MarketSignalDraft> {
  const asOfDate = now.toISOString().slice(0, 10)

  const [offers, granularExternal, aggregate, trackDashSales, askSnapshots] = await Promise.all([
    repo.listCurrentOffers(releaseId, condition),
    repo.listGranularSoldEvidence(releaseId, condition),
    repo.listAggregateSoldEvidence(releaseId, condition),
    loadConfirmedTrackDashSales(releaseId, condition),
    repo.listAskSnapshots(releaseId, condition),
  ])

  // Confirmed bilateral TrackDash sales are first-class completed-sale evidence.
  // Their loader caps repeated buyer/seller pairs into conservative independence
  // clusters, while external marketplace evidence keeps its source-specific rules.
  const granular = [...granularExternal, ...trackDashSales]

  // Stored availability is never trusted forever. The pure policy applies a
  // bounded freshness window per channel; stale states remain in history but
  // cannot influence the public current-market signal until revalidated.
  const freshOffers = filterFreshCurrentOffers(offers, now)

  const soldEvidence = selectCurrentSoldEvidence({
    granular,
    aggregate,
    asOfDate,
  })

  // TrackDash confirmed events also become chronological monthly evidence for
  // trend once a calendar month is complete. This lets real in-app transactions
  // affect direction over time without inventing a percentage from offers/asks.
  const monthlySoldEvidence = uniqueMonthlySoldEvidence([
    ...aggregate.filter((row) => row.grain === "monthly"),
    ...buildTrackDashMonthlySaleEvidence(trackDashSales),
    ...buildExternalMonthlySoldEvidence(granularExternal, aggregate, asOfDate),
  ])

  const computedSignal = computeCurrentMarketSignal({
    offers: freshOffers,
    soldEvidence,
    monthlySoldEvidence,
    asOfDate,
  })

  // Public v4 keeps completed-sale value primary, uses region-aware current retail
  // as corroboration/fallback, and keeps active seller ASK prices separate from
  // Market Value. Confidence follows the evidence behind the published headline.
  const publishedSignal = applyPublicMarketPublicationPolicy(
    computedSignal,
    soldEvidence,
    asOfDate,
    // Only used as a non-additive corroboration gate for narrow exact-current
    // sold windows. Historical sales are NEVER counted as more current SOLD.
    aggregate.filter((row) => row.grain === "full_history"),
  )
  const askSignal = applyAskTrend(publishedSignal, askSnapshots, asOfDate)
  const comparison = compareSoldMonths(askSignal.monthlyTrend, now.getTime())
  const signal: MarketSignalDraft = {
    ...askSignal,
    trendPercent: comparison ? soldComparisonPercent(comparison) : null,
    trendWindowMonths: comparison?.windowMonths ?? null,
    trendBasis: comparison ? "sold" : null,
    trendUpdatedAt: comparison?.capturedAt ?? null,
  }

  await repo.upsertReleaseSignal(releaseId, condition, signal)
  await repo.upsertMonthlySoldSignals(releaseId, condition, signal)
  await repo.upsertAskSnapshot(releaseId, condition, signal, asOfDate)

  return signal
}
