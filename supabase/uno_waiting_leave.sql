-- Add the ability to leave a waiting room.
create or replace function lumiwild_private.uno_room(op text,payload jsonb) returns jsonb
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
