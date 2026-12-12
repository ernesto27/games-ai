import { expect, test } from '@playwright/test';

test('renders artwork, scales proportionally and toggles diagnostics', async ({ page }) => {
  /** @type {string[]} */
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  await page.goto('/');
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible();
  expect(
    await canvas.evaluate((/** @type {HTMLCanvasElement} */ el) => {
      const ctx = el.getContext('2d');
      return ctx && new Set(ctx.getImageData(420, 220, 120, 100).data).size;
    }),
  ).toBeGreaterThan(30);

  for (const [width, height] of [
    [1280, 720],
    [3840, 2160],
    [390, 844],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    const box = await canvas.boundingBox();
    if (!box) throw new Error('Missing canvas');
    expect(box.width).toBeCloseTo((box.height * 16) / 9, 0);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(box.y + box.height).toBeLessThanOrEqual(height);
  }

  const button = page.getByRole('button', { name: 'Debug' });
  await button.click();
  await expect(page.locator('#debug')).toHaveText(/\d+ FPS · \d+\.\d{2} ms · Scene: Pitch/);
  await button.click();
  await expect(page.locator('#debug')).toBeHidden();
  expect(errors).toEqual([]);
});

test('shows progress and recovers from a missing asset', async ({ page }) => {
  const pattern = '**/generated_images/*.png';
  const pending = page.waitForRequest(pattern);
  await page.route(pattern, async (route) => {
    await expect(page.getByRole('status')).toContainText('Loading artwork');
    await route.abort();
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await pending;
  await expect(page.getByRole('status')).toContainText('Could not load');
  await page.unroute(pattern);
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByRole('status')).toContainText('Canvas ready');
});
