-- Baseera keeps everything in its own schema, so it can live alone or beside other apps.
-- Nobody reads a table directly from the browser: each action is a function, and row rules apply under it.
create schema if not exists baseera;
grant usage on schema baseera to authenticated;

-- How often each person used the AI today. Protects the server's key.
create table baseera.ai_use (
  person uuid not null references auth.users on delete cascade,
  day date not null default current_date,
  n int not null default 0,
  primary key (person, day)
);
alter table baseera.ai_use enable row level security;

create function baseera.take_ai() returns text language plpgsql security definer set search_path = '' as $$
declare used int; everyone bigint;
begin
  if auth.uid() is null or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then return 'signin'; end if;
  select coalesce(sum(n), 0) into everyone from baseera.ai_use where day = current_date;
  if everyone >= 1500 then return 'today'; end if;
  insert into baseera.ai_use as u (person, n) values (auth.uid(), 1)
    on conflict (person, day) do update set n = u.n + 1 returning n into used;
  return case when used > 60 then 'today' else 'ok' end;
end $$;
