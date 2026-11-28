"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { ArrowRight, Search } from "lucide-react"
import { SetImage } from "@/components/speed-champions/set-image"
import {
  filterSpeedChampions,
  setImagePath,
  speedChampionsPath,
  speedChampionsSets,
  speedChampionsSetName,
} from "@/lib/lego/catalog"
import { useI18n } from "@/lib/i18n"

export function SpeedChampionsScannerScreen() {
  const { locale } = useI18n()
  const it = locale === "it"
  const [query, setQuery] = useState("")
  const [submittedQuery, setSubmittedQuery] = useState("")
  const results = submittedQuery
    ? filterSpeedChampions(speedChampionsSets, { query: submittedQuery }, locale).slice(0, 12)
    : []

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmittedQuery(query.trim())
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-7">
      <header className="relative overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-br from-white via-white to-brand/5 px-5 py-6 shadow-[0_12px_40px_rgba(15,23,42,0.05)] sm:px-7 sm:py-8">
        <div className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full border border-brand/10" />
        <div className="pointer-events-none absolute -right-4 top-8 size-36 rounded-full border border-brand/10" />
        <div className="relative max-w-2xl">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-brand">Scanner</p>
          <h1 className="text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
            {it ? <>Trova il <span className="text-brand">set esatto.</span></> : <>Find the <span className="text-brand">exact set.</span></>}
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {it ? "Cerca un set Speed Champions per codice, nome dell’auto o marchio." : "Find a Speed Champions set by number, car name or brand."}
          </p>
        </div>
      </header>
      <section className="rounded-3xl border border-brand/15 bg-card p-5 shadow-[0_10px_30px_rgba(15,23,42,0.04)] sm:p-6">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-brand">{it ? "Ricerca manuale" : "Manual search"}</p>
        <h2 className="mt-1 text-lg font-semibold">{it ? "Hai già il codice?" : "Already have the code?"}</h2>
        <form onSubmit={submit} className="mt-5 flex gap-2">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">{it ? "Codice o nome del set" : "Set number or name"}</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={it ? "Es. 76934, Ferrari, Porsche…" : "E.g. 76934, Ferrari, Porsche…"} className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand" />
          </label>
          <button type="submit" disabled={!query.trim()} className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-brand-foreground disabled:opacity-50">
            {it ? "Cerca" : "Search"}<ArrowRight className="size-4" />
          </button>
        </form>
      </section>
      {submittedQuery ? results.length ? (
        <section aria-live="polite" className="grid gap-3 sm:grid-cols-2">
          {results.map((set) => (
            <Link key={set.setNumber} href={speedChampionsPath(set.setNumber, locale)} className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-3 transition hover:border-brand/40 hover:shadow-sm">
              <span className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1">
                <SetImage src={setImagePath(set.setNumber, "box")} alt={speedChampionsSetName(set, locale)} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-medium text-slate-500">#{set.setNumber} · {set.year}</span>
                <span className="mt-1 block font-semibold text-slate-900">{speedChampionsSetName(set, locale)}</span>
                <span className="mt-1 block text-sm text-slate-500">{set.carBrand}</span>
              </span>
              <ArrowRight className="size-4 shrink-0 text-brand" />
            </Link>
          ))}
        </section>
      ) : (
        <p aria-live="polite" className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-600">{it ? "Nessun set corrispondente. Controlla il codice o prova con il nome dell’auto." : "No matching set. Check the number or try the car name."}</p>
      ) : null}
    </div>
  )
}
