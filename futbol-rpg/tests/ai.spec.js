import { expect, test } from '@playwright/test';

test('watch a River AI match through full time and restart', async ({ page }) => {
  /** @type {string[]} */
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  await page.goto('/?scene=player&kit=river');
  await page.getByRole('link', { name: 'AI match' }).click();
  await expect(page.locator('#home')).toHaveText('RIV');
  await page.getByLabel('Away AI').selectOption('hard');
  await page.waitForURL(/difficulty=hard/);
  await expect(page.locator('#players g')).toHaveCount(22);
  await page.locator('#rate').selectOption('60');
  await expect(page.locator('#latest')).toHaveText('Full time', { timeout: 15000 });
  await expect(page.locator('#clock')).toHaveText('90:00');
  await expect(page.locator('#half')).toHaveText('FT');
  await expect(page.locator('#away-stats')).toContainText(/[1-9]\d* passes/);
  await page.getByRole('button', { name: 'Restart' }).click();
  await expect(page.locator('#half')).toHaveText('1st');
  await expect(page.getByLabel('Away AI')).toHaveValue('hard');
  expect(errors).toEqual([]);
});

test('a tied knockout shows the shootout separately from the match score on a phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?scene=ai');
  await page.getByLabel('Format').selectOption('knockout');
  await page.waitForURL(/format=knockout/);
  await page.getByRole('combobox', { name: 'Speed' }).selectOption('60');
  await expect(page.locator('#verdict')).toHaveText('BAY win · 4 – 3 on penalties', {
    timeout: 15000,
  });
  await expect(page.locator('#clock')).toHaveText('120:00');
  await expect(page.locator('#score')).toHaveText('1 – 1');
  await expect(page.getByRole('table')).toBeInViewport();
  await page.getByText('Match events').click();
  await expect(page.locator('#events')).toContainText('45′ BAY');
  expect(await page.locator('html').evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(390);
});
