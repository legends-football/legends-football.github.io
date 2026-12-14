alter table public.fan_predictions
  add column if not exists actual_home_goals smallint,
  add column if not exists actual_away_goals smallint;

create or replace function public.settle_fan_prediction(p_match_id text, p_home_score integer, p_away_score integer)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_prediction record; v_award integer; v_count integer := 0;
begin
  if coalesce(auth.role(), '') <> 'service_role' then raise exception 'forbidden'; end if;
  if p_match_id is null or p_home_score not between 0 and 30 or p_away_score not between 0 and 30 then raise exception 'invalid settlement data'; end if;
  for v_prediction in
    update public.fan_predictions
       set points = case
         when home_goals = p_home_score and away_goals = p_away_score then 30
         when sign(home_goals - away_goals) = sign(p_home_score - p_away_score) then 10
         else 0 end,
       actual_home_goals = p_home_score,
       actual_away_goals = p_away_score,
       settled_at = now()
     where match_id = p_match_id and settled_at is null
     returning user_id, points
  loop
    v_award := coalesce(v_prediction.points, 0);
    insert into public.fan_progress(user_id, credits, xp_total) values (v_prediction.user_id, v_award, v_award)
    on conflict (user_id) do update set credits = public.fan_progress.credits + excluded.credits,
      xp_total = public.fan_progress.xp_total + excluded.xp_total, updated_at = now();
    v_count := v_count + 1;
  end loop;
  return jsonb_build_object('match_id', p_match_id, 'settled_predictions', v_count);
end;
$$;
revoke all on function public.settle_fan_prediction(text, integer, integer) from public, anon, authenticated;
grant execute on function public.settle_fan_prediction(text, integer, integer) to service_role;
