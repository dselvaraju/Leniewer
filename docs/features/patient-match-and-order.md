# Same patient, right order

Stage 1, "Safe base". Gate 1 brief. Closes safety defects 1 to 3, blocker 4 and minors 5 to 7 in the [last test
report](ecg-pdf-video-open.md#test-report).

## Reader and moment
A reader opening a study with others beside it, from the worklist or an address. Before comparing, they must know which study they are
reading, whether the other is the same patient, and which came first.

## What MedDream does
[Patient history](https://meddream.com/documentation/user-guide/patient-history/) searches by Patient ID; the page names no other check.
[Hanging protocols](https://meddream.com/documentation/user-guide/hanging-protocols-settings/) leave a viewport empty when no matching
prior is found. We match the empty viewport, and are stricter on identity.

## Must do
**Same patient?** Compare three identifiers with the study being read. Each *agrees*, *contradicts* or is *unchecked*.

1. **ID** (with issuer). Trim outer spaces. Same ID agrees; a different ID, or two different issuers, contradicts. A difference only in
   letter case is unchecked. Issuer: trim, ignore case; missing on one or both sides is not a contradiction.
2. **Name.** Compare each group (alphabetic, ideographic, phonetic) filled on both sides; one that differs makes the name contradict; no
   shared group is unchecked. Ignore case, width, punctuation, spacing, title (prefix) and, on Latin letters only, accents (Ł = L, Ø = O).
   Keep marks in other scripts. Family and given names must be equal. A middle name on one side only still agrees; two different middle
   names, or any suffix difference (Jr, Sr), are unchecked.
3. **Birth date.** Equal agrees, different contradicts, blank on either side is unchecked.
4. **Placeholders count as blank**, from one shared list. ID: one repeated character (0000, XXX), or UNKNOWN, UNIDENTIFIED, ANON,
   ANONYMOUS, NONE, NA, N/A, NULL, TEST, TEMP, 123456. Name: contains UNKNOWN, UNIDENTIFIED or ANONYMOUS; is JOHN or JANE DOE; or has only
   words from the ID list, PATIENT, NAME, NO, MALE, FEMALE. Birth date: not a real date, after its own study date, 19000101, 00010101 or
   11111111. IDs are compared with the list after removing punctuation, and a single 0 or nothing left counts as blank. A name with an
   unreadable character (`?` or U+FFFD) agrees only with an identical one; a name with nothing readable is blank.
5. **Result**, first that fits, and the same whichever study is asked about first:
   - **Different:** two or three identifiers contradict.
   - **Confirmed:** ID and name agree, sex is not M against F, and either the birth dates agree, or both are blank and the issuers are
     equal or both missing. Sex O or blank contradicts nothing.
   - **Not confirmed:** everything else. Sex alone never makes a patient "different".
6. **Order**, only for a confirmed patient: from Study Date, then Study Time to the precision both share. Earlier is **Prior**, later is
   **Newer**. Same date with a time missing or equal is **Same day**. A date missing or invalid on either
   side is **Order not known**. Never use series dates, UIDs, list position or arrival order instead.
7. The first study in the address is Current, in every protocol including the default. Nothing hangs before it arrives. If it fails, the
   panes say so; no other study takes its place, in a pane or in the header.
8. Ticked in the worklist: one Prior at most, the newest sharing an image modality, else the newest. With several Priors open, the same
   rule fills the comparison slot, whatever the address order.
9. Newer, Same day, Order not known, Not confirmed and Different are never ticked or hung automatically. The reader can tick them; they
   then open in the series list, and reach a pane only when the reader puts them there. Their tag stays.
10. An empty comparison slot gives its reason (Design). "No prior found" only after the archive search succeeded.
11. One rule, one answer: worklist, address, pane tags, header, series list, protocols, slots, findings and load messages. The worklist
    asks the archive for issuer, sex, study time and all name groups. If images later give a stricter answer, every place changes, and a
    study hung automatically leaves its slot.
12. A name is shown from its first filled group. "No name" appears only when all three are blank.
13. MPR, 3D and every volume tool open the active pane's series, prior or not, with its tag, or refuse with today's reason.

14. A single study whose series name different people (rule 5: not confirmed or different between two of its series) shows the header
    chip "More than one patient in this study" for as long as it is open. The header then names the person in the active pane, and the
    series list marks each series that does not match the first with its reason. That study is never a Prior and has none hung.

Known limits: identity is read from the first image of each series; the archive search stops at 500 studies; local files cannot be
checked for priors.

Sources: name, ID, birth date and sex [may be empty](https://dicom.nema.org/medical/dicom/current/output/chtml/part03/sect_C.7.html), as
may [study date and time](https://dicom.nema.org/medical/dicom/current/output/chtml/part03/sect_C.7.2.html), which mark the study's start.
The [issuer](https://dicom.innolitics.com/ciods/ct-image/patient/00100021) is the authority that issued the ID. [Name
groups](https://dicom.nema.org/dicom/2013/output/chtml/part05/sect_6.2.html): any may be absent. DICOM
[allows](https://dicom.nema.org/medical/dicom/current/output/chtml/part04/sect_C.2.2.2.html) name matching that ignores case and accents.
IHE covers [unidentified patients](https://wiki.ihe.net/index.php/Patient_Information_Reconciliation) under generic registration. Name and
assigned number are two [acceptable
identifiers](https://jointcommission.org/standards/standard-faqs/home-care/national-patient-safety-goals-npsg/000001545) (Joint
Commission). The two-contradictions rule, placeholder list and blank-date rule are our product choices.

## Decision table
Reading: ID `A1`, `One^Ann`, born 19700101, F, no issuer, 20260601 10:00. The other study is identical but dated 20260101, except as
listed. "Both" changes both studies.

| # | Change | Expected | # | Change | Expected |
| --- | --- | --- | --- | --- | --- |
| 1 | none | Prior | 17 | ID `B2` | Not confirmed |
| 2 | ID `A1 `, name `ONE^ANN^^` | Prior | 18 | ID `B2`, name `Two^Bob` | Different |
| 3 | `One^Ann^^Dr` | Prior | 19 | ID `B2`, born 19800101 | Different |
| 4 | `One^Ann^Mary` | Prior | 20 | name `Two^Bob`, born 19800101 | Different |
| 5 | `Oné^Ann` | Prior | 21 | issuers North, South | Not confirmed |
| 6 | issuer North on one side | Prior | 22 | issuers North, South; name `Two^Bob` | Different |
| 7 | both: birth date blank | Prior, birth date not checked | 23 | both: ID UNKNOWN, `Unknown^Unknown`, no birth date; F, M | Not confirmed |
| 8 | both: birth date blank; issuer on one side | Not confirmed | 24 | both: ID UNKNOWN | Not confirmed |
| 9 | birth date blank on one side | Not confirmed | 25 | both: only ideographic `山田^太郎` | Prior |
| 10 | born 19700110 | Not confirmed | 26 | ideographic-only against alphabetic-only | Not confirmed |
| 11 | `Two^Ann` (new surname) | Not confirmed | 27 | same alphabetic, different ideographic | Not confirmed |
| 12 | sex M | Not confirmed | 28 | dated 20261201 | Newer |
| 13 | sex O or blank | Prior | 29 | 20260601 08:00; 12:00 | Prior; Newer |
| 14 | ID `a1` | Not confirmed | 30 | 20260601, time blank or 10:00 | Same day |
| 15 | `One^Ann^^^Jr` | Not confirmed | 31 | date blank, on either side | Order not known |
| 16 | both: middle names Mary, Rose | Not confirmed | 32 | row 9, dated 20261201 | Not confirmed |

## Must never do
- Show another study as the one being read, or call a later or undated study "Prior".
- State "Different patient" on one mismatch, hide a possible prior, or let a tick turn "not confirmed" into "Prior".

## Test data
Rows 1 to 32 are unit tests. In the browser, extend `generate_ct.py` to set ID, issuer, all name groups, birth date, sex, date and time:
one pair each for rows 1, 7, 9, 18, 21, 23, 25, 28, 30, 31, plus delayed and failed loading of the current study. Existing fixtures cover
the protocols and rule 13. Samples with no birth date in both cover row 7. `patient-order.spec.ts` must pass; unit tests that expect
"different" on one mismatch change to this table.

## Out of scope
Confirming or merging patients in the viewer, Other Patient IDs, archive cross-referencing (PIX), searching beyond the same ID, time
zones, spelling variants (Müller, Mueller), a site-editable placeholder list.

## Needs a radiologist (work goes on with the default given)
- Birth date blank on both: enough for an automatic prior? Default: yes, saying it was not checked. Blank on one: no.
- Same ID, name and birth date but M against F: default not confirmed.
- Same-day earlier study, or last month's, as first comparison? Default: the newest earlier one. Hang a Newer study? No.

## Design
Interim, today's kit: words and placement only.

- **Pane tag, findings, series list:** "Current", "Prior", "Newer", "Same day", "Order not known", "Patient not confirmed", "Different
  patient". Prior keeps the prior colour; the last two use the warning style; the rest are neutral. Tag place unchanged.
- **Series list adds the gap:** "Prior · 5 days earlier", "Newer · 6 mo later", "Prior · same day, 2 h earlier". Days under 60, then whole
  months under 24, then whole years, all rounded down. The study date stays beside it.
- **Reason line**, worklist and series list, under a study not confirmed or different: "Check before comparing:" then each cause, such as
  "birth date missing in one study", "different name", "different ID issuer", "placeholder ID", "different sex", and that study's name and
  birth date. Row 7 reads "Prior", with "No birth date to check" in the same place.
- **Header chips:** "Multiple patients" if any is different; "Patient not confirmed" if any is not confirmed; both may show. The prior
  count counts Prior only. This replaces the trigger in rule 7 of [identity](identity-and-corner-text.md).
- **Worklist:** list title "Other studies with this ID". Button: "Open with 1 prior and 1 not confirmed", naming each kind.
- **Empty slot**, first that fits: "No prior R CC" (prior open, view missing; "No matching series in prior" elsewhere); "Prior not
  opened"; "Possible prior: patient not confirmed"; "No earlier study: newer study in series list" (or "same-day", "undated"); "Could not
  check for priors"; "No prior found". While searching: "Looking for priors".

## Test report

Gate 4, 2026-12-28, commit `ae0f33f`, production build. **Result: RETURN.** Failing tests: `tests/e2e/patient-match-defects.spec.ts`.
"Late" defects 2 and 3 need a source that loads series one by one, as the demo does; the default Orthanc setup does not.

**Safety**

1. **One study holding two people is read under one name, with no warning. Old.** Open a study with series 1 of One, Ann (1970) and
   series 2 of Two, Bob (1980), and show series 2. Header: "One, Ann, 01-Jan-1970", no chip. Pane text: "Two, Bob, 01-Jan-1980". Expected:
   a warning in the header. The rule already sees it: Ann's own prior is then called "Different patient". The brief has no line for this.

**Major**

2. **A study found to be another patient's comes back to a pane by itself. New.** Current and prior hung; one series of the prior fails.
   Go to one pane, one-up or MPR of the current study, press Retry; the series is of another person. Going back hangs that study beside the
   current one again. The tag says "Different patient". Expected: slot stays empty (rules 9 and 11). The same after MPR of the prior itself.
3. **The slot it leaves denies a real prior. New.** As 2, with a second, true prior open: the slot reads "No matching series in prior",
   though that prior has CT series. Expected: that prior, or a true reason (rules 8 and 10). It stays in the series list and the count.

**Minor**

4. Header says "No name", without a birth date, when only the first series lacks them. Old.
5. Print shows "Referring: No name" when no referring physician was sent. New.
6. The reason line can contradict itself: "different name (One, Ann)" for a study whose other series, or ideographic name, differs. New.
7. With both chips at 1024 px the birth date is cut to "0", and sex, date and prior count are hidden; at 1366 the prior count is hidden.
   The name and ID stay whole. At 390 px the header shows no identity (known).
8. The current study fails, the reader puts another in the only pane, then Retry: the current study arrives but is not hung.
9. The key image list gives a date but not "Prior" or "Patient not confirmed".

**Passed**

- Rows 1 to 32 and six extra cases, as separate DICOM studies in the viewer, each in both address orders: 76 of 76 for relation,
  what is hung, and the first pane. Swapping the studies never changed the answer about the patient.
- Worklist: 15 studies with one ID all listed, one prior ticked; button wording; failed search; Enter before the search ends.
- Five studies open; current study failing, then Retry, with four in the address; swapped panes; a not-confirmed study kept through MPR.
- MPR from all four MR panes and the prior; 3D and MIP of the prior; fusion only on the study with the PET. Mammogram panes refuse MPR.
- Mammogram comparison stages: views, sides and dates right; slot reasons with the prior unopened and with a newer study.
- Findings carry the relation; report and print hold only the current study's measurement and key image. Length agreed with the pixel scale.
- Nine public studies and the synthetic CT, MR, X-ray, mammogram and PET/CT open without faults.

**Not tested:** `test:perf` against main, room themes, keyboard-only use, real sign-in, other browsers, local files, contradictions inside
one series, more than 500 studies with one ID, saving key images or a report across studies, an old build beside this one (new or old is
judged from the code).
