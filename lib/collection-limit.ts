export const FREE_COLLECTION_LIMIT = 25
export const COLLECTION_LIMIT_ERROR = "collection_limit_reached"

export function collectionLimitMessage(it: boolean) {
  return it
    ? `Hai raggiunto il limite Free di ${FREE_COLLECTION_LIMIT} release in questo catalogo. TrackDash Pro è in arrivo.`
    : `You've reached the Free limit of ${FREE_COLLECTION_LIMIT} releases in this catalog. TrackDash Pro is coming soon.`
}
