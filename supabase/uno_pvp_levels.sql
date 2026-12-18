-- Public two-player matchmaking by selected UNO level.
alter table lumiwild_private.uno_rooms
 add column visibility text not null default 'friends' check(visibility in ('friends','public')),
 add column match_level text not null default 'medium' check(match_level in ('easy','medium','hard'));
create index uno_public_queue on lumiwild_private.uno_rooms(match_level,created_at)
 where visibility='public' and status='waiting';

create or replace function lumiwild_private.uno_view(r lumiwild_private.uno_rooms,u uuid) returns jsonb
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
  'visibility',r.visibility,'level',r.match_level,'seconds',r.turn_seconds,'deadline',r.turn_deadline,'serverNow',now(),
  'event',r.last_event,'votes',cardinality(r.votes),'voted',u=any(r.votes),'rematchId',r.rematch_id,
  'canRecycle',case when s is null then false else jsonb_array_length(s->'discard')>1 end);
end $$;

create or replace function lumiwild_private.uno_room(op text,payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); r lumiwild_private.uno_rooms%rowtype; v uuid; ids uuid[]:='{}'; c text; s jsonb; i integer; seat integer; result jsonb; oldver integer; secs integer; next_id uuid; lvl text;
begin
 if u is null then raise exception 'Authentication required';end if;
 if op='list' then
  select coalesce(jsonb_agg(jsonb_build_object('id',q.id,'status',q.status,'incoming',not(u=any(q.players)),'name',p.pet_name) order by q.updated_at desc),'[]'::jsonb)
  into result from (select * from lumiwild_private.uno_rooms where
   (u=any(players) or (u=any(invited) and status='waiting'))
   and status in ('waiting','active','finished') and updated_at>now()-interval '24 hours'
   order by updated_at desc limit 30) q join lumiwild_private.card_profiles p on p.user_id=q.host;
  return result;
 elsif op='matchmake' then
  lvl:=payload->>'level';
  if lvl is null or lvl not in ('easy','medium','hard') then raise exception 'Invalid level';end if;
  if not exists(select 1 from lumiwild_private.card_profiles where user_id=u) then raise exception 'Create profile first';end if;
  secs:=case lvl when 'easy' then 90 when 'medium' then 60 else 30 end;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('lumiwild-uno-pvp'));
  select * into r from lumiwild_private.uno_rooms where u=any(players) and visibility='public' and status='active' order by updated_at desc limit 1 for update;
  if found then return lumiwild_private.uno_view(r,u);end if;
  update lumiwild_private.uno_rooms set status='closed',version=version+1,updated_at=now()
   where host=u and visibility='public' and status='waiting' and match_level<>lvl;
  update lumiwild_private.uno_rooms set status='closed',version=version+1,updated_at=now()
   where visibility='public' and status='waiting' and match_level=lvl and created_at<now()-interval '5 minutes';
  select * into r from lumiwild_private.uno_rooms where host=u and visibility='public' and status='waiting' and match_level=lvl limit 1 for update;
  if found then return lumiwild_private.uno_view(r,u);end if;
  select * into r from lumiwild_private.uno_rooms where host<>u and visibility='public' and status='waiting' and match_level=lvl
   order by created_at limit 1 for update;
  if found then
   update lumiwild_private.uno_rooms set players=array_append(players,u),invited=array[u],status='active',
    state=lumiwild_private.uno_deal(2),turn_deadline=now()+make_interval(secs=>turn_seconds),
    last_event='{"type":"start"}'::jsonb,version=version+1,updated_at=now() where id=r.id returning * into r;
  else
   insert into lumiwild_private.uno_rooms(host,players,invited,visibility,match_level,turn_seconds)
   values(u,array[u],'{}','public',lvl,secs) returning * into r;
  end if;
  return lumiwild_private.uno_view(r,u);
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
   secs:=coalesce((payload->>'seconds')::integer,45);
   if secs not in (30,45,60,90,120) then raise exception 'Invalid timer';end if;
   insert into lumiwild_private.uno_rooms(host,players,invited,turn_seconds) values(u,array[u],ids,secs) returning * into r;
  else update lumiwild_private.uno_rooms set invited=ids,version=version+1,updated_at=now() where id=r.id returning * into r;end if;
  return lumiwild_private.uno_view(r,u);
 end if;
 select * into r from lumiwild_private.uno_rooms where id=(payload->>'id')::uuid for update;
 if not found or not(u=any(r.players) or u=any(r.invited)) then raise exception 'Room unavailable';end if;
 if op in ('view','move') and r.status='active' then
  oldver:=r.version;r:=lumiwild_private.uno_tick(r.id);
  if op='move' and r.version<>oldver then return lumiwild_private.uno_view(r,u);end if;
 end if;
 if op='view' then
  if r.visibility='public' and r.status='waiting' and r.created_at<now()-interval '5 minutes' then
   update lumiwild_private.uno_rooms set status='closed',version=version+1,updated_at=now() where id=r.id returning * into r;
  end if;
  return lumiwild_private.uno_view(r,u);
 end if;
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
  s:=lumiwild_private.uno_deal(cardinality(r.players));
  update lumiwild_private.uno_rooms set state=s,status='active',invited=players,turn_deadline=now()+make_interval(secs=>r.turn_seconds),last_event='{"type":"start"}'::jsonb,version=version+1,updated_at=now() where id=r.id returning * into r;
 elsif op='move' then
  seat:=array_position(r.players,u)-1;
  if seat is null or r.status<>'active' then raise exception 'Room inactive';end if;
  if (payload->>'version')::integer is distinct from r.version then raise exception 'Room changed';end if;
  s:=lumiwild_private.uno_step(r.state,seat,payload->'move');
  update lumiwild_private.uno_rooms set state=s,last_event=lumiwild_private.uno_event(r.state,seat,payload->'move',false),
   status=case when s->>'winner' is null then 'active' else 'finished' end,
   turn_deadline=case when s->>'winner' is null then now()+make_interval(secs=>r.turn_seconds) else null end,
   version=version+1,updated_at=now() where id=r.id returning * into r;
 elsif op='rematch' then
  if r.status<>'finished' or not(u=any(r.players)) then raise exception 'Room unavailable';end if;
  if r.rematch_id is not null then return lumiwild_private.uno_view(r,u);end if;
  if not(u=any(r.votes)) then r.votes:=array_append(r.votes,u);end if;
  if r.votes @> r.players then
   insert into lumiwild_private.uno_rooms(host,players,invited,status,state,turn_seconds,turn_deadline,last_event,visibility,match_level)
   values(r.host,r.players,array_remove(r.players,r.host),'active',lumiwild_private.uno_deal(cardinality(r.players)),
    r.turn_seconds,now()+make_interval(secs=>r.turn_seconds),'{"type":"start"}'::jsonb,r.visibility,r.match_level) returning id into next_id;
  end if;
  update lumiwild_private.uno_rooms set votes=r.votes,rematch_id=next_id,version=version+1,updated_at=now() where id=r.id returning * into r;
 elsif op='close' then
  if r.host<>u or r.status<>'waiting' then raise exception 'Room unavailable';end if;
  update lumiwild_private.uno_rooms set status='closed',version=version+1,updated_at=now() where id=r.id returning * into r;
 else raise exception 'Unknown operation';end if;
 return lumiwild_private.uno_view(r,u);
end $$;
