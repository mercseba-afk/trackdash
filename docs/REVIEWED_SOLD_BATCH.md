# Reviewed SOLD post-discovery batch

The existing canonical SOLD ingestion is retained, including its source, identity,
condition, FX and deduplication rules. The new server-only
`ingestCanonicalReviewedSoldBatch(rows, { sourceUseConfirmed: true })`
entry point processes at most 50 manually collected observations. Call it only
from a trusted administrative context once use of **all** included sources has
been confirmed; it does not authorize or automate eBay discovery and does not
expose an HTTP endpoint. Never pass account credentials or private content that
is not authorized for retention.

The repository resolves item codes against public and non-public Mini 4WD releases with bounded catalog lookups; unpublished families cannot promote evidence. Ambiguous identities, draft
generations and old originals lacking generation evidence are retained as
non-valuation review candidates if their minimal fields are valid. Each result
includes the original pending row for controlled follow-up, including isolated
storage failures. Unresolved data never becomes an eligible price point; a
later verified first-time resolution may follow the canonical revalidation
path within the same batch, but an existing price point cannot be reassigned
using that shortcut. Invalid or incomplete input must be corrected and
resubmitted. The caller must retain pending outcomes securely where permitted.
Existing point writes and recomputation are reused; the batch does not force
or change valuations, scanner schedule or budget.

Local test: `node --experimental-strip-types scripts/test-market-sold-ingestion.mjs`.
Fixtures cover exact current and vintage identities, ambiguous and non-public
editions, conflict, preservation of prior verified data, idempotent retry,
isolation after partial failure, and source/batch limits. Tests use an in-memory
store, no real eBay calls or production writes.

The admin SOLD audit exposes a small batch input using the existing admin and
AAL2 gate. It accepts up to 10 individual verified eBay sales at a time and
requires explicit confirmation of authorized source use. It derives the
existing ebay-ended listing key, excludes ASK records from SOLD duplicate
detection, returns per-row results, and queues existing canonical recomputes.
The input remains available for targeted retries. Currency is normalized by
the existing FX resolver. No external scraping, scheduled import, or new
service is introduced. Seller identifiers must be optional pseudonymous hashes,
and raw exports are not retained.

Before accepting real observations, confirm source reuse rights. Full
typecheck/build and deployment verification are required before release.
