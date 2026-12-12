"use client"

import { useEffect, useRef } from "react"
import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { Menu } from "lucide-react"
import { PwaInstallButton } from "@/components/pwa-install-menu-item"
import { LanguageSwitch } from "@/components/language-switch"
import { CatalogSelector, racingCatalogs } from "@/components/racing-studio/catalog-selector"
import { SpeedChampionsDisclaimer } from "@/components/speed-champions/disclaimer"
import { SocialFollow } from "@/components/facebook-link"
import { useI18n } from "@/lib/i18n"
import { localizePublicPath } from "@/lib/seo/catalog-paths"
import { useStore } from "@/lib/store"
import { useRacingStudio } from "./context"

export function RacingShell({ children }: { children: React.ReactNode }) {
  const { locale } = useI18n()
  const { user, hydrated } = useStore()
  const { preview, initiallySignedIn } = useRacingStudio()
  const signedIn = Boolean(user || (!hydrated && initiallySignedIn))
  const pathname = usePathname()
  const it = locale === "it"
  const href = (path: string) => localizePublicPath(path, locale)
  const next = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname)}`
  const loginHref = `/login${next}`
  const signupHref = `/signup${next}`
  const lego = /^\/(?:en\/)?speed-champions(?:\/|$)/.test(pathname)
  const mobileMenu = useRef<HTMLDetailsElement>(null)
  const navTrigger = useRef<HTMLElement>(null)
  const previousPath = useRef(pathname)
  const navLabel = it ? "Navigazione principale" : "Main navigation"
  const navItems = [
    [lego ? "/speed-champions/market" : "/market", it ? "Valori di mercato" : "Market values"],
    ["/guide", it ? "Guide" : "Guides"],
    ["/find", "Scanner"],
    ["/how-it-works", it ? "Come funziona" : "How it works"],
    ["/shop", it ? "Mercatino" : "Marketplace"],
  ]

  function closeMenu() {
    if (mobileMenu.current) mobileMenu.current.open = false
  }

  useEffect(() => {
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    closeMenu()
  }, [pathname])

  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape" || !mobileMenu.current?.open) return
      closeMenu()
      navTrigger.current?.focus()
    }
    document.addEventListener("keydown", escape)
    return () => document.removeEventListener("keydown", escape)
  }, [])

  const navigationLinks = navItems.map(([path, label]) => (
    <Link key={path} href={href(path)} aria-current={pathname === href(path) ? "page" : undefined} onClick={closeMenu}>
      {label}
    </Link>
  ))

  return (
    <div className="racing-site">
      <a href="#racing-content" className="sr-only focus:not-sr-only">{it ? "Vai al contenuto" : "Skip to content"}</a>
      {preview && <div className="racing-test-label">{it ? "ANTEPRIMA PRIVATA · DATI DI TEST" : "PRIVATE PREVIEW · TEST DATA"}</div>}
      <header className="racing-header">
        <div className="racing-wrap racing-header-row">
          <Link href={href("/")} aria-label="TrackDash" className="racing-header-brand">
            <Image className="racing-logo" src="/racing-studio/logo.webp" width={170} height={45} alt="TrackDash" priority />
          </Link>
          <CatalogSelector onOpen={closeMenu} />
          <nav aria-label={navLabel} className="racing-nav">
            {navigationLinks}
          </nav>
          <div className="racing-account">
            <div className="racing-account-language"><LanguageSwitch /></div>
            {signedIn ? (
              <Link className="racing-account-link" href="/dashboard">Account</Link>
            ) : (
              <>
                <Link className="racing-account-link" href={loginHref}>{it ? "Accedi" : "Sign in"}</Link>
                <Link className="racing-button racing-button-small racing-signup" href={signupHref}>{it ? "Registrati" : "Sign up"}</Link>
              </>
            )}
          </div>
          <details suppressHydrationWarning ref={mobileMenu} className="racing-mobile-menu">
            <summary ref={navTrigger} className="racing-nav-toggle racing-chip" aria-label={it ? "Menu di navigazione" : "Navigation menu"}>
              <Menu size={20} aria-hidden="true" />
            </summary>
            <nav aria-label={navLabel} className="racing-nav racing-nav-panel">
              {navigationLinks}
              <div className="racing-mobile-account">
                <LanguageSwitch />
                {!preview && <PwaInstallButton labelled />}
              </div>
            </nav>
          </details>
        </div>
      </header>
      <main id="racing-content" className="racing-content">{children}</main>
      <footer className="racing-footer">
        <div className="racing-wrap racing-footer-grid">
          <div>
            <Link href={href("/")}><Image className="racing-logo" src="/racing-studio/logo.webp" alt="TrackDash" width={170} height={45} /></Link>
            <p>{it ? "Scopri, colleziona e segui il valore dei tuoi modelli." : "Discover, collect and follow the value of your models."}</p>
            <SocialFollow />
          </div>
          {racingCatalogs.map((gallery) => <div key={gallery.catalog}><strong>{gallery.title}</strong><Link href={href(gallery.catalog)}>{it ? "Catalogo" : "Catalog"}</Link><Link href={href(gallery.market)}>{it ? "Valori di mercato" : "Market values"}</Link></div>)}
          <div><strong>TrackDash</strong>{navItems.slice(1).map(([path, label]) => <Link key={path} href={href(path)}>{label}</Link>)}</div>
          <div><strong>{it ? "Account e informazioni" : "Account and information"}</strong><Link href={signedIn ? "/dashboard" : loginHref}>{signedIn ? (it ? "Il tuo account" : "Your account") : (it ? "Accedi" : "Sign in")}</Link><Link href={href("/privacy")}>Privacy</Link><Link href={href("/terms")}>{it ? "Condizioni d’uso" : "Terms of use"}</Link></div>
        </div>
        <p className="racing-wrap racing-footer-note" style={{ fontSize: "0.75rem" }}>
          {it ? "Come affiliato Amazon, ricevo una commissione sugli acquisti idonei." : "As an Amazon Associate I earn from qualifying purchases."}
          {" · "}<SpeedChampionsDisclaimer locale={locale} />
          {" · Powered by "}<a className="underline underline-offset-2" href="https://xebdesign.it/" target="_blank" rel="noopener noreferrer">Xebdesign</a>
        </p>
      </footer>
    </div>
  )
}
