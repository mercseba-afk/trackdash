import { racingStudioIsLive } from "@/lib/racing-studio"
import { speedChampionsGuides } from "@/lib/lego/collecting-guide"
import { isRacingStudioPreview } from "@/lib/racing-studio"
import type { MetadataRoute } from "next"
import { speedChampionsSitemap } from "@/lib/lego/seo"
import { guides as miniGuides } from "@/lib/guides"
import { fetchCatalogProducts } from "@/lib/actions/catalog"
import { listMarketSignals } from "@/lib/db/queries/market"
import { publicAbsoluteUrl, publicLanguageAlternates, productPublicPath, releasePublicPath, type PublicLocale } from "@/lib/seo/catalog-paths"

// Next.js metadata-route sitemaps are otherwise cacheable at build time.
// Catalog visibility is DB-controlled: publishing a family after Production READY
// must immediately affect the sitemap, without another deployment or hardcoded IDs.
export const dynamic = "force-dynamic"

const SITE_URL = "https://trackdash.it"
const PUBLIC_LOCALES: PublicLocale[] = ["it", "en"]

function latestDate(dates: Array<string | undefined | null>) {
  const valid = dates
    .filter((value): value is string => Boolean(value))
    .filter((value) => Number.isFinite(Date.parse(value)))

  if (valid.length === 0) return undefined
  return valid.sort((a, b) => Date.parse(a) - Date.parse(b)).at(-1)
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (isRacingStudioPreview()) return []
  const guides = racingStudioIsLive ? [...speedChampionsGuides, ...miniGuides] : miniGuides
  const [products, marketSignalRows] = await Promise.all([
    fetchCatalogProducts().catch((error) => {
      console.error("Failed to build catalog sitemap:", error)
      return []
    }),
    listMarketSignals().catch((error) => {
      console.error("Failed to load market freshness for sitemap:", error)
      return []
    }),
  ])

  const marketComputedAtByRelease = new Map(
    marketSignalRows.map((signal) => [
      signal.releaseId,
      signal.computedAt instanceof Date ? signal.computedAt.toISOString() : String(signal.computedAt),
    ]),
  )

  const releaseLastModified = (release: (typeof products)[number]["releases"][number]) =>
    latestDate([
      release.updatedAt,
      release.statusCheckedAt,
      release.catalogVisibilityUpdatedAt,
      ...release.sources.map((source) => source.checkedAt),
      marketComputedAtByRelease.get(release.id),
    ])

  const productLastModified = (product: (typeof products)[number]) =>
    latestDate([
      product.updatedAt,
      ...product.releases.map((release) => releaseLastModified(release)),
    ])

  const catalogLastModified = latestDate(products.map((product) => productLastModified(product)))
  const marketLastModified = latestDate([...marketComputedAtByRelease.values()])

  const staticRoutes: MetadataRoute.Sitemap = PUBLIC_LOCALES.flatMap((locale) => [
    {
      url: publicAbsoluteUrl("/catalog/mini-4wd-list", locale),
      alternates: { languages: publicLanguageAlternates("/catalog/mini-4wd-list") },
      ...(catalogLastModified ? { lastModified: catalogLastModified } : {}),
      changeFrequency: "weekly" as const, priority: 0.8,
    },
    { url: `${SITE_URL}${locale === "en" ? "/en" : ""}`, changeFrequency: "weekly" as const, priority: 1 },
    {
      url: `${SITE_URL}${locale === "en" ? "/en/catalog" : "/catalog"}`,
      ...(catalogLastModified ? { lastModified: catalogLastModified } : {}),
      changeFrequency: "daily" as const,
      priority: 0.95,
    },
    {
      url: `${SITE_URL}${locale === "en" ? "/en/market" : "/market"}`,
      ...(marketLastModified ? { lastModified: marketLastModified } : {}),
      changeFrequency: "weekly" as const,
      priority: 0.75,
    },
  ])

  const infoRoutes: MetadataRoute.Sitemap = racingStudioIsLive
    ? ["/find", "/how-it-works"].flatMap((path) => PUBLIC_LOCALES.map((locale) => ({
      url: publicAbsoluteUrl(path, locale),
      alternates: { languages: publicLanguageAlternates(path) },
    })))
    : []

  const shopRoutes: MetadataRoute.Sitemap = PUBLIC_LOCALES.map((locale) => ({
    url: `${SITE_URL}${locale === "en" ? "/en/shop" : "/shop"}`,
    alternates: { languages: { it: `${SITE_URL}/shop`, en: `${SITE_URL}/en/shop` } },
    changeFrequency: "daily", priority: 0.85,
  }))

  const availableProducts = products.filter((product) => product.catalogLaunchStatus !== "coming_soon")

  const productRoutes: MetadataRoute.Sitemap = availableProducts.flatMap((product) => {
    const lastModified = productLastModified(product)
    return PUBLIC_LOCALES.map((locale) => ({
      url: `${SITE_URL}${productPublicPath(product, locale)}`,
      ...(lastModified ? { lastModified } : {}),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }))
  })

  const releaseRoutes: MetadataRoute.Sitemap = availableProducts.flatMap((product) =>
    product.releases.flatMap((release) => {
      const lastModified = releaseLastModified(release)
      return PUBLIC_LOCALES.map((locale) => ({
        url: `${SITE_URL}${releasePublicPath(product, release, locale)}`,
        ...(lastModified ? { lastModified } : {}),
        changeFrequency: "weekly" as const,
        priority: 0.9,
      }))
    }),
  )

  const guideRoutes: MetadataRoute.Sitemap = PUBLIC_LOCALES.flatMap(locale => [
    { url: `${SITE_URL}${locale === "en" ? "/en" : ""}/guide`, lastModified: guides.map(g => g.published).sort().at(-1), changeFrequency: "weekly" as const, priority: 0.8 },
    ...guides.map(guide => ({ url: `${SITE_URL}${locale === "en" ? "/en" : ""}/guide/${guide.slug}`, lastModified: guide.published, changeFrequency: "monthly" as const, priority: 0.7, alternates: { languages: { it: `${SITE_URL}/guide/${guide.slug}`, en: `${SITE_URL}/en/guide/${guide.slug}` } } })),
  ])
  return [...staticRoutes, ...infoRoutes, ...shopRoutes, ...productRoutes, ...releaseRoutes, ...guideRoutes, ...speedChampionsSitemap()]
}
