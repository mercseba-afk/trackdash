create function public.trackdash_context_counts_v1()
returns table ("releaseId" uuid, "evidenceCount" integer)
language sql stable security invoker set search_path = ''
as $counts$
    with evidence as (
      select ids.release_id
      from public.market_candidates c
      cross join lateral unnest(case when c.resolved_release_id is not null
        then array[c.resolved_release_id] else c.possible_release_ids end) ids(release_id)
      where c.decision = 'accepted' and c.match_confidence in ('exact', 'strong')
      union all
      select release_id from public.market_aggregate_observations
      where attribution_status in ('release_exact', 'release_matched')
    )
    select release_id as "releaseId", count(*)::int as "evidenceCount"
    from evidence where release_id is not null
    group by release_id
$counts$;

revoke all on function public.trackdash_context_counts_v1() from public, anon, authenticated;
grant execute on function public.trackdash_context_counts_v1() to service_role;
