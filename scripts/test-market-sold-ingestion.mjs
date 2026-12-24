import { register } from "node:module"
register("./ts-extension-loader.mjs", import.meta.url)

import assert from "node:assert/strict"

const {
  EBAY_PRODUCT_RESEARCH_SOLD_POLICY,
  canAutomateSoldSource,
  ingestSoldObservationWithStore,
  normalizeSoldObservation,
  runSoldResearchAdapterWithStore,
} = await import("../lib/market/pipeline/sold-ingestion.ts")

const fxResolver = async (amount, currency, soldOn) => {
  if (currency === "EUR") {
    return {
      amountEUR: Math.round(amount * 100) / 100,
      fxRateToEUR: null,
      fxRateDate: null,
      fxSource: null,
    }
  }
  return {
    amountEUR: Math.round(amount * 0.8 * 100) / 100,
    fxRateToEUR: 0.8,
    fxRateDate: soldOn,
    fxSource: "ecb_reference",
  }
}

class FakeSoldStore {
  constructor() {
    this.sources = new Map([
      ["ebay_product_research", {
        id: "src-ebay",
        slug: "ebay_product_research",
        isActive: true,
        ingestionMode: "manual",
      }],
      ["licensed_fixture", {
        id: "src-licensed",
        slug: "licensed_fixture",
        isActive: true,
        ingestionMode: "licensed_feed",
      }],
    ])
    this.releases = new Set(["r1", "r2"])
    this.candidates = new Map()
    this.points = new Map()
    this.recompute = []
    this.nextCandidate = 1
    this.nextPoint = 1
  }

  key(sourceId, sourceRecordKey) {
    return `${sourceId}|${sourceRecordKey}`
  }

  async getSourceBySlug(slug) {
    return this.sources.get(slug) ?? null
  }

  async releaseExists(releaseId) {
    return this.releases.has(releaseId)
  }

  async hasPricePointForCandidate(candidateId) { return this.points.has(candidateId) }

  async findCandidate(sourceId, sourceRecordKey) {
    return this.candidates.get(this.key(sourceId, sourceRecordKey)) ?? null
  }

  async findAcceptedOriginalDuplicate({ originalSource, originalRecordId, excludeCandidateId }) {
    for (const row of this.candidates.values()) {
      if (
        row.id !== excludeCandidateId &&
        row.decision === "accepted" &&
        ["sold_confirmed", "marketplace_sold", "auction_awarded"].includes(row.observationType) &&
        row.originalSource === originalSource &&
        row.originalRecordId === originalRecordId
      ) {
        return { id: row.id }
      }
    }
    return null
  }

  async upsertCandidate(draft) {
    const key = this.key(draft.sourceId, draft.sourceRecordKey)
    let row = this.candidates.get(key)
    if (!row) {
      row = {
        id: `c${this.nextCandidate++}`,
        ...draft,
        needsRevalidation: false,
      }
      this.candidates.set(key, row)
    } else {
      const releaseChanged = row.resolvedReleaseId !== draft.resolvedReleaseId
      Object.assign(row, draft)
      if (releaseChanged) row.needsRevalidation = true
    }
    return {
      id: row.id,
      decision: row.decision,
      resolvedReleaseId: row.resolvedReleaseId,
      needsRevalidation: row.needsRevalidation,
    }
  }

  async markCandidateNeedsReview(candidateId, reasonCodes) {
    const row = [...this.candidates.values()].find((candidate) => candidate.id === candidateId)
    if (!row) throw new Error("candidate not found")
    row.decision = "needs_review"
    row.reasonCodes = [...reasonCodes]
  }

  async disablePricePoint(candidateId) {
    const point = this.points.get(candidateId)
    if (point) point.valuationEligible = false
  }

  async upsertPricePoint(draft) {
    let row = this.points.get(draft.candidateId)
    if (!row) {
      row = { id: `p${this.nextPoint++}`, ...draft }
      this.points.set(draft.candidateId, row)
    } else {
      Object.assign(row, draft)
    }
    return { id: row.id }
  }

  async enqueueRecompute(releaseId, condition, dirtyAt) {
    this.recompute.push({ releaseId, condition, dirtyAt })
  }
}

function fixedSale(overrides = {}) {
  return {
    sourceSlug: "ebay_product_research",
    sourceRecordKey: "event-1",
    releaseId: "r1",
    originalSource: "EBAY_US",
    originalRecordId: "123",
    listingUrl: "https://example.invalid/123",
    titleRaw: "Hot Wheels HCJ81 example",
    itemNumberObserved: "HCJ81",
    exactReleaseMatch: true,
    matchEvidence: ["item_number_exact", "edition_name_exact"],
    soldStateVerified: true,
    packagingVerified: true,
    price: 25,
    currency: "USD",
    shippingCost: null,
    shippingBasis: "unknown",
    saleMechanism: "fixed_price",
    condition: "new_complete_unbuilt",
    isComplete: true,
    isLot: false,
    quantity: 1,
    sellerFingerprint: "ebay:seller-a",
    soldOn: "2026-09-01",
    observedAt: "2026-09-30T12:00:00.000Z",
    ...overrides,
  }
}

let passed = 0
async function test(name, fn) {
  await fn()
  passed += 1
  console.log(`ok: ${name}`)
}

await test("eBay Product Research remains manual-only for SOLD automation", async () => {
  assert.equal(canAutomateSoldSource(EBAY_PRODUCT_RESEARCH_SOLD_POLICY), false)

  const store = new FakeSoldStore()
  await assert.rejects(
    () => ingestSoldObservationWithStore(
      fixedSale(),
      store,
      {
        mode: "automated",
        sourcePolicy: EBAY_PRODUCT_RESEARCH_SOLD_POLICY,
        fxResolver,
      },
    ),
    /SOLD_SOURCE_NOT_AUTOMATION_READY:ebay_product_research/,
  )
})

await test("fixed-price exact SOLD is normalized, persisted and queues recompute", async () => {
  const store = new FakeSoldStore()
  const result = await ingestSoldObservationWithStore(
    fixedSale(),
    store,
    { mode: "manual", fxResolver },
  )

  assert.equal(result.status, "promoted")
  assert.equal(result.recomputeQueued, true)
  assert.equal(store.points.size, 1)
  assert.equal(store.recompute.length, 1)

  const point = [...store.points.values()][0]
  assert.equal(point.marketPriceEUR, 20)
  assert.equal(point.evidenceGrade, "verified")
  assert.deepEqual(point.qualityFlags, ["shipping_unknown"])
  assert.equal(point.marketPriceBasis, "raw_sale")
  assert.equal(point.fxRateToEUR, 0.8)
  assert.equal(point.valuationEligible, true)
  assert.equal(point.evidenceGroupKey, "ebay_us:123:2026-09-01")
  const candidate = [...store.candidates.values()][0]
  assert.equal(candidate.evidenceGroupKey, point.evidenceGroupKey)
})

await test("same source record is idempotent", async () => {
  const store = new FakeSoldStore()
  const first = await ingestSoldObservationWithStore(
    fixedSale(),
    store,
    { mode: "manual", fxResolver },
  )
  const second = await ingestSoldObservationWithStore(
    fixedSale(),
    store,
    { mode: "manual", fxResolver },
  )

  assert.equal(first.candidateId, second.candidateId)
  assert.equal(first.pricePointId, second.pricePointId)
  assert.equal(store.candidates.size, 1)
  assert.equal(store.points.size, 1)
})

await test("release correction is quarantined for DB-style revalidation", async () => {
  const store = new FakeSoldStore()
  await ingestSoldObservationWithStore(
    fixedSale(),
    store,
    { mode: "manual", fxResolver },
  )

  const corrected = await ingestSoldObservationWithStore(
    fixedSale({
      releaseId: "r2",
      exactReleaseMatch: true,
      originalRecordId: "123",
    }),
    store,
    { mode: "manual", fxResolver },
  )

  assert.equal(corrected.status, "needs_review")
  assert.equal(corrected.recomputeQueued, false)
  assert.equal(corrected.reasonCodes.includes("REVALIDATION_REQUIRED"), true)
  const candidate = [...store.candidates.values()][0]
  assert.equal(candidate.needsRevalidation, true)
  assert.equal(candidate.decision, "needs_review")
  const point = [...store.points.values()][0]
  assert.equal(point.valuationEligible, false)
})

await test("unverified SOLD state routes to review without a price point", async () => {
  const store = new FakeSoldStore()
  const result = await ingestSoldObservationWithStore(
    fixedSale({ sourceRecordKey: "sold-state-review", soldStateVerified: false }),
    store,
    { mode: "manual", fxResolver },
  )

  assert.equal(result.status, "needs_review")
  assert.equal(result.recomputeQueued, false)
  assert.equal(store.points.size, 0)
  const candidate = [...store.candidates.values()][0]
  assert.equal(candidate.reasonCodes.includes("SOLD_STATE_NOT_VERIFIED"), true)
})

await test("ambiguous packaging routes to review without a price point", async () => {
  const store = new FakeSoldStore()
  const result = await ingestSoldObservationWithStore(
    fixedSale({ sourceRecordKey: "review-1", packagingVerified: false }),
    store,
    { mode: "manual", fxResolver },
  )

  assert.equal(result.status, "needs_review")
  assert.equal(result.recomputeQueued, false)
  assert.equal(store.points.size, 0)
  const candidate = [...store.candidates.values()][0]
  assert.equal(candidate.decision, "needs_review")
  assert.equal(candidate.reasonCodes.includes("PACKAGING_UNVERIFIED"), true)
})

await test("auction SOLD remains eligible but lower-grade", async () => {
  const store = new FakeSoldStore()
  const result = await ingestSoldObservationWithStore(
    fixedSale({
      sourceRecordKey: "auction-1",
      saleMechanism: "auction",
      originalRecordId: "auction-1",
    }),
    store,
    { mode: "manual", fxResolver },
  )

  assert.equal(result.status, "promoted")
  const point = [...store.points.values()][0]
  assert.equal(point.observationType, "auction_awarded")
  assert.equal(point.evidenceGrade, "indicative")

  const candidate = [...store.candidates.values()][0]
  assert.equal(candidate.reasonCodes.includes("AUCTION_LOWER_WEIGHT"), true)
})

await test("same original event across sources is deduplicated", async () => {
  const store = new FakeSoldStore()
  await ingestSoldObservationWithStore(
    fixedSale(),
    store,
    { mode: "manual", fxResolver },
  )

  const duplicate = await ingestSoldObservationWithStore(
    fixedSale({
      sourceSlug: "licensed_fixture",
      sourceRecordKey: "provider-copy",
      originalSource: "EBAY_US",
      originalRecordId: "123",
    }),
    store,
    { mode: "manual", fxResolver },
  )

  assert.equal(duplicate.status, "duplicate")
  assert.equal(duplicate.recomputeQueued, false)
  assert.equal(store.points.size, 1)
})

await test("manual DB source cannot be promoted by a forged READY automation policy", async () => {
  const store = new FakeSoldStore()
  const forgedPolicy = {
    slug: "ebay_product_research",
    discovery: "automated",
    approvedForAutomation: true,
    runtimeVerified: true,
    requiresLicense: false,
    licenseReady: true,
  }

  await assert.rejects(
    () => ingestSoldObservationWithStore(
      fixedSale(),
      store,
      {
        mode: "automated",
        sourcePolicy: forgedPolicy,
        fxResolver,
      },
    ),
    /SOLD_SOURCE_INGESTION_MODE_NOT_AUTOMATED:ebay_product_research/,
  )
})

await test("READY licensed adapter can run the automated path", async () => {
  const store = new FakeSoldStore()
  const policy = {
    slug: "licensed_fixture",
    discovery: "automated",
    approvedForAutomation: true,
    runtimeVerified: true,
    requiresLicense: true,
    licenseReady: true,
  }

  const adapter = {
    sourcePolicy: policy,
    async scan({ releaseId }) {
      return [fixedSale({
        sourceSlug: undefined,
        sourceRecordKey: "licensed-event-1",
        releaseId,
        originalSource: "LICENSED_PROVIDER",
        originalRecordId: "licensed-event-1",
        currency: "EUR",
        price: 18,
      })]
        .map(({ sourceSlug: _sourceSlug, ...row }) => row)
    },
  }

  const summary = await runSoldResearchAdapterWithStore(
    adapter,
    { releaseId: "r1" },
    store,
    { fxResolver },
  )

  assert.deepEqual(summary, {
    scanned: 1,
    promoted: 1,
    needsReview: 0,
    rejected: 0,
    duplicates: 0,
  })
  assert.equal(store.points.size, 1)
  assert.equal(store.recompute.length, 1)
})

await test("missing seller downgrades fixed-price SOLD evidence to indicative", async () => {
  const normalized = await normalizeSoldObservation(
    fixedSale({
      sourceRecordKey: "seller-unknown",
      sellerFingerprint: null,
      currency: "EUR",
      price: 20,
    }),
    fxResolver,
  )

  assert.equal(normalized.decision, "accepted")
  assert.equal(normalized.evidenceGrade, "indicative")
  assert.equal(normalized.qualityFlags.includes("seller_unknown"), true)
})

await test("normalizer rejects multi-item lots fail-closed", async () => {
  const normalized = await normalizeSoldObservation(
    fixedSale({
      sourceRecordKey: "lot-1",
      isLot: true,
      quantity: 3,
      currency: "EUR",
      price: 45,
    }),
    fxResolver,
  )

  assert.equal(normalized.decision, "rejected")
  assert.equal(normalized.reasonCodes.includes("MULTI_ITEM_NOT_COMPARABLE"), true)
})


const { ingestReviewedSoldBatchWithStore } = await import("../lib/market/pipeline/reviewed-sold-batch.ts")
const batchCatalog = [
  { id: "r1", itemNumber: "19431", editionName: "Magnum Saber Premium", releaseYear: 2010,
    releaseType: "premium", chassis: "Super II", color: null, isOriginal: false, catalogVisibility: "public" },
  { id: "r2", itemNumber: "18014", editionName: "Avante Jr.", releaseYear: 1988,
    releaseType: "original", chassis: "Type 2", color: null, isOriginal: true, catalogVisibility: "public" },
]
function batchSale(overrides = {}) {
  const { releaseId, exactReleaseMatch, matchEvidence, ...base } = fixedSale({
    currency: "EUR", titleRaw: "Tamiya 19431 Magnum Saber Premium Super II", itemNumberObserved: "19431",
  })
  return { ...base, ...overrides }
}
await test("reviewed batch resolves current release, rejects uncertain old generation and continues", async () => {
  const store = new FakeSoldStore()
  const rows = [
    batchSale({ sourceRecordKey: "unknown", originalRecordId: "unknown", itemNumberObserved: "00000" }),
    batchSale({ sourceRecordKey: "avante", originalRecordId: "avante", itemNumberObserved: "18014", titleRaw: "Avante Jr. Type 2" }),
    batchSale({ sourceRecordKey: "magnum", originalRecordId: "magnum" }),
  ]
  const results = await ingestReviewedSoldBatchWithStore(rows, batchCatalog, store, { sourceUseConfirmed: true })
  assert.deepEqual(results.map(r => r.status), ["needs_review", "needs_review", "promoted"])
  assert.equal(results[1].reasonCodes[0], "ORIGINAL_GENERATION_UNCONFIRMED")
  assert.equal(results[1].pending.sourceRecordKey, "avante")
  assert.equal(store.points.size, 1)
  assert.equal(store.recompute.length, 1)
})
await test("reviewed batch matches explicit old generation and is idempotent on replay", async () => {
  const store = new FakeSoldStore()
  const row = batchSale({ sourceRecordKey: "old", originalRecordId: "old", itemNumberObserved: "18014", titleRaw: "1988 Avante Jr. Type 2" })
  const first = await ingestReviewedSoldBatchWithStore([row], batchCatalog, store, { sourceUseConfirmed: true })
  const again = await ingestReviewedSoldBatchWithStore([row], batchCatalog, store, { sourceUseConfirmed: true })
  assert.equal(first[0].status, "promoted")
  assert.equal(first[0].result.pricePointId, again[0].result.pricePointId)
  assert.equal(store.points.size, 1)
  assert.equal([...store.points.values()][0].releaseId, "r2")
})
await test("ambiguous shared code and draft generation never enter valuation", async () => {
  const store = new FakeSoldStore()
  const catalog = [...batchCatalog, { ...batchCatalog[1], id: "r3", releaseYear: 2005, catalogVisibility: "research_only" }]
  const rows = [
    batchSale({ sourceRecordKey: "ambiguous", originalRecordId: "ambiguous", itemNumberObserved: "18014", titleRaw: "Avante Jr. Type 2" }),
    batchSale({ sourceRecordKey: "draft", originalRecordId: "draft", itemNumberObserved: "18014", titleRaw: "2005 Avante Jr. Type 2" }),
    batchSale({ sourceRecordKey: "conflict", originalRecordId: "conflict", itemNumberObserved: "18014", titleRaw: "1988 2005 Avante Jr. Type 2",
      reviewedIdentity: { releaseId: "r2", evidence: ["packaging_generation_match", "image_reviewed"] } }),
  ]
  const results = await ingestReviewedSoldBatchWithStore(rows, catalog, store, { sourceUseConfirmed: true })
  assert.deepEqual(results.map(r => r.status), ["needs_review", "needs_review", "needs_review"])
  assert.equal(results[1].reasonCodes[0], "RELEASE_NOT_PUBLIC")
  assert.equal(results[2].reasonCodes[0], "CONFLICTING_GENERATION")
  assert.equal(store.points.size, 0)
})
await test("one partial-write error does not block later valid data; retry reuses candidate", async () => {
  const store = new FakeSoldStore()
  const original = store.upsertPricePoint.bind(store)
  let failed = false
  store.upsertPricePoint = async draft => {
    if (!failed) { failed = true; throw Error("temporary fixture error") }
    return original(draft)
  }
  const rows = [batchSale({ sourceRecordKey: "first", originalRecordId: "first" }), batchSale({ sourceRecordKey: "second", originalRecordId: "second" })]
  const results = await ingestReviewedSoldBatchWithStore(rows, batchCatalog, store, { sourceUseConfirmed: true })
  assert.deepEqual(results.map(r => r.status), ["retryable_error", "promoted"])
  const retry = await ingestReviewedSoldBatchWithStore([results[0].pending], batchCatalog, store, { sourceUseConfirmed: true })
  assert.equal(retry[0].status, "promoted")
  assert.equal(store.candidates.size, 2)
  assert.equal(store.points.size, 2)
})
await test("unresolved candidate is saved, and newly verified identity promotes it without another run", async () => {
  const store = new FakeSoldStore()
  const row = batchSale({ sourceRecordKey: "later", originalRecordId: "later", itemNumberObserved: "18014", titleRaw: "Avante Jr. Type 2" })
  const pending = await ingestReviewedSoldBatchWithStore([row], batchCatalog, store, { sourceUseConfirmed: true })
  assert.equal(pending[0].status, "needs_review")
  assert.equal(store.candidates.size, 1)
  assert.ok(pending[0].reviewCandidateId)
  assert.equal(store.points.size, 0)
  const promoted = await ingestReviewedSoldBatchWithStore([{ ...row, titleRaw: "1988 Avante Jr. Type 2" }], batchCatalog, store, { sourceUseConfirmed: true })
  assert.equal(promoted[0].status, "promoted")
  assert.equal(store.candidates.size, 1)
  assert.equal(store.points.size, 1)
})
await test("ambiguous re-observation does not demote prior accepted sale", async () => {
  const store = new FakeSoldStore()
  const row = batchSale({ sourceRecordKey: "later", originalRecordId: "later", itemNumberObserved: "18014", titleRaw: "1988 Avante Jr. Type 2" })
  await ingestReviewedSoldBatchWithStore([row], batchCatalog, store, { sourceUseConfirmed: true })
  const results = await ingestReviewedSoldBatchWithStore([{ ...row, titleRaw: "Avante Jr. Type 2" }], batchCatalog, store, { sourceUseConfirmed: true })
  assert.equal(results[0].status, "needs_review")
  assert.equal([...store.candidates.values()][0].decision, "accepted")
  assert.equal([...store.points.values()][0].valuationEligible, true)
})
await test("unconfirmed source and oversized batches stop before writes", async () => {
  const store = new FakeSoldStore()
  await assert.rejects(() => ingestReviewedSoldBatchWithStore([batchSale()], batchCatalog, store, { sourceUseConfirmed: false }), /SOURCE_USE_NOT_CONFIRMED/)
  await assert.rejects(() => ingestReviewedSoldBatchWithStore(Array(51).fill(batchSale()), batchCatalog, store, { sourceUseConfirmed: true }), /BATCH_TOO_LARGE/)
  assert.equal(store.candidates.size, 0)
})


const { parseReviewedEbaySoldInput } = await import("../lib/market/pipeline/reviewed-sold-input.ts")
const { readFileSync } = await import("node:fs")
await test("admin manual import is bounded, validated and uses canonical listing identity", async () => {
  const row = {listingId:"123456789012",marketplace:"EBAY_IT", itemNumber:"19431",
    title:"Tamiya 19431 Magnum Saber Premium Super II",soldOn:"2026-09-01",price:25,currency:"EUR",
    soldStateVerified:true,packagingVerified:true,isComplete:true,isLot:false,quantity:1,
    condition:"new_complete_unbuilt",saleMechanism:"fixed_price"}
  const date=new Date("2026-09-30T12:00:00Z")
  const parse=(rows,confirmed=true)=>parseReviewedEbaySoldInput(JSON.stringify(rows),confirmed,date)
  assert.throws(()=>parse([row],false),/autorizzato/)
  assert.throws(()=>parse(Array(11).fill(row)),/1 a 10/)
  for(const bad of [{soldOn:"2026-10-01"},{quantity:2},{packagingVerified:false},{price:-1},{listingId:"bad"},{shippingBasis:"included_exact"}]) assert.throws(()=>parse([{...row,...bad}]),/Riga 1/)
  const parsed=parse([row])[0]
  assert.equal(parsed.sourceRecordKey,"ebay-ended:123456789012")
  assert.equal(parsed.originalSource,"EBAY_IT")
  assert.equal(parsed.originalRecordId,row.listingId)
  assert.equal(parsed.rawPayload,undefined)
  const store=new FakeSoldStore()
  store.candidates.set("existing-ask",{id:"ask1",originalSource:"EBAY_IT",originalRecordId:row.listingId,observationType:"active_listing",decision:"accepted"})
  const outcome=await ingestReviewedSoldBatchWithStore([parsed],batchCatalog,store,{sourceUseConfirmed:true,now:date})
  assert.equal(outcome[0].status,"promoted")
  assert.equal(store.points.size,1)
  const replay=await ingestReviewedSoldBatchWithStore([parsed],batchCatalog,store,{sourceUseConfirmed:true,now:date})
  assert.equal(replay[0].result.pricePointId,outcome[0].result.pricePointId)
  assert.equal(store.points.size,1)
  // Real repository filter must distinguish completed sales from active listings.
  assert.match(readFileSync(new URL("../lib/market/pipeline/sold-ingestion-repository.ts",import.meta.url),"utf8"),
    /\.eq\("decision", "accepted"\)\s*\.in\("observation_type", \["sold_confirmed", "marketplace_sold", "auction_awarded"\]\)/)
  const adminAction=readFileSync(new URL("../lib/actions/admin.ts",import.meta.url),"utf8")
  assert.match(adminAction,/export async function importAdminReviewedSoldAction\([^)]*\) \{\s*await requireAdmin\(\)/)
})
await test("simulated manual scan: match, import, queue, compute, reject overlap, retry, and preserve collection ASK", async () => {
  const { selectCurrentSoldEvidence } = await import("../lib/market/pipeline/sold-selection.ts")
  const { computeCurrentMarketSignal } = await import("../lib/market/pipeline/market-model.ts")
  const { applyPublicMarketPublicationPolicy } = await import("../lib/market/pipeline/market-publication-policy.ts")
  const { sealedCollectionReference } = await import("../lib/market/collection-valuation.ts")
  const asOfDate = "2026-12-24"
  const store = new FakeSoldStore()
  const catalog = [...batchCatalog, { ...batchCatalog[1], id: "r3", releaseYear: 2024,
    editionName: "Avante Jr. 2024 Reissue", releaseType: "reissue", isOriginal: false }]
  store.releases.add("r3")
  const aggregate = [{stableId:"avante-history",sourceId:"src-ebay",averagePriceEUR:18,salesCount:5,sellerCount:3,
    periodStart:"2026-09-01",periodEnd:"2026-11-30",grain:"rolling_window",evidenceGrade:"indicative",attributionStatus:"release_exact"}]
  const opts = {sourceUseConfirmed:true,now:new Date(asOfDate+"T12:00:00Z")}
  const sale = (key, price, soldOn, extra={}) => batchSale({sourceRecordKey:key, originalRecordId:key,
    price,soldOn,observedAt:asOfDate+"T12:00:00Z", shippingBasis:"excluded",
    sellerFingerprint:"test:"+key, ...extra})
  const avante = (key,price,day,extra={})=>sale(key,price,day,{itemNumberObserved:"18014",
    titleRaw:"Tamiya 18014 Avante Jr. 1988 Type 2",...extra})
  const rows=[
    sale("first",20,"2026-12-20"),
    avante("new-1",30,"2026-12-15"),
    sale("duplicate",20,"2026-12-20",{originalRecordId:"first"}),
    avante("ambiguous",45,"2026-12-16",{titleRaw:"Tamiya 18014 Avante Jr. Type 2"}),
    avante("overlap",55,"2026-11-30"),
    avante("fail",29,"2026-12-17"),
    avante("new-2",32,"2026-12-18"),
  ]
  const original=store.upsertPricePoint.bind(store)
  let failed=false
  store.upsertPricePoint=async draft=>{
    if(draft.price===29&&!failed){failed=true;throw Error("synthetic transport error")}
    return original(draft)
  }
  const calculate=(releaseId)=>{
    // Simulate the read side of the recompute worker using only saved eligible points.
    const granular=[...store.points.values()].filter(p=>p.releaseId===releaseId&&p.valuationEligible&&!p.needsRevalidation)
      .map(p=>({stableId:p.id,sourceId:p.sourceId,averagePriceEUR:p.marketPriceEUR,salesCount:1,
        sellerCount:1,periodStart:p.soldOn,periodEnd:p.soldOn,grain:"event",evidenceGrade:p.evidenceGrade}))
    const historical=releaseId==="r2"?aggregate:[]
    const selected=selectCurrentSoldEvidence({granular,aggregate:historical,asOfDate})
    const computed=computeCurrentMarketSignal({offers:[],soldEvidence:selected,asOfDate})
    const pub=applyPublicMarketPublicationPolicy(computed,selected,asOfDate,historical)
    return {selected:selected.map(x=>x.stableId),soldUnits:pub.soldUnits,soldAnchorEUR:pub.soldAnchorEUR,marketValueEUR:pub.marketValueEUR}
  }
  const baseline=calculate("r2")
  assert.equal(baseline.soldUnits,5)
  assert.equal(baseline.marketValueEUR,18)
  const outcomes=await ingestReviewedSoldBatchWithStore(rows,catalog,store,opts)
  assert.deepEqual(outcomes.map(x=>x.status),["promoted","promoted","duplicate","needs_review","promoted","retryable_error","promoted"])
  assert.equal(store.points.size,4)
  assert.equal(store.recompute.length,4)
  assert.ok(outcomes[3].reviewCandidateId)
  assert.equal(calculate("r3").soldUnits,0)
  const first=calculate("r1")
  assert.equal(first.soldUnits,1)
  assert.equal(first.soldAnchorEUR,20)
  const updated=calculate("r2")
  assert.equal(updated.soldUnits,7)
  assert.ok(updated.marketValueEUR>baseline.marketValueEUR)
  const retry=await ingestReviewedSoldBatchWithStore([outcomes[5].pending],catalog,store,opts)
  assert.equal(retry[0].status,"promoted")
  const final=calculate("r2")
  assert.equal(final.soldUnits,8)
  const beforeReplay=store.points.size
  await ingestReviewedSoldBatchWithStore([rows[0],rows[1],rows[6]],catalog,store,opts)
  assert.equal(store.points.size,beforeReplay)
  assert.deepEqual(calculate("r2"),final)
  // Catalog and collection use separate SOLD and ASK references.
  const snapshot=(v)=>({valueEUR:v.marketValueEUR,soldAnchorEUR:v.soldAnchorEUR,soldUnits:v.soldUnits,startingItemPriceEUR:24,currentAskOrigin:"eu"})
  assert.equal(sealedCollectionReference(snapshot(baseline))?.valueEUR,24)
  assert.equal(sealedCollectionReference(snapshot(final))?.valueEUR,24)
  console.log("SIMULATED SCAN RESULTS",JSON.stringify({outcomes:outcomes.map((o,i)=>[rows[i].sourceRecordKey,o.status]),
    first,baseline,updated,final,retry:retry[0].status,points:store.points.size,collectionAskEUR:24}))
})



await test("SOLD repository explicitly initializes observation dates and preserves them on replay", async () => {
  // Load the actual repository with its privileged client factory disabled.
  // This is a local PostgREST-shaped fixture, never a production DB connection.
  const hook = `
    export async function resolve(specifier, context, nextResolve) {
      if (context.parentURL?.endsWith("/sold-ingestion-repository.ts")) {
        if (specifier === "server-only") return { url: "data:text/javascript,export%20{}", shortCircuit: true }
        if (specifier === "@/lib/supabase/admin") return {
          url: "data:text/javascript,export%20function%20createAdminClient()%7Bthrow%20Error('fixture%20must%20inject%20client')%7D",
          shortCircuit: true
        }
      }
      return nextResolve(specifier, context)
    }
  `
  register("data:text/javascript," + encodeURIComponent(hook), import.meta.url)
  const { SupabaseSoldIngestionStore } = await import("../lib/market/pipeline/sold-ingestion-repository.ts")
  let row = null
  let inserts = 0
  let updates = 0
  const client = {
    from(table) {
      assert.equal(table, "market_candidates")
      let operation = "read", payload, filters = []
      const query = {
        select() { return this },
        eq(key, value) { filters.push([key, value]); return this },
        insert(value) { operation = "insert"; payload = value; return this },
        update(value) { operation = "update"; payload = value; return this },
        async maybeSingle() { return { data: row ? { ...row } : null, error: null } },
        async single() {
          if (operation === "insert") {
            assert.equal(row, null, "must not insert a duplicate")
            assert.ok(payload.first_observed_at, "explicit first observation required")
            inserts++
            row = { id: "c1", ...payload }
          } else {
            assert.equal(operation, "update")
            assert.equal(Object.hasOwn(payload, "first_observed_at"), false)
            assert.ok(filters.some(([k,v]) => k === "last_observed_at" && v === row.last_observed_at))
            updates++
            Object.assign(row, payload)
          }
          assert.ok(Date.parse(row.last_observed_at) >= Date.parse(row.first_observed_at),
            "market_candidates_observation_time_check")
          return { data: { ...row }, error: null }
        },
      }
      return query
    },
  }
  const store = new SupabaseSoldIngestionStore(client)
  // Reuse a full canonical fixture draft instead of inventing a database record.
  const memory = new FakeSoldStore()
  await ingestSoldObservationWithStore(fixedSale({ observedAt: "2026-12-24T16:30:00Z" }), memory,
    { mode: "manual", fxResolver })
  const draft = [...memory.candidates.values()][0]
  const first = await store.upsertCandidate(draft)
  assert.equal(row.first_observed_at, draft.observedAt)
  assert.equal(row.last_observed_at, draft.observedAt)
  const later = await store.upsertCandidate({ ...draft, observedAt: "2026-12-24T16:35:00Z" })
  const stale = await store.upsertCandidate({ ...draft, observedAt: "2026-12-24T16:32:00Z" })
  assert.equal(first.id, later.id)
  assert.equal(first.id, stale.id)
  assert.equal(inserts, 1)
  assert.equal(updates, 2)
  assert.equal(row.first_observed_at, draft.observedAt)
  assert.equal(row.last_observed_at, "2026-12-24T16:35:00Z")
})

await test("SOLD repository confirms the atomic queue without writing or resetting a lock", async () => {
  const { SupabaseSoldIngestionStore } = await import("../lib/market/pipeline/sold-ingestion-repository.ts")
  let queued = true
  let computed = "2026-12-24T17:00:00Z"
  const tables = []
  const client = {
    from(table) {
      tables.push(table)
      const query = {
        select() { return this },
        eq() { return this },
        async maybeSingle() {
          return { data: table === "market_recompute_queue"
            ? queued ? { release_id: "r1" } : null
            : { computed_at: computed }, error: null }
        },
      }
      return query
    },
  }
  const store = new SupabaseSoldIngestionStore(client)
  await store.enqueueRecompute("r1", "new_complete_unbuilt", "2026-12-24T18:00:00Z")
  assert.deepEqual(tables, ["market_recompute_queue"])
  queued = false
  await assert.rejects(() => store.enqueueRecompute("r1", "new_complete_unbuilt", "2026-12-24T18:00:00Z"), /not queued or completed/)
  computed = "2026-12-24T18:01:00Z"
  await store.enqueueRecompute("r1", "new_complete_unbuilt", "2026-12-24T18:00:00Z")
  assert.match(readFileSync(new URL("../lib/actions/admin.ts", import.meta.url), "utf8"), /after\(async \(\) => \{[\s\S]*?runMarketRecomputeBatch\(queuedCount\)/)
})

console.log(`${passed} passed, 0 failed`)
console.log("MARKET SOLD INGESTION TEST PASSED")

