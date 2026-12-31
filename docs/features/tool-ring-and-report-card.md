# Tool ring and report card

Gate 2 design for slice 2 of the [Focus reading screen](focus-reading-screen.md): criteria 13 to 15 under "Must do". Its must-keep table, "Must never do" list, tokens and type apply here. No mockup has been made. "Today" means main at 9be18bc, read in the code, not run.

## Found in today's code, to fix first
These would make the new screens say something untrue. Step 1 fixes them.
- **Region values are not as drawn.** The image shows area, mean, max, min and deviation. The list, the saved report and the print show area and max only.
- **"Saved" can be out of date.** The report's status follows the text only. Move a measurement after saving and it still says "Saved to the archive as final (not signed)."
- **Text typed while a save is running** is recorded as saved (`reportStore.markSaved`). **A finding whose study is not known** counts as current (`findings.ts`).
- **Findings drop out of a report without a word:** hidden ones, ones drawn on a plane, ones with no value, ones whose image details are missing.
- **Saving a reopened report drops its measurements.** They are not read back from the archive, so the new version leaves them out.

## Tool ring (13)
- **Where:** right-click, the menu key or Shift F10, or a long press on an image. It replaces the first screen of today's right-click list. The list itself stays, one press further.
- **Shape.** 232 px across. A 64 px round button in the centre says "All tools". Around it are six places of 64 x 64, icon 20 px over a 12 px name, their middles 80 px from the centre. The first place is at the top, the rest go clockwise: Length, W/L, Zoom, Key image, Compare, Undo. The ring is solid surface 2 with a hairline edge and the menu shadow, so it reads on white and on black anatomy. Each place owns its whole sixth of the ring, so aim matters less.
- **Place.** Centred on the pointer. Near an edge it moves in, 8 px clear of the edge of the image area, so it never lies on the capsule, strip, card, dock or label. It may reach over the next pane; it acts on the pane that was clicked, which becomes the active one. If the image area is under 248 px either way, today's list opens instead.

| Action | Result |
| --- | --- |
| Right-click, moved 4 px or less | Ring, once the button is up |
| Right-drag | Zoom, as today, however slowly it starts. There is no hold-to-open with the mouse: it would take away a slow zoom |
| Then a click without moving, or a second right-click | All tools, at the same spot, also when the ring had to move in from an edge |
| Right-click on a measurement, or long press on one | Its own menu (delete, label), as today |
| Click on a place | Runs it and closes. Tools are taken up exactly as from the dock |
| Click outside, Esc, wheel, window or layout change, another study | Closes and does nothing else. That click does not draw or scroll |
| Menu key or Shift F10, keyboard on the images | Ring in the middle of the active pane, first place focused. Elsewhere the keys do what they did |
| Long press: 500 ms, moved 10 px or less, one finger or pen | Ring. Lift, then tap; or slide to a place and lift. Lifting in the centre leaves it open. A second finger cancels |

- **A long press leaves no trace.** The tool in use has already begun at first touch, so what it began is cancelled: no stray measurement, no window change, no undo step.
- **Compare** opens the dock's Compare menu where the ring was: same entries, same words. In slice 4 this place becomes current beside prior.
- **Panes without an image.** ECG or message: ring opens, Compare works, the rest is dimmed. Empty pane: the same. PDF and video keep the browser's own menu.
- **States of a place.** Rest. Pointed at or focused: surface 3; focus adds the 2 px accent ring. In use, or image flagged: filled accent, as in the dock. Dimmed: 45%, as in the dock, still focusable. Pointing at, focusing or tapping a dimmed place shows its reason at once, at full strength, in a line under the ring (above it if there is no room). Pressing it does nothing and leaves the ring open.

| Reason | When |
| --- | --- |
| Works on images only; Open an image first | ECG or message; empty pane |
| Works on original images, not on planes | Key image on MPR, MIP or 3D |
| Nothing to undo | No step in this study. Steps of the last study are cleared when another opens |
| The tool's own reason, else "Not available here" | Any other tool the engine has off |

- **Keyboard and screen reader.** Right and Down go clockwise, Left and Up go back; the centre comes after the sixth place. Home, End, Enter, Space, Esc. Opened by pointer, no place is chosen until the pointer moves or an arrow is pressed, so a stray Enter runs nothing. Focus really moves, and returns to the images on closing. It is a menu named "Tool ring"; a dimmed place reads its reason. "All tools" gets the same: today its focus is only painted, and a screen reader hears nothing. No other key reaches the image while either is open.
- **Settings, Viewing, "Tool ring".** Six choices named by place: Top, Upper right, Lower right, Bottom, Lower left, Upper left. Each lists every dock tool and Compare. Choosing a tool that has a place already swaps the two. Hint: "Right-click an image to open it." An unknown saved name falls back to the usual one. Settings' own reset brings back the six.
- **Motion.** 140 ms, fade and 92% to 100%. It can be pressed from the first frame. With reduced motion it just appears.

| Presses, from the image | Today | Ring |
| --- | --- | --- |
| Length, W/L, Zoom, Undo | 2, at a different distance each | 2, always 80 px, always the same direction |
| Key image | 1 (K, or the dock); not in the list | 2 (K and the dock stay) |
| Preset or another tool | 2 | 3. Keys 1 to 4 and the dock are unchanged |

MedDream's quick menu is also right-click and user-chosen. Its presses were not measured.

## "Add to Findings": put aside
A drawn measurement or arrow is a finding at once; there is nothing to add. So no such button.
A finding **without a measurement** already has a way: Mark, Arrow, type the words. It has an image, a number and a picture. A finding with no image needs a new kind of object in the store and the saved report. The report text serves until then. **Taking over values from another system's report** was removed on 29 December because it changed values. It is not in 13 to 15 and needs its own brief.

## Finding rows (14)
- **Row.** At least 72 px. Left: picture, 56 x 56 on black. Right, three lines: label or tool name; value and unit; "Length, image 45". Hide and Delete as today, over the right end, so that the text does not jump. In a study that is not the current one, the relation tag is on every row as well as in the heading, so a row scrolled away from its heading still says "Prior". Two names for one tool become one ("Long/short axis").
- **Values** are the lines the tool draws on the image, all of them, from the same function: row, report, print and image cannot differ. While a line is being drawn the row follows. An arrow has words and no value: the words stand once.
- **The picture.**
  - Found by series, image UID and frame, as key images are (`placeOf`), never by position in a list. The number in the row comes from the same UID and frame.
  - Drawn in the browser as film strip and print draw theirs. The image is normally still in memory; if not, it is asked for behind all pane images.
  - Whole, not cropped, in the image's own window as filed, not turned, flipped or tinted. It may look different from the pane; the tooltip says "Shown in the image's own window".
  - A yellow ring, 12 px with a dark edge, marks the middle of the finding. Place unknown: no mark, never a guess.
  - Kept in memory only, under study, image UID and frame. Emptied when the study closes. A late answer is dropped unless the row still stands for that UID and frame. Files of this device are checked against the UID first, because their ids start again at each visit.

| State | Picture | Words |
| --- | --- | --- |
| Waiting | Black, scan line | none |
| Failed, or no answer in 10 s | Black, warning mark | "Image not loaded"; pressing the picture tries again. The value stays |
| Drawn on a plane | Plane icon | "Drawn on a plane, no stored image", no image number |
| Hidden finding | At 55%, as today | "Hidden, not in the report" |

- **Pressing a row** goes to its image, as today. **Many rows:** only rows on screen and one screen below ask for a picture, two at a time, after the first image is up. Sixty findings scroll without a wait; headings stay at the top of the list.
- **Prior findings** stand under their relation and date, after Current. They are never counted as part of this report. If the current study did not load, nothing is headed Current.

## Report tab
Text fields, measurement list, notes and status words stay. Print, Save draft and Mark final leave the foot, and one main button, **Review and finish**, takes their place, so nothing goes out unseen. In Find, "Save report draft", "Mark report final" and "Print report" open the review with that button focused, and "Review and finish report" is new. It appears under Keyboard shortcuts with no key set. A draft costs one press more than today; the text itself is always kept on the workstation.

## Review and finish (15)
A kit dialog, to the right of the capsule and under the identity line, as all dialogs. Capsule, warnings and label stay lit and uncovered. Top and foot stay put, the middle scrolls.

1. **Whose report.** Name, "ID …", "Born …", age and sex; then study, date and time, accession. These are the details that will be written, not those of the active pane. Missing ones read "No name", "No ID", "No birth date". They wrap and are never cut.
2. **What to look at.** The lines of the table below that apply, blocking ones first. None: the block is absent, with no "all good".
3. **Text.** Findings and Impression in full, to read. **Edit** goes back to that field.
4. **Findings (3)** and **Key images (2)**, with picture, words, value and image number. Pressing one closes the review and goes to the image. Then "Not in this report:" with number and reason, for example "2 on the prior of 12 Mar 2026, 1 hidden".
5. **Foot.** Status, "Final means complete. It is not signed.", then **Print**, **Save draft**, **Mark final**, in that order; only the last is filled.

| Window | Layout |
| --- | --- |
| 1920 | 1120 wide. Text left, findings and key images right (360) |
| 1280 | 960 wide. Same, right column 340 |
| 1024 | 760 wide. One column: 1, 2, 3, 4. Foot in one row |
| 390 | Full width less 8 px each side, all the height under the identity line. One column. Foot: words, then Print and Save draft side by side, Mark final under them, 44 px high |

If 1 and 2 would take more than a third of the height, 2 scrolls with the middle, and a blocking line is repeated in the foot.

| Case | Blocks (Save draft, Mark final, Print) | Words |
| --- | --- | --- |
| The reported study is not open | All three | "The study of this report is not open." |
| Two people in the reported study | Save draft, Mark final | Today's text (`refusedText`). Print stays, with today's warning on paper |
| No text at all; only one of the two | Save draft, Mark final; none | "Write findings or an impression first."; "Impression is empty." or "Findings text is empty." |
| Patient details differ, or series not checked | None | Today's words. Today's question still comes at the press, over the review; "Do not save" returns to it |
| Also open: another patient's study, or one not confirmed | None | "Multiple patients: the study of 3 Feb 2026 is another patient's." or "Patient not confirmed: the study of 3 Feb 2026." Then "Nothing of it is in this report." |
| Saved report has findings that are not open now | None | "The saved report has 3 findings that are not open here. Saving again leaves them out." The lines are listed |
| The same for its key images | None | Counted with the findings. A print carries the saved lines under "In the saved report", names what is missing, and is headed "Not the complete final report" |
| Saved report still loading or not loaded | None | "The saved report was not read here ..." in the review and on paper; the paper is not headed final |
| Any series still loading or not loaded | None | Today's words, then "A saved report may be missing.", also on paper |
| The archive has a newer report, and text here is unsaved | None | "The archive has a newer final report of this study, of 31 Dec 2026 14:05. It is not shown, as there is unsaved text on this workstation. Saving adds a second report beside it." Also on paper |
| Key images not saved | None | "2 key images are named in this report but not saved to the archive as key images." **Save key images**, for this study only |
| Already final, nothing changed | Save draft, Mark final | "Saved to the archive as final (not signed). Nothing has changed since." |
| Already final, then changed | Save draft only | "This report was marked final. Mark final saves a new final version; the earlier one stays in the archive." |
| Archive takes no reports | Save draft and Mark final are not offered | "Kept on this workstation. This archive does not accept reports." Print becomes the main button |

- **After each press.** Said in the foot and to screen readers; the review stays open.
  - Running: "Saving…" or "Preparing…" on the button, all three off.
  - Save draft: "Saved to the archive as preliminary." Mark final: "Saved to the archive as final (not signed).", and **Back to the worklist** appears. Opening the next study by itself is out of scope.
  - Failed: "Not saved: {reason}. Your text is still on this workstation." No answer: "The archive did not confirm it. It may or may not have the report. Your text is still on this workstation." The status does not change; the buttons come back.
  - Print: "The print window was opened." We cannot know whether it was printed.
- **What you see is what is sent.** The review holds the study, details, text, values and key images it shows. If any of them changed at the moment of the press, nothing is sent: "The report changed while you were checking. Look again." The study is fixed when the review opens, never read again from the address. Another study opening closes the review.
- **Double press.** Focus starts on the heading, so Enter saves nothing. The three buttons take no press for 400 ms after the review opens, and never the second half of a double-click. One save runs at a time for a study, wherever it was started. Esc, the cross or a click outside closes the review, but not while it is saving.
- **Leaving.** Text and key images stay on the workstation; findings are lost. So Worklist (button, Find, review) asks only if a report was begun here and findings are not in a saved one: "Leave this study? 3 findings are not in a saved report and will be lost. Text and key images stay on this workstation." **Stay** (focused), **Leave**. Closing the tab shows the browser's own question in the same case. The browser's Back button can't be stopped and does not ask.
- **Both looks.** Tide: surface 1 behind, surface 2 items. Studio: the light set. Pictures stand on black in both. Blocking lines carry the warning mark and colour, others an info mark: never colour alone.

## Build, in commit order
Each step builds and passes alone. Moved controls keep their `data-cy` names.
1. **True values and status.** Values from the tool's own lines; relation "unknown"; one function that says what is in a report and what is left out, used by save, print and review; status follows findings and key images (a missing line counts only in the visit that saved it); a save records what was sent; one save at a time.
2. **Finding pictures and rows.** Picture store, row, prior tags.
3. **Tool ring.** `ViewportMenu` becomes the All tools list; ring, menu key, long press; Compare's entries shared with the dock; undo cleared between studies; Settings.
4. **Review and finish.** Dialog beside `ViewportMenu` in the layout; new foot of the Report tab; Find entries; key images saved for one study.
5. **Leaving question.**

## Test cases
T1 to T9 are the safety cases, T10 to T14 the ring, T15 to T17 the card and review.
- T1. Open A, draw, write, open the review, go to B. No name, text, value, picture or key image of A is on screen, and the review is closed. Hold A's picture answer until B is open: it appears nowhere. The same with two local folders.
- T2. Start a save on A with a slow archive and go to B at once. The report is stored under A; B's status is unchanged.
- T3. Current and prior open, active pane on the prior, findings on both. Review names the current study; the stored report has only its findings; the prior's are under "Not in this report".
- T4. With another patient's study active: capsule, review and stored report all name the current patient. With two people in one study, nothing can be stored.
- T5. For every tool, the text on the image equals row, review, stored report and print, units included. Move a handle: all follow, and the status is no longer "Saved".
- T6. Two findings on images 10 and 90, and on frames 1 and 46 of one file: picture, number and target of the press agree. The mark is on the finding on an image with a marker in one corner, also with the pane flipped.
- T7. Type while a save is running: afterwards "Changed since the last save." Change a value, or let a series with other patient details arrive, between opening the review and the press: nothing is sent.
- T8. Double-click Review and finish; press Mark final twice; press Enter twice: at most one report in the archive, and none from the first.
- T9. Archive answers 500, 409, nothing for 30 s, or goes offline: words as above, status unchanged, text kept. Reopen a report saved with findings: the loss is said before saving again.
- T10. Right-click within 5 px of all four edges and corners, at 1x1 and 4x4, at 390, 1024, 1280 and 1920: the ring is whole and off the capsule and label. Click without moving opens All tools.
- T11. Right-drag zooms after a pause of 0, 0.5 and 2 s; no ring. Two fast right-clicks run no tool.
- T12. Keyboard only: each of the six, All tools, Esc; focus returns to the images. A screen reader says name, state and reason.
- T13. Long press with Length and with W/L in use: ring, no new finding, same window. Slide and lift runs the place.
- T14. Each dimmed reason appears. Undo is dimmed just after another study opens. The six can be changed, swapped and reset, and survive a reload; the list keeps every item of today.
- T15. Sixty findings: at most two pictures asked for at once, `pnpm test:perf` in budget.
- T16. Every row of the "Case" table, in both looks, at 390, 1024, 1280 and 1920: name, ID and birth date whole, label uncovered, no button cut.
- T17. Archive without reports: said on the tab and in the review; only Print. Print names the patient and the label. Leaving asks only as described.

Data: `chest-ct`, `petct-*`, `breast-mg`, `--match-pairs`, and still to be made: a study with 60 findings, a multi-frame file, and an image with a corner marker.

## Needs a radiologist (work goes on with the default given)
- Are Length, W/L, Zoom, Key image, Compare and Undo right for CT, X-ray and mammography? Default: one set for all.
- A preset by right-click takes one press more. Acceptable? Default: yes, keys 1 to 4 stay.
- Picture in the image's own window, or in the window the finding was drawn in? Default: its own, as in strip and print.
- May a draft go to the archive without the review? Default: no. May a final report have an empty impression? Default: yes, with a warning.
- After final, may only a new final follow, and must it be marked as an addendum? Default: a new final, without that mark.
- Should another patient's open study block saving? Default: it warns, as nothing of it is sent. Hidden findings stay out, as today, but it is said.
- Should leaving always ask when findings are lost? Default: only once a report was begun.

## Gate records
**Gate 4, 31 Dec 2026. Commit 6c57d5b. Decision: PASS.** Two should-fixes: one image had two numbers in the review; lost key images of a reopened report were not named. Both fixed in the next commit.

**Gate 5, 31 Dec 2026. Commit 6c57d5b. Decision: RETURN.** A reopened report printed as final without its measurements and without a word (major); a saved report whose content was not read was treated as complete; leaving with only hidden, prior or plane findings asked nothing; "Save key images" could end without a word. All fixed in the next commit.

**Gate 4, 31 Dec 2026. Commit fdea23f. Decision: PASS.** Two should-fixes that were there before: another reader's newer report was not named where text here was unsaved; a report that failed to load was not named on paper. Both fixed in the next commit.

**Gate 5, 31 Dec 2026. Commit fdea23f. Decision: RETURN** (second). A key image flagged here whose image did not come was neither printed nor named, under "Final" (major); a report that arrived while a print was prepared mixed two moments on paper (medium). Both fixed in the next commit, with `tests/e2e/saved-report.spec.ts`.

**Gate 4, 31 Dec 2026. Commit 408551f. Decision: PASS.** One should-fix, listed below.

**Gate 5, 31 Dec 2026. Commit 408551f. Decision: APPROVE,** with green CI on that commit as the condition.

**Clinical lead, 31 Dec 2026. Commit 408551f. Decision: ACCEPT.** Criteria 13, 14 and 15 are met. The questions for a radiologist stay open.

To do next, none blocking:
- After a press on a finding its pane shows the image but is not made active, so K may flag the other study's image (do first).
- The newer-report note can stay after a save when the other reader's clock is ahead, or after the text is put back, and then gives a wrong reason. Paper gives that report's date without the time.
- Key images on a prior are left out of the report, but "Not in this report" counts only findings; paper does not name a key image whose image did not come where the saved report lacks it too.
- "but not one whose image is not loaded" can be misread. The printed date uses the browser's format.

Open, minor, accepted:
- A drag in a pane that is not active only activates it (before this feature).
- A whole line that is moved without a change of its value leaves the status as saved.
- The third number of Probe on fused PET/CT is not the image number.
- Two tabs of one study do not know of each other (before this feature).
- A file without an image number: the review names its series only for a finding, and its place for a key image, as the stored report does.
