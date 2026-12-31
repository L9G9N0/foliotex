#!/usr/bin/env bash
# Needs local PostgreSQL 15+. Uses a throwaway database.
# Runs a normal upgrade, then one where company/role already exist. 0002 runs twice each time.
set -e
cd "$(dirname "$0")"
M=../migrations
for pre in "" "alter table applications add column company text, add column role text; insert into auth.users values ('00000000-0000-0000-0000-00000000000c'); insert into applications (user_id) values ('00000000-0000-0000-0000-00000000000c');"; do
  dropdb --if-exists rls_test; createdb rls_test
  { cat stub.sql $M/0001_init.sql; echo "$pre"; cat rls.sql; echo "reset role;"; cat $M/0002_sync.sql $M/0002_sync.sql rls2.sql; } |
    psql -q -v ON_ERROR_STOP=1 -d rls_test >/dev/null
done
echo "RLS and upgrade checks passed"
