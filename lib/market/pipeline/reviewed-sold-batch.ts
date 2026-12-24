import { classifyObservation } from "./matching"
import { buildSoldEvidenceGroupKey, ingestSoldObservationWithStore, type SoldIngestionResult, type SoldIngestionStore, type SoldObservationInput } from "./sold-ingestion"
import type { CatalogReleaseIdentity, MatchEvidence } from "./types"

export const MAX_REVIEWED_SOLD_BATCH = 50

export interface ReviewedSoldCatalogRow extends CatalogReleaseIdentity {
  isOriginal: boolean
  catalogVisibility: string
}

export type ReviewedSoldRow = Omit<SoldObservationInput, "releaseId" | "exactReleaseMatch" | "matchEvidence"> & {
  // For a manually examined box or reference, evidence must identify the
  // specific release, not simply show a kit having the same item number.
  reviewedIdentity?: { releaseId: string; evidence: MatchEvidence[] }
}

export interface ReviewedSoldOutcome {
  sourceSlug: string
  sourceRecordKey: string
  status: SoldIngestionResult["status"] | "retryable_error"
  reasonCodes: string[]
  possibleReleaseIds: string[]
  result?: SoldIngestionResult
  reviewCandidateId?: string
  // Preserve unresolved rows for retry even when a DB review record is made.
  // Never publish or count them as SOLD in the catalog.
  pending?: ReviewedSoldRow
}

export function soldCatalogItemNumber(value: string | null | undefined): string | null {
  const cleaned = value?.normalize("NFKC").trim().replace(/^#/, "")
  return cleaned && /^\d{5}$/.test(cleaned) ? cleaned : null
}

function resolveIdentity(row: ReviewedSoldRow, catalog: ReviewedSoldCatalogRow[]) {
  const itemNumber = soldCatalogItemNumber(row.itemNumberObserved)
  const possible = itemNumber ? catalog.filter(release => soldCatalogItemNumber(release.itemNumber) === itemNumber) : []
  const possibleReleaseIds = possible.map(release => release.id)
  const result = classifyObservation({
    sourceRecordKey: row.sourceRecordKey,
    itemNumberObserved: itemNumber,
    titleRaw: row.titleRaw,
    condition: row.condition,
    conditionRaw: row.conditionRaw,
  }, possible)
  const reviewed = row.reviewedIdentity
  const reviewedRelease = reviewed && possible.find(release => release.id === reviewed.releaseId)
  const explicitGeneration = reviewed?.evidence.includes("packaging_generation_match")
      && reviewed?.evidence.includes("image_reviewed")
    || reviewed?.evidence.includes("official_reference_match")
      && reviewed?.evidence.includes("release_year_stated")
  const release = reviewedRelease && explicitGeneration ? reviewedRelease
    : possible.find(candidate => candidate.id === result.resolvedReleaseId)
  const evidence: MatchEvidence[] = reviewedRelease && explicitGeneration
    ? [...new Set<MatchEvidence>(["item_number_exact", ...reviewed!.evidence])]
    : result.matchEvidence
  if (!itemNumber || !release || (result.decision !== "accepted" && !(reviewedRelease && explicitGeneration))) {
    return { release: null, evidence, possibleReleaseIds, reason: "RELEASE_NOT_CONFIRMED" }
  }
  if (release.catalogVisibility !== "public") {
    return { release: null, evidence, possibleReleaseIds, reason: "RELEASE_NOT_PUBLIC" }
  }
  // Old original kits may have later printings even when only one release is
  // currently in the catalog. A modern listing with the same code/chassis
  // cannot establish that it is the historical printing.
  if (release.isOriginal && release.releaseYear != null && release.releaseYear < 2000 &&
      !evidence.includes("release_year_stated") && !(reviewedRelease && explicitGeneration)) {
    return { release: null, evidence, possibleReleaseIds, reason: "ORIGINAL_GENERATION_UNCONFIRMED" }
  }
  // Contradictory claims across known generations are never decided by score.
  const citedYears = possible.filter(candidate => candidate.releaseYear != null &&
      new RegExp(`(^|\\D)${candidate.releaseYear}(\\D|$)`).test(row.titleRaw ?? ""))
  if (citedYears.some(candidate => candidate.releaseYear !== release.releaseYear)) {
    return { release: null, evidence, possibleReleaseIds, reason: "CONFLICTING_GENERATION" }
  }
  return { release, evidence, possibleReleaseIds, reason: null }
}

async function retainUnresolved(
  row: ReviewedSoldRow,
  possibleReleaseIds: string[],
  reason: string,
  store: SoldIngestionStore,
  now?: Date,
): Promise<string | undefined> {
  const validDate = (value: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
    const date = new Date(value + "T00:00:00Z")
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  }
  if (!row.sourceSlug.trim() || !row.sourceRecordKey.trim() || !validDate(row.soldOn) ||
      !Number.isFinite(row.price) || row.price <= 0 || !row.currency.trim()) return undefined
  const source = await store.getSourceBySlug(row.sourceSlug)
  if (!source?.isActive) return undefined
  // A less detailed re-observation must never demote a previously accepted sale.
  const prior = await store.findCandidate(source.id, row.sourceRecordKey)
  if (prior) return prior.id
  const observedAt = row.observedAt ?? (now ?? new Date()).toISOString()
  const draft = await store.upsertCandidate({
    sourceId: source.id,
    sourceRecordKey: row.sourceRecordKey,
    externalListingId: row.externalListingId ?? null,
    originalSource: row.originalSource ?? null,
    originalRecordId: row.originalRecordId ?? null,
    listingUrl: row.listingUrl ?? null,
    titleRaw: row.titleRaw ?? null,
    itemNumberObserved: soldCatalogItemNumber(row.itemNumberObserved),
    possibleReleaseIds,
    resolvedReleaseId: null,
    price: row.price,
    currency: row.currency.trim().toUpperCase(),
    shippingCost: row.shippingCost ?? null,
    shippingBasis: row.shippingBasis ?? "unknown",
    observationType: row.saleMechanism === "auction" ? "auction_awarded" : "marketplace_sold",
    conditionRaw: row.conditionRaw ?? null,
    condition: row.condition ?? "unknown",
    innerBagsSealed: "unknown",
    boxCondition: "unknown",
    isComplete: row.isComplete ?? null,
    isLot: row.isLot === true,
    quantity: row.quantity ?? 1,
    matchConfidence: "ambiguous",
    matchEvidence: [],
    sellerFingerprint: row.sellerFingerprint ?? null,
    evidenceGroupKey: buildSoldEvidenceGroupKey(row),
    soldOn: row.soldOn,
    observedAt,
    decision: "needs_review",
    reasonCodes: [reason],
    needsRevalidation: false,
    rawPayload: row.rawPayload ?? null,
  })
  return draft.id
}

// Post-discovery processing only. No eBay calls, no discovery automation,
// no change to license checks, and no market-value formula changes.
export async function ingestReviewedSoldBatchWithStore(
  rows: ReviewedSoldRow[],
  catalog: ReviewedSoldCatalogRow[],
  store: SoldIngestionStore,
  options: { sourceUseConfirmed: boolean; now?: Date },
): Promise<ReviewedSoldOutcome[]> {
  if (!options.sourceUseConfirmed) throw new Error("SOLD_SOURCE_USE_NOT_CONFIRMED")
  if (rows.length > MAX_REVIEWED_SOLD_BATCH) throw new Error("SOLD_BATCH_TOO_LARGE")
  const outcomes: ReviewedSoldOutcome[] = []
  for (const row of rows) {
    const key = { sourceSlug: row.sourceSlug, sourceRecordKey: row.sourceRecordKey }
    let possibleReleaseIds: string[] = []
    try {
      const match = resolveIdentity(row, catalog)
      possibleReleaseIds = match.possibleReleaseIds
      if (!match.release) {
        const reviewCandidateId = await retainUnresolved(row, possibleReleaseIds, match.reason!, store, options.now)
        outcomes.push({ ...key, status: "needs_review", reasonCodes: [match.reason!], possibleReleaseIds,
          reviewCandidateId, pending: row })
        continue
      }
      const { reviewedIdentity: _reviewed, ...input } = row
      const normalizedInput = {
        ...input,
        releaseId: match.release.id,
        exactReleaseMatch: true,
        matchEvidence: match.evidence,
      }
      // A prior unresolved candidate with no price point may be revalidated
      // now that new identity evidence is available. A previously promoted
      // sale (or a correction between two releases) must retain the ordinary
      // revalidation guard. Do not retry transport/DB failures blindly.
      const source = await store.getSourceBySlug(input.sourceSlug)
      const prior = source && await store.findCandidate(source.id, input.sourceRecordKey)
      const freshResolution = prior?.decision === "needs_review" &&
        prior.resolvedReleaseId === null && !prior.needsRevalidation &&
        store.hasPricePointForCandidate && !(await store.hasPricePointForCandidate(prior.id))
      let result = await ingestSoldObservationWithStore(normalizedInput, store, {
        mode: "manual", now: options.now,
      })
      if (freshResolution && result.status === "needs_review" &&
          result.reasonCodes.includes("REVALIDATION_REQUIRED") && prior &&
          result.candidateId === prior.id && store.hasPricePointForCandidate &&
          !(await store.hasPricePointForCandidate(prior.id))) {
        result = await ingestSoldObservationWithStore(normalizedInput, store, {
          mode: "manual", now: options.now,
        })
      }
      outcomes.push({
        ...key, status: result.status, reasonCodes: result.reasonCodes, possibleReleaseIds, result,
        ...(result.status === "needs_review" ? { pending: row } : {}),
      })
    } catch {
      // A failure may occur after a partial upsert. Return the original input
      // for an idempotent retry; never retry the entire batch in this call.
      outcomes.push({ ...key, status: "retryable_error", reasonCodes: ["SOLD_ROW_PROCESSING_FAILED"], possibleReleaseIds, pending: row })
    }
  }
  return outcomes
}
