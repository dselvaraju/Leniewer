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

## Test report

Gate 4, 2026-12-28, uncommitted working tree on `d52213f`, production build. **Result: RETURN.**
Tests that fail because of defects 1 to 6: `tests/e2e/nonimage-defects.spec.ts`.

**Safety**

1. **Unreadable or zero correction factor.** An ECG whose Correction Factor is `2,00` (decimal comma)
   is drawn at half height on a calibrated grid. A factor of 0 draws twelve flat calibrated lines.
   Expected: "Amplitude not calibrated". From the code, an unreadable baseline becomes 0 the same way.
2. **PDF form values vanish.** A filled text field with neither a stored appearance nor
   `NeedAppearances` is left out, with no notice. Poppler draws it ("EF 25 percent").
3. **Missing slices in MPR are drawn as tissue.** With one CT slice refused (500), MPR shows it as flat
   grey, and as a grey band in the other planes. With all refused, all planes are flat grey. No message.
   The slice's voxels are empty, not 0 HU. `ImageProblems.tsx` skips MPR on purpose.

**Blocker**

4. **Retry leaves the message over an image that has arrived.** Refuse one image of a stack, restore
   it, press Retry: the image loads, but "Could not be loaded" stays, even after reopening the series.
   Cause: covers are recomputed only while another failure is listed, so a second failed image hides it.

**Major**

5. With the network off, an image is called "Damaged or incomplete", with no Retry (rule 8).
6. With an ECG active, Backspace deletes the selected measurement in the other viewport. Undo restores it.
7. A failed image also raises the engine's own toast ("Something went wrongfalse."), over an ECG or PDF
   too. Its details link to the OHIF issue page. Same with the new error handler removed.
8. In a very narrow viewport (390 px, series list open, long lead name) no trace is drawn, only lead
   names, and the range reads "0.0–-0.3 s".

**Minor**

9. Channel Time Skew and Sample Skew are ignored without a notice. The brief does not mention them.
10. A lead moved off 0 mV to fit (tested at +9 mV) does not say so.
11. Worklist up to 1440 px: long modality tags overrun their box into Description (`RTSTRUCT`), rows
    grow to five lines, and tags of adjacent rows touch.

**Outside this change's code, for the lead**

- At 1024 and 390 px the header hides the patient's name (0 px wide). The viewport strip shows it.
- If study metadata fails (401, 404, 500, offline), the screen stays on "Opening study…" for ever.
- A text SR opens with no identity on the viewport and image tools enabled. Its handler is unchanged.
- With two patients open, the second is tagged "Prior", on CT as well.

**Passed**

- Drawn traces against values computed with pydicom: within 0.02 mV on every lead of a real public ECG
  (pydicom's `waveform_ecg.dcm`) and of eight synthetic ones. Grid spacing measured from pixels is right.
- One uncalibrated channel, zero sensitivity, pressure channel, label conflict, padding, 24 h recording.
- Hostile PDF (scripts, links, launch, remote image): nothing ran, no request left. 300 pages; locked PDF.
- 342 MB video opens in 3.5 s; memory returns after leaving, four times over. H.265 and MPEG-TS explained.
- 40 random switches between two patients with slow replies: no stale content or wrong identity.
- Every default shortcut on ECG, PDF and video beside a CT: no error; the CT's view never changed.
- Search failures are reported, though a refused sign-in reads the same as any other failure.

**Leads below the fold.** At 1024 and 1366 x 768, V3 to V6 of the real ECG start off screen; at 1080,
V6. The footer says "12 leads: scroll down to see all" in quiet text. A reader could miss it.

**Design section.** Matches: message and loading arrangement, trace and grid, scale, notice icon, black
viewports in all three themes. Does not match: the engine toast (7) and the narrow viewport (8).

**Not tested:** `test:perf` against main (this build passes its budget: first image 567 ms), local
files, a real sign-in server, other browsers, screen readers, big-endian files, a real PDF or video.
