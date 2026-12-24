import { MAX_REVIEWED_SOLD_BATCH, type ReviewedSoldRow } from "./reviewed-sold-batch"
import { MATCH_EVIDENCE_CODES, type MatchEvidence, type MarketCondition, type ShippingBasis } from "./types"

const MARKETPLACES = new Set(["EBAY_IT", "EBAY_US", "EBAY_GB", "EBAY_DE", "EBAY_FR", "EBAY_ES", "EBAY_AU", "EBAY_CA"])
const CONDITIONS: MarketCondition[] = ["new_complete_unbuilt", "built_complete", "incomplete_parts_custom", "unknown"]
const SHIPPING: ShippingBasis[] = ["excluded", "included_exact", "included_unknown", "buyer_paid", "unknown"]

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Oggetto vendita non valido")
  return value as Record<string, unknown>
}

function requiredText(value: unknown, label: string, maxLength: number): string {
  if (typeof value !== "string" || !value.trim() || value.length > maxLength) throw new Error(label + " non valido")
  return value.trim()
}

/** Admin import accepts individual listing references, never raw Seller Hub exports. */
export function parseReviewedEbaySoldInput(json: string, sourceUseConfirmed: boolean, now = new Date()): ReviewedSoldRow[] {
  if (sourceUseConfirmed !== true) throw new Error("Conferma l'utilizzo autorizzato delle fonti")
  if (typeof json !== "string" || json.length > 50_000) throw new Error("Batch troppo grande")
  const input: unknown = JSON.parse(json)
  if (!Array.isArray(input) || !input.length || input.length > Math.min(10, MAX_REVIEWED_SOLD_BATCH)) {
    throw new Error("Inserisci da 1 a 10 vendite per importazione")
  }

  return input.map((value, index) => {
    try {
      const row = record(value)
      const listingId = requiredText(row.listingId, "ID annuncio", 12)
      const marketplace = requiredText(row.marketplace, "Marketplace", 20)
      const itemNumber = requiredText(row.itemNumber, "Item Number", 5)
      const title = requiredText(row.title, "Titolo", 500)
      const soldOn = requiredText(row.soldOn, "Data", 10)
      const date = new Date(soldOn + "T00:00:00Z")
      if (!/^\d{12}$/.test(listingId) || !/^\d{5}$/.test(itemNumber) || !MARKETPLACES.has(marketplace)) throw new Error("Identificativo o marketplace non valido")
      if (!/^\d{4}-\d{2}-\d{2}$/.test(soldOn) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== soldOn || soldOn > now.toISOString().slice(0, 10)) throw new Error("Data vendita non valida")
      if (typeof row.price !== "number" || !Number.isFinite(row.price) || row.price <= 0) throw new Error("Prezzo non valido")
      const currency = requiredText(row.currency, "Valuta", 3).toUpperCase()
      if (!/^[A-Z]{3}$/.test(currency)) throw new Error("Valuta non valida")
      if (row.soldStateVerified !== true || row.packagingVerified !== true || row.isComplete !== true) throw new Error("Vendita, confezione e completezza devono essere verificate")
      if (row.isLot !== false || row.quantity !== 1) throw new Error("Serve una vendita individuale")
      const condition = row.condition as MarketCondition
      if (!CONDITIONS.includes(condition)) throw new Error("Condizione non valida")
      const shippingBasis = (row.shippingBasis ?? "unknown") as ShippingBasis
      if (!SHIPPING.includes(shippingBasis)) throw new Error("Spedizione non valida")
      const shippingCost = row.shippingCost ?? null
      if (shippingCost !== null && (typeof shippingCost !== "number" || !Number.isFinite(shippingCost) || shippingCost < 0)) throw new Error("Costo spedizione non valido")
      if (shippingBasis === "included_exact" && (shippingCost === null || shippingCost > row.price)) throw new Error("Costo spedizione inclusa non valido")
      const saleMechanism = row.saleMechanism
      if (saleMechanism !== "fixed_price" && saleMechanism !== "auction") throw new Error("Tipo di vendita non valido")
      let reviewedIdentity: ReviewedSoldRow["reviewedIdentity"]
      if (row.reviewedIdentity != null) {
        const identity = record(row.reviewedIdentity)
        const releaseId = requiredText(identity.releaseId, "ID release", 36)
        if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(releaseId) ||
            !Array.isArray(identity.evidence) || !identity.evidence.length ||
            !identity.evidence.every(code => MATCH_EVIDENCE_CODES.includes(code as MatchEvidence))) throw new Error("Prova identità non valida")
        reviewedIdentity = { releaseId, evidence: identity.evidence as MatchEvidence[] }
      }
      const sellerFingerprint = row.sellerFingerprint == null ? null : requiredText(row.sellerFingerprint, "Impronta venditore", 71)
      if (sellerFingerprint != null && !/^sha256:[0-9a-f]{64}$/i.test(sellerFingerprint)) throw new Error("Usa solo un'impronta pseudonimizzata del venditore")
      return {
        sourceSlug: "ebay_product_research", sourceRecordKey: "ebay-ended:" + listingId,
        originalSource: marketplace, originalRecordId: listingId, externalListingId: listingId,
        listingUrl: "https://www.ebay.com/itm/" + listingId, titleRaw: title, itemNumberObserved: itemNumber,
        soldOn, price: row.price, currency, soldStateVerified: true, packagingVerified: true,
        condition, isComplete: true, isLot: false, quantity: 1, shippingBasis, shippingCost, saleMechanism,
        sellerFingerprint, reviewedIdentity,
      }
    } catch (error) {
      throw new Error("Riga " + (index + 1) + ": " + (error instanceof Error ? error.message : "dati non validi"))
    }
  })
}
