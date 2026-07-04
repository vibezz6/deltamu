#!/bin/bash
# inject-env.sh — decrypt real .env.local from pass and exec "$@"
# Secrets live in ~/.password-store/simplework/supabase/.env.local.gpg
# Plaintext .env.local on disk is a stub (gitignored).

TMP_ENV=$(mktemp)
trap "rm -f $TMP_ENV" EXIT

gpg --batch --yes --pinentry-mode loopback --passphrase "" \
    --trust-model always \
    --decrypt \
    --recipient 45F4917C7ED9E5D5A15E4A818B9EB49135549322 \
    --output "$TMP_ENV" \
    /Users/clawbot/.password-store/simplework/supabase/.env.local.gpg 2>/dev/null
dec_rc=$?
if [ $dec_rc -ne 0 ]; then
  echo "ERROR: inject-env.sh — GPG decrypt failed (rc=$dec_rc). Check that GPG key is present." >&2
  exit $dec_rc
fi

while IFS= read -r line; do
  case "$line" in
    *=*) export "$line" ;;
  esac
done < "$TMP_ENV"
unset TMP_ENV

exec "$@"
