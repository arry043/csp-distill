#!/usr/bin/env bash
# Creates the public repo, pushes, sets topics, opens the issues and cuts v1.0.0.
# Run once, by hand, with gh logged in as vinay-tr. It stops at the first error.
set -euo pipefail
cd "$(dirname "$0")"

REPO=vinay-tr/csp-distill

[ "$(gh api user --jq .login)" = "vinay-tr" ] || { echo "gh is not logged in as vinay-tr" >&2; exit 1; }
[ "$(git branch --show-current)" = "main" ] || { echo "not on main" >&2; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "working tree is not clean" >&2; exit 1; }
npm test

gh repo create "$REPO" --public --source=. --remote=origin --push \
  --description "Turn a log of CSP report-only violations into a draft Content-Security-Policy, minus the browser-extension noise."
gh repo edit "$REPO" --add-topic csp,content-security-policy,security-headers,web-security,cli
gh api -X PUT "repos/$REPO/private-vulnerability-reporting" || echo "warning: enable private vulnerability reporting by hand" >&2

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
node scripts/split-issues.js "$tmp"
for title in "$tmp"/*.title; do
  gh issue create --repo "$REPO" --title "$(cat "$title")" --body-file "${title%.title}.body" --label "good first issue"
done

gh release create v1.0.0 --repo "$REPO" --target main --title "v1.0.0" \
  --notes "First release: NDJSON reports (report-uri and report-to) in, draft policy out. Includes a small PHP collector. See the README for limits."
