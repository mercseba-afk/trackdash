"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Menu, ScanLine, Store, X } from "lucide-react"
import { RacingShell } from "@/components/racing-studio/shell"
import { useRacingStudio } from "@/components/racing-studio/context"
import { AppShell } from "@/components/app-shell"
import { BrandMark } from "@/components/brand-mark"
import { SocialFollow } from "@/components/facebook-link"
import { LanguageSwitch } from "@/components/language-switch"
import { PwaInstallButton } from "@/components/pwa-install-menu-item"
import { Spinner } from "@/components/ui/spinner"
import { useI18n } from "@/lib/i18n"
import { useStore } from "@/lib/store"
import { cn } from "@/lib/utils"
import { localizePublicPath } from "@/lib/seo/catalog-paths"

const PUBLIC_NAV = [
  { href: "/catalog", key: "catalog" as const },
  { href: "/market", key: "price" as const },
  { href: "/guide", key: "guides" as const },
]

const BRAND_HOME_LINK_CLASS =
  "-m-1 inline-flex shrink-0 rounded-md p-1 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"

const FOOTER_LINK_CLASS =
  "-mx-2 inline-flex min-h-10 items-center rounded-md px-2 text-foreground transition-colors hover:bg-brand-muted hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"

export function PublicShell(props: { children: React.ReactNode; websiteOnly?: boolean }) {
  const { enabled } = useRacingStudio()
  const { user } = useStore()
  const pathname = usePathname()
  if (enabled && user && !props.websiteOnly && /^\/(?:en\/)?(?:catalog|market)(?:\/|$)/.test(pathname)) {
    return <AppShell contentMode="public">{props.children}</AppShell>
  }
  return enabled ? <RacingShell>{props.children}</RacingShell> : <LegacyPublicShell {...props} />
}

function LegacyPublicShell({ children, websiteOnly = false }: { children: React.ReactNode; websiteOnly?: boolean }) {
  const { user, hydrated } = useStore()
  const { locale } = useI18n()
  const pathname = usePathname()
  const router = useRouter()
  const [menuOpen, setMenuOpen] = React.useState(false)
  const currentPath = pathname || "/"
  const publicHref = (path: string) => localizePublicPath(path, locale)
  const loginHref = `/login?next=${encodeURIComponent(currentPath)}`
  const signupHref = currentPath === "/" ? "/signup" : `/signup?next=${encodeURIComponent(currentPath)}`
  const scannerHref = user ? "/scanner" : "/login?next=%2Fscanner"
  const supportHref = user ? "/support" : "/login?next=%2Fsupport"

  React.useEffect(() => {
    if (user && currentPath === "/") router.replace("/dashboard")
  }, [currentPath, router, user])

  // Preserve public content in server HTML, but never flash the visitor shell
  // while an existing app session is being restored. Other routes are unchanged.
  if (!hydrated && (currentPath === "/market" || currentPath === "/en/market")) {
    return <>
      <div data-market-session-loading role="status" className="grid min-h-svh place-items-center bg-background">
        <span className="flex items-center gap-2"><Spinner aria-hidden="true" className="size-5" />{locale === "it" ? "Caricamento mercato…" : "Loading market…"}</span>
      </div>
      <noscript><style>{`[data-market-session-loading]{display:none!important}[data-market-session-content]{display:block!important}`}</style></noscript>
      <div data-market-session-content hidden>{children}</div>
    </>
  }

  if (user && currentPath === "/") {
    return (
      <div className="grid min-h-svh place-items-center bg-background">
        <Spinner className="size-6 text-muted-foreground" />
      </div>
    )
  }

  if (user && !websiteOnly) {
    return <AppShell contentMode="public">{children}</AppShell>
  }

  const copy = locale === "it"
    ? {
        catalog: "Catalogo",
        guides: "Guide",
        price: "Valori di mercato",
        scanner: "Scanner",
        how: "Come funziona",
        dashboard: "Dashboard",
        myCollection: "La mia collezione",
        collection: "Collezione",
        signIn: "Accedi",
        signUp: "Crea account",
        shop: "Mercatino",
        exploreCatalog: "Esplora catalogo",
        footerTagline: "Scopri quanto vale ogni Release, registra la tua collezione, controlla il mercato e compra o vendi con altri collezionisti Mini 4WD.",
        explore: "Esplora",
        account: "Account",
        wishlist: "Desideri",
        messages: "Messaggi",
        support: "Assistenza",
        privacy: "Privacy",
        terms: "Termini di utilizzo",
        openNav: "Apri navigazione",
        closeNav: "Chiudi navigazione",
      }
    : {
        catalog: "Catalog",
        guides: "Guides",
        price: "Market values",
        scanner: "Scanner",
        how: "How it works",
        dashboard: "Dashboard",
        myCollection: "My collection",
        collection: "Collection",
        signIn: "Sign in",
        signUp: "Create account",
        shop: "Marketplace",
        exploreCatalog: "Explore catalog",
        footerTagline: "Discover what each Release is worth, build your collection, watch the market and buy or sell with other Mini 4WD collectors.",
        explore: "Explore",
        account: "Account",
        wishlist: "Wishlist",
        messages: "Messages",
        support: "Support",
        privacy: "Privacy",
        terms: "Terms of Use",
        openNav: "Open navigation",
        closeNav: "Close navigation",
      }

  return (
    <div className="min-h-svh bg-background text-foreground">
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-5 px-4 md:h-[72px] md:px-6 lg:px-8">
          <Link href={publicHref("/")} aria-label="TrackDash home" className={BRAND_HOME_LINK_CLASS}>
            <BrandMark />
          </Link>

          <nav className="hidden items-center gap-4 text-sm font-medium text-muted-foreground xl:flex">
            {PUBLIC_NAV.map((item) => {
              const href = publicHref(item.href)
              const active = currentPath === href || currentPath.startsWith(`${href}/`)
              return (
                <Link
                  key={item.href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative py-2 transition-colors hover:text-navy",
                    active && "text-navy after:absolute after:inset-x-0 after:-bottom-[22px] after:h-0.5 after:bg-brand-red",
                  )}
                >
                  {copy[item.key]}
                </Link>
              )
            })}
            <Link href={scannerHref} className="py-2 transition-colors hover:text-navy">
              {copy.scanner}
            </Link>
            <Link href={`${publicHref("/")}#how-it-works`} className="py-2 transition-colors hover:text-navy">
              {copy.how}
            </Link>
            <Link href={publicHref("/shop")} aria-current={currentPath === publicHref("/shop") || currentPath.startsWith(`${publicHref("/shop")}/`) ? "page" : undefined} className="inline-flex items-center gap-2 rounded-lg bg-brand-muted px-3 py-2 font-semibold text-brand transition-colors hover:bg-blue-100">
              <Store className="size-4" aria-hidden="true" /> {copy.shop}
            </Link>
          </nav>

          <div className="hidden items-center gap-2 xl:flex">
            <LanguageSwitch />
            <PwaInstallButton />
            <Link
              href={loginHref}
              className="rounded-md px-3 py-2 text-sm font-semibold text-navy transition-colors hover:bg-brand-muted"
            >
              {copy.signIn}
            </Link>
            <Link
              href={signupHref}
              className="inline-flex h-10 items-center rounded-md bg-brand px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0e49c7]"
            >
              {copy.signUp} →
            </Link>
          </div>

          <div className="flex items-center gap-1.5 xl:hidden">
            <LanguageSwitch compact />
            <PwaInstallButton />
            <button
              type="button"
              className="inline-flex size-10 items-center justify-center rounded-md border border-border bg-white text-navy transition-colors hover:bg-brand-muted"
              aria-label={menuOpen ? copy.closeNav : copy.openNav}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((value) => !value)}
            >
              {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>

        <div className={cn("border-t border-border bg-white xl:hidden", menuOpen ? "block" : "hidden")}>
          <nav className="mx-auto flex max-w-7xl flex-col px-4 py-3 text-sm font-semibold text-[#24446f]">
            {PUBLIC_NAV.map((item) => (
              <Link key={item.href} href={publicHref(item.href)} className="rounded-md px-2 py-3" onClick={() => setMenuOpen(false)}>
                {copy[item.key]}
              </Link>
            ))}
            <Link href={scannerHref} className="flex items-center gap-2 rounded-md px-2 py-3" onClick={() => setMenuOpen(false)}>
              <ScanLine className="size-4" /> {copy.scanner}
            </Link>
            <Link href={`${publicHref("/")}#how-it-works`} className="rounded-md px-2 py-3" onClick={() => setMenuOpen(false)}>
              {copy.how}
            </Link>
            <Link href={publicHref("/shop")} className="flex items-center gap-2 rounded-lg bg-brand-muted px-3 py-3 text-brand transition-colors hover:bg-blue-100" onClick={() => setMenuOpen(false)}>
              <Store className="size-4" aria-hidden="true" /> {copy.shop}
            </Link>
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-border pt-3">
              <Link
                href={loginHref}
                className="rounded-md border border-border px-3 py-2.5 text-center text-navy"
                onClick={() => setMenuOpen(false)}
              >
                {copy.signIn}
              </Link>
              <Link
                href={signupHref}
                className="rounded-md bg-brand px-3 py-2.5 text-center text-white"
                onClick={() => setMenuOpen(false)}
              >
                {copy.signUp}
              </Link>
            </div>
          </nav>
        </div>
      </header>

      <main>{children}</main>

      <footer className="border-t border-border bg-white">
        <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-10 md:grid-cols-[1.2fr_2fr] md:px-6 lg:px-8">
          <div>
            <Link href="/" aria-label="TrackDash home" className={BRAND_HOME_LINK_CLASS}>
              <BrandMark />
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-6 text-muted-foreground">{copy.footerTagline}</p>
            <SocialFollow className="mt-5" />
          </div>
          <div className="grid grid-cols-2 gap-6 text-sm sm:grid-cols-3">
            <div className="flex flex-col gap-1">
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">{copy.explore}</span>
              <Link href={publicHref("/catalog")} className={FOOTER_LINK_CLASS}>{copy.catalog}</Link>
              <Link href={publicHref("/market")} className={FOOTER_LINK_CLASS}>{copy.price}</Link>
              <Link href={publicHref("/guide")} className={FOOTER_LINK_CLASS}>{copy.guides}</Link>
              <Link href={scannerHref} className={FOOTER_LINK_CLASS}>{copy.scanner}</Link>
            </div>
            <div className="flex flex-col gap-1">
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">{copy.account}</span>
              <Link href="/signup" className={FOOTER_LINK_CLASS}>{copy.signUp}</Link>
              <Link href="/login?next=%2Fcollection" className={FOOTER_LINK_CLASS}>{copy.collection}</Link>
              <Link href="/login?next=%2Fwishlist" className={FOOTER_LINK_CLASS}>{copy.wishlist}</Link>
              <Link href="/login?next=%2Fmessages" className={FOOTER_LINK_CLASS}>{copy.messages}</Link>
            </div>
            <div className="flex flex-col gap-1">
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">TrackDash</span>
              <Link href={publicHref("/shop")} className={FOOTER_LINK_CLASS}>{copy.shop}</Link>
              <Link href="/#how-it-works" className={FOOTER_LINK_CLASS}>{copy.how}</Link>
              <Link href={supportHref} className={FOOTER_LINK_CLASS}>{copy.support}</Link>
              <Link href="/privacy" className={FOOTER_LINK_CLASS}>{copy.privacy}</Link>
              <Link href="/terms" className={FOOTER_LINK_CLASS}>{copy.terms}</Link>
            </div>
          </div>
        </div>
        <div className="mx-auto max-w-7xl border-t border-border/60 px-4 pb-5 pt-1"><p className="mx-auto mt-3 max-w-3xl text-center text-xs leading-relaxed text-muted-foreground">{locale === "it" ? "In qualità di Affiliato Amazon io ricevo un guadagno dagli acquisti idonei." : "As an Amazon Associate I earn from qualifying purchases."}</p>
        <p className="mt-3 text-center text-xs text-muted-foreground">Powered by <a href="https://xebdesign.it/" target="_blank" rel="noopener noreferrer" className="font-medium text-slate-600 underline-offset-4 transition-colors hover:text-brand hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Xebdesign</a></p></div>
      </footer>
    </div>
  )
}
