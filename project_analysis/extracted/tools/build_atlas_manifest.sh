#!/usr/bin/env bash
# build_atlas_manifest.sh
# -----------------------------------------------------------------------------
# 1.9.8 hotfix-r27: scans assets/atlases/*.json and writes manifest.json so
# the prebuilt-atlas loader knows which atlases to fetch at runtime.
#
# Expected per-atlas files (TexturePacker hash format):
#   assets/atlases/atlas_hud.png
#   assets/atlases/atlas_hud.json
#   assets/atlases/atlas_drone.png
#   assets/atlases/atlas_drone.json
#   ...
#
# Usage:
#   bash tools/build_atlas_manifest.sh
set -euo pipefail

ATLAS_DIR="assets/atlases"
MANIFEST="$ATLAS_DIR/manifest.json"

if [ ! -d "$ATLAS_DIR" ]; then
  echo "No $ATLAS_DIR directory; nothing to do."
  exit 0
fi

# Find all atlas_*.json files (except manifest.json itself).
shopt -s nullglob
entries=()
for json in "$ATLAS_DIR"/atlas_*.json; do
  base="$(basename "$json" .json)"
  png="$ATLAS_DIR/$base.png"
  if [ ! -f "$png" ]; then
    echo "SKIP: $base.json has no matching $base.png"
    continue
  fi
  entries+=("    {\"key\":\"$base\",\"image\":\"$ATLAS_DIR/$base.png\",\"frames\":\"$ATLAS_DIR/$base.json\"}")
done

count=${#entries[@]}
joined="$(IFS=$',\n'; echo "${entries[*]}")"
now="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"

cat > "$MANIFEST" <<EOF
{
  "version": "atlas-manifest-v1.9.8-r27",
  "generatedAt": "$now",
  "atlases": [
$joined
  ]
}
EOF

echo "Wrote $MANIFEST with $count atlas(es)."
