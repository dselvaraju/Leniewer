# Compare, small screens and more than one monitor

Gate 2 design for slice 4 of the [Focus reading screen](focus-reading-screen.md): criteria 20 to 23 under "Must do". Its must-keep table, "Must never do" list, tokens and type apply here, as do the words of [patient match and order](patient-match-and-order.md), cited as PM. Three parts, each its own pull request: **A** compare and scrolling together, **B** tablet and phone, **C** monitors. No mockup has been made. "Today" means main at 74526e6. *Seen* was tried in the running viewer on synthetic studies, in a browser that pretends to be a phone or a wide screen; *read* is from the code only.

## Found today
**Text is lost between two windows. Do this first; it need not wait for A and B.**
- *Seen:* window 1 has a CT, window 2 an X-ray of another patient. Type a report in 1, then in 2: the text of 1 is gone from this workstation's storage, without a word. Each window writes the drafts of all studies as it knew them when it opened (`reportStore.ts`). *Read:* key images are kept the same way (`keyImageStore.ts`).

**Compare**
- *Seen:* "Sync" on a CT and its prior moves nothing and says nothing: five notches gave image 6 and image 1. *Read:* the engine looks up the place of slice "0" by its number, where it needs the image's own name, so two frames of reference are never matched.
- *Read:* where it does work, it never looks at the patient; takes planes up to 25° apart as the same; stays on the last slice past the end of a series; and takes in only the panes there were when it was pressed. Nothing on a pane says it is linked.
- *Seen:* the gap ("5 mo earlier") is in the strip, not on the pane. Compare has no entry for the prior, and no reason when there is none.

**Small screens**
- *Seen at 390 x 844:* the More menu lies over the name, ID, birth date and "Not cleared for diagnostic use". Two panes of 195 px; the tag "Current" is cut. With the card open the image is 102 px wide and the name stands in pieces of three letters.
- *Seen:* one finger changes the window. Scrolling needs the 24 px rail or, *read*, three fingers; three pretended fingers did not scroll here, so try a real device.

**Monitors**
- *Seen at 3840 x 1080, 1 x 2:* the panes meet at 2052; the monitors meet at 1920. The dock lies across the join.

# A. Compare and scrolling together (20, 21)

## Current beside prior
- **Where:** first entry of the Compare menu, the ring's Compare place, Find. The ring's place now runs this and no longer opens the menu; grids are in the dock and under All tools.
- **Entry:** "Current beside prior", hint "1 Jul 2026 · 5 mo earlier". Filled while it is so; pressing again goes back to the current study in one pane.
- **What is hung.** Left: the series in the active pane if it is of the current study, else the protocol's choice. Right: of the newest prior, the same modality and plane, then the same description, then the nearest thickness. No series of that modality: the pane stays empty with "No matching series in prior". Mammograms, X-rays and MR use the stage of their own protocol that has the prior, where it can be filled.
- **Prior in the archive but not open:** the press opens it first, as the strip does. Foot of the menu and right pane: "Opening the prior…". Failed: "The prior could not be loaded. Try again."
- **Not available:** dimmed, with PM's words: "No prior found", "Looking for priors", "Could not check for priors", "Possible prior: patient not confirmed", "No earlier study: newer study in series list", "No prior shown: more than one patient in this study". A newer, same-day or not confirmed study is never hung by this entry.
- **Each pane** has the tag with PM's gap, "Prior · 5 mo earlier", its date, its rail and its number. Under 420 px wide the tag breaks into two lines. Under 260 x 200 the gap goes, the relation stays. "Current" never has a gap.

## When panes scroll together
One switch for the screen, **Scroll together**, replaces Sync. It is off when a study opens and lasts until it closes, through every change of series and layout. With the switch on, a pane is *together* with the pane last moved only if **all** of this is true at that moment:

1. **Patient.** Both show the same study, or both studies are a confirmed patient's (Current, Prior, Newer, Same day, Order not known). Never with Different patient, Patient not confirmed, or a study that holds two people. This is checked before anything else, also where two studies share a frame of reference.
2. **Places.** Every image has a place in space, and no two share one. Not so: ultrasound clips, phases, echoes, gates, time points.
3. **Plane.** The slices lie within 10° of each other.
4. **Link.** Either the frame of reference is the same: *by position*. Or the reader matched the two frames: *by matched slices*.
5. **Slice.** The slice shown is the nearest to the wanted place and not further off than half the usual step of its series.

Place means the middle of the image, measured across the slices, in mm. Where two series of one frame lie at a small angle, it is measured on one line through the middle of both, so that it is the same whichever pane leads. Never the image number: stacks may run in opposite directions or have other steps. A missing slice is therefore a missing place, not a shift of all that follow.

Our own follower does this (`scroll/`, a pure part with the rules and a part that moves panes). The engine's linking is not used at all: its memory of a match hangs on the pane and not on the series.

- **Who moves.** The pane the reader moves (wheel, rail, keys, finger, a finding, a key image) leads; the others follow once and lead nobody. Switching on: the others come to the active pane. A pane that joins later comes to the others; those do not move.
- **Cine** plays alone. When it stops, the others come to it.
- **Planes, 3D:** the switch is dimmed, "Planes follow the crosshair". A fused pane takes part as its original slices.
- **Window, zoom and position in the pane** are not linked.

## Matching slices
If the switch is pressed and some panes need a match, a 40 px bar comes between the panes and the dock, as the cine bar does, never on an image:

"Scroll each pane to the same place, then match. Current 49 · Prior 52" **Match these slices** **Cancel**

- While it is open, panes that share a position stay together; the rest are free. Numbers follow the scrolling. One press matches every frame of reference on screen with that of the active pane. Two panes of one frame: the active one counts, else the first.
- The button is off with "Waiting for the images" until all those shown have been drawn.
- Left out, in the bar: "Not matched: pane 3, other plane."
- **What is kept:** pairs of slices, each for two frames of reference and one plane. From there each scan is measured across its own slices, so two scans at a small angle keep the slices that were matched, whichever pane leads and whatever the field of view. Nothing is worked out from two pairs: a third study is matched by itself or in the same press. When a pair is matched again, the rest of its earlier press goes with it. So a lung and a soft tissue series of one scan need one match. Without a frame of reference it holds for the two series only. In memory; gone when the study closes or the page is loaded again.
- **Compare menu, under the switch:** "Matched: current 49 with prior 52", **Match again**, **Forget the match**. Match again opens the bar; Cancel or Esc keeps the earlier match.

| From one pane beside the prior | Keys | Clicks |
| --- | --- | --- |
| Together by position | 1 | 2 |
| Together from matched slices | 2, and scrolling one pane | 3, and scrolling one pane |

MedDream has manual, automatic and distance modes, set for each viewport. Its presses were not measured.

## Off for one pane
A link button, 24 x 24, at the foot of the rail, outside the image; the track ends 28 px higher. Filled: takes part. Outline: off. It shows while the switch is on, on every pane that has a rail. From three columns it is 16 x 24, and the Compare menu has the same for the active pane: "This pane scrolls alone". Switched on again, the pane keeps the earlier match and comes to the others. A pane given another series keeps its choice; a new pane takes part.

## What each pane says
Bottom right, above the image number, in corner text style with the link icon. Like the tags it stays when corner text is off (T). Nothing is said while the switch is off, or in a pane with a single image.

| State | Words | Small pane (under 260 x 200) |
| --- | --- | --- |
| By position | "Scrolling together by position" | "Together: position" |
| By a match | "Scrolling together from the slices you matched" | "Together: matched" |
| No slice there: past the end, or slices missing | "Not together: no slice at this place" (warning colour) | "Not together" |
| Its image has not come after 0.5 s | "Waiting for its image" | "Waiting" |
| It has its image, the pane that leads has not | "Waiting for the image of the other pane" | "Waiting" |
| Switched off by the reader | "Scrolls alone" | "Alone" |
| Cannot | "Scrolls alone: {reason}" | "Alone" |

Under 150 x 120 only the button speaks, by its fill and tooltip. Reasons, the first that fits: "different patient"; "patient not confirmed"; "more than one patient in this study"; "cine is playing"; "images have no position"; "several images at one place"; "other plane"; "slices not matched". If no other pane can take part, a pane says "Scrolls alone" and the menu says why.

**The words go at once, in the same drawing, when a condition ends.** They are worked out anew from the image *drawn*, never from the switch: at each image, series, layout, arriving study or changed relation, press on a link button, match forgotten. "Together" needs at least two panes that are. With no slice at the place the pane keeps its last slice, says so, and joins again by itself when there is one.

The switch in the menu says what is true: "Scroll together, 2 of 3 panes". On with none possible: "On, no pane can follow: slices not matched".

**Keyboard.** J: the switch. M: opens the bar, and matches when it is open. Shift J: this pane alone. All can be changed in Settings; a key the reader already uses stays theirs. The rail's button is the next Tab stop after the rail. A screen reader hears the words of the active pane when they change, not at each slice.
**Looks.** On images both looks use the image colours: #EEF1F1, warnings #FFC46B, button #8FF0D2 in Tide and #8FA3FF in Studio. The bar is surface 1 with the kit's buttons.

## Small follow-ups
Built (A1), except that a part of "Not in this report" cannot be pressed yet.
- **A finding or key image pressed:** the pane that shows it becomes the active one, before the next key is read, so K flags what is looked at. A key image goes to a pane that already shows its series, as findings do; else to the active one. If nothing opened, the active pane stays.
- **"Not in this report"** also counts key images flagged on the other open studies: "2 on the prior of 1 Jul 2026, 1 key image on the prior of 1 Jul 2026, 1 hidden". Pressing one goes to it. Studies not open are not counted.
- **The note on another report.** "Newer" goes, as it rests on two clocks. On screen and on paper, with the same date and time in our format:
  - Unsaved text here: "The archive has another final report of this study, dated 31 Dec 2026 14:05. It is not shown, as there is unsaved text on this workstation."
  - Otherwise: "The archive has another final report of this study, dated 31 Dec 2026 14:05. It is not shown here." No reason is given.
  - "Saving adds a second report beside it." follows only where saving is possible. No time in the file: the date alone.

## Build A, in commit order
1. Follow-ups.
2. Rules as pure functions with unit tests: patient, places, plane, link, slice.
3. Follower, switch, words, link button, menu and keys, by position only. Sync goes from the menu, Find and the ring's list.
4. Matching bar.
5. Gap in the tag; Current beside prior; the ring's place.

## Test cases A
A1 to A8 are the safety cases.
- A1. Two patients with the **same** frame of reference side by side, switch on, M pressed: nothing follows, no pane says "together", reason "different patient". The same with PM rows 9, 17 and 23, and with a study of two people.
- A2. Together; then a series arrives that makes the prior "not confirmed": words gone in the same drawing, no more following.
- A3. By position, steps 1 and 5 mm, one stack filed the other way round: at ten places the distance between the slices drawn, from the DICOM files, is at most half a step. The same after a match, with the shift taken off.
- A4. Scroll past the end of the shorter series, and into a gap of 4 missing slices: "Not together: no slice at this place" from the first such slice, and together again after it.
- A5. Together; then another series, another layout, enlarge and back, drag a film, planes and back: words are true after each, checked against A3's distance. No match is used for a frame it was not made for.
- A6. Axial beside sagittal; 12° apart; echoes; gated SPECT; ultrasound clip: never together, each with its reason.
- A7. Images of the following pane held back 3 s: after 0.5 s it says "Waiting for its image". Fast wheel and rail drags end on the right slice, without moving back and forth.
- A8. Press a finding in the other pane, then K: the flag is on that image. The same for a key image, and while it loads.
- A9. Match with two and with four panes; again, cancel, forget; reload forgets. Joining again moves only that pane.
- A10. Current beside prior for CT, MR, X-ray, mammogram; each reason of PM; prior not open; prior fails.
- A11. Words, tag with gap, name and ID do not meet each other or the image number at 1024, 1280, 1366 and 1920, 1 x 2 to 4 x 4, both looks, also with corner text off.
- A12. Review and print: the three follow-up words; text put back; the other reader's clock an hour ahead.
- A13. Keyboard only; the reader's own J stays. `pnpm test:perf` in budget with four panes together.

Data: `chest-ct`, `petct-*`, `brain-mr-*`, `breast-mg`, `--match-pairs`. To be made: a pair with one frame of reference and a pair with two, each also as two patients; steps 1 and 5 mm; a reversed stack; slices left out; a tilted stack.

# B. Tablet and phone (22)

## Which layout
| | When | Panes | Use |
| --- | --- | --- | --- |
| Phone | The screen's shorter side is under 600 px and it is used by finger | One | Look only |
| Tablet | Used by finger, window up to 1180 wide | As hung, up to 2 x 2 | Everything |
| Narrow window | With a mouse, under 1024 | As today | Everything |
| Usual | The rest; larger tablets too, with 44 px targets | As slice 1 | Everything |

"By finger" is the browser's own answer for the main pointer. The phone is known by its **screen**, not its window: a reader with a narrow window or 400% zoom on a workstation loses nothing. Turning the device changes sizes only: never the series, slice, window, tool or open drawer.

## Screen
- **Identity line,** always on top, never scrolled or covered: back (44 x 44), name; "ID …", "Born …", age and sex; warnings; then "Not cleared for diagnostic use", on a phone with "· Look only". It wraps and is never cut. Menus, drawers, keyboard, Find and dialogs begin below it. This also mends today's More menu, at every width.
- **Dock,** one row, 68 px; 52 px with icons only where the window is under 480 high. Buttons at least 44 x 44.
  - Tablet: **Scroll**, Window, Measure, Region, Mark, Key image, Planes, 3D, Compare, More, Series, Findings. What does not fit folds into More from the right, as today; Series, Findings and More always stay.
  - Phone: Series, **Scroll**, Window, Findings, More. Find, look and settings go into More.
- **Drawers:** Series, the Findings card, and each dock menu. One at a time; opening one closes the other. They take space beside the image and never lie on it, except a dock menu, which the reader opens over it as today and which scrolls inside.

| Window | Identity line | Drawer | Image area, closed | Open |
| --- | --- | --- | --- | --- |
| 390 x 844 | about 84 | Below the image, full width, 55% of the height; drag its edge 30 to 70% | 390 x 692 | 390 x 311 |
| 844 x 390 | 44 | Right, 320 | 844 x 294 | 524 x 294 |
| 768 x 1024 | about 64 | Series left 168; card right 320 | 768 x 892 | 600 or 448 x 892 |
| 1024 x 768 | 44 | The same | 1024 x 656 | 856 or 704 x 656 |
| 820 x 1180 | about 64 | The same | 820 x 1048 | 652 or 500 x 1048 |
| 1180 x 820 | 44 | The same | 1180 x 708 | 1012 or 860 x 708 |

- **Closing a drawer:** its button again, the cross, Esc, or a swipe down on its edge on a phone. Choosing a series closes it on a phone, not on a tablet.
- **Rail:** 44 px wide to the finger in one and two columns, the track as now; the link button 44 x 44. From three columns the rail only shows the place: scroll on the image.
- **Safe edges:** the black ground goes under notch and home bar, controls and text do not. The page itself never scrolls or bounces.
- **Keyboard on screen:** line on top, text field above the keyboard, images shrink. Fields are 16 px, or the phone zooms the page and the name leaves the screen.
- **Worklist:** as built in slice 3; rows and buttons at least 44 px.

## Touch
| Finger | Does |
| --- | --- |
| One, drag | The tool in use. At the start that is **Scroll**: up and down, one image for every 8 px, the whole stack in no more than 1.5 pane heights. On a single image it moves the picture |
| Two | Spread to zoom, and move together to shift the picture, at once. Whatever one finger had begun is taken back |
| Three, drag | Scroll, as today |
| Tap | Makes the pane active; ends nothing |
| Double tap | One pane and back, as the double click |
| Long press, 500 ms, moved 10 px or less | Tool ring, as built. On a measurement its own menu |
| Window in the dock | One finger then changes the window. Presets: Window, preset: 2 taps |

- **No clash with the ring:** Scroll does not move the image within the first 10 px, and a finger that has moved 10 px can no longer open the ring. What was begun is taken back, as today. A second finger ends the wait for the ring.
- **The dock tells the truth:** the filled button is what one finger does. After a measurement the tool stays, as with the mouse; one tap on Scroll goes back.
- **Mouse or pen on a tablet:** same tool, wheel scrolls, right-click as on a workstation. A laptop with a touch screen counts as a mouse device and starts with W/L.
- **The browser's back swipe** from the edge can't be stopped everywhere. Drags that begin in the outer 16 px do nothing on the image. Text and key images stay on the device; findings are lost, as with the back button today.

## Phone: look only
- **Works:** scroll, zoom, shift, W/L and presets, series, findings (go to, show, hide), key images (go to), cine, Reset, rotate, flip, corner text, details of the patient.
- **Not offered:** measuring, regions, marks, flagging a key image, deleting, report text, review, saving, printing, planes, 3D, grids, Compare. In More and Find they are dimmed, not hidden; so are Length, Key image and Compare in the ring. Reason: "Look only on a phone. Use a tablet or a workstation."
- **Report tab:** the text to read, with its status, and "Look only on a phone. This report can't be changed here." A draft is on the device where it was written, and the phone does not claim to know of it: "No report in the archive or on this phone."
- **First image of a visit:** the line already says "· Look only". Pressing it says: "This phone view is for looking at images, not for reading them. Measuring and reporting are off." No window to dismiss.
- **One pane.** With a prior open, the current study is shown; another study comes from Series in 2 taps and carries its tag and gap.
- No setting turns this off until a radiologist has answered below.

## States
Opening, failed, missing images, empty and unsaved: the words of slice 1 and 2, in the same places; notices stand under the identity line and take space. A drawer without content says "No series in this study" or "No findings yet." Turned or resized while loading: loading goes on. Offline: today's words.
**Keyboard.** With one attached, all keys work; F6 goes line, drawer, panes, dock. Look only holds for keys too: K then says the reason.
**Looks.** Drawers are surface 1; on a phone a hairline on top. Line and ground are black in both looks. Pressed: surface 3. Nothing depends on hover.

## Build B, in commit order
1. Menus, Find and dialogs stay below the identity line at every size. Can ship alone.
2. Layout kinds, safe edges, 44 px targets, rail for the finger.
3. Drawers, also below the image on a phone.
4. Touch: Scroll first, two fingers, edges.
5. Phone: one pane, look only.

## Test cases B
B1 to B6 are the safety cases. "Each size" is the table above and 360 x 740, in both looks.
- B1. Each size, a 67-letter name, a 23-character ID and both warnings: name, ID, birth date, warnings, tag and label whole and uncovered with every menu, drawer, ring, dialog and Find open, and with the keyboard on screen.
- B2. Phone: every way to a measurement, flag, deletion, save or print (dock, ring, Find, keys, measurement menu, review) does nothing but say the reason. Nothing reaches the archive.
- B3. 390 wide in a mouse browser, and a workstation at 400% zoom: no look only, report can be written.
- B4. Turn the device while scrolling, while loading, with a drawer open, with text half typed: same patient, series, slice, window and text.
- B5. Long press with Scroll, W/L and Length in use: ring; slice and window unchanged, no finding. Slow start, then a drag: after 10 px no ring.
- B6. One finger down, second finger after 50, 200 and 450 ms: zoom only; slice and window as before, no ring, no finding.
- B7. By touch only on a tablet: scroll, zoom, shift, window, preset, series, measure, finding, report text, review.
- B8. 2000 slices and 12 slices: one drag reaches both ends; one slice at a time is possible.
- B9. Every target at least 44 x 44; none cut; no button needs hover.
- B10. 1 x 2 on a tablet with part A: words, tags and link buttons whole, at 768 and 1180.
- B11. A real iPhone, iPad and Android tablet before any claim that they work: edge swipe, notch, keyboard, pinch. The pretended ones do not show these.

# C. More than one monitor (23)

## What a browser knows
Without asking, every browser gives the size of its window and of **one** monitor. Chromium on an https address also says that there is more than one, without a question. Where the monitors lie needs the [Window Management](https://www.w3.org/TR/window-management/) permission, which is asked for, can be refused, and is Chromium only. This slice does not use it. Everything below works without it.

## One window over two equal monitors
- **When.** *Automatic:* the window is 1.9 to 2.1 times as wide as the monitor the browser reports. Settings, Viewing, "One window over two monitors": **Automatic**, **On**, **Off**. Hint: "Keeps images and menus off the join. For two equal monitors side by side." On is needed where the computer joins both into one wide screen, which looks like a single monitor. Also in Find.
- **The join is the middle of the window.** That is right when it fills both. If not, or with unequal monitors, we can't know; then Off is the honest choice.
- **Panes.** The same width is kept free left and right: the wider of the left column and the card. So the middle of the image area is the middle of the window, and panes stay equal. With 2 or 4 columns an edge lies on the join.
- **One pane,** also an enlarged one, takes the half it was in, at first the left one; the other half stays black. **Three columns** would have an image across the join: the grid picker and Find say "An image lies across the join", and it is the reader's choice.
- **Dock, dialogs, Find, review, messages** stand in the left half. Ring and menus keep to the half of the pane they were opened on. In focus view the identity line begins at the left and wraps before the join.

| 3840 x 1080, 1 x 2 | Left and right kept free | Each pane | Edge |
| --- | --- | --- | --- |
| Today | 264 and 0 | 1788 | 2052 |
| Wide strip, card closed | 264 | 1656 | 1920 |
| Wide strip, card open (320) | 320 | 1600 | 1920 |
| Narrow strip, card closed | 168 | 1752 | 1920 |

## Two windows
- **Opening one.** Ctrl and click, or Ctrl Enter, on the worklist, as today. New beside the open button in the preview: "Open in a new window". It opens a real window, to be dragged to the other monitor; we can't put it there. If the browser refuses: "The browser did not open a window. Allow pop-ups for this address."
- **Each window stands alone:** its own study as Current, its own name, ID, warnings, tags and label, tool, layout and scroll. They never scroll together. Strip, card, look and settings are taken up by a window when it opens; a change of look or settings reaches the other at once.
- **Whose report.** The Report tab begins with the name and ID it will be written for, in every window, always.
- This holds for windows of one browser and profile on one computer. A private window, another browser or another computer knows nothing of it; there the archive's "another report" note applies.

## One draft, two windows
**Different studies:** no study's draft or key images touch another's. Each study is kept under its own name in storage, and read again just before each change.

**The same study in both:** there is one draft. What is typed in one appears in the other at once, so there is normally nothing to settle. Each change carries a mark of the version it was made from. If that is not the version in storage, the change is **not** written over it: both texts are kept in storage, also if a window is closed.

| Case | Words | What follows |
| --- | --- | --- |
| Changed in the other window, nothing of its own here | Under the fields: "Changed in another window, 14:05." | The text here is now that text. The caret stays at its place |
| Changed in both from the same version (a window that slept, or both within a moment) | "This report was changed in two windows. Both texts are kept. Choose one before saving." Then "**In this window**" and "**In the other window, 14:05**", both texts in full | **Keep the text of this window**, **Take the other text**, **Put both together**. Save draft, Mark final and Print are off in both windows, with "Choose the text first." |
| One was chosen | "The other text was put aside." **Bring it back** | Same in both windows, until the study is closed in both |
| Put both together | none | This window's text first, then a line "From the other window:", then the other. Field by field; equal fields stand once |
| Saving runs in the other window | "Being saved in another window…" | All three off. After 60 s without an answer: "The other window did not finish saving. The archive may or may not have the report." Then on again |
| Saved in the other window | "Saved to the archive as preliminary, in another window." or "… as final (not signed), in another window." | Status as today. Typing on gives "Changed since the last save." |
| Text changed elsewhere while the review is open | Today's "The report changed while you were checking. Look again." | Nothing is sent |
| The study is open in another window | In the Report tab and the review: "This study is also open in another window. Findings drawn there are not in this report." | Does not block |
| Key image flagged in the other window | none | Appears here at once |
| Storage full or not allowed | "This text is kept in this window only. It is lost when the window closes." | Closing asks, as for findings |

- Findings are not shared between windows: they live in the window where they were drawn.
- While letters are being put together (Japanese, accents), text coming in waits until the word is done.
- **Keyboard:** the choice is a group of three buttons, focus on its heading when the reader comes to the tab; nothing is chosen by Enter alone. It is read out once.
- **Looks:** the notice has the warning mark and colour on surface 2; both texts on surface 1. At 288 px wide they stand one under the other; in the review side by side from 960.

## Build C, in commit order
1. **Drafts and key images by study, versions, following, conflict.** First, and as its own pull request before A if the owner agrees: text is being lost today. Old drafts are taken over once; a window still running the old version can't hurt the new drafts.
2. Saving seen by the other window; "also open in another window"; name on the Report tab.
3. "Open in a new window".
4. Panes, dock and dialogs beside the join; the setting.

## Test cases C
C1 to C6 are the safety cases.
- C1. Two windows, two patients: type in 1, then 2, then 1, in every order; close both, open both: each study has all its own text. The same for key images.
- C2. Two windows, one study: type in one; the other shows it. Type in both by turns, 50 changes: no word lost.
- C3. Hold back the news between windows, type in both: the conflict appears in both, both texts whole, also after closing both. Each of the three choices, and Bring it back. No save, draft or final, while it is open.
- C4. Mark final in both windows at once: one report in the archive. Close the saving window halfway: the other says so after 60 s.
- C5. Change the text in window 2 between opening the review and the press in window 1: nothing is sent.
- C6. Two windows, two patients: name, ID, tags, warnings, Report tab and label are each window's own, also after going back to the worklist and opening another study in one.
- C7. 3840 x 1080 and 5120 x 1440, 1 x 2, 2 x 2, 2 x 4, 4 x 4, mammogram; strip narrow and wide, card open and closed: a pane edge within 1 px of the middle, all panes equal, rails whole. No button, dialog, ring or menu across it.
- C8. One pane, enlarge and back, focus view: on one half. Three columns say so.
- C9. One 3840 monitor: nothing changes until the setting is On. Window resized from two monitors to one and back. 125% zoom.
- C10. Storage full, private window, pop-up refused: words as above.
- C11. Two real monitors, by hand, on Windows with a taskbar, before any claim that it works.

# For all parts
**Out of scope:** windows that work as one, or place themselves; a phone beside a workstation; linking zoom and window; turning or stretching a prior to fit; one draft on two computers (needs a server draft).

## Needs a radiologist (work goes on with the default given)
- Should panes scroll together by themselves when a study opens with its prior? Default: no, one key.
- Up to what angle are two planes the same, and is a match without turning good enough? Default: 10°, yes. At 10° a point 100 mm from the middle is 17 mm off the slice.
- May a study whose patient is not confirmed (a changed surname) be matched by hand? Default: no.
- Is a shared frame of reference to be trusted between two days? Default: yes, as the brief says.
- May a phone be used to read, or only to look? Default: look only. Should a phone show whole report text? Default: yes.
- Two panes on a tablet held upright: side by side or one above the other? Default: side by side, as on a workstation; "Stacked" is in Compare.
- Does one finger start with Scroll or with W/L? Default: Scroll.
- Should two windows with two patients warn of each other? Default: no; each names its own patient at all times.

## Built so far
**C1, drafts and key images by study.** As designed, with these differences: the two texts stand in the Report tab only, and the review says so with "Choose the text", which goes there; a text put aside stays until the report is saved. Added, as they lose text in the same way: unsaved text here is no longer replaced by another reader's later report, whatever its age; the Report tab names that report with "Show it", which puts the text here aside. That note now reads "The archive has another final report of this study, of 31 Dec 2026 14:05, that is not shown here.", on paper too.

The choice takes the place of the fields only when the keyboard has left the Report tab, or at "Choose the text", so that no letter goes astray; the keyboard goes on in Findings afterwards. What another window writes waits until 0.8 s after the last key. Whatever a choice, "Bring it back" or "Show it" is made of, every other text is put aside, also one that the reader did not see. A window reads storage again when it comes to the front, when a study opens and before anything is sent.

Open, minor: key images that the browser does not keep are not said to be (before this change too); text kept in one window only is asked about at closing only while its study is open; choosing a tab does not move the keyboard to the choice. Where another reader's clock is ahead, a report saved here is replaced on screen by theirs when the study is opened again. Both stay in the archive.

**A, current and prior, and scrolling together.** As designed, with these differences:
- The join waits 50 ms after a series is put in, and a jump that the engine let go of is asked for again after 0.5 s. Which images a pane shows is read from the images, not from the grid.
- Side or view must be the same for a mammogram or X-ray beside its prior; AP and PA count as one view.
- If the reader goes on to another layout while a prior is being opened, that layout stays and the prior is in the series list.
- "Waiting for its image" stands only where a pane is behind the other. If both are late, both show their earlier slices, which do lie together, and the words say that.
- Pressing a part of "Not in this report" is not built.
- "Matched: ..." and "Forget the match" stand in the menu only while a match is in force between the series shown. The numbers are those of that match; for another series of a matched scan it says "Matched: by hand".
- The prior that is hung is the newest one of a shared modality, open or not, by the same ranking as the series list.
- "Current beside prior" does not pair an X-ray with one whose file names another part of the body. The automatic arrangement of X-rays does not look at it yet, as before.
- Mammograms go to the CC or the MLO step, after the view in the active pane, if all four panes can be filled; else the view stands beside its partner.
- The images of a prior are checked once more when they arrive: a study that proves to be another patient's is not hung.

- A pane that is kept for a prior carries that study with it, into another layout too. How far a study has come is known in one place (`errors/studyLoad.ts`), whoever asked for it: the address, a press, the series list or "Retry" in the line above the panes. Whenever a study has come, one rule (`layout/keptPanes.ts`) fills its panes. While it comes, a pane says "Opening the prior…"; else "The prior could not be loaded. Try again." or "Part of the prior could not be loaded. Try again."; and "No matching series in prior" only if that study is open, whole, and has none. The same words stand in a pane that an arrangement left empty. If its images prove to be another patient's, the next prior is hung. A press asks for the rest of a prior that came in part, and waits for one that is already on its way.
- Of two slices that lie as near, one way the further counts and the other way the nearer, so that a pair half a step apart stays. Only at the first or last slice it can move by one, once.

For a radiologist: in one frame, at an angle near 10° and with series of very different length, the slices called together can lie up to 8 mm apart in the middle of the image (1,800 mm beside 150 mm at 9.9°; 3.4 mm at 6°). A late image could move the leading pane back one slice; reasoned, never provoked, and the words stay true.

Open, minor, for the designer: "Forget the match" on two of three panes keeps the other pairs of that press, matching two of them again does not; if pairs matched one by one disagree, all follow the pane that leads. two panes of one study of another patient follow each other when one is scrolled, and say "different patient" when the current study is. At 1280 px the dock covers 22 px of the Findings button; this was so before.
- "Prior · 5 mo earlier" is now in the tag of every pane, also outside this comparison.

## Gate records
**Gate 4, 2 Jan 2027. Commit 24f1c9b (C1). Decision: RETURN.** When the choice appeared while the reader typed, the rest of the words was lost and the letters ran as shortcuts (safety). Also: a window that missed the news could send old text; letters being put together were not stored; a failed take-over hid old drafts; a local key image from the other window was reported as not loadable.

**Gate 5, 2 Jan 2027. Commit 24f1c9b (C1). Decision: RETURN.** A text put aside was deleted when a later report arrived (high); the typing fault above; two windows could write to each other without end on a tie (low). All fixed in the next commit, with tests.

**Gate 4, 2 Jan 2027. Commit 5084b53 (C1). Decision: RETURN** (second). "Bring it back" during a second conflict deleted the other window's text; the keyboard fell through to the images at "Choose the text" and "Show it" (safety).

**Gate 5, 2 Jan 2027. Commit 5084b53 (C1). Decision: RETURN** (second). "Show it" deleted the other window's text where this window had missed the news. Fixed in the next commit at the root: putting aside is no longer left to the button.

**Gate 4, 2 Jan 2027. Commit f79eeb3 (C1). Decision: PASS** (third round). To do before merging: remove two stray test pictures from `o/`.

**Gate 5, 2 Jan 2027. Commit f79eeb3 (C1). Decision: APPROVE** (third round), if the GitHub checks are green.

Left open, and closed in the next part (step A1): a damaged or early-build draft kept its study from opening or from typing (tester); a text put aside could be dropped when a window that missed the news retyped the very same words (approver, in a simulation; now 0 losses in 200,000 runs); "Show it" has its own test with two windows; Tab and a held Enter at the choice.

Still open, minor:
- A save during a put-aside can ask for a choice that is not needed. After Esc closes the review the keyboard is on the page. Find, opened while another window is closing, closes with it.

**Gate 4, 2 Jan 2027. Commit 5f0f4ee (A). Decision: RETURN.** Two scans up to 10° apart left the slices just matched, by up to 11 mm, while the words said "from the slices you matched" (safety). "Forget the match" could leave a match in force for series out of sight (safety). Minor: a series hung while the prior was being opened was replaced; "Waiting for its image" on the wrong pane after a failed image; words not read aloud.

**Gate 5, 2 Jan 2027. Commit 5f0f4ee (A). Decision: RETURN.** The same fault of tilted matches (high); an older open prior was preferred to a newer one in the archive; the replaced series; readable text in a damaged draft could be dropped (low); body part of X-rays (low). All fixed in the next commit, with tests.

**Gate 4, 2 Jan 2027. Commit 439e5d0 (A). Decision: RETURN** (second). Correcting one pair's match moved a third study's match (safety); at an angle, another field of view left the matched slice (safety); a prior whose images name another patient than the archive's list was hung, tagged "Different patient" (safety, older); a mammogram or MR prior from the archive that cannot fill its step showed nothing (blocker). Minor: the pair crept at each change of the leading pane, wrong numbers in the menu, a draft without an impression, no prior found in a narrow window.

**Gate 5, 2 Jan 2027. Commit 439e5d0 (A). Decision: RETURN** (second). The menu could name another prior's slices; the body part was not looked at where an X-ray used its own step. All fixed in the next commit, with tests: matches are now kept pair by pair.

**Gate 5, 2 Jan 2027. Commit 7480b75 (A). Decision: APPROVE** (third round), if gate 4 passes and the GitHub checks are green. Low: a test that a late image can upset; a series of another plane hung from the planes view; a late image could move the leading pane back one slice (reasoned, not provoked, open).

**Gate 4, 2 Jan 2027. Commit 7480b75 (A). Decision: RETURN** (third). With an older prior open, the pane said "No matching series in prior" while the newest one was being opened, failed, or proved to be another patient's. Minor: a pair half a step apart crept. Fixed in the next commit, with tests. After three returns the owner is asked before a fourth round.

**Gate 5, 2 Jan 2027. Commit c4ffb53 (A and B1). Decision: APPROVE** (fourth round), if gate 4 passes, the GitHub checks are green and the record is corrected. Low: from the planes view a series of another plane was still hung; the end slice of a pair half a step apart.

**Gate 4, 2 Jan 2027. Commit c4ffb53 (A and B1). Decision: RETURN** (fourth). After a failed load, opening the prior from the series list left the pane with "No matching series in prior"; the same after choosing another layout while the prior was being opened (safety). Minor and older: preset names cut at 360 px, the measurement menu is not in the Tide style. The first is fixed in the next commit at its root, with tests.

**GitHub checks, 2 Jan 2027. Commit c4ffb53: FAILED**, four tests. Both gates had missed the first, because that test removes objects from the archive and is not run on the shared test server:
- A key image removed here came back from the archive when the study was opened again. Since the damaged drafts of step A1, the record of what the archive holds was written but never read. Fixed, with a test that does not touch the archive.
- On a slow computer, Find could drop the first letters typed, and Enter then ran another tool (1 of 14 tries in a slowed browser, 0 of 14 after the fix).
- Two new tests were wrong: one named a date that moves with the day, one read the image number before it had settled.

**Gate 4, 2 Jan 2027. Commit 378373d (A and B1). Decision: RETURN** (fifth, allowed by the owner). With the prior in the address: one that came in part read as "No matching series in prior" (safety); after "Retry" in the line above the panes the prior was open while its pane said that it could not be loaded (blocker).

**Gate 5, 2 Jan 2027. Commit 378373d (A and B1). Decision: RETURN** (fifth). The same two faults, one cause: only studies asked for by a press or the series list were known to have failed. Low: an old failure could outlive its study; a press before the panes were there ended in "A step did not finish"; the record here claimed more than was so. All fixed in the next commit, with tests. Found while fixing: after a second failure a study in part was said to be missing as a whole.
