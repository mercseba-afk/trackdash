import type { ReactNode } from "react"
import { Sparkles } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { FREE_COLLECTION_LIMIT } from "@/lib/collection-limit"

export function CollectionOverview({ count, unit, description, it, children }: {
  count: number
  unit: string
  description: string
  it: boolean
  children: ReactNode
}) {
  const progress = Math.min(100, (count / FREE_COLLECTION_LIMIT) * 100)
  return (
    <section className="relative overflow-hidden rounded-[28px] border border-border/70 bg-card p-5 shadow-[0_12px_38px_rgba(15,23,42,0.05)] sm:p-7">
      <div className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full border border-brand/10" />
      <div className="pointer-events-none absolute -right-10 -top-12 size-52 rounded-full border border-brand/10" />
      <div className="pointer-events-none absolute right-24 top-6 h-px w-28 -rotate-[24deg] bg-destructive/30" />
      <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1.45fr)_minmax(280px,.7fr)] lg:items-stretch">
        <div className="flex min-w-0 flex-col justify-between">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-brand">{it ? "La mia collezione" : "My collection"}</p>
            <div className="mt-3 flex flex-wrap items-end gap-x-5 gap-y-2">
              <h1 className="text-4xl font-semibold tracking-[-0.055em] text-foreground sm:text-5xl">{count}<span className="ml-2 text-lg font-medium tracking-tight text-muted-foreground sm:text-xl">/ {FREE_COLLECTION_LIMIT} {unit}</span></h1>
            </div>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">{description}</p>
          </div>

          <div className="mt-7">
            {children}
            <div className="mt-5 h-1.5 max-w-xl overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${progress}%` }} /></div>
            <p className="mt-2 text-[11px] text-muted-foreground">{it ? `${Math.max(0, FREE_COLLECTION_LIMIT - count)} posti disponibili nel piano Free` : `${Math.max(0, FREE_COLLECTION_LIMIT - count)} spots available on Free`}</p>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-[#0b3275] p-5 text-white sm:p-6">
          <Sparkles className="size-5 text-white/70" />
          <p className="mt-5 font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-white/65">TrackDash Pro</p>
          <h2 className="mt-2 max-w-xs text-xl font-semibold leading-tight tracking-tight">{it ? "Più spazio per la tua collezione." : "More room for your collection."}</h2>
          <p className="mt-3 text-sm leading-relaxed text-white/65">{it ? "Con TrackDash Pro potrai aggiungere altre release oltre il limite del piano Free." : "TrackDash Pro will let you add more releases beyond the Free plan limit."}</p>
          <Badge className="mt-5 rounded-full border-white/15 bg-white/10 text-white hover:bg-white/10">{it ? "In arrivo" : "Coming later"}</Badge>
        </div>
      </div>
    </section>
  )
}

