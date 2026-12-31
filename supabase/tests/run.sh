#!/usr/bin/env bash
# Needs a local PostgreSQL 15+. Uses a throwaway database.
set -e
cd "$(dirname "$0")"
dropdb --if-exists rls_test; createdb rls_test
{ cat stub.sql ../migrations/0001_init.sql rls.sql; echo "reset role;"; cat ../migrations/0002_sync.sql rls2.sql; } | psql -q -v ON_ERROR_STOP=1 -d rls_test >/dev/null
echo "RLS checks passed"
