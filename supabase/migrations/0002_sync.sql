-- Incremental and safe to rerun. Run after 0001. Removes no data.
alter table resume_versions add column if not exists projects jsonb not null default '[]';
alter table applications add column if not exists company text default '', add column if not exists role text default '';
-- Columns that already existed may be nullable or lack a default.
update applications set company = coalesce(company, ''), role = coalesce(role, '') where company is null or role is null;
alter table applications alter column company set default '', alter column company set not null,
  alter column role set default '', alter column role set not null;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'templates_user_name' and conrelid = 'public.templates'::regclass) then
    alter table public.templates add constraint templates_user_name unique (user_id, name);
  end if;
end $$;

-- Runs as owner, but can only ever delete the caller. Every table cascades from auth.users.
create or replace function delete_account() returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke execute on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
