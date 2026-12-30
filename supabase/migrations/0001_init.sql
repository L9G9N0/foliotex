-- Every private row carries user_id; composite keys stop a child pointing at another user's parent.
create table profiles (user_id uuid primary key references auth.users on delete cascade, display_name text, created_at timestamptz not null default now(), updated_at timestamptz not null default now());

do $$
declare t text; body text;
begin
  for t, body in values
    ('projects', $c$title text not null check (length(trim(title)) > 0), description text not null default '', category text not null default '',
      tech text[] not null default '{}', start_date text not null default '' check (start_date ~ '^(\d{4}-\d{2})?$'),
      end_date text not null default '' check (end_date ~ '^(\d{4}-\d{2})?$'), github_url text not null default '', live_url text not null default '',
      contributions text not null default '', results text not null default '', advisor text not null default '', role_notes text not null default ''$c$),
    ('project_bullets', $c$project_id uuid not null, position int not null, body text not null, unique (user_id, project_id, position),
      foreign key (user_id, project_id) references projects (user_id, id) on delete cascade$c$),
    ('skills', $c$name text not null, unique (user_id, name)$c$),
    ('project_skills', $c$project_id uuid not null, skill_id uuid not null, unique (user_id, project_id, skill_id),
      foreign key (user_id, project_id) references projects (user_id, id) on delete cascade,
      foreign key (user_id, skill_id) references skills (user_id, id) on delete cascade$c$),
    ('templates', $c$name text not null, source text not null$c$),
    ('job_descriptions', $c$company text not null default '', role text not null default '', body text not null$c$),
    ('resume_versions', $c$company text not null default '', role text not null default '', jd text not null default '', template text not null, latex text not null$c$),
    ('resume_projects', $c$resume_version_id uuid not null, position int not null, snapshot jsonb not null,
      foreign key (user_id, resume_version_id) references resume_versions (user_id, id) on delete cascade$c$),
    ('applications', $c$resume_version_id uuid, stage text not null default 'Interested' check (stage in
      ('Interested','Applied','Online assessment','Interview','Shortlisted','Rejected','Offer received')),
      foreign key (user_id, resume_version_id) references resume_versions (user_id, id) on delete set null (resume_version_id)$c$)
  loop
    execute format('create table %I (id uuid not null default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), %s, primary key (user_id, id))', t, body);
  end loop;

  foreach t in array array['profiles','projects','project_bullets','skills','project_skills','templates','job_descriptions','resume_versions','resume_projects','applications'] loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy own_rows on %I to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('revoke all on %I from anon, authenticated', t);
    execute format('grant select, insert, delete on %I to authenticated', t);
    -- Snapshots get no update grant, so they are immutable.
    if t not in ('resume_versions','resume_projects') then execute format('grant update on %I to authenticated', t); end if;
  end loop;
end $$;

create index on applications (user_id, resume_version_id);
create index on project_skills (user_id, skill_id);
create index on resume_projects (user_id, resume_version_id);

-- One transaction for a project and its bullets. security invoker keeps RLS in force.
create function save_project(p jsonb) returns void language plpgsql security invoker set search_path = public as $$
declare pid uuid := (p->>'id')::uuid;
begin
  insert into projects (id, title, description, category, tech, start_date, end_date, github_url, live_url, contributions, results, advisor, role_notes)
  values (pid, p->>'title', p->>'description', p->>'category', array(select jsonb_array_elements_text(p->'tech')), p->>'startDate', p->>'endDate',
    p->>'githubUrl', p->>'liveUrl', p->>'contributions', p->>'results', p->>'advisor', p->>'roleNotes')
  on conflict (user_id, id) do update set title = excluded.title, description = excluded.description, category = excluded.category, tech = excluded.tech,
    start_date = excluded.start_date, end_date = excluded.end_date, github_url = excluded.github_url, live_url = excluded.live_url,
    contributions = excluded.contributions, results = excluded.results, advisor = excluded.advisor, role_notes = excluded.role_notes, updated_at = now();
  delete from project_bullets where project_id = pid and user_id = auth.uid();
  insert into project_bullets (project_id, position, body) select pid, n, v from jsonb_array_elements_text(p->'bullets') with ordinality as x(v, n);
end $$;
revoke execute on function save_project from public, anon;
grant execute on function save_project to authenticated;
