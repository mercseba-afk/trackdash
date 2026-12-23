-- Dated ASK fallback only; never included in active offers or collection valuation.
CREATE FUNCTION public.trackdash_read_historical_asks_v1(p_release_ids uuid[] DEFAULT NULL)
RETURNS TABLE(release_id uuid,item_price_eur numeric,shipping_eur numeric,effective_cost_eur numeric,observed_at timestamptz,origin_country text,source_market_region text)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO pg_catalog, public
AS $function$
with eligible as materialized (
select r.id
from public.product_releases r
join public.products p on p.id=r.product_id
join public.categories ca on ca.id=p.category_id
where ca.slug='mini4wd'
and (p_release_ids is null or r.id=any(p_release_ids))
and r.catalog_visibility='public' and p.metadata->>'launch_status'='available' and coalesce(p.metadata->>'catalog_visibility','public')='public'
and not exists (select 1 from public.market_offer_states o where o.release_id=r.id and o.condition='new_complete_unbuilt' and o.availability in ('in_stock','low_stock') and o.item_price_eur>0 and o.last_checked_at between now()-interval '180 days' and now())
)
select distinct on (h.release_id)
 h.release_id,
 h.item_price_eur,
 case when h.cost_basis='delivered' then h.shipping_eur else null end as shipping_eur,
 case when h.cost_basis='delivered' then h.effective_cost_eur else null end as effective_cost_eur,
 h.observed_at,
 case when (c.raw_payload->>'itemLocationCountry') ~ '^[A-Z]{2}$' then c.raw_payload->>'itemLocationCountry' else null end as origin_country,
 ps.market_region as source_market_region
from eligible e
join public.market_offer_history h on h.release_id=e.id
join public.market_candidates c on c.id=h.candidate_id and c.resolved_release_id=h.release_id and c.source_id=h.source_id
join public.price_sources ps on ps.id=h.source_id
where h.condition='new_complete_unbuilt' and h.availability in ('in_stock','low_stock') and h.item_price_eur>0
and h.observed_at >= now()-interval '180 days' and h.observed_at <= now()
and c.decision='accepted' and c.match_confidence in ('exact','strong') and c.is_complete is true and c.is_lot is false and c.condition=h.condition and not c.needs_revalidation
order by h.release_id,h.observed_at desc,h.item_price_eur asc,h.id;
$function$;
REVOKE ALL ON FUNCTION public.trackdash_read_historical_asks_v1(uuid[]) FROM PUBLIC, anon, authenticated, trackdash_app;
GRANT EXECUTE ON FUNCTION public.trackdash_read_historical_asks_v1(uuid[]) TO service_role;
