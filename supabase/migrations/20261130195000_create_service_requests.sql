-- Public website service requests for Project THP.
-- NOT APPLIED. Commit only. Apply it yourself in the Supabase SQL editor
-- or with `supabase db push` against the project named in config.js.
--
-- Anonymous visitors may INSERT one row and cannot SELECT, UPDATE, or DELETE.
-- Authenticated admin read uses private.is_admin() when that helper already
-- exists, otherwise public.is_admin() (defined in thp-members, not created here).
-- If neither function exists, no admin SELECT policy is created and anon still
-- cannot read. Add the helper, then run the create policy statement in the
-- notice this migration prints.
--
-- Explicit grants are required because new tables are not always exposed to
-- the Data API automatically.

create table public.service_requests (
  id bigint generated always as identity primary key,
  name text not null,
  email text not null,
  service text not null,
  preferred_date date,
  message text not null,
  locale text not null default 'nl',
  status text not null default 'new',
  created_at timestamptz not null default now(),
  constraint service_requests_name_check check (
    char_length(name) <= 120
    and char_length(btrim(name)) between 1 and 120
  ),
  constraint service_requests_email_check check (
    char_length(email) between 3 and 254
    and email = btrim(email)
    and position('@' in email) > 1
    and position(' ' in email) = 0
  ),
  constraint service_requests_service_check check (service in (
    'intro-protocol',
    'the-pulse-within',
    'thp-experiences',
    'lifestyle',
    'events-meetups',
    'community',
    'apparel',
    'pulse'
  )),
  constraint service_requests_message_check check (char_length(message) between 1 and 4000),
  constraint service_requests_locale_check check (locale in ('nl', 'en')),
  constraint service_requests_status_check check (status in ('new', 'read', 'archived'))
);

comment on table public.service_requests is
  'Public website requests. anon may insert only. Read is for admins.';

comment on column public.service_requests.service is
  'intro-protocol | the-pulse-within | thp-experiences | lifestyle | events-meetups | community | apparel | pulse';

create index service_requests_created_at_idx
  on public.service_requests (created_at desc);

alter table public.service_requests enable row level security;

revoke all on table public.service_requests from public, anon, authenticated;
grant insert on table public.service_requests to anon;
grant select on table public.service_requests to authenticated;
grant select, insert, update, delete on table public.service_requests to service_role;

grant usage on sequence public.service_requests_id_seq to anon, service_role;

-- Every insert is a new request. Status changes happen later with UPDATE,
-- which this trigger does not touch. Do not use auth.role() here.
create or replace function public.service_requests_guard()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.status := 'new';
  new.created_at := now();
  return new;
end;
$$;

-- Trigger functions must be executable by the inserting role. The function is
-- not useful as an RPC (it expects trigger context). EXECUTE stays limited to
-- the roles that insert.
revoke all on function public.service_requests_guard() from public;
grant execute on function public.service_requests_guard() to anon, service_role;

create trigger service_requests_guard
  before insert on public.service_requests
  for each row
  execute function public.service_requests_guard();

create policy service_requests_anon_insert
  on public.service_requests
  for insert
  to anon
  with check (status = 'new');

-- No SELECT / UPDATE / DELETE policy for anon. RLS therefore denies those.

do $policy$
begin
  if to_regprocedure('private.is_admin()') is not null then
    execute $sql$
      create policy service_requests_admin_read
        on public.service_requests
        for select
        to authenticated
        using ((select private.is_admin()))
    $sql$;
  elsif to_regprocedure('public.is_admin()') is not null then
    execute $sql$
      create policy service_requests_admin_read
        on public.service_requests
        for select
        to authenticated
        using ((select public.is_admin()))
    $sql$;
  else
    raise notice 'service_requests: neither private.is_admin() nor public.is_admin() exists. Admin SELECT policy was not created. Anonymous users still cannot read rows. After the helper exists, run: create policy service_requests_admin_read on public.service_requests for select to authenticated using ((select private.is_admin()));';
  end if;
end
$policy$;
