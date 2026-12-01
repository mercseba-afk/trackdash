"use client"

import { useState } from "react"
import Link from "next/link"
import { Boxes, Eye, Plus, Search } from "lucide-react"
import { CollectionOverview } from "@/components/collection-overview"
import { LegoListAction } from "@/components/speed-champions/personal-list-action"
import { SetImage } from "@/components/speed-champions/set-image"
import { StatCard } from "@/components/stat-card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useI18n } from "@/lib/i18n"
import { setImagePath, speedChampionsPath, speedChampionsSetName, speedChampionsSets } from "@/lib/lego/catalog"
import { localizedLegoListConditions } from "@/lib/lego/locale"
import type { LegoListItem } from "@/lib/lego/personal-list-types"

const catalogPath = "/speed-champions/catalog"
const setsByNumber = new Map(speedChampionsSets.map((set) => [set.setNumber, set]))

export function LegoCollectionScreen({ items }: { items: LegoListItem[] }) {
  const { locale } = useI18n()
  const it = locale === "it"
  const [query, setQuery] = useState("")
  const [condition, setCondition] = useState("all")
  const [sort, setSort] = useState("name")
  const conditions = localizedLegoListConditions(locale)
  const sortOptions = { name: it ? "Nome A–Z" : "Name A–Z", year: it ? "Anno: dal più recente" : "Year: newest first" }
  const normalizedQuery = query.trim().replace(/^#/, "").toLocaleLowerCase(locale)
  const copies = items.reduce((total, item) => total + item.quantity, 0)
  const conditionTotals = items.reduce((totals, item) => {
    if (item.condition) totals[item.condition] += item.quantity
    return totals
  }, { sealed: 0, opened_complete: 0, incomplete: 0 })
  const visible = items.flatMap((item) => {
    const set = setsByNumber.get(item.setNumber)
    if (!set || (condition !== "all" && item.condition !== condition)) return []
    const name = speedChampionsSetName(set, locale)
    if (!`${name} ${set.setNumber}`.toLocaleLowerCase(locale).includes(normalizedQuery)) return []
    return [{ item, set, name }]
  }).sort((a, b) => (sort === "year" ? b.set.year - a.set.year : 0) || a.name.localeCompare(b.name, locale))

  return (
    <div className="flex flex-col gap-6">
      <CollectionOverview
        it={it}
        count={items.length}
        unit={it ? "set" : "sets"}
        description={it ? "La tua collezione privata LEGO Speed Champions. Tieni traccia delle copie e delle loro condizioni." : "Your private LEGO Speed Champions collection. Keep track of your copies and their condition."}
      >
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.13em] text-muted-foreground">{it ? "La tua collezione, oggi" : "Your collection, today"}</p>
        <p className="mt-1 text-4xl font-semibold tracking-[-0.06em] text-brand sm:text-5xl">
          {copies} <span className="text-xl tracking-tight">{it ? (copies === 1 ? "copia" : "copie") : (copies === 1 ? "copy" : "copies")}</span>
        </p>
      </CollectionOverview>

      {items.length === 0 ? (
        <Empty className="rounded-2xl border border-dashed border-border bg-card py-16">
          <EmptyHeader>
            <EmptyMedia variant="icon"><Boxes /></EmptyMedia>
            <EmptyTitle>{it ? "La tua collezione è vuota" : "Your collection is empty"}</EmptyTitle>
            <EmptyDescription>{it ? "Apri il catalogo e aggiungi il tuo primo set." : "Open the catalog and add your first set."}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent><Button className="rounded-xl" render={<Link href={catalogPath} />}>{it ? "Esplora il catalogo" : "Browse the catalog"}</Button></EmptyContent>
        </Empty>
      ) : (
        <>
          <details className="group rounded-2xl border border-border/70 bg-card">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-3.5 text-sm font-medium sm:px-5">
              <span>{it ? "Dettagli della collezione" : "Collection details"}</span>
              <span className="text-xs font-normal text-muted-foreground group-open:hidden">{it ? "Copie per condizione" : "Copies by condition"}</span>
              <span className="hidden text-xs font-normal text-muted-foreground group-open:inline">{it ? "Nascondi" : "Hide"}</span>
            </summary>
            <div className="grid gap-3 border-t border-border/60 p-4 sm:grid-cols-3 sm:p-5">
              <StatCard label={conditions.sealed} value={conditionTotals.sealed} icon={Boxes} />
              <StatCard label={conditions.opened_complete} value={conditionTotals.opened_complete} icon={Boxes} />
              <StatCard label={conditions.incomplete} value={conditionTotals.incomplete} icon={Boxes} />
            </div>
          </details>
          <section className="rounded-2xl border border-border/70 bg-card p-3.5 sm:p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <label className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={query} onChange={(event) => setQuery(event.target.value)} aria-label={it ? "Cerca nella collezione" : "Search collection"} placeholder={it ? "Cerca per nome o codice set" : "Search by name or set number"} className="h-10 rounded-xl pl-9" />
              </label>
              <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                <Select value={condition} onValueChange={(value) => value && setCondition(value)}>
                  <SelectTrigger aria-label={it ? "Filtra per condizione" : "Filter by condition"} className="h-10 min-w-0 rounded-xl sm:w-44">
                    <SelectValue>{(value: string) => value === "all" ? (it ? "Tutte le condizioni" : "All conditions") : conditions[value as keyof typeof conditions]}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{it ? "Tutte le condizioni" : "All conditions"}</SelectItem>
                    {Object.entries(conditions).map(([key, label]) => <SelectItem key={key} value={key}>{label}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={sort} onValueChange={(value) => value && setSort(value)}>
                  <SelectTrigger aria-label={it ? "Ordina la collezione" : "Sort collection"} className="h-10 min-w-0 rounded-xl sm:w-44">
                    <SelectValue>{(value: string) => sortOptions[value as keyof typeof sortOptions]}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(sortOptions).map(([key, label]) => <SelectItem key={key} value={key}>{label}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Button className="col-span-2 h-10 rounded-xl sm:col-auto" render={<Link href={catalogPath} />}><Plus className="size-4" />{it ? "Aggiungi set" : "Add set"}</Button>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-3 text-xs text-muted-foreground">
              <span>{visible.length} {it ? (visible.length === 1 ? "set mostrato" : "set mostrati") : (visible.length === 1 ? "set shown" : "sets shown")}</span>
              <span>{it ? "Collezione privata" : "Private collection"}</span>
            </div>
          </section>

          {visible.length === 0 ? (
            <Empty className="rounded-2xl border border-dashed border-border py-12">
              <EmptyHeader>
                <EmptyMedia variant="icon"><Search /></EmptyMedia>
                <EmptyTitle>{it ? "Nessun set trovato" : "No sets found"}</EmptyTitle>
                <EmptyDescription>{it ? "Prova un altro nome, codice set o condizione." : "Try another name, set number or condition."}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className="grid gap-3 xl:grid-cols-2">
              {visible.map(({ item, set, name }) => {
                const href = speedChampionsPath(set.setNumber, locale)
                const openLabel = it ? `Apri ${name}` : `Open ${name}`
                return (
                  <Card key={set.setNumber} className="group min-w-0 gap-0 overflow-hidden rounded-[22px] border-border/70 py-0 shadow-[0_8px_28px_rgba(15,23,42,0.045)] transition-all duration-200 hover:border-brand/25 hover:shadow-[0_14px_34px_rgba(15,23,42,0.07)]">
                    <div className="grid grid-cols-[42%_minmax(0,1fr)] border-b border-border/50 sm:grid-cols-[36%_minmax(0,1fr)]">
                      <Link href={href} aria-label={openLabel} className="relative block min-h-40 overflow-hidden border-r border-border/50 bg-gradient-to-br from-white to-sky-50/50 sm:min-h-44">
                        <div className="absolute inset-0 transition-transform duration-300 group-hover:scale-[1.025]">
                          <SetImage src={setImagePath(set.setNumber, "box")} alt="" sizes="(min-width: 1280px) 220px, (min-width: 640px) 36vw, 42vw" />
                        </div>
                      </Link>
                      <div className="flex min-w-0 flex-col justify-center gap-2 p-3 sm:p-4">
                        <Link href={href} className="min-w-0">
                          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.10em] text-brand">#{set.setNumber} · {set.year}</p>
                          <h2 className="mt-1 break-words text-[15px] font-semibold leading-snug tracking-tight group-hover:text-brand sm:text-base">{name}</h2>
                        </Link>
                        {item.condition && <Badge variant="secondary" className="min-h-5 whitespace-normal rounded-full px-2 text-[10px] font-medium">{conditions[item.condition]}</Badge>}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-3 sm:px-4">
                      <span className="text-xs text-muted-foreground">{item.quantity} {it ? (item.quantity === 1 ? "copia" : "copie") : (item.quantity === 1 ? "copy" : "copies")}</span>
                      <div className="flex shrink-0 items-center gap-1 rounded-xl border border-border/60 bg-background/80 p-0.5">
                        <Button variant="ghost" size="icon" className="size-8 rounded-lg bg-brand/10 text-brand hover:bg-brand/15 hover:text-brand" render={<Link href={href} />} aria-label={openLabel} title={openLabel}><Eye className="size-4" /></Button>
                        <LegoListAction kind="collection" setNumber={set.setNumber} item={item} compact locale={locale} />
                      </div>
                    </div>
                  </Card>
                )
              })}
            </div>
          )}
        </>
      )}
    </div>
  )
}
