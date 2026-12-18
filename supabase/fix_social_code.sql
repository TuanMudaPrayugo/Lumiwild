-- Fix ambiguous friend-code references in existing installations.
create or replace function lumiwild_private.social(op text,payload jsonb) returns jsonb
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

