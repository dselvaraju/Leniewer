#!/usr/bin/env python3
"""A synthetic study for the finding rows: every image tells which one it is.

Series 1: a CT of 100 wide images with a white block in the top left corner and
a round lesion that moves one pixel to the right with every image.
Series 2: one X-ray angiography file of 60 frames, the same way.
No real patient data.

    python3 tests/fixtures/generate_findings.py out/   # prints findings=<StudyInstanceUID>
"""
import os
import sys

import numpy as np
from pydicom.dataset import FileDataset, FileMetaDataset
from pydicom.uid import ExplicitVRLittleEndian, generate_uid

OUT = sys.argv[1] if len(sys.argv) > 1 else "fixtures-findings"
STUDY = generate_uid()
ROWS, COLUMNS = 128, 192


def image(n, low, body, white):
    y, x = np.mgrid[0:ROWS, 0:COLUMNS]
    img = np.full((ROWS, COLUMNS), low, dtype=np.int16)
    img[((x - 96) / 90) ** 2 + ((y - 64) / 58) ** 2 < 1] = body
    img[(x - (40 + n)) ** 2 + (y - 84) ** 2 < 9 ** 2] = white
    img[4:20, 4:28] = white
    return img


def base(sop, modality, number, description, series):
    meta = FileMetaDataset()
    meta.MediaStorageSOPClassUID = sop
    meta.MediaStorageSOPInstanceUID = generate_uid()
    meta.TransferSyntaxUID = ExplicitVRLittleEndian
    ds = FileDataset(None, {}, file_meta=meta, preamble=b"\0" * 128)
    ds.SOPClassUID, ds.SOPInstanceUID = sop, meta.MediaStorageSOPInstanceUID
    ds.SpecificCharacterSet = "ISO_IR 192"
    ds.PatientName, ds.PatientID = "Synthetic^Findings", "LENIEWER-SYN-FND"
    ds.PatientBirthDate, ds.PatientSex = "19610512", "F"
    ds.StudyInstanceUID, ds.SeriesInstanceUID = STUDY, series
    ds.StudyDate = ds.SeriesDate = "20260518"
    ds.StudyTime = ds.SeriesTime = "093000"
    ds.StudyDescription, ds.SeriesDescription = "Finding rows", description
    ds.AccessionNumber, ds.StudyID = "FND-1", "1"
    ds.Modality, ds.SeriesNumber, ds.InstanceNumber = modality, number, 1
    ds.Rows, ds.Columns = ROWS, COLUMNS
    ds.SamplesPerPixel, ds.PhotometricInterpretation = 1, "MONOCHROME2"
    ds.RescaleIntercept, ds.RescaleSlope = 0, 1
    return ds


def main():
    os.makedirs(OUT, exist_ok=True)
    series, frame_of_reference = generate_uid(), generate_uid()
    for n in range(100):
        ds = base("1.2.840.10008.5.1.4.1.1.2", "CT", 1, "Axial 2 mm", series)
        ds.InstanceNumber, ds.FrameOfReferenceUID = n + 1, frame_of_reference
        ds.ImagePositionPatient, ds.ImageOrientationPatient = [-96, -64, -2 * n], [1, 0, 0, 0, 1, 0]
        ds.PixelSpacing, ds.SliceThickness = [1, 1], 2
        ds.BitsAllocated, ds.BitsStored, ds.HighBit, ds.PixelRepresentation = 16, 16, 15, 1
        ds.WindowCenter, ds.WindowWidth = 40, 400
        ds.PixelData = image(n, -1000, 40, 300).tobytes()
        ds.save_as(f"{OUT}/ct-{n:03d}.dcm", enforce_file_format=True)
    ds = base("1.2.840.10008.5.1.4.1.1.12.1", "XA", 2, "Run", generate_uid())
    ds.NumberOfFrames, ds.FrameTime, ds.FrameIncrementPointer = 60, "66", 0x00181063
    ds.ImagerPixelSpacing, ds.PixelIntensityRelationship = [0.5, 0.5], "LIN"
    ds.BitsAllocated, ds.BitsStored, ds.HighBit, ds.PixelRepresentation = 8, 8, 7, 0
    ds.WindowCenter, ds.WindowWidth = 128, 256
    ds.PixelData = np.stack([image(n, 0, 90, 250) for n in range(60)]).astype(np.uint8).tobytes()
    ds.save_as(f"{OUT}/xa.dcm", enforce_file_format=True)
    print(f"findings={STUDY}")


main()
