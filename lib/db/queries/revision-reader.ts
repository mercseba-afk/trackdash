// One slot per server process. A token must match on every hit and on
// both sides of a fill. Never retain a failed read or serve on token errors.
export function revisionReader<T>(
  revision: () => Promise<string | null | undefined>,
  read: () => Promise<T>,
) {
  let slot: { token: string; value: T; until: number } | undefined
  return async (): Promise<T> => {
    const before = await revision().catch(() => null)
    if (before && slot?.token === before && Date.now() < slot.until) {
      return structuredClone(slot.value)
    }
    const value = await read()
    if (before && before === await revision().catch(() => null)) {
      slot = { token: before, value: structuredClone(value), until: Date.now() + 900_000 }
    }
    return value
  }
}
