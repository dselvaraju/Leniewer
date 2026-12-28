# Leniewer agent notes

- Never edit files under `ohif/` (pinned OHIF submodule). Put code in `extensions/` or `modes/`
  and wire it in through `scripts/link-ohif.mjs`.
- Node 24+ and pnpm 12+ are required (OHIF v3.13 engines).
- Verify changes with `pnpm build` and, when rendering or loading changes, `pnpm test:perf`
  against the synthetic fixtures (see README).
- Never commit real patient data. Use `tests/fixtures/generate_ct.py`, or the public de-identified
  samples in `samples/manifest.json` (fetched at runtime, never committed; see `samples/README.md`).
- Features go through the five roles in `.claude/agents/`, in the order set out in
  `docs/PROCESS.md`. Whoever builds a feature never tests or approves it.

## Product rule: Leniewer must never look like OHIF

Leniewer is a professional clinical viewer competing with MedDream, Agfa and Fujifilm. OHIF is an
engine underneath, never the product the user sees.

- No OHIF names, logos, colours, dialogs or default layouts in any user-facing screen.
- Every screen uses the Leniewer layout (`extensions/leniewer-core/src/layout`) and the Tide UI kit
  (`extensions/leniewer-core/src/ui`: tokens, themes, icons, components, scan-line loading). Never
  import `@ohif/ui-next` or `@ohif/ui` in Leniewer code; `pnpm check:no-ohif` enforces it. New
  screens follow the same patterns: identity always visible, the Tide theme (charcoal reading panels, teal worklist, one
  mint accent) with Studio as its light version, nothing over the image, keyboard-first.
- Features, workflows, intuitiveness and access are benchmarked against cleared commercial
  viewers, not against OHIF's defaults.
- Never claim FDA clearance or CE marking until it is granted. The "Not cleared for diagnostic use"
  label stays on every screen until then.
