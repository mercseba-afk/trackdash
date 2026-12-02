import { readFileSync, statSync } from "node:fs"
import { pathToFileURL } from "node:url"
import { diagnoseScanResponse } from "./ebay-market-watch-diagnostics.mjs"
import { summarizeCronWorker } from "../lib/market/automation/cron-outcome.ts"

function canContinueAfterRetailFailure(body, diagnostic) {
  if (diagnostic.httpStatus !== 500 || diagnostic.curlExit !== 0) return false
  let payload
  try {
    payload = JSON.parse(body)
  } catch {
    return false
  }
  if (payload?.catchupVersion !== 1 || payload.ok !== false
    || payload.status !== "partial" || payload.partial !== true) return false

  const { exactPages, ebayActive, recompute } = payload.lanes ?? {}
  const validate = (lane) => summarizeCronWorker({ status: "fulfilled", value: lane?.summary })
  const retail = validate(exactPages)
  const ebay = validate(ebayActive)
  const recomputed = validate(recompute)
  return exactPages?.ok === false && exactPages.error === "WORKER_JOBS_FAILED"
    && exactPages.status === retail.status && retail.error === "WORKER_JOBS_FAILED"
    && ebayActive?.ok === true && ebayActive.status === "success"
    && ebay.status === "success" && ebay.summary.succeeded === 1
    && recompute?.ok === true && recompute.status === recomputed.status && recomputed.ok
}

// Follow-ups are NEW queue claims, never retries. The DB claim RPC owns the
// atomic 24-attempt Rome-day allowance, including failures and abandoned claims.
export async function continueCatchup(initialBody, {
  token, url, maxCalls, scheduled = false, fetchImpl = fetch, now = Date.now,
  initialHttpStatus = 200, initialCurlExit = 0, reportInitial = false,
  emit = (value) => console.log(JSON.stringify(value)),
} = {}) {
  const ceiling = scheduled ? 8 : 4
  const limit = Math.max(1, Math.min(ceiling, Math.floor(Number(maxCalls) || ceiling)))
  let body = initialBody
  const deadline = now() + 180_000
  let calls = 1
  const initial = diagnoseScanResponse({ httpStatus: initialHttpStatus, curlExit: initialCurlExit, body })
  if (reportInitial) emit(initial)
  if (!initial.ok && !canContinueAfterRetailFailure(body, initial)) {
    throw new Error("CATCHUP_INVALID_INITIAL_RESULT")
  }
  while (calls < limit) {
    const payload = JSON.parse(body)
    if (payload.catchupVersion !== 1) throw new Error("CATCHUP_PROTOCOL_NOT_DEPLOYED")
    const attempted = payload.lanes?.ebayActive?.summary?.attempted ?? payload.result?.attempted
    if (!Number.isSafeInteger(attempted) || attempted < 0 || attempted > 1) throw new Error("CATCHUP_INVALID_EBAY_COUNT")
    if (attempted === 0 || deadline - now() < 75_000) break
    const target = new URL(url)
    if (target.origin !== "https://trackdash.it" || target.pathname !== "/api/cron/ebay-scan") throw new Error("CATCHUP_INVALID_TARGET")
    target.search = "?lane=ebay"
    let response
    try {
      response = await fetchImpl(target, {
        headers: { authorization: `Bearer ${token}`, accept: "application/json" },
        redirect: "error", signal: AbortSignal.timeout(75_000),
      })
      body = await response.text()
      if (body.length > 1_048_576) throw new Error("OVERSIZED_RESPONSE")
    } catch {
      emit({ ok: false, reason: "CATCHUP_TRANSPORT_ERROR", call: calls + 1 })
      throw new Error("CATCHUP_TRANSPORT_ERROR")
    }
    calls++
    const result = diagnoseScanResponse({ httpStatus: response.status, body })
    emit({ ...result, call: calls })
    if (!result.ok) throw new Error("CATCHUP_SCAN_FAILED")
  }
  return calls
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const bodyPath = process.argv[2]
    let body = ""
    try {
      if (statSync(bodyPath).size <= 1_048_576) body = readFileSync(bodyPath, "utf8")
    } catch { /* A transport error may leave no response file. */ }
    await continueCatchup(body, {
      token: process.env.TRACKDASH_SCAN_TOKEN,
      url: process.env.SCAN_URL,
      maxCalls: process.env.TRACKDASH_SCAN_MAX_CALLS,
      scheduled: process.env.GITHUB_EVENT_NAME === "schedule",
      initialHttpStatus: process.argv[3],
      initialCurlExit: process.argv[4],
      reportInitial: true,
    })
    // Keep retail failures visible in Actions even if the eBay follow-ups succeed.
    if (Number(process.argv[3] ?? 200) !== 200) process.exitCode = 1
  } catch {
    // Never echo exceptions, response bodies, URLs, tokens or seller details.
    console.error("CATCHUP_STOPPED")
    process.exitCode = 1
  }
}
