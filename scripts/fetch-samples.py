#!/usr/bin/env python3
"""Download the public, de-identified sample studies listed in samples/manifest.json.

The samples are real clinical images (CT, PET/CT, CR, DX, MR, MG, US) from The
Cancer Imaging Archive collections, fetched from the NCI Imaging Data Commons
public bucket over plain HTTPS (no account, no credentials). Every collection
used is CC BY, so redistribution is allowed with attribution; see
samples/README.md for sources, licenses and citations.

Nothing is committed: files land in a local cache (default samples-cache/,
ignored by git) and are reused on later runs.

    python3 scripts/fetch-samples.py                     # fill the cache
    python3 scripts/fetch-samples.py --demo OUT_DIR      # cache, then a trimmed copy for the hosted demo
    python3 scripts/fetch-samples.py --only chest-cr,breast-mg

Every file is checked before it is kept: it must belong to the series the
manifest names and must carry PatientIdentityRemoved = YES. A file that fails
either check stops the run.

Requires: pip install pydicom
"""
import argparse
import concurrent.futures as cf
import json
import os
import shutil
import sys
import tempfile
import time
import urllib.request
import xml.etree.ElementTree as ET

import pydicom

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MANIFEST = os.path.join(ROOT, "samples", "manifest.json")
S3_NS = "{http://s3.amazonaws.com/doc/2006-03-01/}"


def http_get(url, attempts=4):
    for i in range(attempts):
        try:
            with urllib.request.urlopen(url, timeout=120) as r:
                return r.read()
        except Exception as e:  # network hiccups: retry with backoff
            if i == attempts - 1:
                raise SystemExit(f"download failed: {url}: {e}")
            time.sleep(2 ** i)


def list_keys(bucket, prefix):
    keys, token = [], None
    while True:
        url = f"https://{bucket}.s3.amazonaws.com/?list-type=2&prefix={prefix}/"
        if token:
            url += "&continuation-token=" + urllib.request.quote(token)
        root = ET.fromstring(http_get(url))
        # Some series folders also hold a zero-byte placeholder object; skip it.
        keys += [
            c.findtext(S3_NS + "Key")
            for c in root.findall(S3_NS + "Contents")
            if c.findtext(S3_NS + "Key").endswith(".dcm") and int(c.findtext(S3_NS + "Size")) > 0
        ]
        if root.findtext(S3_NS + "IsTruncated") != "true":
            return keys
        token = root.findtext(S3_NS + "NextContinuationToken")


def check(path, series):
    ds = pydicom.dcmread(path, stop_before_pixels=True)
    if ds.SeriesInstanceUID != series["seriesInstanceUID"]:
        raise SystemExit(f"{path}: not part of series {series['id']}")
    if str(ds.get("PatientIdentityRemoved", "")).upper() != "YES":
        raise SystemExit(f"{path}: PatientIdentityRemoved is not YES; refusing to keep it")
    return ds


def fetch_series(series, cache):
    dest = os.path.join(cache, series["id"])
    have = [f for f in os.listdir(dest) if f.endswith(".dcm")] if os.path.isdir(dest) else []
    if len(have) == series["instances"]:
        return dest, False
    src = series["source"]
    keys = list_keys(src["bucket"], src["prefix"])
    if len(keys) != series["instances"]:
        raise SystemExit(f"{series['id']}: bucket lists {len(keys)} files, manifest expects {series['instances']}")
    tmp = tempfile.mkdtemp(prefix=series["id"] + ".", dir=cache)

    def one(key):
        path = os.path.join(tmp, os.path.basename(key))
        with open(path, "wb") as f:
            f.write(http_get(f"https://{src['bucket']}.s3.amazonaws.com/{key}"))
        check(path, series)

    with cf.ThreadPoolExecutor(8) as pool:
        list(pool.map(one, keys))
    shutil.rmtree(dest, ignore_errors=True)
    os.replace(tmp, dest)
    return dest, True


def demo_copy(series, src_dir, out):
    """Copy a series for the hosted demo, keeping only the slab in `demo.z`, if set."""
    dest = os.path.join(out, series["id"])
    os.makedirs(dest, exist_ok=True)
    z = (series.get("demo") or {}).get("z")
    kept = 0
    for name in sorted(os.listdir(src_dir)):
        path = os.path.join(src_dir, name)
        if z:
            pos = pydicom.dcmread(path, stop_before_pixels=True).ImagePositionPatient
            if not (z[0] <= float(pos[2]) <= z[1]):
                continue
        shutil.copy2(path, os.path.join(dest, name))
        kept += 1
    return kept


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--cache", default=os.path.join(ROOT, "samples-cache"))
    p.add_argument("--only", help="comma-separated series ids from the manifest")
    p.add_argument("--demo", metavar="OUT_DIR", help="also write the demo subset (trimmed slabs) here")
    a = p.parse_args()

    manifest = json.load(open(MANIFEST))
    series = manifest["series"]
    if a.only:
        wanted = set(a.only.split(","))
        unknown = wanted - {s["id"] for s in series}
        if unknown:
            raise SystemExit(f"unknown series id(s): {', '.join(sorted(unknown))}")
        series = [s for s in series if s["id"] in wanted]
    if a.demo:
        series = [s for s in series if (s.get("demo") or {}).get("include", True)]

    os.makedirs(a.cache, exist_ok=True)
    total = sum(s["sizeMB"] for s in series)
    print(f"{len(series)} series, about {total:.0f} MB, cache {a.cache}", file=sys.stderr)
    for s in series:
        path, fresh = fetch_series(s, a.cache)
        note = "downloaded" if fresh else "cached"
        line = f"{s['id']:<20} {s['modality']:<3} {s['instances']:>4} images  {note}"
        if a.demo:
            line += f", demo keeps {demo_copy(s, path, a.demo)}"
        print(line, file=sys.stderr)
    # Studies by role, for scripts that want to deep-link (stdout, key=value).
    for s in series:
        print(f"{s['id']}={s['studyInstanceUID']}")


if __name__ == "__main__":
    main()
