-- Multiplayer UNO, 2–6 players. Requires cards_social.sql.
create table lumiwild_private.uno_rooms (
 id uuid primary key default gen_random_uuid(),
 host uuid not null references auth.users(id) on delete cascade,
 players uuid[] not null,
 invited uuid[] not null default '{}',
 status text not null default 'waiting' check(status in ('waiting','active','finished','closed')),
 state jsonb,
 version integer not null default 0,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table lumiwild_private.uno_rooms enable row level security;
revoke all on lumiwild_private.uno_rooms from public,anon,authenticated;
create index uno_rooms_updated on lumiwild_private.uno_rooms(updated_at desc);

create function lumiwild_private.uno_step(s jsonb,p integer,m jsonb) returns jsonb
language plpgsql set search_path='' as $$
declare
 n integer:=jsonb_array_length(s->'hands'); dir integer:=coalesce((s->>'direction')::integer,1);
 nxt integer; idx integer; c text; col text; v text; h jsonb; passes integer; i integer; best integer; bestp integer:=-1; tied boolean:=false;
begin
 if p<0 or p>=n or s->>'winner' is not null or (s->>'turn')::integer<>p then raise exception 'Not your turn';end if;
 nxt:=((p+dir+n)%n);
 if m->>'type'='play' then
  idx:=(m->>'index')::integer;
  if not coalesce(lumiwild_private.card_legal(s,p,idx,null),false) then raise exception 'Illegal card';end if;
  c:=s->'hands'->p->>idx;col:=split_part(c,':',1);v:=split_part(c,':',2);
  if col='W' then col:=m->>'color';if col is null or col not in ('R','Y','G','B') then raise exception 'Choose color';end if;end if;
  h:=(s->'hands'->p)-idx;
  s:=jsonb_set(s,array['hands',p::text],h);
  s:=jsonb_set(jsonb_set(jsonb_set(jsonb_set(s,'{discard}',s->'discard'||jsonb_build_array(c)),'{color}',to_jsonb(col)),'{drawn}','false'),'{passes}','0');
  if jsonb_array_length(h)=0 then return jsonb_set(s,'{winner}',to_jsonb(p));end if;
  if jsonb_array_length(h)=1 and not coalesce((m->>'uno')::boolean,false) then s:=lumiwild_private.card_take(s,p,2);end if;
  if v='reverse' then
   dir:=-dir;s:=jsonb_set(s,'{direction}',to_jsonb(dir));nxt:=(p+dir+n)%n;
   if n=2 then nxt:=(nxt+dir+n)%n;end if;
  elsif v in ('skip','draw2','draw4') then
   if v in ('draw2','draw4') then s:=lumiwild_private.card_take(s,nxt,case when v='draw2' then 2 else 4 end);end if;
   nxt:=(nxt+dir+n)%n;
  end if;
  return jsonb_set(s,'{turn}',to_jsonb(nxt));
 elsif m->>'type'='draw' then
  if lumiwild_private.card_has_move(s,p) or (s->>'drawn')::boolean or
   (jsonb_array_length(s->'deck')=0 and jsonb_array_length(s->'discard')<=1) then raise exception 'Cannot draw';end if;
  s:=lumiwild_private.card_take(s,p,1);s:=jsonb_set(s,'{drawn}','true');
  if not lumiwild_private.card_has_move(s,p) then s:=jsonb_set(jsonb_set(s,'{drawn}','false'),'{turn}',to_jsonb(nxt));end if;
  return s;
 elsif m->>'type'='pass' then
  if lumiwild_private.card_has_move(s,p) or (not (s->>'drawn')::boolean and (jsonb_array_length(s->'deck')>0 or jsonb_array_length(s->'discard')>1)) then raise exception 'Cannot pass';end if;
  passes:=(s->>'passes')::integer+1;
  s:=jsonb_set(jsonb_set(jsonb_set(s,'{passes}',to_jsonb(passes)),'{drawn}','false'),'{turn}',to_jsonb(nxt));
  if passes>=n then
   best:=100000;
   for i in 0..n-1 loop
    if jsonb_array_length(s->'hands'->i)<best then best:=jsonb_array_length(s->'hands'->i);bestp:=i;tied:=false;
    elsif jsonb_array_length(s->'hands'->i)=best then tied:=true;end if;
   end loop;
   s:=jsonb_set(s,'{winner}',to_jsonb(case when tied then -1 else bestp end));
  end if;
  return s;
 end if;
 raise exception 'Invalid move';
end $$;

create function lumiwild_private.uno_view(r lumiwild_private.uno_rooms,u uuid) returns jsonb
language plpgsql stable set search_path='' as $$
declare seat integer:=array_position(r.players,u)-1; s jsonb:=r.state; members jsonb; pending jsonb;
begin
 if seat is null and not(u=any(r.invited) and r.status='waiting') then raise exception 'Room unavailable';end if;
 select coalesce(jsonb_agg(jsonb_build_object('name',coalesce(p.pet_name,'Pemain'),'count',case when s is null then 0 else jsonb_array_length(s->'hands'->(x.n-1)::integer) end) order by x.n),'[]'::jsonb)
 into members from unnest(r.players) with ordinality x(id,n) left join lumiwild_private.card_profiles p on p.user_id=x.id;
 select coalesce(jsonb_agg(jsonb_build_object('name',p.pet_name,'status',case when x.id=any(r.players) then 'accepted' else 'pending' end)),'[]'::jsonb)
 into pending from unnest(r.invited) x(id) join lumiwild_private.card_profiles p on p.user_id=x.id;
 return jsonb_build_object('id',r.id,'status',r.status,'version',r.version,'host',r.host=u,
  'incoming',seat is null,'seat',seat,'members',members,'invited',pending,
  'hand',case when s is null or seat is null then '[]'::jsonb else s->'hands'->seat end,
  'turn',s->'turn','direction',s->'direction','color',s->'color','drawn',s->'drawn','winner',s->'winner',
  'top',case when s is null then null else s->'discard'->>(jsonb_array_length(s->'discard')-1) end,
  'deckCount',case when s is null then 0 else jsonb_array_length(s->'deck') end,
  'canRecycle',case when s is null then false else jsonb_array_length(s->'discard')>1 end);
end $$;

create function lumiwild_private.uno_room(op text,payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); r lumiwild_private.uno_rooms%rowtype; v uuid; ids uuid[]:='{}'; c text; s jsonb; i integer; seat integer; result jsonb;
begin
 if u is null then raise exception 'Authentication required';end if;
 if op='list' then
  select coalesce(jsonb_agg(jsonb_build_object('id',q.id,'status',q.status,'incoming',not(u=any(q.players)),'name',p.pet_name) order by q.updated_at desc),'[]'::jsonb)
  into result from (select * from lumiwild_private.uno_rooms where
   (u=any(players) or (u=any(invited) and status='waiting'))
   and status in ('waiting','active','finished') and updated_at>now()-interval '24 hours'
   order by updated_at desc limit 30) q join lumiwild_private.card_profiles p on p.user_id=q.host;
  return result;
 elsif op='create' or op='invite' then
  if op='invite' then
   select * into r from lumiwild_private.uno_rooms where id=(payload->>'id')::uuid for update;
   if not found or r.host<>u or r.status<>'waiting' or r.updated_at<now()-interval '24 hours' then raise exception 'Room unavailable';end if;
   ids:=r.invited;
  end if;
  if jsonb_typeof(payload->'codes') is distinct from 'array' then raise exception 'Choose friends';end if;
  for c in select jsonb_array_elements_text(payload->'codes') loop
   select p.user_id into v from lumiwild_private.card_profiles p where p.code=upper(btrim(c));
   if v is null or v=u or not exists(select 1 from lumiwild_private.friend_requests f where f.status='accepted' and ((f.sender=u and f.receiver=v) or (f.sender=v and f.receiver=u))) then raise exception 'Friend required';end if;
   if not(v=any(ids)) then ids:=array_append(ids,v);end if;
  end loop;
  if cardinality(ids)<1 or cardinality(ids)>5 then raise exception 'Invite 1 to 5 friends';end if;
  if op='create' then
   if (select count(*) from lumiwild_private.uno_rooms where host=u and created_at>now()-interval '1 minute')>=6 then raise exception 'Please wait';end if;
   insert into lumiwild_private.uno_rooms(host,players,invited) values(u,array[u],ids) returning * into r;
  else update lumiwild_private.uno_rooms set invited=ids,version=version+1,updated_at=now() where id=r.id returning * into r;end if;
  return lumiwild_private.uno_view(r,u);
 end if;
 select * into r from lumiwild_private.uno_rooms where id=(payload->>'id')::uuid for update;
 if not found or not(u=any(r.players) or u=any(r.invited)) then raise exception 'Room unavailable';end if;
 if op='view' then return lumiwild_private.uno_view(r,u);end if;
 if op='join' then
  if r.status<>'waiting' or not(u=any(r.invited)) or u=any(r.players) or cardinality(r.players)>=6 or r.updated_at<now()-interval '24 hours' then raise exception 'Invitation unavailable';end if;
  update lumiwild_private.uno_rooms set players=array_append(players,u),version=version+1,updated_at=now() where id=r.id returning * into r;
 elsif op='decline' then
  if r.status<>'waiting' or u=any(r.players) then raise exception 'Invitation unavailable';end if;
  update lumiwild_private.uno_rooms set invited=array_remove(invited,u),version=version+1,updated_at=now() where id=r.id returning * into r;
  return jsonb_build_object('ok',true);
 elsif op='leave' then
  if r.status<>'waiting' or r.host=u or not(u=any(r.players)) then raise exception 'Room unavailable';end if;
  update lumiwild_private.uno_rooms set players=array_remove(players,u),invited=array_remove(invited,u),version=version+1,updated_at=now() where id=r.id;
  return jsonb_build_object('ok',true);
 elsif op='start' then
  if r.host<>u or r.status<>'waiting' or cardinality(r.players)<2 then raise exception 'Need at least two players';end if;
  s:=lumiwild_private.card_init('uno');
  for i in 2..cardinality(r.players)-1 loop
   -- Append an empty hand before drawing seven cards.
   s:=jsonb_set(s,'{hands}',(s->'hands')||jsonb_build_array('[]'::jsonb));
   s:=lumiwild_private.card_take(s,i,7);
  end loop;
  s:=jsonb_set(s,'{direction}','1');
  update lumiwild_private.uno_rooms set state=s,status='active',invited=players,version=version+1,updated_at=now() where id=r.id returning * into r;
 elsif op='move' then
  seat:=array_position(r.players,u)-1;
  if seat is null or r.status<>'active' then raise exception 'Room inactive';end if;
  if (payload->>'version')::integer is distinct from r.version then raise exception 'Room changed';end if;
  s:=lumiwild_private.uno_step(r.state,seat,payload->'move');
  update lumiwild_private.uno_rooms set state=s,status=case when s->>'winner' is null then 'active' else 'finished' end,version=version+1,updated_at=now() where id=r.id returning * into r;
 elsif op='close' then
  if r.host<>u or r.status<>'waiting' then raise exception 'Room unavailable';end if;
  update lumiwild_private.uno_rooms set status='closed',version=version+1,updated_at=now() where id=r.id returning * into r;
 else raise exception 'Unknown operation';end if;
 return lumiwild_private.uno_view(r,u);
end $$;
revoke all on function lumiwild_private.uno_step(jsonb,integer,jsonb),lumiwild_private.uno_view(lumiwild_private.uno_rooms,uuid),lumiwild_private.uno_room(text,jsonb) from public,anon,authenticated;
grant execute on function lumiwild_private.uno_room(text,jsonb) to authenticated;
create function public.lumiwild_uno_room(op text,payload jsonb default '{}'::jsonb) returns jsonb
language sql security invoker set search_path='' as $$select lumiwild_private.uno_room(op,payload)$$;
revoke all on function public.lumiwild_uno_room(text,jsonb) from public,anon,authenticated;
grant execute on function public.lumiwild_uno_room(text,jsonb) to authenticated;
