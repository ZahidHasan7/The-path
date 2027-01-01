#!/usr/bin/env bash
# 06_Plan 0.4 — teardown of the 05_Schema Part D throwaway cluster.
set -euo pipefail

export PATH="$HOME/postgresql/bin:$PATH"

DB_DIR=/tmp/lseerah-db

if [ -d "$DB_DIR" ]; then
  pg_ctl -D "$DB_DIR" stop -m fast >/dev/null 2>&1 || true
  rm -rf "$DB_DIR"
fi

rm -f /tmp/lseerah.log
