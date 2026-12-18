-- Opt-in neighborhood discovery. No GPS coordinates, emails, addresses or user UUIDs
-- are returned by the public API. The internal schema is not an exposed Data API schema.
create schema if not exists lumiwild_private;
revoke all on schema lumiwild_private from public, anon, authenticated;
grant usage on schema lumiwild_private to authenticated;
create table lumiwild_private.presence (
 user_id uuid primary key references auth.users(id) on delete cascade,
 pet_id uuid unique not null default gen_random_uuid(),
 cell_lat integer not null check(cell_lat between 0 and 900),
 cell_lon integer not null check(cell_lon between 0 and 1799),
 pet_name text not null check(char_length(pet_name) between 1 and 20),
 pet_kind text not null check(pet_kind in ('moss','ember','aqua')),
 pet_level integer not null check(pet_level between 1 and 1000),
 expires_at timestamptz not null,
 changed_at timestamptz not null default now()
);
create index presence_cell_active on lumiwild_private.presence(cell_lat,cell_lon,expires_at);
create table lumiwild_private.meetups (
 id uuid primary key default gen_random_uuid(),
 sender uuid not null references auth.users(id) on delete cascade,
 receiver uuid not null references auth.users(id) on delete cascade,
 status text not null default 'pending' check(status in ('pending','accepted','declined')),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default now()+interval '5 minutes',
 check(sender<>receiver)
);
create index meetups_sender on lumiwild_private.meetups(sender,created_at);
create index meetups_receiver on lumiwild_private.meetups(receiver,expires_at);
alter table lumiwild_private.presence enable row level security;
alter table lumiwild_private.meetups enable row level security;
revoke all on all tables in schema lumiwild_private from public, anon, authenticated;
-- These restricted, SECURITY DEFINER implementation functions are in a non-exposed schema.
create function lumiwild_private.join_area(a integer,b integer,n text,k text,l integer)
returns void language plpgsql security definer set search_path='' as $$
declare u uuid := auth.uid();
begin
 if u is null then raise exception 'Authentication required'; end if;
 if a is null or b is null or a not between 0 and 900 or b not between 0 and 1799 or n is null or char_length(btrim(n)) not between 1 and 20 or k is null or k not in ('moss','ember','aqua') or l is null or l not between 1 and 1000 then raise exception 'Invalid pet or area'; end if;
 delete from lumiwild_private.meetups where expires_at<now();
 delete from lumiwild_private.presence where expires_at<now();
 if exists(select 1 from lumiwild_private.presence p where p.user_id=u and (p.cell_lat<>a or p.cell_lon<>b) and p.changed_at>now()-interval '1 minute') then raise exception 'Please wait before changing area'; end if;
 insert into lumiwild_private.presence(user_id,cell_lat,cell_lon,pet_name,pet_kind,pet_level,expires_at,changed_at)
 values(u,a,b,btrim(n),k,l,now()+interval '5 minutes',now())
 on conflict(user_id) do update set cell_lat=excluded.cell_lat,cell_lon=excluded.cell_lon,pet_name=excluded.pet_name,pet_kind=excluded.pet_kind,pet_level=excluded.pet_level,expires_at=excluded.expires_at,changed_at=case when presence.cell_lat<>excluded.cell_lat or presence.cell_lon<>excluded.cell_lon then now() else presence.changed_at end;
end $$;
create function lumiwild_private.leave_area() returns void language plpgsql security definer set search_path='' as $$
declare u uuid := auth.uid();
begin
 if u is null then raise exception 'Authentication required'; end if;
 delete from lumiwild_private.meetups where sender=u or receiver=u;
 delete from lumiwild_private.presence where user_id=u;
end $$;
create function lumiwild_private.list_area() returns table(pet_id uuid,pet_name text,pet_kind text,pet_level integer)
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null then raise exception 'Authentication required'; end if;
 return query select p.pet_id,p.pet_name,p.pet_kind,p.pet_level
 from lumiwild_private.presence me join lumiwild_private.presence p on p.cell_lat=me.cell_lat and p.cell_lon=me.cell_lon
 where me.user_id=u and p.user_id<>u and me.expires_at>now() and p.expires_at>now()
 order by p.expires_at desc limit 30;
end $$;
create function lumiwild_private.invite_area(target uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); v uuid; result uuid;
begin
 if u is null then raise exception 'Authentication required'; end if;
 select p.user_id into v from lumiwild_private.presence me join lumiwild_private.presence p on p.cell_lat=me.cell_lat and p.cell_lon=me.cell_lon
 where me.user_id=u and p.pet_id=target and p.user_id<>u and me.expires_at>now() and p.expires_at>now();
 if v is null then raise exception 'Pet no longer available in your area'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(u::text));
 if exists(select 1 from lumiwild_private.meetups m where m.sender=u and m.created_at>now()-interval '30 seconds') then raise exception 'Please wait before inviting again'; end if;
 if exists(select 1 from lumiwild_private.meetups m where m.expires_at>now() and m.status in ('pending','accepted') and ((m.sender=u and m.receiver=v) or (m.sender=v and m.receiver=u))) then raise exception 'Invitation already exists'; end if;
 insert into lumiwild_private.meetups(sender,receiver) values(u,v) returning id into result;
 return result;
end $$;
create function lumiwild_private.respond_area(invite_id uuid,accepted boolean) returns void language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null then raise exception 'Authentication required'; end if;
 update lumiwild_private.meetups m set status=case when accepted then 'accepted' else 'declined' end
 where m.id=invite_id and m.receiver=u and m.status='pending' and m.expires_at>now()
 and exists(select 1 from lumiwild_private.presence me join lumiwild_private.presence p on p.cell_lat=me.cell_lat and p.cell_lon=me.cell_lon where me.user_id=u and p.user_id=m.sender and me.expires_at>now() and p.expires_at>now());
 if not found then raise exception 'Invitation expired or unavailable'; end if;
end $$;
create function lumiwild_private.list_meetups() returns table(id uuid,pet_name text,pet_kind text,pet_level integer,status text,incoming boolean)
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null then raise exception 'Authentication required'; end if;
 return query select m.id,p.pet_name,p.pet_kind,p.pet_level,m.status,m.receiver=u
 from lumiwild_private.meetups m
 join lumiwild_private.presence me on me.user_id=u
 join lumiwild_private.presence p on p.user_id=case when m.sender=u then m.receiver else m.sender end and p.cell_lat=me.cell_lat and p.cell_lon=me.cell_lon
 where (m.sender=u or m.receiver=u) and m.expires_at>now() and me.expires_at>now() and p.expires_at>now()
 order by m.created_at desc limit 30;
end $$;
revoke all on all functions in schema lumiwild_private from public, anon, authenticated;
grant execute on all functions in schema lumiwild_private to authenticated;
-- Public entrypoints are SECURITY INVOKER, with authenticated-only EXECUTE.
create function public.lumiwild_join_area(a integer,b integer,n text,k text,l integer) returns void language sql security invoker set search_path='' as $$select lumiwild_private.join_area(a,b,n,k,l)$$;
create function public.lumiwild_leave_area() returns void language sql security invoker set search_path='' as $$select lumiwild_private.leave_area()$$;
create function public.lumiwild_list_area() returns table(pet_id uuid,pet_name text,pet_kind text,pet_level integer) language sql security invoker set search_path='' as $$select * from lumiwild_private.list_area()$$;
create function public.lumiwild_invite_area(target uuid) returns uuid language sql security invoker set search_path='' as $$select lumiwild_private.invite_area(target)$$;
create function public.lumiwild_respond_area(invite_id uuid,accepted boolean) returns void language sql security invoker set search_path='' as $$select lumiwild_private.respond_area(invite_id,accepted)$$;
create function public.lumiwild_list_meetups() returns table(id uuid,pet_name text,pet_kind text,pet_level integer,status text,incoming boolean) language sql security invoker set search_path='' as $$select * from lumiwild_private.list_meetups()$$;
revoke all on function public.lumiwild_join_area(integer,integer,text,text,integer),public.lumiwild_leave_area(),public.lumiwild_list_area(),public.lumiwild_invite_area(uuid),public.lumiwild_respond_area(uuid,boolean),public.lumiwild_list_meetups() from public, anon, authenticated;
grant execute on function public.lumiwild_join_area(integer,integer,text,text,integer),public.lumiwild_leave_area(),public.lumiwild_list_area(),public.lumiwild_invite_area(uuid),public.lumiwild_respond_area(uuid,boolean),public.lumiwild_list_meetups() to authenticated;
