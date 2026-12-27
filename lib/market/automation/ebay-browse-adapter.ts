export type EbayMarketplaceId = "EBAY_IT" | "EBAY_DE" | "EBAY_FR" | "EBAY_ES" | "EBAY_GB" | "EBAY_US" | "EBAY_NL" | "EBAY_BE" | "EBAY_AT" | "EBAY_IE" | "EBAY_PL"

export interface EbayReleaseSearchInput {
  itemNumber: string
  editionName: string
  releaseYear: number | null
  itemNumberIsShared: boolean
}

export interface EbayBrowseListing {
  itemId: string
  title: string
  itemWebUrl: string | null
  price: number
  currency: string
  shipping: number | null
  condition: string | null
  conditionId: string | null
  seller: string | null
  marketplace: EbayMarketplaceId
  itemEndDate: string | null
  itemLocationCountry: string | null
  shippingEstimateCountry: string | null
}

export interface EbayBrowseSearchOptions {
  deliveryCountry?: string
  deliveryPostalCode?: string
  fixedPriceOnly?: boolean
}

export interface EbayListingDecision {
  decision: "accepted" | "needs_review" | "rejected"
  reasonCodes: string[]
}

export interface EbayLocalizedAspect {
  name: string
  value: string
}

export interface EbayBrowseItemDetails {
  itemId: string
  legacyItemId: string | null
  title: string
  gtin: string | null
  brand: string | null
  mpn: string | null
  localizedAspects: EbayLocalizedAspect[]
}

export interface Mini4wdSharedReleaseIdentity {
  jan: string | null
  janIsUnique: boolean
  siblingJans: string[]
}

const NON_GENUINE_TERMS = [
  "replica",
  "knockoff",
  "knock off",
  "bootleg",
  "counterfeit",
  "fake",
  "clone",
]

const PART_ONLY_TERMS = [
  "body only",
  "body set",
  "clear body",
  "spare body",
  "parts only",
  "replacement part",
  "sticker",
  "stickers",
  "decal",
  "decals",
  "chassis only",
  "motor only",
  "wheel set",
  "tire set",
  "tyre set",
]

function explicitMultiItemTitle(title: string): boolean {
  const normalized = normalizeText(title)
  return (
    /\b(?:lot|pack)\s+(?:of\s+)?(?:2|3|4|5|6|7|8|9|10)\b/.test(normalized) ||
    /\b(?:2|3|4|5|6|7|8|9|10)\s+(?:pcs?|pieces?|units?|kits?)\b/.test(normalized) ||
    /\b(?:2|3|4|5|6|7|8|9|10)\s*x\s+(?:tamiya|mini|kit)\b/.test(normalized) ||
    /\bx\s*(?:2|3|4|5|6|7|8|9|10)\b/i.test(title) ||
    /\bpair\s+of\b/.test(normalized)
  )
}

function ambiguousBundleTitle(title: string): boolean {
  return /\bbundle\b/.test(normalizeText(title))
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

function containsToken(title: string, token: string): boolean {
  return new RegExp(`(^|[^0-9])${token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^0-9]|$)`, "i").test(title)
}

// Match evidence must use the database's canonical evidence vocabulary.
export function ebayCandidateIdentityEvidence(title: string, itemNumber: string, reasonCodes: string[]): string[] {
  const evidence: string[] = []
  if (itemNumber && containsToken(title, itemNumber)) evidence.push("item_number_exact")
  if (reasonCodes.includes("JAN_ITEM_DETAILS_EXACT")) {
    evidence.push("verified_endpoint_match")
    if (reasonCodes.includes("TITLE_CODE_ABSENT_VERIFIED_JAN")) evidence.push("edition_name_exact")
  }
  if (reasonCodes.includes("AVANTE_STANDARD_ALIAS_EXACT")) evidence.push("edition_name_exact","verified_endpoint_match")
  if (reasonCodes.includes("MAIN_ORIGINAL_EDITION_EXACT")) evidence.push("edition_name_exact","release_year_stated","verified_endpoint_match")
  return evidence
}

// Only reviewed, published main vintage Releases qualify for generation-aware
// matching without a unique JAN. Shared item numbers alone remain ambiguous.
const mainOriginalProfiles = [
  ["18014",1988,"Avante Jr.","Avante Jr"],
  ["18506",1989,"Avante Jr. Black Special (1989 Original)","Avante Jr Black Special"],
  ["18012",1988,"Dash-1 Emperor — 1988 Original (Oshika Type 1)","Dash 1 Emperor"],
  ["18025",1990,"Dash-1 Emperor — 1990 Original (Type 3)","Dash 1 Emperor"],
  ["18019",1989,"Dash-3 Shooting Star — 1989 Original (Ondawara Type 3)","Dash 3 Shooting Star"],
  ["18038",1992,"Proto Emperor ZX (1992 Original)","Proto Emperor ZX"],
  ["18017",1989,"Rising Bird — 1989 Original (Japan / Type 3)","Rising Bird"],
  ["18007",1987,"Super Dragon Jr. — 1987 Standard / Later Production","Super Dragon Jr"],
  ["18008",1987,"Thunder Dragon Jr. — 1987 Original (Oshika 5-digit No.18008)","Thunder Dragon Jr"],
  ["18009",1988,"Thunder Shot Jr. — 1988 Original","Thunder Shot Jr"],
] as const

function mainOriginalProfile(input: EbayReleaseSearchInput) {
  return input.itemNumberIsShared ? mainOriginalProfiles.find(([code,year,name]) =>
    code === input.itemNumber && year === input.releaseYear && name === input.editionName) : undefined
}

function originalTitleMatches(title: string, input: EbayReleaseSearchInput): boolean {
  const profile = mainOriginalProfile(input)
  if (!profile || !containsToken(title, profile[0]) || !containsToken(title, String(profile[1]))) return false
  const normalized = normalizeText(title)
  const years = title.match(/\b(?:19|20)\d{2}\b/g) ?? []
  if (years.some(year => year !== String(profile[1]))) return false
  if ((title.match(/\b\d{5}\b/g) ?? []).some(code => code !== profile[0])) return false
  if (/\b(?:reissue|reproduction|reprint|rerelease|re release|reissued|replica|memorial|premium|anniversary|commemorative|custom|modified|promotional|mrc|lightning racers|shonen jump|tkc|nuremberg|re edition|re editioned|reproduction|built|assembled|used|parts|body only|box only|empty box|junk|lot)\b/.test(normalized)) return false
  if (profile[0] !== "18506" && /\b(?:black special|special edition|limited edition)\b/.test(normalized)) return false
  if (profile[0] === "18008" && containsToken(title,"2908")) return false
  if (profile[0] === "18007" && containsToken(title,"2907")) return false
  const model = normalizeText(profile[3]).replace(/^dash \d /, "").replace(/\bjr\b/g, "").trim()
  return model.split(" ").every(token => new RegExp(`\\b${token}\\b`).test(normalized))
}

export function canTryMainOriginalEdition(
  initial: EbayListingDecision,
  listing: Pick<EbayBrowseListing,"title"|"condition"|"conditionId"|"itemEndDate">,
  input: EbayReleaseSearchInput,
): boolean {
  return initial.decision === "needs_review"
    && initial.reasonCodes.includes("SHARED_ITEM_NUMBER_REQUIRES_RELEASE_REVIEW")
    && listing.conditionId === "1000" && originalTitleMatches(listing.title,input)
}

export function refineMainOriginalEdition(
  initial: EbayListingDecision,
  listing: Pick<EbayBrowseListing,"title"|"condition"|"conditionId"|"itemEndDate">,
  input: EbayReleaseSearchInput,
  details: EbayBrowseItemDetails,
  now = new Date(),
  identity?: Mini4wdSharedReleaseIdentity,
): EbayListingDecision {
  if (!canTryMainOriginalEdition(initial,listing,input) || normalizeText(details.brand ?? "") !== "tamiya") return initial
  if (!details.title || !originalTitleMatches(details.title,input) ||
      !canTryMainOriginalEdition(classifyEbayActiveListing({...listing,title:details.title},input,now),{...listing,title:details.title},input)) return initial
  const mpn = normalizeIdentifier(details.mpn ?? "")
  if (mpn && /^\d+$/.test(mpn) && mpn !== input.itemNumber && mpn !== input.itemNumber+"000") return initial
  if (identity?.siblingJans.some(jan => jan !== identity.jan && structuredValuesContain(structuredIdentityValues(details), jan))) return initial
  const manufacturingYears = details.localizedAspects.filter(aspect => /^(year manufactured|year of manufacture|manufacturing year|manufacture year)$/.test(normalizeText(aspect.name)))
  if (manufacturingYears.some(aspect => aspect.value.trim() !== String(input.releaseYear))) return initial
  const generationMarker = /\b(?:original|vintage|oshika|ondawara)\b/
  if (!manufacturingYears.length && !(generationMarker.test(normalizeText(listing.title)) && generationMarker.test(normalizeText(details.title)))) return initial
  return {decision:"accepted",reasonCodes:["MAIN_ORIGINAL_EDITION_EXACT"]}
}

// Canonical standard 18614 includes ordinary production waves; these are
// verified non-primary JAN aliases, not evidence of manufacture in 2006.
// The 2023 football-club editions share the ITEM but are distinct Releases.
const avanteStandardJans = ["4950344064212", "4950344186143"] as const

function avanteStandardTitle(title: string, input: EbayReleaseSearchInput): boolean {
  const name = normalizeText(title)
  return input.itemNumberIsShared && input.itemNumber === "18614"
    && input.releaseYear === 2006 && input.editionName === "Avante Mk.II"
    && /\bavante\s+mk\s*(?:ii|2)\b/.test(name)
    && !/\b(?:gamba|cerezo|osaka|j league|soccer|football|anniversary|special|limited|black|white|clear|pink|body|parts|spare|lot|bundle|used|built|assembled|custom|modified|empty|box only|reissue|replica)\b/.test(name)
    && !(title.match(/\b\d{5}\b/g) ?? []).some(code => code !== "18614")
    && !/\b2023\b/.test(name)
}

export function canTryAvanteStandardAlias(
  initial: EbayListingDecision,
  listing: Pick<EbayBrowseListing,"title"|"condition"|"conditionId"|"itemEndDate">,
  input: EbayReleaseSearchInput,
  now = new Date(),
): boolean {
  return initial.decision === "needs_review"
    && initial.reasonCodes.includes("SHARED_ITEM_NUMBER_REQUIRES_RELEASE_REVIEW")
    && listing.conditionId === "1000" && avanteStandardTitle(listing.title,input)
    && classifyEbayActiveListing(listing,input,now).reasonCodes.includes("SHARED_ITEM_NUMBER_REQUIRES_RELEASE_REVIEW")
}

export function refineAvanteStandardAlias(
  initial: EbayListingDecision,
  listing: Pick<EbayBrowseListing,"title"|"condition"|"conditionId"|"itemEndDate">,
  input: EbayReleaseSearchInput,
  details: EbayBrowseItemDetails,
  now = new Date(),
): EbayListingDecision {
  if (!canTryAvanteStandardAlias(initial,listing,input,now)
    || normalizeText(details.brand ?? "") !== "tamiya"
    || !avanteStandardJans.some(jan => details.gtin?.trim() === jan)
    || !canTryAvanteStandardAlias(classifyEbayActiveListing({...listing,title:details.title},input,now),{...listing,title:details.title},input,now)) return initial
  const mpn = normalizeIdentifier(details.mpn ?? "")
  if (mpn && mpn !== "18614" && mpn !== "18614000") return initial
  if (details.localizedAspects.some(aspect =>
    /\b(?:gamba|cerezo|osaka|j league|soccer|football|anniversary|special edition)\b/.test(normalizeText(aspect.value))
    || (/^(ean|jan|gtin|upc|barcode)$/.test(normalizeText(aspect.name))
      && /^\d{12,14}$/.test(aspect.value.trim()) && !avanteStandardJans.some(jan => jan === aspect.value.trim()))
  )) return initial
  return {decision:"accepted",reasonCodes:["AVANTE_STANDARD_ALIAS_EXACT"]}
}

export function buildEbayBrowseQuery(input: EbayReleaseSearchInput): string {
  const original = mainOriginalProfile(input)
  if (original) return `Tamiya ${original[0]} ${original[3]} ${original[1]}`
  // Item number is the strongest universal key. Edition name is included to
  // improve eBay relevance, but matching remains fail-closed after retrieval.
  const edition = input.editionName
    .replace(/[—–]/g, " ")
    .replace(/\([^)]*\)/g, " ")
    .replace(/\b(tamiya|mini\s*4wd|jr\.?|chassis)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
  return `Tamiya ${input.itemNumber}${edition ? ` ${edition}` : ""}`.trim()
}

export function classifyEbayActiveListing(
  listing: Pick<EbayBrowseListing, "title" | "condition" | "conditionId" | "itemEndDate">,
  release: EbayReleaseSearchInput,
  now = new Date(),
): EbayListingDecision {
  const reasons: string[] = []
  const normalized = normalizeText(listing.title)

  if (!containsToken(listing.title, release.itemNumber)) {
    return { decision: "rejected", reasonCodes: ["ITEM_NUMBER_NOT_IN_TITLE"] }
  }

  // Counterfeit/replica listings can deliberately include a genuine Tamiya
  // item number in the title. Reject explicit non-genuine wording before any
  // exact-number match is allowed to become market evidence.
  const padded = ` ${normalized} `
  if (
    NON_GENUINE_TERMS.some((term) => padded.includes(` ${term} `)) ||
    /(^|\s)ko($|\s)/.test(normalized)
  ) {
    return { decision: "rejected", reasonCodes: ["NON_GENUINE_REPLICA"] }
  }

  if (PART_ONLY_TERMS.some((term) => normalized.includes(term))) {
    return { decision: "rejected", reasonCodes: ["PART_OR_BODY_ONLY"] }
  }

  if (explicitMultiItemTitle(listing.title)) {
    return { decision: "rejected", reasonCodes: ["MULTI_ITEM_NOT_COMPARABLE"] }
  }

  if (ambiguousBundleTitle(listing.title)) {
    return { decision: "needs_review", reasonCodes: ["BUNDLE_QUANTITY_REQUIRES_REVIEW"] }
  }

  // eBay's human-readable condition is localized (for example "Neuf"), so it
  // must never be used as the authoritative NEW test. Condition ID 1000 is the
  // stable structured value for New across marketplaces. Browse requests are
  // also filtered to conditionIds:{1000}; this check protects callers that do
  // receive a structured ID without re-interpreting localized display text.
  if (listing.conditionId != null && listing.conditionId !== "1000") {
    return { decision: "rejected", reasonCodes: ["NOT_NEW_CONDITION"] }
  }

  if (listing.itemEndDate) {
    const end = Date.parse(listing.itemEndDate)
    if (Number.isFinite(end) && end <= now.getTime()) {
      return { decision: "rejected", reasonCodes: ["LISTING_ENDED"] }
    }
  }

  // Same item number can identify multiple commercial Releases (e.g. 18038
  // Original/Reissue or 18074 standard/Sanfrecce). Until explicit edition
  // discriminators are configured, never auto-assign these listings.
  if (release.itemNumberIsShared) {
    reasons.push("SHARED_ITEM_NUMBER_REQUIRES_RELEASE_REVIEW")
    return { decision: "needs_review", reasonCodes: reasons }
  }

  return { decision: "accepted", reasonCodes: reasons }
}

function normalizeIdentifier(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "")
}

function structuredIdentityValues(details: EbayBrowseItemDetails): string[] {
  return [
    details.gtin,
    details.mpn,
    ...details.localizedAspects.map((aspect) => aspect.value),
  ].flatMap((value) => value?.trim() ? [value] : [])
}

function structuredValuesContain(values: string[], identifier: string): boolean {
  const target = normalizeIdentifier(identifier)
  return Boolean(target) && values.some((value) => normalizeIdentifier(value).includes(target))
}

export function refineMini4wdSharedItemListingWithItemDetails(
  initial: EbayListingDecision,
  details: EbayBrowseItemDetails,
  identity: Mini4wdSharedReleaseIdentity,
): EbayListingDecision {
  if (initial.decision !== "needs_review") return initial
  if (!initial.reasonCodes.includes("SHARED_ITEM_NUMBER_REQUIRES_RELEASE_REVIEW")) return initial

  const jan = identity.jan?.trim() || null
  if (!jan || !identity.janIsUnique) {
    return initial
  }

  const values = structuredIdentityValues(details)
  for (const siblingJan of identity.siblingJans) {
    if (siblingJan !== jan && structuredValuesContain(values, siblingJan)) {
      return {
        decision: "rejected",
        reasonCodes: ["SIBLING_JAN_ITEM_DETAILS"],
      }
    }
  }

  if (structuredValuesContain(values, jan)) {
    return {
      decision: "accepted",
      reasonCodes: ["JAN_ITEM_DETAILS_EXACT"],
    }
  }

  return {
    decision: "needs_review",
    reasonCodes: [
      "SHARED_ITEM_NUMBER_REQUIRES_RELEASE_REVIEW",
      "JAN_NOT_CONFIRMED_ITEM_DETAILS",
    ],
  }
}

// Missing code in the listing title is not proof of a different Release.
// Only try the detail lookup for a uniquely barcoded edition whose name
// also agrees with the listing; never relax the condition or lot guards.
export function canTryMini4wdUniqueJanFallback(
  initial: EbayListingDecision,
  listing: Pick<EbayBrowseListing, "title" | "condition" | "conditionId" | "itemEndDate">,
  release: EbayReleaseSearchInput,
  identity: Mini4wdSharedReleaseIdentity,
  now = new Date(),
): boolean {
  if (initial.decision !== "rejected" || !initial.reasonCodes.includes("ITEM_NUMBER_NOT_IN_TITLE")) return false
  if (release.itemNumberIsShared || !identity.janIsUnique || !identity.jan || !/^\d{13}$/.test(identity.jan)) return false
  if (listing.conditionId !== "1000") return false
  // Do not override a different five-digit Item Number in the title.
  if (/\b\d{5}\b/.test(listing.title)) return false
  const ignored = new Set(["tamiya", "mini", "4wd", "jr", "chassis", "edition", "kit", "model", "limited"])
  const tokens = normalizeText(release.editionName).split(" ").filter(t => t && !ignored.has(t) && !/^\d+$/.test(t))
  const titleTokens = new Set(normalizeText(listing.title).split(" "))
  if (tokens.length < 2 || !tokens.every(t => titleTokens.has(t))) return false
  // Run every existing safety guard. The appended code is only a local
  // check; it is never persisted as title evidence.
  return classifyEbayActiveListing({ ...listing, title: listing.title + " " + release.itemNumber }, release, now).decision === "accepted"
}

export function refineMini4wdUniqueJanFallback(
  initial: EbayListingDecision,
  listing: Pick<EbayBrowseListing, "title" | "condition" | "conditionId" | "itemEndDate">,
  release: EbayReleaseSearchInput,
  identity: Mini4wdSharedReleaseIdentity,
  details: EbayBrowseItemDetails,
  now = new Date(),
): EbayListingDecision {
  if (!canTryMini4wdUniqueJanFallback(initial, listing, release, identity, now)) return initial
  // The GTIN field itself must match exactly; free-text mentions are not proof.
  if (details.gtin?.trim() !== identity.jan || normalizeText(details.brand ?? "") !== "tamiya") return initial
  const mpn = normalizeIdentifier(details.mpn ?? "")
  if (mpn && mpn !== release.itemNumber && mpn !== release.itemNumber + "000") return initial
  const detailTitle = details.title || listing.title
  if ((detailTitle.match(/\b\d{5}\b/g) ?? []).some(code => code !== release.itemNumber)) return initial
  if (!canTryMini4wdUniqueJanFallback(initial, { ...listing, title: detailTitle }, release, identity, now) &&
      classifyEbayActiveListing({ ...listing, title: detailTitle }, release, now).decision !== "accepted") return initial
  return { decision: "accepted", reasonCodes: ["JAN_ITEM_DETAILS_EXACT", "TITLE_CODE_ABSENT_VERIFIED_JAN"] }
}

interface EbayTokenResponse {
  access_token: string
  expires_in: number
}

interface EbayItemRow {
  itemId?: string
  legacyItemId?: string
  title?: string
  itemWebUrl?: string
  price?: { value?: string; currency?: string }
  shippingOptions?: Array<{
    shippingCost?: { value?: string; currency?: string }
    shipToLocationUsedForEstimate?: { country?: string; postalCode?: string }
  }>
  condition?: string
  conditionId?: string
  seller?: { username?: string }
  itemEndDate?: string
  listingMarketplaceId?: string
  gtin?: string
  brand?: string
  mpn?: string
  localizedAspects?: Array<{ name?: string; value?: string }>
  itemLocation?: { country?: string }
}

interface EbaySearchResponse {
  itemSummaries?: EbayItemRow[]
}

export type EbayEnvironment = "sandbox" | "production"

export function ebayEnvironment(): EbayEnvironment {
  const value = process.env.EBAY_ENV ?? "sandbox"
  if (value !== "sandbox" && value !== "production") throw new Error("EBAY_ENV_INVALID")
  return value
}

export function ebayMarketWritesAllowed(): boolean {
  // Targeted/manual execution remains behind the explicit emergency write gate.
  return ebayEnvironment() === "production" && process.env.EBAY_MARKET_WRITES_ENABLED === "true"
}

export function ebayScheduledMarketWritesAllowed(): boolean {
  // Scheduled automation is now a released Production path. It is still guarded
  // by CRON_SECRET, source policy adapter_status=ready and enabled scan-queue jobs.
  // Sandbox can never persist market evidence.
  return ebayEnvironment() === "production"
}

function apiOrigin(environment: EbayEnvironment): string {
  return environment === "sandbox" ? "https://api.sandbox.ebay.com" : "https://api.ebay.com"
}

let cachedToken: { value: string; expiresAt: number; environment: EbayEnvironment; clientId: string; clientSecret: string } | null = null

export function ebayBrowseConfigured(): boolean {
  return Boolean(process.env.EBAY_CLIENT_ID && process.env.EBAY_CLIENT_SECRET)
}

async function getApplicationToken(environment: EbayEnvironment): Promise<string> {
  const clientId = process.env.EBAY_CLIENT_ID
  const clientSecret = process.env.EBAY_CLIENT_SECRET
  if (!clientId || !clientSecret) throw new Error("EBAY_BROWSE_CREDENTIALS_NOT_CONFIGURED")
  // Recognizable eBay keyset markers provide an extra guard against a wrong environment.
  if ((environment === "production" && /-SBX-/i.test(clientId)) ||
      (environment === "sandbox" && /-PRD-/i.test(clientId))) {
    throw new Error("EBAY_CREDENTIAL_ENV_MISMATCH")
  }
  if (cachedToken && cachedToken.environment === environment && cachedToken.clientId === clientId &&
      cachedToken.clientSecret === clientSecret && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.value

  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64")
  const body = new URLSearchParams({
    grant_type: "client_credentials",
    scope: "https://api.ebay.com/oauth/api_scope",
  })
  const response = await fetch(`${apiOrigin(environment)}/identity/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(12_000),
  }).catch(() => { throw new Error("EBAY_OAUTH_NETWORK_ERROR") })
  if (!response.ok) throw new Error(`EBAY_OAUTH_HTTP_${response.status}`)
  const json = await response.json().catch(() => { throw new Error("EBAY_OAUTH_INVALID_RESPONSE") }) as EbayTokenResponse
  if (typeof json.access_token !== "string" || !json.access_token || !Number.isFinite(json.expires_in) || json.expires_in <= 0) throw new Error("EBAY_OAUTH_INVALID_RESPONSE")
  cachedToken = {
    environment,
    clientId,
    clientSecret,
    value: json.access_token,
    expiresAt: Date.now() + json.expires_in * 1000,
  }
  return cachedToken.value
}

function toNumber(value: string | undefined, allowZero = false): number | null {
  const parsed = value == null || value.trim() === "" ? NaN : Number(value)
  return Number.isFinite(parsed) && (allowZero ? parsed >= 0 : parsed > 0) ? parsed : null
}

function toBrowseListing(row: EbayItemRow, marketplace: EbayMarketplaceId, itemIdOverride?: string): EbayBrowseListing | null {
  const price = toNumber(row.price?.value)
  const currency = row.price?.currency?.toUpperCase()
  const itemId = itemIdOverride ?? row.itemId
  if (!itemId || !row.title || price == null || !currency) return null
  const shippingCost = row.shippingOptions?.[0]?.shippingCost
  const shipping = shippingCost?.currency?.toUpperCase() === currency ? toNumber(shippingCost.value, true) : null
  return {
    itemId,
    title: row.title,
    itemWebUrl: row.itemWebUrl ?? null,
    price,
    currency,
    shipping,
    condition: row.condition ?? null,
    conditionId: row.conditionId ?? null,
    seller: row.seller?.username ?? null,
    marketplace,
    itemEndDate: row.itemEndDate ?? null,
    itemLocationCountry: row.itemLocation?.country?.toUpperCase() ?? null,
    shippingEstimateCountry: row.shippingOptions?.[0]?.shipToLocationUsedForEstimate?.country?.toUpperCase() ?? null,
  }
}


export async function fetchEbayActiveListingByLegacyId(
  legacyItemId: string,
  marketplace: EbayMarketplaceId = "EBAY_IT",
): Promise<EbayBrowseListing | null> {
  if (!/^\d{9,15}$/.test(legacyItemId)) throw new Error("EBAY_LEGACY_ITEM_ID_INVALID")
  const environment = ebayEnvironment()
  const token = await getApplicationToken(environment)
  const params = new URLSearchParams({ legacy_item_id: legacyItemId })
  const response = await fetch(`${apiOrigin(environment)}/buy/browse/v1/item/get_item_by_legacy_id?${params}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      "X-EBAY-C-MARKETPLACE-ID": marketplace,
      Accept: "application/json",
    },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(15_000),
  }).catch(() => { throw new Error("EBAY_BROWSE_LEGACY_NETWORK_ERROR") })
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`EBAY_BROWSE_LEGACY_HTTP_${response.status}`)
  const row = await response.json().catch(() => { throw new Error("EBAY_BROWSE_LEGACY_INVALID_RESPONSE") }) as EbayItemRow
  if (row.conditionId == null) throw new Error("EBAY_BROWSE_LEGACY_CONDITION_MISSING")
  return toBrowseListing(row, marketplace, legacyItemId)
}


export async function fetchEbayActiveItemDetails(
  itemId: string,
  marketplace: EbayMarketplaceId,
): Promise<EbayBrowseItemDetails | null> {
  if (!itemId.trim()) throw new Error("EBAY_ITEM_ID_INVALID")
  const environment = ebayEnvironment()
  const token = await getApplicationToken(environment)
  const encodedItemId = encodeURIComponent(itemId)
  const response = await fetch(`${apiOrigin(environment)}/buy/browse/v1/item/${encodedItemId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      "X-EBAY-C-MARKETPLACE-ID": marketplace,
      Accept: "application/json",
    },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(15_000),
  }).catch(() => { throw new Error("EBAY_BROWSE_ITEM_NETWORK_ERROR") })
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`EBAY_BROWSE_ITEM_HTTP_${response.status}`)
  const row = await response.json().catch(() => { throw new Error("EBAY_BROWSE_ITEM_INVALID_RESPONSE") }) as EbayItemRow
  if (!row.itemId || !row.title) throw new Error("EBAY_BROWSE_ITEM_INVALID_RESPONSE")

  const localizedAspects = (row.localizedAspects ?? []).flatMap((aspect) => {
    const name = aspect.name?.trim()
    const value = aspect.value?.trim()
    return name && value ? [{ name, value }] : []
  })

  return {
    itemId: row.itemId,
    legacyItemId: row.legacyItemId ?? null,
    title: row.title,
    gtin: row.gtin?.trim() || null,
    brand: row.brand?.trim() || null,
    mpn: row.mpn?.trim() || null,
    localizedAspects,
  }
}

export async function searchEbayActiveListingsByQuery(
  query: string,
  marketplace: EbayMarketplaceId,
  limit = 50,
  options: EbayBrowseSearchOptions = {},
): Promise<EbayBrowseListing[]> {
  const environment = ebayEnvironment()
  const token = await getApplicationToken(environment)
  const filters = ["conditionIds:{1000}"]
  if (options.fixedPriceOnly) filters.push("buyingOptions:{FIXED_PRICE}")
  const deliveryCountry = options.deliveryCountry?.trim().toUpperCase()
  const deliveryPostalCode = options.deliveryPostalCode?.trim()
  if (deliveryCountry) filters.push(`deliveryCountry:${deliveryCountry}`)
  if (deliveryCountry && deliveryPostalCode) filters.push(`deliveryPostalCode:${deliveryPostalCode}`)

  const params = new URLSearchParams({
    q: query.trim(),
    limit: String(Math.max(1, Math.min(limit, 100))),
    filter: filters.join(","),
  })

  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    "X-EBAY-C-MARKETPLACE-ID": marketplace,
    Accept: "application/json",
  }
  if (deliveryCountry && deliveryPostalCode) {
    headers["X-EBAY-C-ENDUSERCTX"] = `contextualLocation=${encodeURIComponent(`country=${deliveryCountry},zip=${deliveryPostalCode}`)}`
  }

  const response = await fetch(`${apiOrigin(environment)}/buy/browse/v1/item_summary/search?${params}`, {
    headers,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(15_000),
  }).catch(() => { throw new Error("EBAY_BROWSE_NETWORK_ERROR") })
  if (!response.ok) throw new Error(`EBAY_BROWSE_HTTP_${response.status}`)
  const json = await response.json().catch(() => { throw new Error("EBAY_BROWSE_INVALID_RESPONSE") }) as EbaySearchResponse

  const results: EbayBrowseListing[] = []
  for (const row of json.itemSummaries ?? []) {
    const listing = toBrowseListing(row, marketplace)
    if (listing) results.push(listing)
  }
  return results
}

export async function searchEbayActiveListings(
  input: EbayReleaseSearchInput,
  marketplace: EbayMarketplaceId,
  limit = 50,
  options: EbayBrowseSearchOptions = {},
): Promise<EbayBrowseListing[]> {
  return searchEbayActiveListingsByQuery(buildEbayBrowseQuery(input), marketplace, limit, options)
}

function dedupeIdentity(itemId: string): string {
  const match = /^v1\|(\d+)\|0$/.exec(itemId)
  return match?.[1] ?? itemId
}

export function dedupeEbayListings(rows: EbayBrowseListing[]): EbayBrowseListing[] {
  const byId = new Map<string, EbayBrowseListing>()
  for (const row of rows) {
    const identity = dedupeIdentity(row.itemId)
    if (!byId.has(identity)) byId.set(identity, row)
  }
  return [...byId.values()]
}
