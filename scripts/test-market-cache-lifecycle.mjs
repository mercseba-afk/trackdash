import assert from "node:assert/strict"
import { test } from "node:test"
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import { resolve, dirname } from "node:path"
import { AsyncLocalStorage } from "node:async_hooks"
import vm from "node:vm"
import ts from "typescript"

const require = createRequire(import.meta.url)
globalThis.AsyncLocalStorage ??= AsyncLocalStorage
const { unstable_cache } = require("next/cache")
const { workAsyncStorage } = require("next/dist/server/app-render/work-async-storage.external.js")
const root = resolve(new URL("..", import.meta.url).pathname)
const DAY = 86_400_000
const BASE = Date.parse("2026-10-14T12:00:00Z")
const iso = (ms) => new Date(ms).toISOString()
const read = (file) => readFileSync(resolve(root, file), "utf8")

// Run actual source; unexpected package/network/DB imports fail immediately.
function loader(clock, mocks = {}) {
  const modules = new Map()
  class ClockDate extends Date {
    constructor(...args) { super(...(args.length ? args : [clock.now])) }
    static now() { return clock.now }
  }
  function load(file) {
    file = resolve(root, file)
    if (!/\.(ts|tsx)$/.test(file)) file += ".ts"
    if (modules.has(file)) return modules.get(file)
    const exports = {}
    modules.set(file, exports)
    const output = ts.transpileModule(readFileSync(file, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
    }).outputText
    vm.runInNewContext(output, {
      exports, process: { env: {} }, Date: ClockDate, console: { error: () => {} },
      fetch: () => { throw Error("NETWORK_FORBIDDEN") },
      require: (name) => {
        if (Object.hasOwn(mocks, name)) return mocks[name]
        if (name === "server-only") return {}
        if (name.startsWith("@/")) return load(name.slice(2))
        if (name.startsWith(".")) return load(resolve(dirname(file), name))
        throw Error("UNEXPECTED_IMPORT:" + name)
      },
      window: mocks.window, document: mocks.document,
    }, { filename: file })
    return exports
  }
  return load
}

const row = { marketValueEUR: "30", soldAnchorEUR: "25", soldUnits: 5, trendPercent: "10", trendBasis: "sold", startingOfferCandidateId: "a", computedAt: iso(BASE), marketRegime: "mixed_scarce" }
function offer(id, price, checkedAt = BASE - 15 * DAY + 500) {
  return { candidateId: id, releaseId: "r", sourceId: "source", channel: "marketplace", itemPriceEUR: String(price), shippingEUR: "2", effectiveCostEUR: String(price + 2), costBasis: "delivered", lastCheckedAt: iso(checkedAt), originCountry: "IT", sourceMarketRegion: "europe", listingKey: id, sellerFingerprint: id, acceptedExactKit: true }
}
function projection(clock) {
  const load = loader(clock, {
    "@/lib/db/queries/market": {},
    "@/lib/supabase/admin": { createAdminClient: () => { throw Error("DB_FORBIDDEN") } },
  })
  return { load, project: (offers, signal = row) => load("lib/market/public.ts").toPublicMarketSignalView(signal, null, offers) }
}

// Deterministic hook/event/timer harness around the real Provider TSX.
// It tests effects and races, not browser rendering or authentication UX.
function providerHarness(initialSignals, action, clock = { now: BASE }) {
  const slots = [], effects = [], timers = new Map(), listeners = new Map()
  let cursor = 0, dirty = false, snapshot, renders = 0, timerId = 0
  const equal = (a, b) => a?.length === b?.length && a.every((x, i) => x === b[i])
  const react = {
    createContext: () => ({ Provider: "provider" }), useContext: () => snapshot,
    useState: (initial) => {
      const i = cursor++
      slots[i] ??= { value: typeof initial === "function" ? initial() : initial }
      return [slots[i].value, (next) => {
        const value = typeof next === "function" ? next(slots[i].value) : next
        if (value !== slots[i].value) { slots[i].value = value; dirty = true }
      }]
    },
    useRef: (value) => { const i = cursor++; return slots[i] ??= { current: value } },
    useCallback: (fn, deps) => { const i = cursor++; if (!equal(slots[i]?.deps, deps)) slots[i] = { deps, fn }; return slots[i].fn },
    useEffect: (fn, deps) => {
      const i = cursor++
      if (!equal(slots[i]?.deps, deps)) effects.push(() => { slots[i]?.cleanup?.(); slots[i] = { deps, cleanup: fn() } })
    },
  }
  const add = (event, fn) => { const set = listeners.get(event) ?? new Set(); set.add(fn); listeners.set(event, set) }
  const remove = (event, fn) => listeners.get(event)?.delete(fn)
  const schedule = (fn, delay, repeat) => { const id = ++timerId; timers.set(id, { fn, at: clock.now + delay, repeat }); return id }
  const win = { addEventListener: add, removeEventListener: remove, setTimeout: (fn, delay) => schedule(fn, delay, 0), clearTimeout: (id) => timers.delete(id), setInterval: (fn, delay) => schedule(fn, delay, delay), clearInterval: (id) => timers.delete(id) }
  const doc = { hidden: false, addEventListener: add, removeEventListener: remove }
  const load = loader(clock, { react, "react/jsx-runtime": { jsx: (type, props) => ({ type, props }) }, "@/lib/actions/market": { getPublicMarketSignalsAction: action }, window: win, document: doc })
  const provider = load("lib/market/context.tsx")
  function flush() {
    let limit = 0
    do {
      dirty = false; cursor = 0; renders++
      snapshot = provider.MarketSignalsProvider({ initialSignals, children: null }).props.value
      for (const effect of effects.splice(0)) effect()
      assert.ok(++limit < 30, "no render loop")
    } while (dirty)
  }
  async function settle() { for (let i = 0; i < 8; i++) await Promise.resolve(); if (dirty) flush() }
  flush()
  return {
    doc, clock, get snapshot() { return snapshot }, get renders() { return renders }, settle,
    async event(name) { for (const fn of listeners.get(name) ?? []) fn(); await settle() },
    async advance(ms, intervals = true) {
      const target = clock.now + ms
      for (;;) {
        const next = [...timers].filter(([, t]) => t.at <= target && (intervals || !t.repeat)).sort((a, b) => a[1].at - b[1].at)[0]
        if (!next) break
        const [id, t] = next; clock.now = t.at
        if (t.repeat) t.at += t.repeat; else timers.delete(id)
        t.fn(); await settle()
      }
      clock.now = target; await settle()
    },
    unmount() { for (const slot of slots) slot?.cleanup?.() },
  }
}

test("projection deadlines preserve inclusive 15/31d TTL and representative ASK's existing 15d window", () => {
  const clock = { now: BASE }, { project } = projection(clock)
  assert.equal(project([offer("a", 10), offer("b", 20, BASE)]).offersValidUntil, iso(BASE + 500))
  clock.now += 500
  assert.equal(project([offer("a", 10), offer("b", 20, BASE)]).representativeAskItemEUR, 15)
  clock.now++
  const after = project([offer("a", 10), offer("b", 20, BASE)])
  assert.equal(after.representativeAskItemEUR, 20)
  assert.equal(after.currentOfferCount, 1)
  assert.equal(after.startingItemPriceEUR, null, "no replacement canonical shopping offer")
  const retail = { ...offer("a", 10, clock.now - 15 * DAY + 1000), channel: "retail" }
  assert.equal(project([retail]).offersValidUntil, iso(clock.now + 1000))
  clock.now += 1001
  assert.equal(project([retail]).representativeAskItemEUR, null)
  assert.equal(project([retail]).startingItemPriceEUR, 10)
  assert.equal(project([retail]).offersValidUntil, iso(Date.parse(retail.lastCheckedAt) + 31 * DAY))
})

test("immutable expiry retains dated catalog/Collection ASK and removes purchasable Wishlist claims", () => {
  const clock = { now: BASE }, { project, load } = projection(clock)
  const original = { r: project([offer("a", 10)]) }
  const { expirePublicMarketSignals } = load("lib/market/snapshot-expiry.ts")
  assert.equal(expirePublicMarketSignals(original, BASE + 500), original)
  const expired = expirePublicMarketSignals(original, BASE + 501)
  assert.equal(original.r.startingItemPriceEUR, 10)
  for (const field of ["valueEUR", "soldAnchorEUR", "soldUnits", "trendPercent", "trendBasis"]) assert.equal(expired.r[field], original.r[field])
  for (const field of ["startingItemPriceEUR", "startingEffectiveCostEUR", "representativeAskItemEUR", "activeAnchorEUR", "retailAnchorEUR"]) assert.equal(expired.r[field], null)
  assert.equal(expired.r.historicalAskItemEUR, 10)
  assert.equal(expired.r.historicalAskItemPlusShippingEUR, 12)
  const { sealedCollectionReference } = load("lib/market/collection-valuation.ts")
  const { observedMarketKnownPurchaseCost, observedMarketReferenceIsHistorical } = load("lib/market/presentation.ts")
  assert.equal(observedMarketKnownPurchaseCost(expired.r), null)
  assert.equal(observedMarketReferenceIsHistorical(expired.r), true)
  assert.equal(sealedCollectionReference(expired.r).valueEUR, 10)
  assert.equal(sealedCollectionReference({ ...expired.r, valueEUR: null }).valueEUR, 10)
  assert.equal(sealedCollectionReference({ ...expired.r, valueEUR: null, soldUnits: 0, soldAnchorEUR: null }).valueEUR, 10)
  assert.equal(expirePublicMarketSignals(expired, Date.parse(original.r.observedPriceAt) + 180 * DAY + 1).r.historicalAskItemEUR, null)
})

test("installed Next cache: shared cold/hit, 60s stale revalidation failure, expiry and recovery", async () => {
  const clock = { now: BASE }, { project } = projection(clock)
  let value = { r: project([offer("a", 10), offer("b", 20, BASE)]) }
  let entry, writtenAt = 0, reads = 0, fail = false
  const incrementalCache = {
    generateSimpleCacheKey: async (key) => key,
    get: async () => entry ? { value: entry, isStale: clock.now - writtenAt > 60_000 } : null,
    set: async (_, next) => { entry = next; writtenAt = clock.now },
  }
  const load = loader(clock, { "next/cache": { unstable_cache }, "./public": { getPublicMarketSignalMap: async () => { reads++; if (fail) throw Error("simulated outage"); return structuredClone(value) } } })
  const cached = load("lib/market/public-cached.ts").getCachedPublicMarketSignalMap
  async function request() {
    const store = { incrementalCache, nextFetchId: 1, isStaticGeneration: false }
    const result = await workAsyncStorage.run(store, cached)
    await Promise.all(Object.values(store.pendingRevalidates ?? {}))
    return result
  }
  await request(); await request(); assert.equal(reads, 1)
  clock.now += 501
  value = { r: project([offer("a", 10), offer("b", 20, BASE)]) }
  assert.equal((await request()).r.representativeAskItemEUR, 20, "surviving seller, canonical re-projection")
  fail = true
  assert.equal((await request()).r.representativeAskItemEUR, 20, "reuse already verified, still-valid recovery within 60s")
  clock.now += 60_000
  const originalError = console.error; console.error = () => {}
  try { assert.equal((await request()).r.representativeAskItemEUR, null) } finally { console.error = originalError }
  fail = false
  assert.equal((await request()).r.representativeAskItemEUR, null, "failed recovery is throttled while SWR recovers")
  assert.equal((await request()).r.representativeAskItemEUR, 20)
  const recovered = reads
  assert.equal((await request()).r.representativeAskItemEUR, 20)
  assert.equal(reads, recovered)
})

test("provider expires without HTTP, skips hidden polls and protects suspended PWA resume", async () => {
  const clock = { now: BASE }, { project } = projection(clock)
  const initial = { r: project([offer("a", 10)]) }
  let calls = 0
  const host = providerHarness(initial, async () => { calls++; throw Error("offline") }, clock)
  host.doc.hidden = true
  await host.advance(501)
  assert.equal(host.snapshot.r.startingItemPriceEUR, null)
  await host.advance(240_000); assert.equal(calls, 0)
  host.doc.hidden = false
  await host.event("visibilitychange"); await host.event("focus")
  assert.equal(calls, 1)
  assert.equal(host.snapshot.r.valueEUR, 30)
  host.unmount()
  const suspended = providerHarness(initial, () => new Promise(() => {}), { now: BASE })
  suspended.clock.now += 1000
  await suspended.event("visibilitychange")
  assert.equal(suspended.snapshot.r.startingItemPriceEUR, null, "expiry before HTTP throttle allows a request")
  suspended.unmount()
})

test("60-second revalidation is SWR, not a hard bound; failure retains valid evidence and later recovery converges", async () => {
  const clock = { now: BASE }, { project } = projection(clock)
  let value = { r: project([offer("a", 10, BASE)]) }, entry, writtenAt = 0, fail = false
  const cache = {
    generateSimpleCacheKey: async (key) => key,
    get: async () => entry ? { value: entry, isStale: clock.now - writtenAt > 60_000 } : null,
    set: async (_, next) => { entry = next; writtenAt = clock.now },
  }
  const load = loader(clock, { "next/cache": { unstable_cache }, "./public": { getPublicMarketSignalMap: async () => { if (fail) throw Error("simulated outage"); return structuredClone(value) } } })
  const cached = load("lib/market/public-cached.ts").getCachedPublicMarketSignalMap
  async function request() {
    const store = { incrementalCache: cache, nextFetchId: 1, isStaticGeneration: false }
    const result = await workAsyncStorage.run(store, cached)
    await Promise.all(Object.values(store.pendingRevalidates ?? {}))
    return result
  }
  assert.equal((await request()).r.valueEUR, 30)
  clock.now += 60_001; fail = true
  const originalError = console.error; console.error = () => {}
  try { assert.equal((await request()).r.valueEUR, 30) } finally { console.error = originalError }
  fail = false; value = { r: { ...value.r, valueEUR: 40 } }
  assert.equal((await request()).r.valueEUR, 30, "SWR returns old snapshot while revalidating")
  assert.equal((await request()).r.valueEUR, 40)
})

test("concurrent expiry reads share one in-flight canonical read; a cold cache error is not a fabricated snapshot", async () => {
  const clock = { now: BASE }, { project } = projection(clock)
  const expired = { r: project([offer("a", 10)]) }
  clock.now += 501
  let calls = 0, finish
  const load = loader(clock, {
    "next/cache": { unstable_cache: () => async () => structuredClone(expired) },
    "./public": { getPublicMarketSignalMap: () => { calls++; return new Promise((resolve) => { finish = resolve }) } },
  })
  const cached = load("lib/market/public-cached.ts").getCachedPublicMarketSignalMap
  const first = cached(), second = cached()
  for (let i = 0; i < 6; i++) await Promise.resolve()
  assert.equal(calls, 1)
  finish({ r: project([offer("b", 20, BASE)]) })
  const results = await Promise.all([first, second])
  assert.equal(results[0].r.representativeAskItemEUR, 20)
  assert.equal(results[1].r.representativeAskItemEUR, 20)
  const cold = loader(clock, { "next/cache": { unstable_cache: () => async () => { throw Error("cold cache unavailable") } }, "./public": {} })
  await assert.rejects(cold("lib/market/public-cached.ts").getCachedPublicMarketSignalMap(), /cold cache unavailable/)
})

test("sequential requests for the same expired cache entry do not repeat recovery reads", async () => {
  const clock = { now: BASE }, { project } = projection(clock)
  const expired = { r: project([offer("a", 10)]) }
  clock.now += 501
  let calls = 0, fail = false
  const load = loader(clock, {
    "next/cache": { unstable_cache: () => async () => structuredClone(expired) },
    "./public": { getPublicMarketSignalMap: async () => {
      calls++
      if (fail) throw Error("simulated outage")
      return { r: project([offer("b", 20, BASE)]) }
    } },
  })
  const cached = load("lib/market/public-cached.ts").getCachedPublicMarketSignalMap
  for (let i = 0; i < 5; i++) assert.equal((await cached()).r.representativeAskItemEUR, 20)
  assert.equal(calls, 1, "sequential requests share a bounded recovery result")
  clock.now += 60_001; fail = true
  for (let i = 0; i < 5; i++) {
    const safe = await cached()
    assert.equal(safe.r.startingItemPriceEUR, null)
    assert.equal(safe.r.valueEUR, 30)
    assert.equal(safe.r.soldAnchorEUR, 25)
  }
  assert.equal(calls, 2, "failed recovery is also bounded")
  clock.now += 60_001; fail = false
  assert.equal((await cached()).r.representativeAskItemEUR, 20)
  assert.equal(calls, 3, "recovery resumes after the existing cache interval")
})

test("historical-only expiry does not bypass the shared data cache", async () => {
  const clock = { now: BASE }
  const snapshot = { r: { valueEUR: 30, historicalAskItemEUR: 10, historicalAskObservedAt: iso(BASE - 181 * DAY) } }
  let calls = 0
  const load = loader(clock, {
    "next/cache": { unstable_cache: () => async () => structuredClone(snapshot) },
    "./public": { getPublicMarketSignalMap: async () => { calls++; return snapshot } },
  })
  const safe = await load("lib/market/public-cached.ts").getCachedPublicMarketSignalMap()
  assert.equal(safe.r.historicalAskItemEUR, null)
  assert.equal(safe.r.valueEUR, 30)
  assert.equal(calls, 0)
})

test("bounded recovery expires its own ASK and never overrides a changed cache snapshot", async () => {
  const clock = { now: BASE }, { project } = projection(clock)
  let snapshot = { r: project([offer("a", 10)]) }, calls = 0
  clock.now += 501
  const load = loader(clock, {
    "next/cache": { unstable_cache: () => async () => structuredClone(snapshot) },
    "./public": { getPublicMarketSignalMap: async () => {
      calls++
      return { r: project([offer("b", 20, BASE - 15 * DAY + 1000)]) }
    } },
  })
  const cached = load("lib/market/public-cached.ts").getCachedPublicMarketSignalMap
  assert.equal((await cached()).r.representativeAskItemEUR, 20)
  clock.now += 500
  const expired = await cached()
  assert.equal(expired.r.startingItemPriceEUR, null)
  assert.equal(expired.r.representativeAskItemEUR, null)
  assert.equal(expired.r.valueEUR, 30)
  assert.equal(expired.r.soldAnchorEUR, 25)
  assert.equal(calls, 1)
  snapshot = { r: { ...project([offer("c", 40, BASE)]), valueEUR: 45 } }
  assert.equal((await cached()).r.valueEUR, 45, "new shared data takes precedence")
  assert.equal((await cached()).r.representativeAskItemEUR, 40)
  snapshot = { r: { ...snapshot.r, offersValidUntil: iso(BASE) } }
  await cached()
  assert.equal(calls, 2, "changed expired cache entry is not masked by old recovery")
})

test("provider: 120s polling, focus coalescing, unchanged snapshots, out-of-order responses, unmount", async () => {
  const initial = { r: { valueEUR: 30 } }, pending = []
  const host = providerHarness(initial, () => new Promise((resolve) => pending.push(resolve)))
  await host.event("focus"); assert.equal(pending.length, 0)
  await host.advance(60_000); await host.event("focus"); await host.event("visibilitychange")
  assert.equal(pending.length, 1)
  pending[0](structuredClone(initial)); await host.settle()
  const renders = host.renders
  await host.advance(60_000); assert.equal(pending.length, 2)
  pending[1](structuredClone(initial)); await host.settle(); assert.equal(host.renders, renders)
  await host.advance(120_000); await host.advance(120_000)
  pending[3]({ r: { valueEUR: 40 } }); await host.settle()
  pending[2]({ r: { valueEUR: 35 } }); await host.settle(); assert.equal(host.snapshot.r.valueEUR, 40)
  await host.advance(120_000); host.unmount()
  pending[4]({ r: { valueEUR: 10 } }); await host.settle(); assert.equal(host.snapshot.r.valueEUR, 40)
})

test("browser timeout cap rearms and delayed expired responses never revive ASK", async () => {
  const clock = { now: BASE }, { project } = projection(clock)
  const initial = { r: project([{ ...offer("a", 10, BASE), channel: "retail" }]) }
  initial.r.representativeAskItemEUR = null; initial.r.offersValidUntil = iso(BASE + 31 * DAY)
  const host = providerHarness(initial, () => new Promise(() => {}), clock)
  await host.advance(31 * DAY + 1, false)
  assert.equal(host.snapshot.r.startingItemPriceEUR, null); host.unmount()
  const pending = [], delayed = providerHarness({ r: { valueEUR: 30 } }, () => new Promise((resolve) => pending.push(resolve)))
  await delayed.advance(120_000)
  pending[0]({ r: { ...initial.r, offersValidUntil: iso(BASE + 1) } }); await delayed.settle()
  assert.equal(delayed.snapshot.r.startingItemPriceEUR, null); delayed.unmount()
})

test("public projection/cache excludes raw audit, candidate, seller and user payload", () => {
  const clock = { now: BASE }, { project } = projection(clock), canary = "PRIVATE_IDENTITY_CANARY"
  const result = project([{ ...offer("a", 10), raw_payload: canary, sellerFingerprint: canary, candidateId: canary }], { ...row, startingOfferCandidateId: canary, user_id: canary, collection: canary })
  assert.doesNotMatch(JSON.stringify(result), /PRIVATE_IDENTITY_CANARY|raw_payload|sellerFingerprint|candidateId|user_id|"collection":/)
  assert.doesNotMatch(read("lib/market/public-cached.ts"), /cookies\(|headers\(|withUserContext|collection_items|wishlist_items|marketplace_sales/)
  assert.match(read("public/sw.js"), /event.request.method !== "GET" \|\| event.request.mode !== "navigate"/)
})

test("real analytics use ASK-only totals and rankings while Wishlist keeps separate market context", () => {
  const clock = { now: BASE }, { project } = projection(clock)
  const load = loader(clock, { "@/lib/data/corrected-products": {
    getProductById: () => { throw Error("UNEXPECTED_CATALOG_FALLBACK") },
    resolveRelease: () => { throw Error("UNEXPECTED_RELEASE_FALLBACK") },
  } })
  const { enrichCollection, portfolioSummary, topValued, enrichWishlist } = load("lib/analytics.ts")
  const { expirePublicMarketSignals } = load("lib/market/snapshot-expiry.ts")
  const current = project([offer("a", 10), {...offer("b", 20), sourceSlug:"ebay_active_public"}])
  const signals = {
    mv: { ...current, representativeAskItemEUR:30, collectionAskItemEUR:30, collectionAskSellerCount:2, collectionAskObservedAt:iso(BASE), offersValidUntil:iso(BASE+500) },
    sold: { ...current, representativeAskItemEUR:25, collectionAskItemEUR:25, collectionAskSellerCount:2, collectionAskObservedAt:iso(BASE), offersValidUntil:iso(BASE+500), valueEUR: null, soldAnchorEUR: 25 },
    ask: { ...current, representativeAskItemEUR:10, collectionAskItemEUR:10, collectionAskSellerCount:2, collectionAskObservedAt:iso(BASE), offersValidUntil:iso(BASE+500), valueEUR: null, soldAnchorEUR: null, soldUnits: 0 },
  }
  const catalog = [{ id: "p", releases: Object.keys(signals).map((id) => ({ id })) }]
  const owned = ["mv", "sold", "ask"].map((releaseId, i) => ({ id: String(i), productId: "p", releaseId, condition: "Sealed", acquisitionPriceEUR: 20 }))
  owned.push({ ...owned[0], id: "built", condition: "Built" }, { ...owned[0], id: "opened", condition: "New / Opened" })
  const unchanged = JSON.stringify(owned)
  const enriched = enrichCollection(owned, signals, catalog)
  const summary = portfolioSummary(enriched)
  assert.equal(summary.marketReferenceValue, 65)
  assert.equal(summary.marketReferenceCount, 3)
  assert.equal(summary.gainCount, 3)
  assert.equal(summary.gain, 5)
  assert.equal(topValued(enriched, 5).map((entry) => entry.release.id).join(","), "mv,sold,ask")
  const wishlist = [{ productId: "p", releaseId: "ask", targetPrice: 12 }]
  assert.equal(enrichWishlist(wishlist, signals, catalog)[0].belowTarget, true)
  const expired = expirePublicMarketSignals(signals, BASE + 501)
  const after = portfolioSummary(enrichCollection(owned, expired, catalog))
  assert.equal(after.marketReferenceValue, 30)
  assert.equal(after.marketReferenceCount, 3)
  assert.equal(after.gain, -30)
  assert.equal(enrichWishlist(wishlist, expired, catalog)[0].belowTarget, false)
  const outdated = expirePublicMarketSignals(signals, BASE + 181 * DAY)
  assert.equal(portfolioSummary(enrichCollection(owned, outdated, catalog)).marketReferenceValue, 0)
  assert.equal(JSON.stringify(owned), unchanged, "never mutate copy identities/conditions/acquisition data")
})

test("collection projection mirrors the exact catalog asking price for every geography", () => {
  const { project } = projection({now:BASE})
  const external = (id, price, country) => ({...offer(id,price,BASE),sourceSlug:"ebay_active_public",originCountry:country})
  const result = project([external("it-a",30,"IT"),external("it-b",40,"IT"),external("jp",1,"JP")])
  assert.equal(result.collectionAskItemEUR,30)
  assert.equal(result.collectionAskSellerCount,3)
  assert.equal(result.representativeAskItemEUR,30)
  assert.equal(result.valueEUR,30)
  const sparse = project([external("it-a",30,"IT"),external("jp",1,"JP")])
  assert.equal(sparse.collectionAskItemEUR,15.5)
  const changed = project([external("it-a",30,"IT"),external("it-b",50,"IT")])
  assert.equal(changed.collectionAskItemEUR,40)
})

test("retail reserve flows through real public projection and is replaced without changing canonical metrics", () => {
  const clock = { now: BASE }, { load, project } = projection(clock)
  const convert = load("lib/market/public.ts").toPublicMarketSignalView
  const reserve = { releaseId: "r", releaseDate: "2026-10-10", itemPriceEUR: 1,
    checkedAt: iso(BASE), origin: "extra_eu", acceptedExactKit: true,
    availability: "out_of_stock", channel: "retail" }
  const empty = { ...row, startingOfferCandidateId: null }
  const unquoted = { ...empty, marketValueEUR: null, soldAnchorEUR: null, soldUnits: 0 }
  assert.equal(convert(unquoted, null, []), null)
  assert.equal(convert(unquoted, null, [], 0, null, [reserve]).collectionAskItemEUR, 1)
  assert.equal(convert(unquoted, null, [], 0, null, [{ ...reserve, acceptedExactKit: false }]), null)
  const original = convert(empty, null, [])
  const fallback = convert(empty, null, [], 0, null, [reserve])
  assert.equal(fallback.historicalAskItemEUR, 1)
  assert.equal(fallback.collectionAskItemEUR, 1)
  assert.equal(fallback.currentOfferCount, 0)
  for (const field of ["valueEUR", "soldAnchorEUR", "soldUnits", "trendPercent", "trendBasis", "activeOfferCount", "retailSourceCount"]) assert.equal(fallback[field], original[field], field)
  for (const offers of [[offer("a", 33.6, BASE)], [offer("a", 27.37, BASE), offer("b", 29.99, BASE)], [offer("old", 20, BASE - 90 * DAY)]]) {
    const before = project(offers)
    const after = convert(row, null, offers, 0, null, [reserve])
    assert.deepEqual(after, before, "even an inexpensive reserve leaves every existing quote unchanged")
  }
  const current = convert(empty, null, [offer("live", 25, BASE)], 0, null, [reserve])
  assert.equal(current.representativeAskItemEUR, 25)
  assert.equal(current.collectionAskItemEUR, 25)
  assert.notEqual(current.historicalAskKind, "recent_retail_out_of_stock")
})

test("optional reserve source failure preserves public map and release detail", async () => {
  const clock = { now: BASE }
  const queries = {
    listMarketSignals: async () => [{ ...row, releaseId: "r" }],
    getMarketSignalForRelease: async () => ({ ...row, releaseId: "r" }),
    listMarketMonthlySignals: async () => [], getMarketMonthlySignalsForRelease: async () => [],
    listCurrentObservedOffers: async () => [offer("a", 30, BASE)],
    listRecentRetailReserveOffers: async () => { throw Error("OPTIONAL_SOURCE_UNAVAILABLE") },
  }
  const admin = { createAdminClient: () => ({
    rpc: (name) => {
      assert.equal(name, "trackdash_context_counts_v1")
      const query = { in: () => query, order: () => query,
        range: async () => ({ data: [{ releaseId: "r", evidenceCount: 1113 }], error: null }) }
      return query
    },
    from: () => {
    const query = { select: () => query, eq: () => query, in: () => query, not: () => query,
      then: (resolve) => Promise.resolve({ data: [], error: null }).then(resolve) }
    return query
  } }) }
  const load = loader(clock, { "@/lib/db/queries/market": queries, "@/lib/supabase/admin": admin })
  const api = load("lib/market/public.ts")
  const [map, detail] = await Promise.all([api.getPublicMarketSignalMap(["r"]), api.getPublicMarketSignalForRelease("r")])
  assert.equal(map.r.marketContextEvidenceCount, 1113)
  assert.equal(map.r.representativeAskItemEUR, 30)
  assert.deepEqual(map.r, detail)
})

test("public catalog shares a cache per vertical and excludes hidden releases before storing", async () => {
  const entries = new Map()
  const incrementalCache = {
    generateSimpleCacheKey: async (key) => key,
    get: async (key) => entries.has(key) ? { value: entries.get(key), isStale: false } : null,
    set: async (key, value) => { entries.set(key, value) },
  }
  let revision = "revision-1"
  const reads = []
  const load = loader({ now: BASE }, {
    "next/cache": { unstable_cache },
    "@/lib/db/queries/catalog": {
      catalogRevision: async () => revision,
      listProductsForVertical: async (vertical) => {
        reads.push(vertical)
        const releases = [{ catalogVisibility: "public" }, { catalogVisibility: "research_only" }]
        return [{ id: vertical, releases }, { id: "archived", metadata: { catalog_visibility: "archived" }, releases }]
      },
    },
    "./mappers": { mapProductRow: (row) => row },
    "@/lib/seo/catalog-paths": {},
  })
  const { fetchCatalogProductsForVertical } = load("lib/actions/catalog.ts")
  async function request(vertical) {
    const store = { incrementalCache, nextFetchId: 1, isStaticGeneration: false }
    const result = await workAsyncStorage.run(store, () => fetchCatalogProductsForVertical(vertical))
    await Promise.all(Object.values(store.pendingRevalidates ?? {}))
    return JSON.parse(JSON.stringify(result))
  }

  const mini = await request("mini4wd")
  assert.deepEqual(mini, [{ id: "mini4wd", releases: [{ catalogVisibility: "public" }] }])
  assert.deepEqual(await request("mini4wd"), mini)
  assert.equal((await request("hotwheels"))[0].id, "hotwheels")
  assert.deepEqual(reads, ["mini4wd", "hotwheels"])
  revision = "revision-2"
  for (const key of entries.keys()) if (key.includes("trackdash-catalog-revision-v1")) entries.delete(key)
  assert.deepEqual(await request("mini4wd"), mini)
  assert.deepEqual(reads, ["mini4wd", "hotwheels", "mini4wd"])
})

test("public family alias loads only the matching family and retains release gates", async () => {
  const reads = []
  const load = loader({ now: BASE }, {
    "next/cache": { unstable_cache },
    "@/lib/db/queries/catalog": {
      getProductBySlug: async () => null,
      listMiniRouteNames: async () => [{ id: "sv", name: "Strato Vector" }],
      getProductById: async id => {
        reads.push(id)
        return { id, releases: [{ catalogVisibility: "public" }, { catalogVisibility: "research_only" }] }
      },
    },
    "./mappers": { mapProductRow: row => row },
    "@/lib/seo/catalog-paths": { productPublicSlug: p => p.name.toLowerCase().replace(" ", "-") },
  })
  const { fetchCatalogProductByRouteKey } = load("lib/actions/catalog.ts")
  assert.equal(await fetchCatalogProductByRouteKey("unknown"), null)
  const family = await fetchCatalogProductByRouteKey("strato-vector")
  assert.equal(family.id, "sv")
  assert.equal(family.releases.length, 1)
  assert.deepEqual(reads, ["sv"])
})

test("public DB inputs: revisions, concurrent changes, outages and mutable dates", async () => {
  const { revisionReader } = await import("../lib/db/queries/revision-reader.ts")
  let token = "a", calls = 0, race = false
  const get = revisionReader(async () => {
    if (token === "offline") throw Error("offline")
    return token
  }, async () => {
    if (race) token = "c"
    return [{ checked: new Date(BASE), count: ++calls }]
  })
  const a = await get()
  a[0].checked.setTime(0)
  assert.equal((await get())[0].checked.getTime(), BASE)
  assert.equal(calls, 1)
  token = "b"
  race = true
  assert.equal((await get())[0].count, 2)
  race = false
  assert.equal((await get())[0].count, 3)
  assert.equal((await get())[0].count, 3)
  token = "offline"
  assert.equal((await get())[0].count, 4)
  assert.equal((await get())[0].count, 5)
  token = "d"
  assert.equal((await get())[0].count, 6)
})

test("recovered dated ASK stays historical and preserves the shared catalog and collection reference without becoming current", () => {
  const { load } = projection({ now: BASE })
  const project = load("lib/market/public.ts").toPublicMarketSignalView
  const historic = { itemPriceEUR: "64.70", shippingEUR: null, effectiveCostEUR: null,
    lastCheckedAt: iso(BASE - 20 * DAY), originCountry: "JP", sourceMarketRegion: "global" }
  const empty = { ...row, marketValueEUR: null, soldAnchorEUR: null, soldUnits: 0, startingOfferCandidateId: null }
  const value = project(empty, null, [], 0, null, [], historic)
  assert.equal(value.historicalAskItemEUR, 64.70)
  assert.equal(value.historicalAskObservedAt, historic.lastCheckedAt)
  assert.equal(value.historicalAskOrigin, "extra_eu")
  assert.equal(value.startingItemPriceEUR, null)
  assert.equal(value.currentOfferCount, 0)
  assert.equal(value.representativeAskItemEUR, null)
  assert.equal(value.marketValueEUR ?? value.valueEUR, null)
  assert.equal(load("lib/market/collection-valuation.ts").sealedCollectionReference(value)?.valueEUR, 64.70)
  assert.equal(project(empty, null, [], 0, null, [], { ...historic, lastCheckedAt: iso(BASE - 181 * DAY) }), null)
  assert.equal(project(empty, null, [], 0, null, [], { ...historic, lastCheckedAt: iso(BASE + DAY) }), null)
  const current = project({ ...empty, startingOfferCandidateId: "a" }, null, [offer("a", 19, BASE - DAY)], 0, null, [], historic)
  assert.equal(current.startingItemPriceEUR, 19)
  assert.equal(current.historicalAskItemEUR, null)
})
