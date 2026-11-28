/**
 * Performance budgets from the plan ("Performance targets"). CI runs on
 * software WebGL against a local Orthanc, so budgets here are a ceiling to
 * catch regressions; GPU workstation targets are tighter.
 */
export const budgets = {
  // First image on screen for a CT study, from mode enter
  ctFirstImageMs: Number(process.env.BUDGET_CT_FIRST_IMAGE_MS ?? 1500),
  // Every slice of the current + prior CT decoded and cached
  ctFullLoadMs: Number(process.env.BUDGET_CT_FULL_LOAD_MS ?? 6000),
};
