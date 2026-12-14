import "server-only"

import { isRacingStudioPreview } from "@/lib/racing-studio"
import { unstable_cache } from "next/cache"

import { catalogRevision, getProductById as getProductByIdQuery, getProductBySlug as getProductBySlugQuery, listProductsForVertical as listProductsForVerticalQuery, listProductsByIds as listProductsByIdsQuery } from "@/lib/db/queries/catalog"
import type { CollectibleVertical } from "@/lib/verticals"
import { mapProductRow } from "./mappers"
import { productPublicSlug } from "@/lib/seo/catalog-paths"

// Not "use server" — these are read-only fetchers called from Server
// Components (app/catalog/page.tsx, app/catalog/[id]/page.tsx), not
// client-invoked mutations, so a plain server-only async function is the
// right shape (no serialization boundary needed).

function isCatalogVisible(row: { metadata: unknown }) {
  const metadata = row.metadata
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return true
  return (metadata as Record<string, unknown>).catalog_visibility !== "archived"
}

function withPublicCatalogReleases<
  T extends { releases: Array<{ catalogVisibility: string }> }
>(row: T): T {
  return {
    ...row,
    releases: row.releases.filter((release) => release.catalogVisibility !== "research_only"),
  }
}

function looksLikeUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
}

function withProgressivePublicProjection(product: ReturnType<typeof mapProductRow>) {
  if (product.catalogLaunchStatus !== "coming_soon") return product
  return {
    ...product,
    itemNumber: undefined,
    chassis: undefined,
    rarity: undefined,
    description: "",
    releases: [],
    hasMultipleReleases: false,
    msrpJPY: undefined,
    msrpEUR: undefined,
  }
}

async function readPublicCatalogProducts(vertical: CollectibleVertical) {
  const rows = await listProductsForVerticalQuery(vertical, 500)
  return rows
    .filter(isCatalogVisible)
    .map(withPublicCatalogReleases)
    .filter((row) => row.releases.length > 0)
    .map(mapProductRow)
    .map(withProgressivePublicProjection)
}

// The mapped catalog contains only public data and serializable values.
// Check a small revision at the existing cadence. Keep the full public
// snapshot for an hour only while its revision and vertical match.
const readRevision = unstable_cache(
  async () => catalogRevision(),
  ["trackdash-catalog-revision-v1"],
  { revalidate: 60 },
)

const readCachedPublicCatalogProducts = unstable_cache(
  async (vertical: CollectibleVertical, _revision: string) => readPublicCatalogProducts(vertical),
  ["trackdash-public-catalog-v2"],
  { revalidate: 3600 },
)

export async function fetchCatalogProductsForVertical(vertical: CollectibleVertical) {
  if (isRacingStudioPreview()) return vertical === "mini4wd" ? (await import("@/lib/server/racing-preview-snapshot")).getRacingPreviewSnapshot().products : []
  let revision: string
  try {
    revision = await readRevision()
  } catch (error) {
    console.warn("Catalog revision unavailable, reading current public catalog", error)
    return readPublicCatalogProducts(vertical)
  }
  return readCachedPublicCatalogProducts(vertical, revision)
}

export async function fetchCatalogProducts() {
  return fetchCatalogProductsForVertical("mini4wd")
}

export async function fetchCatalogProductsByIds(ids: string[]) {
  const rows = await listProductsByIdsQuery(ids)
  return rows
    .map(withPublicCatalogReleases)
    .filter((row) => row.releases.length > 0)
    .map(mapProductRow)
}

export async function fetchCatalogProductById(id: string) {
  const row = await getProductByIdQuery(id)
  if (!row) return null
  const publicRow = withPublicCatalogReleases(row)
  if (publicRow.releases.length === 0) return null
  return withProgressivePublicProjection(mapProductRow(publicRow))
}


export async function fetchCatalogProductByRouteKey(routeKey: string) {
  if (isRacingStudioPreview()) {
    const products = await fetchCatalogProducts()
    return products.find((product) => product.id === routeKey || productPublicSlug(product) === routeKey) ?? null
  }

  if (looksLikeUuid(routeKey)) {
    const directById = await getProductByIdQuery(routeKey)
    if (directById) {
      const publicRow = withPublicCatalogReleases(directById)
      if (publicRow.releases.length === 0) return null
      return withProgressivePublicProjection(mapProductRow(publicRow))
    }
  }

  const directByStoredSlug = await getProductBySlugQuery(routeKey)
  if (directByStoredSlug) {
    const publicRow = withPublicCatalogReleases(directByStoredSlug)
    if (publicRow.releases.length === 0) return null
    return withProgressivePublicProjection(mapProductRow(publicRow))
  }

  const rows = await listProductsForVerticalQuery("mini4wd", 500)
  const match = rows.find((row) => productPublicSlug({ name: row.name }) === routeKey)
  if (!match) return null

  const publicRow = withPublicCatalogReleases(match)
  if (publicRow.releases.length === 0) return null
  return withProgressivePublicProjection(mapProductRow(publicRow))
}
