import { test, expect } from '@playwright/test';

test('preview turns, runs and stops', async ({ page }) => {
  await page.goto('/?scene=player');
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  const facing = page.getByLabel('Facing');
  await expect(facing.locator('option')).toHaveCount(8);
  await page.locator('canvas').screenshot({ path: 'test-results/rivera.png' });
  // Measure the silhouette against the blue sky. The profile must be narrower.
  const silhouette = () =>
    page.locator('canvas').evaluate((/** @type {HTMLCanvasElement} */ canvas) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Missing scene context');
      const line = ctx.getImageData(540, 184, 200, 1).data;
      let count = 0;
      for (let j = 0; j < line.length; j += 4) if (line[j] > 120 || line[j + 2] < 150) count++;
      return count;
    });
  const front = await silhouette();
  expect(front).toBeGreaterThan(115);
  await facing.selectOption({ label: 'Right' });
  await expect.poll(silhouette).toBeLessThan(front * 0.65);
  await page.getByRole('button', { name: 'Run' }).click();
  await expect(page.getByRole('button', { name: 'Stop' })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('main').screenshot({ path: 'test-results/phone.png' });
  await page.getByRole('button', { name: 'Stop' }).click();
  await page.getByRole('link', { name: 'Character sheet' }).click();
  await expect(page.getByRole('slider')).toBeVisible();
});
test('inspect every direction at each stride frame', async ({ page }) => {
  await page.goto('/sheet.html');
  await expect(page.getByText('1 / 24', { exact: true })).toBeVisible();
  await page.locator('#model').screenshot({ path: 'test-results/model.png' });
  const slider = page.getByRole('slider');
  for (let i = 0; i < 24; i++) {
    await slider.fill(String(i));
    await expect(page.locator('#count')).toHaveText(`${i + 1} / 24`);
    const allVisible = await page
      .locator('#cycle')
      .evaluate((/** @type {HTMLCanvasElement} */ canvas) => {
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Missing cycle canvas');
        return Array.from({ length: 8 }, (_, i) => {
          const pixels = ctx.getImageData((i % 4) * 600, Math.floor(i / 4) * 560, 600, 518).data;
          let count = 0;
          for (let j = 3; j < pixels.length; j += 4) if (pixels[j]) count++;
          return count > 16000;
        }).every(Boolean);
      });
    expect(allVisible).toBe(true);
    await page.locator('#cycle').screenshot({ path: `test-results/frame-${i}.png` });
  }
});

test('River 97 sheet plays and links to the matching stadium player', async ({ page }) => {
  await page.goto('/sheet.html?kit=river');
  await expect(page.getByRole('heading', { name: /Luna/ })).toBeVisible();
  await page.locator('#model').screenshot({ path: 'test-results/river-sheet.png' });
  await page.getByRole('button', { name: 'Play' }).click();
  await expect(page.locator('#count')).not.toHaveText('1 / 24');
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('slider').fill('7');
  await expect(page.locator('#count')).toHaveText('8 / 24');
  await page.locator('#cycle').screenshot({ path: 'test-results/river-run.png' });
  await page.getByRole('link', { name: 'Stadium preview' }).click();
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  await expect(page.locator('#number')).toHaveText('10');
  await expect(page.locator('#home')).toHaveText('RIV');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('main').screenshot({ path: 'test-results/river-mobile.png' });
  await page.getByRole('button', { name: 'Run' }).click();
  await page.getByRole('link', { name: 'Rivera' }).click();
  await expect(page.locator('#number')).toHaveText('17');
});

test('stop sequence settles on the last frame and can be replayed', async ({ page }) => {
  await page.goto('/sheet.html?kit=river');
  await page.getByLabel('Sequence').selectOption('stop');
  const play = page.getByRole('button', { name: 'Play' });
  const frame = page.getByRole('slider');
  await play.click();
  await expect(frame).toHaveValue('23');
  await expect(play).toBeVisible();
  await page.locator('#cycle').screenshot({ path: 'test-results/stop.png' });
  await play.click();
  await expect(frame).not.toHaveValue('23');
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByLabel('Sequence').selectOption('run');
  await expect(frame).toHaveValue('0');
});
