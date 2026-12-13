import { test, expect } from '@playwright/test';

test('inspect both teams, retry a missing strip and scrub a rival animation', async ({ page }) => {
  await page.route('**/src/roster.js*', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: `export const roster={BOC:{10:{name:'Visitor',animations:{tackle:{src:'/strip.svg',frames:2}}}}}`,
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
  await expect(page.locator('#title')).toContainText('Visitor / BOC');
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
  await expect(page.locator('#title')).toContainText('Luna');
  await expect(page.locator('option[value=tackle]')).toHaveCount(0);
});

test('stadium draws the passer, receiver, rival tackle and save from their own files', async ({
  page,
}) => {
  await page.route('**/src/roster.js*', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: `
 const strip=name=>({src:'/fixtures/'+name+'.svg',frames:1});
 export const roster={
 RIV:{10:{name:'Captain',portrait:{src:'/fixtures/face.svg'},animations:{pass:strip('kick')}},
 8:{animations:{receive:strip('contact'),idle:strip('rest')}}},
 BOC:{10:{animations:{tackle:strip('slide')}},1:{animations:{save:strip('catch')}}}
 };`,
    }),
  );
  await page.route('**/fixtures/*.svg', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="40"><rect width="20" height="40" fill="green"/></svg>',
    }),
  );
  // Observe actual canvas draws, since every file is preloaded before kickoff.
  await page.addInitScript(() => {
    const drawn = new Set();
    const ctx = globalThis.CanvasRenderingContext2D.prototype;
    ctx.drawImage = new Proxy(ctx.drawImage, {
      apply(original, self, args) {
        const result = Reflect.apply(original, self, args);
        const image = args[0];
        if (image instanceof globalThis.HTMLImageElement && image.src.includes('/fixtures/')) {
          drawn.add(image.src.split('/').pop());
          globalThis.document.documentElement.dataset.drawn = [...drawn].join(',');
        }
        return result;
      },
    });
  });
  const open = async () => {
    await page.goto('/?scene=player&kit=river');
    await expect(page.getByRole('status')).toContainText('Canvas ready');
    await expect(page.locator('#name')).toHaveText('Captain');
  };
  await open();
  await page.keyboard.press('c');
  await page.getByRole('button', { name: /Pass / }).click();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute(
    'data-drawn',
    'face.svg,kick.svg,contact.svg,rest.svg',
    { timeout: 10000 },
  );
  await open();
  await page.keyboard.down('ArrowRight');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.up('ArrowRight');
  await page.getByRole('button', { name: /Dribble/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-drawn', /slide.svg/);
  await open();
  await page.keyboard.press('c');
  await page.getByRole('button', { name: /Shoot/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-drawn', /catch.svg/);
});

test('River number 9 shows the full-size Francescoli concept only on his sheet', async ({
  page,
}) => {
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
  await expect(page.locator('#play')).toBeVisible();
  await expect(art).toHaveCount(0);
});

test('River #9 has distinct static portraits for targeting and commands', async ({ page }) => {
  await page.goto('/?scene=player&kit=river');
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  await page.keyboard.press('c');
  await page.locator('#pass-target').selectOption('8');
  await page.getByRole('button', { name: /Pass / }).click();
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
  await expect(page.locator('#attack img')).toHaveAttribute('src', /menu\.png$/);
  await expect(page.locator('#attack img')).toHaveJSProperty('naturalWidth', 1254);
});

for (const number of [7, 9])
  test(`River #${number} stays animated over the ball after the receiving touch`, async ({
    page,
  }) => {
    await page.goto('/?scene=player&kit=river');
    await expect(page.getByRole('status')).toContainText('Canvas ready');
    await page.keyboard.press('c');
    await page.locator('#pass-target').selectOption(String(number - 1));
    await page.getByRole('button', { name: /Pass / }).click();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Space');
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

test('Salas artwork follows River #7 across the sheet and both menus', async ({ page }) => {
  await page.goto('/sheet.html?kit=river&player=RIV-7');
  await expect(page.getByRole('heading', { name: /Marcelo Salas/ })).toBeVisible();
  await expect(page.getByRole('img', { name: /Marcelo Salas/ })).toHaveAttribute(
    'src',
    '/players/river/salas/portrait.png',
  );
  await expect(page.locator('#concept-caption')).toContainText('Pass to #7');
  await page.locator('#player').selectOption('BOC-7');
  await expect(page.locator('#play')).toBeVisible();
  await expect(page.locator('#concept')).toBeHidden();
  await page.goto('/?scene=player&kit=river');
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  await page.keyboard.press('c');
  await page.getByRole('button', { name: /Pass / }).click();
  await expect(page.locator('#pass-info')).toContainText('Salas');
  await expect(page.locator('#pass-info img')).toHaveAttribute(
    'src',
    '/players/river/salas/avatar.png',
  );
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await expect(page.locator('#name')).toHaveText('Salas');
  await page.keyboard.press('c');
  await expect(page.locator('#attack')).toContainText('Salas #7');
  await expect(page.locator('#attack img')).toHaveAttribute('src', '/players/river/salas/menu.png');
});

test('Riquelme appears on the rival sheet and only in encounters with BOC #10', async ({
  page,
}) => {
  const src = '/players/boca/riquelme/portrait.png';
  await page.goto('/sheet.html?kit=river&player=BOC-10');
  await expect(
    page.getByRole('heading', { name: /Juan Román Riquelme.*Boca Juniors 2000/ }),
  ).toBeVisible();
  await expect(page.locator('#illustration')).toHaveAttribute('src', src);
  await expect(page.locator('#concept-caption')).toContainText('BOC #10');
  const head = page.waitForResponse('**/players/boca/riquelme/head.png');
  const turn = page.waitForResponse('**/players/boca/riquelme/turn.png');
  await page.goto('/?scene=player&kit=river');
  expect((await head).ok()).toBe(true);
  expect((await turn).ok()).toBe(true);
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  await page.keyboard.down('ArrowRight');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await page.keyboard.up('ArrowRight');
  await expect(page.locator('#rival-name')).toHaveText('Juan Román Riquelme');
  await expect(page.locator('#rival-art img')).toHaveAttribute('src', src);
  await page.keyboard.press('Escape');
  await page.keyboard.down('ArrowLeft');
  await expect
    .poll(async () => Number(await page.locator('#controlled').getAttribute('cx')))
    .toBeLessThan(53);
  await page.keyboard.up('ArrowLeft');
  await page.keyboard.press('c');
  await expect(dialog).toBeVisible();
  await expect(page.locator('#rival-art img')).toHaveCount(0);
  await expect(page.locator('#rival-name')).toBeEmpty();
});

test('River #1 cannot receive a pass and chooses a throw or kick after collection', async ({
  page,
}) => {
  const art = '/players/river/burgos/';
  await page.goto('/sheet.html?kit=river&player=RIV-1');
  await expect(page.getByRole('img', { name: /Germán Burgos.*number 1 / })).toBeVisible();
  await expect(page.locator('#illustration')).toHaveAttribute('src', art + 'portrait.png');
  await page.goto('/?scene=player&kit=river');
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  await page.keyboard.press('c');
  await expect(page.locator('#pass-target option[value="0"]')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Debug' }).click();
  await page.locator('#recipient').selectOption('0');
  await expect(page.locator('#name')).toHaveText('Burgos');
  await expect(page.locator('#pass-spots circle')).toHaveCount(10);
  const send = page.locator('#pass-confirm');
  await expect(send).toHaveText(/Throw to #/);
  await page.keyboard.press('q');
  await expect(send).toHaveText(/Kick to #/);
  await page.keyboard.press('Escape');
  await expect(page.locator('#attack img')).toHaveAttribute('src', art + 'menu.png');
  await page.getByRole('button', { name: /Pass / }).click();
  await expect(send).toHaveText(/Throw to #/);
  const number = (await send.innerText()).split('#')[1];
  await send.click();
  await expect(page.locator('#playback')).toBeVisible();
  await expect(page.locator('#number')).toHaveText(number);
  await expect(page.locator('#outcome')).toContainText('Pass complete');
});

test('River #11 shows Berti on his sheet, pass selector and command menu', async ({ page }) => {
  await page.goto('/sheet.html?kit=river&player=RIV-11');
  await expect(page.locator('#title')).toContainText('Sergio Berti');
  await expect(page.locator('#illustration')).toHaveAttribute(
    'src',
    '/players/river/berti/portrait.png',
  );
  await expect(page.locator('#concept')).toBeVisible();
  await page.goto('/?scene=player&kit=river');
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  await expect(page.locator('#playback')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page.locator('#playback')).toBeHidden();
  await page.keyboard.press('c');
  await page.locator('#choices button').filter({ hasText: 'Pass' }).click();
  await page.locator('#pass-spots circle[cy="60"]').click();
  await expect(page.locator('#pass-info')).toContainText('#11 · Berti');
  await expect(page.locator('#pass-info img')).toHaveAttribute(
    'src',
    '/players/river/berti/avatar.png',
  );
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await expect(page.locator('#name')).toHaveText('Berti');
  await page.keyboard.press('c');
  await expect(page.locator('#attack')).toContainText('Berti #11');
  await expect(page.locator('#attack-art img')).toHaveAttribute(
    'src',
    '/players/river/berti/menu.png',
  );
});
