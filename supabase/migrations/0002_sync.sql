-- Incremental: run once, after 0001. Adds columns and functions; removes no data.
alter table resume_versions add column projects jsonb not null default '[]';
alter table applications add column company text not null default '', add column role text not null default '';
alter table templates add constraint templates_user_name unique (user_id, name);

-- Runs as owner, but can only ever delete the caller. Every table cascades from auth.users.
create function delete_account() returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke execute on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
