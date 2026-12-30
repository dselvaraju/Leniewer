#!/usr/bin/env bash
# Builds the hosted demo: the Leniewer viewer as a static site plus a static
# DICOMweb export of freshly generated synthetic studies and the public,
# de-identified sample studies in samples/manifest.json. Output: demo-dist/
#
#   LENIEWER_DEMO_BASE=/Leniewer/ scripts/build-demo.sh
#   LENIEWER_DEMO_SAMPLES=0 scripts/build-demo.sh     # synthetic studies only
#
# Only synthetic data (tests/fixtures/generate_ct.py) and the manifest's
# public CC BY samples (scripts/fetch-samples.py, which checks every file is
# marked de-identified). Never point this at other patient data: everything in
# demo-dist/ is published.
set -euo pipefail
cd "$(dirname "$0")/.."

BASE="${LENIEWER_DEMO_BASE:-/}"
case "$BASE" in */) ;; *) BASE="$BASE/" ;; esac
OUT=demo-dist
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

node scripts/link-ohif.mjs

# App config: the normal Leniewer config with the demo data source on top, so
# the demo never drifts from what the product ships.
CONFIG=ohif/platform/app/public/config/leniewer-demo.js
{
  echo "window.LENIEWER_DEMO_BASE = '${BASE}';"
  cat config/leniewer.js
  cat config/demo/overrides.js
} > "$CONFIG"

pnpm -C ohif/platform/app exec cross-env NODE_ENV=production \
  APP_CONFIG=config/leniewer-demo.js PUBLIC_URL="$BASE" pnpm run build

rm -rf "$OUT"
cp -r ohif/platform/app/dist "$OUT"
node scripts/brand-dist.mjs "$OUT"
# Client-side routes (/reading, /viewer) on a static host: serve the app for
# unknown paths. GitHub Pages uses 404.html for that.
cp "$OUT/index.html" "$OUT/404.html"
# Source maps are not needed on the demo and would double its size.
find "$OUT" -name '*.map' -delete
touch "$OUT/.nojekyll"

# Synthetic studies: one patient with current CT, a PET series on the same
# frame of reference, a prior CT, plus a same-MRN study with another name for
# the identity mismatch check. Sized for a quick first load over the web.
python3 tests/fixtures/generate_ct.py "$WORK/fixtures" \
  --slices "${LENIEWER_DEMO_SLICES:-120}" --size "${LENIEWER_DEMO_SIZE:-256}" --mismatch-study \
  | tee "$WORK/uids.txt"

# Real images: public de-identified TCIA studies (CT, PET/CT with a prior, CR,
# DX, MR, MG, US), trimmed to a chest slab for the PET/CTs to keep the site
# light. Cached in samples-cache/ between runs.
INPUTS=("$WORK/fixtures")
if [ "${LENIEWER_DEMO_SAMPLES:-1}" != 0 ]; then
  python3 scripts/fetch-samples.py --demo "$WORK/samples" > "$WORK/samples.txt"
  INPUTS+=("$WORK/samples")
fi
python3 scripts/export-static-dicomweb.py "${INPUTS[@]}" --out "$OUT/dicom-web"

CURRENT=$(grep current= "$WORK/uids.txt" | cut -d= -f2)
PRIOR=$(grep prior= "$WORK/uids.txt" | cut -d= -f2)
SAMPLES=$( [ -f "$WORK/samples.txt" ] && sed 's/^\(.*\)=\(.*\)$/"\1":"\2"/' "$WORK/samples.txt" | paste -sd, - || true )
echo "{\"current\":\"$CURRENT\",\"prior\":\"$PRIOR\",\"samples\":{${SAMPLES}}}" > "$OUT/demo-studies.json"
# Sample sources, licenses and citations travel with the published data.
cp samples/README.md "$OUT/dicom-web/SAMPLES.md"
# The picture for shared links, when the site's public address is known.
if [ -n "${LENIEWER_SITE_URL:-}" ]; then node scripts/link-preview.mjs "$OUT" "$BASE"; fi
echo "Demo built in $OUT (base $BASE)"
echo "Reading view: ${BASE}reading?StudyInstanceUIDs=$CURRENT,$PRIOR"
