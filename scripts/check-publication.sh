#!/usr/bin/env bash
# Pre-publication check. Fails if the tree contains a secret-like string or a
# wording the project does not use in public. Optional: a private pattern file
# kept outside the repository, passed as OLTA_PRIVATE_PATTERNS=<path>.
set -u
cd "$(dirname "$0")/.."
fail=0
files=$(git ls-files 2>/dev/null)
[ -z "$files" ] && files=$(find . -type f -not -path './.git/*' -not -path '*/node_modules/*' | sed 's#^\./##')
files=$(echo "$files" | grep -v -E '^(LICENSE|LICENSE-docs)$|package-lock\.json$|scripts/check-publication\.sh$')

check() { # label, extended regex, extra grep flags
  hits=$(echo "$files" | xargs grep -n -E $3 -- "$2" 2>/dev/null)
  if [ -n "$hits" ]; then echo "== $1"; echo "$hits" | head -20; fail=1; fi
}

# Secret-like strings
check 'Stellar secret seed' '\bS[A-Z2-7]{55}\b' ''
check 'hex private key' '(private|secret|priv)[_ -]?key["'"'"' ]*[:=]["'"'"' ]*(0x)?[0-9a-fA-F]{64}' '-i'
check 'Solana keypair array' '\[([0-9]{1,3},){63}[0-9]{1,3}\]' ''
check 'JWT' 'eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.' ''
check 'mnemonic' '(mnemonic|seed phrase)' '-i'

# Public wording rules
check 'status wording' '\b(live on|is live|mainnet live|audited by|fully audited|guaranteed)\b' '-i'
check 'offer wording' '\b(invest now|apy|yield farming|earn up to|returns of|buy now)\b' '-i'
check 'em dash' $'—' ''

if [ -n "${OLTA_PRIVATE_PATTERNS:-}" ]; then
  while IFS= read -r p || [ -n "$p" ]; do
    p="${p//$'\r'/}"
    case "$p" in ''|'#'*) continue ;; esac
    hits=$(echo "$files" | xargs grep -n -i -E -- "$p" 2>/dev/null)
    if [ -n "$hits" ]; then echo "== private pattern: $p"; echo "$hits" | head -5; fail=1; fi
  done < "$OLTA_PRIVATE_PATTERNS"
fi

if [ $fail -eq 0 ]; then echo "check-publication: clean"; else echo "check-publication: FAILED"; fi
exit $fail
