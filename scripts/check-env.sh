#!/usr/bin/env bash
# 06_Plan 0.1 — pins the toolchain measured in 04_TRD §2. Fails, never warns.
set -euo pipefail

export PATH="$HOME/.nvm/versions/node/v24.21.0/bin:$PATH"
export PATH="$HOME/postgresql/bin:$PATH"

fail=0
missing() {
  echo "MISSING $1: want $2, found $3" >&2
  fail=1
}

node_v="$(node -v 2>/dev/null || true)"
[ "$node_v" = "v24.21.0" ] || missing node "v24.21.0" "${node_v:-nothing}"

npm_v="$(npm -v 2>/dev/null || true)"
[ "$npm_v" = "11.19.0" ] || missing npm "11.19.0" "${npm_v:-nothing}"

psql_v="$(psql --version 2>/dev/null | awk '{print $3}' || true)"
[ "$psql_v" = "15.7" ] || missing psql "15.7" "${psql_v:-nothing}"

if [ -n "${DATABASE_URL:-}" ] && [[ "$DATABASE_URL" == *":6543"* ]]; then
  echo "REFUSED DATABASE_URL: :6543 is the transaction pooler; use the direct connection or the session pooler (04_TRD §3.7)" >&2
  fail=1
fi

if [ "$fail" -ne 0 ]; then
  exit 1
fi

echo "node $node_v ok / npm $npm_v ok / psql $psql_v ok"
