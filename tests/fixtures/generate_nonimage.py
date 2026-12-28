#!/usr/bin/env python3
"""Synthetic ECG, PDF, video and unsupported objects for the "open, or say why not" flows.

Two studies: `nonimage` (one patient, one series per case, plus a small CT) and
`nonimage_other` (another patient, one ECG). No real patient data.

    python3 tests/fixtures/generate_nonimage.py out/   # prints nonimage=<StudyInstanceUID> ...

Video clips need ffmpeg (testsrc draws a running time counter into every frame).
The ECG amplitudes here are mirrored in tests/e2e/nonimage.spec.ts.
"""
import os
import subprocess
import sys
import tempfile

import numpy as np
from pydicom.dataset import Dataset, FileDataset, FileMetaDataset
from pydicom.encaps import encapsulate
from pydicom.sequence import Sequence
from pydicom.uid import ExplicitVRLittleEndian, JPEGLosslessSV1, generate_uid

OUT = sys.argv[1] if len(sys.argv) > 1 else "fixtures-nonimage"
FS = 500
ECG_12 = "1.2.840.10008.5.1.4.1.1.9.1.1"
LEADS = ["I", "II", "III", "aVR", "aVL", "aVF", "V1", "V2", "V3", "V4", "V5", "V6"]
MDC = ["2:1", "2:2", "2:61", "2:62", "2:63", "2:64", "2:3", "2:4", "2:5", "2:6", "2:7", "2:8"]
# Height in mV of the spike at every whole second, different in every lead.
PEAK_MV = [0.5, 1.0, 0.6, -0.8, 0.3, 0.7, -0.4, 0.9, 1.2, 1.5, 1.1, 0.8]


class Study:
    def __init__(self, name, pid):
        self.name, self.pid, self.uid, self.n = name, pid, generate_uid(), 0

    def new(self, sop, modality, desc, ts=ExplicitVRLittleEndian):
        self.n += 1
        meta = FileMetaDataset()
        meta.MediaStorageSOPClassUID = sop
        meta.MediaStorageSOPInstanceUID = generate_uid()
        meta.TransferSyntaxUID = ts
        d = FileDataset(None, {}, file_meta=meta, preamble=b"\0" * 128)
        d.SOPClassUID, d.SOPInstanceUID = sop, meta.MediaStorageSOPInstanceUID
        d.PatientName, d.PatientID, d.PatientBirthDate, d.PatientSex = self.name, self.pid, "19700101", "O"
        d.StudyInstanceUID, d.SeriesInstanceUID = self.uid, generate_uid()
        d.StudyDate = d.SeriesDate = d.ContentDate = "20261201"
        d.StudyTime = d.SeriesTime = d.ContentTime = "120000"
        d.AcquisitionDateTime = "20261201120000"
        d.StudyDescription, d.SeriesDescription = "Non-image objects", desc
        d.AccessionNumber, d.StudyID, d.Modality = "SYN-NI", "1", modality
        d.SeriesNumber, d.InstanceNumber = self.n, 1
        return d

    def save(self, d):
        os.makedirs(OUT, exist_ok=True)
        d.save_as(f"{OUT}/{self.pid}-{d.SeriesNumber:02d}.dcm", enforce_file_format=True)


def code(value, scheme, meaning):
    c = Dataset()
    c.CodeValue, c.CodingSchemeDesignator, c.CodeMeaning = value, scheme, meaning
    return Sequence([c])


def spikes_mv(peak, seconds):
    """Flat line with a 40 ms wide triangular spike centred on every whole second."""
    t = np.arange(int(seconds * FS)) / FS
    distance = np.abs(t - np.round(t))
    return np.where(np.round(t) >= 1, np.clip(1 - distance / 0.02, 0, None), 0) * peak


def group(label, seconds, scale=1.0, calibrated=True, unit=("uV", "UCUM", "microvolt")):
    """Sensitivity 2.5 uV (limb) or 0.004 mV (chest), correction 1.25, baseline 100 uV on aVL."""
    g = Dataset()
    channels, columns = [], []
    for i, lead in enumerate(LEADS):
        ch = Dataset()
        ch.ChannelLabel = lead
        ch.ChannelSourceSequence = code(MDC[i], "MDC", f"Lead {lead}")
        ch.WaveformBitsStored = 16
        chest = lead.startswith("V") and unit[0] == "uV"
        sensitivity = 0.004 if chest else 2.5
        per_mv = 1 if chest else 1000
        baseline = 100 if lead == "aVL" else 0
        if calibrated:
            ch.ChannelSensitivity = str(sensitivity)
            ch.ChannelSensitivityUnitsSequence = code("mV", "UCUM", "millivolt") if chest else code(*unit)
            ch.ChannelSensitivityCorrectionFactor = "1.25"
            ch.ChannelBaseline = str(baseline)
        columns.append((spikes_mv(PEAK_MV[i] * scale, seconds) * per_mv - baseline) / (sensitivity * 1.25))
        channels.append(ch)
    data = np.round(np.stack(columns, axis=1)).astype("<i2")
    g.MultiplexGroupTimeOffset, g.WaveformOriginality, g.MultiplexGroupLabel = "0", "ORIGINAL", label
    g.NumberOfWaveformChannels, g.NumberOfWaveformSamples = len(LEADS), len(data)
    g.SamplingFrequency = str(FS)
    g.ChannelDefinitionSequence = Sequence(channels)
    g.WaveformBitsAllocated, g.WaveformSampleInterpretation = 16, "SS"
    g.WaveformData = data.tobytes()
    return g


def ecg(study, desc, groups, sop=ECG_12, modality="ECG"):
    d = study.new(sop, modality, desc)
    d.WaveformSequence = Sequence(groups)
    study.save(d)


def pdf_bytes(pages):
    objects = [b"<</Type/Catalog/Pages 2 0 R>>", None, b"<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>"]
    kids = []
    for n in range(1, pages + 1):
        text = b"BT /F1 24 Tf 72 700 Td (Synthetic report, page %d of %d) Tj ET" % (n, pages)
        # A black bar whose length grows with the page number tells the pages apart in pixels.
        text += b"\n0 g 72 600 %d 40 re f" % (100 * n)
        objects.append(b"<</Length %d>>stream\n%s\nendstream" % (len(text), text))
        objects.append(
            b"<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents %d 0 R/Resources<</Font<</F1 3 0 R>>>>>>"
            % len(objects)
        )
        kids.append(b"%d 0 R" % len(objects))
    objects[1] = b"<</Type/Pages/Kids[%s]/Count %d>>" % (b" ".join(kids), pages)
    out, offsets = b"%PDF-1.4\n", []
    for i, o in enumerate(objects, 1):
        offsets.append(len(out))
        out += b"%d 0 obj" % i + o + b"endobj\n"
    xref = len(out)
    out += b"xref\n0 %d\n0000000000 65535 f \n" % (len(objects) + 1)
    out += b"".join(b"%010d 00000 n \n" % k for k in offsets)
    return out + b"trailer<</Size %d/Root 1 0 R>>\nstartxref\n%d\n%%%%EOF" % (len(objects) + 1, xref)


def document(study, desc, data, mime="application/pdf", sop="1.2.840.10008.5.1.4.1.1.104.1"):
    d = study.new(sop, "DOC", desc)
    d.MIMETypeOfEncapsulatedDocument, d.DocumentTitle, d.BurnedInAnnotation = mime, desc, "YES"
    d.EncapsulatedDocumentLength = len(data)
    d.EncapsulatedDocument = data + b"\0" * (len(data) % 2)
    study.save(d)


def video(study, desc, ts, ffmpeg_args, suffix, keep=1.0, sop="1.2.840.10008.5.1.4.1.1.77.1.1.1", modality="ES"):
    with tempfile.TemporaryDirectory() as tmp:
        clip = os.path.join(tmp, f"clip.{suffix}")
        source = "testsrc=size=320x240:rate=25:duration=4:decimals=2"
        subprocess.run(
            ["ffmpeg", "-loglevel", "error", "-f", "lavfi", "-i", source, *ffmpeg_args, clip], check=True
        )
        with open(clip, "rb") as f:
            data = f.read()
    d = study.new(sop, modality, desc, ts)
    d.SamplesPerPixel, d.PhotometricInterpretation, d.PlanarConfiguration = 3, "YBR_PARTIAL_420", 0
    d.Rows, d.Columns, d.NumberOfFrames = 240, 320, 100
    d.BitsAllocated = d.BitsStored = 8
    d.HighBit, d.PixelRepresentation = 7, 0
    d.CineRate, d.FrameTime, d.FrameIncrementPointer = 25, "40", 0x00181063
    d.LossyImageCompression = "01"
    data = data[: int(len(data) * keep)]
    d.PixelData = encapsulate([data + b"\0" * (len(data) % 2)], has_bot=False)
    d["PixelData"].VR = "OB"
    d["PixelData"].is_undefined_length = True
    study.save(d)


def ct(study, desc, readable=True):
    uid = generate_uid()
    for z in range(3 if readable else 1):
        d = study.new("1.2.840.10008.5.1.4.1.1.2", "CT", desc, ExplicitVRLittleEndian if readable else JPEGLosslessSV1)
        study.n -= z > 0
        d.SeriesNumber, d.SeriesInstanceUID, d.InstanceNumber = study.n, uid, z + 1
        d.SamplesPerPixel, d.PhotometricInterpretation = 1, "MONOCHROME2"
        d.Rows = d.Columns = 64
        d.BitsAllocated = d.BitsStored = 16
        d.HighBit, d.PixelRepresentation = 15, 1
        d.PixelSpacing, d.SliceThickness = ["2", "2"], "5"
        d.ImagePositionPatient, d.ImageOrientationPatient = ["0", "0", str(5 * z)], ["1", "0", "0", "0", "1", "0"]
        d.FrameOfReferenceUID, d.RescaleSlope, d.RescaleIntercept = uid, "1", "0"
        d.WindowCenter, d.WindowWidth = "40", "400"
        if readable:
            d.PixelData = np.full((64, 64), 60, "<i2").tobytes()
        else:
            d.PixelData = encapsulate([b"\xff\xd8 not a JPEG "])
            d["PixelData"].is_undefined_length = True
        os.makedirs(OUT, exist_ok=True)
        d.save_as(f"{OUT}/{study.pid}-{study.n:02d}-{z}.dcm", enforce_file_format=True)


def main():
    s = Study("Synthetic^Nonimage", "LENIEWER-SYN-NI")
    ct(s, "CT beside the ECG")
    ecg(s, "ECG calibrated", [group("RHYTHM", 10)])
    ecg(s, "ECG two groups", [group("RHYTHM", 10), group("MEDIAN BEAT", 2, scale=0.5)])
    ecg(s, "ECG no sensitivity", [group("RHYTHM", 10, calibrated=False)])
    short = group("RHYTHM", 10)
    short.WaveformData = short.WaveformData[:60000]
    ecg(s, "ECG truncated", [short])
    companded = group("RHYTHM", 10)
    companded.WaveformBitsAllocated, companded.WaveformSampleInterpretation = 8, "MB"
    companded.WaveformData = companded.WaveformData[:60000]
    ecg(s, "ECG mu-law", [companded])
    ecg(s, "Pressure", [group("PRESSURE", 10, unit=("mm[Hg]", "UCUM", "mmHg"))], "1.2.840.10008.5.1.4.1.1.9.2.1", "HD")
    ecg(s, "ECG with pressure units", [group("PRESSURE", 10, unit=("mm[Hg]", "UCUM", "mmHg"))])

    good = pdf_bytes(3)
    document(s, "PDF three pages", good)
    document(s, "PDF corrupt", good[:200])
    document(s, "CDA document", b"<ClinicalDocument/>", "text/xml", "1.2.840.10008.5.1.4.1.1.104.2")

    h264 = ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart"]
    video(s, "Clip H.264", "1.2.840.10008.1.2.4.102", h264, "mp4")
    video(s, "Clip H.264 cut short", "1.2.840.10008.1.2.4.102", h264, "mp4", keep=0.5)
    video(s, "Clip MPEG-2", "1.2.840.10008.1.2.4.100", ["-c:v", "mpeg2video"], "mpg")
    # Ultrasound multi-frame: the same SOP class also holds ordinary images.
    video(s, "Clip ultrasound H.264", "1.2.840.10008.1.2.4.102", h264, "mp4",
          sop="1.2.840.10008.5.1.4.1.1.3.1", modality="US")

    raw = s.new("1.2.840.10008.5.1.4.1.1.66", "OT", "Raw data")
    s.save(raw)
    ct(s, "CT unreadable", readable=False)
    private = s.new("1.2.826.0.1.3680043.8.498.99999.1", "OT", "Unknown object")
    s.save(private)
    print(f"nonimage={s.uid}")

    other = Study("Different^Person", "LENIEWER-SYN-NI2")
    ecg(other, "Other patient ECG", [group("RHYTHM", 10)])
    print(f"nonimage_other={other.uid}")


if __name__ == "__main__":
    main()
