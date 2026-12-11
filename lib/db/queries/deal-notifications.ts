import "server-only"

import { sql } from "drizzle-orm"
import { db as defaultDb } from "../index"
import type { Database } from "../types"
import { messagingProductScope, type MessagingScope } from "./messaging-scope"

export async function getUnreadDealsByConversation(
  userId: string,
  dbClient: Database = defaultDb,
  scope: MessagingScope = "existing",
) {
  const rows = await dbClient.execute<{
    conversation_id: string
    offer_count: number
    followup_count: number
    confirmation_count: number
  }>(sql`
    with pending_incoming_offers as (
      select c.id as conversation_id, 'offer' as kind
      from public.marketplace_offers o
      join public.conversations c on c.id = o.conversation_id
      left join public.conversation_reads cr
        on cr.conversation_id = c.id and cr.user_id = ${userId}::uuid
      where (c.owner_id = ${userId}::uuid or c.requester_id = ${userId}::uuid)
        and ${messagingProductScope(sql`c.product_id`, scope)}
        and c.status = 'accepted'
        and o.creator_id <> ${userId}::uuid
        and o.status = 'pending'
        and o.created_at > coalesce(cr.last_read_at, '-infinity'::timestamptz)
    ),
    due_seller_followups as (
      select c.id as conversation_id, 'followup' as kind
      from public.marketplace_offers o
      join public.conversations c on c.id = o.conversation_id
      where c.owner_id = ${userId}::uuid
        and ${messagingProductScope(sql`c.product_id`, scope)}
        and o.status = 'accepted'
        and o.deal_status = 'open'
        and o.followup_due_at is not null
        and o.followup_due_at <= now()
    ),
    pending_buyer_confirmations as (
      select c.id as conversation_id, 'confirmation' as kind
      from public.marketplace_sales s
      join public.conversations c on c.id = s.conversation_id
      where s.buyer_id = ${userId}::uuid
        and ${messagingProductScope(sql`c.product_id`, scope)}
        and s.status = 'pending_confirmation'
    )
    select conversation_id,
      count(*) filter (where kind = 'offer')::int as offer_count,
      count(*) filter (where kind = 'followup')::int as followup_count,
      count(*) filter (where kind = 'confirmation')::int as confirmation_count
    from (
      select * from pending_incoming_offers
      union all
      select * from due_seller_followups
      union all
      select * from pending_buyer_confirmations
    ) as events
    group by conversation_id
  `)
  return rows.map((row) => ({
    conversationId: row.conversation_id,
    offerCount: Number(row.offer_count),
    followupCount: Number(row.followup_count),
    confirmationCount: Number(row.confirmation_count),
  }))
}

export async function getUnreadDealNotificationCount(
  userId: string,
  dbClient: Database = defaultDb,
  scope: MessagingScope = "existing",
) {
  const rows = await getUnreadDealsByConversation(userId, dbClient, scope)
  return rows.reduce((count, row) => count + row.offerCount + row.followupCount + row.confirmationCount, 0)
}
