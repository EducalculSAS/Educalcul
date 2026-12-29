-- Temps actif par élève, par jour et par contenu (vu par son parent). La durée est mesurée ici, jamais envoyée par le
-- navigateur : un signal crédite le temps écoulé depuis le signal précédent de l'élève, tous contenus confondus
-- (deux onglets ou un rechargement ne comptent donc jamais deux fois).
create table public.study_time (
  user_id bigint not null references public.users(id) on delete cascade,
  day date not null,
  kind text not null check (kind in ('course', 'exercise', 'quiz')),
  item_id bigint not null,
  seconds integer not null default 0,
  last_ping timestamptz not null,
  primary key (user_id, day, kind, item_id)
);
create index study_time_ping_idx on public.study_time (user_id, last_ping desc);
alter table public.study_time enable row level security;
revoke all on public.study_time from anon, authenticated;
grant all on public.study_time to service_role;

-- p_start : ouverture ou retour sur l'onglet, rien à créditer. Plus de 90 s sans signal (veille, coupure) : rien non plus.
create or replace function public.add_study_time(p_user bigint, p_kind text, p_item bigint, p_start boolean)
returns void language plpgsql set search_path = public as $$
declare
  v_now timestamptz;
  v_gap numeric;
begin
  perform pg_advisory_xact_lock(hashtext('study_time'), p_user::integer);
  v_now := clock_timestamp();
  select extract(epoch from v_now - max(last_ping)) into v_gap from public.study_time where user_id = p_user;
  insert into public.study_time (user_id, day, kind, item_id, seconds, last_ping)
  values (p_user, (v_now at time zone 'Europe/Paris')::date, p_kind, p_item,
          case when p_start or v_gap is null or v_gap > 90 then 0 else round(v_gap) end, v_now)
  on conflict (user_id, day, kind, item_id)
  do update set seconds = public.study_time.seconds + excluded.seconds, last_ping = excluded.last_ping;
end $$;
revoke execute on function public.add_study_time(bigint, text, bigint, boolean) from public, anon, authenticated;
grant execute on function public.add_study_time(bigint, text, bigint, boolean) to service_role;
