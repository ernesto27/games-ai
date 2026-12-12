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
      return ctx && new Set(ctx.getImageData(580, 220, 120, 100).data).size;
    }),
  ).toBeGreaterThan(30);

  for (const [width, height] of [
    [1280, 720],
    [3840, 2160],
    [390, 844],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    const stage = page.locator('#stage');
    const bounds = await stage.boundingBox();
    if (!bounds) throw new Error('Missing stage');
    expect(bounds.width).toBeCloseTo((bounds.height * 8) / 7, 0);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(height);
    for (const selector of ['header', '.time', '.teams', 'section']) {
      expect(
        await page
          .locator(selector)
          .evaluate((el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight),
      ).toBe(true);
    }
    await stage.screenshot({ path: 'test-results/layout-' + width + '.png' });
    const box = await canvas.boundingBox();
    if (!box) throw new Error('Missing canvas');
    expect(box.width).toBeCloseTo((box.height * 1280) / 592, 0);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(box.y + box.height).toBeLessThanOrEqual(height);
  }

  await expect(page.locator('header')).toContainText('Rivera');
  await expect(page.locator('#clock')).toHaveText('78:24');
  await expect(page.locator('#score')).toHaveText('1 – 1');
  await expect(page.locator('#players circle')).toHaveCount(22);
  const meter = page.getByRole('meter');
  await expect(meter).toHaveAttribute('aria-valuenow', '78');
  await page.evaluate(async () => {
    const path = '/src/hud.js';
    const { setEnergy } = await import(path);
    setEnergy(20, 80);
  });
  await expect(meter).toHaveAttribute('aria-valuenow', '20');
  await expect(meter).toHaveCSS('--level', '25%');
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
