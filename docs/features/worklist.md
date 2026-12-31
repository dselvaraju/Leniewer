# Worklist

Slice 3 of the [Focus reading screen](focus-reading-screen.md), whose brief is accepted. Its must-keep table, "must never do" list, tokens
and type apply here. [Patient match and order](patient-match-and-order.md) is cited as PM.

## Brief

A reader looks for a study, checks that it is the right patient, and opens it with the right priors. Copied from slice 3:

16. Rows and preview show name, ID, birth date, age, sex, study date, modality and description, wrapped rather than shortened for name and ID. The regulatory label is on screen.
17. The thumbnail is a real image of that study, whole, not cropped, on black. None yet, none possible and failed look different. Loading thumbnails never slows opening a study or marks it as opened.
18. The headline counts what is listed: "43 studies, 12 not yet opened here". If the search limit (200) is reached, it says there may be more.
19. The preview shows one whole image marked "Preview", the series, and other studies with PM's tags, reasons and ticks. The button names what will open. A late answer never fills another patient's preview.

**To make them testable**
- 16a. At 390, 768, 1024, 1366, 1440, 1920 and 2560 px, in both looks, no name, ID, birth date or label is cut, covered or ended with "…".
- 16b. All ten columns of today are in the compact table; the choice of view survives a reload.
- 17a. Thumbnail and preview have the aspect ratio of the image. At most 4 picture requests run at once, only for rows on screen or one screen below. On Open the rest are cancelled; first image time stays in the `pnpm test:perf` budget.
- 17b. Choosing, previewing and loading pictures never change `leniewer.opened.v1`. Opening does.
- 18a. Every wording in "Headline" has a test. "May be more" shows when any one request returned 200 rows, not when the merged list has 200.
- 19a. With answers delayed and in reverse order, 20 quick selections end with name, picture, series and priors of the last study only. No earlier picture is on screen after the name changes.
- 19b. **Enter while a search is waiting opens nothing.** Today it opens the study that was chosen before the search.
- S1. A patient ID with letters and no digits (`PROBE-ECG`), and part of an ID (`SYN-MG`), find the study.
- S2. `One, Ann`, `Ann One`, `one ann` and `One^Ann` find the same studies.
- S3. CT and MR together list every CT and every MR study.

**Found in today's build** (:3000, 51 studies). S1 to S3 and 19b fail: `PROBE-ECG` 0 found, `One, Ann` 0 found (although the row shows the
name that way), CT 34 found but CT with MR 0, because Orthanc does not accept the backslash list. With `Probe, ECG` chosen, typing "Mammo" and Enter
opened `Probe, ECG`: a **wrong patient defect**, to be fixed in this slice at the latest. The archive also answers in no date order, so the
200 it sends may not be the newest.

**Step 1 is built** (`searchText.ts`, `archiveSearch.ts`, `useStudySearch.ts`): S1 to S3, 19b, the limit and a partly failed search,
in the present layout, with the ticked priors tied to their study. Tests: `worklist-search.spec.ts`, `unit/search-text.spec.ts`.
Both gates returned 36ad69d: a double-click or a second Enter could open another study when the list changed in between, and some searches
missed studies without saying so. Now one study is opened from the page and no more, both clicks must be on the same study in the same list,
and nothing opens (Enter, button or double-click) within 0.4 s of the list putting another study there. Both gates returned 8db2049 because the button lacked that last rule. They returned 6b62873
because a row chosen by click or arrow just after the rows had moved could still be opened; such a choice now waits 0.4 s too.
Gate 4 passed 94bd2b0 and gate 5 returned it: the 0.4 s ran from when the list was computed, and a long list on a slow computer is on screen later than that.
It now runs from the first frame that shows the change, and a refresh that brings the same studies in the same order starts no wait.
Both gates returned aa11eaf: rows that moved without a new order (a line above them going away, a longer description) and the right-click menu got past the wait,
and the compact table left no room for descriptions near 1280 px. The wait now starts whenever a row stands elsewhere on screen or belongs to another study
(`place` in `LeniewerWorklist.tsx`), for every way of opening, and the preview folds under 1340 px. Tests: `worklist-defects.spec.ts`.
Both gates returned acdba31: at the end of the list the browser scrolls back by itself when the list gets shorter, the window taller or the folded bar lower,
and a font that arrived late moved rows with no new drawing; neither started the wait. `place` now also notices a scroll position that was cut back, and watches the
size of every row and of all that stands above them. Tests: "at the end of the list" and "a font that arrives late".
Both gates returned df37f68: the browser can also scroll the list forth again by itself (its scroll anchoring) when it had been cut back and gets its room again, and at
125% display scaling scrolling started a wait though no row had moved. Anchoring is now off, any scroll that comes with a change of size starts the wait, in either
direction, and rows count as moved from one pixel on. Tests: "high again", "shrinks and grows again", `worklist-scaled.spec.ts`.
f6a5716 passed gate 4 and was approved at gate 5, with a green CI as condition. CI had been red on 8db2049 to acdba31 without the builder noticing (five older flows expected
the old wording and order; df37f68 and later hit the job's 45 minute limit). 5cbce11 changes only those tests and splits the flows into three CI parts; both gates passed it.
**Open:** a list that changes size there and back within one drawn frame, with a layout between, can be scrolled back by the browser without a wait, as only the scroll
position is then seen to differ. It was made with emulated window sizes and a page script; 28 of 28 tries with a real window were held, and nothing in Leniewer does it.
f6a5716 was accepted by the clinical lead against all criteria.
**Open:** the folded bar (compact, under 1340 px) does not give the relation and reasons of a ticked prior, only the preview does (first to do). An ECG study without images
says "1 item" on its card and "1 image" in the preview. In the compact table the last digit of a 10-character accession number can stand alone on a second line, and three modality tags stack.
**Open:** the list of priors moves down when the series arrive after it, so a tick can land on the neighbouring prior (it shows; as before). A 160-character description
makes a very tall compact row near 1340 px. Changing the view changes it in other open tabs too.
**Open:** after opening local files the worklist lists those until the page is loaded again (as before).

**Open after step 1 (minor or for later steps):** an archive that cuts its answer below 200 with a QIDO `Warning` header is not noticed; names are found
with the accents the archive accepts; repeated Enter during a slow search opens the first result shortly after it appears; `*`, `?` and `\` are dropped without a word;
"Cannot destructure property 'viewport'" can appear in the console when reading is left quickly.

**Steps 2 to 7 are built** and passed gates 4 and 5. Tests: `worklist-pictures.spec.ts`, `unit/worklist-*.spec.ts`. The static demo carries one drawn
picture for each series. Different from the design: lists and dates are groups of toggle buttons (`aria-pressed`), not radio groups; the row's three columns
end at a fixed 132 px so that all rows line up; the small picture stands in for the large one while that loads.

**MedDream.** [Search](https://meddream.com/documentation/user-guide/search-of-studies/) by ID, name, accession, modality, description, date, source AE
and report status, with sorting. [Opening](https://meddream.com/documentation/user-guide/opening-studies/) from the list, several in one window, or
Ctrl for a new window. All are below, except source AE and report status (Open questions).

**Test data.** `generate_ct.py --match-pairs`, `generate_hanging.py`, `generate_nonimage.py`, `samples/manifest.json`. To add, synthetic: 250 small studies of mixed
modality; one with no instances; one whose picture fails; a 120-character name; names in Arabic, Thai and Japanese; blank name, ID, birth date and study date; 20 modalities.

## Design

Mocks, outside the repository: `/tmp/wl-design/tide.html`, `studio.html`, `table.html`, `phone.html`, `phone-preview.html`. Sample names, drawn pictures. Where they differ from this text, this text wins.

**Idea:** a page, not a grid. A large sentence says what is listed, each study is a card with its own picture, and the chosen study has a large preview with one filled button. No side navigation, header band, column headings or footer band.

### Layout
Page padding 16, bottom line 32 high, gap between list and preview 20. The preview is `clamp(400px, 38vw, 960px)`; the list takes the rest.

| Window | List | Preview | Arrangement |
| --- | --- | --- | --- |
| 2560 x 1440 | 1548 | 960 | Row has a fifth column: accession, referring |
| 1920 x 1080 | 1138 | 730 | The same |
| 1440 x 900 | 841 | 547 | Four columns; accession under the modality |
| 1366 x 768 | 795 | 519 | The same; picture 258 high |
| 1024 x 768 | 572 | 400 | Lists, date and modality become three menus; "Open files" becomes an icon |
| 768 x 1024 | 736 | own page | Three menus, targets 44 px |
| 390 x 844 | 362 | own page | One column in a row |

Rules by **list** width (container query): 1000 and up adds the fifth column; under 720 uses menus. By window width: under 1000 the preview is a page; under 600 the row is one column. Two monitors: the page fills one window; Ctrl+Enter opens a study in another.

**List column, top to bottom**
1. Bar, 44 high: logo; search (max 440 wide, pill, `surface2`, 1 px `control` edge); **Open files** menu (Files, Folder); refresh; look; settings menu.
2. Headline: 20 above, 14 below. At its right end, sort menu and view switch (Cards, Compact).
3. Lists, pills 34 high: **All studies**, **Not yet opened 12**, saved lists, **Save list**. What does not fit goes to a **More lists** menu; the active one is always in view.
4. Filters, 30 high. Left: **Any date**, Today, 3 days, 7 days, 30 days, **Dates** (from, to). Right: **Any modality**, then as many of CT MR CR DX US MG PT NM XA as fit, then **More** (the rest, RF, ES, ECG, DOC, OT). A chosen modality is never left inside More.
5. Rows, scrolling, 6 apart.

**Bottom line:** regulatory label first, always whole, `warning`; archive name; key hints at the right (hidden under 1000). It stays above dialogs, as `.lw-wl-foot` does today.

### Row
Radius 16, `surface2`, 1 px hairline, padding 8 (16 right), at least 80 high, growing with its text. Grid `64px 1.08fr 1.12fr auto`, gap 16.

| Part | Holds |
| --- | --- |
| Thumbnail 64 x 64, radius 9 | See "Pictures" |
| Patient | Name 16/20; "ID **0028417**" 13/18, value in the ID font 600; "Born 14 Mar 1968, 58 Y, female" 13/18 `textMid`. All wrap, breaking inside a long word if needed |
| Study | Description 14.5/19 600, wraps; modality tags; "Acc A-2612-0418". Three tags, then "+17" with all of them in the tooltip |
| End, right-aligned | Date 600 and time; "218 images"; "✓ Opened here" |

- **Not yet opened:** 9 px accent dot before the name, and name weight 700. **Opened:** no dot, weight 550, "✓ Opened here". So the difference does not depend on colour.
- **Chosen:** 2 px accent ring and 14% accent fill. Hover: `surface3`. Both change at once, without moving the row.
- Click chooses, double-click opens without priors (as today). Ctrl+click opens in a new tab.
- **Right-click menu:** Open (with the button's own words, only on the chosen row), Open without priors, Open in new tab, Show only this ID, Mark as not yet opened.
- Under 600 px: `64px 1fr`; name, ID, birth line, description, then tag, date and time, then "Opened here". Accession, referring and image count are in the preview.
- One tap on a card under 1000 px opens its preview page.

### Compact table
The second view, for readers who want density. Chosen by the switch or **V**, remembered on the workstation. Offered from 1000 px. Columns: opened dot 26, Patient 18%, ID 104, Born 126 (with age, sex),
Study date 96 (time below), Modality 84, Description (rest), Accession 104, Referring 92, Images 60. Rows at least 36 high; cells wrap, nothing is shortened. Patient, Study date and Modality sort from the heading. Heading stays in view.
The preview is 340 wide. From 1000 to 1239 it folds to a 64 px bar under the table: name, ID, born, relation and reasons of what is ticked, **Preview** (opens it over the table, Esc closes) and the open button.

### Lists, filters, sort
- **All studies** clears search, modality and "not yet opened", and sets the date to the reader's own default (today's rule). Pressing **Any date** or **Any modality** clears only that one. No press ever leaves a filter that is not visible.
- Lists are single choice, with `surface1` text on a `textHigh` fill. Dates are single choice, modalities multiple, `textHigh` on `surface3`. The accent is kept for the chosen row, the dot and the open button.
- **Save list** opens today's dialog, says in words what is saved, and is disabled while nothing is filtered. A saved list holds search, dates and modality, and whether opened ones are hidden. Right-click, its **…** button or the menu key gives Rename and Delete; Delete can be undone for 6 seconds. Editing a filter leaves the list; it is not changed silently. Existing saved lists keep working; "Dates" adds a `{from, to}` range.
- **Sort menu:** Newest first (default), Oldest first, Name A to Z, Name Z to A, Modality. Cards and table share it. A blank name or date sorts last either way. Equal dates sort by time, then name, then study UID, so that rows never swap places.
- Results always keep the chosen order; a search does not re-rank them.

### Search
One box: "Name, ID, accession or description". It waits 250 ms after the last key; Enter searches at once.
- Trim, and drop `* ? \` as typed. Every text, digits or not, is asked as **ID**, **accession**, **name** and, from 3 characters, **description**. Merge by study UID.
- ID and accession: contains from 3 characters, else exact. If the archive refuses a contains search, ask for the exact value.
- Name: split on spaces, commas and `^`. One word: `*word*`. Several: the two longest, in both orders (`*one*ann*` and `*ann*one*`); any other word is then checked in the browser, on every name group. This holds for any script.
- Modalities. No text: one request each, merged. With text: ask without modality and filter in the browser. Never send a list joined by a backslash.
- The part of a name, ID, accession or description that matched is underlined, so that it is clear why a row is listed.
- A search that partly failed keeps its results and says so (Headline). An answer to an earlier search is dropped.
- **While a search waits, Enter, double-click and the open button do nothing**, rows are `aria-busy`, at 55%, and the button says "Searching". When the answer comes, the first row is chosen, also over a row clicked before it; a second Enter opens it.

### Headline
`h1`, one sentence for screen readers. First part 34/40 700 (30/36 under 600 px), second part 15/22 `textMid` with the number in `textHigh`. Warnings add the triangle icon and `warning`. A search or a failure is never shown as "0".

| Case | First part | Second part |
| --- | --- | --- |
| First load, or a new search | Searching | "Looking in Local Orthanc", with the scan line |
| Refresh, same filters | unchanged | unchanged, with the scan line |
| Results | 43 studies (1 study) | 12 not yet opened here / All opened here |
| Not yet opened list | 12 not yet opened here | Of 43 studies |
| Limit reached | 200 studies shown (the real number) | There may be more, and newer ones may be missing. Narrow the dates or the search. |
| Part of the search failed | 7 studies | The search by accession failed. A study may be missing. **Try again** |
| Failed | The archive did not answer | The reason sent, then **Try again**. The list is emptied |
| Nothing matches | No studies found | "For “Smith”, 7 days, CT." and **Clear search and filters** |
| All opened | Nothing left unopened here | Of 43 studies. **Show all** |
| Empty archive, no filter | No studies yet | Send studies to Local Orthanc, or open files from this computer |

"Here" means this workstation; the tooltip says so. The second part names a filter only when nothing matches, since the filters are in view.

### Pictures
**Source:** `/studies/{study}/series`, then `/series/{series}/rendered?viewport=160,160` for a row, `1024,1024` for the preview. Measured on Orthanc: 4 to 36 ms, 3 to 6 kB for a row, whole image, padded with black. Never list
instances for this (up to 3.8 s). First image series by series number, skipping a scout, localizer, topogram or survey when there is another; KO, PR, SR, SEG and RT objects are not images. If it fails, try the next, up to three. The archive picks the image and its window; Leniewer changes neither, and never says "middle image".
Pictures are kept in memory only (300 newest), by study and series UID, never on disk, and are cleared on leaving.

| State | Row, 64 px | Preview | Screen reader |
| --- | --- | --- | --- |
| Not asked yet | Black, modality letters in `--lw-i-mid` | - | nothing |
| Loading | The same, with a moving scan line | Black, scan line, "Loading picture" | nothing |
| Shown | Image, `object-fit: contain`, black | Image, "Preview", "Not for reading", series name | "Picture" |
| Not possible: only ECG, PDF, SR, OT and the like | `surface3`, no black, icon and "ECG", "PDF", "Report" or "No images" | Icon, "This study has no images", "It has an ECG. Open the study to see it." | "ECG, no picture" |
| Failed | Black, 1 px warning edge, broken-image icon, "No picture" | "The picture did not load", reason, **Try again** | "Picture failed" |
| Archive sends no pictures (first three studies answer 404, 406 or 501) | As "not asked yet"; stop asking | "This archive sends no preview pictures. Open the study to see its images." | nothing |

"Report" only for SR. A 0-image study says "0 images", is "No images" without asking, and can still be opened. Choosing a failed row tries once more by itself.

### Preview
Radius 18, `surface2`. Only the middle scrolls, so patient and button are always in view.
1. **Picture**, black, 46% of the height, 36% when the window is under 800 high, at least 200. A 34 px line above the image, never on it: "**Preview** Not for reading", and the series name at the right.
2. **Patient:** name 25/30 700, other name groups under it 14/20; "ID, Born, age and sex" 14/20; then modality tags (all of them) and description; date, time, accession, referring. Text can be selected and copied. If this would take more than half of the panel (very long names), the whole panel scrolls and only the button stays.
3. **Series:** cards at least 148 wide, 48 px picture, name (wraps) and "CT, 109 images". Pictures for the first 12, loaded after the main one; the rest show modality letters. Pressing one shows its picture above; it changes nothing about what opens. States: "Looking for series", "The series list could not be loaded" with **Try again**.
4. **Other studies with this ID:** tick, date, modality, description, relation with icon and gap (PM's words); reasons below in `warning`. Order and automatic tick as PM 8 and 9. "No other studies with this ID", "Looking for priors", "Could not check for priors" with **Try again**. No ID: "No patient ID, so priors cannot be looked for".
5. **Button**, 46 high pill, accent, words from `openLabel`: "Open", "Open with 1 prior", "Open with 1 prior and 1 not confirmed". While priors are looked for: "Open", and beside it "Still looking for priors. Opening now leaves them out." Otherwise "or press Enter".

**Changing quickly:** name, ID and all row data change in the same frame, and the old picture, series and priors are removed in that frame. The row's own thumbnail fills in at once if there is one. Requests start after 150 ms on one study; earlier ones are cancelled and their answers dropped by study UID. Ticks start afresh for each study.

**As a page (under 1000 px):** "‹ 43 studies" at the top, 44 high; the same order; button and label fixed at the bottom. Browser back returns too, with scroll position and focus on the same card.

### Opening files
Button menu Files and Folder, or drop anywhere: a 2 px dashed accent frame 16 px inside the window, "Drop DICOM files or folders to open them", "Files stay on this computer. Nothing is uploaded." The regulatory label stays above it. Progress ("Reading 120 of 480 files") and errors go under the headline.
**First run, empty archive:** the same words as a card in the list area, 420 high at most, with **Choose files** (filled) and **Choose folder**. The preview area is not drawn. Search and filters stay. On touch, no drop text.

### Keys, focus, names
- Tab order: search, Open files, refresh, look, settings, sort, view, lists, dates, modalities, rows, preview. Each group is one stop, arrows move inside. F6 and Shift+F6 move between top, rows and preview.
- `/` search. Up and down choose, from the rows or the search box. Home, End, Page Up and Down in rows. Enter opens, Ctrl+Enter in a new tab. Esc clears the search, then leaves it. V changes view. Menu key or Shift+F10 opens the row's menu. Letter keys do nothing while typing.
- Start: focus in no field, first row chosen, arrows work at once. After returning from reading: same list, filters, scroll and row, with focus on it.
- Cards: `listbox` "Studies" with `option`s. Compact: `grid` with `aria-selected`. Name of a row: "Berg, Tomas. ID 0031190. Born 2 Sep 1985, 41 years, male. MR brain with contrast. MR. 28 Dec 2026, 09:52. 412 images. Not yet opened here."
- The headline is a polite live region, spoken once per finished search. Lists and dates: `radiogroup`. Modalities: `aria-pressed`. Preview: region "Preview of Berg, Tomas". Focus ring 2 px accent, 2 px outside, never clipped by the scroller.
- Two ways to each: open (button, Enter, double-click, menu), view (switch, V), files (button, drop), one patient (menu, search), delete list (its button, right-click).
- **Clicks:** newest study with its prior 1 (today 1). Not yet opened CT of 7 days 3, or 1 once saved (same). Any date again 1 (same). MedDream's were not measured.

### Colours
Existing tokens only (`TIDE_WORKLIST`, `PALETTES.studio`, `ON_IMAGE`, `--lw-accent-soft`). Computed contrast, Tide / Studio:

| Pair | On `surface1` | On `surface2` | On `surface3` | On the chosen row |
| --- | --- | --- | --- | --- |
| `textHigh` | 15.3 / 17.0 | 13.1 / 18.6 | 9.4 / 15.1 | 9.0 / 14.9 |
| `textMid` | 8.9 / 6.9 | 7.6 / 7.5 | 5.5 / 6.1 | 5.3 / 6.0 |
| `warning` (label, reasons) | 10.4 / 6.8 | 8.9 / 7.5 | 6.4 / 6.1 | 6.1 / 6.0 |
| `prior` | 10.7 / 8.0 | 9.2 / 8.7 | 6.6 / 7.1 | 6.3 / 7.0 |
| `accent` (ring, dot) | 12.1 / 6.0 | 10.4 / 6.5 | 7.4 / 5.3 | 7.1 / 5.3 |
| `control` (edges) | 6.1 / 3.9 | 5.2 / 4.3 | 3.7 / 3.5 | 3.6 / 3.4 |

Open button 10.6 / 6.5. Active list pill 15.3 / 17.0. On black: text 18.5, muted 11.5, warning 13.4. The hairline is decoration only.

**Motion:** 140 ms ease-out for hover and menus. A picture fades in over 140 ms; an old one never fades out. Scan line while loading. Rows, preview and view change at once. Reduced motion: none; the scan line stands still.

### Bad-tempered cases
- **Very long name or ID:** wraps in full, the row grows. **20 modalities:** 3 tags and "+17"; all in the preview.
- **Blank:** "No name", "No ID", "No birth date", "No study date", "No description", in `textMid`, never an empty space. Age is left out without a birth date or study date. A placeholder such as 19000101 is shown as sent.
- **Other scripts:** first filled name group in the row, others in the preview. Each name, ID and description in its own `<bdi>`, so that right-to-left text does not move its neighbours.
- **Same name twice:** ID and birth date are in every row, so nothing extra is needed.
- **Storage full or private window:** opened marks last for this session, as today.

### Not on this screen
Urgent, waiting time, assigned to me, unread, reported, finished, signed. "Not yet opened here" is the only status.

### Build order
Each step passes alone; `data-cy` names stay. A row keeps `leniewer-worklist-row` in both views.
1. `useStudySearch`: S1 to S3, limit, partial failure, and the Enter rule. This can go out first.
2. New `useStudyPictures` with the queue. 3. Page, cards, lists, filters, headline. 4. Preview and its page. 5. Compact table. 6. Files and first run. 7. Remove unused `.lw-wl-*` rules.

Kit: `Menu`, `Tip`, `Dialog`, `Button`, `ScanLine`, `Icon`, `LookSwitch`. New: `StudyCard`, `StudyPicture`, `StudyPreview`, and `Segments` (view switch, dates).

## Open questions
Building goes on with the answer given.
1. Owner: MedDream also filters by source AE and by report status. *Neither now.* QIDO has no reliable field for the source; "reported" would need a rule for which reports count, and could be read as signed.
2. Owner: today a new workstation starts at all dates, which reaches 200 studies on any real archive. *Keep "Any date" as the default for small sites; hospitals set 7 days in the site config.* The limit warning covers both.
3. Radiologist: is it right that double-click opens without priors while Enter opens with them? *Keep: the must-keep table lists it, and the menu names both.*
4. Radiologist: under 2 years, should age be in months or days ("0 Y" today)? *Yes, but as a separate change, together with the identity capsule.*
5. Archives other than Orthanc have not been tried for pictures. *Build the "sends no pictures" state first; test the next archive when one is available.*
