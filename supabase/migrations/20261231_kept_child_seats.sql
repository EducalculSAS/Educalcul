-- Enfants qui gardent l'accès quand la formule du parent en comprend moins que le compte (src/lib/access/childSeats.ts).
alter table public.users
  add column if not exists kept_child_ids bigint[],
  add column if not exists kept_children_locked boolean not null default false;
