#!/usr/bin/env python3
"""Generate a small synthetic CT series stuffed with identifying attributes.

Used to check that de-identified exports remove them. All values are made up
(no real patient data). Attributes are chosen to exercise both the named
Table E.1-1 list and the generic nets: a nested person name, dates and times
inside sequences, clinical-trial attributes, SR-style content, a private tag
and a sending AE title in the file meta.

Usage: python3 tests/fixtures/generate_identifiable.py OUT_DIR
Prints ident=<StudyInstanceUID>.
Requires: pip install pydicom numpy
"""
import argparse
import os

import numpy as np
from pydicom.dataset import Dataset, FileDataset, FileMetaDataset
from pydicom.sequence import Sequence
from pydicom.uid import CTImageStorage, ExplicitVRLittleEndian, generate_uid


def code(value, scheme, meaning):
    c = Dataset()
    c.CodeValue, c.CodingSchemeDesignator, c.CodeMeaning = value, scheme, meaning
    return c


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("--slices", type=int, default=3)
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)
    study, series, frame = generate_uid(), generate_uid(), generate_uid()

    for i in range(args.slices):
        meta = FileMetaDataset()
        meta.MediaStorageSOPClassUID = CTImageStorage
        meta.MediaStorageSOPInstanceUID = generate_uid()
        meta.TransferSyntaxUID = ExplicitVRLittleEndian
        meta.SourceApplicationEntityTitle = "SYNTH_SENDER"
        ds = FileDataset(None, {}, file_meta=meta, preamble=b"\0" * 128)
        ds.SOPClassUID, ds.SOPInstanceUID = CTImageStorage, meta.MediaStorageSOPInstanceUID
        ds.StudyInstanceUID, ds.SeriesInstanceUID, ds.FrameOfReferenceUID = study, series, frame

        ds.PatientName, ds.PatientID = "Synthetic^Identifiable", "LENIEWER-SYN-IDENT"
        ds.PatientBirthDate, ds.PatientBirthTime, ds.PatientSex = "19700101", "101010", "M"
        ds.PatientAge, ds.PatientWeight = "054Y", "80"
        ds.OtherPatientIDs, ds.PatientAddress = "SYN-OTHER-ID", "1 Synthetic Street"
        ds.PatientTelephoneNumbers = "555-0100"
        ds.StudyDate = ds.SeriesDate = ds.ContentDate = ds.AcquisitionDate = "20240102"
        ds.StudyTime = ds.SeriesTime = ds.ContentTime = ds.AcquisitionTime = "081500"
        ds.AcquisitionDateTime = "20240102081500"
        ds.StudyDescription, ds.SeriesDescription = "Synthetic chest", "Synthetic axial"
        ds.AccessionNumber, ds.StudyID = "SYNACC123", "SYNSTUDY1"
        ds.ReferringPhysicianName = "Synthetic^Referrer"
        ds.PerformingPhysicianName = "Synthetic^Performer"
        ds.OperatorsName = "Synthetic^Operator"
        ds.InstitutionName, ds.StationName = "Synthetic Hospital", "SYNSTATION"
        ds.ReasonForStudy = "Synthetic reason for study"
        ds.PerformedProcedureStepDescription = "Synthetic PPS description"
        ds.PerformedProcedureStepStartDate, ds.PerformedProcedureStepStartTime = "20240102", "081000"
        ds.DerivationDescription = "Synthetic derivation"
        ds.ImageComments = "Synthetic image comment"
        ds.ClinicalTrialSponsorName = "Synthetic Sponsor"
        ds.ClinicalTrialProtocolID = "SYN-PROTO"
        ds.ClinicalTrialSiteID = "SYN-SITE"
        ds.ClinicalTrialSubjectID = "SYN-SUBJECT"
        ds.ClinicalTrialTimePointID = "SYN-TP1"
        ds.ClinicalTrialTimePointDescription = "Synthetic time point"
        ds.DateOfLastDetectorCalibration = "20231201"
        ds.TimeOfLastDetectorCalibration = "070000"
        ds.DeviceSerialNumber = "SYN-SERIAL"

        # Nested: a person name, a date and a time inside a sequence the list does not name
        ref = Dataset()
        ref.ReferencedSOPClassUID, ref.ReferencedSOPInstanceUID = CTImageStorage, generate_uid()
        ref.ContentCreatorName = "Synthetic^Nested"
        ref.ContentDate, ref.ContentTime = "20240101", "120000"
        ds.ReferencedImageSequence = Sequence([ref])

        # Coded concept with a context group version (coding metadata, kept)
        anat = code("51185008", "SCT", "Thorax")
        anat.ContextGroupVersion = "20020904000000"
        ds.AnatomicRegionSequence = Sequence([anat])

        # SR-style content and observers
        item = Dataset()
        item.ValueType, item.TextValue = "TEXT", "Synthetic finding text"
        item.ConceptNameCodeSequence = Sequence([code("121071", "DCM", "Finding")])
        ds.ContentSequence = Sequence([item])
        obs = Dataset()
        obs.VerifyingObserverName, obs.VerificationDateTime = "Synthetic^Verifier", "20240102090000"
        ds.VerifyingObserverSequence = Sequence([obs])

        ds.add_new(0x00091010, "LO", "SYN PRIVATE")

        ds.Modality, ds.SeriesNumber, ds.InstanceNumber = "CT", 1, i + 1
        ds.ImagePositionPatient = [0, 0, float(i) * 5]
        ds.ImageOrientationPatient = [1, 0, 0, 0, 1, 0]
        ds.PixelSpacing, ds.SliceThickness = [1, 1], 5
        ds.SamplesPerPixel, ds.PhotometricInterpretation = 1, "MONOCHROME2"
        ds.BitsAllocated, ds.BitsStored, ds.HighBit, ds.PixelRepresentation = 16, 12, 11, 0
        ds.RescaleIntercept, ds.RescaleSlope = -1024, 1
        ds.Rows = ds.Columns = 64
        y, x = np.mgrid[0:64, 0:64]
        img = np.where((x - 32) ** 2 + (y - 32) ** 2 < 600, 1100, 24) + i * 10
        ds.PixelData = img.astype(np.uint16).tobytes()
        ds.save_as(os.path.join(args.out, f"ident_{i:03d}.dcm"), write_like_original=False)

    print(f"ident={study}")


if __name__ == "__main__":
    main()
