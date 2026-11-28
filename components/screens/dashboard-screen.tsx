"use client"

import * as React from "react"
import Link from "next/link"
import Image from "next/image"
import { productPublicPath, releasePublicPath } from "@/lib/seo/catalog-paths"
import { Boxes, Coins, Layers, TrendingUp, ArrowRight, Heart, Sparkles } from "lucide-react"
import { useStore } from "@/lib/store"
import { useI18n } from "@/lib/i18n"
import { useMarketSignals } from "@/lib/market/context"
import {
  enrichCollection,
  enrichWishlist,
  portfolioSummary,
  recentAdditions,
  topValued,
} from "@/lib/analytics"
import { collectionReferenceCaption } from "@/lib/market/collection-valuation"
import { formatMoney } from "@/lib/format"
import { observedMarketAskLabel, observedMarketDisplayKind, observedMarketDisplayLabel } from "@/lib/market/presentation"
import type { LegoMarketSummary } from "@/lib/lego/market"
import type { Product } from "@/lib/types"
import { StatCard } from "@/components/stat-card"
import { ProductImage } from "@/components/catalog/product-image"
import { DashboardMarketOverview } from "@/components/dashboard-market-overview"
import { RarityBadge, TrendIndicator } from "@/components/market-bits"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { racingCatalogs } from "@/components/racing-studio/catalog-selector"
import { LegoDashboardPanel, type LegoDashboardEntry } from "@/components/screens/lego-dashboard-panel"
import { setMyDashboardCatalogAction, type DashboardCatalog } from "@/lib/actions/profile"
import { toast } from "sonner"

export function DashboardScreen({ catalogProducts, initialCatalog = "mini4wd", legoCollection, legoWishlist, legoMarketSummaries }: {
  catalogProducts: Product[]
  initialCatalog?: DashboardCatalog
  legoMarketSummaries?: Record<string, LegoMarketSummary>
  legoCollection: LegoDashboardEntry[]
  legoWishlist: LegoDashboardEntry[]
}) {
  const { collection, wishlist, user } = useStore()
  const { locale, t } = useI18n()
  const it = locale === "it"
  const [activeCatalog, setActiveCatalog] = React.useState<DashboardCatalog>(initialCatalog)
  const [isSavingCatalog, startSavingCatalog] = React.useTransition()
  const marketSignals = useMarketSignals()

  React.useEffect(() => setActiveCatalog(initialCatalog), [initialCatalog])

  function selectCatalog(next: DashboardCatalog) {
    if (next === activeCatalog || isSavingCatalog) return
    const previous = activeCatalog
    setActiveCatalog(next)
    startSavingCatalog(async () => {
      try {
        await setMyDashboardCatalogAction(next)
      } catch {
        setActiveCatalog(previous)
        toast.error(it ? "Non siamo riusciti a salvare il catalogo preferito." : "We couldn't save your preferred catalog.")
      }
    })
  }

  const enriched = React.useMemo(
    () => enrichCollection(collection, marketSignals, catalogProducts),
    [catalogProducts, collection, marketSignals],
  )
  const summary = React.useMemo(() => portfolioSummary(enriched), [enriched])
  const wl = React.useMemo(
    () => enrichWishlist(wishlist, marketSignals, catalogProducts),
    [catalogProducts, marketSignals, wishlist],
  )
  const recent = React.useMemo(() => recentAdditions(enriched, 4), [enriched])
  const top = React.useMemo(() => topValued(enriched, 5), [enriched])

  if (activeCatalog === "lego") {
    return <div className="flex flex-col gap-6">
      <Header username={user?.username} vertical="lego" />
      <DashboardUniversePicker value={activeCatalog} pending={isSavingCatalog} onChange={selectCatalog} />
      <LegoDashboardPanel collection={legoCollection} wishlist={legoWishlist} marketSummaries={legoMarketSummaries} />
    </div>
  }

  if (collection.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        <Header username={user?.username} />
        <DashboardUniversePicker value={activeCatalog} pending={isSavingCatalog} onChange={selectCatalog} />
        <DashboardMarketOverview products={catalogProducts} />
        <Empty className="rounded-lg border border-dashed border-border py-16">
          <EmptyHeader>
            <EmptyMedia variant="icon"><Boxes /></EmptyMedia>
            <EmptyTitle>{t("dashboard.emptyTitle")}</EmptyTitle>
            <EmptyDescription>{t("dashboard.emptyDesc")}</EmptyDescription>
          </EmptyHeader>
          <div className="flex justify-center gap-2">
            <Button render={<Link href="/catalog" />}>{t("dashboard.browse")}</Button>
            <Button variant="outline" render={<Link href="/scanner" />}>{t("dashboard.scan")}</Button>
          </div>
        </Empty>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <Header username={user?.username} />
      <DashboardUniversePicker value={activeCatalog} pending={isSavingCatalog} onChange={selectCatalog} />
      <DashboardMarketOverview products={catalogProducts} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={t("dashboard.collectionValue")} value={summary.marketReferenceCount > 0 ? <>≈ {formatMoney(summary.marketReferenceValue)}</> : <span className="text-base font-medium">{it ? "Da valutare" : "Awaiting valuation"}</span>} icon={Coins} accent hint={<span>{summary.marketReferenceCount}/{summary.count} {it ? "copie · prezzi negli annunci" : "copies valued · asking prices"}{summary.marketReferenceCount < summary.count ? (it ? " · totale parziale" : " · partial total") : ""}</span>} />
        <StatCard label={it ? "Differenza indicativa" : "Indicative difference"} value={summary.gainCount > 0 ? formatMoney(summary.gain) : "—"} icon={TrendingUp} hint={summary.gainCount > 0 ? <TrendIndicator value={summary.gainPercent} className="text-xs" /> : <span>{it ? "Dati sufficienti non ancora disponibili" : "Not enough data yet"}</span>} />
        <StatCard label={t("dashboard.unique")} value={summary.uniqueProducts} icon={Layers} hint={<span>{t("dashboard.sealed", { count: summary.sealedCount })}</span>} />
        <StatCard label={t("dashboard.trend")} value={summary.avgTrend90d != null ? <TrendIndicator value={summary.avgTrend90d} showIcon={false} /> : "—"} icon={TrendingUp} hint={summary.trendCount > 0 ? t("dashboard.avgHoldings") : (it ? "Storico ancora insufficiente" : "Not enough history yet")} />
      </div>

      {summary.marketReferenceCount < summary.sealedCount || summary.sealedCount < summary.count || summary.soldReferenceCount > 0 || summary.observedPriceCount > 0 ? (
        <p className="text-xs leading-relaxed text-muted-foreground">
          {it
            ? "Valore basato sui prezzi negli annunci. Gli importi corrispondono a quelli mostrati nel catalogo. Prezzi del solo kit."
            : "Value based on listing prices. Amounts match the catalog. Kit prices only."}
        </p>
      ) : null}

      <Card>
        <CardHeader className="flex items-center justify-between">
          <CardTitle className="text-base">{t("dashboard.mostValuable")}</CardTitle>
          <Button variant="ghost" size="sm" render={<Link href="/collection" />}>{t("dashboard.viewAll")} <ArrowRight /></Button>
        </CardHeader>
        <CardContent className="flex flex-col gap-1">
          {top.length === 0 ? (
            <p className="px-2 py-4 text-sm text-muted-foreground">{it ? "Nessun elemento sigillato ha ancora un riferimento di mercato utilizzabile." : "No sealed collection item has a usable market reference yet."}</p>
          ) : top.map((entry, index) => (
            <Link key={entry.item.id} href={releasePublicPath(entry.product, entry.release, locale)} className="flex items-center gap-3 rounded-md px-2 py-1.5 hover:bg-accent">
              <span className="w-4 text-center font-mono text-xs text-muted-foreground">{index + 1}</span>
              <ProductImage product={entry.product} release={entry.release} size="sm" className="h-9 w-14 shrink-0" />
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{entry.product.name}</p><p className="truncate text-xs text-muted-foreground">{entry.label} · {entry.item.condition}</p></div>
              <div className="text-right"><p className="text-sm font-semibold tabular-nums">≈ {formatMoney(entry.marketReferenceValue!)}</p><p className="text-[10px] text-muted-foreground">{it ? "Prezzi negli annunci" : "Listing prices"}</p><p className="text-[10px] text-muted-foreground">{collectionReferenceCaption(entry.marketSignal, it)}</p>{entry.marketTrend != null ? <TrendIndicator value={entry.marketTrend} className="justify-end text-xs" /> : null}</div>
            </Link>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base"><Sparkles className="size-4 text-brand" /> {t("dashboard.recent")}</CardTitle>
          <Button variant="ghost" size="sm" render={<Link href="/collection" />}>{t("dashboard.viewAll")} <ArrowRight /></Button>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {recent.map((entry) => (
              <Link key={entry.item.id} href={releasePublicPath(entry.product, entry.release, locale)} className="group flex flex-col gap-1.5">
                <ProductImage product={entry.product} release={entry.release} className="aspect-[4/3] w-full" />
                <p className="truncate text-xs font-medium group-hover:text-brand">{entry.product.name}</p>
                {entry.marketReferenceValue != null ? (
                  <div><p className="text-xs font-semibold tabular-nums">≈ {formatMoney(entry.marketReferenceValue)}</p><p className="text-[10px] text-muted-foreground">{it ? "Prezzi negli annunci" : "Listing prices"}</p><p className="text-[10px] text-muted-foreground">{collectionReferenceCaption(entry.marketSignal, it)}</p></div>
                ) : (
                  <p className="text-[11px] text-muted-foreground">{it ? "Da valutare" : "Awaiting valuation"}</p>
                )}
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base"><Heart className="size-4 text-brand" /> {t("dashboard.wishlistWatch")}</CardTitle>
          <Button variant="ghost" size="sm" render={<Link href="/wishlist" />}>{t("dashboard.manage")} <ArrowRight /></Button>
        </CardHeader>
        <CardContent>
          {wl.length === 0 ? <p className="text-sm text-muted-foreground">{t("dashboard.noWishlist")}</p> : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {wl.slice(0, 3).map((entry) => (
                <Link key={entry.item.id} href={entry.release ? releasePublicPath(entry.product, entry.release, locale) : productPublicPath(entry.product, locale)} className="flex items-center gap-3 rounded-lg border border-border p-2 hover:bg-accent">
                  <ProductImage product={entry.product} release={entry.release} size="sm" className="h-12 w-16 shrink-0" />
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{entry.product.name}</p><div className="mt-1 flex items-center gap-1.5">{(entry.release?.rarity ?? entry.product.rarity) ? <RarityBadge rarity={(entry.release?.rarity ?? entry.product.rarity)!} /> : null}{entry.belowTarget && <Badge className="bg-success text-white">{t("dashboard.target")}</Badge>}</div></div>
                  <div className="text-right">{entry.marketValue != null ? <p className="text-sm font-semibold tabular-nums">{formatMoney(entry.marketValue)}</p> : entry.currentPrice != null ? <><p className="text-[10px] text-muted-foreground">{observedMarketAskLabel(entry.marketSignal, it)}</p><p className="text-sm font-semibold tabular-nums">{formatMoney(entry.currentPrice)}</p></> : <p className="text-xs text-muted-foreground">—</p>}{entry.item.targetPrice && <p className="text-xs text-muted-foreground">{t("wishlist.target")} {formatMoney(entry.item.targetPrice)}</p>}</div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function DashboardUniversePicker({ value, pending, onChange }: { value: DashboardCatalog; pending: boolean; onChange: (value: DashboardCatalog) => void }) {
  const { locale } = useI18n()
  const it = locale === "it"
  return <section aria-label={it ? "Scegli il catalogo della dashboard" : "Choose dashboard catalog"} className="grid gap-2.5 sm:grid-cols-2">
    {racingCatalogs.map((catalog, index) => {
      const id: DashboardCatalog = index === 1 ? "lego" : "mini4wd"
      const selected = value === id
      const image = index === 0 ? "/racing-studio/emperor.webp" : "/racing-studio/f40.webp"
      const accent = id === "lego" ? "bg-[#f6b44b] text-[#211606]" : "bg-blue-600 text-white"
      return <button
        key={catalog.catalog}
        type="button"
        aria-pressed={selected}
        disabled={pending}
        onClick={() => onChange(id)}
        className={`group relative isolate flex min-h-[104px] items-center justify-between gap-3 overflow-hidden rounded-xl border px-4 py-3 text-left transition-[border-color,box-shadow,transform] hover:-translate-y-px focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-70 sm:min-h-[116px] ${selected ? "border-blue-500 ring-2 ring-blue-500/55" : "border-border hover:border-brand/60"}`}
      >
        <Image src={image} alt="" fill sizes="(max-width: 639px) 100vw, 50vw" className="z-0 object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]" />
        <span aria-hidden="true" className="absolute inset-0 z-10 bg-gradient-to-r from-[#07101e]/95 via-[#07101e]/75 to-[#07101e]/25" />
        <span className="relative z-20 min-w-0 text-white drop-shadow-sm">
          <span className="block text-base font-semibold leading-snug sm:text-lg">{catalog.title}</span>
        </span>
        {selected
          ? <span className={`relative z-20 shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold shadow-sm ${accent}`}>{it ? "Attiva" : "Active"}</span>
          : <ArrowRight aria-hidden="true" className="relative z-20 size-5 shrink-0 text-white drop-shadow" />}
      </button>
    })}
  </section>
}

function Header({ username, vertical = "mini4wd" }: { username?: string; vertical?: DashboardCatalog | "mini4wd" }) {
  const { t } = useI18n()
  const { locale } = useI18n()
  const subtitle = vertical === "lego"
    ? locale === "it" ? "La tua collezione, i tuoi desideri e il mercato Speed Champions." : "Your collection, wishlist and Speed Champions market."
    : t("dashboard.subtitle")
  return (
    <div className="flex flex-col gap-1">
      <h1 className="text-2xl font-semibold tracking-tight text-balance">{t("dashboard.welcome", { user: username ? `, ${username}` : "" })}</h1>
      <p className="text-sm text-muted-foreground">{subtitle}</p>
    </div>
  )
}
