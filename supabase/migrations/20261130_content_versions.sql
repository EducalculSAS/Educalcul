-- Historique des versions : avant toute modification du contenu d'un exercice, d'un quiz ou d'un cours, la base garde l'ancienne
-- version 30 jours (15 au plus par élément). Complète la corbeille (suppressions) : ici ce sont les ÉCRASEMENTS qu'on peut annuler
-- (import d'un fichier qui remplace un contenu, enregistrement d'un éditeur ouvert sur le mauvais élément, etc.).
-- Rien à appeler côté application pour garder une version : le déclencheur le fait pour toute modification, d'où qu'elle vienne.

create table if not exists public.content_versions (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('exercise', 'quiz', 'course')),
  original_id bigint not null,
  title text,
  level text,
  data jsonb not null,
  saved_at timestamptz not null default now(),
  purge_at timestamptz not null default now() + interval '30 days'
);

create index if not exists content_versions_item_idx on public.content_versions (kind, original_id, saved_at desc);
create index if not exists content_versions_purge_idx on public.content_versions (purge_at);

-- Même protection que la corbeille : aucune lecture ni écriture hors service (clé serveur des routes admin).
alter table public.content_versions enable row level security;
revoke all on public.content_versions from anon, authenticated;

-- Garde l'ancienne ligne quand le titre, la description ou le contenu change réellement.
create or replace function public.capture_content_version()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
declare
  k text;
  jo jsonb := to_jsonb(old);
  jn jsonb := to_jsonb(new);
  last_content jsonb;
begin
  if (jo -> 'content_json') is not distinct from (jn -> 'content_json')
     and (jo -> 'title') is not distinct from (jn -> 'title')
     and (jo -> 'question') is not distinct from (jn -> 'question')
     and (jo -> 'description') is not distinct from (jn -> 'description') then
    return new;
  end if;

  k := case tg_table_name when 'courses' then 'course' when 'exercises' then 'exercise' else 'quiz' end;

  -- Pas de doublon : si la dernière version gardée a exactement ce contenu et ce titre, elle suffit.
  select v.data into last_content
  from public.content_versions v
  where v.kind = k and v.original_id = old.id
  order by v.saved_at desc
  limit 1;
  if last_content is not null
     and (last_content -> 'content_json') is not distinct from (jo -> 'content_json')
     and (last_content -> 'title') is not distinct from (jo -> 'title')
     and (last_content -> 'question') is not distinct from (jo -> 'question')
     and (last_content -> 'description') is not distinct from (jo -> 'description') then
    return new;
  end if;

  insert into public.content_versions (kind, original_id, title, level, data)
  values (k, old.id, old.title, coalesce(jo ->> 'level', jo ->> 'grade_level'), jo);

  -- 15 versions au plus par élément : les plus anciennes partent.
  delete from public.content_versions
  where kind = k and original_id = old.id
    and id in (
      select id from public.content_versions
      where kind = k and original_id = old.id
      order by saved_at desc
      offset 15
    );

  return new;
end;
$$;

drop trigger if exists version_capture on public.exercises;
create trigger version_capture
  before update of title, question, description, content_json on public.exercises
  for each row execute function public.capture_content_version();

drop trigger if exists version_capture on public.quizzes;
create trigger version_capture
  before update of title, description, content_json on public.quizzes
  for each row execute function public.capture_content_version();

drop trigger if exists version_capture on public.courses;
create trigger version_capture
  before update of title, description, content_json on public.courses
  for each row execute function public.capture_content_version();

-- Liste des versions d'un élément, avec de quoi les reconnaître : nombre de questions (de leçons pour un cours) et début du contenu.
create or replace function public.list_content_versions(p_kind text, p_id bigint)
returns table (id uuid, saved_at timestamptz, purge_at timestamptz, title text, item_count integer, excerpt text)
language sql
stable
security definer
set search_path to ''
as $$
  select
    v.id,
    v.saved_at,
    v.purge_at,
    v.title,
    case
      when jsonb_typeof(v.data -> 'content_json') <> 'array' then 0
      when v.kind = 'exercise' then coalesce((
        select sum(case when jsonb_typeof(pg.value -> 'blocks') = 'array' then jsonb_array_length(pg.value -> 'blocks') else 0 end)
        from jsonb_array_elements(v.data -> 'content_json') pg
      ), 0)::integer
      when v.kind = 'quiz' then jsonb_array_length(v.data -> 'content_json')
      else coalesce((
        select sum(case when jsonb_typeof(ch.value -> 'lessons') = 'array' then jsonb_array_length(ch.value -> 'lessons') else 0 end)
        from jsonb_array_elements(v.data -> 'content_json') ch
      ), 0)::integer
    end as item_count,
    left(btrim(regexp_replace(coalesce(
      case v.kind
        when 'exercise' then v.data #>> '{content_json,0,blocks,0,content}'
        when 'quiz' then v.data #>> '{content_json,0,text}'
        else v.data #>> '{content_json,0,lessons,0,title}'
      end, ''), '<[^>]*>', ' ', 'g')), 140) as excerpt
  from public.content_versions v
  where v.kind = p_kind and v.original_id = p_id and v.purge_at > now()
  order by v.saved_at desc;
$$;

-- Remet une ancienne version : titre, description et contenu seulement (le statut, le dossier et les réglages restent ceux d'aujourd'hui).
-- L'état actuel est gardé à son tour par le déclencheur : une restauration peut elle-même être annulée.
create or replace function public.restore_content_version(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare
  v public.content_versions%rowtype;
  n integer;
begin
  select * into v from public.content_versions where id = p_id and purge_at > now() for update;
  if not found then
    raise exception 'Version introuvable (trop ancienne ou déjà supprimée)';
  end if;

  if v.kind = 'exercise' then
    update public.exercises set title = v.data ->> 'title', question = v.data ->> 'question', description = v.data ->> 'description', content_json = v.data -> 'content_json' where id = v.original_id;
  elsif v.kind = 'quiz' then
    update public.quizzes set title = v.data ->> 'title', description = v.data ->> 'description', content_json = v.data -> 'content_json' where id = v.original_id;
  else
    update public.courses set title = v.data ->> 'title', description = v.data ->> 'description', content_json = v.data -> 'content_json' where id = v.original_id;
  end if;
  get diagnostics n = row_count;
  if n = 0 then
    raise exception 'Le contenu d''origine n''existe plus : cherche-le dans la corbeille et restaure-le d''abord';
  end if;

  return jsonb_build_object('kind', v.kind, 'original_id', v.original_id, 'title', v.data ->> 'title', 'saved_at', v.saved_at);
end;
$$;

create or replace function public.purge_content_versions()
returns integer
language plpgsql
security definer
set search_path to ''
as $$
declare n integer;
begin
  delete from public.content_versions where purge_at <= now();
  get diagnostics n = row_count;
  return n;
end;
$$;

-- Fonctions réservées au service (routes admin), comme celles de la corbeille.
revoke all on function public.capture_content_version() from public, anon, authenticated;
revoke all on function public.list_content_versions(text, bigint) from public, anon, authenticated;
revoke all on function public.restore_content_version(uuid) from public, anon, authenticated;
revoke all on function public.purge_content_versions() from public, anon, authenticated;
grant execute on function public.list_content_versions(text, bigint) to service_role;
grant execute on function public.restore_content_version(uuid) to service_role;
grant execute on function public.purge_content_versions() to service_role;

select cron.schedule('versions-purge', '41 3 * * *', 'select public.purge_content_versions()');
