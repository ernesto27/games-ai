import { expect, test } from '@playwright/test';
import { startMatch } from './kickoff.js';

test('only regular Shoot is offered alongside the pass and dribble techniques', async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/?scene=player&kit=river');
  await startMatch(page);
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  await page.keyboard.press('c');
  const menu = page.getByRole('dialog');
  await expect(menu.getByRole('button', { name: /Comet Drive|Twin Arc/ })).toHaveCount(0);
  await expect(menu.getByRole('button', { name: /Laser Thread/ })).toBeEnabled();
  await expect(menu.getByRole('button', { name: /Ghost Step/ })).toBeEnabled();
  expect(await menu.evaluate((el) => el.scrollHeight <= el.clientHeight)).toBe(true);
  const energy = Number(await page.locator('#energy').textContent());
  const time = await page.locator('#clock').innerText();
  await menu.getByRole('button', { name: /Tiro/ }).click();
  await expect(page.locator('body.cinematic')).toBeVisible();
  await expect(page.locator('#energy')).toHaveText(String(energy - 12));
  await page.keyboard.press('f');
  await expect(page.locator('#clock')).toHaveText(time);
  await page.keyboard.press('Space');
  await expect(page.locator('#outcome')).toHaveText('Atajada · BOC #1');
});

test('AI specials appear in the match log and survive a restart', async ({ page }) => {
  await page.goto('/?scene=ai');
  await page.getByLabel('Specials').check();
  await page.waitForURL(/specials=on/);
  await page.locator('#rate').selectOption('60');
  await page.getByText('Match events').click();
  await expect(page.locator('#events')).toContainText('Ghost Step vs Iron Slide');
  await expect(page.locator('#latest')).toHaveText('Full time', { timeout: 15000 });
  await expect(page.locator('#events')).not.toContainText(/Comet Drive|Twin Arc|Sky Wall/);
  await page.getByRole('button', { name: 'Restart' }).click();
  await expect(page.getByLabel('Specials')).toBeChecked();
});
