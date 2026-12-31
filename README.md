# Leniewer

A web DICOM viewer, being developed toward diagnostic use, built on [OHIF v3](https://github.com/OHIF/Viewers) and
[Cornerstone3D](https://github.com/cornerstonejs/cornerstone3D), aiming at feature parity with
MedDream, Agfa XERO and Fujifilm Synapse, then pulling ahead on speed, 3D, AI and collaboration.
It is not cleared for diagnostic use.

The product plan (competitor matrix, architecture, performance targets, roadmap) lives in the
project doc: *Cornerstone3D DICOM Viewer: Competitive Plan*.

![Reading view: current vs prior](docs/images/reading-current-vs-prior.png)

**Product rule:** Leniewer must never look like OHIF. OHIF is the engine underneath; every screen
uses Leniewer's own layout, theme and branding (see `CLAUDE.md`).

Leniewer has two looks, switched in one press and remembered on the workstation. **Tide** is the
default: charcoal reading panels, a teal worklist and one mint accent. **Studio** is its light version
for bright offices. Images, and the ground around the panels, are black in both. Type is Manrope (Tide)
and Onest (Studio), with Atkinson Hyperlegible Next for IDs, corner text and values because its 0 and O,
1, l and I differ; all three are bundled under the SIL Open Font License, and nothing is fetched from
outside. A scan line stands in for spinners. Tokens, icons and components live in
`extensions/leniewer-core/src/ui`; the measured contrast of every colour is in
[the feature's design](docs/features/focus-reading-screen.md#tokens).

The reading screen has one left column (who is on screen, the films, the "not cleared" label) and one
dock of tools below the images; no panel lies over the anatomy. **S** narrows or widens the films, **P**
opens and closes the card with findings, key images and report, **F** is the focus view, and **F6** moves
between the parts.
Windows narrower than 1024 px keep the patient on one line and open films and findings from the dock.

`pnpm check:no-ohif` (in CI) fails on any import of the engine's UI components in Leniewer code, and
`tests/e2e/no-ohif.spec.ts` checks every main screen for OHIF's name, cyan, icons and identity.

## How the repo is laid out

```
ohif/                      OHIF Viewers, git submodule pinned to v3.13.16 (do not edit)
extensions/leniewer-core/  our extension: hanging protocols, perf telemetry, commands
modes/leniewer-reading/    our reading mode (route /reading), extends OHIF longitudinal
config/leniewer.js         app config: local Orthanc through the dev proxy at /pacs
docker/                    Orthanc with DICOMweb for development
scripts/link-ohif.mjs      links our packages into the OHIF workspace and pluginConfig
tests/perf/                Playwright performance smoke tests with budgets
tests/fixtures/            synthetic CT, MG, CR and MR generators (no real patient data)
samples/                   manifest, sources and licences of public de-identified sample studies
```

All Leniewer code lives outside `ohif/`. `scripts/link-ohif.mjs` symlinks our packages into
the OHIF pnpm workspace, registers them in `pluginConfig.json` and copies our configs. Those
changes stay local to the submodule checkout and are never committed upstream, so upgrading
OHIF is a submodule bump plus re-running the link script.

## Getting started

Requires Node 24+, pnpm 12+, Docker and Python 3 (for fixtures).

```bash
git clone --recurse-submodules https://github.com/dselvaraju/Leniewer.git
cd Leniewer
pnpm run setup          # init submodule, link our packages, install OHIF deps
pnpm orthanc:up         # Orthanc on :8042 with DICOMweb at /dicom-web

pip install pydicom numpy
python3 tests/fixtures/generate_ct.py fixtures-out     # prints current/prior StudyInstanceUIDs
pnpm data:load fixtures-out
python3 tests/fixtures/generate_hanging.py fixtures-hp  # mammography, chest X-ray, MR (hanging protocols)
pnpm data:load fixtures-hp
python3 tests/fixtures/generate_findings.py fixtures-findings  # images that each tell which one they are
pnpm data:load fixtures-findings
python3 tests/fixtures/generate_nonimage.py fixtures-nonimage  # ECG, PDF, video, unsupported objects (needs ffmpeg)
pnpm data:load fixtures-nonimage

pnpm dev                # http://localhost:3000
```

### Real sample studies

Besides the synthetic fixtures, you can load real, publicly released and de-identified studies
from The Cancer Imaging Archive: a lung cancer patient with a chest X-ray, a contrast chest CT and two PET/CTs
(current and prior), a chest DX, a brain MR, a mammogram and a chest ultrasound. All are CC BY licensed;
sources, licences and required citations are in [`samples/README.md`](samples/README.md). They are
downloaded on demand (about 400 MB, cached in `samples-cache/`), never committed:

```bash
pnpm samples:load       # fetch from the NCI Imaging Data Commons bucket, then load into Orthanc
```

### Opening your own files

**Open local files** in the worklist header (or dropping files or folders anywhere on the
worklist, or the `/local` page) reads DICOM files in the browser and opens them in the Reading
view. Nothing is uploaded, and the files are gone when the tab closes.

Open a study from the study list and pick **Leniewer Reading**, or go straight to
`http://localhost:3000/reading?StudyInstanceUIDs=<current>,<prior>` to get current and prior side
by side.

## Performance tests

The core extension records timings on `window.__LENIEWER_PERF__` (`firstImageMs`, `imagesLoaded`,
`lastImageLoadedMs`) and as `performance.mark`s visible in DevTools.

```bash
LENIEWER_CURRENT_STUDY=<uid> LENIEWER_PRIOR_STUDY=<uid> LENIEWER_EXPECTED_IMAGES=400 \
CHROME_PATH=/usr/bin/google-chrome pnpm test:perf
```

Measure against the production build, as CI does: `pnpm build && pnpm serve` serves
`ohif/platform/app/dist` on port 3000 and proxies `/pacs/*` to Orthanc. Numbers from `pnpm dev` include
on-demand compilation and are not comparable.

Budgets are in `tests/perf/budgets.ts` (first image 1.5 s, full CT load 6 s) and can be
overridden with `BUDGET_*` env vars. CI runs on software WebGL with looser ceilings.

## End-to-end fixtures

`pnpm test:e2e` skips the flows whose studies are not named in the environment. The patient matching flows
([rule](docs/features/patient-match-and-order.md)) use:

| Variable | Fixture |
| --- | --- |
| `LENIEWER_MATCH_STUDIES` | `generate_ct.py OUT_DIR --match-pairs`, the text after `match=`: `row:reading,other` for each pair, joined by `/` |
| `LENIEWER_CR_OTHER_STUDY` | `generate_hanging.py OUT_DIR`, the text after `cr_other=`: an MR of the chest X-ray patient |

The CI workflow (`.github/workflows/ci.yml`) shows how each of the other studies is made and loaded.

## Hosted demo

Every push to `main` publishes a demo to GitHub Pages at
**https://dselvaraju.github.io/Leniewer/** (workflow `.github/workflows/demo.yml`, branch
`gh-pages`). It is the production viewer with a static, read-only DICOMweb export of freshly
generated synthetic studies plus the public de-identified samples (PET/CTs trimmed to a chest
slab), so it needs no server. Visitors can also open their own files locally. Never publish any
other patient data.

One-time setup: in the repo's Settings → Pages, set the source to "Deploy from a branch",
branch `gh-pages`, folder `/ (root)`. Share the root link; GitHub Pages answers deep links such
as `/Leniewer/reading?...` with HTTP 404 plus the app (the SPA fallback), so link checkers and
chat previews may call them broken even though they open fine in a browser.

```bash
LENIEWER_DEMO_BASE=/Leniewer/ scripts/build-demo.sh   # writes demo-dist/
```

`scripts/export-static-dicomweb.py` writes the DICOMweb tree, and `config/demo/overrides.js` is
appended to `config/leniewer.js` so the demo keeps the product config and its regulatory notice.

## Upgrading OHIF

```bash
cd ohif && git fetch --depth 1 origin tag vX.Y.Z && git checkout vX.Y.Z && cd ..
node scripts/link-ohif.mjs && pnpm -C ohif install --no-frozen-lockfile
pnpm build && pnpm test:perf
```

## Status

Phase 1. Not a medical device and not cleared for diagnostic use; the reading screen always says
so, at every size and in focus view, until a clearance is granted.
