-- Série des mini-jeux : les jours sont ceux de Paris, comme le quota et les fiches.
CREATE OR REPLACE FUNCTION public.minigame_played_days(p_user integer, p_games text[])
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  select coalesce(jsonb_object_agg(game_type, days), '{}'::jsonb)
  from (
    select game_type, jsonb_agg(distinct (created_at at time zone 'Europe/Paris')::date::text) as days
    from minigame_sessions
    where user_id = p_user and status = 'completed' and game_type = any(p_games)
      and created_at >= now() - interval '400 days'
    group by game_type
  ) t;
$function$;
