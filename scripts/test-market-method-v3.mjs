import assert from "node:assert/strict"
import { applyAskTrend, computeCurrentMarketSignal } from "../lib/market/pipeline/market-model.ts"
import { applyPublicMarketPublicationPolicy } from "../lib/market/pipeline/market-publication-policy.ts"
import { selectCurrentSoldEvidence } from "../lib/market/pipeline/sold-selection.ts"
import { getCollectorSoldTrendComparison } from "../lib/market/collector-sold-trend-comparison.ts"
import { classifyOfferOrigin } from "../lib/market/offer-origin.ts"
import { observedMarketPrice, observedMarketKnownShipping, observedMarketKnownPurchaseCost } from "../lib/market/presentation.ts"

let passed = 0
function ok(name, fn) {
  fn()
  passed += 1
  console.log(`ok: ${name}`)
}

const asOfDate = "2026-09-18"

function sold({ id, price, count, start, end, grain = "full_history", grade = "indicative", sourceId = "ebay-pr", sellerCount = null, attributionStatus = undefined }) {
  return {
    stableId: id,
    sourceId,
    averagePriceEUR: price,
    salesCount: count,
    sellerCount,
    periodStart: start,
    periodEnd: end,
    grain,
    evidenceGrade: grade,
    attributionStatus,
  }
}

function publish(selected, offers = [], monthlySoldEvidence = undefined, historicalContext = []) {
  const computed = computeCurrentMarketSignal({ offers, soldEvidence: selected, monthlySoldEvidence, asOfDate })
  return applyPublicMarketPublicationPolicy(computed, selected, asOfDate, historicalContext)
}

ok("18069: recent broad history is a conservative fallback instead of disappearing", () => {
  const selected = selectCurrentSoldEvidence({
    granular: [],
    aggregate: [
      sold({ id: "18069-history", price: 16.85, count: 53, start: "2023-09-10", end: "2026-09-09" }),
    ],
    asOfDate,
  })
  assert.equal(selected.length, 1)
  assert.equal(selected[0].grain, "full_history")
  const result = publish(selected)
  assert.equal(result.marketValueEUR, 16.85)
  assert.equal(result.soldUnits, 53)
  assert.equal(result.confidenceLabel, "medium")
})

ok("95087: older but still current broad history can publish at deliberately low confidence", () => {
  const selected = selectCurrentSoldEvidence({
    granular: [],
    aggregate: [
      sold({ id: "95087-history", price: 34.91, count: 10, start: "2023-09-10", end: "2026-04-05" }),
    ],
    asOfDate,
  })
  const result = publish(selected)
  assert.equal(result.marketValueEUR, 34.91)
  assert.equal(result.confidenceLabel, "low")
})

ok("18074: current rolling window with eight sellers publishes the sold value", () => {
  const selected = selectCurrentSoldEvidence({
    granular: [],
    aggregate: [
      sold({ id: "18074-history", price: 16.64, count: 60, sellerCount: 17, start: "2023-09-14", end: "2026-08-30" }),
      sold({ id: "18074-current", price: 17.49, count: 19, sellerCount: 8, start: "2025-09-14", end: "2026-08-30", grain: "rolling_window" }),
    ],
    asOfDate,
  })
  assert.equal(selected.length, 1)
  assert.equal(selected[0].stableId, "18074-current")
  const result = publish(selected)
  assert.equal(result.marketValueEUR, 17.49)
  assert.equal(result.soldSellerCount, 8)
  assert.equal(result.confidenceLabel, "medium")
})

ok("18614: liquid standard kit follows the recent 10-sale window", () => {
  const selected = selectCurrentSoldEvidence({
    granular: [],
    aggregate: [
      sold({ id: "18614-history", price: 15.34, count: 35, sellerCount: 11, start: "2023-09-11", end: "2026-07-01" }),
      sold({ id: "18614-current", price: 14.71, count: 10, start: "2025-09-10", end: "2026-07-01", grain: "rolling_window" }),
    ],
    asOfDate,
  })
  const result = publish(selected)
  assert.equal(result.marketValueEUR, 14.71)
  assert.equal(result.confidenceLabel, "medium")
})

ok("95467: five recent exact SOLD units from one seller publish cautiously", () => {
  const selected = selectCurrentSoldEvidence({
    granular: [],
    aggregate: [
      sold({ id: "95467-history", price: 13.25, count: 37, sellerCount: 1, start: "2023-09-10", end: "2026-08-20" }),
      sold({ id: "95467-current", price: 14.92, count: 5, sellerCount: null, start: "2026-06-12", end: "2026-08-20", grain: "rolling_window", attributionStatus: "release_exact" }),
    ],
    asOfDate,
  })
  assert.equal(selected[0].sellerCount, 1)
  const result = publish(selected)
  assert.equal(result.soldAnchorEUR, 14.92)
  assert.equal(result.marketValueEUR, 14.92)
  assert.equal(result.confidenceLabel, "low")
})

ok("seven attributable single-seller SOLD units now publish with low confidence", () => {
  const selected = [
    sold({ id: "single-seller-seven", price: 15, count: 7, sellerCount: 1, start: "2026-07-01", end: "2026-09-10", grain: "rolling_window", attributionStatus: "release_exact" }),
  ]
  const result = publish(selected)
  assert.equal(result.marketValueEUR, 15)
  assert.equal(result.soldUnits, 7)
  assert.equal(result.soldSellerCount, 1)
  assert.equal(result.confidenceLabel, "low")
})

ok("extra-EU retail proves broader market presence but not a European numeric price", () => {
  const selected = [
    sold({ id: "single-seller", price: 14.92, count: 5, sellerCount: 1, start: "2026-06-12", end: "2026-08-20", grain: "rolling_window" }),
  ]
  const result = publish(selected, [
    { stableId: "rcjaz-95467", sourceId: "rcjaz", merchantKey: "rcjaz", marketRegion: "asia_pacific", channel: "retail", availability: "in_stock", itemPriceEUR: 21.5, shippingEUR: null, observedAt: "2026-09-18T10:00:00Z" },
    { stableId: "ebay-eu", sourceId: "ebay", sellerFingerprint: "seller-eu", marketRegion: "europe", channel: "marketplace", availability: "in_stock", itemPriceEUR: 46.36, shippingEUR: 12.2, observedAt: "2026-09-18T10:00:00Z" },
  ])
  assert.equal(result.retailSourceCount, 1)
  assert.equal(result.retailAnchorEUR, null)
  assert.equal(result.soldAnchorEUR, 14.92)
  assert.equal(result.activeAnchorEUR, 58.56)
  assert.equal(result.marketValueEUR, null)
})

ok("unattributed seller cluster still needs independent current retail corroboration", () => {
  const selected = [
    sold({ id: "single-seller", price: 14.92, count: 5, sellerCount: 1, start: "2026-06-12", end: "2026-08-20", grain: "rolling_window" }),
  ]
  const result = publish(selected, [
    { stableId: "shop", sourceId: "shop", merchantKey: "shop", marketRegion: "europe", channel: "retail", availability: "in_stock", itemPriceEUR: 16, shippingEUR: null, observedAt: "2026-09-18T10:00:00Z" },
  ])
  assert.equal(result.marketValueEUR, 14.92)
  assert.equal(result.confidenceLabel, "low")
})

ok("two strongly split retail regions do not manufacture a global midpoint", () => {
  const result = publish([], [
    { stableId: "jp", sourceId: "jp", merchantKey: "jp-shop", marketRegion: "japan", channel: "retail", availability: "in_stock", itemPriceEUR: 5.5, shippingEUR: null, observedAt: "2026-09-18T10:00:00Z" },
    { stableId: "eu", sourceId: "eu", merchantKey: "eu-shop", marketRegion: "europe", channel: "retail", availability: "in_stock", itemPriceEUR: 17.7, shippingEUR: null, observedAt: "2026-09-18T10:00:00Z" },
  ])
  assert.equal(result.retailRegionCount, 2)
  assert.ok(result.retailRegionalSpreadRatio >= 3)
  assert.equal(result.marketValueEUR, null)
})

ok("European item-only retail remains the observed reference while extra-EU lanes stay context", () => {
  const result = publish([], [
    { stableId: "jp", sourceId: "jp", merchantKey: "jp-shop", marketRegion: "japan", channel: "retail", availability: "in_stock", itemPriceEUR: 5.5, shippingEUR: null, observedAt: "2026-09-18T10:00:00Z" },
    { stableId: "eu", sourceId: "eu", merchantKey: "eu-shop", marketRegion: "europe", channel: "retail", availability: "in_stock", itemPriceEUR: 17.7, shippingEUR: null, observedAt: "2026-09-18T10:00:00Z" },
    { stableId: "us", sourceId: "us", merchantKey: "us-shop", marketRegion: "north_america", channel: "retail", availability: "in_stock", itemPriceEUR: 16.2, shippingEUR: null, observedAt: "2026-09-18T10:00:00Z" },
  ])
  assert.equal(result.retailAnchorEUR, 17.7)
  assert.equal(result.marketValueEUR, null)
})

ok("same merchant across two storefronts counts as one retail vote", () => {
  const result = publish([], [
    { stableId: "a", sourceId: "store-a", merchantKey: "same-merchant", marketRegion: "europe", channel: "retail", availability: "in_stock", itemPriceEUR: 17.9, shippingEUR: null, observedAt: "2026-09-18T10:00:00Z" },
    { stableId: "b", sourceId: "store-b", merchantKey: "same-merchant", marketRegion: "europe", channel: "retail", availability: "in_stock", itemPriceEUR: 18.1, shippingEUR: null, observedAt: "2026-09-18T10:00:00Z" },
  ])
  assert.equal(result.retailSourceCount, 1)
  assert.equal(result.marketValueEUR, null)
})

ok("completed sales remain the headline when corroborating retail is available", () => {
  const selected = [
    sold({ id: "sold", price: 17.49, count: 19, sellerCount: 8, start: "2025-09-14", end: "2026-08-30", grain: "rolling_window" }),
  ]
  const result = publish(selected, [
    { stableId: "shop-a", sourceId: "shop-a", merchantKey: "shop-a", marketRegion: "europe", channel: "retail", availability: "in_stock", itemPriceEUR: 16.5, shippingEUR: null, observedAt: "2026-09-18T10:00:00Z" },
    { stableId: "shop-b", sourceId: "shop-b", merchantKey: "shop-b", marketRegion: "europe", channel: "retail", availability: "in_stock", itemPriceEUR: 17.5, shippingEUR: null, observedAt: "2026-09-18T10:00:00Z" },
  ])
  assert.equal(result.marketValueEUR, 17.49)
  assert.equal(result.lowEUR, 17.49)
  assert.equal(result.highEUR, 17.49)
})

ok("active ASK prices never manufacture Market Value", () => {
  const result = publish([], [
    { stableId: "ask-a", sourceId: "ebay", sellerFingerprint: "seller-a", marketRegion: "europe", channel: "marketplace", availability: "in_stock", itemPriceEUR: 35, shippingEUR: 10, observedAt: "2026-09-18T10:00:00Z" },
    { stableId: "ask-b", sourceId: "ebay", sellerFingerprint: "seller-b", marketRegion: "europe", channel: "marketplace", availability: "in_stock", itemPriceEUR: 75, shippingEUR: 0, observedAt: "2026-09-18T10:00:00Z" },
  ])
  assert.equal(result.activeOfferCount, 2)
  assert.equal(result.activeAnchorEUR, 60)
  assert.equal(result.marketValueEUR, null)
})

ok("fantasy ASK outlier is excluded from typical ask and public ask range", () => {
  const result = publish([], [
    { stableId: "ask-25", sourceId: "ebay", sellerFingerprint: "seller-25", marketRegion: "europe", channel: "marketplace", availability: "in_stock", itemPriceEUR: 25, observedAt: "2026-09-18T10:00:00Z" },
    { stableId: "ask-29", sourceId: "ebay", sellerFingerprint: "seller-29", marketRegion: "europe", channel: "marketplace", availability: "in_stock", itemPriceEUR: 29, observedAt: "2026-09-18T10:00:00Z" },
    { stableId: "ask-30", sourceId: "ebay", sellerFingerprint: "seller-30", marketRegion: "europe", channel: "marketplace", availability: "in_stock", itemPriceEUR: 30, observedAt: "2026-09-18T10:00:00Z" },
    { stableId: "ask-35", sourceId: "ebay", sellerFingerprint: "seller-35", marketRegion: "europe", channel: "marketplace", availability: "in_stock", itemPriceEUR: 35, observedAt: "2026-09-18T10:00:00Z" },
    { stableId: "ask-100", sourceId: "ebay", sellerFingerprint: "seller-100", marketRegion: "europe", channel: "marketplace", availability: "in_stock", itemPriceEUR: 100, observedAt: "2026-09-18T10:00:00Z" },
  ])
  assert.equal(result.activeOfferCount, 5)
  assert.equal(result.activeAnchorEUR, 29.5)
  assert.equal(result.activeLowEUR, 25)
  assert.equal(result.activeHighEUR, 35)
  assert.equal(result.marketValueEUR, null)
})

ok("ASK trend compares today's typical ask with a recent historical snapshot", () => {
  const current = publish([], [
    { stableId: "ask-current-a", sourceId: "ebay", sellerFingerprint: "seller-a", marketRegion: "europe", channel: "marketplace", availability: "in_stock", itemPriceEUR: 29, observedAt: "2026-09-18T10:00:00Z" },
    { stableId: "ask-current-b", sourceId: "ebay", sellerFingerprint: "seller-b", marketRegion: "europe", channel: "marketplace", availability: "in_stock", itemPriceEUR: 31, observedAt: "2026-09-18T10:00:00Z" },
  ])
  const trended = applyAskTrend(current, [
    { snapshotDate: "2026-09-10", typicalEUR: 25, lowEUR: 22, highEUR: 28, offerCount: 4 },
  ], asOfDate)
  assert.equal(trended.askTrendPercent, 20)
  assert.equal(trended.askTrendWindowDays, 8)
})

ok("out-of-stock retail remains context and cannot become current value", () => {
  const result = publish([], [
    { stableId: "oos", sourceId: "shop", merchantKey: "shop", marketRegion: "europe", channel: "retail", availability: "out_of_stock", itemPriceEUR: 18, shippingEUR: null, observedAt: "2026-09-18T10:00:00Z" },
  ])
  assert.equal(result.retailAnchorEUR, null)
  assert.equal(result.marketValueEUR, null)
})

ok("95450: exact annual 7-sale window publishes without duplicating longer history", () => {
  const selected = selectCurrentSoldEvidence({
    granular: [],
    aggregate: [
      sold({ id: "95450-history", price: 13.98, count: 25, sellerCount: 6, start: "2023-09-14", end: "2026-08-10" }),
      sold({ id: "95450-recent", price: 12.72, count: 7, sellerCount: 1, start: "2025-09-14", end: "2026-08-10", grain: "rolling_window", attributionStatus: "release_exact" }),
    ],
    asOfDate,
  })
  assert.equal(selected.length, 1)
  const result = publish(selected)
  assert.equal(result.marketValueEUR, 12.72)
  assert.equal(result.soldUnits, 7)
  assert.equal(result.soldSellerCount, 1)
  assert.equal(result.confidenceLabel, "low")
})

ok("four single-seller indicative SOLD units are still too thin", () => {
  const result = publish([sold({ id: "thin", price: 14, count: 4, sellerCount: 1, start: "2026-07-01", end: "2026-08-20", grain: "rolling_window", attributionStatus: "release_exact" })])
  assert.equal(result.marketValueEUR, null)
  assert.equal(result.soldAnchorEUR, 14)
})

ok("a shared item pool or release_matched attribution cannot unlock this rule", () => {
  const matched = publish([sold({ id: "matched", price: 14, count: 7, sellerCount: 1, start: "2026-07-01", end: "2026-08-20", grain: "rolling_window", attributionStatus: "release_matched" })])
  const missing = publish([sold({ id: "missing", price: 14, count: 7, sellerCount: 1, start: "2026-07-01", end: "2026-08-20", grain: "rolling_window" })])
  assert.equal(matched.marketValueEUR, null)
  assert.equal(missing.marketValueEUR, null)
})

ok("full-history single-seller bulk volume cannot substitute for a recent window", () => {
  const result = publish([sold({ id: "history", price: 14, count: 37, sellerCount: 1, start: "2023-09-10", end: "2026-08-20", grain: "full_history", attributionStatus: "release_exact" })])
  assert.equal(result.marketValueEUR, null)
})

ok("stale and future-dated single-seller windows are not published", () => {
  const stale = publish([sold({ id: "old", price: 14, count: 10, sellerCount: 1, start: "2024-01-01", end: "2024-07-01", grain: "rolling_window", attributionStatus: "release_exact" })])
  const future = publish([sold({ id: "future", price: 14, count: 10, sellerCount: 1, start: "2027-01-01", end: "2027-08-20", grain: "rolling_window", attributionStatus: "release_exact" })])
  assert.equal(stale.marketValueEUR, null)
  assert.equal(future.marketValueEUR, null)
})

// A recent exact-Release 3-SOLD window can be supported by a much larger
// independent-seller history WITHOUT adding old sales into the current price.
const exactRecent95525 = sold({
  id: "95525-current-three",
  price: 48.79,
  count: 3,
  start: "2025-09-10",
  end: "2026-04-06",
  grain: "rolling_window",
  attributionStatus: "release_exact",
})
const broadHistory95525 = sold({
  id: "95525-overlapping-history",
  price: 40.09,
  count: 18,
  sellerCount: 6,
  start: "2023-09-11",
  end: "2026-04-06",
  grain: "full_history",
  attributionStatus: "release_exact",
})

ok("95525: 3 exact recent SOLD + 18 same-Release multi-seller historical units give cautious Market Value", () => {
  const result = publish([exactRecent95525], [], undefined, [broadHistory95525])
  assert.equal(result.soldAnchorEUR, 48.79)
  assert.equal(result.marketValueEUR, 48.79)
  assert.equal(result.soldUnits, 3) // never 3 + 18 overlapping units
  assert.equal(result.soldSellerCount, null) // historical sellers are not recent sellers
  assert.equal(result.confidenceLabel, "low")
  assert.ok(result.confidenceScore <= 49)
})

ok("corroborated thin current SOLD stays low confidence even with retail support", () => {
  const result = publish([exactRecent95525], [
    { stableId: "shop-eu-1", sourceId: "shop-eu-1", merchantKey: "shop-eu-1", marketRegion: "europe", channel: "retail", availability: "in_stock", itemPriceEUR: 46, shippingEUR: 0, observedAt: "2026-09-18T10:00:00Z" },
    { stableId: "shop-eu-2", sourceId: "shop-eu-2", merchantKey: "shop-eu-2", marketRegion: "europe", channel: "retail", availability: "in_stock", itemPriceEUR: 51, shippingEUR: 0, observedAt: "2026-09-18T10:00:00Z" },
  ], undefined, [broadHistory95525])
  assert.equal(result.marketValueEUR, 48.79)
  assert.equal(result.confidenceLabel, "low")
  assert.ok(result.confidenceScore <= 49)
})

ok("thin current SOLD without a corroborating exact multi-seller history remains SOLD-only", () => {
  const result = publish([exactRecent95525])
  assert.equal(result.marketValueEUR, null)
  assert.equal(result.soldAnchorEUR, 48.79)
})

ok("historical corroboration rejects one seller, different sources and ambiguous Releases", () => {
  for (const context of [
    [{ ...broadHistory95525, sellerCount: 1 }],
    [{ ...broadHistory95525, sourceId: "different-market" }],
    [{ ...broadHistory95525, attributionStatus: "release_matched" }],
    [{ ...broadHistory95525, salesCount: 7 }],
    [{ ...broadHistory95525, averagePriceEUR: 120 }],
    [{ ...broadHistory95525, periodStart: "2026-01-01" }],
  ]) {
    assert.equal(publish([exactRecent95525], [], undefined, context).marketValueEUR, null)
  }
  const matchedRecent = { ...exactRecent95525, attributionStatus: "release_matched" }
  assert.equal(publish([matchedRecent], [], undefined, [broadHistory95525]).marketValueEUR, null)
})

ok("two SOLD, monthly, stale or future windows cannot use the historical corroboration gate", () => {
  for (const recent of [
    { ...exactRecent95525, salesCount: 2 },
    { ...exactRecent95525, grain: "monthly" },
    { ...exactRecent95525, periodStart: "2023-01-01", periodEnd: "2023-03-01" },
    { ...exactRecent95525, periodEnd: "2027-01-01" },
  ]) {
    assert.equal(publish([recent], [], undefined, [broadHistory95525]).marketValueEUR, null)
  }
})

const dynaTrendAudit = {
  trend_evidence: {
    method: "consecutive_non_overlapping_3m_windows",
    previous_window: { average_eur: 12.45, sales_count: 8 },
    recent_window: { average_eur: 14.92, sales_count: 5 },
    trend_percent: 19.86, trend_window_months: 3,
  },
}
const dynaPersistedTrend = {
  percent: 19.86, windowMonths: 3, basis: "sold",
  updatedAt: "2026-09-10T19:26:52.320134Z",
}
const dynaTrendCapturedAt = "2026-09-10T19:26:52.320134Z"

ok("Dyna 95467 shows genuine €12.45 → €14.92 comparison instead of a mysterious +19.9%", () => {
  const result = getCollectorSoldTrendComparison(dynaTrendAudit, dynaTrendCapturedAt, dynaPersistedTrend)
  assert.equal(result?.previousAverageEUR, 12.45)
  assert.equal(result?.recentAverageEUR, 14.92)
  assert.equal(result?.previousSaleCount, 8)
  assert.equal(result?.recentSaleCount, 5)
  assert.equal(result?.windowMonths, 3)
})

ok("Annual comparisons are grounded in actual audited sold averages, not current MV", () => {
  const result = getCollectorSoldTrendComparison({
    trend_evidence: {
      previous_window: { average_eur: 38.995, sales_count: 6 },
      recent_window: { average_eur: 48.7866666667, sales_count: 3 },
      trend_percent: 25.11, trend_window_months: 12,
    },
  }, "2026-09-11T09:32:23.964601Z", {
    percent: 25.11, windowMonths: 12, basis: "sold",
    updatedAt: "2026-09-11T09:32:23.964601Z",
  })
  assert.equal(result?.previousAverageEUR, 38.995)
  assert.equal(result?.recentAverageEUR, 48.7866666667)
})

ok("No implied baseline from stale, ASK, mismatched or unsupported SOLD evidence", () => {
  const mismatch = [
    [{ ...dynaTrendAudit }, dynaTrendCapturedAt, { ...dynaPersistedTrend, percent: 30 }],
    [{ ...dynaTrendAudit }, dynaTrendCapturedAt, { ...dynaPersistedTrend, basis: "market_value" }],
    [dynaTrendAudit, dynaTrendCapturedAt, { ...dynaPersistedTrend, updatedAt: "2026-10-11T00:00:00Z" }],
    [dynaTrendAudit, dynaTrendCapturedAt, { ...dynaPersistedTrend, windowMonths: 12 }],
    [{ trend_evidence: { ...dynaTrendAudit.trend_evidence, recent_window: { average_eur: 75, sales_count: 5 } } }, dynaTrendCapturedAt, dynaPersistedTrend],
    [{ trend_evidence: { ...dynaTrendAudit.trend_evidence, previous_window: { average_eur: null, sales_count: 8 } } }, dynaTrendCapturedAt, dynaPersistedTrend],
    [{}, dynaTrendCapturedAt, dynaPersistedTrend],
  ]
  for (const [raw, captured, persisted] of mismatch) {
    assert.equal(getCollectorSoldTrendComparison(raw, captured, persisted), null)
  }
})

ok("Public market always shows the kit-only price and a distinct documented shipping quote", () => {
  const dynaObservedOffer = {
    startingItemPriceEUR: 46.36,
    startingEffectiveCostEUR: 58.56,
    startingCostBasis: "delivered",
    observedShippingEUR: 12.20,
  }
  assert.equal(observedMarketPrice(dynaObservedOffer), 46.36)
  assert.equal(observedMarketKnownShipping(dynaObservedOffer), 12.20)
  assert.equal(observedMarketKnownPurchaseCost(dynaObservedOffer), 58.56)
})

ok("Unconfirmed or international-only shipping NEVER creates a final acquisition quote", () => {
  const unknown = {
    startingItemPriceEUR: 12.0,
    startingEffectiveCostEUR: null,
    startingCostBasis: "item_only",
    observedShippingEUR: null,
  }
  assert.equal(observedMarketPrice(unknown), 12)
  assert.equal(observedMarketKnownPurchaseCost(unknown), null)
  assert.equal(observedMarketKnownShipping(unknown), null)
  assert.equal(observedMarketPrice({ startingItemPriceEUR: null, startingEffectiveCostEUR: 58.56, startingCostBasis: "delivered" }), null)
  assert.equal(observedMarketKnownPurchaseCost({ ...unknown, startingEffectiveCostEUR: 29 }), null)
})

ok("Origin-driven extra-EU warning is tied to real seller item location, not eBay locale", () => {
  assert.equal(classifyOfferOrigin("IT", "global"), "eu")
  assert.equal(classifyOfferOrigin("DE", "global"), "eu")
  assert.equal(classifyOfferOrigin("JP", "global"), "extra_eu")
  assert.equal(classifyOfferOrigin("US", "global"), "extra_eu")
  assert.equal(classifyOfferOrigin("GB", "global"), "extra_eu")
  assert.equal(classifyOfferOrigin(null, "japan"), "extra_eu")
  assert.equal(classifyOfferOrigin(null, "asia_pacific"), "extra_eu")
  assert.equal(classifyOfferOrigin(null, "north_america"), "extra_eu")
  assert.equal(classifyOfferOrigin(null, "global"), "unknown")
  assert.equal(classifyOfferOrigin(null, "europe"), "unknown")
  assert.equal(classifyOfferOrigin(null, "internal"), "eu")
  assert.equal(classifyOfferOrigin("IT", "japan"), "eu")
})

// International retail remains visible without changing European publication gates.
function regionalShop(id, region, price, shipping = null, availability = "in_stock") {
  return { stableId: id, sourceId: id, merchantKey: id, marketRegion: region,
    channel: "retail", availability, itemPriceEUR: price, shippingEUR: shipping,
    observedAt: `${asOfDate}T10:00:00Z` }
}
const europeanShops = [regionalShop("eu-a", "europe", 20, 5), regionalShop("eu-b", "europe", 22, 5)]
const japaneseShop = regionalShop("plaza", "japan", 5.54)
function headline(signal) {
  return [signal.marketValueEUR, signal.lowEUR, signal.highEUR, signal.confidenceScore, signal.confidenceLabel]
}

ok("cheap Japanese stock cannot hide a valid two-merchant European value", () => {
  const baseline = publish([], europeanShops)
  const mixed = publish([], [...europeanShops, japaneseShop])
  assert.equal(baseline.marketValueEUR, 26)
  assert.deepEqual(headline(mixed), headline(baseline))
  assert.equal(mixed.retailSourceCount, 3) // retain international context
  assert.equal(mixed.retailRegionCount, 2)
  assert.equal(mixed.retailAnchorEUR, 26)
})

ok("Japanese merchants cannot supply the missing second European merchant", () => {
  const result = publish([], [europeanShops[0], regionalShop("jp-near", "japan", 24)])
  assert.equal(result.marketValueEUR, null)
  assert.equal(result.retailSourceCount, 2)
  assert.equal(result.retailAnchorEUR, 25)
})

ok("extra-EU merchant volume cannot inflate European headline confidence", () => {
  const international = ["japan", "asia_pacific", "north_america", "global"]
    .flatMap((region) => Array.from({ length: 4 }, (_, i) => regionalShop(`${region}-${i}`, region, 5 + i, 0)))
  const mixed = publish([], [...europeanShops, ...international])
  assert.deepEqual(headline(mixed), headline(publish([], europeanShops)))
  assert.equal(mixed.retailSourceCount, 18)
})

ok("international shipping cannot rescue insufficient European delivered evidence", () => {
  const itemOnly = europeanShops.map((row) => ({ ...row, shippingEUR: null }))
  const result = publish([], [...itemOnly, regionalShop("jp-free", "japan", 26, 0)])
  assert.equal(result.marketValueEUR, null)
})

ok("out-of-stock or unknown European availability cannot unlock publication", () => {
  for (const availability of ["out_of_stock", "unknown"]) {
    const result = publish([], [europeanShops[0], { ...europeanShops[1], availability }, japaneseShop])
    assert.equal(result.marketValueEUR, null)
  }
})

ok("Japanese-only stock remains contextual even across multiple merchants", () => {
  const result = publish([], [japaneseShop, regionalShop("jp-b", "japan", 6, 0)])
  assert.equal(result.marketValueEUR, null)
  assert.equal(result.retailAnchorEUR, null)
  assert.equal(result.retailSourceCount, 2)
  assert.equal(result.soldUnits, 0)
})

ok("international stock leaves verified SOLD value, range and confidence unchanged", () => {
  const evidence = [sold({ id: "verified", price: 16.85, count: 8, sellerCount: 2,
    start: "2026-06-01", end: "2026-09-17", grain: "rolling_window", grade: "verified",
    attributionStatus: "release_exact" })]
  const baseline = publish(evidence, europeanShops)
  const mixed = publish(evidence, [...europeanShops, japaneseShop])
  assert.equal(mixed.marketValueEUR, 16.85)
  assert.equal(mixed.soldUnits, 8)
  assert.deepEqual(headline(mixed), headline(baseline))
})

ok("two storefronts of one European merchant still count as one independent reference", () => {
  const result = publish([], [europeanShops[0], { ...europeanShops[1], merchantKey: "eu-a" }, japaneseShop])
  assert.equal(result.marketValueEUR, null)
})

ok("new individual SOLD after a selected rolling window updates an already valued release", () => {
  const aggregate = [sold({ id: "rolling", price: 18, count: 5, sellerCount: 3,
    start: "2026-07-01", end: "2026-08-31", grain: "rolling_window", attributionStatus: "release_exact" })]
  const event = (id, price, date) => sold({ id, price, count: 1, start: date, end: date, grain: "event", grade: "verified", sellerCount: 1 })
  const baseline = publish(selectCurrentSoldEvidence({ granular: [], aggregate, asOfDate }))
  const granular = [event("overlap", 40, "2026-08-20"), event("boundary", 40, "2026-08-31"),
    event("new-1", 30, "2026-09-01"), event("new-2", 32, "2026-09-02")]
  const selected = selectCurrentSoldEvidence({ granular, aggregate, asOfDate })
  assert.deepEqual(selected.map(row => row.stableId), ["rolling", "new-1", "new-2"])
  const updated = publish(selected)
  assert.equal(baseline.soldUnits, 5)
  assert.equal(updated.soldUnits, 7)
  assert.equal(baseline.marketValueEUR, 18)
  assert.ok(updated.marketValueEUR > baseline.marketValueEUR)
  const refreshed = [{ ...aggregate[0], stableId: "refreshed", periodEnd: "2026-09-02", salesCount: 7 }]
  const refreshedSelection = selectCurrentSoldEvidence({ granular, aggregate: refreshed, asOfDate })
  assert.deepEqual(refreshedSelection.map(row => row.stableId), ["refreshed"])
  assert.equal(publish(refreshedSelection).soldUnits, 7)
})

ok("monthly history admits only subsequent events, while other sources remain independent", () => {
  const aggregate = [
    sold({ id: "july", price: 20, count: 3, start: "2026-07-01", end: "2026-07-31", grain: "monthly" }),
    sold({ id: "august", price: 21, count: 3, start: "2026-08-01", end: "2026-08-31", grain: "monthly" }),
  ]
  const event = (id, date, sourceId = "ebay-pr") => sold({ id, price: 25, count: 1, start: date, end: date, grain: "event", sourceId })
  const granular = [event("old", "2026-06-30"), event("same-day", "2026-08-31"),
    event("new", "2026-09-01"), event("other-source", "2026-08-31", "another-source"),
    event("future", "2026-09-19"), event("expired", "2025-08-01", "another-source")]
  const selected = selectCurrentSoldEvidence({ granular, aggregate, asOfDate })
  assert.deepEqual(selected.map(row => row.stableId), ["july", "august", "new", "other-source"])
  assert.equal(publish(selected).soldUnits, 8)
})

ok("broad history fallback admits subsequent current events without overlapping historical sales", () => {
  const aggregate = [sold({ id: "history", price: 20, count: 10, start: "2024-01-01", end: "2026-08-31", sellerCount: 5 })]
  const granular = [
    sold({ id: "already-covered", price: 25, count: 1, start: "2026-08-31", end: "2026-08-31", grain: "event" }),
    sold({ id: "after-history", price: 26, count: 1, start: "2026-09-01", end: "2026-09-01", grain: "event" }),
  ]
  const selected = selectCurrentSoldEvidence({ granular, aggregate, asOfDate })
  assert.deepEqual(selected.map(row => row.stableId), ["history", "after-history"])
  assert.equal(publish(selected).soldUnits, 11)
})

console.log(`${passed} passed, 0 failed`)
console.log("MARKET METHOD V4 TEST PASSED")
