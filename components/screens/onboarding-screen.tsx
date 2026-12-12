"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { BrandMark } from "@/components/brand-mark"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"
import { localizePublicPath } from "@/lib/seo/catalog-paths"
import { createClient } from "@/lib/supabase/client"

const interests = [
  { id: "mini4wd", label: "Mini 4WD", catalog: "/catalog" },
  { id: "speedchampions", label: "LEGO Speed Champions", catalog: "/speed-champions/catalog" },
] as const

export function OnboardingScreen({ nextPath }: { nextPath?: string }) {
  const router = useRouter()
  const { locale } = useI18n()
  const it = locale === "it"
  const [finishing, setFinishing] = useState(false)

  async function finish(interest?: (typeof interests)[number]) {
    if (finishing) return
    setFinishing(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.updateUser({
        data: {
          onboarding_completed: true,
          ...(interest && { preferred_vertical: interest.id }),
        },
      })
      if (error) throw error
      router.replace(nextPath ?? (interest ? localizePublicPath(interest.catalog, locale) : "/dashboard"))
      router.refresh()
    } catch {
      setFinishing(false)
      toast.error(it ? "Impossibile salvare. Riprova." : "Couldn’t save. Try again.")
    }
  }

  return (
    <main className="grid min-h-svh place-items-center bg-background px-4 py-8">
      <div className="w-full max-w-sm rounded-2xl border bg-card p-5 shadow-sm sm:p-7" aria-busy={finishing}>
        <BrandMark />
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">
          {it ? "Cosa vuoi esplorare?" : "What would you like to explore?"}
        </h1>
        <div className="mt-5 grid gap-2">
          {interests.map((interest) => (
            <Button key={interest.id} type="button" variant="outline" className="min-h-12 justify-start" disabled={finishing} onClick={() => void finish(interest)}>
              {interest.label}
            </Button>
          ))}
        </div>
        <Button type="button" variant="ghost" className="mt-3 min-h-11 w-full" disabled={finishing} onClick={() => void finish()}>
          {it ? "Salta" : "Skip"}
        </Button>
        {finishing && <p role="status" className="mt-2 text-sm text-muted-foreground">{it ? "Salvataggio…" : "Saving…"}</p>}
      </div>
    </main>
  )
}
