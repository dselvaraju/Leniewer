#!/usr/bin/env python3
"""Export DICOM files as a static, read-only DICOMweb tree for the hosted demo.

The tree can be served by any static file host (GitHub Pages for the demo) and
read by OHIF's DICOMweb data source with `staticWado: true`:

    <out>/studies/index.html                                  QIDO studies (JSON)
    <out>/studies/<study>/series/index.html                   QIDO series (JSON)
    <out>/studies/<study>/metadata                            WADO-RS study metadata
    <out>/studies/<study>/series/<series>/metadata            WADO-RS series metadata
    <out>/studies/<study>/series/<series>/instances/<sop>/frames/1   raw pixel data

List endpoints are written as `index.html` because a static host cannot serve a
file and a directory under the same name. A request to `.../studies` is
redirected to `.../studies/` and gets the JSON; OHIF's client parses the body
as JSON whatever the content type.

Only uncompressed (Explicit/Implicit VR Little Endian) single-frame or
multi-frame images are supported, which is what tests/fixtures/generate_ct.py
writes. Never run this on real patient data: the output is published.

Usage: python3 scripts/export-static-dicomweb.py IN_DIR [IN_DIR ...] --out OUT_DIR
Requires: pip install pydicom numpy
"""
import argparse
import json
import os
from collections import defaultdict

import pydicom

UNCOMPRESSED = {"1.2.840.10008.1.2", "1.2.840.10008.1.2.1"}

STUDY_TAGS = [
    "00080020", "00080030", "00080050", "00080090", "00081030",
    "00100010", "00100020", "00100021", "00100030", "00100040", "0020000D", "00200010",
]
SERIES_TAGS = [
    "00080021", "00080031", "00080060", "0008103E", "0020000D", "0020000E", "00200011",
]


def write_json(path, value):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as f:
        json.dump(value, f, separators=(",", ":"))


def pick(meta, tags):
    return {t: meta[t] for t in tags if t in meta}


def element(vr, value):
    return {"vr": vr, "Value": [value]}


def main():
    p = argparse.ArgumentParser()
    p.add_argument("inputs", nargs="+")
    p.add_argument("--out", required=True)
    a = p.parse_args()

    # study -> series -> [(instance metadata, frames)]
    studies = defaultdict(lambda: defaultdict(list))
    for root in a.inputs:
        for dirpath, _, files in os.walk(root):
            for name in sorted(files):
                if not name.endswith(".dcm"):
                    continue
                ds = pydicom.dcmread(os.path.join(dirpath, name))
                ts = str(ds.file_meta.TransferSyntaxUID)
                if ts not in UNCOMPRESSED:
                    raise SystemExit(f"{name}: transfer syntax {ts} is not supported")
                pixels = ds.PixelData
                frames = int(getattr(ds, "NumberOfFrames", 1) or 1)
                del ds.PixelData
                meta = ds.to_json_dict()
                meta["00020010"] = element("UI", "1.2.840.10008.1.2.1")
                meta["00083002"] = element("UI", "1.2.840.10008.1.2.1")
                size = len(pixels) // frames
                parts = [pixels[i * size:(i + 1) * size] for i in range(frames)]
                studies[ds.StudyInstanceUID][ds.SeriesInstanceUID].append((meta, parts))

    base = os.path.join(a.out, "studies")
    study_list = []
    for study_uid, series_map in studies.items():
        study_dir = os.path.join(base, study_uid)
        series_list, study_meta, modalities, n_instances = [], [], set(), 0
        for series_uid, instances in series_map.items():
            instances.sort(key=lambda x: x[0].get("00200013", {}).get("Value", [0])[0])
            metas = [m for m, _ in instances]
            series_dir = os.path.join(study_dir, "series", series_uid)
            for meta, parts in instances:
                sop = meta["00080018"]["Value"][0]
                for i, frame in enumerate(parts, start=1):
                    path = os.path.join(series_dir, "instances", sop, "frames", str(i))
                    os.makedirs(os.path.dirname(path), exist_ok=True)
                    with open(path, "wb") as f:
                        f.write(frame)
            write_json(os.path.join(series_dir, "metadata"), metas)
            study_meta.extend(metas)
            s = pick(metas[0], SERIES_TAGS)
            s["00201209"] = element("IS", len(metas))
            series_list.append(s)
            modalities.add(metas[0]["00080060"]["Value"][0])
            n_instances += len(metas)
        write_json(os.path.join(study_dir, "series", "index.html"), series_list)
        write_json(os.path.join(study_dir, "metadata"), study_meta)
        st = pick(study_meta[0], STUDY_TAGS)
        st["00080061"] = {"vr": "CS", "Value": sorted(modalities)}
        st["00201206"] = element("IS", len(series_list))
        st["00201208"] = element("IS", n_instances)
        study_list.append(st)
        print(f"study {study_uid}: {len(series_list)} series, {n_instances} instances")

    study_list.sort(key=lambda s: s.get("00080020", {}).get("Value", [""])[0], reverse=True)
    write_json(os.path.join(base, "index.html"), study_list)


if __name__ == "__main__":
    main()
