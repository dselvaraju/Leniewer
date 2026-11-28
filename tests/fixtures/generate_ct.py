#!/usr/bin/env python3
"""Generate a synthetic CT patient with a current and a prior study.

No real patient data: a sphere "lesion" inside a cylinder "body", so the
hanging protocol, MPR and perf tests have deterministic input.

Usage: python3 tests/fixtures/generate_ct.py OUT_DIR [--slices 200] [--size 512]
Requires: pip install pydicom numpy
"""
import argparse
import datetime
import os

import numpy as np
from pydicom.dataset import FileDataset, FileMetaDataset
from pydicom.uid import CTImageStorage, ExplicitVRLittleEndian, generate_uid

PATIENT_ID = "LENIEWER-SYN-001"


def make_volume(slices, size, lesion_radius_mm):
    z, y, x = np.mgrid[0:slices, 0:size, 0:size]
    c = size / 2
    body = ((x - c) ** 2 + (y - c) ** 2) < (size * 0.42) ** 2
    vol = np.full((slices, size, size), -1000, dtype=np.int16)  # air
    vol[body] = 40  # soft tissue
    spine = ((x - c) ** 2 + (y - c * 1.5) ** 2) < (size * 0.05) ** 2
    vol[spine] = 700  # bone
    lz, ly, lx = slices / 2, c * 0.8, c * 1.2
    lesion = ((x - lx) ** 2 + (y - ly) ** 2 + ((z - lz) * 2.5) ** 2) < lesion_radius_mm ** 2
    vol[lesion] = 120
    return vol


def write_study(out_dir, slices, size, study_date, description, lesion_radius_mm):
    study_uid, series_uid, for_uid = generate_uid(), generate_uid(), generate_uid()
    vol = make_volume(slices, size, lesion_radius_mm)
    os.makedirs(out_dir, exist_ok=True)
    for i in range(slices):
        meta = FileMetaDataset()
        meta.MediaStorageSOPClassUID = CTImageStorage
        meta.MediaStorageSOPInstanceUID = generate_uid()
        meta.TransferSyntaxUID = ExplicitVRLittleEndian
        ds = FileDataset(None, {}, file_meta=meta, preamble=b"\0" * 128)
        ds.SOPClassUID = CTImageStorage
        ds.SOPInstanceUID = meta.MediaStorageSOPInstanceUID
        ds.PatientName, ds.PatientID = "Synthetic^Leniewer", PATIENT_ID
        ds.PatientBirthDate, ds.PatientSex = "19700101", "O"
        ds.StudyInstanceUID, ds.SeriesInstanceUID = study_uid, series_uid
        ds.FrameOfReferenceUID = for_uid
        ds.StudyDate = ds.SeriesDate = study_date
        ds.StudyTime = ds.SeriesTime = "120000"
        ds.StudyDescription, ds.SeriesDescription = description, "Axial 2.5mm"
        ds.AccessionNumber, ds.StudyID = study_date, "1"
        ds.Modality, ds.SeriesNumber, ds.InstanceNumber = "CT", 1, i + 1
        ds.ImagePositionPatient = [-size / 2, -size / 2, -i * 2.5]
        ds.ImageOrientationPatient = [1, 0, 0, 0, 1, 0]
        ds.SliceThickness, ds.PixelSpacing = 2.5, [1, 1]
        ds.SliceLocation = -i * 2.5
        ds.Rows = ds.Columns = size
        ds.SamplesPerPixel, ds.PhotometricInterpretation = 1, "MONOCHROME2"
        ds.BitsAllocated, ds.BitsStored, ds.HighBit, ds.PixelRepresentation = 16, 16, 15, 1
        ds.RescaleIntercept, ds.RescaleSlope = 0, 1
        ds.WindowCenter, ds.WindowWidth = 40, 400
        ds.PixelData = vol[i].tobytes()
        ds.save_as(os.path.join(out_dir, f"{i:04d}.dcm"), enforce_file_format=True)
    return study_uid


def main():
    p = argparse.ArgumentParser()
    p.add_argument("out_dir")
    p.add_argument("--slices", type=int, default=200)
    p.add_argument("--size", type=int, default=512)
    a = p.parse_args()
    today = datetime.date.today()
    prior = (today - datetime.timedelta(days=180)).strftime("%Y%m%d")
    prior_uid = write_study(os.path.join(a.out_dir, "prior"), a.slices, a.size, prior, "CT Chest (prior)", 12)
    current_uid = write_study(os.path.join(a.out_dir, "current"), a.slices, a.size, today.strftime("%Y%m%d"), "CT Chest", 18)
    print(f"current={current_uid}\nprior={prior_uid}")


if __name__ == "__main__":
    main()
