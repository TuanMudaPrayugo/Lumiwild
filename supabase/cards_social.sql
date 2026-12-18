-- Two-player card tables and opt-in friendships. Run after nearby.sql.
create table lumiwild_private.card_profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 code text unique not null default upper(substr(replace(gen_random_uuid()::text,'-',''),1,10)),
 pet_name text not null check (char_length(pet_name) between 1 and 20)
);
create table lumiwild_private.friend_requests (
 sender uuid references auth.users(id) on delete cascade,
 receiver uuid references auth.users(id) on delete cascade,
 status text not null check(status in ('pending','accepted','declined')),
 created_at timestamptz not null default now(),
 primary key(sender,receiver), check(sender<>receiver)
);
create table lumiwild_private.card_tables (
 id uuid primary key default gen_random_uuid(),
 game text not null check(game in ('uno','domino')),
 host uuid not null references auth.users(id) on delete cascade,
 guest uuid references auth.users(id) on delete cascade,
 invited uuid references auth.users(id) on delete cascade,
 status text not null check(status in ('waiting','active','finished','closed')),
 state jsonb not null,
 version integer not null default 0,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check(guest is null or guest<>host)
);
create index card_tables_lobby on lumiwild_private.card_tables(game,status,created_at);
alter table lumiwild_private.card_profiles enable row level security;
alter table lumiwild_private.friend_requests enable row level security;
alter table lumiwild_private.card_tables enable row level security;
revoke all on lumiwild_private.card_profiles,lumiwild_private.friend_requests,lumiwild_private.card_tables from public,anon,authenticated;

create function lumiwild_private.card_init(g text) returns jsonb language plpgsql set search_path='' as $$
declare d jsonb; h jsonb; c text; v text; i integer; j integer; topcard text;
begin
 if g='uno' then
  select jsonb_agg(card order by random()) into d from (
   select col||':'||val as card from unnest(array['R','Y','G','B']) col
   cross join unnest(array['0','1','2','3','4','5','6','7','8','9','skip','reverse','draw2']) val
   cross join generate_series(1,2) copies where val<>'0' or copies=1
   union all select 'W:'||val from unnest(array['wild','draw4']) val cross join generate_series(1,4)
  ) x;
 else
  select jsonb_agg(card order by random()) into d from (
   select a::text||'-'||b::text card from generate_series(0,6) a cross join generate_series(0,6) b where a<=b
  ) x;
 end if;
 select jsonb_build_array(
  (select jsonb_agg(value order by ordinality) from jsonb_array_elements(d) with ordinality where ordinality<=7),
  (select jsonb_agg(value order by ordinality) from jsonb_array_elements(d) with ordinality where ordinality between 8 and 14)
 ) into h;
 select coalesce(jsonb_agg(value order by ordinality),'[]'::jsonb) into d from jsonb_array_elements(d) with ordinality where ordinality>14;
 if g='uno' then
  select value into topcard from jsonb_array_elements_text(d) with ordinality x(value,n) where value ~ '^[RYGB]:[0-9]$' order by n limit 1;
  d:=d-(select (n-1)::integer from jsonb_array_elements_text(d) with ordinality x(value,n) where value=topcard limit 1);
 end if;
 return jsonb_build_object('game',g,'hands',h,'deck',d,'turn',0,'discard',case when g='uno' then jsonb_build_array(topcard) else '[]'::jsonb end,'color',left(topcard,1),'ends',null,'drawn',false,'passes',0,'winner',null);
end $$;

create function lumiwild_private.card_legal(s jsonb,p integer,idx integer,side text) returns boolean language plpgsql immutable set search_path='' as $$
declare c text:=s->'hands'->p->>idx; v text; col text; e jsonb:=s->'ends'; a integer; b integer;
begin
 if c is null or idx<0 then return false; end if;
 if s->>'game'='uno' then
  col:=split_part(c,':',1); v:=split_part(c,':',2);
  if (s->>'drawn')::boolean and idx<>jsonb_array_length(s->'hands'->p)-1 then return false; end if;
  if c='W:draw4' and exists(select 1 from jsonb_array_elements_text(s->'hands'->p) x where left(x,1)=s->>'color') then return false; end if;
  return col='W' or col=s->>'color' or v=split_part(s->'discard'->>(jsonb_array_length(s->'discard')-1),':',2);
 end if;
 if side not in ('left','right') or side is null then return false; end if;
 if e is null or e='null'::jsonb then return side='left'; end if;
 a:=split_part(c,'-',1)::integer;b:=split_part(c,'-',2)::integer;
 return (case when side='left' then (e->>0)::integer else (e->>1)::integer end) in (a,b);
end $$;
create function lumiwild_private.card_has_move(s jsonb,p integer) returns boolean language sql immutable set search_path='' as $$
 select exists(select 1 from generate_series(0,jsonb_array_length(s->'hands'->p)-1) i cross join unnest(array['left','right']) side where lumiwild_private.card_legal(s,p,i,side))
$$;
create function lumiwild_private.card_take(s jsonb,p integer,n integer) returns jsonb language plpgsql set search_path='' as $$
declare d jsonb; h jsonb; disc jsonb; topcard jsonb; i integer;
begin
 for i in 1..n loop
  d:=s->'deck';disc:=s->'discard';
  if jsonb_array_length(d)=0 and s->>'game'='uno' and jsonb_array_length(disc)>1 then
   topcard:=disc->(jsonb_array_length(disc)-1);
   select coalesce(jsonb_agg(value order by random()),'[]'::jsonb) into d from jsonb_array_elements(disc-(jsonb_array_length(disc)-1));
   s:=jsonb_set(jsonb_set(s,'{deck}',d),'{discard}',jsonb_build_array(topcard));
  end if;
  if jsonb_array_length(d)=0 then exit; end if;
  h:=(s->'hands'->p)||jsonb_build_array(d->0);
  s:=jsonb_set(jsonb_set(s,array['hands',p::text],h),'{deck}',d-0);
 end loop;
 return s;
end $$;
create function lumiwild_private.card_step(s jsonb,p integer,m jsonb) returns jsonb language plpgsql set search_path='' as $$
declare other integer:=1-p; idx integer; c text; v text; col text; side text; h jsonb; e jsonb; a integer; b integer; old integer; i integer; score0 integer:=0; score1 integer:=0; x text; passes integer;
begin
 if (s->>'winner') is not null or (s->>'turn')::integer<>p then raise exception 'Not your turn'; end if;
 if m->>'type'='play' then
  idx:=(m->>'index')::integer; side:=m->>'side';
  if not coalesce(lumiwild_private.card_legal(s,p,idx,side),false) then raise exception 'Illegal card'; end if;
  c:=s->'hands'->p->>idx; h:=(s->'hands'->p)-idx;
  if s->>'game'='uno' then
   col:=split_part(c,':',1);v:=split_part(c,':',2);
   if col='W' then col:=m->>'color';if col is null or col not in ('R','Y','G','B') then raise exception 'Choose color'; end if;end if;
   s:=jsonb_set(s,'{color}',to_jsonb(col));
  end if;
  s:=jsonb_set(s,array['hands',p::text],h);
  s:=jsonb_set(s,'{discard}',(s->'discard')||jsonb_build_array(c));
  s:=jsonb_set(jsonb_set(s,'{drawn}','false'),'{passes}','0');
  if jsonb_array_length(h)=0 then return jsonb_set(s,'{winner}',to_jsonb(p)); end if;
  if s->>'game'='uno' then
   if jsonb_array_length(h)=1 and not coalesce((m->>'uno')::boolean,false) then s:=lumiwild_private.card_take(s,p,2); end if;
   if v in ('draw2','draw4') then s:=lumiwild_private.card_take(s,other,case when v='draw2' then 2 else 4 end);end if;
   if v in ('skip','reverse','draw2','draw4') then return s; end if;
  else
   a:=split_part(c,'-',1)::integer;b:=split_part(c,'-',2)::integer;e:=s->'ends';
   if e is null or e='null'::jsonb then e:=jsonb_build_array(a,b);
   else
    old:=(e->>(case when side='left' then 0 else 1 end))::integer;
    e:=jsonb_set(e,array[(case when side='left' then 0 else 1 end)::text],to_jsonb(case when a=old then b else a end));
   end if;
   s:=jsonb_set(s,'{ends}',e);
  end if;
  return jsonb_set(s,'{turn}',to_jsonb(other));
 elsif m->>'type'='draw' then
  if lumiwild_private.card_has_move(s,p) or (s->>'drawn')::boolean or (jsonb_array_length(s->'deck')=0 and not(s->>'game'='uno' and jsonb_array_length(s->'discard')>1)) then raise exception 'Cannot draw'; end if;
  s:=lumiwild_private.card_take(s,p,1);
  if s->>'game'='uno' then
   s:=jsonb_set(s,'{drawn}','true');
   if not lumiwild_private.card_has_move(s,p) then s:=jsonb_set(jsonb_set(s,'{drawn}','false'),'{turn}',to_jsonb(other));end if;
  end if;
  return s;
 elsif m->>'type'='pass' then
  if lumiwild_private.card_has_move(s,p) or (not (s->>'drawn')::boolean and (jsonb_array_length(s->'deck')>0 or (s->>'game'='uno' and jsonb_array_length(s->'discard')>1))) then raise exception 'Cannot pass';end if;
  passes:=(s->>'passes')::integer+1;
  s:=jsonb_set(jsonb_set(jsonb_set(s,'{passes}',to_jsonb(passes)),'{drawn}','false'),'{turn}',to_jsonb(other));
  if passes>=2 then
   if s->>'game'='domino' then
    for x in select jsonb_array_elements_text(s->'hands'->0) loop score0:=score0+split_part(x,'-',1)::integer+split_part(x,'-',2)::integer;end loop;
    for x in select jsonb_array_elements_text(s->'hands'->1) loop score1:=score1+split_part(x,'-',1)::integer+split_part(x,'-',2)::integer;end loop;
   end if;
   s:=jsonb_set(s,'{winner}',to_jsonb(case when score0=score1 then -1 when score0<score1 then 0 else 1 end));
  end if;
  return s;
 end if;
 raise exception 'Invalid move';
end $$;

create function lumiwild_private.card_view(t lumiwild_private.card_tables,u uuid) returns jsonb language plpgsql stable set search_path='' as $$
declare p integer:=case when t.host=u then 0 else 1 end; s jsonb:=t.state; topcard text;
begin
 if u is distinct from t.host and u is distinct from t.guest and u is distinct from t.invited then raise exception 'Table unavailable';end if;
 topcard:=s->'discard'->>(jsonb_array_length(s->'discard')-1);
 return jsonb_build_object('id',t.id,'game',t.game,'status',t.status,'version',t.version,'seat',p,
 'opponent',coalesce((select pet_name from lumiwild_private.card_profiles where user_id=case when p=0 then coalesce(t.guest,t.invited) else t.host end),'Pemain'),
 'hand',s->'hands'->p,'otherCount',jsonb_array_length(s->'hands'->(1-p)),
 'deckCount',jsonb_array_length(s->'deck'),'canRecycle',t.game='uno' and jsonb_array_length(s->'discard')>1,
 'top',topcard,'color',s->'color','ends',s->'ends','turn',s->'turn','drawn',s->'drawn',
 'winner',s->'winner','incoming',t.invited=u and t.guest is null);
end $$;

create function lumiwild_private.social(op text,payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); v uuid; target uuid; v_code text; g text; n text; t lumiwild_private.card_tables%rowtype; s jsonb; result jsonb; st text; ver integer; recent integer;
begin
 if u is null then raise exception 'Authentication required';end if;
 if op='profile' then
  n:=btrim(payload->>'name');
  if n is null or char_length(n) not between 1 and 20 then raise exception 'Invalid name';end if;
  insert into lumiwild_private.card_profiles(user_id,pet_name) values(u,n)
  on conflict(user_id) do update set pet_name=excluded.pet_name;
 elsif not exists(select 1 from lumiwild_private.card_profiles where user_id=u) then raise exception 'Create profile first';
 end if;
 if op in ('profile','friends') then
  select jsonb_build_object('code',p.code,
   'friends',coalesce((select jsonb_agg(jsonb_build_object('code',q.code,'name',q.pet_name)) from lumiwild_private.friend_requests r join lumiwild_private.card_profiles q on q.user_id=case when r.sender=u then r.receiver else r.sender end where (r.sender=u or r.receiver=u) and r.status='accepted'),'[]'::jsonb),
   'requests',coalesce((select jsonb_agg(jsonb_build_object('code',q.code,'name',q.pet_name)) from lumiwild_private.friend_requests r join lumiwild_private.card_profiles q on q.user_id=r.sender where r.receiver=u and r.status='pending'),'[]'::jsonb),
   'tables',coalesce((select jsonb_agg(jsonb_build_object('id',ct.id,'game',ct.game,'status',ct.status,'incoming',ct.invited=u and ct.guest is null,'name',coalesce((select pet_name from lumiwild_private.card_profiles where user_id=case when ct.host=u then coalesce(ct.guest,ct.invited) else ct.host end),'Pemain')) order by ct.updated_at desc) from (select * from lumiwild_private.card_tables where (host=u or guest=u or invited=u) and status in ('waiting','active') and updated_at>now()-interval '24 hours' order by updated_at desc limit 30) ct),'[]'::jsonb))
   into result from lumiwild_private.card_profiles p where p.user_id=u;
  return result;
 elsif op='request' then
  v_code:=upper(btrim(payload->>'code'));
  if v_code is not null then select user_id into v from lumiwild_private.card_profiles where card_profiles.code=v_code;
  else
   select p.user_id into v from lumiwild_private.presence me join lumiwild_private.presence p on p.cell_lat=me.cell_lat and p.cell_lon=me.cell_lon
   where me.user_id=u and p.pet_id=(payload->>'petId')::uuid and me.expires_at>now() and p.expires_at>now();
  end if;
  if v is null or v=u or not exists(select 1 from lumiwild_private.card_profiles where user_id=v) then raise exception 'Friend unavailable';end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(u::text));
  if (select count(*) from lumiwild_private.friend_requests where sender=u and created_at>now()-interval '1 hour')>=30 then raise exception 'Too many requests';end if;
  if exists(select 1 from lumiwild_private.friend_requests where (sender=u and receiver=v or sender=v and receiver=u) and status in ('pending','accepted')) then raise exception 'Request already exists';end if;
  insert into lumiwild_private.friend_requests(sender,receiver,status) values(u,v,'pending') on conflict(sender,receiver) do update set status='pending',created_at=now();
 elsif op='respond' then
  select user_id into v from lumiwild_private.card_profiles cp where cp.code=upper(btrim(payload->>'code'));
  update lumiwild_private.friend_requests set status=case when coalesce((payload->>'accept')::boolean,false) then 'accepted' else 'declined' end where sender=v and receiver=u and status='pending';
  if not found then raise exception 'Request unavailable';end if;
 elsif op='queue' or op='invite' then
  g:=payload->>'game';if g is null or g not in ('uno','domino') then raise exception 'Invalid game';end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('lumiwild-card-queue'));
  if op='invite' then
   select user_id into v from lumiwild_private.card_profiles cp where cp.code=upper(btrim(payload->>'code'));
   if v is null or not exists(select 1 from lumiwild_private.friend_requests where status='accepted' and (sender=u and receiver=v or sender=v and receiver=u)) then raise exception 'Friend required';end if;
  else
   select * into t from lumiwild_private.card_tables where game=g and status='waiting' and invited is null and host<>u and updated_at>now()-interval '10 minutes' order by created_at limit 1 for update;
   if found then update lumiwild_private.card_tables set guest=u,status='active',updated_at=now() where id=t.id returning * into t;return lumiwild_private.card_view(t,u);end if;
   select * into t from lumiwild_private.card_tables where host=u and game=g and status='waiting' and invited is null and updated_at>now()-interval '10 minutes' limit 1;
   if found then return lumiwild_private.card_view(t,u);end if;
  end if;
  insert into lumiwild_private.card_tables(game,host,invited,status,state) values(g,u,v,'waiting',lumiwild_private.card_init(g)) returning * into t;
  return lumiwild_private.card_view(t,u);
 elsif op in ('join','view','move','close') then
  select * into t from lumiwild_private.card_tables where id=(payload->>'id')::uuid for update;
  if not found or (u<>t.host and u is distinct from t.guest and u is distinct from t.invited) then raise exception 'Table unavailable';end if;
  if op='join' then
   if t.status<>'waiting' or t.invited is distinct from u or t.host=u or t.updated_at<now()-interval '24 hours' then raise exception 'Invitation unavailable';end if;
   update lumiwild_private.card_tables set guest=u,status='active',updated_at=now() where id=t.id returning * into t;
  elsif op='move' then
   if t.status<>'active' or (u is distinct from t.host and u is distinct from t.guest) then raise exception 'Table inactive';end if;
   ver:=(payload->>'version')::integer;if ver is distinct from t.version then raise exception 'Table changed, refresh';end if;
   s:=lumiwild_private.card_step(t.state,case when u=t.host then 0 else 1 end,payload->'move');
   st:=case when s->>'winner' is null then 'active' else 'finished' end;
   update lumiwild_private.card_tables set state=s,status=st,version=version+1,updated_at=now() where id=t.id returning * into t;
  elsif op='close' then
   if t.status='active' then
    if u is distinct from t.host and u is distinct from t.guest then raise exception 'Table unavailable';end if;
    s:=jsonb_set(t.state,'{winner}',to_jsonb(case when u=t.host then 1 else 0 end));
    update lumiwild_private.card_tables set state=s,status='finished',version=version+1,updated_at=now() where id=t.id returning * into t;
   elsif t.status='waiting' then
    update lumiwild_private.card_tables set status='closed',updated_at=now() where id=t.id returning * into t;
   end if;
  elsif t.status='waiting' and t.updated_at<now()-interval '24 hours' then raise exception 'Table expired';end if;
  return lumiwild_private.card_view(t,u);
 else raise exception 'Unknown operation';
 end if;
 return jsonb_build_object('ok',true);
end $$;

-- Only the authenticated entry point can run with owner privileges.
revoke all on function lumiwild_private.card_init(text),lumiwild_private.card_legal(jsonb,integer,integer,text),lumiwild_private.card_has_move(jsonb,integer),lumiwild_private.card_take(jsonb,integer,integer),lumiwild_private.card_step(jsonb,integer,jsonb),lumiwild_private.card_view(lumiwild_private.card_tables,uuid),lumiwild_private.social(text,jsonb) from public,anon,authenticated;
grant execute on function lumiwild_private.social(text,jsonb) to authenticated;
create function public.lumiwild_social(op text,payload jsonb default '{}'::jsonb) returns jsonb
language sql security invoker set search_path='' as $$select lumiwild_private.social(op,payload)$$;
revoke all on function public.lumiwild_social(text,jsonb) from public,anon,authenticated;
grant execute on function public.lumiwild_social(text,jsonb) to authenticated;
