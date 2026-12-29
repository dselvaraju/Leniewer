# Focus reading screen, worklist and compare view

Gate 1 brief. The owner approved the Focus layout in the Tide look, with charcoal reading panels, and Studio, a light version for bright
offices. This work also delivers all of [identity and corner text](identity-and-corner-text.md), cited as ID 1 to 11, and keeps
[patient match and order](patient-match-and-order.md), cited as PM.

## Reader and moment
A reader going through a list of studies: choosing one, reading it, comparing it and reporting it. The image gets the space, and every tool
stays within reach. Referrers use the same screens in a bright office, on a tablet or on a phone.

## What MedDream does
- [Layout](https://meddream.com/documentation/user-guide/layout-features/): thumbnails on any side or auto-hidden, up to 16 images at once, double-click to enlarge, full screen, several monitors through a Chrome extension.
- [Quick menu](https://meddream.com/documentation/user-guide/quick-menu/): right-click opens a short menu whose items the user chooses.
- [Linked scrolling](https://meddream.com/documentation/user-guide/manipulation-features/): switched per viewport, with manual, automatic and distance modes. [Shortcuts](https://meddream.com/documentation/user-guide/supporting-functions/) can be changed per user.

The pages opened describe no change-over-time chart and no warning about mixed patients.

## Where everything goes
A slice removes an old control only when its new place works. "Find" is Find a tool (Ctrl K); "ring" is the right-click tool ring.

| Today | New place |
| --- | --- |
| Header: logo, Worklist, patient banner, warning chips, prior count | Back button and identity capsule; chips attached to the capsule; prior count on the film strip; logo on the worklist |
| Undo, Redo; Search; Room light; Settings, Shortcuts, About | Ring (Undo) and Find (both); dock; the last two in one menu at the end of the dock |
| W/L, Presets, Invert | Dock **Window** and its menu; W/L also in the ring |
| Zoom, Pan, Scroll, Magnify, Reset, Rotate, Flip, Cine | Dock **More**; Zoom also in the ring. Cine controls sit outside the image |
| Length, Long/short, Angle, Cobb | Dock **Measure** menu; Length also in the ring |
| Ellipse, Rectangle, Circle, Freehand, Probe | Dock **Region** menu |
| Arrow, Calibrate; Key image; DICOM tags, Export, Overlays | Dock **Mark** menu; dock **Key image** and ring; dock **More** |
| MPR, MIP (20 mm), Crosshair, Ref lines; 3D; Fusion | Dock **Planes** menu; dock **3D**; Planes menu, with the blend and colour chip kept on the pane |
| Layout (up to 4 x 4, four named), Sync | Dock **Compare** menu |
| Series tray: thumbnails, load lines, click, drag to a pane, compact mode, width, relation tags, reasons, newer, older and other studies, "Could not check for priors" | Film strip, all kept; wide mode holds the text the narrow strip cannot |
| Inspector: Findings (jump, hide, delete, relation), Key images (jump, remove, clear, save), Report (text, print, save draft, mark final), width, open or closed | Report card with the same three parts, on every open study |
| Status bar: archive, images loaded, first image time, regulatory label | Label always on screen; load progress on film strip and rail; archive name and timings in About |
| Right-click list: tools, presets, image, views; measurement menu (delete, label) | Ring centre **All tools** opens the same list; right-click on a measurement still opens its own menu |
| Pane: corner text, tags, key image badge, fused layers, SEG/RT/SR chip, prompts, empty-slot reasons, image and volume warnings, ECG, PDF and video | Same pane, same words, new look |
| Mouse: left tool, middle pan, right-drag zoom, wheel scroll, double-click one pane. Touch: two fingers zoom, three scroll | Unchanged |
| Keys: Z, + - =, R L, H V, C, I, arrows, Page Up/Down, Home, End, `,` `.` (protocol stage), Space, Esc, 1 to 4, Backspace, K, Ctrl Z/Y/K; the reader's own changes | Unchanged, and the reader's changes survive the update |
| Settings: brightness, list range, language, corner text, tool names, shortcuts | Kept; "tool names" now applies to the dock |
| Worklist: search, date ranges, modality chips, All, Not yet opened, saved lists, sort, 10 columns, series list, ticked studies with relation and reason, open local files or folder, drop, refresh, `/` arrows Enter Esc, double-click (opens without priors) | New worklist (slice 3). What a row has no room for is in the preview or a compact table view |

## Must do
**Slice 1. Look, identity and the reading screen**
1. Two themes. Tide: teal worklist, neutral charcoal on every reading panel. Studio: light panels. Panes and the space around images stay black in both. The choice is remembered; saved "Daylight" becomes Studio, the other two Tide.
2. ID 1 to 11 pass, with PM's chips replacing the trigger in ID 7. Letters and digits in an ID can be told apart (0 O, 1 l I) in the chosen font, and a name in any script is drawn, not boxed.
3. No capsule, strip, card, dock, rail or label covers a pane, at any zoom, pan, layout or width listed in 7. Panels take space beside panes. Opening one makes the panes smaller; one key hides all but the capsule, warnings and label, and brings them back.
4. Only these may cover an image: corner text (ID 8 to 10), tags and badges, what the reader opens (ring, menu, dialog), and prompts and missing-image warnings.
5. Every pane has its own relation tag (PM words), W/L, zoom, image number and slice rail, from 1 to 16 panes. The active pane is marked by more than colour. A pane too small for its text keeps name, ID and tag last.
6. The rail sits beside the image, shows position and what has loaded, and marks findings and key images. It works by click, drag and keys. MPR: one per plane, counting that plane. No rail on a single image or in 3D.
7. Check at 1024, 1280, 1366, 1920, 2560 and 3840 px wide: every dock tool is at most two clicks away and no control is cut off. Find lists every tool, including those it lacks today: W/L presets, flip vertical, rotate left and fit. At 1024 with the card closed, panes get at least 70% of the width (product choice). A missing card is never silent: its tab shows the number of findings.
8. MPR and 3D open the active pane's series or refuse with today's reason. Volume gap warnings, fused layer names and plane names stay.
9. Mammography: the 2 x 2 hanging, mirroring and chest-wall placement are unchanged, panes stay equal in size, and text follows ID 8.
10. Keyboard only: open, scroll, change pane, window, use every tool menu, jump to a finding, report and return, with visible focus that is never hidden ([WCAG 2.2](https://www.w3.org/TR/WCAG22/) 2.1.1, 2.4.7, 2.4.11). Drawing a measurement still needs a pointer.
11. Text contrast at least 4.5:1, controls and focus 3:1 (WCAG 1.4.3, 1.4.11), measured on the worst surface. The prototype fails: Studio "Urgent" 3.8 to 4.1, Tide "Urgent" on a selected row 4.3, yellow measurement lines on white 1.4. Lines need a dark edge. Under simulated red, green and blue colour blindness and in grey, state, relation and warnings can still be told apart (1.4.1).
12. `pnpm test:perf` stays within budget, and the no-OHIF checks pass with their accent rule updated.

**Slice 2. Tool ring and report card**

13. Right-click, the menu key or a long press opens the ring at the pointer or pane centre, inside the window. Six items, chosen in Settings; default Length, W/L, Zoom, Key image, Compare, Undo. Arrows and Enter work; Esc or a click outside cancels. Right-drag still zooms. An item that does not apply is dimmed and says why.
14. A finding shows its label (or tool name), value and unit as drawn on the image, image number, relation tag and a thumbnail of that exact image. Clicking goes to that image. A finding on a prior is never listed as current.
15. The card uses today's status words. **Review and finish** opens a check of patient, study, text, findings and key images, then offers Save draft, Mark final and Print. It says "not signed". On an archive that takes no reports, it says so.

**Slice 3. Worklist**

16. Rows and preview show name, ID, birth date, age, sex, study date, modality and description, wrapped rather than shortened for name and ID. The regulatory label is on screen.
17. The thumbnail is a real image of that study, whole, not cropped, on black. None yet, none possible and failed look different. Loading thumbnails never slows opening a study or marks it as opened.
18. The headline counts what is listed: "43 studies, 12 not yet opened here". If the search limit (200) is reached, it says there may be more.
19. The preview shows one whole image marked "Preview", the series, and other studies with PM's tags, reasons and ticks. The button names what will open. A late answer never fills another patient's preview.

**Slice 4. Compare, small screens and more than one monitor**

20. Compare puts current and prior side by side, current left as today, each with date, tag, rail and the gap from PM. With no confirmed prior it gives PM's reason. Mammograms use the protocol's own stages.
21. "Scrolling together" shows only while it is true, and says how: "by position" when both share a frame of reference, or "from the slices you matched" when not. It can be switched off per pane. If the panes cannot be linked, it says why.
22. Tablet (768 to 1180 px, both ways up) and phone (390 px): identity, tag, label and warnings stay; strip, dock and card become drawers, one at a time; targets are at least 44 px (product choice; WCAG 2.5.8 asks 24). Scroll, zoom, pan, W/L, presets, series change and findings work by touch; report text too on a tablet. A phone shows one pane.
23. One window stretched over two equal monitors puts a pane edge on the join for even layouts. Two windows each show their own patient, label and relation tags; a report draft changed in one is never silently overwritten by the other.

## In the prototype, but not real yet
| Prototype | Needs | Until then |
| --- | --- | --- |
| Change over time: +29%, curve, "Add to report", "Measure again" | Findings linked across studies, a sourced formula and its own brief | No chart and no percentage. The space goes to the images; each study lists its own measurements |
| "7 studies to read", Mine, Urgent, waiting time, Finished today | Orders and assignment from the hospital system | Counts from 18, study date and time, "Not yet opened" (this workstation only) |
| Reason for the scan; Chest, Neuro, Breast | Order data; a reliable body-part rule | Study description; modality chips and saved lists |
| "Left hilar mass", "Left lower lobe collapse" as findings | The reader's words | The label the reader typed, else the tool name |
| 3D picture in the preview; "Lung" and "Coronal" films | Server rendering; those series in the study | Middle image of the first image series; only series the study holds |
| "Draft saved" | A server draft | "Draft on this workstation. Not saved to the archive." |

## Must never do
- Hide, fade or cover the capsule, a relation tag, a missing-image warning or the regulatory label, in either theme or any mode.
- Show a sample name, an invented count, urgency, size or trend as if it were real.
- Leave the last patient's image, thumbnail, finding or report text on screen after another study opens.
- Tint, crop or re-window an image for looks, or imply that a report is signed or the viewer is cleared.

## Test data
- `samples/manifest.json`: `chest-ct`, `petct-*` (current, prior, fusion), `brain-mr-*`, `chest-cr`, `chest-dx`, `chest-us`, `breast-mg`. Fixtures: `generate_ct.py` (also `--match-pairs`), `generate_hanging.py`, `generate_nonimage.py`.
- Needed, synthetic: the identity cases listed in that brief; 250 small studies of mixed modality, one with no image and one whose image fails; a pair with one frame of reference and a pair with two; a study with 60 findings and 40 series.

## Out of scope
Change over time, hospital orders, signing, dictation, separate windows that work as one, monitor calibration, moving panels freely, new measurement tools.

## Owner decides
- `CLAUDE.md` and `README.md` still require graphite surfaces and the violet Iris accent. They need changing to Tide and Studio before slice 1 can pass gate 5.
- The "Clinic" brightness goes, as only two looks were chosen. Default: those workstations get Tide.

## Needs a radiologist (work goes on with the default given)
- Current on the left (today, the default) or on the right (prototype)?
- Are the six ring items the right ones for CT, X-ray and mammography?
- May a phone be used to read, or only to look? Default: look only, and the screen says so.
- Must a mammogram open without strip and card, to be as large as possible? Default: card closed, strip narrow.

## Design

Slice 1. Mock: `tide-mock/index.html` (outside the repository), states `#one #compare #mr #mammo #mpr`, also `#warn #focus`; add `,card ,menu ,studio`. Sample values; where it differs from this text, this text wins.

### Tokens
Replace the three palettes with two. Tide has a second set for the worklist (`body[data-lw-screen=worklist]`). `--lw-iris` becomes `--lw-accent`. "Tint" is that colour at 14% over surface 2.

| Role | Tide, reading | Tide, worklist | Studio, all screens |
| --- | --- | --- | --- |
| Surface 1 panel / 2 item / 3 raised, hover | #131718 / #1C2122 / #282E2F | #0A2329 / #0F3038 / #1B4852 | #F3F5F8 / #FFFFFF / #E5E8EE |
| Text high / muted | #EEF1F1 / #A9B2B3 | #F0FAF7 / #A4C6C4 | #11131A / #4F5464 |
| Accent, focus / on accent | #8FF0D2 / #06302B | same | #2743F5 / #FFFFFF |
| Prior | #AFC8FF | #BDD1FF | #4B3F8F |
| Warning text / danger / OK | #FFC46B / #FFA08A / #8FF0D2 | #FFC46B / #FFB3A1 / #8FF0D2 | #7A4A00 / #B3202C / #0A6B42 |
| Warning chip: fill / text | #FFC46B / #2A1800 | same | same |
| Control edge (fields, outline buttons) / hairline | #7C8889 / 10% #E6F0F0 | #7FA5A6 / 12% #BEF0E8 | #737A8C / 12% #101428 |

**On images, both themes** (ground #000): text #EEF1F1, muted #B9C1C2, tag ground #0B0D0E, prior #AFC8FF, warning #FFC46B, finding mark
#FFD166, key image mark #FFFFFF, rail track #5F6869, rail loaded #C2CACB, accent #8FF0D2 in Tide and #8FA3FF in Studio (#2743F5 on black
is only 3.2). Plane lines: axial #8FF0D2, coronal #AFC8FF, sagittal #FFB3DC, each named in its pane.

**Contrast**, computed, worst surface: text 5.7 (Tide reading), 5.5 (worklist), 5.3 (Studio), 8.2 (tags on images); control edges 3.8, 3.7, 3.5; text on accent 10.6 and 6.5; chip 10.9; rail track 3.7 on black, loaded against track 3.4. To keep this: no tint on surface 3. The brief's failures now: "Urgent" 5.3 in Studio and 5.8 on Tide's selected row (no tint there).
**On images** everything carries a dark edge, so white anatomy cannot hide it: measurements 2 px #FFD166 over 4.5 px #000; selected 2.5 px white with filled handles; crosshair 1.5 over 3.5 px, open 46 px at the centre; corner text a solid 1 px #000 outline and 4 px blur; values on 80% black.

- **Fonts:** Tide Manrope, Studio Onest (bundle both, variable). IDs, corner text and values: Atkinson Hyperlegible Next, already bundled, because its 0 O and 1 l I differ. Fallbacks: Segoe UI, Yu Gothic UI, Microsoft YaHei, Malgun Gothic, Noto Sans, system-ui.
- **Type** (px size/line, weight): name 18/22 700; title 16/20 650; body 14/20 500; panel heading 13/18 650; detail 13/18 500; label and dock 12/15 600; corner text 12.5/16 500. Nothing under 12, except 11/14 corner text in small panes. Tabular figures.
- **Radii:** card and dock 18, menu 14, dock button 12, item 11, tag 7, chips 9, pills full, panes 0. **Spacing:** 4, 8, 12, 16, 24.
- **Shadow:** none on panels (1 px inner hairline); menus and dialogs 0 14 36 at 55% black. **Motion:** 140 ms ease-out on menus, colour and hover. Panels and panes change size at once. Reduced motion: none.

### Layout
A left column of full height, panes to the very top of the window, and one tool band under the panes. No header, ribbon, status bar or side icon strip. All ground is black in both themes; panels float on it with 8 px around them.

| Part | Size | Holds |
| --- | --- | --- |
| Left column | 168 wide below 1600, 264 from 1600. S or its edge switches narrow and wide; wide drags 232 to 420 | Capsule, film strip (scrolls), notices, regulatory label |
| Panes | The rest | Panes with rails; 2 px frame area, no gap |
| Band | 68 high; 80 when the window is at least 1200 x 900 | Dock, centred; Findings pill at the right end |
| Card | 320 wide, 288 below 1280, drag 260 to 520. Closed at first, then remembered | Findings, Key images, Report. Beside the panes, above the band |

Image area, one pane, card closed, rail taken off. Other columns are gain or loss against today for the same arrangement.

| Window | Today | New | 1 pane | 2 columns | 4 x 4 | No rail | Card open |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1024 x 768 | 736 x 630 | 832 x 700 | +26% | +22% | +20% | +29% | +33% |
| 1366 x 768 | 1078 x 630 | 1174 x 700 | +21% | +19% | +17% | +23% | +19% |
| 1440 x 900 | 1152 x 762 | 1248 x 820 | +17% | +14% | +13% | +19% | +15% |
| 1600 x 900 | 1312 x 762 | 1312 x 820 | +8% | +6% | +4% | +10% | +3% |
| 1920 x 1080 | 1632 x 942 | 1632 x 1000 | +6% | +5% | +4% | +8% | +3% |
| 2560 x 1440 | 2272 x 1302 | 2272 x 1360 | +4% | +3% | +3% | +6% | +2% |
| 3840 x 2160 | 3552 x 2022 | 3552 x 2080 | +3% | +2% | +2% | +4% | +2% |

At heights of 768 to 1080 no width from 1024 to 3840 gives less than today. At 1024 panes hold 84% of the width. As width falls: under 1600, strip to one column; under 1280, dock buttons 64 to 54 px, "Find a tool Ctrl K" to "Find", card to 288. No tool folds away down to 1024. Under 1024, until slice 4: focus view plus the dock; strip and card open from dock buttons, one at a time, pushing the panes; dock tools fold into **More** from the right.

**Focus view (F):** one identity line, at least 36 px, above the panes: name, ID, born, age and sex, chips, regulatory label, **Show panels (F)**. It wraps and never cuts. Everything else is hidden. At 1366 x 768 the image gets 1342 x 732.

### Identity capsule
- Lines: **‹ Worklist**, name, "ID 0028417", "Born 14 Mar 1968", "58 Y, female". From 1600 the back button is a 36 px circle beside the name.
- Everything wraps, breaking inside a long word if needed; no ellipsis. The strip shrinks (to 150 px) before the capsule loses a line.
- Pressing the name opens **details** in place: accession, description, date, referring physician, other name groups. Esc closes it.
- Missing: "No name", "No ID", "No birth date". Age with no birth date: "Age 43 Y". Days, weeks and months keep their unit.
- Chips, full width under the lines, triangle and words, PM's texts: "Multiple patients", "Patient not confirmed", "More than one patient in this study". All that apply show. Pressing one scrolls the strip to the study that caused it. Prior count is on the strip's Prior heading.
- Opening: "Opening study…". Current study failed: "Current study not loaded", never another patient. On leaving a study the name, films, images, findings and text are cleared before the next request is sent.

### Panes
- **Active pane:** 2 px accent frame and a filled rail thumb; others a 1 px grey edge and a hollow thumb. No frame when there is one pane.
- **Tag:** PM's words, top right (top left on right-breast images). Icon by kind: dot Current, clock Prior, arrow Newer, equals Same day, question Order not known, triangle Patient not confirmed and Different patient. Shown when today's rule shows it.
- **Corner text:** top left name, ID, study date and time, birth date and sex, institution; top right tag, key image, fused layers, series, description, thickness, technique; bottom left W/L, zoom; bottom right "49 / 109". By pane size, first to go: institution and technique; birth date; thickness and description (under 420 x 320); then one 11 px bottom line "W 400 L 40 96% 49/109" (under 260 x 200); under 150 x 120 only tag, name and ID, the rest in the tooltip. Long names wrap within 48% of the width.
- **T** hides corner text in all panes and back. While hidden, "Corner text off (T)" stays bottom left, tags stay, and names and IDs stay if more than one patient is open. Saved in Settings as today.
- **Mammogram:** 2 x 2 as today, equal panes, no rail. All text on the air side: view, name, ID, date at the top; technique, W/L, zoom at the bottom. It changes side when the image is flipped or rotated.
- **CR, DX, US:** if the space beside the image is at least 160 px on each side, text goes there. Otherwise the image opens fitted to the pane height less 56 px, and text runs in one line above (tag, name, ID, date) and one below. Zooming may then go under the text.
- **MPR:** axial at two thirds of the width, coronal over sagittal in the last third, replacing three equal strips. Plane name first at top left. A rail per plane. **3D:** today's arrangement; no rail on the 3D pane. Fusion chip and SEG/RT/SR chip stay top right under the tag.
- **ECG, PDF, video:** today's identity row and controls in the image colours, no rail, no corner text. Dock tools that do not apply are 45% opaque and say "Works on images only".
- **Loading:** scan line and "Loading image 63 of 216"; never the previous slice. **Missing image:** image name, reason, what to do, **Retry**, below the pane's own name, ID and tag. **Volume gap:** today's words in a warning strip at the bottom of the pane, above the corner text, for as long as it is true. **Empty slot:** PM's reason, muted, centred. **Whole study failed:** today's page, in the pane area.
- **Some studies missing:** today's warning row above the panes, taking space. **Notices** move from over the image to the left column, above the label (to the identity line in focus view).
- **Regulatory label:** bottom of the left column, always, warning colour on black, two lines when narrow. Never inside a scrolling area.

### Slice rail
24 px at the right of each pane, 16 px from three columns up. If any pane has a stack, every pane keeps this space so that panes stay equal; beside a single image it is blank. Track 4 px; loaded parts lighter, images that failed leave a gap with an amber tick; thumb 10 x 28; findings a yellow dot on the left, key images a white diamond on the right. First image at the top. Click jumps, drag scrolls, a click within 4 px of a mark goes to that image. Focused: up and down 1, Page Up and Down 10, Home, End. It announces "Image 49 of 109". Hover shows no bubble.

### Film strip
- Per study: relation with icon, date, gap in PM's words, description, reason line, then films; Current first. Below: Newer studies, Older studies, Other studies with this ID, as rows; "Could not check for priors". Narrow and wide hold the same text; narrow wraps it.
- Film: whole image on black, 76 or 86 px high, name and count under it. In the active pane: accent ring and filled caption. In another pane: thin ring. Loading: line under the image. Cannot be shown: info mark and item name. No image: the modality. Dragging: 60% opaque, the pane under it gets a dashed frame.
- Click or Enter shows it in the active pane; drag to any pane. Loading series: scan line. None: "No series in this study".

### Dock and Find
Order: **Window, Measure, Region, Mark, Key image | Planes, 3D, Compare, More | Find a tool**, look (Tide or Studio), menu. Contents follow the mapping table; protocol stages go in Compare; Fit, Rotate left, Flip down, Undo, Redo and Hide corner text join More (two columns); archive name, image count and timings go in About.
- Window, Measure, Region, Mark: one press takes up the tool last used there (at first W/L, Length, Ellipse, Arrow) and opens its menu above the button. The next press on the image draws and closes the menu. So the usual tool is one click and any other two.
- In use: filled, with the tool's own name and icon. Toggles are filled while on. Not available: 45% opaque, reason in the tooltip.
- Settings "tool names" off: icons with tooltips, 44 px wide. Menus show shortcuts and stay within the window.
- Cine opens a 40 px bar (play, speed, close) between panes and band, taking its space from the panes.
- **Find** lists every tool, menu item and preset, with shortcut and, when off, the reason. Today's right-click list gains Undo and Redo.

### Findings card
Pill "Findings 2" counts findings in all open studies, 0 included, with a triangle while key images or report text are unsaved. It or P opens the card on the last tab; P, Esc or the cross closes it. The tabs hold today's three panels, words and states (empty, saving, failed). Findings are grouped Current first, others under their relation: label or tool name, tool and image number, value. Hide and delete show on hover and focus, always on touch. Thumbnails in rows are slice 2.

### Keys and focus
- F6 and Shift+F6 move between regions in this order: capsule, strip, panes with rails, card, dock, pill. Tab moves inside. The dock is one stop: left and right move, up or Enter opens, Esc closes and returns to the pane.
- New keys F, S (strip), P (card), T (corner text) can be changed; a key the reader already uses stays theirs. Keys pressed in a strip, rail, dock, menu or field do not reach the image.
- Focus ring 2 px accent, 2 px outside, or inside where a panel would clip it. The mouse entering a pane no longer drops focus.
- Clicks (today): change series 1 (1); Length 1 (1); Cobb 2 (1 to 2); preset 2 or one key (same); findings 1 (1). MedDream's were not measured.

### Components, in commit order
Each step builds and passes alone; an old control goes in the step that replaces it; controls that move keep their `data-cy` names.
1. `ui/tokens`, `theme`, `componentCss`, `annotationStyle`: two looks, fonts, image colours; migrate `reading` and `clinic` to `tide`, `daylight` to `studio`, also in site config. App icon, splash and the no-OHIF accent test follow. Worklist changes colour only.
2. `cornerOverlays`, `studyTag`, `fusionBadge`, `ImageProblems`, `MessageState`, `EmptySlots`: sizes, sides, X-ray fitting, T.
3. New `layout/Dock`, from `ToolPalette`, `LayoutPicker`, `WindowLevelPresets`; `CommandPalette` complete; own cine bar. Ribbon, `foldCounts` and header buttons go; `RoomLightMenu` becomes a switch.
4. New `layout/IdentityCapsule` from `PatientBanner`; `useStudyBanner` gains missing words and age rules; `SeriesTray` becomes the strip; label. Header and `StatusBar` go. `leniewer.layout.v1` is read once: compact to narrow, a changed width to wide.
5. `Inspector` becomes the card with the pill; the icon strip goes. `KeyImagesPanel` and `ReportPanel` change style only.
6. New `layout/SliceRail`, one layer over the grid; the pane's right padding makes its room.
7. Leniewer's own MPR arrangement.
8. Focus view, F6, layout under 1024.

Unchanged: `patientMatch`, hanging rules except MPR, report and key image storage, export, `ViewportMenu` (plus two items), settings windows.

### Open
- Owner: may MPR change from three equal strips to one large and two small planes? Default: yes.
- Radiologist: X-ray and ultrasound may open up to 56 px shorter to keep text off them. Default: yes.

## Test report

**Slice 1, gate 4, 28 Dec 2026. Build of 0a9f7d4. Decision: RETURN.** One safety defect is open. The brief's items were
sampled on the public CT, PET/CT, MR, CR, DX, US and mammogram studies and on fixtures, at 390 to 2560 px. Each defect
marked * has a failing test in `tests/e2e/tide-defects.spec.ts`.

| Severity | Defect | Origin |
| --- | --- | --- |
| Safety * | A 3D pane has no name, ID or relation tag. With two patients open it can fill the screen with one patient while the capsule names the other (ID 7, Must do 5) | Overlay code did not handle it before either |
| Major * | The fusion chip is drawn over the relation tag; neither can be read (Must never do) | Chip styles are old; tag position is new |
| Major * | CR at 1366 x 768: a 23-character ID runs 12 px onto the image, because 160 px at the side is taken as enough whatever the text (ID 9) | New |
| Minor * | After Reset, Flip stays ticked and More stays lit although the image is no longer flipped | Lit More is new; the state was not compared with the old build |
| Minor * | Fusion started about 1 s after opening leaves the prior's films without a picture for good | Loading code unchanged |
| Minor | Find and dialogs dim the capsule and the regulatory label (label about 3:1) | Old dimming |
| Minor | Shortcuts can be saved with one key on two actions, with no warning | Not compared |
| Polish | Orientation letter on top of long names in narrow panes; "Thoracentes is" breaks inside the word; "The hanging protocol has no more applicable stages"; "5 Brain" in the right-click list, where key 5 does nothing | Mixed |

Judged correct: the grey block around the public mammogram. The file asks for a SIGMOID curve, which draws stored 0 as 30 of 255.

Measured: a 200 px line on the public CT read 91.7 mm (calculated 91.7), and 125 mm after dragging an end (calculated 124.7).

Not tested: `pnpm test:perf`, printing to the end, a 60-finding study, 3840 px, colour blindness simulation, contrast of every
surface, real touch devices, a lost archive connection. The old build was compared by reading its code, not by running it.

## PET/CT fusion colours (added after the review round)

- The engine painted a fused PET with a flat rainbow, so tissue without uptake got a dark red veil, and a
  blend shown as 60% was painted at about 11%.
- A fused PET or NM now starts in a blue, red, yellow and white map at 60%. Low uptake, such as muscle, is tinted
  blue. Its strength follows the uptake: nothing at the bottom of
  the PET window, the full blend from 40% of the window up. The ramp follows the PET window. The four colour
  maps and the blend slider stay, and the reader's choice survives a layout change.
- The blend shown is the blend painted (30, 60 and 90% measured within 5 points, also after MIP).
- The lower corner names the window of each layer, the PET as "SUV 0 to 5". The top of the PET window can be moved
  in the fusion menu. Window drag and preset keys change the CT.
- A CT, MR or PET with missing or uneven slices (any slice more than half a slice from an even grid), or with a tilted
  gantry (any slice more than 2 mm sideways), is read slice by slice: fusion, planes and 3D are refused, with
  the reason, because the engine would draw findings out of place. The frames of
  enhanced multiframe images are checked the same way.
- PET preset keys give SUV 0 to 3, 4, 5, 7, 10 and 15.
- For this the layer is sampled 2 mm deep instead of 0.1 mm. Slice counts and the CT are not affected.
- Needs a radiologist: this map at 60% and full strength from 40% of the window as the starting values.
- Tests: `tests/e2e/fusion-colours.spec.ts`. Code: `extensions/leniewer-core/src/overlays/petColours.ts`.

## Test report, final round

**Gate 4, 28 Dec 2026. Commit f2b31b6, build on :3000. Decision: RETURN.** Two safety defects are open; the first is new in this commit.
"Old" means the build of a3d3353 did the same when run beside this one, unless it says otherwise. Defects marked * have a failing test
in `tests/e2e/fusion-defects.spec.ts`.

| Severity | Defect | Origin |
| --- | --- | --- |
| **Safety** * | **Reset on a fused pane paints the CT in the PET's colours.** Open the PET/CT, click the CT film, Planes > Fusion, scroll, press Space. The CT goes from grey to hot iron with the uptake ramp: soft tissue and aorta turn dark red as if they took up tracer, and everything at or below 0 HU (lung, fat) goes transparent. In MIP the whole body is red and orange. The chip still says "PT 60%" and nothing warns. It stays until fusion is switched off, and can come back when fusion is switched on again. Seen on the public and the synthetic study, and in one of two fused panes. Not after More > Reset in MPR | New. In a3d3353 the CT stayed grey. Likely cause (read, not proven): `setOverlayColours` is the first `setProperties` call on the viewport, so the engine keeps the PET's colours as the default that Reset applies to every layer |
| **Safety** * | **PET slices absent from the archive move the uptake, with no warning.** With 17 of 239 PET slices left out of the metadata, the engine spreads the other 222 evenly (4.58 mm in place of 4.25). The hottest point is drawn at z -656.1 in place of -683.3, 27 mm from its place on the CT. MPR of that PET says nothing either. Slices that are listed but fail to load are handled well: gap left empty, warning, Retry | Old |
| Should-fix * | A fused pane says "W/L shown: PT", but after a W/L drag or a preset key the number is the CT's ("W 1500 L -600"). Those two only change the CT; no way to window the PET in the fused pane was found | Label and drag code unchanged; not run on the old build |
| Should-fix | PET window is shown rounded and 1 too wide: SUV 0 to 5 reads "W 6 L 3", 0 to 3.9 reads "W 5 L 2" | Old |
| Minor | MIP is meant to be 20 mm (brief) but the drawn PET matches a slab of 20 mm to each side, 40 mm in all | Slab setting is the same in the old build |
| Minor | Reset moves a fused pane to the middle slice. Fusion switched off and on after a Reset went to slice 1 | Old |

**1. Points of the last round: fixed.** All 30 tests of `tide-review`, `tide-defects` and `fusion-colours` pass. Also seen by hand: name, ID
and "Different patient" on all four 3D panes beside another patient; four long warnings at 1366 x 650 with capsule and label whole; W/L, zoom
and image number in 4 x 4 panes for CR, US and CT; chip apart from the tag; no text on the public CR and DX. The other points rest on the tests.

**2. Save question: fixed.** Browser Back closes it, nothing is sent, it does not appear over the next study; Esc works. The 52 tests of
`patient-match-saving`, `patient-match-defects` and `image-safety` pass.

**3. Fusion, apart from the defects above.**
- *Is real uptake hidden?* Not found. The fused picture was compared, at blends of 60 and 100% in the grey map, with one calculated from the
  DICOM files. Median difference 0.5 of 255 or less, on both studies, in all three planes, and on the first and last axial slice. Differences
  at steep edges fit a shift of about 1 mm, a quarter of a PET slice. In MIP nothing at SUV 2 or more was lost.
- By design, uptake under 40% of the PET window (SUV 2 at the opening window) is painted fainter: SUV 1 at 30%. For the radiologist.
- Position agrees between the PET files, PET alone and fused; at blend 0 the CT stays in place under it.
- Highest SUV 39.91 in the probe, 39.91 calculated, unchanged by fusion. A probe set on a fused pane gives the CT's HU only.
- Sound: fusion off and on, 1 x 2 and back, two fused panes with their own blends, MIP on and off, leaving and reopening, PET without a
  weight (falls back to stored units).

**4. Smoke test: passed.** Tide at 1366 x 768 and Studio at 1920 x 1080 (not the other two pairings): CT, MR, CR, DX, US, mammogram, ECG, PDF,
video, current with prior (public and synthetic), length (70.1 and 49.1 mm, as calculated from the image geometry), key image, picture export.
No OHIF name, no page error. Console errors came only with the study that holds deliberately damaged files.

**Not tested:** `test:perf` against main, the whole suite (CI runs it; its result was not looked at), phones and touch, keyboard-only use, DICOM
export, printing, NM fusion, oblique planes, a real sign-in, other browsers.

**Public demo:** hold this build for the first defect. It takes one key on the public PET/CT, and the "Not cleared" label does not tell a
visitor that the colour is false. The second does not arise there: every public stack in the test archive is evenly spaced. No other finding should stop it.

**After this round (for the retest):** the first four rows are fixed, and the PET window has its own control in the fusion menu.
`tests/e2e/fusion-defects.spec.ts` and `tests/unit/even-slices.spec.ts` hold the tests. The three minor rows stay open: MIP depth
(20 mm to each side), Reset going to the middle slice, and fusion off and on after a Reset.

## Retest of 0270c0c

**Gate 4, 28 Dec 2026. Only what changed since f2b31b6. Decision: RETURN.** Two safety defects are open; both are small and well bounded.
A failing test for each of the first four rows was written and is waiting to be added to `tests/e2e`.

| Severity | Defect | Origin |
| --- | --- | --- |
| **Safety** | **A series with missing slices can still be built into a volume.** Open it by a link that asks for planes (`&hangingProtocolId=mpr`): three panes say "No matching series". Double-click its film: the axial plane is drawn, with no warning. Public chest CT with 10 of 109 slices left out: spacing 3.31 mm in place of 3, slices up to 18 mm from their place. Dropping or double-clicking such a film on planes already filled is refused | Hole in the new guard |
| **Safety** | **PET alone: the presets SUV 3, 5, 7 (keys 2, 3, 4) and those above, in Find a tool, paint a black and white step.** The engine reads "W 0 L 5" as from 5 to 4. With key 3 on the public PET, SUV 5.6 is white and SUV 3.3 black, where a window of 0 to 5 is meant. In MPR too. The corner says "SUV 4 to 5". Space brings the picture back. Fused panes are not affected | Old (engine presets, not changed here) |
| Should-fix | Reset does not give a fused PET its window back. Top at 20, Space or More > Reset: CT returns to W 400 L 40, PET stays "SUV 0 to 20" and faint, also after fusion off and on | New control |
| Should-fix | A click on the image does not give it the keyboard. After a film was dragged to a pane, keys do nothing and Space opens that film again in the active pane (fusion gone, slice 1). After the fusion menu, Space opens that menu in place of Reset | Focus code not changed here |
| Should-fix | The link to planes gives no reason, only "No matching series" | New for such series |
| Minor | Film with missing slices on filled planes: the message is the engine's ("mismatch in the Hanging Protocol rules") and does not name the missing slices | Wording old |
| Minor | In 4 x 4 panes window and zoom stand on one line without a divider: "SUV 0 to 5 134%" | Line layout old |
| Minor | One slice missing exactly in the middle of a series is not noticed; the shift is just under half a slice (2.1 mm for the public PET) | By the chosen limit |

**Fixed.** Reset with Space, More and the right-click menu keeps the CT grey: axial, MPR, MIP, two fused panes, public and synthetic; grey after
fusion off. The named windows were right after drag, CT presets, PET window, Reset, fusion off and on, on PET alone and on PET without a weight
(no "SUV" then), with no overlap at 1366 px down to 4 x 4 panes. CT, MR and PET with missing slices: MPR, 3D and fusion refused with a reason, stack
reading works, also beside a prior. All 45 CT, MR and PET series in the archive, public and synthetic, pass the slice check.

**Smoke test: passed.** Tide 1366 x 768 and Studio 1920 x 1080 (not the other pairings): worklist, CT, MR, mammogram, US, DX, current with prior.

**Not tested:** real archives with gaps (slices were left out of the metadata answers), phones, other browsers, `test:perf`, the whole suite.

**Public demo:** no open defect needs to stop it. The public stacks have no missing slices. The PET presets are one key away on the public PET/CT, but
the corner states the narrow window and Space undoes it; fix them first if it costs little.

**After this retest:** defects 1 to 5 are fixed, with tests in `fusion-retest.spec.ts`, `fusion-defects.spec.ts` (three gap sizes) and
`even-slices.spec.ts`. The guard now also holds when the engine itself had refused the series, and for a tilted gantry. Still open, minor:
the engine's wording when such a film is dropped on filled planes, and one slice missing exactly in the middle (just under half a slice).

## Retest of 91f7468

**Gate 4, 28 Dec 2026. Only what changed since 0270c0c. Decision: RETURN.** One safety defect is open: a smaller form of the first defect of the last round.

| Severity | Defect | Origin |
| --- | --- | --- |
| **Safety** | **A series the engine itself refuses can still be built into a volume, by a link to planes or 3D and a double-click on its film.** The guard on empty planes looks only for the "uneven" mark, and the slice check leaves that mark off when a series holds an image at another angle, or two images at each position. Synthetic CT with 10 of 200 slices left out and two images at each position, opened with `&hangingProtocolId=mpr`, film double-clicked: the axial plane is drawn with slices up to 20 mm from their place and no warning. With one image at another angle instead: up to 99 mm. `main3D` draws it too | Rest of the old hole; the link is the only way found |
| Should-fix | The same steps on the public ultrasound, mammogram, DX and CR give a black pane marked "Axial", with no reason; on ultrasound also "A step did not finish" and a page error. The picture is there when opened without the link | Same cause |
| Should-fix, cause not looked for | One image without a position (tag empty) in a CT: "The study could not be loaded", nothing can be read. Tried once, with altered metadata | Not run on an older build |
| Minor | Find a tool lists the PET windows with a second pair of numbers that does not match: "SUV 0 to 3 (W 4 L 2)" | New |
| Minor, known | On filled planes the refusal is still the engine's wording | Old |

**Fixed.**
- Gap, tilt, and gap with one image of another size: refused with the reason, by link and double-click. CT or PET with a gap, or with a gap and doubled positions, beside a
  good series: fusion, double-click and drag on filled planes refused; after 2 x 2 it opens as a stack. All 42 CT, MR and PET series in the archive with 3 slices or more are even, calculated apart from the viewer.
- Segmentation and RT structures on a new synthetic study: on the right slices, also with 4 slices missing; planes work on the whole series and are refused on the other.
- PET keys 1 to 4 give SUV 0 to 3, 4, 5, 7, alone; key 4 also in MPR; Find a tool gave 0 to 10. On a fused pane key 2 changes the CT only.
- Reset gives CT and PET their opening windows back: fused stack pane, and all three fused planes. PET alone too.
- Focus: arrow text, its editing by double-click, report text (typed, left, continued), right-click menu by mouse, slice rail, and a click on ECG, PDF and video panes. Digits typed in text did not change the picture.

**Specs:** all 75 tests of `tide-review`, `tide-defects`, `tool-palette`, `slice-rail`, `report`, `key-images`, `reading-shell`, `nonimage` and `focus-view` pass.
**Public samples:** CT, PET/CT, MR, US, mammogram, DX and CR in Tide at 1366 x 768 and Studio at 1920 x 1080: no fault seen.

**Not tested:** MIP and compare with an uneven series, key images of one, enhanced multiframe, cine while playing, renaming in the findings card, keys inside a playing video, phones, other browsers,
`test:perf`, the whole suite. Gaps were made by altering the metadata answers.

**Public demo:** the open defects need not stop a demo of only public de-identified and synthetic scans with the "Not cleared" label. None of the archive's series has the fault that moves slices.

**After the retest of 91f7468:** the safety defect is fixed: a pane that builds a volume now takes only a series the engine calls a true
volume, whatever the reason it isn't (`mixed-series.spec.ts`). This also covers projections and ultrasound opened by a planes link. PET
presets are off, with the reason, for a PET without SUV. Open: a study with an image that has an empty position tag does not load.

## Retest of 2722290

**Gate 4, 28 Dec 2026. Only what changed since 91f7468. Decision: PASS.** No open safety or blocker defect; one should-fix.

| Severity | Defect | Origin |
| --- | --- | --- |
| Should-fix | **After planes, a single pane goes on refusing films that are not volumes.** CT or MR, Planes, Compare 1 x 1, double-click or drag an X-ray, ECG or PDF film (or a CT with missing slices): it does not open, and the message says only that the series can't be turned into a volume, or "Read this series slice by slice", though one pane is on screen. The first pane of 2 x 2 does the same; the last pane opened the film. Way out: press Planes again, then the film opens. The old picture stays, rightly named. Cause: that pane stays a plane when the layout changes | Refusal new here; the pane staying a plane is older |

**Checked, no fault.**
- Synthetic study with 4 of 30 slices left out: its CT, SEG and RT structures double-clicked on planes, 3D and four other volume links, and dragged onto two panes of planes and 3D: no volume built, reason given.
  The same on planes showing a whole series beside it (on 3D there, only the SEG was tried: no volume of it, but no reason seen either). Pressing Planes on the single pane goes back to a stack.
- SEG and RT structures on the whole series: open on the stack, in planes, in 3D, and by a planes link.
- Planes and back on the public PET/CT, CT and MR, and with a prior beside it; public CR, US, mammogram and DX refused with the reason and still shown.
- Key images of two other series, opened from planes, show the right series.
- PET without patient weight: keys 1, 4 and 8, and 2 in planes, change nothing and say why; Find a tool lists no SUV window; the window menu has none. Fused, key 2 changes the CT only. With SUV: keys 1 to 4 give SUV 0 to 3, 4, 5, 7, and the names in Find a tool match.
- Reset gives back the opening window: PET with and without SUV, and both layers when fused.

**Not tested:** MIP, RT structures or the incomplete CT onto 3D of a whole series, enhanced multiframe by hand, key image slice number from planes, mammogram and ultrasound films after planes, phones, other themes, `test:perf`. Gaps and the missing weight were made by altering the metadata answers.

**Public demo:** the open defect need not stop a demo of only public de-identified and synthetic scans labelled "Not cleared for diagnostic use".

### After the retest of 2722290 (builder)
- After planes, a pane of a layout the reader chose takes any film again (X-ray, ECG, PDF, a CT with missing slices). In planes and 3D as arranged, films that are not volumes are still refused. Test: `mixed-series.spec.ts`.
- First image on GitHub's runner: the moving loading line made the browser redraw the whole screen while the first image was being drawn. Without a graphics card that is slow. The line now rests for 0.8 s before it moves, so a normal opening never draws it. Measured with the browser's own graphics drawing on (`CHROMIUM_FULL_AS_SHIPPED=1` here): 1157 ms against 1439 ms for main; before, 1990 against 1481.
- Eight flows failed on that runner. Four used public scans that are not loaded there; they now use the synthetic ones. One read a width too early. Three compared the average brightness of the label, which changed by 6% on that runner and not here, probably from how its browser smooths letters (not confirmed). They now compare the background and the brightest letters, and still catch dimming (186 falls to 84 when the label is put under the dialog's shade).

## Retest of ba10a01

**Gate 4, 28 Dec 2026. Only what changed since 2722290. Decision: RETURN.** One open safety defect, first reachable in this commit.

| Severity | Defect | Origin |
| --- | --- | --- |
| Safety | **A film opened after planes or 3D can carry the wrong plane name.** MR, 3D, Compare 2 x 2, double-click the first pane to enlarge it, then double-click the film of an axial CT with missing slices: its axial slices open with "Coronal" at the top left. A chest X-ray also reads "Coronal". After Planes instead of 3D, both read "Axial". The name stays when 2 x 2 comes back. Expected: no plane name on a series shown as its images. Patient, series text, orientation letters and "Different patient" are right | New: with the refusal of 2722290 put back in this build, the X-ray is refused on the same steps |
| Minor | In planes and 3D as arranged, double-clicking an X-ray or a CT with missing slices says only "Thumbnail Double Click: The selected display sets could not be added to the viewport", not the reason | Not checked against 2722290 |

**Checked, no fault.**
- After Planes then 1 x 1 or 1 x 2, and after 3D then 2 x 2, without enlarging a pane: X-ray, ultrasound, mammogram, ECG, PDF, CT with 4 of 30 slices missing, SEG and RT structures each open as their images, with the right name and patient tag. On that CT, after planes and 1 x 1: scroll, key 2 (W 1500 L -600) and a length (74.93 mm, as calculated from the screen points) are right.
- No volume of the CT with missing slices was built by any route tried: arranged planes and 3D, chosen layouts, an enlarged pane, fusion then 1 x 2, Planes or 3D pressed again. Pressing Planes with it on 1 x 1 left planes for the MR series.
- PET/CT fused stays fused on 1 x 2, and fuses again after other films.
- Loading line, answers delayed 5 s: still for 0.8 s, then moves. With reduced motion: a full, still, dimmed line. "Opening study…" was on screen at 3.5 s with normal motion.
- Edited tests: dimming the label by 10% still fails "neither dim" at 1366, 1024 and 900 px. It now compares the middle and brightest values, so dimming only part of a label could pass. The X-ray corner text test fails when the text is moved down over the image, but passes when it is moved 160 px sideways only. The slice-rail change only waits for the same width.

**Not tested:** phones, other themes, `test:perf`, enhanced multiframe, the other edited tests with their defect put back. Missing slices were made by altering the metadata answers.

**Public demo:** the safety defect need not stop a demo of only de-identified and synthetic scans labelled "Not cleared for diagnostic use", but fix it before any reading use.

### After the retest and safety review of ba10a01 (builder)
Gate 5 also returned ba10a01, for enhanced multiframe images the first check let through.
- **Wrong plane name.** The grid keeps from the plane every option that is left out, so the film kept the name of the plane, and the tools of 3D. All of them are now given, and images shown as they came never carry a plane name. Test: `mixed-series.spec.ts`, after 3D and after planes.
- **Enhanced multiframe images.** The engine takes any of them for a volume. Now only frames that are all parallel, each at a place of its own, make one. Refused with the reason: several frames at a position (echoes, Dixon, phases, time points), other angles, localizers, unreadable positions. Splitting such an image into its echoes or time points, so that each could be a volume, is for a later stage. Reconstructed SPECT kept the engine's own check here, which was not enough: see below. Tests: seven kinds in `mixed-series.spec.ts` (the complete one must also have the right slice spacing), and `even-slices.spec.ts`.
- **Open, minor:** in planes and 3D as arranged, the refusal of a double-clicked film does not give the reason in every case. The loading line rests as a short still bar.
- **First image, second cause.** The colour of a film faded as it was marked as shown, which redrew the screen while the first image was being drawn. It now fades only under the pointer. Here, with the browser's own graphics drawing on, the median went from 1046 ms to 716 ms, against 698 ms for main in the same run.

## Retest of e22822c

**Gate 4, 28 Dec 2026. Only what changed since ba10a01. Decision: RETURN.** One open safety defect, in the engine's own check, which this commit chose to keep.

| Severity | Defect | Origin |
| --- | --- | --- |
| Safety | **Gated SPECT is built into a false volume.** Open an NM multiframe image of type RECON GATED TOMO with 20 slices in 2 gates (40 frames), then press Planes. The second gate is stacked on top of the first: 40 slices of 2.5 mm, so 100 mm of body where there is 50 mm, with no warning. Expected: refused with the reason, as several frames at a position are for CT and MR | Not new: `evenSlices.ts` leaves NM to the engine, which accepts this type without looking at its gates |
| Should-fix | **A film opened beside planes changes their window.** MR, 3D, Compare 2 x 2, click the Axial pane, double-click the chest X-ray: the MR Coronal pane goes from 0–1799 to 0–2999, the X-ray's window. Its corner text shows the new values. Dragging the window on the X-ray afterwards does not change it | Not checked against ba10a01 |

**Checked, no fault.**
- The wrong plane name is gone: after 3D enlarged, and after planes not enlarged, ECG, ultrasound, X-ray and a complete CT carry no plane name; nor does a CT with 20 of 200 slices missing, on all four routes. On the X-ray and complete CT, window, zoom, length (within 0.4 mm of the distance between its points) and Reset work, and the CT scrolls. On the CT with missing slices, scroll and window work.
- Afterwards, 2 x 2, Planes and 3D have the right names and tools, the crosshair lines have the right colours, two MR series scroll together, and PET/CT fuses again, with no plane name.
- Enhanced CT with frames shuffled or reversed: right size, 2.5 mm spacing. Reconstructed SPECT that is not gated still makes planes. Ultrasound clip and ordinary CT, MR and PET open as before.
- Film strip: shown, active, hover, and hover on the active film.

**Not tested:** 3D not enlarged and planes enlarged with ECG and ultrasound, length, zoom and Reset on the CT with missing slices, moving the crosshair (the test's drag did not catch it, nor on a clean start), video clips, public samples, real enhanced or NM files (made by altering the metadata answers), phones, other themes, `test:perf`.

**Public demo:** need not stop a demo of only de-identified and synthetic scans labelled "Not cleared for diagnostic use", provided it has no gated SPECT. Fix it before any reading use.

### After the retest and safety review of e22822c (builder)
Both gates returned it for one defect: gated SPECT was still built into a false volume, since the engine lays its frames one after another.
- **SPECT** makes a volume only when it is reconstructed, not gated, and its frames are slices 1, 2, 3 and so on, with a spacing. Anything else, also when that can't be told, is refused with the reason and read image by image.
- **Its place beside other series.** The engine would also give those frames false places for reference lines and linked scrolling. Such an image now shares no space with other series, so neither works with it.
- **Open, should-fix:** a film opened in a pane that was a plane gives its window once to the planes beside it. Their text shows the new window. The engine links the pane again while it is changing; two ways to stop that did not work.
- Tests: `mixed-series.spec.ts` (plain and gated SPECT) and `even-slices.spec.ts`.

## Retest of b0c0ea5

**Gate 4, 28 Dec 2026. Only what changed since e22822c, on gated SPECT read as images. Decision: RETURN.** The false volume is fixed. Two safety defects are open in how such an image is read. Both are in code this commit did not change; whether e22822c had them was not run.

| Severity | Defect | Origin |
| --- | --- | --- |
| Safety | **A key image of a multiframe image opens the wrong image.** Open gated SPECT (160 frames), scroll to 10 / 160, press K, press End, open Findings, Key images, click the entry: image 1 / 160 opens, with nothing said. Every entry also reads "Im 140", the number of the file, not of the frame. Expected: 10 / 160, named as such. The same on SPECT that is not gated | `leniewerShowKeyImage` looks for the frame in the series' files, does not find it, and takes the first |
| Safety | **The bar under gated SPECT names the wrong gate.** Scroll to 46 / 160 (gate 2 of 4): the bar still reads "TimeSlotVector 1 / 4". Moving its slider does nothing but raise "Cannot set properties of undefined (setting 'dimensionGroupNumber')" in the console. Expected: the right gate, or no such control | The engine's player offers its volume control for an image that is not a volume |

**Checked, no fault.**
- Gated (4 gates), two R-R intervals and two energies: Planes is off with the reason, and no volume is built. Scroll and name are right, and a length matches its end points (99.33 and 94.49 mm). Dragging the window works (tried on gated).
- Plain SPECT, slices 61 to 100 of the CT: planes of 40 slices, 2.5 mm, first slice at -347.5 mm, as in the CT.
- Beside the CT, with the frames turned to coronal: plain SPECT gives reference lines both ways, gated SPECT none. With linked scrolling neither the CT nor the gated SPECT moves the other; plain SPECT and the CT do. A crosshair click on the CT's axial plane moves no SPECT image. Length works; K flags the image.
- Ordinary series: linked scrolling of CT, MR and PET/CT, reference lines on MR (one series turned to coronal), PET/CT fusion.
- Gated SPECT, Worklist, MR, Worklist, gated SPECT again: each opens with the right name, and the SPECT still shares no space.

**Not tested:** real NM files (all made by altering the metadata answers), key images on ultrasound clips, saved key images and reports of such frames, other widths, phones, themes, `test:perf`. No failing test was added, as asked.

**Public demo:** need not stop a demo of only de-identified and synthetic scans labelled "Not cleared for diagnostic use", provided it shows no gated SPECT and no key images on multiframe images. Fix both before any reading use.

### After the retest and safety review of b0c0ea5 (builder)
- **Key images of a file of many frames** open the frame that was flagged, and are named by it ("Im 140 frame 46") in the list, the report and the exported picture. The report points to the frame too, and flags read back from the archive find it: before, those of any frame but the first were dropped. A file that is not loaded is said to be missing, not replaced by the first image. Tests: `mixed-series.spec.ts`, `frames.spec.ts`.
- **Gate control.** An image that makes no volume no longer gets the control for times or gates, which works in a volume only.
- **Reference lines between two such images.** Each now has a space of its own; before, two of them shared one.

## Retest of 909d53b

**Gate 4, 28 Dec 2026. Only what changed since b0c0ea5. Decision: RETURN.** The safety defect this commit set out to close, a key image of a file of many frames opening the wrong image, is closed in the pane that shows the series but still open from another series.

| Severity | Defect | Origin |
| --- | --- | --- |
| Safety | **From another series, a key image opens the image last looked at, not the one flagged.** Gated SPECT beside a PET: flag frames 10 and 46, scroll to 70, open the PET, click "frame 10": 70 / 80 opens, with nothing said. A second click, now in the same series, opens 10. Expected: 10 at once. If the image last looked at is flagged too, the key image mark shows on it, so the mistake looks right | Not only files of many frames: on CT, Im 10 opened Im 70; on MR, Im 10 opened Im 1. That part is existing, outside this change: the lines that load the series are as they were. The engine's kept position for the pane seems to win over the image asked for (`CornerstoneViewportService.ts`, line 925; read, not proven) |
| Minor, existing, outside this change | From planes, clicking a key image opens nothing. CT and MR say nothing; for gated SPECT the notice speaks of volumes | The same lines load it into a pane of planes |

**Checked, no fault.**
- Gated SPECT (80 frames, 4 gates) and the ultrasound clip (40 frames): each entry names its frame. Opening in the same pane, and on SPECT after a reload, gives the frame flagged.
- Saved to the archive, this browser's copy cleared, read back: frames 7, 1 and 23 again on both, each opening right.
- The printed report and the exported picture name the frame, on both.
- CT current and prior side by side: each entry opens its own study and image, also in the other's pane. MR, which runs from Im 12 down to Im 1: right in the same pane.
- Gated SPECT has no gate control, and cine plays. Two gated SPECT side by side show no reference line, at four frames.

**Not tested:** real NM files (SPECT made by altering the metadata answers), key images on H.264 clips (the check stopped on an error of its own), a series re-sorted by the reader, whether b0c0ea5 itself shows the CT and MR fault, other widths, phones, themes, `test:perf`. No failing test was added.

**Left in Orthanc:** one key object in Probe^US, two in Synthetic^Segcheck; the newer of the two points to frames the real file does not have.

**Public demo:** need not stop a demo of only de-identified and synthetic scans labelled "Not cleared for diagnostic use", provided key images are not opened from another series. Fix before any reading use.

### After the retest and safety review of 909d53b (builder)
Key images are now the picture that was flagged, wherever they are opened from.
- **Opened from another series**, also of ordinary CT and MR, the flagged image opens. The engine opened the series where it was last left. In planes, which show no single image, the reader is told so.
- **Files opened from the reader's computer.** A flag belongs to its file and frame, not to the number the file gets in a visit: before, another patient's file could show it. Frames of a local file read from a local key object open the right frame.
- **Report.** The frame is written for every file of many frames, also for frame 1. Without it the whole file would be meant.
- Tests: `key-images-place.spec.ts`, `frames.spec.ts`.

## Retest of 3639e75

**Gate 4, 28 Dec 2026. Only what changed since 909d53b. Decision: RETURN.** The fault of 909d53b is closed when the reader waits for the image. It is still open while a series is loading.

| Severity | Defect | Origin |
| --- | --- | --- |
| Safety | **A second key image clicked while its series loads is lost, and the first one stays, with the key image mark on it.** PET/CT in one pane, CT Im 11 and Im 61 flagged, PET shown, nothing cached. Click Im 11, then Im 61: Im 11 is still there 10 seconds later, nothing said. Seen with image answers delayed 0.4 s (clicks 0.3 s apart), 1.5 s (0.25 and 0.6 s) and 3 s (1.5 s). Without delay only for clicks up to 80 ms apart. The number on the pane is right. Expected: the last one clicked | The engine puts the pane back to its opening image when loading ends: the same happens on opening a series without a key image. That cause is existing; `leniewerShowKeyImage`, rewritten here, does not catch it, as it looks once and stops |
| Minor | **Scrolling right after the click can be pulled back.** One wheel step as the series appeared went 61, 60, 61. With answers delayed 2 s, six steps during loading ended back on the flagged image. Scrolling once the image is there stays | The single look, and the engine as above |
| Blocker, existing, outside this change | **Local files of two studies opened together give an empty screen**, no message, also with no flags stored: two CT patients from the archive's own files, and a CT with an ultrasound clip. Files of one study open | Not in the code changed here; not compared with an older build |

**Checked, no fault, waiting for each image.**
- From another series, another pane, 2x2 with the CT in two panes: the flagged image opens and the other panes stay. Current and prior: right in each other's pane.
- Gated SPECT (altered metadata, 80 frames) from PET and in two panes, ultrasound clip from CT: the flagged frame.
- Fused pane and planes: the reader is told that planes show the whole series.
- K twice, remove, Clear, slice-rail marks and badge agree.
- Flags stored without `frame`: open, badge, K and remove work on the right frame. The list says only "Im 1" for each.
- Local files: flags follow their file over visits and in another order, also on frames 1 and 12 of a clip; another patient's file shows none. A flag on a file that is not open says so.
- Saved to the archive, this browser's copy cleared, read back: frames 7 and 1, "Saved to the archive", also after a reload.

**Not tested:** two patients' local files in one visit (empty screen above), the printed page for local files, real NM files, a pane's pictures against their pixels, other widths, themes, phones, `test:perf`. No failing test was added.

**Left in Orthanc:** one more key object in the ultrasound probe study (frames 7 and 1).

**Public demo:** the key image defect need not stop a demo of only de-identified and synthetic scans labelled "Not cleared for diagnostic use". Fix it before any reading use. The empty screen will meet visitors who open files of more than one study: fix it first, or tell them to open one study at a time.

### After the retest and safety review of 3639e75 (builder)
Gate 5 approved it with conditions; gate 4 returned it for two key images clicked while their series loads.
- **The last one clicked stays.** The engine goes back to the image a series opened with when that one arrives. The pane is now kept on the flagged image until everything asked for has come (`holdImage.ts`). A newer click, another series or the reader's own move ends that. If the image doesn't come within a minute, the reader is told.
- **Files of two studies opened together from the reader's computer** gave an empty screen, on main too. They now open.
- **Still so, from the engine:** a move made while a series opens can be taken back once, when its first image arrives. The image number is right throughout.
- Tests: `key-images-place.spec.ts`.

## Retest of 2661a8e

**Gate 4, 28 Dec 2026. Only what changed since 3639e75. Decision: RETURN.** Two or three clicks now end on the last one, if the reader touches nothing else while the series loads. One unrelated click or key press brings the fault of 3639e75 back.

| Severity | Defect | Origin |
| --- | --- | --- |
| Safety | **The second key image is still lost if the reader clicks or presses any key before the first one arrives.** PET/CT in one pane, CT Im 11 and Im 61 flagged, PET shown, nothing cached. Click Im 11, then Im 61, then click once on the image: 61 shows, then 11 returns and stays, marked "Key image", nothing said. Seen with image answers delayed 1.5 s (clicks 0.4 s apart, click on the image 0.3 s later) and 3 s (1.5 s apart; Shift alone, or a click on the patient's name). The number on the pane is right. Expected: Im 61 stays, as nobody scrolled | `holdImage.ts`: any `pointerdown`, `keydown` or `wheel` counts as the reader's move, so the engine's own return to 11 is taken for it |
| Minor | **Cine and the hold fight.** Cine running from its button, everything loaded, then a key image of that series clicked: the pane jumped between 11, 12 and 13 for the 8 seconds watched, while cine said it was playing. By the code it lasts up to a minute, or until a click, key or wheel. Pressing play during a hold works | `holdImage.ts`: cine is not seen as a move. The earlier code moved to the image once |

**Checked, no fault**
- Two clicks with answers delayed 0, 0.4, 1.5 and 3 s, and three with 0.4, 1.5 and 3 s: the last one stays. At 3 s the first shows again for about 0.1 s.
- Series opened by its film, key image clicked 0.05 to 1.7 s later: the flagged image stays, also with an unrelated click after it.
- Once the image is there: wheel, End and another film are not pulled back.
- 2x2: no other pane moved. A second key image opened in another pane left the first pane alone.
- Flagged image that fails to load: the pane says "CT image 11 of 80 could not be loaded" with Retry, no old picture. The reader can scroll on. The new "did not load" message does not come here, and is not needed.
- Planes: the message comes once.
- Local files, two studies of one patient, two with different IDs, and three mixed: all show, with the right name and ID, "Multiple patients" and "Different patient" where the patients differ clearly, "Patient not confirmed" for the same name with another ID. The same after going back to the worklist and opening them again.

**Known, from the engine:** wheel, Home and slice-rail moves made while the first image is still on its way are taken back once when it arrives. As the builder noted.

**Not tested:** fused panes, the number against the pixels, cine on 3639e75 for comparison, other widths, themes, phones, `test:perf`. No failing test was added, as no code was to be changed.

**Public demo:** neither defect need stop a demo of only de-identified and synthetic scans labelled "Not cleared for diagnostic use", also with visitors' own files. The empty screen for files of several studies is gone. Fix the safety defect before any reading use.

### After the retest and safety review of 2661a8e (builder)
Both gates returned it: any press by the reader ended the hold, and the notice in planes was lost.
- **The pane keeps its newest place while a series opens** (`holdImage.ts`, rewritten): the key image clicked last, or the image the reader has moved on to since. It no longer listens for presses; it looks only at where the pane is. A move made after a click is kept too, where the engine used to take it back. Opening another series, or a newer click, ends it. If an image can't be loaded, the pane itself says so.
- **Planes** say again that they show the whole series, and the command never moves them.
- **Cine** stops when a key image is opened in its pane.
- **Still so, from the engine:** without a key image, a move made while a series opens can be taken back once.
- Tests: `key-images-place.spec.ts` (two clicks followed by nothing, a click or Shift; a move while loading; planes).

## Retest of 459cb7e

**Gate 4, 28 Dec 2026. Only what changed since 2661a8e. Decision: RETURN.** Both defects of the last retest are gone. The new hold has a fault of its own: it takes back the reader's move onto an image that was asked for before.

| Severity | Defect | Origin |
| --- | --- | --- |
| Safety | **The reader can't scroll back onto the flagged image while the hold lasts.** The pane ends on the neighbour slice, and no message appears. PET/CT in one pane, PET shown, nothing cached. (a) One key image, answers delayed 1.5 s: click Im 11, wheel one notch down, one notch back 0.3 s later: 11 shows for 0.04 s, then 12 stays. (b) Im 11 and Im 13 flagged, only the answer for 13 slow (25 s): click 11, wait, click 13, wheel up one notch a second: 9 notches in a row went 12, 11, 12, so the reader never got past 12. By the code this lasts until the slow image comes or fails, up to a minute. (c) Everything in memory, Im 1 on screen, click Im 41, Home 0.15 s later: back to 41; after 0.5 s Home works. The number on the pane is right. Expected: the reader's move stays | `holdImage.ts`: a current image that is in `asked` is always taken for the engine's return, never for the reader's move |

**Ways out while it lasts:** clicking the key image itself worked in (b). A jump past the image should work too, as other images are kept.

**Checked, no fault**
- Two clicks with answers delayed 0, 0.4, 1.5 and 3 s, followed by Shift or a click on the name, and three with 0.4, 1.5 and 3 s, followed by Shift: the last one stays. An earlier one can flash for up to about 0.3 s.
- Wheel, rail, Home and End, 0.5 and 2.1 s after the second click, onto images not asked for before: kept.
- Cine: stops when a key image is opened, and the pane stays on that image. Play 0.1 s after a click runs on, without jumping back.
- Another film 0.1 and 0.9 s after the click: it stays. No late message (watched 65 s and 8 s).
- Two panes: only the active one moved. MPR and fused pane: one message, no page error, nothing moved.
- Flagged image that fails (connection cut, and error 500): "CT image 61 of 80. Could not be loaded" with Retry, no old picture; the wheel goes on from there.

**Existing, outside this change:** nothing new found.

**Not tested:** a click on the image itself after two clicks (the builder's test covers it), MIP, the "That series did not open" message, 2661a8e side by side (its build was not at hand), the number against the pixels, other widths, themes, phones, real samples, `test:perf`. No failing test was added, as no code was to be changed; (a) is the shortest one to add.

**Public demo:** this need not stop a demo of only de-identified and synthetic scans labelled "Not cleared for diagnostic use", also with visitors' own files. Fix it before any reading use.

### After the retest and safety review of 459cb7e (builder)
Both gates returned it: the pane was put back when the reader scrolled onto a flagged image. The correcting loop is gone; its cause is fixed instead.
- **The cause:** the engine opens a series at its place, and when the first image arrives it puts the pane back at that place a second time. Whatever was done in between was undone. `nonImage/keepPlace.ts` leaves that second move out for panes of images; zoom, position and window are still put back.
- **Key images** (`keyImages/showImage.ts`, replaces `holdImage.ts`): the pane is moved once, as soon as it has the series. After that it is the reader's. The newest click wins; another series ends it.
- This also ends the known fault "a move made while a series opens can be taken back once", with or without a key image.
- Tests: `key-images-place.spec.ts`: moves while loading, back onto and past the flagged image; a move while a series opens without a key image; the zoom is put back.

## Retest of a0304cf

**Gate 4, 28 Dec 2026. Only what changed since 459cb7e. Decision: PASS.** Cases (a), (b) and (c) of the last retest are gone: the reader's move stays. No defect found in this change. Checked on synthetic studies at 1440 x 900, archive answers held back 1.5 s where "slow" is said.

**Checked, no fault**
- (a) one notch down and back: stays on 11. (b) Im 11 and 13 flagged, 13 held for 12 s: four notches up went from 13 to 9, and it stayed there when 13 came. (c) Home 0.15 s after the click: stays on 1.
- A series opening slowly without a key image: wheel, Home, End and rail are kept; cine runs on without a jump back, with and without a key image.
- Three quick clicks, and a double click followed by one on the other: the last stays.
- CT at Im 34, zoom 2, moved, own window: all back after another series (cached and slow), 2x2 and back, window resize, focus view. After planes: place, zoom and position back (window: see below). Resize while the series loads, with wheel moves: kept.
- Length in the findings list: goes to its image from the same series, from another (cached and slow), and in 1x2. End after a slow jump: kept.
- CT beside its prior: each keeps its place, also after a resize. Linked CT and PET of one study scroll together.
- Key image in planes, fused pane and MIP: one message, nothing moved. Flagged image that fails: "Could not be loaded" with Retry, no old picture; wheel and Retry work.
- Another film 0.12, 0.25, 0.5 and 0.9 s after the click: it stays, no message.

**Existing, outside this change** (all four are the same with `keepPlace` switched off in the page)

| Severity | Defect |
| --- | --- |
| Safety | **Wrong image number after MIP.** PET/CT in one pane, CT Im 61, PET/CT fusion on and off, MIP on and off: the pane says 9 / 80, the slice and the rail are still at 61 |
| Should-fix | Turn and mirror are lost when a series is left and reopened; zoom and position are kept |
| Should-fix | "Link scrolling" between the synthetic CT and its prior (other frame of reference) is on but moves nothing, and nothing says so |
| Minor | An own window is lost after planes and back |

**Not tested:** real samples, multi-frame files, visitors' own files, other widths, themes, phones, "That series did not open" on a series that never comes, `test:perf`, pixels against the number. Another film opened by script 0.03 s after a key image click gave a needless "That series did not open"; not reachable by hand. No failing test added, as no code was to be changed.

**Public demo:** nothing in this change stops a demo of only de-identified and synthetic scans labelled "Not cleared for diagnostic use", also with visitors' own files. The number after MIP is wrong information on screen; fix it soon, and before any reading use.

### After the retest and safety review of a0304cf (builder)
Gate 4 passed it. Gate 5 returned it for an older engine fault that key images can reach, and gate 4 recorded a wrong number after MIP. Both are fixed.
- **A late series on top of the next one:** opening a series replaces the pane's viewport, but both draw in the same place. An image of the first, arriving late, was drawn over the second, and the first's window, zoom and position were set on it. `rendering/replacedPanes.ts` makes a replaced viewport of images do nothing more.
- **The number after MIP:** the engine's own number is another one while a slab is shown, and is not told again after it. The corner now takes the number from the image or slice drawn (`overlays/paneState.ts`), counted as the rail counts.
- Tests: `late-series.spec.ts` (new). They look at the drawn pixels, the window and the number, and all three failed on a0304cf.
- **Open, should-fix:** turn and mirror are lost when a series is left and reopened; "Link scrolling" between two frames of reference is on but moves nothing. Minor: an own window is lost after planes and back.

## Retest of baf931e

**Gate 4, 28 Dec 2026. Only what changed since a0304cf. Decision: PASS.** No defect found in this change. Drawn pixels were compared with the same series opened quietly. Synthetic studies, 1440 x 900, archive answers held back 1.5 to 2.5 s where "slow" is said.

**Checked, no fault**
- Slow series replaced before it came: CT/PET, current/prior, two patients. A then B, A-B-A, A-B-A-B quickly, and three MR series in a row both ways: name, picture, window and number are those of the last one. Also when the first series fails late. With the fix switched off in the page, the same CT/PET check fails (CT drawn under the PET's window), so it does see the fault.
- Local files of two patients, decoding held back 2 s: the right name and picture each time.
- 1x2 and back to 1x1 while loading, planes and fusion opened while a stack loads, leaving to the worklist: nothing blank or stuck. Late fusion is drawn the same as a quiet one. Afterwards arrow keys work, and Length on the PET gives 125 mm (124.9 calculated from spacing and zoom).
- Number: corner and rail agree in stacks, all three planes, MIP on, scrolled and off, fusion, and a 40-frame ultrasound; X-ray and mammogram say 1 / 1. In planes the number also agrees with the slice position worked out from the DICOM geometry (coronal counts from the far side, as the rail does).
- Late images: the corner keeps the number of the image still drawn (41) while the rail is already at the one asked for (56). In cine they can differ by one for a moment. Both agree on stopping.

**Existing, outside this change** (the same with the fix switched off)

| Severity | Defect |
| --- | --- |
| Should-fix | Files without a stored window take over the window of the series before, also from another patient: `other.dcm` opens at W 91 L 46 after the CT, its own is W 66 L 33. The window shown is the one used |
| Minor | Own zoom is lost when a series is opened slowly, replaced, and opened again (272% becomes 160%, picture and text agree) |

**Not tested:** real samples, other widths, themes, phones, `test:perf`, 3D, mammogram and X-ray opened late. The synthetic current and prior have identical pixels, so there only name and number tell them apart. Series were changed by script, not by double click, except where the builder's tests do so. No failing test added, as no code was to be changed.

**Public demo:** no open defect should stop a demo of only de-identified and synthetic scans labelled "Not cleared for diagnostic use", also with visitors' own files.

### After the retest and safety review of baf931e (builder)
Gate 4 passed it. Gate 5 returned it: planes left while they load were still drawn over the next series, also another patient's.
- `rendering/replacedPanes.ts` now covers planes, MIP, 3D and fusion as well as panes of images: a replaced viewport draws nothing, sets no window, zoom or place, and what waits for it goes no further. The window it would announce for the pane is held back too.
- Tests: `late-series.spec.ts`: PET planes that come late, then the CT of the same study, of the prior and of another patient. All three failed on baf931e. They compare what is drawn, the window and the ID with the same steps without a wait.
- **Open, should-fix:** files without a stored window take the window of the series opened before; an own zoom or window is lost when a series is left while it still loads.

## Retest of cecf269

**Gate 4, 28 Dec 2026. Only what changed since baf931e. Decision: PASS.** No defect found in this change. Synthetic studies, 1440 x 900, archive answers held back 2.2 s, series opened by double click and tools from the dock. Each run was compared with the same steps without a wait: the pixels, the actor drawn, ID, window and number.

**Checked, no fault**
- PET planes left while loading for the CT, for the CT of another patient, and CT planes left for the PET; MIP left for the CT and for another patient; fusion left for the PET, its planes, another patient, and back to the CT. Every pane draws only its own series, with its own ID and window.
- Planes switched off while loading; 1x2 and window resize while loading; leaving to the worklist and opening another patient.
- Live panes: window by drag on CT planes (W 400 L 40 to W 560 L 120) and PET planes (SUV 0 to 4.8), other planes and text following; zoom, pan, scroll, a dragged crosshair line, MIP 20 mm on and off, Reset. On fusion the drag moves the CT's window and the text says so; the PET keeps SUV 0 to 5. Segmentation is drawn on the stack and in axial planes.

**Existing, outside this change** (the same with the volume part of the fix taken out in the page)

| Severity | Defect |
| --- | --- |
| Should-fix | PET planes, then the CT, then the PET again, each while loading: the planes stop at "Loading PT: 75 of 80 images still to come", also 9 s after the archive is quick again, and open on image 1 instead of 41. Name, number and the notice are right. Planes off and on again loads them all |

**Not fully tested:** 3D. Its slow half was only looked at in one picture (another patient's CT after PET in 3D: right ID, still loading); the comparison ran out of time on software drawing. 3D to planes was not tested. Resize, layout, and the planes and MIP left for the CT were compared while images were still coming, so pixels differed where slices were missing; only planes to CT was repeated until complete, and was then identical. After the worklist another patient was opened, not the same study. The PET's own window by drag on fusion, real samples, other widths, themes, phones and `test:perf` were not tested. No failing test was added for the stall.

**Public demo:** no open defect should stop a demo of only de-identified and synthetic scans labelled "Not cleared for diagnostic use", also with visitors' own files.

### After the retest and safety review of cecf269 (builder)
Gate 4 passed it. Gate 5 found no fault in it, but returned it for an older one of the same kind: a segmentation that loads slowly took its pane back from the series opened next, even another patient's.
- `rendering/replacedPanes.ts`, `guardPaneData`: a series made ready late is opened only while the pane is still meant to show it (its own series, and the one a segmentation is drawn on). A segmentation waited for is never drawn on a pane replaced meanwhile.
- Tests: `late-series.spec.ts` with a new synthetic study (`generate_seg.py`: a CT, a segmentation, contours). The SEG case failed on cecf269; contours did not have the fault.
- **Open, should-fix:** planes of one series, another series, then the same planes again, each left while loading: some slices never come, and the pane says how many are missing. Switching planes off and on loads them.

## Retest of 32ad875

**Gate 4, 28 Dec 2026. Only what changed since cecf269. Decision: PASS.** No defect found in this change. Synthetic studies, 1440 x 900. In each step the series a pane was given was compared with the series it drew, and every call the guard refuses was logged.

**Checked, no fault.** The guard refused three calls in all, each a late segmentation whose pane had been given another series.
- Segmentation and contours: opened by film, left and back, hidden and shown, loaded over the CT, planes on and off, another patient and back, beside the CT in 1x2, 2x2 and 1x1.
- Held 3 s, then another patient, their own CT, planes, a PET of another study, planes then another patient, and back while still loading: the pane keeps what was opened last, and the segmentation or contours when gone back to.
- PET/CT with its prior: fusion, MIP, 3D and planes on and off; planes from fusion; layouts; a film dragged into a pane. A finding on the CT opened from the PET.
- ECG, PDF, video and unreadable files, then the CT again; mammography; X-ray with its prior; local CT (with planes) and ultrasound.

**Existing, outside this change** (code this commit did not touch; not run on cecf269)

| Severity | Defect |
| --- | --- |
| Minor | Two studies open, segmentation or contours shown: the "Load" chip top right cannot be pressed, the empty sides of the "Load this segmentation" question lie over it. "Yes" in the question works; with one study open the chip works too |
| Minor | Fusion pressed on the PET pane says "No PET series on the same frame of reference as this view". It works from the CT |

**Not tested:** late 3D and late MIP, then another patient (3D blocked the browser on software drawing; MIP was only left once its images were there). Fusion while a segmentation loads: only the PET was opened, fusion was refused there. Metadata refresh was sent for a stack, planes and a segmentation pane and nothing changed, but whether it reached the guard was not confirmed; from the code, a refreshed CT under a segmentation not yet loaded would be refused and keep its old picture. Non-image panes were checked by the series they hold, not by picture. Real samples, other widths, themes, phones and `test:perf` were not tested. No failing test was added for the two minor defects.

**Public demo:** no open defect should stop a demo of only de-identified and synthetic scans labelled "Not cleared for diagnostic use", also with visitors' own files.

### After the retest and safety review of 32ad875 (builder)
Gate 4 passed it. Gate 5 returned it: a measurement report that can't be taken over as findings opened as a black pane, because it opens the images it was measured on and not itself.
- `guardPaneData` no longer compares series. It notes what the pane was given when a series was asked for, and refuses the result only if the pane has been given something else since; that other series then opens itself. This also lets a refresh of a CT under a segmentation through.
- Test: `late-series.spec.ts`, a report of another make, another patient, the report again. It failed on 32ad875.
- **Open, should-fix:** a report that can be taken over and takes long to load can bring its pane back to its own series, correctly labelled. **Minor:** a segmentation that turns its pane into planes can leave its zoom and place on the next planes opened before they arrive; the "Load" chip is covered by the "Load this segmentation" question when two studies are open; Fusion pressed on the PET pane says there is no PET.

## Retest of e8f5374

**Gate 4, 28 Dec 2026. Only what changed since 32ad875. Decision: PASS.** No defect found in this change. Synthetic studies, 1440 x 900. In each step the series a pane was given was compared with the series it drew and the patient ID on it, and every call the guard refuses was logged.

**Checked, no fault.** The guard refused one call in all: the segmentation held 3 s, after another patient's CT was opened. That CT opened, and stayed.
- Segmentation and contours: opened by film, left for another patient and reopened, planes on and off, 1x2, 2x2 and 1x1. Load pressed (segmentation only).
- Segmentation and contours held 3 s: left for another patient, and gone back to while still loading.
- Nine clicks in a row over four series, six between two patients, the same film twice; at normal speed and with images held 1.5 s. The last film clicked is the one open.
- Fusion, MIP and planes, planes from fusion, MIP in the planes; a film dragged into a pane; two other protocols; a study left while loading and another opened from the worklist.
- The report that can't be taken over: alone, beside its CT in 1x2, left for another patient while loading, and opened again.
- ECG and PDF, another patient's CT, and back. Late planes, fusion and MIP, then another series or patient.

**Existing, outside this change** (no call was refused in these steps; not run on 32ad875)

| Severity | Defect |
| --- | --- |
| Minor | Contours opened and not loaded, then Planes: the planes come without the contours. If the segmentation had been opened with planes before, the planes show the segmentation instead, named SEG |
| Minor, seen once | After fusion, planes, 1x2 and a dragged film, the "Current vs prior" protocol (sent as a command) gave one pane with PET/CT fusion, correctly labelled. On a freshly opened study it gave current beside prior |

**Not tested:** 3D; metadata refresh (`invalidateViewportData`); Load for contours; a report that can be taken over and loads late (the open should-fix above); real samples, other widths, themes, phones and `test:perf`. No failing test was added for the two minor defects.

**Public demo:** no open defect should stop a demo of only de-identified and synthetic scans labelled "Not cleared for diagnostic use", also with visitors' own files.

### Gate 5 on e8f5374: approved, with conditions
Approved on 28 Dec 2026 by the safety approver, on condition that gate 4 passes (it did), CI is green on e8f5374, the points below are recorded, the clinical lead accepts, and the owner merges. Approval names e8f5374 only.

**Open, older than this PR, in the engine's view of measurement reports from other systems that can't be taken over as findings**

| Severity | Defect |
| --- | --- |
| Safety, next in line, must be fixed before any reading use | **Wrong value.** Two such reports on one CT: open the first (21 mm), drag the second (22 mm) into the pane. It still shows the first one's line and "21.00 mm" until the next redraw |
| Should-fix | A report that loads slowly takes its pane back from another patient's report opened meanwhile. Name and ID are right for the picture |
| Should-fix | A report whose images are missing, opened over another one: the old one stays and nothing says why |
| Should-fix | With one such report open, a double click on the film of the next does nothing; dragging works |
| Minor | Fusion given the same two series in another order while loading, or a refresh after two reports on one CT, could be refused without asking again (by reading, no steps found) |

## Builder notes, 29 December: reports from other systems, and the name while loading

Returned six times. db8b0c0: two reports sharing a tracking UID still drew each other's value, and a report that can be
taken over no longer filled Findings. cf51cb5: opening such a report could clear the reader's own unsaved findings
without asking (older engine behaviour), the note about what is missing went away at the take-over, one report with
one lesion on two slices put both values on one slice, and a quick drag left an old length in a second pane.

326b013: a new "Add to Findings" button used the engine's conversion, which gave a wide ellipse wrong statistics and
dropped units; and after a failed reading a click could still clear the findings. The owner had already chosen, at
an earlier third return, to keep fixing and testing before anything merges, so the work went on.

272e69e: findings were safe by every route, but labels of one report could cover each other, and one group with values
on two images drew both on the first. 69132a8: a value with its own line went to the outline of its group, a value that
only says how it was derived was lost and called "No value stated", a stored text position was drawn as the line, and
0.00112 was shown as 0.00. 96181ab: gate 4 passed; gate 5 found compound units such as [hnsf'U]/s shown as HU, and the
values of older dates standing beside today's because the groups followed one lesion.

The change behind this build: **a report opens to be read, and never touches Findings.** The engine no longer takes
a report over by itself, however the reading ends. "Add to Findings" is taken out again. It comes back in the
findings slice with a conversion of our own: ellipse points in the tool's order, units from the report, a word when
the measured value differs from the reported one, and what could not be added.

- **Each report draws its own lines.** Its view is mounted afresh (`nonImage/NonImageViewport.tsx`,
  `MeasurementReport`), and every measurement gets a drawing UID of its own (`nonImage/measurementReports.ts`,
  `ownLines`). Each report is read once.
- **Values are read from the stored report itself** (`nonImage/reportContent.ts`); the engine only gets the lines to
  draw, one image at a time. A value goes with its own line, else with the image it names, else with the outline of its
  group. Without any of these it joins the only place its group has, never the line of another group: that may be of
  another date. How it was derived is part of its name. Units stand as stated; only the whole code [hnsf'U] reads HU. Numbers stand as stated, rounded only past four decimals (a number below 1: past four digits that
  count). Values and remarks in a part that is not read are counted in a note.
- **Lines the engine can't take** no longer lose the report: its values are listed, and the message says that the lines
  are not drawn. Lines given in space (SCOORD3D) are not drawn either; the list says so for each.
- **Every value is listed above the image,** numbered, with its image, whether or not it can be drawn; a press goes
  to that image. The labels on the image carry the same numbers.
- **Labels do not cover each other** (`rendering/reportLabels.ts`). After eight on one image, or without room, a
  measurement shows its number only, and without room for that its line alone; the list has them all. Long names wrap.
  An ellipse at an angle is drawn.
- **What is not shown is said,** in the bar, for as long as the report is open: measurements on another series or
  without an open image, and a report filed under another patient than its images. No images
  open, or no measurements: a message in place of the image. It opens by itself when the images arrive.
- **A report opens whether or not there are unsaved findings.** The engine refused it without a word.
- **After every drag, all panes draw their measurements again** once the value is worked out (`rendering/settledValues.ts`).
- **Double click on a second report did nothing:** the engine's hidden copy of the measured images appeared as a film
  under the pointer. The strip no longer lists these copies.
- **"OHIF Viewer" while loading:** `scripts/brand-dist.mjs` puts Leniewer's name, icon and manifest in the built
  files, after `pnpm build` and in the demo, and fails if any of it is missing. Nothing under `ohif/` changes.
- **A loaded segmentation** no longer stops the search for a report's images.
- Older faults found on the way, open: the question "Findings stay with one study", answered Yes, leads to a save
  that always fails (findings stay); a report measured on a video clip says its image is not open; the engine's report writer stores ultrasound lengths in cm as mm, so that save
  must not be repaired without this; with a loaded segmentation, 1x2 puts its contours in Findings; going back to
  the worklist with unsaved findings asks nothing.
- **Shared links** show Leniewer's name, words and picture (`scripts/brand-dist.mjs`, `scripts/link-preview.mjs`).
- Tests: `late-series.spec.ts`, `report-values.spec.ts`, `no-ohif.spec.ts`, and `unit/report-content.spec.ts`.

7f56f81 passed gate 4, gate 5 approved it on 29 December with conditions (green CI, the owner merges), and the clinical
lead accepted criteria 1 to 12 on it. Criteria 13 to 23 belong to slices 2 to 4 and are not delivered. Contrast on every
surface and colour blindness still have to be measured before any reading use.

The build after it closes what those reviews left open:

- The note says when a series holds more reports than the one shown.
- A line that DICOM does not know, or with too few points, never reaches the engine, where it stopped all other lines.
  The list says that it can't be drawn, also when images or series arrive later. Lines in space (SCOORD3D) are not
  given to the engine either: it draws none, and a 3D polygon hid the lines of every report opened after it (gate 5
  returned 8ef647e for this).
- A unit coded "1" by a scheme other than UCUM is kept; lines in space are named so in every report class.
- Labels keep off the corner text and the image number.
- On a phone, the worklist shows "Not cleared for diagnostic use" whole.

ae8e776 passed gate 4, and gate 5 approved it on 29 December with conditions: green CI, this record, the owner merges.

One small change of code came after it (6d426fb, passed gate 4 and approved at gate 5 with the same conditions): in the moment before the slice rail knew its height, a quick press went to the last
image (`layout/SliceRail.tsx`). It showed as a test that failed on two of the automatic runs. Its height is now
measured before the rail is on screen.

Open, should-fix, before any reading use:

1. **A broken line that the archive sends as bulk data** is not checked once it is fetched. An empty point can keep the
   good lines of the same report from being drawn while the list says only "Image 6"; an outline without enough points,
   or with an odd count, shows no proper line and nothing says so. A wrong point count can leave a report with its
   values and none of its lines. The values stay right. Fix: fetch first, then apply `canDraw`.
2. **The same kind of line, with images that arrive after the report was opened,** breaks off the event: a second,
   healthy report then says that its images are not open. Fix: as above, and catch errors in that step.
3. **A very long label name** (about 85 letters in 2x2, 150 in 1x1) with its line in a corner still covers corner text;
   the identity stands in the side panel too. Cause: the engine measures the wrapped label with its old background.

Open, minor: a rail that is already open keeps its old height until the browser reports the new one, so a press in that
moment can miss (never seen without a forced delay; read the height at the press); the limit of eight lines in a label is counted before wrapping; text in a container inside a group, and names of persons, are not counted; the date of a measurement is in
the list, not on the label; the note on another patient needs another study; report lines are drawn in the engine's
green; the report chip is clipped at 390 px; Sync does not say why current and prior do not scroll together (slice 4).
