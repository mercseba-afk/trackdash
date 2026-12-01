-- Existing collections stay intact. The locks serialize additions per owner
-- and per universe, including collection writes through the marketplace RPC.
create function public.enforce_mini_collection_free_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if (new.user_id, new.release_id) = (old.user_id, old.release_id) then
      return new;
    end if;
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('collection-mini:' || new.user_id::text, 0));
  if not exists (
    select 1 from public.collection_items
    where user_id = new.user_id and release_id = new.release_id
  ) and (
    select count(distinct release_id) from public.collection_items where user_id = new.user_id
  ) >= 25 then
    raise exception using errcode = 'P0001', message = 'collection_limit_reached';
  end if;
  return new;
end;
$$;

create function public.enforce_lego_collection_free_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.list_kind <> 'collection' then
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if (new.user_id, new.list_kind, new.set_number) = (old.user_id, old.list_kind, old.set_number) then
      return new;
    end if;
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('collection-lego:' || new.user_id::text, 0));
  if not exists (
    select 1 from public.lego_personal_list_items
    where user_id = new.user_id and list_kind = 'collection' and set_number = new.set_number
  ) and (
    select count(*) from public.lego_personal_list_items
    where user_id = new.user_id and list_kind = 'collection'
  ) >= 25 then
    raise exception using errcode = 'P0001', message = 'collection_limit_reached';
  end if;
  return new;
end;
$$;

create trigger mini_collection_free_limit
before insert or update of user_id, release_id on public.collection_items
for each row execute function public.enforce_mini_collection_free_limit();

create trigger lego_collection_free_limit
before insert or update of user_id, list_kind, set_number on public.lego_personal_list_items
for each row execute function public.enforce_lego_collection_free_limit();

revoke execute on function public.enforce_mini_collection_free_limit() from public, anon, authenticated;
revoke execute on function public.enforce_lego_collection_free_limit() from public, anon, authenticated;
