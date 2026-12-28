# Identity and corner text

Stage 1, "Safe base". Gate 1 brief. "Identity line" means wherever the layout shows the patient; the
rules carry over to the Focus layout.

## Reader and moment

Anyone reading any study, from opening it to closing it, at any window width. They must be able to
answer "whose images are these?" without a click, and see the anatomy without text over it.

Measured today: the banner name has 0 px at 1180 px and narrower, 32 px at 1280, and 117 of 152 px at
1366. At 390 px the identity is gone. Corner text covers breast tissue on the sample mammogram, and
runs into burned-in text or anatomy on the sample ultrasound and portable chest X-ray.

## What MedDream does

[Specific features](https://meddream.com/documentation/user-guide/specific-features/) says its Montage
window shows patient ID, name and study date, and that DICOM overlays can be switched on and off. The
page does not describe an identity banner or where text sits on mammograms, so those rules use the
[IHE Mammography Handbook](https://www.ihe.net/wp-content/uploads/2018/07/IHE_Mammo_Handbook_rev1.pdf),
2.2.2.1.5: the workstation can show name, ID, age and birth date; on-image information sits opposite
the chest wall; the user can turn it on and off.

## Must do

Check 1 to 4 at 390, 768, 1024, 1180, 1280, 1366 and 1920 px wide.

1. Full patient name, patient ID and birth date are visible with no interaction. None is clipped,
   ellipsised, covered or scrolled away. Long values wrap.
2. When space runs out, other items give way first: accession, description, prior count, then sex and
   age. Whatever is dropped can still be reached in one action.
3. The "Multiple patients" warning and the regulatory label are never dropped.
4. The identity line never fades, auto-hides or sits under a panel, dialog prompt or menu bar. (The
   Focus concept fades overlays when idle; this line is exempt.)
5. A missing name, ID or birth date reads as missing in words, such as "No birth date". An age is
   labelled as age; today a study without a birth date shows "DOB (043Y)".
6. Age is whole years at the study date, from birth date and study date, unless the file supplies
   Patient's Age (0010,1010). `043Y` is shown as 43 Y; months, weeks and days keep their unit.
7. With more than one patient open, every viewport shows its own patient's name and ID, even with
   corner text switched off. The warning appears if patient IDs differ, if birth dates differ under
   one ID, or if any of several open studies has no patient ID.
8. Mammograms (MG): all corner text is on the side opposite the chest wall as displayed, and follows
   the image when it is flipped or rotated. At the opening zoom none of it overlaps breast tissue.
9. Ultrasound, CR and DX: at the opening zoom no corner text overlaps the displayed image, so it
   cannot collide with burned-in text. Check in 1x1 and 2x2 layouts.
10. If the reader zooms or pans the image under the text, one action hides the corner text and the same
    action restores it. While hidden, the viewport says so.
11. Window/level, zoom, image number and the Current/Prior tag remain available for every viewport.

## Must never do

- Show one patient's identity as if it covered another patient's viewport.
- Shorten a name or ID so that two patients could look the same.
- Cover, crop or mask burned-in text, including side markers.
- Change the identity on exported images; the existing export tests must still pass.

## Test data

- `samples/manifest.json`: `breast-mg` (left CC and MLO), `chest-us`, `chest-dx`, `chest-ct`.
- `tests/fixtures/generate_identifiable.py` makes a small synthetic CT with full identity fields; extend
  it for the cases below.
- Needed, synthetic: a 64-character name with a 64-character ID; a non-Latin name; a study with no
  birth date; one with no ID; two patients with similar names; two studies with one ID and different
  birth dates; a right-breast mammogram pair, since the sample has only the left.

## Out of scope

Phone and tablet reading beyond the identity line, the Focus layout itself, choosing which corner
fields to show, and detecting burned-in text by image analysis.

## Needs a radiologist

- Is name, ID and birth date the right minimum on a phone, or is sex or accession also needed?
- Which corner fields must stay on a mammogram (view, side, technique, compression)?
- May the image open slightly smaller to keep text off it (9), or is full size worth more?
