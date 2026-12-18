#!/usr/bin/env bash
# Run the database migration and security checks against a throwaway local
# Postgres (16 or newer). Needs initdb, pg_ctl and psql on PATH or in
# /usr/lib/postgresql/*/bin.
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
bin="$(dirname "$(command -v initdb 2>/dev/null || ls -d /usr/lib/postgresql/*/bin/initdb | tail -1)")"
dir="$(mktemp -d)"
trap '"$bin/pg_ctl" -D "$dir/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$dir"' EXIT
run() { if [ "$(id -u)" = 0 ]; then chown -R postgres "$dir"; su postgres -c "$*"; else bash -c "$*"; fi; }
run "'$bin/initdb' -D '$dir/data' -A trust -U postgres >/dev/null"
run "'$bin/pg_ctl' -D '$dir/data' -o '-k $dir -c listen_addresses=' -l '$dir/log' start >/dev/null"
psql_() { psql -h "$dir" -U postgres -v ON_ERROR_STOP=1 -q "$@"; }
psql_ -c 'create database studio_test'
psql_ -d studio_test -f "$here/supabase/tests/stub_auth.sql"
for f in "$here"/supabase/migrations/*.sql; do psql_ -d studio_test -f "$f"; done
psql_ -d studio_test -t -f "$here/supabase/tests/rls_test.sql" 2>&1 | grep -E "ok -|FAIL|ERROR|PASSED" | sed "s/^.*NOTICE: *//"
