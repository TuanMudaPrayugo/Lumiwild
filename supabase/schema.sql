create table public.lumiwild_saves (
  user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  state jsonb not null check (jsonb_typeof(state) = 'object' and octet_length(state::text) <= 131072 and state->>'schema' = '1'),
  revision bigint not null default 1 check (revision > 0),
  updated_at timestamptz not null default now()
);
alter table public.lumiwild_saves enable row level security;
revoke all on public.lumiwild_saves from anon, authenticated;
grant select, insert, update on public.lumiwild_saves to authenticated;
create policy "Read own save" on public.lumiwild_saves for select to authenticated using ((select auth.uid()) = user_id);
create policy "Create own save" on public.lumiwild_saves for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Update own save" on public.lumiwild_saves for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create function public.lumiwild_save_touch() returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if new.revision != old.revision + 1 then raise exception 'Invalid save revision'; end if;
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function public.lumiwild_save_touch() from public, anon, authenticated;
create trigger lumiwild_save_touch before update on public.lumiwild_saves for each row execute function public.lumiwild_save_touch();

