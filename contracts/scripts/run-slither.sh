#!/usr/bin/env bash
# Runs Slither on each vulnerability-class subdirectory and writes JSON
# findings under ./findings/. Intended to be re-run whenever contracts
# change so the dashboard can serve a stable snapshot.
set -uo pipefail

cd "$(dirname "$0")/.."

mkdir -p findings

for vuln_dir in src/[0-9][0-9]-*; do
    name=$(basename "$vuln_dir")
    echo "==> Slither: $name"
    slither "$vuln_dir" \
        --config-file slither.config.json \
        --json "findings/${name}.json" \
        > "findings/${name}.txt" 2>&1 || true
done

echo "Done. Findings in ./findings/"
