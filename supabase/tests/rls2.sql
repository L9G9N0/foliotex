reset role;
set role authenticated;
set test.uid = '00000000-0000-0000-0000-00000000000a';
insert into templates (name, source) values ('current', 'a');
set test.uid = '00000000-0000-0000-0000-00000000000b';
do $$ begin if exists (select 1 from templates) then raise exception 'B sees A template'; end if; end $$;
set test.uid = '00000000-0000-0000-0000-00000000000b';
insert into templates (name, source) values ('current', 'b');
select expect_fail($q$insert into applications (resume_version_id) select '22222222-2222-2222-2222-222222222222'$q$);
select delete_account();
reset role;
do $$ begin
  if exists (select 1 from auth.users where id = '00000000-0000-0000-0000-00000000000b') or (select count(*) from templates where source = 'b') <> 0 or (select count(*) from templates) <> 1 then raise exception 'B not erased'; end if;
  if (select count(*) from projects) <> 1 or (select count(*) from resume_versions) <> 1 then raise exception 'A lost data'; end if;
end $$;
set role anon;
select expect_fail('select delete_account()');
