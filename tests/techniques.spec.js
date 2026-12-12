import { expect, test } from '@playwright/test';

test('Twin Arc validates the selected partner, freezes the clock and charges once', async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/?scene=player&kit=river');
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  await page.keyboard.press('c');
  const menu = page.getByRole('dialog');
  const twin = menu.getByRole('button', { name: /Twin Arc/ });
  await expect(twin).toBeEnabled();
  expect(await menu.evaluate((el) => el.scrollHeight <= el.clientHeight)).toBe(true);
  const partner = menu.getByLabel('Pass to');
  await partner.selectOption('0');
  await expect(twin).toBeDisabled();
  await expect(menu).toContainText('Choose a midfielder');
  await partner.selectOption('6');
  await expect(menu).toContainText('ready with #7');
  const energy = Number(await page.locator('#energy').textContent());
  const time = await page.locator('#clock').innerText();
  await twin.click();
  await expect(page.locator('#playback')).toBeVisible();
  await expect(page.locator('#energy')).toHaveText(String(energy - 30));
  await page.keyboard.press('f');
  await expect(page.locator('#clock')).toHaveText(time);
  await page.keyboard.press('Space');
  await expect(page.locator('#outcome')).toContainText('Twin Arc vs Sky Wall · Saved');
  await page.getByRole('button', { name: 'New attack' }).click();
  await page.keyboard.press('c');
  await expect(menu).toContainText('ready with #7 · 90 energy');
});

test('AI specials appear in the match log and survive a restart', async ({ page }) => {
  await page.goto('/?scene=ai');
  await page.getByLabel('Specials').check();
  await page.waitForURL(/specials=on/);
  await page.locator('#rate').selectOption('60');
  await page.getByText('Match events').click();
  await expect(page.locator('#events')).toContainText('Ghost Step vs Iron Slide');
  await expect(page.locator('#latest')).toHaveText('Full time', { timeout: 15000 });
  await page.getByRole('button', { name: 'Restart' }).click();
  await expect(page.getByLabel('Specials')).toBeChecked();
});
