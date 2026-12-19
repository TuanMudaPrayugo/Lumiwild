-- Weekly Seedwind friend leaderboard. Scores are visible only to the player and accepted friends.
create table lumiwild_private.runner_scores (
 user_id uuid not null references auth.users(id) on delete cascade,
 week_start date not null,
 score integer not null check(score between 0 and 10000000),
 distance integer not null check(distance between 0 and 1000000),
 board text not null default 'leaf' check(board in ('leaf','moon','aurora')),
 outfit text not null default 'none' check(outfit in ('none','scarf','crown')),
 updated_at timestamptz not null default now(),
 primary key(user_id,week_start)
);
create index runner_scores_week_rank on lumiwild_private.runner_scores(week_start,score desc);
alter table lumiwild_private.runner_scores enable row level security;
revoke all on lumiwild_private.runner_scores from public,anon,authenticated;

create function lumiwild_private.runner_social(op text,payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); w date:=date_trunc('week',now() at time zone 'utc')::date; sc integer; dist integer; b text; o text; result jsonb;
begin
 if u is null then raise exception 'Authentication required';end if;
 if not exists(select 1 from lumiwild_private.card_profiles where user_id=u) then raise exception 'Create profile first';end if;
 if op='submit' then
  sc:=coalesce((payload->>'score')::integer,-1);dist:=coalesce((payload->>'distance')::integer,-1);b:=coalesce(payload->>'board','leaf');o:=coalesce(payload->>'outfit','none');
  if sc not between 0 and 10000000 or dist not between 0 and 1000000 or sc<dist or b not in ('leaf','moon','aurora') or o not in ('none','scarf','crown') then raise exception 'Invalid score';end if;
  insert into lumiwild_private.runner_scores(user_id,week_start,score,distance,board,outfit) values(u,w,sc,dist,b,o)
  on conflict(user_id,week_start) do update set score=greatest(lumiwild_private.runner_scores.score,excluded.score),distance=greatest(lumiwild_private.runner_scores.distance,excluded.distance),board=case when excluded.score>=lumiwild_private.runner_scores.score then excluded.board else lumiwild_private.runner_scores.board end,outfit=case when excluded.score>=lumiwild_private.runner_scores.score then excluded.outfit else lumiwild_private.runner_scores.outfit end,updated_at=now();
 end if;
 if op not in ('submit','leaderboard') then raise exception 'Unknown operation';end if;
 select coalesce(jsonb_agg(jsonb_build_object('name',x.pet_name,'code',x.code,'score',x.score,'distance',x.distance,'board',x.board,'outfit',x.outfit,'me',x.user_id=u) order by x.score desc,x.distance desc,x.pet_name),'[]'::jsonb)
 into result from (
  select p.user_id,p.pet_name,p.code,coalesce(r.score,0) score,coalesce(r.distance,0) distance,coalesce(r.board,'leaf') board,coalesce(r.outfit,'none') outfit
  from lumiwild_private.card_profiles p left join lumiwild_private.runner_scores r on r.user_id=p.user_id and r.week_start=w
  where p.user_id=u or exists(select 1 from lumiwild_private.friend_requests f where f.status='accepted' and ((f.sender=u and f.receiver=p.user_id) or (f.receiver=u and f.sender=p.user_id)))
 ) x;
 return jsonb_build_object('week',w,'players',result);
end $$;

revoke all on function lumiwild_private.runner_social(text,jsonb) from public,anon,authenticated;
grant execute on function lumiwild_private.runner_social(text,jsonb) to authenticated;
create function public.lumiwild_runner(op text,payload jsonb default '{}'::jsonb) returns jsonb
language sql security invoker set search_path='' as $$select lumiwild_private.runner_social(op,payload)$$;
revoke all on function public.lumiwild_runner(text,jsonb) from public,anon,authenticated;
grant execute on function public.lumiwild_runner(text,jsonb) to authenticated;
