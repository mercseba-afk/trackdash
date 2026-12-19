"use client"

import { useState } from "react"

type Row = { href: string; code: string; name: string; family: string; year: string; series: string; chassis: string; image: string }
const fields = ["year", "series", "chassis"] as const
const blank = { year: "", series: "", chassis: "", query: "" }
const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "")

export function ReleaseIndex({ rows, it }: { rows: Row[]; it: boolean }) {
  const [filters, set] = useState(blank)
  const query = normalize(filters.query)
  const visible = rows.filter(r => fields.every(k => !filters[k] || filters[k] === r[k]) &&
    normalize(r.code + " " + r.family + " " + r.name).includes(query))
  return <div className="space-y-4">
    <div className="grid grid-cols-2 gap-3 rounded-xl bg-muted p-4 md:grid-cols-5">
      <label className="col-span-2 text-sm">{it ? "Nome o codice" : "Name or item number"}
        <input type="search" className="mt-1 h-10 w-full rounded-md border bg-background px-2 text-base" placeholder="K4 Gambol, 95721…" value={filters.query} onChange={e => set({...filters, query:e.target.value})} />
      </label>
      {fields.map((k,i) => <label key={k} className="min-w-0 text-sm">{(it ? ["Anno","Serie","Telaio"] : ["Year","Series","Chassis"])[i]}
        <select className="mt-1 h-10 w-full rounded-md border bg-background px-2 text-base" value={filters[k]} onChange={e => set({...filters,[k]:e.target.value})}>
          <option value="">{it ? "Tutti" : "All"}</option>
          {Array.from(new Set(rows.map(r => r[k]).filter(Boolean))).sort((a,b) => k === "year" ? b.localeCompare(a) : a.localeCompare(b)).map(v => <option key={v}>{v}</option>)}
        </select>
      </label>)}
    </div>
    <div className="flex items-center justify-between">
      <span role="status">{visible.length} / {rows.length} {it ? "edizioni" : "editions"}</span>
      <button className="text-primary underline" onClick={() => set(blank)}>{it ? "Azzera filtri" : "Reset filters"}</button>
    </div>
    {!visible.length && <p>{it ? "Nessun risultato. Prova con il solo codice." : "No results. Try the item number alone."}</p>}
    <ul className="divide-y rounded-xl border">
      {visible.map(r => <li key={r.href}>
        <a href={r.href} className="flex items-center gap-3 p-3 hover:bg-muted">
          {r.image && <img loading="lazy" decoding="async" width="72" height="54" className="h-14 w-16 shrink-0 rounded bg-white object-contain" src={r.image} alt="" />}
          <div className="min-w-0 flex-1">
            <div className="text-xs text-muted-foreground">{r.family} · {r.series}</div>
            <strong className="break-words"><span className="text-primary">{r.code || "—"}</span> {r.name}</strong>
            <div className="text-sm">{r.year || "—"} · {it ? "Telaio" : "Chassis"} {r.chassis || "—"}</div>
          </div>
          <span aria-hidden="true">→</span>
        </a>
      </li>)}
    </ul>
  </div>
}
