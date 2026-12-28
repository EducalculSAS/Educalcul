-- Supprimer un cours emportait ses dossiers d'exercices et de quiz (ON DELETE CASCADE) : leur contenu retombait à la racine.
-- Désormais les dossiers restent en place, marqués par deleted_course_id (libellé « Cours supprimé » dans l'admin) ;
-- si le cours est restauré depuis la corbeille, dossiers, exercices et quiz lui sont rattachés de nouveau.

alter table public.exercise_folders add column if not exists deleted_course_id bigint;
alter table public.quiz_folders add column if not exists deleted_course_id bigint;

alter table public.exercise_folders drop constraint exercise_folders_course_id_fkey,
  add constraint exercise_folders_course_id_fkey foreign key (course_id) references public.courses(id) on delete set null;
alter table public.quiz_folders drop constraint quiz_folders_course_id_fkey,
  add constraint quiz_folders_course_id_fkey foreign key (course_id) references public.courses(id) on delete set null;

create or replace function public.mark_folders_of_deleted_course()
returns trigger language plpgsql security definer set search_path to '' as $$
begin
  update public.exercise_folders set course_id = null, deleted_course_id = old.id where course_id = old.id;
  update public.quiz_folders set course_id = null, deleted_course_id = old.id where course_id = old.id;
  return old;
end;
$$;

create or replace function public.relink_folders_of_restored_course()
returns trigger language plpgsql security definer set search_path to '' as $$
begin
  update public.exercises e set course_id = new.id from public.exercise_folders f
    where f.id = e.folder_id and f.deleted_course_id = new.id and e.course_id is null;
  update public.quizzes q set course_id = new.id from public.quiz_folders f
    where f.id = q.folder_id and f.deleted_course_id = new.id and q.course_id is null;
  update public.exercise_folders set course_id = new.id, deleted_course_id = null where deleted_course_id = new.id;
  update public.quiz_folders set course_id = new.id, deleted_course_id = null where deleted_course_id = new.id;
  return new;
end;
$$;

revoke all on function public.mark_folders_of_deleted_course() from public, anon, authenticated;
revoke all on function public.relink_folders_of_restored_course() from public, anon, authenticated;

drop trigger if exists keep_folders_on_delete on public.courses;
create trigger keep_folders_on_delete before delete on public.courses
  for each row execute function public.mark_folders_of_deleted_course();
drop trigger if exists relink_folders_on_restore on public.courses;
create trigger relink_folders_on_restore after insert on public.courses
  for each row execute function public.relink_folders_of_restored_course();

notify pgrst, 'reload schema';
