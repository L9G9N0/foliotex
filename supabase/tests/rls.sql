insert into auth.users values ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b');
create function expect_fail(q text) returns void language plpgsql as $$
begin
  begin execute q; exception when insufficient_privilege or foreign_key_violation then return; end;
  raise exception 'SECURITY HOLE: %', q;
end $$;
set role authenticated;
set test.uid = '00000000-0000-0000-0000-00000000000a';
select save_project('{"id":"11111111-1111-1111-1111-111111111111","title":"A only","description":"","category":"","tech":["C++"],"startDate":"","endDate":"","githubUrl":"","liveUrl":"","contributions":"","results":"","advisor":"","roleNotes":"","bullets":["x","y"]}');
insert into resume_versions (template, latex) values ('t', 'l');
select expect_fail('update resume_versions set latex = ''changed''');
set test.uid = '00000000-0000-0000-0000-00000000000b';
do $$ declare n int; begin
  if (select count(*) from projects) + (select count(*) from project_bullets) + (select count(*) from resume_versions) <> 0 then raise exception 'B can read A'; end if;
  update projects set title = 'hacked'; get diagnostics n = row_count; if n <> 0 then raise exception 'B updated A'; end if;
  delete from projects; get diagnostics n = row_count; if n <> 0 then raise exception 'B deleted A'; end if;
end $$;
select expect_fail($q$insert into project_bullets (project_id, position, body) values ('11111111-1111-1111-1111-111111111111', 9, 'intruder')$q$);
select expect_fail($q$insert into projects (user_id, title) values ('00000000-0000-0000-0000-00000000000a', 'forged')$q$);
set role anon;
select expect_fail('select * from projects');
