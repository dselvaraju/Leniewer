#!/usr/bin/env python3
"""Generate a synthetic CT patient with a current and a prior study (plus PET).

No real patient data: a sphere "lesion" inside a cylinder "body", so the
hanging protocol, MPR and perf tests have deterministic input.

Usage: python3 tests/fixtures/generate_ct.py OUT_DIR [--slices 200] [--size 512] [--no-pet]

The current study also gets a PET series on the same frame of reference, with
SUV-ready tags, so PET/CT fusion can be exercised.
Requires: pip install pydicom numpy
"""
import argparse
import datetime
import os

import numpy as np
from pydicom.dataset import FileDataset, FileMetaDataset
from pydicom.dataset import Dataset
from pydicom.sequence import Sequence
from pydicom.uid import (
    CTImageStorage,
    ExplicitVRLittleEndian,
    PositronEmissionTomographyImageStorage,
    generate_uid,
)

PATIENT_ID = "LENIEWER-SYN-001"  # overridden by --patient-id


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


def write_study(out_dir, slices, size, study_date, description, lesion_radius_mm,
                patient_name="Synthetic^Leniewer", birth_date="19700101"):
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
        ds.PatientName, ds.PatientID = patient_name, PATIENT_ID
        ds.PatientBirthDate, ds.PatientSex = birth_date, "O"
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
        # Acquisition and site tags so every overlay line is exercised in tests
        ds.InstitutionName = "Leniewer Synthetic Hospital"
        ds.KVP, ds.Exposure = 120, 200
        ds.SliceLocation = -i * 2.5
        ds.Rows = ds.Columns = size
        ds.SamplesPerPixel, ds.PhotometricInterpretation = 1, "MONOCHROME2"
        ds.BitsAllocated, ds.BitsStored, ds.HighBit, ds.PixelRepresentation = 16, 16, 15, 1
        ds.RescaleIntercept, ds.RescaleSlope = 0, 1
        ds.WindowCenter, ds.WindowWidth = 40, 400
        ds.PixelData = vol[i].tobytes()
        ds.save_as(os.path.join(out_dir, f"{i:04d}.dcm"), enforce_file_format=True)
    return study_uid, for_uid


def write_pet(out_dir, study_uid, for_uid, slices, ct_size, study_date, description):
    """PET series covering the CT field of view at 4x coarser in-plane sampling."""
    size = ct_size // 4
    spacing = 4.0
    series_uid = generate_uid()
    z, y, x = np.mgrid[0:slices, 0:size, 0:size]
    c = size / 2
    body = ((x - c) ** 2 + (y - c) ** 2) < (size * 0.42) ** 2
    vol = np.zeros((slices, size, size), dtype=np.uint16)
    vol[body] = 1200  # Bq/ml background uptake
    lz, ly, lx = slices / 2, c * 0.8, c * 1.2
    lesion = ((x - lx) ** 2 + (y - ly) ** 2 + ((z - lz) * 2.5 / spacing) ** 2) < (18 / spacing) ** 2
    vol[lesion] = 24000  # hot lesion matching the CT lesion
    os.makedirs(out_dir, exist_ok=True)
    for i in range(slices):
        meta = FileMetaDataset()
        meta.MediaStorageSOPClassUID = PositronEmissionTomographyImageStorage
        meta.MediaStorageSOPInstanceUID = generate_uid()
        meta.TransferSyntaxUID = ExplicitVRLittleEndian
        ds = FileDataset(None, {}, file_meta=meta, preamble=b"\0" * 128)
        ds.SOPClassUID = PositronEmissionTomographyImageStorage
        ds.SOPInstanceUID = meta.MediaStorageSOPInstanceUID
        ds.PatientName, ds.PatientID = "Synthetic^Leniewer", PATIENT_ID
        ds.PatientBirthDate, ds.PatientSex = "19700101", "O"
        ds.PatientWeight = 75
        ds.StudyInstanceUID, ds.SeriesInstanceUID = study_uid, series_uid
        ds.FrameOfReferenceUID = for_uid
        ds.StudyDate = ds.SeriesDate = ds.AcquisitionDate = study_date
        ds.StudyTime = ds.SeriesTime = ds.AcquisitionTime = "120000"
        ds.StudyDescription, ds.SeriesDescription = description, "PET AC"
        ds.AccessionNumber, ds.StudyID = study_date, "1"
        ds.Modality, ds.SeriesNumber, ds.InstanceNumber = "PT", 2, i + 1
        ds.ImagePositionPatient = [-ct_size / 2, -ct_size / 2, -i * 2.5]
        ds.ImageOrientationPatient = [1, 0, 0, 0, 1, 0]
        ds.SliceThickness, ds.PixelSpacing = 2.5, [spacing, spacing]
        ds.InstitutionName = "Leniewer Synthetic Hospital"
        ds.Rows = ds.Columns = size
        ds.SamplesPerPixel, ds.PhotometricInterpretation = 1, "MONOCHROME2"
        ds.BitsAllocated, ds.BitsStored, ds.HighBit, ds.PixelRepresentation = 16, 16, 15, 0
        ds.RescaleIntercept, ds.RescaleSlope = 0, 1
        ds.Units, ds.DecayCorrection, ds.CorrectedImage = "BQML", "START", ["ATTN", "DECY"]
        rp = Dataset()
        rp.Radiopharmaceutical = "Fluorodeoxyglucose"
        rp.RadiopharmaceuticalStartTime = "110000"
        rp.RadionuclideTotalDose = 370000000
        rp.RadionuclideHalfLife = 6586.2
        ds.RadiopharmaceuticalInformationSequence = Sequence([rp])
        ds.PixelData = vol[i].tobytes()
        ds.save_as(os.path.join(out_dir, f"{i:04d}.dcm"), enforce_file_format=True)


def main():
    p = argparse.ArgumentParser()
    p.add_argument("out_dir")
    p.add_argument("--slices", type=int, default=200)
    p.add_argument("--size", type=int, default=512)
    p.add_argument(
        "--mismatch-study",
        action="store_true",
        help="also write a short study with the same MRN but another name and birth date",
    )
    p.add_argument("--no-pet", action="store_true")
    p.add_argument("--patient-id", default=PATIENT_ID)
    a = p.parse_args()
    globals()["PATIENT_ID"] = a.patient_id
    today = datetime.date.today()
    prior = (today - datetime.timedelta(days=180)).strftime("%Y%m%d")
    prior_uid, _ = write_study(os.path.join(a.out_dir, "prior"), a.slices, a.size, prior, "CT Chest (prior)", 12)
    current_date = today.strftime("%Y%m%d")
    current_uid, current_for = write_study(os.path.join(a.out_dir, "current"), a.slices, a.size, current_date, "CT Chest", 18)
    if not a.no_pet:
        write_pet(os.path.join(a.out_dir, "current-pet"), current_uid, current_for, a.slices, a.size, current_date, "CT Chest")
    if a.mismatch_study:
        older = (today - datetime.timedelta(days=400)).strftime("%Y%m%d")
        write_study(os.path.join(a.out_dir, "mismatch"), 10, 128, older, "CT Head (other patient)", 6,
                    patient_name="Other^Person", birth_date="19851231")
    print(f"current={current_uid}\nprior={prior_uid}")


if __name__ == "__main__":
    main()
