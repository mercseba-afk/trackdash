import "server-only"

import type { SupabaseClient } from "@supabase/supabase-js"
import { createAdminClient } from "@/lib/supabase/admin"
import {
  ingestSoldObservationWithStore,
  runSoldResearchAdapterWithStore,
  type SoldIngestionCandidateDraft,
  type SoldIngestionCandidateRow,
  type SoldIngestionPointDraft,
  type SoldIngestionResult,
  type SoldIngestionSourceRow,
  type SoldIngestionStore,
  type SoldObservationInput,
  type SoldResearchAdapter,
  type SoldSourceAutomationPolicy,
} from "./sold-ingestion"
import type { MarketCondition } from "./types"
import {
  ingestReviewedSoldBatchWithStore,
  MAX_REVIEWED_SOLD_BATCH,
  soldCatalogItemNumber,
  type ReviewedSoldCatalogRow,
  type ReviewedSoldRow,
} from "./reviewed-sold-batch"

function fail(error: { message?: string } | null, context: string): void {
  if (error) throw new Error(`${context}: ${error.message ?? "unknown Supabase error"}`)
}

export class SupabaseSoldIngestionStore implements SoldIngestionStore {
  private readonly client: SupabaseClient

  constructor(client: SupabaseClient = createAdminClient()) {
    this.client = client
  }

  async getSourceBySlug(slug: string): Promise<SoldIngestionSourceRow | null> {
    const { data, error } = await this.client
      .from("price_sources")
      .select("id,slug,is_active,ingestion_mode")
      .eq("slug", slug)
      .maybeSingle()
    fail(error, "load SOLD source")

    if (!data) return null
    return {
      id: data.id,
      slug: data.slug,
      isActive: data.is_active,
      ingestionMode: data.ingestion_mode,
    }
  }

  async releaseExists(releaseId: string): Promise<boolean> {
    const { data, error } = await this.client
      .from("product_releases")
      .select("id")
      .eq("id", releaseId)
      .maybeSingle()
    fail(error, "validate SOLD release")
    return Boolean(data)
  }

  async hasPricePointForCandidate(candidateId: string): Promise<boolean> {
    const { data, error } = await this.client.from("price_points")
      .select("id").eq("candidate_id", candidateId).limit(1).maybeSingle()
    fail(error, "check previous SOLD price point")
    return Boolean(data)
  }

  async findCandidate(sourceId: string, sourceRecordKey: string): Promise<SoldIngestionCandidateRow | null> {
    const { data, error } = await this.client
      .from("market_candidates")
      .select("id,decision,resolved_release_id,needs_revalidation")
      .eq("source_id", sourceId)
      .eq("source_record_key", sourceRecordKey)
      .maybeSingle()
    fail(error, "load SOLD candidate")

    return data
      ? {
          id: data.id,
          decision: data.decision,
          resolvedReleaseId: data.resolved_release_id,
          needsRevalidation: data.needs_revalidation,
        }
      : null
  }

  async findAcceptedOriginalDuplicate(input: {
    originalSource: string
    originalRecordId: string
    excludeCandidateId?: string | null
  }): Promise<{ id: string } | null> {
    let query = this.client
      .from("market_candidates")
      .select("id")
      .eq("original_source", input.originalSource)
      .eq("original_record_id", input.originalRecordId)
      .eq("decision", "accepted")
      .in("observation_type", ["sold_confirmed", "marketplace_sold", "auction_awarded"])
      .limit(1)

    if (input.excludeCandidateId) query = query.neq("id", input.excludeCandidateId)

    const { data, error } = await query.maybeSingle()
    fail(error, "check SOLD original-record duplicate")
    return data ? { id: data.id } : null
  }

  async upsertCandidate(draft: SoldIngestionCandidateDraft): Promise<SoldIngestionCandidateRow> {
    // Set both observation timestamps on insert: a database now() default for
    // first_observed_at is later than the observation sent by the caller.
    const { data: prior, error: priorError } = await this.client
      .from("market_candidates")
      .select("id,first_observed_at,last_observed_at")
      .eq("source_id", draft.sourceId)
      .eq("source_record_key", draft.sourceRecordKey)
      .maybeSingle()
    fail(priorError, "load existing SOLD observation times")

    const observedMs = Date.parse(draft.observedAt)
    if (!Number.isFinite(observedMs)) throw new Error("Invalid SOLD observation timestamp")
    const lastObservedAt = prior && Date.parse(prior.last_observed_at) > observedMs
      ? prior.last_observed_at : draft.observedAt

    const payload = {
      source_id: draft.sourceId,
      source_record_key: draft.sourceRecordKey,
      external_listing_id: draft.externalListingId,
      original_source: draft.originalSource,
      original_record_id: draft.originalRecordId,
      listing_url: draft.listingUrl,
      title_raw: draft.titleRaw,
      item_number_observed: draft.itemNumberObserved,
      possible_release_ids: draft.possibleReleaseIds,
      resolved_release_id: draft.resolvedReleaseId,
      price: draft.price,
      currency: draft.currency,
      shipping_cost: draft.shippingCost,
      shipping_basis: draft.shippingBasis,
      observation_type: draft.observationType,
      condition_raw: draft.conditionRaw,
      condition: draft.condition,
      inner_bags_sealed: draft.innerBagsSealed,
      box_condition: draft.boxCondition,
      is_complete: draft.isComplete,
      is_lot: draft.isLot,
      quantity: draft.quantity,
      match_confidence: draft.matchConfidence,
      match_evidence: draft.matchEvidence,
      seller_fingerprint: draft.sellerFingerprint,
      evidence_group_key: draft.evidenceGroupKey,
      sold_on: draft.soldOn,
      observed_at: draft.observedAt,
      decision: draft.decision,
      reason_codes: draft.reasonCodes,
      needs_revalidation: draft.needsRevalidation,
      raw_payload: draft.rawPayload,
      last_observed_at: lastObservedAt,
      updated_at: new Date().toISOString(),
    }
    const table = this.client.from("market_candidates")
    // Do not overwrite the original first_observed_at on retry. An insert race
    // or a concurrent change is returned as a retryable error by the batch.
    const write = prior
      ? table.update(payload).eq("id", prior.id).eq("last_observed_at", prior.last_observed_at)
      : table.insert({ ...payload, first_observed_at: draft.observedAt })
    const { data, error } = await write
      .select("id,decision,resolved_release_id,needs_revalidation")
      .single()
    fail(error, "upsert SOLD candidate")

    return {
      id: data!.id,
      decision: data!.decision,
      resolvedReleaseId: data!.resolved_release_id,
      needsRevalidation: data!.needs_revalidation,
    }
  }

  async markCandidateNeedsReview(candidateId: string, reasonCodes: string[]): Promise<void> {
    const { error } = await this.client
      .from("market_candidates")
      .update({
        decision: "needs_review",
        reason_codes: reasonCodes,
        updated_at: new Date().toISOString(),
      })
      .eq("id", candidateId)
    fail(error, "mark SOLD candidate for revalidation")
  }

  async disablePricePoint(candidateId: string): Promise<void> {
    const { error } = await this.client
      .from("price_points")
      .update({
        valuation_eligible: false,
        updated_at: new Date().toISOString(),
      })
      .eq("candidate_id", candidateId)
    fail(error, "disable SOLD price point")
  }

  async upsertPricePoint(draft: SoldIngestionPointDraft): Promise<{ id: string }> {
    const { data, error } = await this.client
      .from("price_points")
      .upsert(
        {
          candidate_id: draft.candidateId,
          release_id: draft.releaseId,
          source_id: draft.sourceId,
          observation_type: draft.observationType,
          condition: draft.condition,
          price: draft.price,
          currency: draft.currency,
          shipping_cost: draft.shippingCost,
          shipping_basis: draft.shippingBasis,
          valuation_price: draft.valuationPrice,
          normalized_price_eur: draft.normalizedPriceEUR,
          evidence_grade: draft.evidenceGrade,
          quality_flags: draft.qualityFlags,
          market_price_eur: draft.marketPriceEUR,
          market_price_basis: draft.marketPriceBasis,
          fx_rate_to_eur: draft.fxRateToEUR,
          fx_rate_date: draft.fxRateDate,
          inner_bags_sealed: draft.innerBagsSealed,
          box_condition: draft.boxCondition,
          is_complete: draft.isComplete,
          is_lot: draft.isLot,
          quantity: draft.quantity,
          match_confidence: draft.matchConfidence,
          match_evidence: draft.matchEvidence,
          evidence_group_key: draft.evidenceGroupKey,
          valuation_eligible: draft.valuationEligible,
          status: "active",
          needs_revalidation: draft.needsRevalidation,
          sold_on: draft.soldOn,
          observed_at: draft.observedAt,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "candidate_id" },
      )
      .select("id")
      .single()
    fail(error, "upsert SOLD price point")
    return { id: data!.id }
  }

  async enqueueRecompute(
    releaseId: string,
    condition: MarketCondition,
    dirtyAt: string,
  ): Promise<void> {
    // The active SOLD price-point trigger writes the queue in the same DB
    // transaction. Do not write to the restricted queue or reset a worker lock.
    const { data: queued, error } = await this.client
      .from("market_recompute_queue")
      .select("release_id")
      .eq("release_id", releaseId)
      .eq("condition", condition)
      .maybeSingle()
    fail(error, "verify SOLD market recompute queue")
    if (queued) return

    // The scheduled worker may already have consumed the queue.
    const { data: signal, error: signalError } = await this.client
      .from("market_release_signals")
      .select("computed_at")
      .eq("release_id", releaseId)
      .eq("condition", condition)
      .maybeSingle()
    fail(signalError, "verify SOLD market recompute completion")
    if (!signal || Date.parse(signal.computed_at) < Date.parse(dirtyAt)) {
      throw new Error("SOLD market recompute not queued or completed")
    }
  }
}

export async function ingestCanonicalSoldObservation(
  input: SoldObservationInput,
  options: {
    mode: "manual" | "automated"
    sourcePolicy?: SoldSourceAutomationPolicy
    now?: Date
  },
): Promise<SoldIngestionResult> {
  return ingestSoldObservationWithStore(
    input,
    new SupabaseSoldIngestionStore(),
    options,
  )
}

export async function runCanonicalSoldResearchAdapter(
  adapter: SoldResearchAdapter,
  target: { releaseId: string },
  options: { now?: Date } = {},
) {
  return runSoldResearchAdapterWithStore(
    adapter,
    target,
    new SupabaseSoldIngestionStore(),
    options,
  )
}


/** Import a bounded, manually discovered batch using the current catalog.
 * Include non-public rows in identity matching so that drafts cannot be
 * mistaken for an identically numbered published release. Never promote drafts.
 */
export async function ingestCanonicalReviewedSoldBatch(
  rows: ReviewedSoldRow[],
  options: { sourceUseConfirmed: boolean; now?: Date },
) {
  if (!options.sourceUseConfirmed) throw new Error("SOLD_SOURCE_USE_NOT_CONFIRMED")
  if (rows.length > MAX_REVIEWED_SOLD_BATCH) throw new Error("SOLD_BATCH_TOO_LARGE")
  const numbers = [...new Set(rows.map(row => soldCatalogItemNumber(row.itemNumberObserved))
    .filter((number): number is string => number != null))]
  const client = createAdminClient()
  let catalog: ReviewedSoldCatalogRow[] = []
  if (numbers.length) {
    const { data: category, error: categoryError } = await client.from("categories")
      .select("id").eq("slug", "mini4wd").maybeSingle()
    fail(categoryError, "load Mini 4WD category")
    if (!category) throw new Error("MINI4WD_CATEGORY_NOT_FOUND")
    const { data: products, error: productError } = await client.from("products")
      .select("id,metadata").eq("category_id", category.id)
    fail(productError, "load Mini 4WD products")
    const productIds = (products ?? []).map(row => row.id)
    const publishedProducts = new Set((products ?? []).filter(row => row.metadata?.launch_status === "available").map(row => row.id))
    if (!productIds.length) throw new Error("MINI4WD_PRODUCTS_NOT_FOUND")
    const { data, error } = await client.from("product_releases")
      .select("id,product_id,item_number,edition_name,release_year,release_type,edition_type,chassis,color,is_original,catalog_visibility")
      .in("product_id", productIds)
      .in("item_number", numbers)
    fail(error, "load SOLD batch release identities")
    catalog = (data ?? []).map(row => ({
      id: row.id,
      itemNumber: row.item_number,
      editionName: row.edition_name ?? "",
      releaseYear: row.release_year,
      releaseType: row.release_type,
      editionType: row.edition_type,
      chassis: row.chassis,
      color: row.color,
      isOriginal: row.is_original === true,
      catalogVisibility: publishedProducts.has(row.product_id) ? row.catalog_visibility : "research_only",
    }))
  }
  return ingestReviewedSoldBatchWithStore(rows, catalog, new SupabaseSoldIngestionStore(client), options)
}
