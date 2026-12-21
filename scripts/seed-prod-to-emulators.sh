#!/usr/bin/env sh
set -eu

if [ "$#" -lt 1 ] || [ "$#" -gt 2 ] || { [ "$#" -eq 2 ] && [ "$2" != "--dry-run" ]; }; then
  echo "Usage: $0 <absolute-service-account-path | --fixtures> [--dry-run]" >&2
  exit 1
fi

source_arg=$1
shift
if [ "$source_arg" = "--fixtures" ]; then
  set -- frontend-dev node scripts/seed-prod-to-emulators.mjs --fixtures "$@"
else
  if [ ! -f "$source_arg" ]; then
    echo "Service account file not found." >&2
    exit 1
  fi
  set -- -v "$source_arg:/tmp/seed-source.json:ro" frontend-dev node scripts/seed-prod-to-emulators.mjs /tmp/seed-source.json "$@"
fi

exec docker compose run --rm --no-deps -e SEED_EMULATOR_HOST=firebase-emulators "$@"
