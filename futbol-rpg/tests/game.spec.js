import { expect, test } from '@playwright/test';

test('renders artwork, scales proportionally and toggles diagnostics', async ({ page }) => {
  /** @type {string[]} */
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  await page.goto('/?scene=preview');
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
    // Wide windows put the scoreboard and map beside the scene (see layout.css).
    const ratio = width / height >= 5 / 3 ? 1800 / 692 : 8 / 7;
    expect(bounds.width).toBeCloseTo(bounds.height * ratio, 0);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(height);
    for (const selector of ['header', '.time', '.teams', 'section', '.board']) {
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
  await expect(page.locator('#score')).toHaveText('0 – 0');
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

test('the root URL opens the River–Boca match', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/\?scene=player&kit=river$/);
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  await expect(page.locator('#home')).toHaveText('RIV');
  await expect(page.locator('#away')).toHaveText('BOC');
});

test('shows progress and recovers from a missing asset', async ({ page }) => {
  const pattern = '**/generated_images/*.png';
  const pending = page.waitForRequest(pattern);
  await page.route(pattern, async (route) => {
    await expect(page.getByRole('status')).toContainText('Loading artwork');
    await route.abort();
  });
  await page.goto('/?scene=preview', { waitUntil: 'domcontentloaded' });
  await pending;
  await expect(page.getByRole('status')).toContainText('Could not load');
  await page.unroute(pattern);
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByRole('status')).toContainText('Canvas ready');
});

test('stadium runs and comes to rest independently of Rivera', async ({ page }) => {
  await page.route('**/generated_images/exec-*.png', (route) => route.abort());
  await page.goto('/?scene=environment');
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  const canvas = page.getByRole('img', { name: /Football stadium/ }).locator('canvas');
  const sample = () =>
    canvas.evaluate((/** @type {HTMLCanvasElement} */ el) => {
      const ctx = el.getContext('2d');
      if (!ctx) throw new Error('Missing canvas context');
      return [20, 350, 520].map((y) => Array.from(ctx.getImageData(620, y, 32, 1).data));
    });
  const [sky, crowd, grass] = await sample();
  expect(sky[2]).toBeGreaterThan(100);
  expect(new Set(crowd).size).toBeGreaterThan(8);
  expect(grass[1]).toBeGreaterThan(grass[2]);
  for (const [width, height] of [
    [1280, 720],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.locator('#stage').screenshot({ path: `test-results/stadium-${width}.png` });
  }
  await page.getByRole('button', { name: 'Run' }).click();
  await expect.poll(async () => (await sample())[2]).not.toEqual(grass);
  await expect.poll(async () => (await sample())[1]).not.toEqual(crowd);
  await page.getByRole('button', { name: 'Stop' }).click();
  await expect(async () => {
    const before = await sample();
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          globalThis.requestAnimationFrame(() => globalThis.requestAnimationFrame(resolve)),
        ),
    );
    expect(await sample()).toEqual(before);
  }).toPass({ timeout: 4000 });
});

test('missing cloud leaves the stadium retryable', async ({ page }) => {
  const cloud = '**/generated_images/cloud.webp';
  await page.route(cloud, (route) => route.abort());
  await page.goto('/?scene=environment');
  await expect(page.getByRole('status')).toContainText('Could not load stadium artwork');
  await expect(page.getByRole('button', { name: 'Run' })).toBeHidden();
  await page.unroute(cloud);
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByRole('button', { name: 'Run' })).toBeVisible();
});

test('map redraw projects corners and centre onto the pitch without duplicate markers', async ({
  page,
}) => {
  await page.goto('/?scene=preview');
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  const positions = await page.evaluate(async () => {
    const hudPath = '/src/hud.js';
    const simPath = '/src/simulation.js';
    const matchPath = '/src/match.js';
    const { drawFormation } = await import(hudPath);
    const { createMatch } = await import(simPath);
    const { preview } = await import(matchPath);
    const match = createMatch(preview);
    const render = drawFormation(match);
    const rect = globalThis.document.querySelector('.pitch > g > rect')?.getBoundingClientRect();
    const dot = globalThis.document.querySelector('#controlled');
    if (!rect || !dot) throw new Error('Missing tactical pitch');
    return [
      [0, 0],
      [105, 0],
      [0, 68],
      [105, 68],
      [52.5, 34],
    ].map(([x, y]) => {
      Object.assign(match.players[match.controlledId], { x, y });
      render();
      const box = dot.getBoundingClientRect();
      return [
        Math.round(((box.x + box.width / 2 - rect.x) / rect.width) * 1050) / 10,
        Math.round(((box.y + box.height / 2 - rect.y) / rect.height) * 68),
      ];
    });
  });
  expect(positions).toEqual([
    [0, 0],
    [105, 0],
    [0, 68],
    [105, 68],
    [52.5, 34],
  ]);
  await expect(page.locator('#players circle')).toHaveCount(22);
});

test('a loose ball is recovered at once by the nearest player', async ({ page }) => {
  await page.goto('/?scene=preview');
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  const labels = await page.evaluate(async () => {
    const hudPath = '/src/hud.js';
    const simPath = '/src/simulation.js';
    const matchPath = '/src/match.js';
    const commandsPath = '/src/encounters.js';
    const { liveHud } = await import(hudPath);
    const { createMatch, createRunner } = await import(simPath);
    const { preview } = await import(matchPath);
    const { checkEncounter, commands, finishEncounter } = await import(commandsPath);
    const match = createMatch(preview, 1400);
    Object.assign(match.players[20], { x: 54, y: 34 });
    const render = liveHud(match);
    const label = globalThis.document.querySelector('#outcome');
    checkEncounter(match, false);
    finishEncounter(match, commands[0]);
    render();
    const loose = label?.textContent;
    createRunner(match)(250, () => ({ x: 1, y: -1 }));
    render();
    return [loose, label?.textContent];
  });
  expect(labels).toEqual(['Recovered · BAY #17', 'Recovered · BAY #17']);
  await expect(page.locator('#new-attack')).toBeHidden();
});
