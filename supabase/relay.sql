-- Additive v3 migration. Private, server-authoritative relay game.
create table lumiwild_private.relay_sessions (
 id uuid primary key default gen_random_uuid(),
 a_user uuid not null references auth.users(id) on delete cascade,
 b_user uuid references auth.users(id) on delete cascade,
 invite_id uuid references lumiwild_private.meetups(id) on delete set null,
 created_at timestamptz not null default clock_timestamp(),
 expires_at timestamptz not null default clock_timestamp()+interval '150 seconds',
 last_move timestamptz not null default clock_timestamp()-interval '1 second',
 step integer not null default 0 check(step between 0 and 11),
 score integer not null default 0 check(score between 0 and 8),
 mistakes integer not null default 0 check(mistakes between 0 and 3),
 left_rune integer not null check(left_rune between 1 and 5),
 right_rune integer not null check(right_rune between 1 and 5),
 won boolean not null default false,
 check(b_user is null or a_user<>b_user)
);
create index relay_a_recent on lumiwild_private.relay_sessions(a_user,created_at desc);
create index relay_b_recent on lumiwild_private.relay_sessions(b_user,created_at desc);
create table lumiwild_private.relay_awards (
 session_id uuid not null references lumiwild_private.relay_sessions(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 stars integer not null check(stars in (10,15)),
 awarded_at timestamptz not null default clock_timestamp(),
 primary key(session_id,user_id)
);
create index relay_awards_user on lumiwild_private.relay_awards(user_id);
alter table lumiwild_private.relay_sessions enable row level security;
alter table lumiwild_private.relay_awards enable row level security;
revoke all on lumiwild_private.relay_sessions,lumiwild_private.relay_awards from public,anon,authenticated;
-- Explicit restrictive policies: private access only via checked server functions.
create policy relay_sessions_no_direct on lumiwild_private.relay_sessions for all to authenticated using(false) with check(false);
create policy relay_awards_no_direct on lumiwild_private.relay_awards for all to authenticated using(false) with check(false);
create function lumiwild_private.relay_partner_valid(s lumiwild_private.relay_sessions) returns boolean
language sql security invoker set search_path='' as $$
 select s.b_user is null or exists(
 select 1 from lumiwild_private.meetups m
 join lumiwild_private.presence p on p.user_id=s.a_user
 join lumiwild_private.presence q on q.user_id=s.b_user and q.cell_lat=p.cell_lat and q.cell_lon=p.cell_lon
 where m.id=s.invite_id and m.status='accepted' and m.expires_at>clock_timestamp()
 and p.expires_at>clock_timestamp() and q.expires_at>clock_timestamp()
 and ((m.sender=s.a_user and m.receiver=s.b_user) or (m.sender=s.b_user and m.receiver=s.a_user))
 ) $$;
create function lumiwild_private.relay_view(session_id uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); s lumiwild_private.relay_sessions; total bigint; active boolean;
begin
 if u is null then raise exception 'Authentication required';end if;
 select coalesce(sum(a.stars),0) into total from lumiwild_private.relay_awards a where a.user_id=u;
 select r.* into s from lumiwild_private.relay_sessions r where (r.a_user=u or r.b_user=u) and (session_id is null or r.id=session_id) order by r.created_at desc limit 1;
 if s.id is null then return jsonb_build_object('stars',total,'session',null);end if;
 active:=not s.won and s.mistakes<3 and s.expires_at>clock_timestamp() and lumiwild_private.relay_partner_valid(s);
 return jsonb_build_object('stars',total,'session',jsonb_build_object('id',s.id,'step',s.step,'score',s.score,'mistakes',s.mistakes,'left',s.left_rune,'right',s.right_rune,'coop',s.b_user is not null,'myTurn',s.b_user is null or (s.step%2=0 and s.a_user=u) or (s.step%2=1 and s.b_user=u),'active',active,'won',s.won,'expiresAt',s.expires_at,'seconds',greatest(0,ceil(extract(epoch from s.expires_at-clock_timestamp()))),'reward',case when s.won then case when s.b_user is null then 10 else 15 end else 0 end));
end $$;
create function lumiwild_private.relay_start(invite uuid default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); v uuid; chosen uuid; s lumiwild_private.relay_sessions;
begin
 if u is null then raise exception 'Authentication required';end if;
 -- Serialize starts (not gameplay) to prevent concurrent room creation.
 perform pg_catalog.pg_advisory_xact_lock(42098273);
 if invite is not null then
  select case when m.sender=u then m.receiver else m.sender end into v from lumiwild_private.meetups m
  join lumiwild_private.presence p on p.user_id=u
  join lumiwild_private.presence q on q.user_id=case when m.sender=u then m.receiver else m.sender end and q.cell_lat=p.cell_lat and q.cell_lon=p.cell_lon
  where m.id=invite and (m.sender=u or m.receiver=u) and m.status='accepted' and m.expires_at>clock_timestamp() and p.expires_at>clock_timestamp() and q.expires_at>clock_timestamp();
  if v is null then raise exception 'Undangan tidak aktif';end if;
 end if;
 select r.* into s from lumiwild_private.relay_sessions r where (r.a_user=u or r.b_user=u) and not r.won and r.mistakes<3 and r.expires_at>clock_timestamp() and lumiwild_private.relay_partner_valid(r) order by r.created_at desc limit 1;
 if s.id is not null then
  if invite is not null and s.invite_id is distinct from invite then raise exception 'Selesaikan ronde aktif terlebih dahulu';end if;
  return lumiwild_private.relay_view(s.id);
 end if;
 if v is not null and exists(select 1 from lumiwild_private.relay_sessions r where (r.a_user=v or r.b_user=v) and not r.won and r.mistakes<3 and r.expires_at>clock_timestamp() and lumiwild_private.relay_partner_valid(r)) then raise exception 'Teman sedang bermain ronde lain';end if;
 if (select count(*) from lumiwild_private.relay_sessions r where (r.a_user=u or r.b_user=u) and r.created_at>clock_timestamp()-interval '1 hour')>=10 then raise exception 'Batas 10 ronde per jam tercapai';end if;
 if v is not null and (select count(*) from lumiwild_private.relay_sessions r where (r.a_user=v or r.b_user=v) and r.created_at>clock_timestamp()-interval '1 hour')>=10 then raise exception 'Teman telah mencapai batas ronde';end if;
 insert into lumiwild_private.relay_sessions(a_user,b_user,invite_id,left_rune,right_rune) values(u,v,invite,1+floor(random()*5)::int,1+floor(random()*5)::int) returning id into chosen;
 return lumiwild_private.relay_view(chosen);
end $$;
create function lumiwild_private.relay_move(session_id uuid,turn_step integer,answer integer) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); s lumiwild_private.relay_sessions; correct boolean;
begin
 if u is null then raise exception 'Authentication required';end if;
 if answer is null or answer not between 2 and 10 then raise exception 'Pilihan tidak valid';end if;
 select r.* into s from lumiwild_private.relay_sessions r where r.id=session_id and (r.a_user=u or r.b_user=u) for update;
 if s.id is null then raise exception 'Ronde tidak tersedia';end if;
 if s.won or s.mistakes>=3 or s.expires_at<=clock_timestamp() or not lumiwild_private.relay_partner_valid(s) then return lumiwild_private.relay_view(s.id);end if;
 if turn_step is distinct from s.step then return lumiwild_private.relay_view(s.id);end if;
 if s.b_user is not null and not ((s.step%2=0 and s.a_user=u) or (s.step%2=1 and s.b_user=u)) then raise exception 'Belum giliran Anda';end if;
 if s.last_move>clock_timestamp()-interval '0.7 seconds' then return lumiwild_private.relay_view(s.id);end if;
 correct:=answer=s.left_rune+s.right_rune;
 update lumiwild_private.relay_sessions r set step=r.step+1,score=r.score+case when correct then 1 else 0 end,mistakes=r.mistakes+case when correct then 0 else 1 end,won=r.score+case when correct then 1 else 0 end=8,left_rune=1+floor(random()*5)::int,right_rune=1+floor(random()*5)::int,last_move=clock_timestamp() where r.id=s.id returning * into s;
 if s.won then
  insert into lumiwild_private.relay_awards(session_id,user_id,stars) values(s.id,s.a_user,case when s.b_user is null then 10 else 15 end) on conflict do nothing;
  if s.b_user is not null then insert into lumiwild_private.relay_awards(session_id,user_id,stars) values(s.id,s.b_user,15) on conflict do nothing;end if;
 end if;
 return lumiwild_private.relay_view(s.id);
end $$;
revoke all on function lumiwild_private.relay_partner_valid(lumiwild_private.relay_sessions),lumiwild_private.relay_view(uuid),lumiwild_private.relay_start(uuid),lumiwild_private.relay_move(uuid,integer,integer) from public,anon,authenticated;
grant execute on function lumiwild_private.relay_view(uuid),lumiwild_private.relay_start(uuid),lumiwild_private.relay_move(uuid,integer,integer) to authenticated;
create function public.lumiwild_relay_state(session_id uuid default null) returns jsonb language sql security invoker set search_path='' as $$select lumiwild_private.relay_view(session_id)$$;
create function public.lumiwild_relay_start(invite uuid default null) returns jsonb language sql security invoker set search_path='' as $$select lumiwild_private.relay_start(invite)$$;
create function public.lumiwild_relay_move(session_id uuid,turn_step integer,answer integer) returns jsonb language sql security invoker set search_path='' as $$select lumiwild_private.relay_move(session_id,turn_step,answer)$$;
revoke all on function public.lumiwild_relay_state(uuid),public.lumiwild_relay_start(uuid),public.lumiwild_relay_move(uuid,integer,integer) from public,anon,authenticated;
grant execute on function public.lumiwild_relay_state(uuid),public.lumiwild_relay_start(uuid),public.lumiwild_relay_move(uuid,integer,integer) to authenticated;
