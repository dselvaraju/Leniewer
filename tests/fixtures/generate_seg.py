#!/usr/bin/env python3
"""Generate a small synthetic CT with a segmentation (SEG) and contours (RTSTRUCT) of its ball.

No real patient data. Usage: python3 tests/fixtures/generate_seg.py OUT_DIR
Requires: pip install pydicom numpy
"""
import os
import sys

import numpy as np
from pydicom import dcmread
from pydicom.dataset import Dataset, FileDataset, FileMetaDataset
from pydicom.pixels import pack_bits
from pydicom.uid import CTImageStorage, ExplicitVRLittleEndian, RTStructureSetStorage, SegmentationStorage, generate_uid

from generate_ct import write_study

SLICES, SIZE, RADIUS = 30, 128, 15
DATE = "20260701"


def item(**tags):
    ds = Dataset()
    for name, value in tags.items():
        setattr(ds, name, value)
    return ds


def code(value, scheme, meaning):
    return [item(CodeValue=value, CodingSchemeDesignator=scheme, CodeMeaning=meaning)]


def derived(ct, sop_class, modality, number, description):
    meta = FileMetaDataset()
    meta.MediaStorageSOPClassUID, meta.MediaStorageSOPInstanceUID = sop_class, generate_uid()
    meta.TransferSyntaxUID = ExplicitVRLittleEndian
    ds = FileDataset(None, {}, file_meta=meta, preamble=b"\0" * 128)
    for name in ("SpecificCharacterSet", "PatientName", "PatientID", "PatientBirthDate", "PatientSex", "StudyInstanceUID",
                 "StudyDate", "StudyTime", "StudyDescription", "StudyID", "AccessionNumber", "FrameOfReferenceUID"):
        setattr(ds, name, getattr(ct, name))
    ds.SOPClassUID, ds.SOPInstanceUID = sop_class, meta.MediaStorageSOPInstanceUID
    ds.SeriesInstanceUID, ds.SeriesNumber, ds.InstanceNumber = generate_uid(), number, 1
    ds.Modality, ds.SeriesDescription, ds.Manufacturer = modality, description, "Leniewer Synthetic"
    ds.SeriesDate, ds.SeriesTime = ct.StudyDate, ct.StudyTime
    return ds


def write_seg(path, cts, masks):
    ds = derived(cts[0], SegmentationStorage, "SEG", 50, "Ball segmentation")
    ds.ImageType = ["DERIVED", "PRIMARY"]
    ds.ContentLabel, ds.ContentDescription, ds.ContentCreatorName = "SEG", "Ball", "Synthetic"
    ds.ContentDate, ds.ContentTime = DATE, "120000"
    ds.SamplesPerPixel, ds.PhotometricInterpretation, ds.PixelRepresentation = 1, "MONOCHROME2", 0
    ds.Rows = ds.Columns = SIZE
    ds.BitsAllocated, ds.BitsStored, ds.HighBit = 1, 1, 0
    ds.LossyImageCompression, ds.SegmentationType = "00", "BINARY"
    ds.SegmentSequence = [item(
        SegmentNumber=1, SegmentLabel="Ball", SegmentAlgorithmType="MANUAL", RecommendedDisplayCIELabValue=[40000, 50000, 45000],
        SegmentedPropertyCategoryCodeSequence=code("49755003", "SCT", "Abnormal"),
        SegmentedPropertyTypeCodeSequence=code("4147007", "SCT", "Mass"))]
    dimension = generate_uid()
    ds.DimensionOrganizationSequence = [item(DimensionOrganizationUID=dimension)]
    ds.DimensionIndexSequence = [item(DimensionOrganizationUID=dimension, DimensionIndexPointer=0x00200032, FunctionalGroupPointer=0x00209113)]
    ds.ReferencedSeriesSequence = [item(
        SeriesInstanceUID=cts[0].SeriesInstanceUID,
        ReferencedInstanceSequence=[item(ReferencedSOPClassUID=CTImageStorage, ReferencedSOPInstanceUID=c.SOPInstanceUID) for c in cts])]
    ds.SharedFunctionalGroupsSequence = [item(
        PixelMeasuresSequence=[item(PixelSpacing=[1, 1], SliceThickness=2.5, SpacingBetweenSlices=2.5)],
        PlaneOrientationSequence=[item(ImageOrientationPatient=[1, 0, 0, 0, 1, 0])],
        SegmentIdentificationSequence=[item(ReferencedSegmentNumber=1)])]
    used = [i for i in range(SLICES) if masks[i].any()]
    ds.NumberOfFrames = len(used)
    ds.PerFrameFunctionalGroupsSequence = [item(
        FrameContentSequence=[item(DimensionIndexValues=[n + 1])],
        PlanePositionSequence=[item(ImagePositionPatient=cts[i].ImagePositionPatient)],
        DerivationImageSequence=[item(
            DerivationCodeSequence=code("113076", "DCM", "Segmentation"),
            SourceImageSequence=[item(
                ReferencedSOPClassUID=CTImageStorage, ReferencedSOPInstanceUID=cts[i].SOPInstanceUID,
                PurposeOfReferenceCodeSequence=code("121322", "DCM", "Source image"))])]) for n, i in enumerate(used)]
    ds.PixelData = pack_bits(np.stack([masks[i] for i in used]).astype(np.uint8))
    ds.save_as(path, enforce_file_format=True)


def write_rtstruct(path, cts, centre):
    ds = derived(cts[0], RTStructureSetStorage, "RTSTRUCT", 51, "Ball contours")
    ds.StructureSetLabel, ds.StructureSetDate, ds.StructureSetTime = "Ball", DATE, "120000"
    images = [item(ReferencedSOPClassUID=CTImageStorage, ReferencedSOPInstanceUID=c.SOPInstanceUID) for c in cts]
    ds.ReferencedFrameOfReferenceSequence = [item(
        FrameOfReferenceUID=cts[0].FrameOfReferenceUID,
        RTReferencedStudySequence=[item(
            ReferencedSOPClassUID="1.2.840.10008.3.1.2.3.1", ReferencedSOPInstanceUID=cts[0].StudyInstanceUID,
            RTReferencedSeriesSequence=[item(SeriesInstanceUID=cts[0].SeriesInstanceUID, ContourImageSequence=images)])])]
    ds.StructureSetROISequence = [item(ROINumber=1, ROIName="Ball", ReferencedFrameOfReferenceUID=cts[0].FrameOfReferenceUID, ROIGenerationAlgorithm="MANUAL")]
    contours = []
    cx, cy, cz = centre
    for i, ct in enumerate(cts):
        r2 = RADIUS ** 2 - ((i - cz) * 2.5) ** 2
        if r2 <= 1:
            continue
        x0, y0, z0 = (float(v) for v in ct.ImagePositionPatient)
        points = [(x0 + cx + r2 ** .5 * np.cos(a), y0 + cy + r2 ** .5 * np.sin(a), z0) for a in np.linspace(0, 2 * np.pi, 36, endpoint=False)]
        contours.append(item(
            ContourImageSequence=[item(ReferencedSOPClassUID=CTImageStorage, ReferencedSOPInstanceUID=ct.SOPInstanceUID)],
            ContourGeometricType="CLOSED_PLANAR", NumberOfContourPoints=len(points), ContourData=[f"{v:.2f}" for p in points for v in p]))
    ds.ROIContourSequence = [item(ROIDisplayColor=[0, 200, 120], ReferencedROINumber=1, ContourSequence=contours)]
    ds.RTROIObservationsSequence = [item(ObservationNumber=1, ReferencedROINumber=1, RTROIInterpretedType="", ROIInterpreter="")]
    ds.save_as(path, enforce_file_format=True)


def main():
    out = sys.argv[1]
    ct_dir = os.path.join(out, "ct")
    study, _ = write_study(ct_dir, SLICES, SIZE, DATE, "CT with segmentation", RADIUS, "Synthetic^Segment", patient_id="LENIEWER-SYN-SEG")
    cts = [dcmread(os.path.join(ct_dir, f"{i:04d}.dcm")) for i in range(SLICES)]
    centre = (SIZE * .6, SIZE * .4, SLICES / 2)
    z, y, x = np.mgrid[0:SLICES, 0:SIZE, 0:SIZE]
    masks = (x - centre[0]) ** 2 + (y - centre[1]) ** 2 + ((z - centre[2]) * 2.5) ** 2 < RADIUS ** 2
    write_seg(os.path.join(out, "seg.dcm"), cts, masks)
    write_rtstruct(os.path.join(out, "rtstruct.dcm"), cts, centre)
    print(f"seg={study}")


if __name__ == "__main__":
    main()
