"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { ArrowLeft, Ban, Check, ChevronRight, Loader2, MessageCircle, Send, Unlock, X } from "lucide-react"
import {
  blockCollectorAction,
  getConversationMessagesAction,
  getMyConversationsAction,
  markConversationReadAction,
  respondConversationAction,
  sendMessageAction,
  unblockCollectorAction,
} from "@/lib/actions/messaging"
import { createClient } from "@/lib/supabase/client"
import { useStore } from "@/lib/store"
import { useI18n } from "@/lib/i18n"
import { DealPanel } from "@/components/messaging/deal-panel"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { conversationLink, messagingInboxes, type MessagingUniverse } from "@/lib/messaging-inbox"

type Conversation = Awaited<ReturnType<typeof getMyConversationsAction>>[number]
type ChatMessage = Awaited<ReturnType<typeof getConversationMessagesAction>>[number]


function universeBadge(vertical: Conversation["vertical"]) {
  return (
    <Badge variant="outline" className="shrink-0 px-1.5 py-0 text-[9px] font-bold uppercase tracking-[0.08em]">
      {vertical === "speedchampions" ? "LEGO Speed Champions" : vertical === "hotwheels" ? "Hot Wheels" : "Mini 4WD"}
    </Badge>
  )
}

function releaseHref(conversation: Conversation) {
  return conversation.vertical === "hotwheels"
    ? `/hotwheels/catalog/${conversation.product.id}/releases/${conversation.release.id}`
    : `/catalog/${conversation.product.id}/releases/${conversation.release.id}`
}

function statusBadge(status: Conversation["status"], it: boolean) {
  if (status === "accepted") return <Badge className="bg-brand/15 text-brand">{it ? "Chat aperta" : "Chat open"}</Badge>
  if (status === "declined") return <Badge variant="outline">{it ? "Rifiutata" : "Declined"}</Badge>
  return <Badge variant="secondary">{it ? "In attesa" : "Pending"}</Badge>
}

function messageTime(value: string, locale: "it" | "en") {
  return new Date(value).toLocaleString(locale === "it" ? "it-IT" : "en-GB", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function MessagesScreenV2({ universe = "mini4wd" }: { universe?: MessagingUniverse } = {}) {
  const inboxPath = messagingInboxes[universe]
  const { user } = useStore()
  const { locale, t } = useI18n()
  const it = locale === "it"
  const searchParams = useSearchParams()
  const requestedConversationId = searchParams.get("conversation")
  const [conversations, setConversations] = React.useState<Conversation[]>([])
  const [messageSnapshot, setMessageSnapshot] = React.useState<{ id: string; rows: ChatMessage[] } | null>(null)
  const [failedChatId, setFailedChatId] = React.useState<string | null>(null)
  const activeRequest = React.useRef<{ id: string; sequence: number } | null>(null)
  const lastReturn = React.useRef(0)
  const [loading, setLoading] = React.useState(true)
  const [draft, setDraft] = React.useState("")
  const [busy, setBusy] = React.useState(false)
  const messageViewportRef = React.useRef<HTMLDivElement | null>(null)
  const userId = user?.id
  const selected = conversations.find((conversation) => conversation.id === requestedConversationId) ?? null
  const selectedId = selected?.id
  const messages = messageSnapshot?.id === selectedId ? messageSnapshot?.rows ?? [] : []
  const loadingMessages = selectedId !== messageSnapshot?.id && selectedId !== failedChatId
  const directOfferConversation = selected?.requestMessage.startsWith("Offerta iniziale ·") ?? false

  const refreshConversations = React.useCallback(async () => {
    const rows = await getMyConversationsAction(universe)
    setConversations(rows)
  }, [universe])

  React.useEffect(() => {
    if (!userId) return
    const supabase = createClient()
    // RLS limits these events to the two participants. Refresh the list even
    // when no chat is open, including when the owner accepts a request.
    const refresh = () => void refreshConversations().catch(() => {})
    const channel = supabase
      .channel(`conversation-list:${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "conversations" }, refresh)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "marketplace_offers" }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "marketplace_sales" }, refresh)
      .subscribe((status) => {
        if (status === "SUBSCRIBED") refresh()
      })
    return () => { void supabase.removeChannel(channel) }
  }, [userId, refreshConversations])

  React.useEffect(() => {
    let cancelled = false
    setLoading(true)
    getMyConversationsAction(universe)
      .then((rows) => {
        if (cancelled) return
        setConversations(rows)
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [universe, userId])

  const refreshMessages = React.useCallback(async (conversationId: string) => {
    const request = activeRequest.current
    if (!request || request.id !== conversationId) return false
    const sequence = ++request.sequence
    try {
      const rows = await getConversationMessagesAction(conversationId)
      if (activeRequest.current !== request || sequence !== request.sequence) return false
      setMessageSnapshot({ id: conversationId, rows })
      setFailedChatId(null)
      return true
    } catch {
      if (activeRequest.current === request && sequence === request.sequence) setFailedChatId(conversationId)
      return false
    }
  }, [])

  const markRead = React.useCallback(async (conversationId: string) => {
    try {
      await markConversationReadAction(conversationId)
      window.dispatchEvent(new Event("trackdash:messaging-read"))
      void refreshConversations().catch(() => {})
    } catch {}
  }, [refreshConversations])

  React.useEffect(() => {
    if (!selectedId || selected?.status === "accepted" || document.visibilityState !== "visible") return
    void markRead(selectedId)
  }, [markRead, selectedId, selected?.status])

  React.useEffect(() => {
    const refreshOnReturn = () => {
      if (document.visibilityState !== "visible" || Date.now() - lastReturn.current < 400) return
      lastReturn.current = Date.now()
      void refreshConversations().catch(() => {})
      if (!selectedId) return
      if (selected?.status === "accepted") {
        void refreshMessages(selectedId).then((loaded) => { if (loaded) void markRead(selectedId) })
      } else {
        void markRead(selectedId)
      }
    }
    window.addEventListener("focus", refreshOnReturn)
    document.addEventListener("visibilitychange", refreshOnReturn)
    return () => {
      window.removeEventListener("focus", refreshOnReturn)
      document.removeEventListener("visibilitychange", refreshOnReturn)
    }
  }, [markRead, refreshConversations, refreshMessages, selectedId, selected?.status])

  React.useEffect(() => {
    if (!selectedId || selected?.status !== "accepted") return

    const request = { id: selectedId, sequence: 0 }
    activeRequest.current = request
    const supabase = createClient()
    const refreshVisibleConversation = async () => {
      const loaded = await refreshMessages(selectedId)
      if (loaded && document.visibilityState === "visible") await markRead(selectedId)
    }
    void refreshVisibleConversation()
    const channel = supabase
      .channel(`conversation:${selectedId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${selectedId}` }, () => void refreshVisibleConversation())
      .subscribe((status) => {
        if (status === "SUBSCRIBED") void refreshVisibleConversation()
      })

    return () => {
      if (activeRequest.current === request) activeRequest.current = null
      void supabase.removeChannel(channel)
    }
  }, [selectedId, selected?.status, refreshMessages, markRead])

  React.useEffect(() => {
    if (loadingMessages) return
    const viewport = messageViewportRef.current
    if (viewport) viewport.scrollTop = viewport.scrollHeight
  }, [loadingMessages, messages.length, selectedId])

  function selectConversation(id: string) {
    setDraft("")
    window.history.replaceState(null, "", conversationLink(universe, id))
  }

  function closeConversation() {
    setDraft("")
    window.history.replaceState(null, "", inboxPath)
    void refreshConversations().catch(() => {})
  }

  const submitMessage = React.useCallback(async () => {
    if (!selected || !draft.trim() || busy) return
    setBusy(true)
    try {
      const result = await sendMessageAction(selected.id, draft)
      if (!result.ok) {
        setDraft("")
        await refreshConversations()
        toast.error(
          result.reason === "blocked"
            ? it
              ? "I messaggi sono disattivati perché uno dei due collezionisti ha bloccato l'altro."
              : "Messaging is disabled because one collector has blocked the other."
            : it
              ? "Questa conversazione non è aperta ai messaggi."
              : "This conversation is not open for messages.",
        )
        return
      }
      setDraft("")
      await refreshMessages(selected.id)
      await markRead(selected.id)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : it ? "Impossibile inviare il messaggio" : "Couldn't send message")
    } finally {
      setBusy(false)
    }
  }, [busy, draft, it, markRead, refreshConversations, refreshMessages, selected])

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" /> {it ? "Caricamento messaggi…" : "Loading messages…"}
      </div>
    )
  }

  if (conversations.length === 0) {
    return (
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t("messages.title")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{it ? "Qui trovi chat, offerte e conferme delle compravendite." : "Find chats, offers, and sale confirmations here."}</p>
        </div>
        <Empty className="rounded-xl border border-dashed border-border py-16">
          <EmptyHeader>
            <EmptyMedia variant="icon"><MessageCircle /></EmptyMedia>
            <EmptyTitle>{it ? "Nessuna conversazione" : "No conversations yet"}</EmptyTitle>
            <EmptyDescription>{it ? "Quando fai o ricevi un'offerta, la trattativa comparirà qui." : "When you make or receive an offer, the deal will appear here."}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>
    )
  }

  if (!selected) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t("messages.title")}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{it ? "Seleziona una conversazione per aprire la chat." : "Select a conversation to open the chat."}</p>
        </div>

        <Card className="overflow-hidden py-0">
          <CardHeader className="border-b bg-muted/20 py-4">
            <CardTitle className="text-base">{it ? "Conversazioni" : "Conversations"}</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {conversations.map((conversation, index) => {
              const { messageCount, requestCount, offerCount, followupCount, confirmationCount } = conversation.inboxActivity
              const unreadLabels = [
                messageCount > 0 && (it
                  ? messageCount === 1 ? "1 messaggio non letto" : `${messageCount} messaggi non letti`
                  : messageCount === 1 ? "1 unread message" : `${messageCount} unread messages`),
                requestCount > 0 && (it ? "Nuova richiesta" : "New request"),
              ].filter((label): label is string => typeof label === "string")
              const dealLabels = [
                offerCount > 0 && (it ? "Nuova offerta" : "New offer"),
                followupCount > 0 && (it ? "Promemoria vendita" : "Sale reminder"),
                confirmationCount > 0 && (it ? "Vendita da confermare" : "Confirm sale"),
              ].filter((label): label is string => typeof label === "string")

              const rowBackground = unreadLabels.length > 0
                ? "bg-brand/10 hover:bg-brand/15"
                : dealLabels.length > 0
                  ? "bg-amber-500/15 hover:bg-amber-500/20"
                  : "hover:bg-muted/45"

              return (
                <button
                  type="button"
                  key={conversation.id}
                  onClick={() => selectConversation(conversation.id)}
                  className={`flex w-full items-center gap-3 px-4 py-4 text-left transition-colors ${rowBackground} ${index !== conversations.length - 1 ? "border-b" : ""}`}
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand/10 font-semibold uppercase text-brand">
                    {conversation.otherUsername.slice(0, 1)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-3">
                      <p className="truncate text-[15px] font-semibold">{conversation.otherUsername}</p>
                      {statusBadge(conversation.status, it)}
                    </div>
                    <div className="mt-1 flex min-w-0 items-center gap-2">
                      {universeBadge(conversation.vertical)}
                      <p className="min-w-0 truncate text-sm text-foreground/80">
                        {conversation.release.editionName}{conversation.release.itemNumber ? ` · #${conversation.release.itemNumber}` : ""}
                      </p>
                    </div>
                    {(unreadLabels.length > 0 || dealLabels.length > 0) && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {unreadLabels.map((label) => <Badge key={label} className="bg-brand/15 text-foreground">{label}</Badge>)}
                        {dealLabels.map((label) => <Badge key={label} className="bg-amber-500/20 text-foreground">{label}</Badge>)}
                      </div>
                    )}
                    <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">{conversation.requestMessage}</p>
                  </div>
                  <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
                </button>
              )
            })}
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
      <Card className="overflow-hidden py-0">
        <CardHeader className="border-b bg-muted/20 px-3 py-3 sm:px-4">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="size-10 shrink-0 rounded-full" onClick={closeConversation} aria-label={it ? "Torna alle conversazioni" : "Back to conversations"}>
              <ArrowLeft className="size-5" />
            </Button>
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand/10 font-semibold uppercase text-brand">
              {selected.otherUsername.slice(0, 1)}
            </span>
            <div className="min-w-0 flex-1">
              <CardTitle className="truncate text-base sm:text-lg">{selected.otherUsername}</CardTitle>
              <div className="mt-1 flex min-w-0 items-center gap-2">
                {universeBadge(selected.vertical)}
                {selected.vertical === "speedchampions" ? (
                  <span className="min-w-0 truncate text-xs text-muted-foreground sm:text-sm">{selected.release.editionName} · #{selected.release.itemNumber}</span>
                ) : (
                <Link href={releaseHref(selected)} className="min-w-0 truncate text-xs text-muted-foreground hover:text-brand sm:text-sm">
                  {selected.release.editionName}{selected.release.itemNumber ? ` · #${selected.release.itemNumber}` : ""}
                </Link>
                )}
              </div>
              <div className="mt-1 sm:hidden">{statusBadge(selected.status, it)}</div>
            </div>
            <div className="hidden shrink-0 sm:block">{statusBadge(selected.status, it)}</div>
            {selected.blockedByMe ? (
              <Button size="sm" variant="outline" className="shrink-0 gap-1" disabled={busy} onClick={async () => {
                setBusy(true)
                try {
                  await unblockCollectorAction(selected.otherUserId)
                  await refreshConversations()
                  toast.success(it ? `${selected.otherUsername} sbloccato` : `${selected.otherUsername} unblocked`)
                } catch (error) {
                  toast.error(error instanceof Error ? error.message : it ? "Impossibile sbloccare il collezionista" : "Couldn't unblock collector")
                } finally {
                  setBusy(false)
                }
              }}><Unlock className="size-3.5" /> <span className="hidden sm:inline">{it ? "Sblocca" : "Unblock"}</span></Button>
            ) : (
              <Button size="sm" variant="ghost" className="shrink-0 text-muted-foreground hover:text-destructive" disabled={busy} onClick={async () => {
                if (!window.confirm(it ? `Bloccare ${selected.otherUsername}? Non potrà più inviarti messaggi.` : `Block ${selected.otherUsername}? They will no longer be able to message you.`)) return
                setBusy(true)
                try {
                  await blockCollectorAction(selected.otherUserId)
                  await refreshConversations()
                  toast.success(it ? `${selected.otherUsername} bloccato` : `${selected.otherUsername} blocked`)
                } catch (error) {
                  toast.error(error instanceof Error ? error.message : it ? "Impossibile bloccare il collezionista" : "Couldn't block collector")
                } finally {
                  setBusy(false)
                }
              }}><Ban className="size-4" /><span className="hidden sm:inline">{it ? "Blocca" : "Block"}</span></Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-3 p-3 sm:p-4">
          <div className="sm:hidden">{statusBadge(selected.status, it)}</div>

          {!directOfferConversation ? (
            <div className="rounded-xl border bg-muted/25 px-3 py-2.5">
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{it ? "Messaggio iniziale" : "Initial message"}</p>
              <p className="mt-1 text-sm leading-relaxed">{selected.requestMessage}</p>
            </div>
          ) : null}

          {selected.status === "pending" ? selected.isOwner ? (
            <div className="flex flex-col gap-3 rounded-xl border bg-muted/20 p-4">
              {!selected.offerStillOpen ? (
                <p className="text-sm text-muted-foreground">{it ? "Questo modello non è più aperto a offerte, quindi la richiesta non può essere accettata. Puoi comunque rifiutarla." : "This item is no longer Open to offers, so the pending request cannot be accepted. You can still decline it."}</p>
              ) : selected.blockedByMe || selected.blockedByThem ? (
                <p className="text-sm text-muted-foreground">{it ? "La richiesta non può essere accettata finché i messaggi tra questi collezionisti sono bloccati." : "This request cannot be accepted while messaging is blocked between these collectors."}</p>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <Button className="gap-1" disabled={busy || !selected.canAccept} onClick={async () => {
                  setBusy(true)
                  try {
                    await respondConversationAction(selected.id, "accepted")
                    await refreshConversations()
                    toast.success(it ? "Richiesta accettata — la chat è ora aperta" : "Request accepted — the chat is now open")
                  } catch (error) {
                    toast.error(error instanceof Error ? error.message : it ? "Impossibile accettare la richiesta" : "Couldn't accept request")
                  } finally {
                    setBusy(false)
                  }
                }}><Check className="size-4" /> {it ? "Accetta richiesta" : "Accept request"}</Button>
                <Button variant="outline" className="gap-1" disabled={busy} onClick={async () => {
                  setBusy(true)
                  try {
                    await respondConversationAction(selected.id, "declined")
                    await refreshConversations()
                    toast.success(it ? "Richiesta rifiutata" : "Request declined")
                  } catch (error) {
                    toast.error(error instanceof Error ? error.message : it ? "Impossibile rifiutare la richiesta" : "Couldn't decline request")
                  } finally {
                    setBusy(false)
                  }
                }}><X className="size-4" /> {it ? "Rifiuta" : "Decline"}</Button>
              </div>
            </div>
          ) : (
            <p className="rounded-xl border bg-muted/20 p-4 text-sm text-muted-foreground">{it ? "In attesa che il proprietario accetti o rifiuti la richiesta." : "Waiting for the owner to accept or decline your request."}</p>
          ) : null}

          {selected.status === "declined" ? (
            <p className="rounded-xl border bg-muted/20 p-4 text-sm text-muted-foreground">{it ? "La richiesta è stata rifiutata. Nessuna chat è stata aperta." : "This request was declined. No chat was opened."}</p>
          ) : null}

          {selected.status === "accepted" ? (
            <>
              <section aria-label={it ? "Offerte e compravendita" : "Offers and transaction"} className="rounded-2xl border border-brand/25 bg-brand/[0.055] p-2 shadow-sm sm:p-3">
                <div className="mb-2 flex items-center justify-between gap-2 px-1">
                  <h2 className="text-sm font-semibold text-foreground">{it ? "Offerte e compravendita" : "Offers and transaction"}</h2>
                  <span className="text-[11px] text-muted-foreground">{it ? "Sempre visibili nella conversazione" : "Always visible in this conversation"}</span>
                </div>
                <DealPanel key={selected.id} conversation={selected} locale={it ? "it" : "en"} onActivity={refreshConversations} />
              </section>

              <div ref={messageViewportRef} className="flex min-h-[320px] max-h-[55vh] flex-col gap-3 overflow-y-auto rounded-2xl border bg-muted/15 p-3 sm:p-4">
                {loadingMessages ? (
                  <div className="flex flex-1 items-center justify-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> {it ? "Caricamento conversazione…" : "Loading conversation…"}</div>
                ) : failedChatId === selectedId && messageSnapshot?.id !== selectedId ? (
                  <div className="m-auto space-y-2 text-center text-sm text-muted-foreground">
                    <p role="alert">{it ? "Impossibile caricare la conversazione." : "Couldn't load the conversation."}</p>
                    <Button variant="outline" size="sm" onClick={() => void refreshMessages(selected.id).then((loaded) => { if (loaded) void markRead(selected.id) })}>
                      {it ? "Riprova" : "Try again"}
                    </Button>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="m-auto flex max-w-sm flex-col items-center gap-2 text-center text-muted-foreground">
                    <span className="grid size-11 place-items-center rounded-full bg-background shadow-sm"><MessageCircle className="size-5" /></span>
                    <p className="text-sm font-medium text-foreground">{it ? "La chat è aperta" : "Chat is open"}</p>
                    <p className="text-sm leading-relaxed">{it ? "Scrivetevi qui per accordarvi sui dettagli. Le offerte e le conferme sono già visibili in questa conversazione." : "Use this chat to agree on details. Offers and confirmations are visible in this conversation."}</p>
                  </div>
                ) : messages.map((message) => {
                  const mine = message.senderId === user?.id
                  return (
                    <div key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[84%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[72%] ${mine ? "rounded-br-md bg-brand text-brand-foreground" : "rounded-bl-md border bg-card text-foreground"}`}>
                        <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">{message.body}</p>
                        <p className={`mt-1.5 text-[11px] ${mine ? "text-brand-foreground/70" : "text-muted-foreground"}`}>{messageTime(message.createdAt, it ? "it" : "en")}</p>
                      </div>
                    </div>
                  )
                })}

              </div>

              {selected.blockedByMe || selected.blockedByThem ? (
                <div className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">{it ? "I messaggi sono disattivati perché uno dei collezionisti ha bloccato l'altro. La cronologia resta visibile." : "Messaging is disabled because one collector has blocked the other. Existing conversation history remains visible."}</div>
              ) : (
                <div className="flex items-end gap-2 rounded-2xl border bg-background p-2 shadow-sm">
                  <Textarea
                    value={draft}
                    maxLength={2000}
                    rows={2}
                    className="min-h-12 resize-none border-0 bg-transparent text-[15px] shadow-none focus-visible:ring-0"
                    placeholder={it ? "Scrivi un messaggio…" : "Write a message…"}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !event.shiftKey && draft.trim() && !busy) {
                        event.preventDefault()
                        void submitMessage()
                      }
                    }}
                  />
                  <Button size="icon" className="size-11 shrink-0 rounded-xl" aria-label={it ? "Invia messaggio" : "Send message"} disabled={busy || !draft.trim()} onClick={() => void submitMessage()}>
                    {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                  </Button>
                </div>
              )}
            </>
          ) : null}
        </CardContent>
      </Card>
    </div>
  )
}
