# ECG, PDF and video open, or say why not

Stage 1, "Safe base". Gate 1 brief.

## Reader and moment

A reader or referrer opening a study that holds an ECG, a scanned report or a clip, alone or beside
images. They need to see it, or be told plainly that Leniewer cannot show it.

Measured today: the ECG viewport is blank with no message, and the PDF says "Unable to retrieve this
document". Two causes, both reproduced against Orthanc 1.12.10:

- Metadata points at `http://localhost:8042/...`, which the browser blocks.
- Through `/pacs`, the bulk request returns 400 for `Accept: application/octet-stream` and
  `application/pdf`. It returns 200 for `multipart/related; type="application/octet-stream"`. That
  reply is multipart: 120,237 bytes for a 120,000-byte waveform. It must be unpacked, because reading
  it raw would draw a false trace.

## What MedDream does

[Specific features](https://meddream.com/documentation/user-guide/specific-features/): opens DICOM ECG,
encapsulated PDF, and MPEG-2 and MPEG-4 video. [ECG
features](https://meddream.com/documentation/user-guide/ecg-ultrasound-features/): horizontal scale in
mm/s, vertical scale in mm/mV, filters and layouts. Neither page describes messages for files it
cannot show.

## Must do

1. ECG, PDF and video data load through the configured archive address, whatever host the metadata
   names, with the user's sign-in. No request goes to another host.
2. **ECG:** every channel in the file is drawn, labelled with its own lead name, over the full
   recording. If the file holds more than one recording group, the screen says which is shown.
3. Amplitude in the channel's units = sample x Channel Sensitivity x Correction Factor, then plus
   Channel Baseline, converted to mV. Sensitivity and correction:
   [DICOM PS3.3 C.10.9](https://dicom.nema.org/medical/dicom/2024c/output/chtml/part03/sect_C.10.9.html).
   That page defines the baseline as an offset but gives no combined formula; adding it last follows
   pydicom's `multiplex_array`. Time in seconds = sample index / Sampling Frequency.
4. The grid is true to the data: small box 0.04 s and 0.1 mV, large box 0.2 s and 0.5 mV
   ([ABC of ECG](https://pmc.ncbi.nlm.nih.gov/articles/PMC1122339/)). If a box must stand for another
   value to fit, the value is printed on screen. Never print "25 mm/s" or "10 mm/mV" as a physical
   size, because the screen is not calibrated.
5. If sensitivity or units are missing or not a voltage, there is no amplitude grid and the screen says
   "Amplitude not calibrated". Haemodynamic (pressure) waveforms are not drawn as an ECG; rule 8 applies.
6. **PDF:** every page can be read, scrolled and zoomed inside Leniewer.
7. **Video:** H.264 clips play, pause and seek, show elapsed and total time, and do not start by
   themselves. A format the browser cannot play, such as MPEG-2, gets a message under rule 8.
8. Anything that cannot be shown puts a message in its viewport: what it is, why in plain words, and
   what to do next. "Not supported", "could not be loaded" and "damaged or incomplete" are different
   messages. A failed load offers Retry. This covers every SOP class, including unknown ones.
9. While loading, the viewport says so. After 30 s without data it shows the "could not be loaded"
   message. (30 s is a product choice, not a clinical one.)
10. The series list marks an item that cannot be shown before it is opened.
11. The identity line stays correct on all of these, and tools that do not apply are disabled.
12. No uncaught console error, including the `parallelScale` one.

## Must never do

- Leave a viewport blank, or keep the previous patient's or series' content behind a message.
- Draw a trace when the byte count is not channels x samples x bytes per sample (one padding byte
  allowed), or when the sample format is not one we decode.
- Offer measurements on an ECG, or label a trace with a guessed lead name.
- Show server addresses, UIDs or stack traces as the main message.

## Test data

- Local probes from `/tmp/probe/gen.py`: 12-lead ECG, one-page PDF. Move the generator into
  `tests/fixtures/`. Its 12 leads are identical, so it cannot reveal swapped leads or a wrong scale.
- Needed, synthetic: an ECG with a different known amplitude per lead (for example 0.5 mV in I, 1.0 mV
  in II), sensitivity other than 1, a non-zero baseline and a 1 s marker; ECGs with no sensitivity, two
  groups, and truncated data; a pressure waveform; a multi-page PDF and a corrupt one; H.264 and MPEG-2
  clips with a visible frame counter; an object with an unsupported SOP class.
- Nothing in `samples/manifest.json` covers ECG, PDF or video.

## Out of scope

ECG measurements, filters, lead layouts and print; converting video on a server; text search in PDFs;
non-DICOM files.

## Needs a radiologist

ECG questions may need a cardiologist.

- Is one stacked column of 12 leads acceptable for a first version, or is the 3x4 layout with a rhythm
  strip the minimum?
- Should an uncalibrated ECG be shown with a warning, as here, or withheld?

## Design

Interim, in today's kit, because the whole look is about to be replaced. Only the arrangement matters.

- **Message state:** centred in the viewport on black. An icon, one line naming the item ("12-lead
  ECG"), one line of plain cause, and the next step. Retry is a button when a retry can help. No codes.
- **Loading state:** the kit's scan line with "Loading ECG", "Loading document" or "Loading video".
- **ECG:** traces in the theme's high-contrast text colour on black, grid quieter than the trace, lead
  name at the left of each trace, scale printed bottom left.
- **PDF and video:** fill the viewport below the identity line. Native document and media controls are
  acceptable if they carry no engine styling.
- **Series list:** an item that cannot be shown keeps its place, with a small notice icon and the reason
  in its tooltip.
