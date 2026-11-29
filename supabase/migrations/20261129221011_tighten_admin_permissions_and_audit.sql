-- Keep initial deployments with no assigned owner usable. Once an owner exists,
-- membership changes must preserve one active owner.
begin;

create schema if not exists website_private;
revoke all on schema website_private from public, anon, authenticated, service_role;
grant usage on schema website_private to authenticated;

create function website_private.is_active_owner()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select from public.admin_users
    where user_id = (select auth.uid()) and role = 'owner' and status = 'active'
  );
$$;
revoke all on function website_private.is_active_owner() from public, anon, authenticated, service_role;
grant execute on function website_private.is_active_owner() to authenticated;

drop policy "Owners and admins can insert admin users" on public.admin_users;
create policy "Manage invitations by role" on public.admin_users for insert to authenticated
with check (public.is_site_owner_or_admin() and (role <> 'owner' or website_private.is_active_owner()));

drop policy "Owners and admins can update admin users" on public.admin_users;
create policy "Manage memberships by role" on public.admin_users for update to authenticated
using (public.is_site_owner_or_admin() and (role <> 'owner' or website_private.is_active_owner()))
with check (public.is_site_owner_or_admin() and (role <> 'owner' or website_private.is_active_owner()));

drop policy "Owners and admins can delete admin users" on public.admin_users;
create policy "Remove memberships by role" on public.admin_users for delete to authenticated
using (public.is_site_owner_or_admin() and (role <> 'owner' or website_private.is_active_owner()));

lock table public.admin_users in share row exclusive mode;
create table website_private.owner_guard (
  singleton boolean primary key check (singleton),
  active_owners bigint not null check (active_owners >= 0)
);
revoke all on website_private.owner_guard from public, anon, authenticated, service_role;
insert into website_private.owner_guard
select true, count(*) from public.admin_users where role = 'owner' and status = 'active';

create function website_private.guard_owner_count()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  delta bigint := 0;
begin
  if tg_op = 'TRUNCATE' then
    if exists (select from website_private.owner_guard where active_owners > 0) then
      raise exception 'At least one active owner must remain' using errcode = '23514';
    end if;
    return null;
  end if;
  if tg_op in ('INSERT', 'UPDATE') then
    select count(*) into delta from new_members where role = 'owner' and status = 'active';
  end if;
  if tg_op in ('DELETE', 'UPDATE') then
    delta := delta - (select count(*) from old_members where role = 'owner' and status = 'active');
  end if;
  if delta <> 0 then
    -- The UPDATE serializes concurrent changes to different membership rows.
    -- At READ COMMITTED its condition is rechecked after any lock wait.
    update website_private.owner_guard set active_owners = active_owners + delta
    where singleton and active_owners + delta > 0;
    if not found then
      raise exception 'At least one active owner must remain' using errcode = '23514';
    end if;
  end if;
  return null;
end;
$$;
revoke all on function website_private.guard_owner_count() from public, anon, authenticated, service_role;
create trigger guard_owner_insert after insert on public.admin_users
referencing new table as new_members for each statement execute function website_private.guard_owner_count();
create trigger guard_owner_update after update on public.admin_users
referencing old table as old_members new table as new_members for each statement execute function website_private.guard_owner_count();
create trigger guard_owner_delete after delete on public.admin_users
referencing old table as old_members for each statement execute function website_private.guard_owner_count();
create trigger guard_owner_truncate before truncate on public.admin_users
for each statement execute function website_private.guard_owner_count();

-- The service-role intake continues to insert; a signed-in editor cannot
-- access correspondence. Owners and admins may triage it without rewriting it.
drop policy "Admins can manage submissions" on public.submissions;
revoke insert, update on public.submissions from authenticated;
grant update (status) on public.submissions to authenticated;
create policy "Read correspondence" on public.submissions for select to authenticated
using (public.is_site_owner_or_admin());
create policy "Triage correspondence" on public.submissions for update to authenticated
using (public.is_site_owner_or_admin()) with check (public.is_site_owner_or_admin());
create policy "Owner deletes correspondence" on public.submissions for delete to authenticated
using (website_private.is_active_owner());

-- Historical records may have been authored by clients. Preserve their
-- provenance. New records contain no message bodies or content snapshots.
alter table public.content_audit_log add column database_recorded boolean not null default false;
drop policy "Admins can insert audit log" on public.content_audit_log;
drop policy "Admins can read audit log" on public.content_audit_log;
revoke all on public.content_audit_log from anon, authenticated, service_role;
grant select on public.content_audit_log to authenticated, service_role;
create policy "Owners and admins read audit history" on public.content_audit_log
for select to authenticated using (public.is_site_owner_or_admin());

create function website_private.record_change()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.content_audit_log (actor_user_id, action, table_name, record_id, created_at, database_recorded)
  values (auth.uid(), tg_op, tg_table_name,
          case when tg_op = 'DELETE' then old.id else new.id end,
          clock_timestamp(), true);
  return null;
end;
$$;
revoke all on function website_private.record_change() from public, anon, authenticated, service_role;
do $$
declare
  target text;
begin
  foreach target in array array[
    'admin_users', 'site_settings', 'social_links', 'projects', 'project_links',
    'project_media', 'project_detail_sections', 'project_randomizer_settings',
    'project_randomizer_items', 'content_pages', 'content_blocks', 'tracker_status_cards',
    'tracker_focus_areas', 'tracker_operating_pillars', 'tracker_roadmap_items', 'submissions'
  ] loop
    execute format('create trigger record_change after insert or update or delete on public.%I
                    for each row execute function website_private.record_change()', target);
    -- API roles perform row-level changes, so every mutation can be attributed.
    execute format('revoke truncate, trigger on public.%I from service_role', target);
  end loop;
end;
$$;
commit;
