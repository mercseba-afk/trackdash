import assert from "node:assert/strict"
import { compareSoldMonths, soldComparisonPercent, soldTrendDeadline } from "../lib/market/collector-sold-trend-comparison.ts"
import { buildExternalMonthlySoldEvidence, uniqueMonthlySoldEvidence } from "../lib/market/pipeline/external-monthly-sold.ts"
const now = Date.parse("2026-12-27T09:00:00Z")
const month = (month, soldAnchorEUR, salesCount=3) => ({ month, soldAnchorEUR, salesCount })
const series = [month("2026-06",12), month("2026-07",12), month("2026-08",12),month("2026-09",15),month("2026-10",15),month("2026-11",15)]
const rising = compareSoldMonths(series, now)
assert.equal(rising.windowMonths,3)
assert.equal(soldComparisonPercent(rising),25)
assert.equal(rising.previousSaleCount,9)
assert.equal(rising.recentSaleCount,9)
assert.equal(compareSoldMonths(series, Date.parse("2027-04-01")),null)
assert.equal(compareSoldMonths([month("2026-10",12,1),month("2026-11",14,1)],now),null)
assert.equal(soldComparisonPercent(compareSoldMonths([month("2026-10",12),month("2026-11",12)],now)),0)
assert.equal(soldComparisonPercent(compareSoldMonths([month("2026-10",12),month("2026-11",9)],now)),-25)
assert.equal(soldComparisonPercent(compareSoldMonths([month("2026-10",12),month("2026-11",13)],now)),8.33)
assert.equal(compareSoldMonths([month("2026-10",12),month("2026-10",14),month("2026-11",15)],now),null)
assert.equal(soldComparisonPercent(compareSoldMonths([...series,month("2026-12",1000)],now)),25)
assert.ok(soldTrendDeadline(rising)>now)
const event=(id,date,price)=>({stableId:id,sourceId:"ebay",grain:"event",periodStart:date,periodEnd:date,averagePriceEUR:price,salesCount:1,evidenceGrade:"verified"})
const rows=[event("a","2026-10-10",10),event("a","2026-10-10",10),event("b","2026-10-13",20),event("c","2026-11-03",30),event("d","2026-12-03",40)]
const monthly=buildExternalMonthlySoldEvidence(rows,[],"2026-12-27")
assert.equal(monthly.length,2)
assert.equal(monthly[0].salesCount,2)
assert.equal(monthly[0].averagePriceEUR,15)
assert.equal(buildExternalMonthlySoldEvidence(rows,[{periodStart:"2026-10-01",periodEnd:"2026-10-31"}],"2026-12-27").length,1)
assert.equal(uniqueMonthlySoldEvidence([monthly[0],{...monthly[0], stableId:"duplicate",salesCount:1}])[0].salesCount,2)
console.log("SOLD trend: increases, decreases, stable, stale, thin, duplicate, incomplete month and overlap guards passed")
