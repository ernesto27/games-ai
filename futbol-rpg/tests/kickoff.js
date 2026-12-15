import { expect } from '@playwright/test';

/** Practice play, and every New attack, opens with an automatic pass from the centre spot
 * to #7. Skip its cinematic so #7 takes the ball and control, standing near (38.5, 34).
 * @param {import('@playwright/test').Page} page
 * @param {string} team The home team's short name, `BAY` or `RIV`. */
export async function skipKickoff(page, team = 'BAY') {
  await expect(page.getByRole('status')).toContainText('Canvas ready');
  await expect(page.locator('#playback')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page.locator('#playback')).toBeHidden();
  await expect(page.locator('#outcome')).toHaveText(`Pass complete · ${team} #7`);
  await expect(page.locator('#number')).toHaveText('7');
}

/** The receiving touch carries #7 a few centimetres after the pass. Wait until he stands
 * still and return his map position.
 * @param {import('@playwright/test').Page} page */
export async function settledCarrier(page) {
  const marker = page.locator('#controlled');
  const read = async () => `${await marker.getAttribute('cx')},${await marker.getAttribute('cy')}`;
  let last = await read();
  await expect
    .poll(async () => {
      const now = await read();
      const still = now === last;
      last = now;
      return still;
    })
    .toBe(true);
  const [x, y] = last.split(',').map(Number);
  return { x, y };
}
