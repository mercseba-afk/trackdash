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
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <section className="rounded-3xl border border-amber-200 bg-gradient-to-br from-white to-amber-50 p-6 shadow-sm sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-700">TrackDash · Speed Champions</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">{it ? "Trova un set LEGO" : "Find a LEGO set"}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
          {it ? "Inserisci il numero del set, il nome dell’auto o il marchio per aprire la scheda corretta nel catalogo Speed Champions." : "Enter the set number, car name or brand to open the correct Speed Champions catalog entry."}
        </p>
        <form onSubmit={submit} className="mt-5 flex gap-2">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">{it ? "Codice o nome del set" : "Set number or name"}</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={it ? "Es. 76934, Ferrari, Porsche…" : "E.g. 76934, Ferrari, Porsche…"} className="h-12 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-amber-400" />
          </label>
          <button type="submit" disabled={!query.trim()} className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-amber-500 px-4 text-sm font-semibold text-slate-950 disabled:opacity-50">
            {it ? "Cerca" : "Search"}<ArrowRight className="size-4" />
          </button>
        </form>
      </section>
      {submittedQuery ? results.length ? (
        <section aria-live="polite" className="grid gap-3 sm:grid-cols-2">
          {results.map((set) => (
            <Link key={set.setNumber} href={speedChampionsPath(set.setNumber, locale)} className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-3 transition hover:border-amber-300 hover:shadow-sm">
              <span className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1">
                <SetImage src={setImagePath(set.setNumber, "box")} alt={speedChampionsSetName(set, locale)} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-medium text-slate-500">#{set.setNumber} · {set.year}</span>
                <span className="mt-1 block font-semibold text-slate-900">{speedChampionsSetName(set, locale)}</span>
                <span className="mt-1 block text-sm text-slate-500">{set.carBrand}</span>
              </span>
              <ArrowRight className="size-4 shrink-0 text-amber-600" />
            </Link>
          ))}
        </section>
      ) : (
        <p aria-live="polite" className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-600">{it ? "Nessun set corrispondente. Controlla il codice o prova con il nome dell’auto." : "No matching set. Check the number or try the car name."}</p>
      ) : null}
    </div>
  )
}
