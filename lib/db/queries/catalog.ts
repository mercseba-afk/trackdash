import "server-only"

import { eq, inArray, sql } from "drizzle-orm"
import type { InferSelectModel } from "drizzle-orm"
import { db } from "../index"
import { brands, categories, productReleases, products } from "../schema"
import { COLLECTIBLE_VERTICALS, type CollectibleVertical } from "@/lib/verticals"

export type Brand = InferSelectModel<typeof brands>
export type Category = InferSelectModel<typeof categories>
export type Product = InferSelectModel<typeof products>
export type ProductRelease = InferSelectModel<typeof productReleases>

export async function listBrands() {
  return db.select().from(brands).orderBy(brands.name)
}

export async function listCategories() {
  return db.select().from(categories).orderBy(categories.name)
}

// Catalog list view: products with brand/category names, images, and
// their releases (with release images + provenance sources) eager-loaded,
// since the catalog screen shows a primary image + release count and the
// product-detail screen needs the release list (and, per Catalog Model
// V2, its verification/provenance) right away.
// This high-frequency list feeds only the public Product mapper. Preserve
// every mapped field, visibility gate, Release and provenance source; omit
// duplicate editorial copy/joins and bookkeeping never consumed by that mapper.

export const catalogListProjection = {
  columns: { categoryId: false, brandId: false, descriptionIt: false, createdAt: false },
  with: {
    category: { columns: { slug: true } },
    images: { columns: { url: true } },
    releases: {
      columns: { description: false, descriptionIt: false, dataSource: false, catalogVisibilityReason: false, createdAt: false },
      with: { images: { columns: { url: true } }, sources: { columns: { createdAt: false } } },
    },
  },
} as const

export async function listProductsForVertical(vertical: CollectibleVertical, limit = 50) {
  return db.query.products.findMany({
    ...catalogListProjection,
    where: eq(products.categoryId, COLLECTIBLE_VERTICALS[vertical].categoryId),
    orderBy: (fields, { asc }) => [asc(fields.name)],
    limit,
  })
}

// Backwards-compatible Mini 4WD catalog entry point. Existing callers keep
// receiving only the current Mini 4WD catalog until routing is made vertical-aware.
export async function listProducts(limit = 50) {
  return listProductsForVertical("mini4wd", limit)
}

export async function listProductsByIds(ids: string[]) {
  if (ids.length === 0) return []
  return db.query.products.findMany({
    where: inArray(products.id, ids),
    with: { brand: true, category: true, images: true, releases: { with: { images: true, sources: true } } },
    orderBy: (fields, { asc }) => [asc(fields.name)],
  })
}

export async function getProductById(id: string) {
  return db.query.products.findFirst({
    where: eq(products.id, id),
    with: {
      brand: true,
      category: true,
      images: true,
      releases: { with: { images: true, sources: true } },
    },
  })
}

export async function getProductBySlug(slug: string) {
  return db.query.products.findFirst({
    where: eq(products.slug, slug),
    with: {
      brand: true,
      category: true,
      images: true,
      releases: { with: { images: true, sources: true } },
    },
  })
}

export async function listReleasesForProduct(productId: string) {
  return db.query.productReleases.findMany({
    where: eq(productReleases.productId, productId),
    with: { images: true, sources: true },
    orderBy: (fields, { asc }) => [asc(fields.releaseYear)],
  })
}

// A single release with its parent product attached — the shape the
// "add to collection/wishlist" flow and the market screen both need: they
// operate on one specific release, not just a model (see catalog.ts in
// lib/db/schema for why that distinction matters).
export async function getReleaseById(id: string) {
  return db.query.productReleases.findFirst({
    where: eq(productReleases.id, id),
    with: { product: true, images: true, sources: true },
  })
}

/** Row versions catch edits, inserts and removals, including child-only edits
 * without an updated_at change. Read under the same role as the catalog. */
export async function catalogRevision() {
  const [row] = await db.execute<{ revision: string | null }>(sql`
    with versions as (
      select 'category' kind, id, xmin::text rev from public.categories
      union all select 'product', id, xmin::text from public.products
      union all select 'release', id, xmin::text from public.product_releases
      union all select 'image', id, xmin::text from public.product_images
      union all select 'release_image', id, xmin::text from public.release_images
      union all select 'source', id, xmin::text from public.release_sources
    )
    select md5(string_agg(kind || ':' || id::text || ':' || rev, ',' order by kind, id)) as revision
    from versions
  `)
  return row?.revision ?? "empty"
}

/** Legacy stored slugs may include item numbers absent from public URLs. */
export async function listMiniRouteNames() {
  return db.select({ id: products.id, name: products.name }).from(products)
    .where(eq(products.categoryId, COLLECTIBLE_VERTICALS.mini4wd.categoryId))
    .orderBy(products.name).limit(500)
}
