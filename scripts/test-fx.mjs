import { register } from "node:module"
register("./ts-extension-loader.mjs", import.meta.url)

import assert from "node:assert/strict"
const {
  ECB_FX_SOURCE,
  getHistoricalRateToEUR,
  parseEcbDailyCsv,
  parseEcbRecentXml,
  resolveHistoricalEurBasis,
  resolveMarketEurBasis,
  supportsEcbMarketCurrency,
  enrichMarketObservationFx,
} = await import("../lib/fx/ecb.ts")

const sampleCsv = `KEY,FREQ,CURRENCY,CURRENCY_DENOM,EXR_TYPE,EXR_SUFFIX,TIME_PERIOD,OBS_VALUE\nEXR.D.JPY.EUR.SP00.A,D,JPY,EUR,SP00,A,2024-05-09,167.12\nEXR.D.JPY.EUR.SP00.A,D,JPY,EUR,SP00,A,2024-05-10,167.50\n`

const parsed = parseEcbDailyCsv(sampleCsv, "JPY", "2024-05-12")
assert.ok(parsed)
assert.equal(parsed.rateDate, "2024-05-10")
assert.equal(parsed.unitsPerEUR, 167.5)
assert.equal(parsed.source, ECB_FX_SOURCE)
assert.equal(parsed.rateToEUR, 0.00597015)
console.log("ok: weekend purchase uses latest ECB rate and DB-safe 8-decimal multiplier")

let fetchCalls = 0
const fakeFetch = async (url) => {
  fetchCalls += 1
  const target = String(url)
  assert.match(target, /D\.JPY\.EUR\.SP00\.A/)
  assert.match(target, /startPeriod=2024-05-02/)
  assert.match(target, /endPeriod=2024-05-12/)
  return new Response(sampleCsv, { status: 200, headers: { "content-type": "text/csv" } })
}

const rate = await getHistoricalRateToEUR("JPY", "2024-05-12", fakeFetch)
assert.ok(rate)
assert.equal(fetchCalls, 1)
console.log("ok: ECB data API query uses a bounded historical lookback")

const basis = await resolveHistoricalEurBasis(3200, "JPY", "2024-05-12", fakeFetch)
assert.equal(basis.amountEUR, 19.1)
assert.equal(basis.fxRateToEUR, 0.00597015)
assert.equal(basis.fxRateDate, "2024-05-10")
assert.equal(basis.fxSource, ECB_FX_SOURCE)
console.log("ok: foreign purchase is converted with the exact persisted historical multiplier")

const eurBasis = await resolveHistoricalEurBasis(20, "EUR", null, fakeFetch)
assert.deepEqual(eurBasis, {
  amountEUR: 20,
  fxRateToEUR: null,
  fxRateDate: null,
  fxSource: null,
})
console.log("ok: native EUR basis never invents FX provenance")

const myrCsv = `KEY,FREQ,CURRENCY,CURRENCY_DENOM,EXR_TYPE,EXR_SUFFIX,TIME_PERIOD,OBS_VALUE
EXR.D.MYR.EUR.SP00.A,D,MYR,EUR,SP00,A,2026-09-21,4.8621
`
const myrFetch = async (url) => {
  const target = String(url)
  assert.match(target, /D\.MYR\.EUR\.SP00\.A/)
  return new Response(myrCsv, { status: 200, headers: { "content-type": "text/csv" } })
}
assert.equal(supportsEcbMarketCurrency("MYR"), true)
const myrBasis = await resolveMarketEurBasis(450, "MYR", "2026-09-22", myrFetch)
assert.equal(myrBasis.fxRateDate, "2026-09-21")
assert.equal(myrBasis.fxSource, ECB_FX_SOURCE)
assert.ok(myrBasis.amountEUR > 92 && myrBasis.amountEUR < 93)
console.log("ok: regional marketplace currencies can use ECB FX without expanding user currency settings")

assert.equal(supportsEcbMarketCurrency("TWD"), false)
const unsupportedMarketFx = await resolveMarketEurBasis(1000, "TWD", "2026-09-22", myrFetch)
assert.equal(unsupportedMarketFx.amountEUR, null)
console.log("ok: market FX still fails closed for currencies outside the ECB reference set")


const missingDate = await resolveHistoricalEurBasis(50, "USD", null, fakeFetch)
assert.equal(missingDate.amountEUR, null)
assert.equal(missingDate.fxRateToEUR, null)
console.log("ok: foreign purchase without a date fails closed")

const enriched = await enrichMarketObservationFx({
  price: 3200,
  currency: "JPY",
  soldOn: "2024-05-12",
  fxRateToEUR: null,
  fxRateDate: null,
}, fakeFetch)
assert.equal(enriched.fxRateToEUR, 0.00597015)
assert.equal(enriched.fxRateDate, "2024-05-10")
console.log("ok: market observations can acquire FX provenance automatically")

const existing = {
  price: 100,
  currency: "USD",
  soldOn: "2024-05-12",
  fxRateToEUR: 0.91,
  fxRateDate: "2024-05-10",
}
assert.deepEqual(await enrichMarketObservationFx(existing, fakeFetch), existing)
console.log("ok: supplied FX provenance is preserved")

// Use a dynamic date so the 90-day fallback remains testable in future CI.
const day = new Date().toISOString().slice(0, 10)
const shift = n => new Date(Date.parse(day) + n * 86400000).toISOString().slice(0,10)
const xml = `<gesmes:Envelope xmlns="http://www.ecb.int/vocabulary/2002-08-01/eurofxref"><Cube><Cube time='${shift(1)}'><Cube currency='USD' rate='1.5'/></Cube><Cube time='${shift(-2)}'><Cube currency='USD' rate='1.25'/><Cube currency='GBP' rate='0.8'/></Cube><Cube time='${shift(-3)}'><Cube currency='USD' rate='1.2'/></Cube></Cube></gesmes:Envelope>`
assert.equal(parseEcbRecentXml(xml, "USD", day).rateToEUR, 0.8)
assert.equal(parseEcbRecentXml(xml, "GBP", day).rateToEUR, 1.25)
assert.equal(parseEcbRecentXml(xml, "JPY", day), null)
assert.equal(parseEcbRecentXml(xml, "USD", shift(-20)), null)
assert.equal(parseEcbRecentXml(xml, "USD", shift(20)), null)
assert.equal(parseEcbRecentXml("<html>error</html>", "USD", day), null)
let fallbackCalls = 0
const failingPrimary = async url => {
  fallbackCalls += 1
  if(String(url).includes("data-api.ecb.europa.eu")) return new Response("",{status:503})
  assert.equal(String(url),"https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist-90d.xml")
  return new Response(xml,{status:200})
}
const fallback = await resolveMarketEurBasis(100,"USD",day,failingPrimary)
assert.equal(fallback.amountEUR,80)
assert.equal(fallback.fxRateDate,shift(-2))
assert.equal(fallback.fxSource,ECB_FX_SOURCE)
assert.equal(fallbackCalls,2)
const noFallback = await resolveMarketEurBasis(100,"USD",shift(-100),failingPrimary)
assert.equal(noFallback.amountEUR,null)
assert.equal(fallbackCalls,3)
console.log("ok: official ECB backup recovers current market FX, rejects stale/future/missing observations and preserves exact provenance")
console.log("HISTORICAL FX TEST PASSED")
