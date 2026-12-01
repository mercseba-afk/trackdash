// Editorial pilot. These stable Product/Release IDs are reserved for the
// database import; the preview never writes to shared collection/market tables.
import data from "./pilot-data.json"
import { localizePublicPath, type PublicLocale } from "@/lib/seo/catalog-paths"

export type LegoStatus = "available" | "retiring_soon" | "retired" | "unknown"
export interface SpeedChampionsSet {
  setNumber: string
  productId: string
  releaseId: string
  name: string
  year: number
  carBrand: string
  carCount: number
  pieces: number
  series: string
  status: LegoStatus
  statusCheckedAt: string
  sourceUrl: string
  yearSourceUrl: string
  boxImage: string
  boxImageKind: "box_front" | "box_with_model"
  modelImage: string
}

function validateEntry(row: (typeof data)[number]): SpeedChampionsSet {
  if (!["available", "retiring_soon", "retired", "unknown"].includes(row.status))
    throw new Error(`Invalid LEGO status: ${row.setNumber}`)
  if (!["box_front", "box_with_model"].includes(row.boxImageKind))
    throw new Error(`Invalid LEGO image: ${row.setNumber}`)
  return row as SpeedChampionsSet
}

export const speedChampionsSets: readonly SpeedChampionsSet[] = data.map(validateEntry)
export const legoStatusLabels: Record<LegoStatus, string> = {
  available: "A catalogo LEGO",
  retiring_soon: "Ritiro annunciato",
  retired: "Fuori catalogo LEGO",
  unknown: "Stato da verificare",
}

export const legoStatusDescriptions: Record<LegoStatus, string> = {
  available: "Il set è ancora nel catalogo ufficiale LEGO alla data dell’ultima verifica.",
  retiring_soon: "LEGO segnala che il set sta per essere ritirato. Non è una nuova uscita e la data esatta può non essere nota.",
  retired: "LEGO ha ritirato il set dal proprio catalogo. Può ancora essere disponibile nei negozi o tra collezionisti.",
  unknown: "Lo stato nel catalogo ufficiale deve ancora essere verificato.",
}

const englishSetNames: Partial<Record<string, string>> = {
  "76920": "Ford Mustang Dark Horse Sports Car",
  "76922": "BMW M4 GT3 & BMW M Hybrid V8 Race Cars",
  "76934": "Ferrari F40 Supercar",
  "76924": "Mercedes-AMG G 63 & Mercedes-AMG SL 63",
  "77242": "Ferrari SF-24 F1® Race Car",
  "77247": "KICK Sauber F1® Team C44 Race Car",
  "77239": "Porsche 911 GT3 RS Super Car",
  "77255": "Lightning McQueen",
  "77256": "DeLorean Time Machine from Back to the Future",
  "77262": "Ken Block’s ’65 Ford Mustang Hoonicorn V1",
}

export function speedChampionsSetName(set: SpeedChampionsSet, locale: PublicLocale) {
  return locale === "en" ? englishSetNames[set.setNumber] ?? set.name : set.name
}

const setDescriptions: Partial<Record<string, Record<PublicLocale, string>>> = {
  "77253": {
    it: "La Bugatti Vision GT riprende la concept car creata per Gran Turismo, con carrozzeria blu, griglia a ferro di cavallo e grande ala posteriore.",
    en: "The Bugatti Vision GT recreates the Gran Turismo concept car with blue bodywork, a horseshoe grille and a large rear wing.",
  },
  "77257": {
    it: "La McLaren W1 arancione riprende le forme della supercar e include una minifigure di pilota.",
    en: "The orange McLaren W1 recreates the shape of the supercar and includes a driver minifigure.",
  },
  "77244": {
    it: "La Mercedes-AMG F1 W15 riprende la monoposto della stagione 2024, con livrea Mercedes-AMG PETRONAS, pneumatici posteriori più larghi e una minifigure di pilota.",
    en: "The Mercedes-AMG F1 W15 recreates the team’s 2024 Formula 1 car with Mercedes-AMG PETRONAS livery, wider rear tyres and a driver minifigure.",
  },
  "77254": {
    it: "La Ferrari SF90 XX Stradale riprende la carrozzeria bassa, la grande ala posteriore e i dettagli della supercar di Maranello. Il set include un pilota con tuta Ferrari e casco.",
    en: "The Ferrari SF90 XX Stradale captures the low bodywork, large rear wing and details of the Maranello supercar. The set includes a driver in a Ferrari racing suit and helmet.",
  },
  "77255": {
    it: "Saetta McQueen porta la livrea rossa Rust-eze e il numero 95 di Cars nella serie Speed Champions. LEGO ha realizzato il set per il ventesimo anniversario del film Disney Pixar.",
    en: "Lightning McQueen brings the red Rust-eze livery and number 95 from Cars to Speed Champions. LEGO made the set for the twentieth anniversary of the Disney Pixar film.",
  },
  "77256": {
    it: "La DeLorean si può montare come nei primi due film di Ritorno al futuro, con il parafulmine del primo o il Mr. Fusion e le ruote in posizione di volo del secondo. La confezione include Marty McFly e Doc Brown.",
    en: "Build the DeLorean as it appears in either of the first two Back to the Future films, with the lightning rod from the first or Mr. Fusion and the wheels in flight position from the second. Marty McFly and Doc Brown are included.",
  },
  "77260": {
    it: "La Toyota Supra MK4 arancione del primo Fast & Furious riprende la grafica Nuclear Gladiator, l’alettone posteriore e i cerchi cromati. Nella scatola c’è anche la minifigure di Brian O’Conner.",
    en: "The orange Toyota Supra MK4 from the first Fast & Furious film features the Nuclear Gladiator graphics, a rear wing and chrome wheels. The box also includes a Brian O’Conner minifigure.",
  },
  "77262": {
    it: "La Mustang del 1965 di Ken Block in versione Hoonicorn V1, con livrea nera, cerchi dorati e i dettagli dell’auto da drifting. La confezione include la minifigure di Ken Block.",
    en: "Ken Block’s 1965 Mustang in its Hoonicorn V1 form, with black livery, gold wheels and the details of the drift car. A Ken Block minifigure comes with the set.",
  },
  "77263": {
    it: "La BMW M3 E30 rende omaggio alla prima M3 per il suo quarantesimo anniversario. La configurazione da corsa si riconosce dalla livrea BMW M, dai fari gialli e dai cerchi dorati.",
    en: "The BMW M3 E30 pays tribute to the original M3 on its 40th anniversary. The race build features BMW M livery, yellow headlights and gold wheels.",
  },
}

export function speedChampionsSetDescription(setNumber: string, locale: PublicLocale) {
  return setDescriptions[setNumber]?.[locale]
}

export const speedChampionsCatalogPath = "/speed-champions/catalog"

export function speedChampionsPath(setNumber: string, locale: PublicLocale = "it"): string {
  return localizePublicPath(`${speedChampionsCatalogPath}/${encodeURIComponent(setNumber)}`, locale)
}

export function setImagePath(setNumber: string, view: "box" | "model"): string {
  return `/speed-champions/images/${encodeURIComponent(setNumber)}-${view}.jpg`
}

export interface LegoCatalogFilters {
  query?: string
  brand?: string
  year?: string
  status?: string
  format?: string
  sort?: string
}

export function filterSpeedChampions(
  sets: readonly SpeedChampionsSet[],
  filters: LegoCatalogFilters,
  locale: PublicLocale = "it",
): SpeedChampionsSet[] {
  const tokens = (filters.query ?? "").trim().toLocaleLowerCase("it").split(/\s+/).filter(Boolean)
  return sets
    .filter((set) => {
      const haystack = `${set.setNumber} ${speedChampionsSetName(set, locale)} ${set.name} ${set.carBrand} ${set.series}`.toLocaleLowerCase("it")
      return (
        tokens.every((token) => haystack.includes(token)) &&
        (!filters.brand || set.carBrand === filters.brand) &&
        (!filters.year || String(set.year) === filters.year) &&
        (!filters.status || set.status === filters.status) &&
        (!filters.format || String(set.carCount) === filters.format)
      )
    })
    .sort((a, b) =>
      filters.sort === "name"
        ? speedChampionsSetName(a, locale).localeCompare(speedChampionsSetName(b, locale), locale)
        : filters.sort === "oldest"
          ? a.year - b.year || a.setNumber.localeCompare(b.setNumber)
          : b.year - a.year || b.setNumber.localeCompare(a.setNumber),
    )
}
