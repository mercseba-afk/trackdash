"use client"

import { CatalogSelector } from "@/components/racing-studio/catalog-selector"

export type CollectibleUiVertical = "mini4wd" | "hotwheels" | "speedchampions"

export function CollectibleVerticalSwitch({ active: _active }: { active: CollectibleUiVertical }) {
  return <CatalogSelector className="app-catalog-selector min-w-0 [&_.racing-chip]:gap-1.5 [&_.racing-chip]:px-2 min-[380px]:[&_.racing-chip]:px-3 [&_.racing-chip>svg]:shrink-0" />
}
