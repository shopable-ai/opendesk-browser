#!/bin/bash
# Run from the repository root on the CFT154 Mac. Never write to the live
# installation, shared build receipts, shared provenance file or Git index.
set -euo pipefail
root=$(pwd -P)
output="$root/artifacts/webflow-e3-20261225"
test -d "$root/node_modules" || exit 1
mkdir -p "$output"
snapshot=$(mktemp -d "$output/rebuild-XXXXXXXX")
printf 'Snapshot %s\n' "$snapshot"
cp -cR src scripts projects examples schemas contracts native-agent task-packs vendor \
  official-tools official-pages manifest.json wxt.config.mjs package.json package-lock.json node_modules "$snapshot/"
mkdir -p "$snapshot/docs" "$snapshot/tests/environment"
cp -cR docs/contracts "$snapshot/docs/"
cp tests/environment/{page-subscription-registry,web-task-ingress,webflow-safety-recovery-r11-idb}.test.mjs "$snapshot/tests/environment/"
(
  cd "$snapshot"
  export OPENDESK_OUTPUT_GUARD_PORT=43672
  export OPENDESK_BUILD_EVIDENCE_DIR="$snapshot/docs/framework/evidence/wxt/builds"
  node scripts/build-page-edition-r245.mjs production
  node scripts/build.mjs production
)
node projects/webflow/tests/e3/driver.mjs --preflight "$snapshot/dist/production-developer"
node projects/webflow/tests/e3/standard.mjs --preflight "$snapshot/dist/production"
