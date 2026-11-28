#!/usr/bin/env bash
# Upload every DICOM file under a folder to the local Orthanc.
# Usage: scripts/load-dicom.sh /path/to/dicom [orthanc-url]
set -euo pipefail
DIR="${1:?usage: load-dicom.sh <folder> [orthanc-url]}"
URL="${2:-http://localhost:8042}"
count=0
while IFS= read -r -d '' f; do
  if curl -sf -X POST -H 'Content-Type: application/dicom' --data-binary "@$f" "$URL/instances" >/dev/null; then
    count=$((count + 1))
  fi
done < <(find "$DIR" -type f -print0)
echo "Uploaded $count files to $URL"
