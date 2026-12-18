-- Run after cards_social.sql. Expose only publicly played domino tiles.
create or replace function lumiwild_private.card_view(t lumiwild_private.card_tables,u uuid) returns jsonb language plpgsql stable set search_path='' as $$
declare p integer:=case when t.host=u then 0 else 1 end; s jsonb:=t.state; topcard text;
begin
 if u is distinct from t.host and u is distinct from t.guest and u is distinct from t.invited then raise exception 'Table unavailable';end if;
 topcard:=s->'discard'->>(jsonb_array_length(s->'discard')-1);
 return jsonb_build_object('id',t.id,'game',t.game,'status',t.status,'version',t.version,'seat',p,
 'opponent',coalesce((select pet_name from lumiwild_private.card_profiles where user_id=case when p=0 then coalesce(t.guest,t.invited) else t.host end),'Pemain'),
 'hand',s->'hands'->p,'otherCount',jsonb_array_length(s->'hands'->(1-p)),
 'deckCount',jsonb_array_length(s->'deck'),'canRecycle',t.game='uno' and jsonb_array_length(s->'discard')>1,
 'top',topcard,'played',case when t.game='domino' then s->'discard' else '[]'::jsonb end,'color',s->'color','ends',s->'ends','turn',s->'turn','drawn',s->'drawn',
 'winner',s->'winner','incoming',t.invited=u and t.guest is null);
end $$;

