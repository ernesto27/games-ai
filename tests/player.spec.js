import { test, expect } from '@playwright/test';

test('automatic run continues while keys steer only the tactical marker', async ({ page }) => {
  await page.goto('/?scene=player');
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  await expect(page.getByLabel('Facing')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Run' })).toBeHidden();
  const marker = page.locator('#controlled');
  const x = async () => Number(await marker.getAttribute('cx'));
  const y = async () => Number(await marker.getAttribute('cy'));
  const grass = () =>
    page.locator('canvas').evaluate((/** @type {HTMLCanvasElement} */ el) => {
      const ctx = el.getContext('2d');
      if (!ctx) throw new Error('Missing canvas');
      return Array.from(ctx.getImageData(260, 500, 30, 1).data);
    });
  const initial = await grass();
  await expect.poll(grass).not.toEqual(initial);
  expect(await x()).toBe(52.5);
  await page.keyboard.down('ArrowLeft');
  await page.keyboard.down('w');
  await expect.poll(x).toBeLessThan(52);
  await expect.poll(y).toBeLessThan(33.5);
  await page.locator('canvas').screenshot({ path: 'test-results/rivera.png' });
  await page.keyboard.up('ArrowLeft');
  const stopped = await x();
  const before = await y();
  await expect.poll(y).toBeLessThan(before);
  expect(await x()).toBe(stopped);
  await page.evaluate(() => globalThis.dispatchEvent(new globalThis.Event('blur')));
  const after = await y();
  const moving = await grass();
  await expect.poll(grass).not.toEqual(moving);
  expect(await y()).toBe(after);
  expect(Number(await page.locator('#map-ball').getAttribute('cy'))).toBeCloseTo(after + 2);
  await page.keyboard.up('w');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('main').screenshot({ path: 'test-results/phone.png' });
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
  await page.keyboard.down('d');
  await expect
    .poll(async () => Number(await page.locator('#controlled').getAttribute('cx')))
    .toBeGreaterThan(53);
  await page.keyboard.up('d');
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

test('player match clock runs and energy follows tactical movement', async ({ page }) => {
  await page.goto('/?scene=player');
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  const time = page.locator('#clock');
  const initial = await time.innerText();
  const energy = async () => Number(await page.getByRole('meter').getAttribute('aria-valuenow'));
  const before = await energy();
  await page.keyboard.down('ArrowRight');
  await expect.poll(energy).toBeLessThan(before);
  await expect(time).not.toHaveText(initial);
  await page.keyboard.up('ArrowRight');
  const after = await energy();
  await expect.poll(energy).toBeGreaterThan(after);
});

test('numbered teams shift together and possession stays distinct from control', async ({
  page,
}) => {
  await page.goto('/?scene=player');
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  const dots = page.locator('#players circle');
  const xs = () =>
    dots.evaluateAll((nodes) => nodes.map((node) => Number(node.getAttribute('cx'))));
  await expect(dots).toHaveCount(22);
  await expect(page.locator('#players text')).toHaveCount(22);
  await expect(page.locator('.owner text')).toHaveText('17');
  const initial = await xs();
  await page.keyboard.down('d');
  await expect.poll(async () => (await xs()).every((x, i) => x > initial[i])).toBe(true);
  await page.keyboard.up('d');
  await page.getByRole('button', { name: 'Debug' }).click();
  await expect(page.locator('#displacement')).toHaveAttribute('d', /^M/);
  const select = page.getByRole('combobox', { name: 'Give ball to' });
  for (const team of ['VIO #6', 'BAY #3', 'BAY #17']) {
    await select.selectOption({ label: team });
    await expect(page.locator('.owner text')).toHaveText(team.split('#')[1]);
    const owner = page.locator('.owner circle');
    expect(Number(await page.locator('#map-ball').getAttribute('cx'))).toBeCloseTo(
      Number(await owner.getAttribute('cx')) + 2.5,
    );
    await expect(page.locator('#controlled')).toHaveAttribute('fill', '#ffbb28');
  }
  await page.getByRole('button', { name: 'Debug' }).click();
  await expect(page.locator('#displacement')).not.toHaveAttribute('d', /^M/);
});
