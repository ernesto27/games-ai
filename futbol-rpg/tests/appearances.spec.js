import { test, expect } from '@playwright/test';
import { giveBall, skipKickoff, skipReferee, startMatch } from './kickoff.js';

test('inspect both teams, retry a missing strip and scrub a rival animation', async ({ page }) => {
  await page.route('**/src/roster.js*', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: `export const roster={BOC:{10:{animations:{tackle:{src:'/strip.svg',frames:2}}}}}`,
    }),
  );
  await page.route('**/strip.svg', (route) => route.abort(), { times: 1 });
  await page.goto('/sheet.html?kit=river');
  const player = page.locator('#player');
  await expect(player.locator('option')).toHaveCount(22);
  await player.selectOption('BOC-10');
  await expect(page.getByRole('alert')).toContainText('/strip.svg');
  await page.route('**/strip.svg', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="10" height="20" fill="red"/><rect x="10" width="10" height="20" fill="blue"/></svg>',
    }),
  );
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.locator('#title')).toContainText('Riquelme / BOC');
  await page.locator('#sequence').selectOption('tackle');
  const pixel = () =>
    page
      .locator('#cycle')
      .evaluate((/** @type {HTMLCanvasElement} */ el) =>
        Array.from(el.getContext('2d')?.getImageData(300, 260, 1, 1).data ?? []),
      );
  expect(await pixel()).toEqual([255, 0, 0, 255]);
  await page.locator('#frame').fill('23');
  expect(await pixel()).toEqual([0, 0, 255, 255]);
  await player.selectOption('RIV-10');
  await expect(page.locator('#title')).toContainText('Gallardo');
  await expect(page.locator('option[value=tackle]')).toHaveCount(0);
});

test('stadium draws shared outfield strips', async ({ page }) => {
  await page.route('**/src/roster.js*', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: `
 const strip=name=>({src:'/fixtures/'+name+'.svg',frames:1});
 export const roster={
 RIV:{10:{portrait:{src:'/fixtures/face.svg'},animations:{
  pass:strip('kick'),receive:strip('contact'),idle:strip('rest')
 }}},
 BOC:{10:{animations:{tackle:strip('slide')}}}
 };`,
    }),
  );
  await page.route('**/fixtures/*.svg', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="40"><rect width="20" height="40" fill="green"/></svg>',
    }),
  );
  await observeDraws(page, '/fixtures/');
  const open = async () => {
    await page.goto('/?scene=player&kit=river');
    await startMatch(page);
    await expect(page.getByRole('status')).toContainText('Canvas ready');
    await expect(page.locator('#name')).toHaveText('Gallardo');
  };
  await open();
  await page.keyboard.press('c');
  await page.getByRole('button', { name: /Pase / }).click();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  for (const file of ['face.svg', 'kick.svg', 'contact.svg', 'rest.svg'])
    await expect(page.locator('html')).toHaveAttribute('data-drawn', new RegExp(file), {
      timeout: 10000,
    });
  await open();
  await page.keyboard.down('ArrowRight');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.up('ArrowRight');
  await page.getByRole('button', { name: /Gambeta/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-drawn', /slide.svg/);
});

test('River and Boca number 9 show their own full-size concepts', async ({ page }) => {
  await page.goto('/sheet.html?kit=river&player=RIV-9');
  await expect(page.getByRole('heading', { name: /Enzo Francescoli/ })).toBeVisible();
  const art = page.getByRole('img', { name: /Francescoli/ });
  await expect(art).toBeVisible();
  await expect(art).toHaveJSProperty('naturalWidth', 1024);
  await expect(page.locator('#play')).toBeHidden();
  await page.setViewportSize({ width: 390, height: 844 });
  const bounds = await art.boundingBox();
  expect(bounds && bounds.x + bounds.width).toBeLessThanOrEqual(390);
  await page.locator('#player').selectOption('BOC-9');
  await expect(
    page.getByRole('heading', { name: /Martín Palermo.*Boca Juniors 2000/ }),
  ).toBeVisible();
  await expect(page.locator('#illustration')).toHaveAttribute(
    'src',
    './players/boca/palermo/portrait.webp',
  );
  await expect(page.locator('#play')).toBeHidden();
  await expect(art).toHaveCount(0);
});

test('River #9 has a static portrait for targeting', async ({ page }) => {
  await page.goto('/?scene=player&kit=river');
  await startMatch(page);
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  await page.keyboard.press('c');
  await page.locator('#pass-target').selectOption('8');
  await page.getByRole('button', { name: /Pase / }).click();
  const avatar = page.locator('#pass-info img');
  await expect(avatar).toHaveAttribute('src', /avatar\.png$/);
  await expect(avatar).toHaveJSProperty('naturalWidth', 1254);
  await page.keyboard.press('e');
  await expect(avatar).toHaveCount(0);
  await page.keyboard.press('q');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await expect(page.locator('#number')).toHaveText('9');
  await page.keyboard.press('c');
  await expect(page.locator('#attack')).toContainText('Francescoli #9');
});

test('Gallardo uses his own avatar and first touch', async ({ page }) => {
  await observeDraws(page, '/gallardo/');
  await page.goto('/?scene=player&kit=river');
  await skipReferee(page);
  await expect(page.locator('body.cinematic')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page.locator('body.cinematic')).toBeHidden();
  await passTo(page, 10);
  await expect(page.locator('#pass-info img')).toHaveAttribute('src', /gallardo\/avatar\.png$/);
  await page.keyboard.press('Enter');
  await expect(page.locator('body.cinematic')).toBeHidden({ timeout: 10000 });
  // A completed pass meets the ball on the front running sheet, not the side-on receive strip.
  const drawn = await page.locator('html').getAttribute('data-drawn');
  expect(drawn).toMatch(/run-front-v3\.webp/);
  expect(drawn).not.toMatch(/receive\.webp/);
  await expect(page.locator('#name')).toHaveText('Gallardo');
  await page.keyboard.press('c');
});

test('Francescoli receives and shoots with the shared River sprites', async ({ page }) => {
  await observeDraws(page, '/gallardo/');
  await page.goto('/?scene=player&kit=river');
  await skipKickoff(page, 'RIV');
  await passTo(page, 9);
  await page.keyboard.press('Enter');
  await expect(page.locator('body.cinematic')).toBeVisible();
  await expect(page.locator('body.cinematic')).toBeHidden({ timeout: 10000 });
  await expect(page.locator('#name')).toHaveText('Francescoli');
  for (const view of ['front', 'side'])
    await expect(page.locator('html')).toHaveAttribute(
      'data-drawn',
      new RegExp(`run-${view}-v3\\.webp`),
    );
  await page.keyboard.press('c');
  await page.getByRole('button', { name: /Tiro/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-drawn', /shoot-v2\.webp/);
});

for (const number of [7, 9])
  test(`River #${number} stays animated over the ball after the receiving touch`, async ({
    page,
  }) => {
    await observeDraws(page, '/gallardo/');
    await page.goto('/?scene=player&kit=river');
    await skipKickoff(page, 'RIV');
    await passTo(page, number);
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
    if (number === 7)
      await expect(page.locator('html')).toHaveAttribute('data-drawn', /run-front-v3\.webp/);
    await expect(page.locator('#number')).toHaveText(String(number));
    // Let the first touch and deceleration finish before checking the standing pose.
    await page.waitForTimeout(1100);
    // A rival who closes in pauses the preview; dismiss each challenge to watch him idle.
    const menu = page.getByRole('dialog');
    for (let i = 0; i < 3 && (await menu.isVisible()); i++) {
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
    }
    const canvas = page.locator('#game canvas');
    const pose = () =>
      canvas.evaluate((/** @type {HTMLCanvasElement} */ el) => {
        const ctx = el.getContext('2d');
        if (!ctx) throw new Error('Missing player canvas');
        const pixels = (/** @type {number} */ y) =>
          Array.from(ctx.getImageData(530, y, 220, 12).data);
        return { face: pixels(79), shoulders: pixels(183), boots: pixels(533) };
      });
    const before = await pose();
    await expect
      .poll(async () => (await pose()).shoulders, { timeout: 2000 })
      .not.toEqual(before.shoulders);
    const after = await pose();
    expect(after.face).toEqual(before.face);
    expect(after.boots).toEqual(before.boots);
  });

test('inspect the Salas running body from his portrait and return to it', async ({ page }) => {
  await page.goto('/sheet.html?kit=river&player=RIV-7');
  await page.getByRole('link', { name: 'Inspect motion' }).click();
  await expect(page.locator('#play')).toBeVisible();
  await expect(page.locator('#player')).toHaveValue('RIV-7');
  await page.locator('#frame').fill('9');
  await expect(page.locator('#count')).toHaveText('10 / 24');
  await page.getByRole('link', { name: 'View portrait' }).click();
  await expect(page.locator('#illustration')).toBeVisible();
});

test('Salas artwork follows River #7 across the sheet and both menus', async ({ page }) => {
  await page.goto('/sheet.html?kit=river&player=RIV-7');
  await expect(page.getByRole('heading', { name: /Marcelo Salas/ })).toBeVisible();
  await expect(page.getByRole('img', { name: /Marcelo Salas/ })).toHaveAttribute(
    'src',
    './players/river/salas/portrait.png',
  );
  await expect(page.locator('#concept-caption')).toContainText('Pass to #7');
  await page.locator('#player').selectOption('BOC-7');
  await expect(page.locator('#play')).toBeVisible();
  await expect(page.locator('#concept')).toBeHidden();
  await page.goto('/?scene=player&kit=river');
  await skipKickoff(page, 'RIV');
  // Astrada receives the kickoff. Give the ball to Gallardo, who passes to Salas.
  await page.keyboard.press('b');
  await page.locator('#recipient').selectOption('9');
  await page.keyboard.press('b');
  await passTo(page, 7);
  await expect(page.locator('#pass-info')).toContainText('Salas');
  await expect(page.locator('#pass-info img')).toHaveAttribute(
    'src',
    './players/river/salas/avatar.png',
  );
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await expect(page.locator('#name')).toHaveText('Salas');
  await page.keyboard.press('c');
  await expect(page.locator('#attack')).toContainText('Salas #7');
});

test('Riquelme appears on the rival sheet and only in encounters with BOC #10', async ({
  page,
}) => {
  const src = './players/boca/riquelme/portrait.png';
  await page.goto('/sheet.html?kit=river&player=BOC-10');
  await expect(
    page.getByRole('heading', { name: /Juan Román Riquelme.*Boca Juniors 2000/ }),
  ).toBeVisible();
  await expect(page.locator('#illustration')).toHaveAttribute('src', src);
  await expect(page.locator('#concept-caption')).toContainText('BOC #10');
  const head = page.waitForResponse('**/players/boca/riquelme/head.png');
  const turn = page.waitForResponse('**/players/boca/riquelme/turn.png');
  await page.goto('/?scene=player&kit=river');
  await startMatch(page);
  expect((await head).ok()).toBe(true);
  expect((await turn).ok()).toBe(true);
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  await page.keyboard.down('ArrowRight');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await page.keyboard.up('ArrowRight');
  await expect(page.locator('#rival-name')).toHaveText('Juan Román Riquelme');
  await page.keyboard.press('Escape');
  await page.keyboard.down('ArrowLeft');
  await expect
    .poll(async () => Number(await page.locator('#controlled').getAttribute('cx')))
    .toBeLessThan(53);
  await page.keyboard.up('ArrowLeft');
  await page.keyboard.press('c');
  await expect(dialog).toBeVisible();
  await expect(page.locator('#rival-name')).toBeEmpty();
});

test('Riquelme uses the shared Boca sprites in the motion sheet and stadium', async ({ page }) => {
  await observeDraws(page, '/boca/riquelme/');
  await page.goto('/sheet.html?kit=river&player=BOC-10&motion=1');
  await expect(page.locator('#play')).toBeVisible();
  for (const [action, file] of [
    ['pass', 'pass-ground.webp'],
    ['dribble', 'dribble.webp'],
    ['shoot', 'shoot.webp'],
  ]) {
    await page.locator('#sequence').selectOption(action);
    await expect(page.locator('html')).toHaveAttribute(
      'data-drawn',
      new RegExp(file.replace('.', '\\.')),
    );
  }

  await page.goto('/?scene=player&kit=river');
  await skipKickoff(page, 'RIV');
  await page.keyboard.press('b');
  await page.getByRole('combobox', { name: 'Give ball to' }).selectOption({ label: 'BOC #10' });
  await expect(page.locator('#name')).toHaveText('Riquelme');
  await expect(page.locator('html')).toHaveAttribute('data-drawn', /run-front\.webp/);
});

test('River #1 cannot receive a pass and kicks the ball out after collection', async ({ page }) => {
  const art = './players/river/burgos/';
  await page.goto('/sheet.html?kit=river&player=RIV-1');
  await expect(page.getByRole('img', { name: /Germán Burgos.*number 1 / })).toBeVisible();
  await expect(page.locator('#illustration')).toHaveAttribute('src', art + 'portrait.png');
  await page.goto('/?scene=player&kit=river');
  await startMatch(page);
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  await page.keyboard.press('c');
  await expect(page.locator('#pass-target option[value="0"]')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.keyboard.press('b');
  await page.locator('#recipient').selectOption('0');
  await expect(page.locator('#name')).toHaveText('Burgos');
  await expect(page.locator('#pass-spots circle')).toHaveCount(10);
  const send = page.locator('#pass-confirm');
  await expect(send).toHaveText(/Sacar al #/);
  await page.keyboard.press('q');
  await expect(send).toHaveText(/Sacar al #/);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /Pase / }).click();
  await expect(send).toHaveText(/Sacar al #/);
  const number = (await send.innerText()).split('#')[1];
  await send.click();
  await expect(page.locator('body.cinematic')).toBeVisible();
  await expect(page.locator('#number')).toHaveText(number);
  await expect(page.locator('#outcome')).toContainText('Pase completo');
});

test('River #11 shows Berti on his sheet and pass selector', async ({ page }) => {
  await page.goto('/sheet.html?kit=river&player=RIV-11');
  await expect(page.locator('#title')).toContainText('Sergio Berti');
  await expect(page.locator('#illustration')).toHaveAttribute(
    'src',
    './players/river/berti/portrait.png',
  );
  await expect(page.locator('#concept')).toBeVisible();
  await page.goto('/?scene=player&kit=river');
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  await skipReferee(page);
  await expect(page.locator('body.cinematic')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page.locator('body.cinematic')).toBeHidden();
  await page.keyboard.press('c');
  await page.locator('#choices button').filter({ hasText: 'Pase' }).click();
  await page.locator('#pass-spots circle[cy="60"]').click();
  await expect(page.locator('#pass-info')).toContainText('#11 · Berti');
  await expect(page.locator('#pass-info img')).toHaveAttribute(
    'src',
    './players/river/berti/avatar.png',
  );
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await expect(page.locator('#name')).toHaveText('Berti');
  await page.keyboard.press('c');
  await expect(page.locator('#attack')).toContainText('Berti #11');
});

test('the opening pass is brought down and cuts to live play', async ({ page }) => {
  // Gallardo kicks off back to Astrada, who traps it. The old first touch never plays.
  await observeDraws(page, '/astrada/');
  await page.goto('/?scene=player&kit=river');
  await skipReferee(page);
  await expect(page.locator('body.cinematic')).toBeVisible();
  await expect(page.locator('body.cinematic')).toBeHidden({ timeout: 10000 });
  await expect(page.locator('#number')).toHaveText('5');
  const drawn = await page.locator('html').getAttribute('data-drawn');
  expect(drawn).toMatch(/trap-stadium\.webp/);
  expect(drawn).not.toMatch(/receive\.png/);
});

test('Salas uses the shared River pass strip', async ({ page }) => {
  await observeDraws(page, '/francescoli/');
  await page.goto('/?scene=player&kit=river');
  await skipKickoff(page, 'RIV');
  await passTo(page, 9);
  await page.keyboard.press('Enter');
  await expect(page.locator('body.cinematic')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-drawn', /pass-v2\.webp/);
  await expect(page.locator('body.cinematic')).toBeHidden();
  await expect(page.locator('#name')).toHaveText('Francescoli');
});

test('the River match is played in front of the Monumental', async ({ page }) => {
  await observeDraws(page, '/scenes/');
  await page.goto('/?scene=player&kit=river');
  await startMatch(page);
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  await expect(page.locator('html')).toHaveAttribute('data-drawn', /monumental\.webp/);
});

test("the debug tools play River's drawn interception without changing the match", async ({
  page,
}) => {
  await observeDraws(page, '/astrada/');
  await page.goto('/?scene=player&kit=river');
  await skipKickoff(page, 'RIV');
  const outcome = await page.locator('#outcome').textContent();
  await page.keyboard.press('b');
  await page.getByRole('button', { name: 'Play River interception' }).click();
  await expect(page.locator('body.cinematic')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-drawn', /intercept-stadium\.webp/);
  await expect(page.locator('body.cinematic')).toBeHidden();
  await expect(page.locator('#outcome')).toHaveText(outcome ?? '');
  await expect(page.locator('#number')).toHaveText('5');
});

test("the debug tools play River's goal celebration without changing the score", async ({
  page,
}) => {
  await observeDraws(page, '/astrada/');
  await page.goto('/?scene=player&kit=river');
  await skipKickoff(page, 'RIV');
  await page.keyboard.press('b');
  await page.getByRole('button', { name: 'Play River goal celebration' }).click();
  await expect(page.locator('body.cinematic')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-drawn', /celebrate-stadium\.webp/);
  await expect(page.locator('body.cinematic')).toBeHidden({ timeout: 10000 });
  await expect(page.locator('#number')).toHaveText('5');
  await expect(page.locator('#outcome')).toHaveText('Pase completo · RIV #5');
});

test("the debug tools play River's header without changing the match", async ({ page }) => {
  await observeDraws(page, '/astrada/');
  await page.goto('/?scene=player&kit=river');
  await skipKickoff(page, 'RIV');
  await page.keyboard.press('b');
  await page.getByRole('button', { name: 'Play River header' }).click();
  await expect(page.locator('body.cinematic')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-drawn', /header-stadium\.webp/);
  await expect(page.locator('body.cinematic')).toBeHidden({ timeout: 10000 });
  await expect(page.locator('#number')).toHaveText('5');
  await expect(page.locator('#outcome')).toHaveText('Pase completo · RIV #5');
});

test('the debug tools force a River corner that must be taken', async ({ page }) => {
  await page.goto('/?scene=player&kit=river');
  await skipKickoff(page, 'RIV');
  await page.keyboard.press('b');
  await page.getByRole('button', { name: 'Force River corner' }).click();
  await expect(page.locator('body.referee')).toHaveCount(1);
  await expect(page.locator('#pass-heading')).toHaveText('Córner · Pasar a');
  await expect(page.locator('#pass-back')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.locator('#pass-picker')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('body.cinematic')).toBeVisible();
});

test("a rival corner lets the user's keeper answer the header", async ({ page }) => {
  const menu = page.locator('#encounter');
  // The marker cuts out some crosses, so give corners until one is met.
  for (let i = 0; i < 6; i++) {
    await page.goto('/?scene=player&kit=river');
    await skipKickoff(page, 'RIV');
    // Each wait draws a different cross.
    await page.waitForTimeout(100 * i);
    await page.locator('#debug-rival-corner').dispatchEvent('click');
    await expect(page.locator('body.referee')).toHaveCount(1);
    for (let step = 0; step < 24 && !(await menu.isVisible()); step++) {
      await page.waitForTimeout(250);
      if (await page.locator('body.cinematic').count()) await page.keyboard.press('Space');
      if (/Pase cortado|Pelota suelta/.test(await page.locator('#outcome').innerText())) break;
    }
    if (await menu.isVisible()) break;
  }
  await expect(menu).toHaveAccessibleName(/^¡Cabecea BOC #\d+!$/);
  await expect(menu.getByRole('button')).toHaveText(['Atajar', 'Despejar']);
  await page.keyboard.press('Escape');
  await expect(menu).toBeVisible();
  await menu.getByRole('button', { name: 'Atajar' }).click();
  await expect(menu).toBeHidden();
  await expect(page.locator('body.cinematic')).toHaveCount(1);
});

test('the menu opens over the area scene, and Escape returns to live play', async ({ page }) => {
  await page.goto('/?scene=player&kit=river');
  await skipKickoff(page, 'RIV');
  const menu = page.getByRole('dialog');
  const canvas = page.locator('#game canvas');
  /** The turf's colour beside the scoreboard, which only the area scene paints this green. */
  const turf = () =>
    canvas.evaluate((/** @type {HTMLCanvasElement} */ element) => {
      const pixel = element.getContext('2d')?.getImageData(1100, 440, 1, 1).data;
      return pixel ? [...pixel.slice(0, 3)].join() : '';
    });
  // The marker may cut a cross out, so take corners until one arrives.
  for (let i = 0; i < 6; i++) {
    await page.locator('#debug-corner').dispatchEvent('click');
    await expect(page.locator('#pass-picker')).toBeVisible();
    await page.keyboard.press('e');
    await page.keyboard.press('Enter');
    await expect(page.locator('body.cinematic')).toBeVisible();
    // Skipping from the kick must still leave the area scene behind the menu.
    await page.keyboard.press('Space');
    await expect(page.locator('body.cinematic')).toBeHidden();
    const outcome = (await page.locator('#outcome').textContent()) ?? '';
    if (outcome.startsWith('Pase completo')) break;
  }
  await expect(menu).toHaveAccessibleName('¡Córner! ¿Cabezazo o control?');
  const held = await turf();
  const [red, green, blue] = held.split(',').map(Number);
  expect(green).toBeGreaterThan(red);
  expect(red).toBeGreaterThan(blue + 40);
  await page.waitForTimeout(300);
  expect(await turf()).toBe(held);
  await page.keyboard.press('Escape');
  // His markers may close in at once with a menu of their own, over live play.
  await expect.poll(turf).not.toBe(held);
});

test('Salas uses his own stadium shot', async ({ page }) => {
  await observeDraws(page, '/salas/');
  await page.goto('/?scene=player&kit=river');
  await skipKickoff(page, 'RIV');
  await giveBall(page, 'RIV #7');
  await page.keyboard.press('c');
  await page.getByRole('button', { name: /Tiro/ }).click();
  await expect(page.locator('body.cinematic')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-drawn', /shot-stadium\.webp/);
  // A goal and its celebration take almost 11 s.
  await expect(page.locator('body.cinematic')).toBeHidden({ timeout: 15000 });
  await expect(page.locator('#outcome')).toContainText(/Tiro bloqueado|Atajada|Despeje|Afuera|Gol/);
});

test('Salas keeps his full sprites after beating a tackle', async ({ page }) => {
  await observeDraws(page, ['/gallardo/', '/salas/']);
  await page.goto('/?scene=player&kit=river');
  await skipKickoff(page, 'RIV');
  await giveBall(page, 'RIV #7');
  await page.keyboard.down('ArrowRight');
  const menu = page.getByRole('dialog');
  await expect(menu).toHaveAccessibleName('¡Se acerca BOC #10!', { timeout: 10000 });
  await page.keyboard.up('ArrowRight');
  await menu.getByRole('button', { name: /Gambeta/ }).click();
  await expect(page.locator('body.cinematic')).toBeVisible();
  await expect(page.locator('body.cinematic')).toBeHidden({ timeout: 10000 });
  await expect(page.locator('#outcome')).toContainText('Gambeta ganada');
  await expect(page.locator('#name')).toHaveText('Salas');
  await expect(page.locator('html')).toHaveAttribute('data-drawn', /run-front-v3\.webp/);
  await expect(page.locator('html')).not.toHaveAttribute('data-drawn', /turn\.png/);
});

test('a refused decode does not stop loaded art from playing', async ({ page }) => {
  // Chrome refuses decode() once its decode cache is full, even for a valid file.
  await page.addInitScript(() => {
    const { prototype } = globalThis.HTMLImageElement;
    const decode = prototype.decode;
    /** @this {HTMLImageElement} */
    prototype.decode = function () {
      return this.src.endsWith('/francescoli/turn.png')
        ? Promise.reject(new globalThis.DOMException('Cannot decode', 'EncodingError'))
        : decode.call(this);
    };
  });
  await page.goto('/?scene=player&kit=river');
  await startMatch(page);
  await expect(page.getByRole('status')).toContainText('Canvas ready');
});

test('Salas retries a missing sheet and draws both full sprites before the rear-view fallback', async ({
  page,
}) => {
  await page.route('**/gallardo/run-front-v3.webp', (route) => route.abort(), { times: 1 });
  await observeDraws(page, ['/gallardo/', '/salas/']);
  await page.goto('/sheet.html?kit=river&player=RIV-7&motion=1');
  await expect(page.getByRole('alert')).toContainText('run-front-v3.webp');
  await expect(page.locator('#play')).toBeHidden();
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.locator('#play')).toBeVisible();
  // The first two standing views must draw without a separate head overlay.
  await expect(page.locator('html')).toHaveAttribute(
    'data-drawn',
    /^run-front-v3\.webp,run-side-v3\.webp,head\.png/,
  );
});

/** @param {import('@playwright/test').Page} page @param {string | string[]} folder */
function observeDraws(page, folder) {
  // Observe actual canvas draws, since every file is preloaded before kickoff.
  return page.addInitScript((folder) => {
    const folders = Array.isArray(folder) ? folder : [folder];
    const drawn = new Set();
    const ctx = globalThis.CanvasRenderingContext2D.prototype;
    ctx.drawImage = new Proxy(ctx.drawImage, {
      apply(original, self, args) {
        const result = Reflect.apply(original, self, args);
        const image = args[0];
        if (
          image instanceof globalThis.HTMLImageElement &&
          folders.some((path) => image.src.includes(path))
        ) {
          drawn.add(image.src.split('/').pop());
          globalThis.document.documentElement.dataset.drawn = [...drawn].join(',');
        }
        return result;
      },
    });
  }, folder);
}

/** @param {import('@playwright/test').Page} page @param {number} number */
async function passTo(page, number) {
  await page.keyboard.press('c');
  await page.locator('#choices button').filter({ hasText: 'Pase' }).click();
  const target = page.locator('#pass-info');
  const count = await page.locator('#pass-spots circle').count();
  for (let i = 0; i < count && !(await target.innerText()).includes('#' + number + ' ·'); i++)
    await page.keyboard.press('e');
  await expect(target).toContainText('#' + number + ' ·');
}

test('the loading screen counts up to the match, or gives way to Retry', async ({ page }) => {
  const percent = async () =>
    parseInt((await page.locator('#loading-percent').textContent()) ?? '');
  let broken = false;
  await page.route(/\/players\/.*\.(webp|png)$/, async (route) => {
    if (broken) return route.abort();
    await page.waitForTimeout(150);
    return route.continue();
  });
  await page.goto('/?scene=player&kit=river');
  const screen = page.locator('#loading');
  await expect(screen).toBeVisible();
  await expect.poll(percent).toBeGreaterThan(10);
  const early = await percent();
  await expect.poll(percent, { timeout: 20000 }).toBeGreaterThan(early);
  await expect(screen).toBeHidden({ timeout: 20000 });
  await startMatch(page);
  await expect(page.locator('body.cinematic')).toBeVisible();

  broken = true;
  await page.reload();
  await expect(page.locator('#retry')).toBeVisible();
  await expect(screen).toBeHidden();
});

test('a foul brings the referee, then a free kick that must be taken', async ({ page }) => {
  await page.goto('/?scene=player&kit=river');
  await skipKickoff(page, 'RIV');
  await page.locator('#debug-foul').dispatchEvent('click');
  await expect(page.locator('body.cinematic')).toBeVisible();
  await expect(page.locator('body.referee')).toHaveCount(1, { timeout: 10000 });
  await page.keyboard.press('Space');
  const menu = page.getByRole('dialog');
  await expect(menu).toHaveAccessibleName('¡Tiro libre! ¿Pase o tiro?');
  await expect(page.locator('#outcome')).toContainText('Falta');
  await expect(page.locator('body.referee')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(menu).toBeVisible();
  await menu.getByRole('button', { name: /Tiro/ }).click();
  await expect(menu).toBeHidden();
  await expect(page.locator('body.cinematic')).toBeVisible();
});
