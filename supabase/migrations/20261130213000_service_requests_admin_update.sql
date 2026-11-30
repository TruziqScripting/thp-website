-- Admin workflow for public website service requests (Project THP).
-- Adds updated_at, a new status set (new | in_progress | done), an admin-only
-- UPDATE path limited to status/updated_at, and realtime for the admin view.
-- The insert guard trigger (service_requests_guard) stays as it is.

-- 1. updated_at column
alter table public.service_requests
  add column if not exists updated_at timestamptz not null default now();

-- 2. Status set: map old values so existing rows stay valid, then swap the check
alter table public.service_requests
  drop constraint if exists service_requests_status_check;

update public.service_requests set status = 'in_progress' where status = 'read';
update public.service_requests set status = 'done' where status = 'archived';

alter table public.service_requests
  add constraint service_requests_status_check
  check (status in ('new', 'in_progress', 'done'));

comment on column public.service_requests.status is 'new | in_progress | done';

-- 3. Admin UPDATE: column-level grant plus RLS policy
revoke update on table public.service_requests from authenticated;
grant update (status, updated_at) on table public.service_requests to authenticated;

drop policy if exists service_requests_admin_update on public.service_requests;
create policy service_requests_admin_update
  on public.service_requests
  for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- 4. Guard: on INSERT stamp updated_at; on UPDATE stamp updated_at and reject
--    changes to any column other than status / updated_at.
create or replace function public.service_requests_update_guard()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if (to_jsonb(new) - 'status' - 'updated_at')
       is distinct from (to_jsonb(old) - 'status' - 'updated_at') then
      raise exception 'service_requests: only status can be changed'
        using errcode = '42501';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.service_requests_update_guard() from public;
grant execute on function public.service_requests_update_guard()
  to anon, authenticated, service_role;

drop trigger if exists service_requests_update_guard on public.service_requests;
create trigger service_requests_update_guard
  before insert or update on public.service_requests
  for each row
  execute function public.service_requests_update_guard();

-- 5. Realtime for the admin dashboard (RLS still applies to subscribers)
do $pub$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'service_requests'
     ) then
    alter publication supabase_realtime add table public.service_requests;
  end if;
end
$pub$;
