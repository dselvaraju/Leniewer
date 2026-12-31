import { expect, Locator, Page } from '@playwright/test';
import { DOCK_GROUPS } from '../../extensions/leniewer-core/src/toolbar/toolbarButtons';

/** The dock as a reader uses it: press the group, then the tool in its menu. */
const groupOf = (id: string) => DOCK_GROUPS.find(g => g.tools.includes(id))!;
const groupButton = (page: Page, id: string) => page.locator(`[data-cy="${groupOf(id).direct ? id : `lw-dock-${groupOf(id).id}`}"]`);

/** A tool, in the open menu of its group. */
export async function dockTool(page: Page, id: string): Promise<Locator> {
  const group = groupOf(id);
  if (group.direct) return page.locator(`[data-cy="${id}"]`);
  const menu = page.locator(`[data-cy=lw-dock-menu-${group.id}]`);
  if (!(await menu.count())) await groupButton(page, id).click();
  return menu.locator(`[data-cy="${id}"]`);
}

export async function pick(page: Page, id: string) {
  await (await dockTool(page, id)).click();
}

/** Whether a tool is on, and why it is off. Leaves no menu open. */
export async function toolState(page: Page, id: string): Promise<{ on: boolean; off: string | null }> {
  const tool = await dockTool(page, id);
  const state = { on: (await tool.getAttribute('data-active')) === 'true', off: (await tool.getAttribute('aria-disabled')) === 'true' ? ((await tool.getAttribute('title')) ?? (await tool.getAttribute('aria-description')) ?? '') : null };
  if (!groupOf(id).direct) await page.keyboard.press('Escape');
  return state;
}

/** Panes as rows by columns, such as '1x2'. */
export async function setLayout(page: Page, size: string) {
  await page.locator('[data-cy=lw-dock-compare]').click();
  await page.locator(`[data-cy=lw-grid-${size}]`).click();
}

/** The list of all tools: a right-click opens the ring, and a click without moving the list. */
export async function openAllTools(page: Page, x: number, y: number) {
  await page.mouse.click(x, y, { button: 'right' });
  await expect(page.locator('[data-cy=lw-tool-ring]')).toBeVisible();
  await page.mouse.click(x, y);
}

/** Opens the card beside the images on one of its tabs. */
export async function openCard(page: Page, tab: 'findings' | 'keyImages' | 'report') {
  const card = page.locator('[data-cy=lw-inspector]');
  if (!(await card.count())) await page.locator('[data-cy=lw-findings-pill]').click();
  await card.locator(`[data-cy=${tab === 'findings' ? 'lw-tab-findings' : `${tab}-btn`}]`).click();
}
