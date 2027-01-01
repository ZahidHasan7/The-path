#!/usr/bin/env bash
# 06_Plan 0.4 — the throwaway cluster recipe of 05_Schema Part D.
# Prints the connection string; stores it in no file (05_Schema D1).
set -euo pipefail

export PATH="$HOME/postgresql/bin:$PATH"

DB_DIR=/tmp/lseerah-db
PG_PORT=55432
DB_NAME=seerah_authoring

if [ ! -d "$DB_DIR" ]; then
  initdb -D "$DB_DIR" -U admin --auth=trust >/dev/null
fi

if ! pg_ctl -D "$DB_DIR" status >/dev/null 2>&1; then
  pg_ctl -D "$DB_DIR" -o "-p $PG_PORT -k /tmp" -l /tmp/lseerah.log start >/dev/null
fi

if ! psql -h 127.0.0.1 -p "$PG_PORT" -U admin -d postgres -tAc "select 1 from pg_database where datname = '$DB_NAME'" | grep -q 1; then
  createdb -h 127.0.0.1 -p "$PG_PORT" -U admin "$DB_NAME"
fi

echo "export DATABASE_URL=\"postgres://admin@127.0.0.1:$PG_PORT/$DB_NAME?sslmode=disable\""
