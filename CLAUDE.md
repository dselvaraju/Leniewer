# Leniewer agent notes

- Never edit files under `ohif/` (pinned OHIF submodule). Put code in `extensions/` or `modes/`
  and wire it in through `scripts/link-ohif.mjs`.
- Node 24+ and pnpm 12+ are required (OHIF v3.13 engines).
- Verify changes with `pnpm build` and, when rendering or loading changes, `pnpm test:perf`
  against the synthetic fixtures (see README).
- Never commit real patient data. Use `tests/fixtures/generate_ct.py`.
