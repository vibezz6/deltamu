#!/bin/bash
# inject-env.sh — decrypt real .env.local from pass and run "$@"
# Secrets live in ~/.password-store/simplework/supabase/.env.local.gpg
# Plaintext .env.local on disk is a stub (gitignored).

set -euo pipefail

GPG_ENV_FILE="/Users/clawbot/.password-store/simplework/supabase/.env.local.gpg"
GPG_RECIPIENT="45F4917C7ED9E5D5A15E4A818B9EB49135549322"

decrypted_env="$({
  gpg --batch --yes --pinentry-mode loopback --passphrase "" \
    --trust-model always \
    --decrypt \
    --recipient "$GPG_RECIPIENT" \
    "$GPG_ENV_FILE"
} 2>/dev/null)" || {
  dec_rc=$?
  echo "ERROR: inject-env.sh — GPG decrypt failed (rc=$dec_rc). Check that GPG key is present." >&2
  exit "$dec_rc"
}

while IFS= read -r line; do
  case "$line" in
    *=*) export "$line" ;;
  esac
done <<< "$decrypted_env"
unset decrypted_env

if [ "$#" -eq 0 ]; then
  return 0 2>/dev/null || exit 0
fi

if [[ "${BASH_SOURCE[0]}" != "$0" ]]; then
  return 0
fi

exec "$@"
