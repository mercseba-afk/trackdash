import type { Metadata } from "next"
import { cookies } from "next/headers"
import { PublicShell } from "@/components/public-shell"
import { ReleaseIndex } from "./release-index"
import { fetchCatalogProducts } from "@/lib/actions/catalog"
import { releasePublicPath } from "@/lib/seo/catalog-paths"
import { publicAbsoluteUrl, publicLanguageAlternates, type PublicLocale } from "@/lib/seo/catalog-paths"

export const revalidate = 45

async function requestLocale(): Promise<PublicLocale> {
  const cookieStore = await cookies()
  return cookieStore.get("trackdash.locale")?.value === "en" ? "en" : "it"
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await requestLocale()
  const it = locale === "it"
  const title = it
    ? "Lista Tamiya Mini 4WD per codice e telaio | TrackDash"
    : "Tamiya Mini 4WD models list by item number and chassis | TrackDash"
  const description = it
    ? "Filtra le edizioni pubblicate su TrackDash per anno, serie e telaio. Cerca il codice sulla scatola e apri la scheda della tua Mini 4WD."
    : "Filter TrackDash releases by year, series and chassis. Look up the item number on your box to find the exact edition."
  const canonical = publicAbsoluteUrl("/catalog/mini-4wd-list", locale)

  return {
    title,
    description,
    alternates: { canonical, languages: publicLanguageAlternates("/catalog/mini-4wd-list") },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
    },
    openGraph: { type: "website", url: canonical, siteName: "TrackDash", title, description },
    twitter: { card: "summary_large_image", title, description },
  }
}

export default async function ListPage() {
  const [locale, products] = await Promise.all([requestLocale(), fetchCatalogProducts()])
  const it = locale === "it"
  const rows = products.filter(p => p.catalogLaunchStatus !== "coming_soon")
    .flatMap(p => p.releases.map(r => ({
      href: releasePublicPath(p, r, locale), code: r.itemNumber ?? "", family: p.name,
      name: r.editionName, year: String(r.releaseYear ?? ""), chassis: r.chassis ?? "",
      series: p.series, image: r.images?.[0] ?? "",
    }))).sort((a,b) => (a.code || "~").localeCompare(b.code || "~", "en", { numeric: true }))
  return <PublicShell>
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-8">
      <a className="text-sm text-primary underline" href={it ? "/catalog" : "/en/catalog"}>{it ? "← Catalogo" : "← Catalog"}</a>
      <h1 className="text-3xl font-bold">{it ? "Lista Tamiya Mini 4WD per codice e telaio" : "Tamiya Mini 4WD models list by item number and chassis"}</h1>
      <p>{it ? "Ogni riga è un’edizione pubblicata su TrackDash. Cerca il codice ITEM sulla scatola o confronta i telai dello stesso modello. Il trattino indica un dato da confermare." : "Each row is one edition published on TrackDash. Search for the ITEM number on your box or compare chassis across editions. A dash means the detail is unconfirmed."}</p>
      <ReleaseIndex rows={rows} it={it} />
    </div>
  </PublicShell>
}
