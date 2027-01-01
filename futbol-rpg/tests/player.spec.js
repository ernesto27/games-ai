import { test, expect } from '@playwright/test';
import { giveBall, skipKickoff, restartAttack, skipReferee, startMatch } from './kickoff.js';

test('player and pitch stay still until movement and stop on focus loss', async ({ page }) => {
  await page.goto('/?scene=player');
  await startMatch(page);
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  await expect(page.getByLabel('Facing')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Run' })).toBeHidden();
  const marker = page.locator('#controlled');
  const x = async () => Number(await marker.getAttribute('cx'));
  const y = async () => Number(await marker.getAttribute('cy'));
  // Without input the carrier never moves, but the nearest rival closes in and challenges.
  const menu = page.getByRole('dialog');
  await expect(menu).toHaveAccessibleName('¡Se acerca BOC #10!', { timeout: 8000 });
  expect(await x()).toBe(52.5);
  expect(await y()).toBe(34);
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  const grass = () =>
    page.locator('canvas').evaluate((/** @type {HTMLCanvasElement} */ el) => {
      const ctx = el.getContext('2d');
      if (!ctx) throw new Error('Missing canvas');
      return Array.from(ctx.getImageData(260, 500, 30, 1).data);
    });
  const frame = () => page.locator('#game canvas').screenshot();
  const idle = await frame();
  const clock = page.locator('#clock');
  await expect(clock).not.toHaveText(await clock.innerText());
  expect((await frame()).equals(idle)).toBe(true);
  const initial = await grass();
  expect(await x()).toBe(52.5);
  await page.keyboard.down('ArrowLeft');
  await page.keyboard.down('w');
  await expect.poll(grass).not.toEqual(initial);
  await expect.poll(x).toBeLessThan(52);
  await expect.poll(y).toBeLessThan(33.5);
  await page.keyboard.up('ArrowLeft');
  const stopped = await x();
  const before = await y();
  await expect.poll(y).toBeLessThan(before);
  expect(await x()).toBe(stopped);
  await page.evaluate(() => globalThis.dispatchEvent(new globalThis.Event('blur')));
  const after = await y();
  await expect.poll(async () => (await frame()).equals(await frame())).toBe(true);
  const stoppedFrame = await frame();
  await expect(clock).not.toHaveText(await clock.innerText());
  expect((await frame()).equals(stoppedFrame)).toBe(true);
  expect(await y()).toBe(after);
  expect(Number(await page.locator('#map-ball').getAttribute('cy'))).toBeCloseTo(after + 2);
  await page.keyboard.up('w');
  await page.locator('canvas').screenshot({ path: 'test-results/rivera.png' });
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
  await expect(page.getByRole('heading', { name: /Gallardo/ })).toBeVisible();
  await expect(page.locator('#illustration')).toHaveAttribute('src', /gallardo\/portrait\.png$/);
  await page.getByRole('link', { name: 'Inspect motion' }).click();
  const artwork = await page.getByRole('link', { name: 'Ortega artwork' }).getAttribute('href');
  if (!artwork) throw new Error('Missing River reference');
  expect((await page.request.get(artwork)).ok()).toBe(true);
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
  await expect(page.locator('#name')).toHaveText('Gallardo');
  // Sample the curls and forehead, above the jersey and moving grass.
  const head = () =>
    page.locator('#game canvas').evaluate((/** @type {HTMLCanvasElement} */ canvas) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Missing player canvas');
      return Array.from(ctx.getImageData(640, 110, 1, 70).data);
    });
  const initial = await head();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('main').screenshot({ path: 'test-results/river-mobile.png' });
  await page.keyboard.down('d');
  await expect.poll(head).not.toEqual(initial);
  await expect
    .poll(async () => Number(await page.locator('#controlled').getAttribute('cx')))
    .toBeGreaterThan(53);
  await page.keyboard.up('d');
  await expect.poll(head).toEqual(initial);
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
  await startMatch(page);
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  const time = page.locator('#clock');
  const initial = await time.innerText();
  const energy = async () => Number(await page.getByRole('meter').getAttribute('aria-valuenow'));
  const before = await energy();
  await page.keyboard.down('ArrowLeft');
  await expect.poll(energy).toBeLessThan(before);
  await expect(time).not.toHaveText(initial);
  await page.keyboard.up('ArrowLeft');
  const after = await energy();
  // Standing still does not give the player the user moves his energy back.
  await page.waitForTimeout(1100);
  expect(await energy()).toBeLessThanOrEqual(after);
});

test('numbered teams shift together and possession stays distinct from control', async ({
  page,
}) => {
  await page.goto('/?scene=player');
  await startMatch(page);
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  const dots = page.locator('#players circle');
  await expect(dots).toHaveCount(22);
  await expect(page.locator('#players text')).toHaveCount(22);
  await expect(page.locator('.owner text')).toHaveText('17');
  // While the carrier stands still, his forwards push up and the rival #10 presses him.
  // Find markers by number and team colour: the controlled marker is drawn last.
  const marker = (/** @type {string} */ number, /** @type {string} */ fill) =>
    page
      .locator(`#players g:has(circle[fill="${fill}"])`)
      .filter({ hasText: new RegExp(`^${number}$`) });
  const cx = async (/** @type {import('@playwright/test').Locator} */ m) =>
    Number(await m.locator('circle').getAttribute('cx'));
  const forwards = [marker('9', '#fff6de'), marker('11', '#fff6de')];
  const rival = marker('10', '#9ebdff');
  const start = await Promise.all([...forwards, rival].map(cx));
  const controlled = Number(await page.locator('#controlled').getAttribute('cx'));
  await expect
    .poll(async () => {
      const [a, b, r] = await Promise.all([...forwards, rival].map(cx));
      return a > start[0] && b > start[1] && r < start[2];
    })
    .toBe(true);
  expect(Number(await page.locator('#controlled').getAttribute('cx'))).toBe(controlled);
  const menu = page.getByRole('dialog');
  await expect(menu).toBeVisible({ timeout: 8000 });
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await page.keyboard.press('b');
  await expect(page.locator('#displacement')).toHaveAttribute('d', /^M/);
  const select = page.getByRole('combobox', { name: 'Give ball to' });
  for (const team of ['BOC #6', 'BAY #3']) {
    await select.selectOption({ label: team });
    await expect(page.locator('.owner text')).toHaveText(team.split('#')[1]);
    // Read both markers in one step: a CPU carrier keeps moving between separate reads.
    const lead = await page.locator('#map-ball').evaluate((ball) => {
      const owner = ball.parentElement?.querySelector('.owner circle');
      return Number(ball.getAttribute('cx')) - Number(owner?.getAttribute('cx'));
    });
    expect(lead).toBeCloseTo(2.5);
    await expect(page.locator('#controlled')).toHaveAttribute('fill', '#ffbb28');
  }
  await page.keyboard.press('b');
  await expect(page.locator('#displacement')).not.toHaveAttribute('d', /^M/);
});

test('contact freezes the entire preview until one command is confirmed', async ({ page }) => {
  await page.goto('/?scene=player');
  await startMatch(page);
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  await page.keyboard.down('ArrowRight');
  const menu = page.getByRole('dialog');
  await expect(menu).toBeVisible();
  await expect(menu).toHaveAccessibleName('¡Se acerca BOC #10!');
  await page.keyboard.down('ArrowRight');
  await page.keyboard.up('ArrowRight');
  await expect(menu.getByRole('button', { name: /Gambeta/ })).toBeFocused();
  // Compare the match as drawn: scene pixels, every map marker, clock and energy.
  // (Screenshots of the SVG map can differ by one colour level between captures.)
  const capture = async () => ({
    hash: await page.locator('#game canvas').evaluate((/** @type {HTMLCanvasElement} */ el) => {
      const ctx = el.getContext('2d');
      if (!ctx) throw new Error('Missing scene canvas');
      const { data } = ctx.getImageData(0, 0, el.width, el.height);
      let hash = 0;
      for (let i = 0; i < data.length; i++) hash = (Math.imul(hash, 31) + data[i]) | 0;
      return hash;
    }),
    markers: await page
      .locator('#players circle, #map-ball')
      .evaluateAll((nodes) => nodes.map((c) => c.getAttribute('cx') + ',' + c.getAttribute('cy'))),
    clock: await page.locator('#clock').textContent(),
    energy: await page.locator('#energy').textContent(),
  });
  const frozen = await capture();
  await page.waitForTimeout(1100);
  expect(await capture()).toEqual(frozen);
  const x = await page.locator('#controlled').getAttribute('cx');
  const energy = async () => Number(await page.locator('#energy').textContent());
  const before = await energy();
  await page.keyboard.press('Enter');
  await expect(menu).toBeHidden();
  await expect(page.locator('body.cinematic')).toBeVisible();
  await expect.poll(energy).toBe(before - 6);
  // The full dribble lasts 3.64 seconds at normal speed.
  await expect(page.locator('body.cinematic')).toBeHidden({ timeout: 10000 });
  await expect(page.locator('#outcome')).toContainText('Gambeta ganada');
  expect(await energy()).toBe(before - 6);
  await expect(menu).toBeHidden();
  await expect(page.locator('#controlled')).toHaveAttribute('cx', String(x));
  await page.keyboard.down('d');
  await expect(menu).toHaveAccessibleName(/^¡Se acercan? BOC #\d+( \+ #\d+)*!$/);
  await page.keyboard.up('d');
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
});

test('each arrow reaches the play on its side of the cross', async ({ page }) => {
  await page.goto('/?scene=player&kit=river');
  await skipKickoff(page, 'RIV');
  await giveBall(page, 'RIV #9');
  await expect(page.locator('#number')).toHaveText('9');
  await page.keyboard.press('c');
  const menu = page.getByRole('dialog');
  await expect(menu).toBeVisible();
  await expect(page.locator('#attack')).toHaveText('9 Francescoli');
  const play = (/** @type {RegExp} */ name) => menu.getByRole('button', { name });
  await page.keyboard.press('ArrowLeft');
  await expect(play(/^Pase \(4\)$/)).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(play(/^Pared/)).toBeFocused();
  // Both of his shots sit on the right, and the same arrow moves between them.
  await page.keyboard.press('ArrowRight');
  await expect(play(/^Tiro/)).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(play(/^Drive Shot/)).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(play(/^Tiro/)).toBeFocused();
});

test('manual commands can be cancelled by keyboard and touch without losing energy', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?scene=player&kit=river');
  await startMatch(page);
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  const trigger = page.getByRole('button', { name: /Pasar o patear/ });
  const menu = page.getByRole('dialog');
  await page.keyboard.press('c');
  await expect(menu).toHaveAccessibleName('¿Qué harás?');
  await expect(menu).toContainText('RIV · Gallardo #10');
  const before = Number(await page.locator('#energy').textContent());
  await page.keyboard.press('a');
  await expect(menu.getByRole('button', { name: /Cancel/ })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await trigger.click();
  await menu.getByRole('button', { name: /Cancel/ }).click();
  expect(Number(await page.locator('#energy').textContent())).toBeGreaterThanOrEqual(before);
  await page.keyboard.press('b');
  await page.locator('#recipient').selectOption('16');
  await expect(trigger).toBeHidden();
  await expect(page.locator('#switch-player')).toBeVisible();
  await expect(page.locator('#command')).toBeDisabled();
  await page.locator('#recipient').blur();
  await page.keyboard.press('c');
  await expect(menu).toBeHidden();
});

test('a one-two brings back the map at the new position on its first visible frame', async ({
  page,
}) => {
  await page.goto('/?scene=player&kit=river');
  await skipKickoff(page, 'RIV');
  await page.keyboard.press('c');
  const menu = page.getByRole('dialog');
  await menu.getByRole('button', { name: /^Pared/ }).click();

  const pitch = page.locator('.pitch');
  const initialX = Number(await page.locator('#controlled').getAttribute('cx'));
  await expect(pitch).toBeVisible();
  await menu.getByRole('button', { name: /^Pared con #/ }).click();
  await expect(pitch).toBeHidden();

  const visibleX = await page.waitForFunction(() => {
    const map = document.querySelector('.pitch');
    const player = document.querySelector('#controlled');
    if (!map || !player || getComputedStyle(map).visibility !== 'visible') return false;
    return Number(player.getAttribute('cx'));
  });
  expect(await visibleX.jsonValue()).toBeGreaterThan(initialX + 11);
  await expect(page.locator('#outcome')).toHaveText('Pared · Pase completo · RIV #5');
});

test('a completed pass hands movement and commands to the receiver until a new attack', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?scene=player&kit=river');
  await startMatch(page);
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  await page.keyboard.press('c');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  const map = page.getByRole('dialog', { name: 'Pasar a' });
  await expect(map).toBeVisible();
  await expect(map.getByRole('button', { name: /Pasar al #7/ })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(map.getByRole('button', { name: /Pasar al #8/ })).toBeFocused();
  await expect(page.locator('.owner text')).toHaveText('10');
  await page.keyboard.press('Enter');
  await expect(page.locator('#outcome')).toHaveText('Pase completo · RIV #8');
  await expect(page.locator('.owner text')).toHaveText('8');
  await expect(page.locator('.owner #controlled')).toHaveCount(1);
  await expect(page.locator('#number')).toHaveText('8');
  await expect(page.locator('#name')).toHaveText('Midfielder');
  await expect(page.locator('#energy')).toHaveText('100');
  await expect(page.locator('#command')).toBeEnabled();
  const receiverX = async () => Number(await page.locator('#controlled').getAttribute('cx'));
  // The touch carries him 1 m; he may have moved up a few centimetres before the pass.
  await expect.poll(receiverX).toBeCloseTo(36, 0);
  await page.keyboard.down('ArrowRight');
  await expect.poll(receiverX).toBeGreaterThan(37);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.press('c');
  await expect(page.locator('#attack')).toHaveText('8 Midfielder');
  await expect(page.getByRole('button', { name: /Comet Drive|Twin Arc/ })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await restartAttack(page);
  await expect(page.locator('.owner text')).toHaveText('10');
  await expect(page.locator('#number')).toHaveText('10');
  await expect(page.locator('#name')).toHaveText('Gallardo');
  await expect(page.locator('.owner #controlled')).toHaveCount(1);
  await expect(page.locator('#command')).toBeEnabled();
  await expect(page.locator('#outcome')).toHaveText('');
});

test('repeated seeded shots update the scoreboard once and preserve it on reset', async ({
  page,
}) => {
  await page.goto('/?scene=player');
  await startMatch(page);
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  for (const outcome of ['Atajada', 'Atajada', 'Atajada', 'Pelota suelta', 'Gol']) {
    await page.keyboard.press('c');
    await page.getByRole('button', { name: /Tiro/ }).click();
    await expect(page.locator('body.cinematic')).toBeVisible();
    if (outcome === 'Gol') await page.keyboard.press('f');
    else await page.keyboard.press('Space');
    await expect(page.locator('body.cinematic')).toBeHidden();
    await expect(page.locator('#outcome')).toContainText(outcome);
    if (outcome === 'Gol') {
      await expect(page.locator('#name')).toHaveText('Riquelme');
      await expect(page.locator('.owner circle')).toHaveAttribute('cx', '52.5');
      await expect(page.locator('.owner circle')).toHaveAttribute('cy', '34');
      await expect(page.locator('#command')).toBeDisabled();
    }
    await restartAttack(page);
  }
  await expect(page.locator('#score')).toHaveText('1 – 0');
});

test('cinematic playback changes frames while the match stays frozen and skips exactly once', async ({
  page,
}) => {
  const errors = /** @type {string[]} */ ([]);
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?scene=player&kit=river');
  await startMatch(page);
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  await page.keyboard.press('c');
  const clock = await page.locator('#clock').textContent();
  await page.getByRole('button', { name: /Tiro/ }).click();
  const controls = page.locator('body.cinematic');
  await expect(controls).toBeVisible();
  // F cycles the pace: double, then half.
  await page.keyboard.press('f');
  await page.keyboard.press('f');
  const frame = () => page.locator('#game canvas').screenshot();
  const start = await frame();
  await page.keyboard.down('a');
  await page.keyboard.press('c');
  await page.waitForTimeout(1100);
  expect((await frame()).equals(start)).toBe(false);
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.locator('#clock')).toHaveText(String(clock));
  await page.keyboard.press('Space');
  await expect(controls).toBeHidden();
  await expect(page.locator('#outcome')).toContainText('Atajada');
  // The rival keeper keeps the ball, so the CPU takes over and the header follows him.
  await expect(page.locator('#number')).toHaveText('1');
  await expect(page.locator('#name')).toHaveText('Córdoba');
  await expect(page.locator('#command')).toBeDisabled();
  await page.keyboard.up('a');
  await expect(page.locator('#clock')).not.toHaveText(String(clock));
  expect(errors).toEqual([]);
});

test('aiming a special pass stays paused and Escape returns to the same command', async ({
  page,
}) => {
  await page.goto('/?scene=player&kit=river');
  await startMatch(page);
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  await page.keyboard.press('c');
  const laser = page.getByRole('button', { name: /Laser Thread/ });
  const energy = Number(await page.locator('#energy').textContent());
  const clock = await page.locator('#clock').innerText();
  await laser.click();
  await page.keyboard.press('w');
  await expect(page.locator('#pass-confirm')).toHaveText('Pasar al #6');
  await page.keyboard.press('Escape');
  await expect(laser).toBeFocused();
  await expect(page.locator('body.cinematic')).toBeHidden();
  await expect(page.locator('#energy')).toHaveText(String(energy));
  await page.keyboard.press('Enter');
  await expect(page.locator('#pass-confirm')).toHaveText('Pasar al #7');
  await expect(page.locator('#pass-spots circle')).toHaveCount(9);
  await page.locator('#pass-spots circle[cy="52"]').click();
  await expect(page.locator('#pass-confirm')).toHaveText('Pasar al #8');
  await expect(page.locator('#clock')).toHaveText(clock);
  await page.keyboard.press('Enter');
  await expect(page.locator('#energy')).toHaveText(String(energy - 12));
  await page.keyboard.press('Space');
  await expect(page.locator('#outcome')).toHaveText('Laser Thread · Pase completo · RIV #8');
  await expect(page.locator('#number')).toHaveText('8');
  await page.keyboard.press('c');
  await page.getByLabel('Pass to').selectOption('9');
  await page.getByRole('button', { name: /Pase / }).click();
  const x = await page.locator('#controlled').getAttribute('cx');
  await expect(page.locator('#pass-line')).toHaveAttribute('x1', String(x));
  await expect(page.locator('#pass-confirm')).toHaveText('Pasar al #10');
  await page.keyboard.press('Enter');
  await expect(page.locator('#number')).toHaveText('8');
  await page.keyboard.press('Space');
  await expect(page.locator('#outcome')).toHaveText('Pase completo · RIV #10');
  await expect(page.locator('#name')).toHaveText('Gallardo');
  await expect(page.locator('#energy')).toHaveText(String(energy - 12));
  await expect(page.locator('.owner #controlled')).toHaveCount(1);
});

test('holding a direction during a pass steers the receiver without a second key press', async ({
  page,
}) => {
  await page.goto('/?scene=player&kit=river');
  await startMatch(page);
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  await page.keyboard.press('c');
  await page.getByRole('button', { name: /Pase / }).click();
  await page.keyboard.press('Enter');
  await expect(page.locator('body.cinematic')).toBeVisible();
  await page.keyboard.down('ArrowUp');
  await page.keyboard.press('Space');
  await expect(page.locator('#number')).toHaveText('7');
  await expect
    .poll(async () => Number(await page.locator('#controlled').getAttribute('cy')), {
      timeout: 1500,
    })
    .toBeLessThan(33);
  await page.keyboard.up('ArrowUp');
});

test('when Boca has the ball, the scene and header follow the CPU carrier', async ({ page }) => {
  await page.goto('/?scene=player&kit=river');
  await startMatch(page);
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  await page.keyboard.press('b');
  await page.getByRole('combobox', { name: 'Give ball to' }).selectOption({ label: 'BOC #10' });
  await page.locator('#recipient').blur();
  await expect(page.locator('#number')).toHaveText('10');
  await expect(page.locator('#name')).toHaveText('Riquelme');
  await expect(page.getByRole('img', { name: 'Riquelme #10 en la cancha' })).toBeVisible();
  await expect(page.locator('#command')).toBeDisabled();
  // He runs at the RIV goal on his own, so the scrolling scene changes without input.
  const frame = () => page.locator('#game canvas').screenshot();
  const before = await frame();
  await expect.poll(async () => (await frame()).equals(before)).toBe(false);
  await page.keyboard.press('c');
  await expect(page.getByRole('dialog')).toBeHidden();
});

test('X and the switch button move defensive control while the rival keeps the ball', async ({
  page,
}) => {
  await page.goto('/?scene=player&kit=river');
  await startMatch(page);
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  const button = page.locator('#switch-player');
  await expect(button).toBeHidden();
  await page.keyboard.press('b');
  await page.locator('#recipient').selectOption('20');
  await page.locator('#recipient').blur();
  await expect(button).toContainText('#10');
  await expect(page.locator('.owner #controlled')).toHaveCount(0);
  await page.keyboard.press('x');
  await expect(button).not.toContainText('#10');
  const second = await button.innerText();
  await button.click();
  await expect(button).not.toHaveText(second);
  const marker = page.locator('#controlled');
  const x = Number(await marker.getAttribute('cx'));
  await page.keyboard.down('ArrowLeft');
  await expect.poll(async () => Number(await marker.getAttribute('cx'))).toBeLessThan(x - 0.3);
  await page.keyboard.up('ArrowLeft');
  await expect(page.locator('#name')).toHaveText('Riquelme');
  await expect(page.locator('.owner text')).toHaveText('10');
});

test('a direction held through a dribble keeps the carrier running afterwards', async ({
  page,
}) => {
  await page.goto('/?scene=player&kit=river');
  await skipKickoff(page, 'RIV');
  await giveBall(page, 'RIV #7');
  const x = async () => Number(await page.locator('#controlled').getAttribute('cx'));
  // Run at Riquelme and keep the key down through the whole challenge.
  await page.keyboard.down('ArrowRight');
  const menu = page.getByRole('dialog');
  await expect(menu).toHaveAccessibleName('¡Se acerca BOC #10!', { timeout: 10000 });
  await page.keyboard.press('Enter');
  await expect(page.locator('body.cinematic')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page.locator('body.cinematic')).toBeHidden();
  await expect(page.locator('#outcome')).toContainText('Gambeta ganada');
  const after = await x();
  await expect.poll(x).toBeGreaterThan(after + 1);
  await page.keyboard.up('ArrowRight');
});

test('the pause button freezes the match until it is pressed again', async ({ page }) => {
  await page.goto('/?scene=player&kit=river');
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  await skipReferee(page);
  await expect(page.locator('body.cinematic')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page.locator('body.cinematic')).toBeHidden();
  const options = page.getByRole('button', { name: 'Opciones del partido' });
  await options.click();
  const pause = page.getByRole('dialog', { name: 'Opciones', exact: true });
  await expect(pause.getByRole('button', { name: 'Reanudar' })).toBeFocused();
  await expect(page.locator('#command')).toBeDisabled();
  const clock = (await page.locator('#clock').textContent()) ?? '';
  await page.waitForTimeout(2000);
  await expect(page.locator('#clock')).toHaveText(clock);
  // Game keys do nothing while paused.
  await page.keyboard.press('c');
  await expect(page.locator('#encounter')).toBeHidden();
  await page.keyboard.press('p');
  await expect(pause).toBeHidden();
  await expect(options).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#clock')).not.toHaveText(clock, { timeout: 5000 });
});

test('confirming a formation resumes the match with the new shape', async ({ page }) => {
  await page.goto('/?scene=player&kit=river');
  await skipKickoff(page, 'RIV');
  await page.keyboard.press('p');

  const clock = await page.locator('#clock').innerText();
  const options = page.getByRole('dialog', { name: 'Opciones', exact: true });
  const formation = options.getByRole('button', { name: 'Formación', exact: true });
  const dialog = page.getByRole('dialog', { name: 'Formación', exact: true });
  const current = dialog.getByRole('button', { name: '4-4-2', exact: true });
  const next = dialog.getByRole('button', { name: '4-3-3', exact: true });

  await page.keyboard.press('ArrowDown');
  await expect(formation).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dialog.getByRole('button', { name: /^4-/ })).toHaveCount(3);
  await expect(current).toBeFocused();
  await expect(current.locator('g').filter({ hasText: /^7$/ })).toHaveAttribute(
    'transform',
    'translate(29 55)',
  );
  await page.keyboard.press('ArrowRight');
  await expect(next).toBeFocused();
  await expect(next.locator('g').filter({ hasText: /^7$/ })).toHaveAttribute(
    'transform',
    'translate(8 57)',
  );
  await page.keyboard.press('Escape');
  await expect(options).toBeVisible();
  await expect(formation).toBeFocused();
  await expect(page.locator('#clock')).toHaveText(clock);

  await page.keyboard.press('Enter');
  await expect(current).toHaveAttribute('aria-current', 'true');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(options).toBeHidden();
  await expect(page.locator('#clock')).not.toHaveText(clock);

  await page.keyboard.press('p');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(next).toHaveAttribute('aria-current', 'true');
});

test('directions pressed during a cinematic move the carrier diagonally afterwards', async ({
  page,
}) => {
  await page.goto('/?scene=player&kit=river');
  await skipKickoff(page, 'RIV');
  const spot = () =>
    page.locator('#controlled').evaluate((marker) => ({
      x: Number(marker.getAttribute('cx')),
      y: Number(marker.getAttribute('cy')),
    }));
  /** Press both keys during a scene, release some, and measure the run that follows it.
   * @param {string[]} released */
  const runAfter = async (released) => {
    // Any scene but a completed pass, which already tracked the keys.
    await page.locator('#debug-header').dispatchEvent('click');
    await expect(page.locator('body.cinematic')).toBeVisible();
    await page.keyboard.down('ArrowRight');
    await page.keyboard.down('ArrowUp');
    for (const key of released) await page.keyboard.up(key);
    await page.keyboard.press('Space');
    await expect(page.locator('body.cinematic')).toBeHidden();
    const from = await spot();
    await expect.poll(async () => (await spot()).x).toBeGreaterThan(from.x + 0.5);
    const to = await spot();
    await page.keyboard.up('ArrowRight');
    await page.keyboard.up('ArrowUp');
    return { x: to.x - from.x, y: to.y - from.y };
  };
  const diagonal = await runAfter([]);
  expect(diagonal.y).toBeCloseTo(-diagonal.x, 1);
  expect((await runAfter(['ArrowUp'])).y).toBeCloseTo(0, 1);
});

test('the start menu holds the match until Start is pressed', async ({ page }) => {
  await page.goto('/?scene=player&kit=river');
  const menu = page.getByRole('dialog', { name: 'Futbol RPG' });
  await expect(menu).toBeVisible();
  await expect(page.locator('#loading')).toBeHidden();
  const start = page.getByRole('button', { name: 'Empezar', exact: true });
  await expect(start).toBeFocused();
  const clock = await page.locator('#clock').textContent();
  for (const key of ['c', 'x', 'p', 'Escape']) await page.keyboard.press(key);
  await page.waitForTimeout(1000);
  await expect(menu).toBeVisible();
  await expect(page.locator('#encounter')).toBeHidden();
  await expect(page.locator('body.cinematic')).toBeHidden();
  await expect(page.locator('#clock')).toHaveText(clock ?? '');
  await expect(page.locator('body')).not.toHaveClass(/paused/);
  await page.keyboard.press('Enter');
  await expect(menu).toBeHidden();
  await expect(page.locator('body')).toHaveClass(/referee/);
});

test('the start menu asks for the difficulty in every match', async ({ page }) => {
  await page.goto('/?scene=player&kit=river');
  await expect(page.getByRole('radio', { name: 'Regular' })).toBeChecked();
  // Left and Right move along the three modes and stop at the ends.
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('radio', { name: 'Fácil' })).toBeChecked();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Regular' })).toBeChecked();
  await page.getByText('Difícil', { exact: true }).click();
  await expect(page.getByRole('radio', { name: 'Difícil' })).toBeChecked();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Futbol RPG' })).toBeHidden();
  await page.reload();
  await expect(page.getByRole('radio', { name: 'Regular' })).toBeChecked();
});

test('the music starts with the match and stops while it is paused', async ({ page }) => {
  // Keep the looping track as it starts, so its state can be read.
  await page.addInitScript(() => {
    const source = globalThis.AudioBufferSourceNode.prototype;
    const { start } = source;
    source.start = function (...args) {
      if (this.loop) Object.assign(globalThis, { music: this });
      start.apply(this, args);
    };
  });
  const state = () => page.evaluate(() => Reflect.get(globalThis, 'music')?.context.state);
  await page.goto('/?scene=player&kit=river');
  await expect(page.getByRole('button', { name: 'Empezar', exact: true })).toBeVisible();
  await expect.poll(state).toBe('suspended');
  await startMatch(page);
  await expect.poll(state).toBe('running');
  await page.keyboard.press('p');
  await expect.poll(state).toBe('suspended');
  await page.keyboard.press('p');
  await expect.poll(state).toBe('running');
  // It repeats a stretch of the track, not the whole file.
  const loop = await page.evaluate(() => {
    const { loopStart, loopEnd, buffer } = Reflect.get(globalThis, 'music');
    return { loopStart, loopEnd, duration: buffer.duration };
  });
  expect(loop.loopStart).toBeGreaterThan(0);
  expect(loop.loopEnd).toBeGreaterThan(loop.loopStart);
  expect(loop.loopEnd).toBeLessThan(loop.duration);
});

test('the button and M silence the music, during a pause too', async ({ page }) => {
  // Keep the last volume wired to the speakers: the music's, as Phaser wires its own earlier.
  await page.addInitScript(() => {
    const node = globalThis.AudioNode.prototype;
    const connect = /** @type {Function} */ (node.connect);
    Object.assign(node, {
      connect(/** @type {unknown[]} */ ...args) {
        if (args[0] instanceof globalThis.AudioDestinationNode)
          Object.assign(globalThis, { master: this });
        return connect.apply(this, args);
      },
    });
  });
  const volume = () => page.evaluate(() => Reflect.get(globalThis, 'master').gain.value);
  await page.goto('/?scene=player&kit=river');
  await startMatch(page);
  const mute = page.getByRole('button', { name: 'Silenciar' });
  await expect(mute).toHaveAttribute('aria-pressed', 'false');
  expect(await volume()).toBe(1);
  await mute.click();
  await expect(mute).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(volume).toBe(0);
  // Space skips the referee instead of pressing the button again.
  await expect(page.locator('body.referee')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page.locator('body.referee')).toHaveCount(0);
  await expect(mute).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('p');
  await expect(page.locator('body')).toHaveClass(/paused/);
  await page.keyboard.press('m');
  await expect(mute).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(volume).toBe(1);
  await expect(page.locator('body')).toHaveClass(/paused/);
});

test('a goal plays its own track once, then the match music starts over', async ({ page }) => {
  // Count the tracks as they start and end. Only the match's own one loops.
  await page.addInitScript(() => {
    const tracks = { match: 0, goal: 0, goalEnded: 0 };
    Object.assign(globalThis, { tracks });
    const source = globalThis.AudioBufferSourceNode.prototype;
    const { start } = source;
    source.start = function (...args) {
      if (this.loop) tracks.match++;
      else {
        tracks.goal++;
        this.addEventListener('ended', () => tracks.goalEnded++);
      }
      start.apply(this, args);
    };
  });
  const tracks = () => page.evaluate(() => Reflect.get(globalThis, 'tracks'));
  const loaded = page.waitForResponse(/goal\.mp3/);
  await page.goto('/?scene=player&kit=river');
  await loaded;
  await skipKickoff(page, 'RIV');
  await expect.poll(tracks).toEqual({ match: 1, goal: 0, goalEnded: 0 });
  await page.evaluate(() => globalThis.document.getElementById('debug-celebrate')?.click());
  await expect.poll(tracks).toEqual({ match: 1, goal: 1, goalEnded: 0 });
  // Skipping its scenes cuts it.
  await page.keyboard.press('Space');
  await expect.poll(tracks).toEqual({ match: 2, goal: 1, goalEnded: 1 });
});

test('the referee whistles once at kickoff and once when awarding a restart', async ({ page }) => {
  // The kickoff pass is skipped before contact in each restart case.
  await page.addInitScript(() => {
    Object.assign(globalThis, { whistles: 0, restartDelay: 0 });
    const source = globalThis.AudioBufferSourceNode.prototype;
    const { start } = source;
    source.start = function (...args) {
      if (this.buffer && this.buffer.duration < 2)
        Object.assign(globalThis, { whistles: Reflect.get(globalThis, 'whistles') + 1 });
      // How long the match's looping track waits before it starts.
      if (this.loop)
        Object.assign(globalThis, { restartDelay: (args[0] ?? 0) - this.context.currentTime });
      start.apply(this, args);
    };
  });
  const whistles = () => page.evaluate(() => Reflect.get(globalThis, 'whistles'));
  const press = (/** @type {string} */ id) =>
    page.evaluate((name) => globalThis.document.getElementById(name)?.click(), id);
  const kickoffSound = page.waitForResponse(/pito-arbitro.*\.wav/);
  await page.goto('/?scene=player&kit=river');
  await kickoffSound;
  await startMatch(page);
  await expect(page.locator('body.referee')).toBeVisible();
  expect(await whistles()).toBe(0);
  await expect.poll(whistles).toBe(1);
  await expect(page.locator('body.referee')).toHaveCount(0);
  expect(await whistles()).toBe(1);

  for (const id of ['debug-corner', 'debug-foul', 'debug-penalty']) {
    const loaded = page.waitForResponse(/pito-arbitro.*\.wav/);
    await page.goto('/?scene=player&kit=river');
    await loaded;
    await skipKickoff(page, 'RIV');
    expect(await whistles()).toBe(0);
    await press(id);
    // A foul first shows the tackle.
    await expect(page.locator('body.referee')).toBeVisible({ timeout: 15000 });
    await expect.poll(whistles).toBe(1);
    await expect(page.locator('body.referee')).toHaveCount(0);
    expect(await whistles()).toBe(1);
  }
  await press('debug-foul-sound');
  await expect.poll(whistles).toBe(2);
  const delay = await page.evaluate(() => Reflect.get(globalThis, 'restartDelay'));
  // The sound itself and a second of silence.
  expect(delay).toBeGreaterThan(1.45);
  expect(delay).toBeLessThan(1.55);
});

test('the music changes when the rival takes the ball', async ({ page }) => {
  // Note the end of the repeated stretch of each looping track, which tells them apart.
  await page.addInitScript(() => {
    /** @type {number[]} */
    const loops = [];
    Object.assign(globalThis, { loops });
    const source = globalThis.AudioBufferSourceNode.prototype;
    const { start } = source;
    source.start = function (...args) {
      if (this.loop) loops.push(this.loopEnd);
      start.apply(this, args);
    };
  });
  const loops = () => page.evaluate(() => Reflect.get(globalThis, 'loops'));
  const loaded = page.waitForResponse(/rival\.mp3/);
  await page.goto('/?scene=player&kit=river');
  await loaded;
  await skipKickoff(page, 'RIV');
  await expect.poll(loops).toHaveLength(1);
  await giveBall(page, 'BOC #9');
  await expect.poll(async () => (await loops()).length).toBeGreaterThan(1);
  const [river, boca] = await loops();
  expect(boca).not.toBe(river);
});

test('the scoreboard gives each team its own row and pads single digits', async ({ page }) => {
  await page.goto('/?scene=player&kit=river');
  await startMatch(page);
  const score = page.locator('#score');
  await expect(score).toHaveText('0 – 0');
  await page.evaluate(async () => {
    const path = '/src/hud.js';
    const { showScore } = await import(path);
    showScore({ score: 2 }, { score: 11 });
  });
  await expect(score).toHaveText('2 – 11');
  await expect(page.locator('#home-goals')).toHaveClass('single');
  await expect(page.locator('#away-goals')).not.toHaveClass('single');
  const top = async (/** @type {string} */ id) =>
    Math.round((await page.locator(id).boundingBox())?.y ?? NaN);
  expect(await top('#home-goals')).toBe(await top('#home'));
  expect(await top('#away-goals')).toBe(await top('#away'));
  expect(await top('#away')).toBeGreaterThan(await top('#home'));
});

test('full time shows the final score and lets the player start a new match', async ({ page }) => {
  test.setTimeout(45000);
  await page.goto('/?scene=player&kit=river');
  await skipKickoff(page, 'RIV');

  const end = page.getByRole('dialog', { name: 'Final del partido' });
  const referee = page.locator('body.referee');
  const cinematic = page.locator('body.cinematic');
  const endHalf = () => page.locator('#debug-half-end').dispatchEvent('click');
  await endHalf();
  await expect(page.locator('#half')).toHaveText('2T', { timeout: 15000 });
  await expect(referee).toBeVisible();
  await expect(end).toBeHidden();
  await page.keyboard.press('Space');
  await expect(referee).toHaveCount(0);
  await expect(cinematic).toBeVisible();
  await page.keyboard.press('Space');
  await expect(cinematic).toHaveCount(0);
  await giveBall(page, 'RIV #2');
  await expect(page.locator('#number')).toHaveText('2');

  await endHalf();
  await expect(page.locator('#half')).toHaveText('Final', { timeout: 15000 });
  await expect(referee).toBeVisible();
  await expect(end).toBeHidden();
  await page.keyboard.press('Space');
  await expect(end).toBeVisible();
  await expect(end.locator('#match-end-score')).toHaveText('RIV 0 – 0 BOC');
  const again = end.getByRole('button', { name: 'Jugar otra vez' });
  await expect(again).toBeFocused();
  await again.click();

  await expect(page.getByRole('button', { name: 'Empezar', exact: true })).toBeFocused();
  await startMatch(page);
  await expect(page.locator('#half')).toHaveText('1T');
  await expect(page.locator('#score')).toHaveText('0 – 0');
  await expect(end).toBeHidden();
});

test('B shows the debug tools and no button covers the match', async ({ page }) => {
  await page.goto('/?scene=player&kit=river');
  const debug = page.locator('#debug');
  await expect(page.getByRole('button', { name: 'Empezar', exact: true })).toBeFocused();
  await page.keyboard.press('b');
  await expect(debug).toBeHidden();
  await skipReferee(page);
  await expect(page.getByRole('button', { name: /Debug|Saltar|×|ataque/ })).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(page.locator('body.cinematic')).toHaveCount(0);
  await page.keyboard.press('b');
  await expect(debug).toBeVisible();
  await page.keyboard.press('b');
  await expect(debug).toBeHidden();
});

test('the screen shows C with the ball and X while the rivals have it', async ({ page }) => {
  await page.goto('/?scene=player&kit=river');
  const play = page.getByRole('button', { name: 'C Pasar o patear' });
  const change = page.getByRole('button', { name: /X Cambiar #\d+/ });
  await skipReferee(page);
  await expect(play).toBeHidden();
  await page.keyboard.press('Space');
  await expect(play).toBeVisible();
  await expect(change).toBeHidden();
  await play.click();
  await expect(page.locator('#encounter')).toBeVisible();
  await page.keyboard.press('Escape');
  await giveBall(page, 'BOC #10');
  await expect(change).toBeVisible();
  await expect(play).toBeHidden();
  const before = await change.innerText();
  await change.click();
  await expect(change).not.toHaveText(before);
});
