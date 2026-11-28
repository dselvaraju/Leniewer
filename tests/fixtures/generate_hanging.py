#!/usr/bin/env python3
"""Generate synthetic mammography, chest X-ray and MR studies for the hanging protocols.

No real patient data: simple shapes with the DICOM tags that hanging protocols
read (laterality, view, patient orientation, series descriptions).

- MG: a current and a prior screening study, 4 views each (RCC, LCC, RMLO,
  LMLO) in one series. The prior's LCC is stored mirrored (PatientOrientation
  P\\R instead of A\\R), so the viewer must flip it to hang chest wall to
  chest wall.
- CR: a current chest study with PA and lateral, a prior with PA only, and
  an unrelated MR in between (for relevant-prior selection).
- MR: a brain study with a localizer plus T1 post-contrast, T2, FLAIR and DWI.

Usage: python3 tests/fixtures/generate_hanging.py OUT_DIR
Prints mg=, mg_prior=, cr=, cr_prior=, mr= and cr_other= StudyInstanceUIDs.
Requires: pip install pydicom numpy
"""
import argparse
import os

import numpy as np
from pydicom.dataset import Dataset, FileDataset, FileMetaDataset
from pydicom.sequence import Sequence
from pydicom.uid import (
    ComputedRadiographyImageStorage,
    DigitalMammographyXRayImageStorageForPresentation,
    ExplicitVRLittleEndian,
    MRImageStorage,
    generate_uid,
)

BIRTH = "19650312"


def base(sop_class, patient_id, name, study_uid, series_uid, date, study_desc, series_desc,
         modality, series_no, inst_no):
    meta = FileMetaDataset()
    meta.MediaStorageSOPClassUID = sop_class
    meta.MediaStorageSOPInstanceUID = generate_uid()
    meta.TransferSyntaxUID = ExplicitVRLittleEndian
    ds = FileDataset(None, {}, file_meta=meta, preamble=b"\0" * 128)
    ds.SOPClassUID, ds.SOPInstanceUID = sop_class, meta.MediaStorageSOPInstanceUID
    ds.PatientName, ds.PatientID, ds.PatientBirthDate, ds.PatientSex = name, patient_id, BIRTH, "F"
    ds.StudyInstanceUID, ds.SeriesInstanceUID = study_uid, series_uid
    ds.StudyDate = ds.SeriesDate = ds.ContentDate = date
    ds.StudyTime = ds.SeriesTime = ds.ContentTime = "093000"
    ds.StudyDescription, ds.SeriesDescription = study_desc, series_desc
    ds.AccessionNumber, ds.StudyID = f"{modality}{date}", "1"
    ds.Modality, ds.SeriesNumber, ds.InstanceNumber = modality, series_no, inst_no
    ds.InstitutionName = "Leniewer Synthetic Hospital"
    ds.SamplesPerPixel, ds.PhotometricInterpretation = 1, "MONOCHROME2"
    ds.BitsAllocated, ds.BitsStored, ds.HighBit, ds.PixelRepresentation = 16, 12, 11, 0
    return ds


def pixels(ds, img):
    ds.Rows, ds.Columns = img.shape
    ds.PixelData = img.astype(np.uint16).tobytes()


def code(value, scheme, meaning):
    c = Dataset()
    c.CodeValue, c.CodingSchemeDesignator, c.CodeMeaning = value, scheme, meaning
    return c


VIEW_CODES = {"CC": code("399162004", "SCT", "cranio-caudal"),
              "MLO": code("399368009", "SCT", "medio-lateral oblique")}


def breast(rows, cols, chest_wall_right, mlo, lesion=None):
    """Half-ellipse of tissue against the chest wall, pectoral muscle on MLO."""
    y, x = np.mgrid[0:rows, 0:cols]
    d = (cols - 1 - x) if chest_wall_right else x  # distance from chest wall
    tissue = (d / (cols * 0.8)) ** 2 + ((y - rows / 2) / (rows * 0.45)) ** 2 < 1
    img = np.full((rows, cols), 80)
    img[tissue] = 1500 + (300 * np.sin(x / 9.0) * np.cos(y / 13.0))[tissue]
    if mlo:
        pectoral = d < (cols * 0.35) * (1 - y / rows)
        img[pectoral & tissue] = 2600
    if lesion:
        ly, lx = lesion
        lx = cols - 1 - lx if chest_wall_right else lx
        img[((x - lx) ** 2 + (y - ly) ** 2) < 14 ** 2] = 3600
    return img


def write_mg(out, patient_id, date, prior):
    study_uid, series_uid = generate_uid(), generate_uid()
    rows, cols = 512, 400
    views = [("R", "CC"), ("L", "CC"), ("R", "MLO"), ("L", "MLO")]
    for i, (lat, view) in enumerate(views):
        ds = base(DigitalMammographyXRayImageStorageForPresentation, patient_id, "Synthetic^Mammo",
                  study_uid, series_uid, date, "Screening mammogram", f"{lat} {view}", "MG", 1, i + 1)
        ds.ImageLaterality, ds.ViewPosition = lat, view
        ds.ViewCodeSequence = Sequence([VIEW_CODES[view]])
        ds.PresentationIntentType, ds.ImageType = "FOR PRESENTATION", ["ORIGINAL", "PRIMARY"]
        ds.BodyPartExamined = "BREAST"
        # Standard storage: the chest wall is at the image's right for R, left for L.
        chest_wall_right = lat == "R"
        second = ("L" if lat == "R" else "R") if view == "CC" else "F"
        # The prior LCC is stored mirrored, as some modalities do.
        if prior and (lat, view) == ("L", "CC"):
            chest_wall_right = True
        first = "P" if chest_wall_right else "A"
        ds.PatientOrientation = [first, second]
        ds.WindowCenter, ds.WindowWidth = 2000, 4000
        ds.ImagerPixelSpacing = [0.1, 0.1]
        pixels(ds, breast(rows, cols, chest_wall_right, view == "MLO",
                          lesion=(200, 150) if lat == "L" else None))
        ds.save_as(os.path.join(out, f"mg-{date}-{i}.dcm"), enforce_file_format=True)
    return study_uid


def write_cr(out, patient_id, date, with_lateral):
    study_uid = generate_uid()
    rows, cols = 512, 420
    y, x = np.mgrid[0:rows, 0:cols]
    views = [("PA", "Chest PA")] + ([("LL", "Chest Lateral")] if with_lateral else [])
    for i, (view, desc) in enumerate(views):
        ds = base(ComputedRadiographyImageStorage, patient_id, "Synthetic^Chest", study_uid,
                  generate_uid(), date, "Chest X-ray", desc, "CR", i + 1, 1)
        ds.ViewPosition, ds.BodyPartExamined = view, "CHEST"
        ds.PatientOrientation = ["L", "F"] if view == "PA" else ["A", "F"]
        img = np.full((rows, cols), 300)
        body = ((x - cols / 2) / (cols * 0.45)) ** 2 + ((y - rows / 2) / (rows * 0.48)) ** 2 < 1
        img[body] = 1800
        if view == "PA":
            for cx in (cols * 0.32, cols * 0.68):  # lungs
                img[((x - cx) / (cols * 0.15)) ** 2 + ((y - rows * 0.45) / (rows * 0.3)) ** 2 < 1] = 700
        else:
            img[((x - cols * 0.5) / (cols * 0.25)) ** 2 + ((y - rows * 0.45) / (rows * 0.3)) ** 2 < 1] = 800
        ds.WindowCenter, ds.WindowWidth = 1500, 3000
        ds.ImagerPixelSpacing = [0.35, 0.35]
        pixels(ds, img)
        ds.save_as(os.path.join(out, f"cr-{date}-{i}.dcm"), enforce_file_format=True)
    return study_uid


MR_SERIES = [
    # (series number, description, ScanningSequence, slices, brightness of CSF vs tissue)
    (1, "3-plane LOC", "GR", 3, (400, 600)),
    (2, "AX T2", "SE", 12, (1800, 700)),
    (3, "AX FLAIR", "IR", 12, (200, 900)),
    (4, "AX DWI b1000", "EP", 12, (300, 800)),
    (5, "AX T1 POST", "SE", 12, (250, 1100)),
]


def write_mr(out, patient_id, date, name="Synthetic^Brain", series=None):
    study_uid, for_uid = generate_uid(), generate_uid()
    size = 160
    y, x = np.mgrid[0:size, 0:size]
    for series_no, desc, seq, slices, (csf, tissue) in (series or MR_SERIES):
        series_uid = generate_uid()
        for i in range(slices):
            ds = base(MRImageStorage, patient_id, name, study_uid, series_uid, date,
                      "MR brain with contrast", desc, "MR", series_no, i + 1)
            ds.FrameOfReferenceUID = for_uid
            ds.ScanningSequence, ds.SequenceVariant = seq, "NONE"
            ds.ImageOrientationPatient = [1, 0, 0, 0, 1, 0]
            ds.ImagePositionPatient = [-size / 2, -size / 2, i * 5.0]
            ds.SliceThickness, ds.PixelSpacing = 5.0, [1.2, 1.2]
            head = ((x - size / 2) / (size * 0.4)) ** 2 + ((y - size / 2) / (size * 0.46)) ** 2 < 1
            vent = ((x - size / 2) / (size * 0.08)) ** 2 + ((y - size / 2) / (size * 0.16)) ** 2 < 1
            img = np.zeros((size, size))
            img[head] = tissue
            img[vent] = csf
            ds.WindowCenter, ds.WindowWidth = 900, 1800
            pixels(ds, img)
            ds.save_as(os.path.join(out, f"mr-{date}-{series_no}-{i:02d}.dcm"), enforce_file_format=True)
    return study_uid


def main():
    p = argparse.ArgumentParser()
    p.add_argument("out_dir")
    out = p.parse_args().out_dir
    os.makedirs(out, exist_ok=True)
    print(f"mg={write_mg(out, 'LENIEWER-SYN-MG', '20261120', prior=False)}")
    print(f"mg_prior={write_mg(out, 'LENIEWER-SYN-MG', '20251118', prior=True)}")
    print(f"cr={write_cr(out, 'LENIEWER-SYN-CR', '20261121', with_lateral=True)}")
    print(f"cr_prior={write_cr(out, 'LENIEWER-SYN-CR', '20260502', with_lateral=False)}")
    print(f"mr={write_mr(out, 'LENIEWER-SYN-MR', '20261122')}")
    # The chest patient also had an MR between the two radiographs: the worklist
    # must still pre-select the older chest X-ray as the prior to compare.
    print(f"cr_other={write_mr(out, 'LENIEWER-SYN-CR', '20261001', 'Synthetic^Chest', MR_SERIES[1:2])}")


if __name__ == "__main__":
    main()
