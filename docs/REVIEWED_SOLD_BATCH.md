# Reviewed SOLD post-discovery batch (not deployed)

The existing canonical SOLD ingestion is retained, including its source, identity,
condition, FX and deduplication rules. The new server-only
`ingestCanonicalReviewedSoldBatch(rows, { sourceUseConfirmed: true })`
entry point processes at most 50 manually collected observations. Call it only
from a trusted administrative context once use of **all** included sources has
been confirmed; it does not authorize or automate eBay discovery and does not
expose an HTTP endpoint. Never pass account credentials or private content that
is not authorized for retention.

The repository resolves item codes against current public AND non-public
catalog releases with one bounded catalog lookup. Ambiguous identities, draft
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

Remaining before activation: full project typecheck/build, integration test in
a non-production database using the real revalidation trigger, connect a
trusted administrative caller to the server-only function, and confirm
permission to reuse the source in the intended valuation application.
No live endpoint, scheduled import or production data change is included.
