import "server-only"

import { COLLECTION_LIMIT_ERROR } from "@/lib/collection-limit"

function isCollectionLimitError(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  if (error.message === COLLECTION_LIMIT_ERROR) return true
  return isCollectionLimitError(error.cause)
}

export async function handleCollectionLimit<T>(operation: Promise<T>) {
  try {
    return await operation
  } catch (error) {
    if (!isCollectionLimitError(error)) throw error
    return { error: COLLECTION_LIMIT_ERROR } as const
  }
}
