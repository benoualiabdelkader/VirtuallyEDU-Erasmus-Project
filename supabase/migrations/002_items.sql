-- What a person saves. One row for each thing, so two devices can change different things without a clash.
create sequence baseera.clock;
create table baseera.items (
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null check (kind in ('entry', 'practice')),
  id text not null check (length(id) between 1 and 80),
  data jsonb check (data is null or pg_column_size(data) <= 60000), -- null: deleted, kept so other devices hear of it
  at bigint not null,
  born bigint not null default nextval('baseera.clock'),
  primary key (owner, kind, id)
);
create index items_news on baseera.items (owner, at);
alter table baseera.items enable row level security;
create policy "only the owner reads" on baseera.items for select to authenticated using (owner = auth.uid());
grant select on baseera.items to authenticated; -- writing goes through sync(), which counts

-- Saves what changed here, and returns what changed elsewhere since `since`.
create function baseera.sync(since bigint, changes jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare news jsonb; now_at bigint;
begin
  if auth.uid() is null then raise exception 'signin'; end if;
  if jsonb_typeof(changes) <> 'array' or jsonb_array_length(changes) > 200 then raise exception 'too_many'; end if;
  perform pg_advisory_xact_lock(hashtextextended('baseera' || auth.uid()::text, 0));
  select coalesce(jsonb_agg(jsonb_build_object('kind', i.kind, 'id', i.id, 'data', i.data) order by i.born), '[]') into news
    from baseera.items i where i.owner = auth.uid() and i.at > since
    and not exists (select 1 from jsonb_array_elements(changes) c where c ->> 'kind' = i.kind and c ->> 'id' = i.id);
  insert into baseera.items (owner, kind, id, data, at)
    select distinct on (c ->> 'kind', c ->> 'id') auth.uid(), c ->> 'kind', c ->> 'id', nullif(c -> 'data', 'null'), nextval('baseera.clock') from jsonb_array_elements(changes) c
    on conflict (owner, kind, id) do update set data = excluded.data, at = excluded.at;
  if (select count(*) from baseera.items where owner = auth.uid() and data is not null) > 1000 then raise exception 'full'; end if;
  select coalesce(max(at), 0) into now_at from baseera.items where owner = auth.uid();
  return jsonb_build_object('at', now_at, 'items', news);
end $$;

-- Deletes everything this app knows about the person.
create function baseera.erase() returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'signin'; end if;
  delete from baseera.items where owner = auth.uid();
end $$;

-- Functions are closed unless named here.
revoke execute on all functions in schema baseera from public, anon;
grant execute on all functions in schema baseera to authenticated;
