"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { ChevronDown } from "lucide-react"
import { usePathname } from "next/navigation"
import { useI18n } from "@/lib/i18n"
import { localizePublicPath } from "@/lib/seo/catalog-paths"

export const racingCatalogs = [
  { title: "Tamiya Mini 4WD", catalog: "/catalog", market: "/market", image: "/racing-studio/emperor.webp" },
  { title: "LEGO Speed Champions", catalog: "/speed-champions/catalog", market: "/speed-champions/market", image: "/racing-studio/f40.webp" },
] as const

export function CatalogSelector({ onOpen, className = "" }: { onOpen?: () => void; className?: string } = {}) {
  const { locale } = useI18n()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    if (!open) return
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) setOpen(false)
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape") return
      setOpen(false)
      triggerRef.current?.focus()
    }
    document.addEventListener("pointerdown", outside)
    document.addEventListener("keydown", escape)
    return () => {
      document.removeEventListener("pointerdown", outside)
      document.removeEventListener("keydown", escape)
    }
  }, [open])

  return (
    <div className={`racing-catalog-menu ${className}`} ref={menuRef}>
      <button
        ref={triggerRef}
        type="button"
        className="racing-chip racing-catalog-trigger"
        aria-expanded={open}
        aria-controls="racing-catalog-options"
        onClick={() => {
          setOpen((current) => !current)
          onOpen?.()
        }}
      >
        <span className="racing-catalog-dots inline-flex shrink-0 items-center gap-1" aria-hidden="true">
          <span className="size-2 shrink-0 rounded-full bg-[#2563eb]" />
          <span className="size-2 shrink-0 rounded-full bg-[#ba6b00]" />
        </span>
        <span className="racing-catalog-label">{locale === "it" ? "Scegli un catalogo" : "Choose a catalog"}</span>
        <span className="racing-catalog-label-short">{locale === "it" ? "Cataloghi" : "Catalogs"}</span>
        <ChevronDown size={15} aria-hidden="true" />
      </button>
      {open && (
        <div id="racing-catalog-options" className="racing-dropdown">
          {racingCatalogs.map((catalog) => (
            <Link key={catalog.catalog} href={localizePublicPath(catalog.catalog, locale)} onClick={() => setOpen(false)}>
              <Image src={catalog.image} alt="" width={250} height={142} sizes="240px" />
              <strong>{catalog.title}</strong>
              <span>{locale === "it" ? "Apri il catalogo" : "Open catalog"} →</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
