import { expect } from '@playwright/test';

/** Press Start on the menu that opens every match.
 * @param {import('@playwright/test').Page} page */
export async function startMatch(page) {
  await page.getByRole('button', { name: 'Empezar', exact: true }).click();
}

/** The referee whistles before a River match kicks off. Press Start, then skip him so the
 * kickoff pass plays.
 * @param {import('@playwright/test').Page} page */
export async function skipReferee(page) {
  await startMatch(page);
  await expect(page.locator('body.cinematic')).toBeVisible();
  const referee = page.locator('body.referee');
  if (!(await referee.count())) return;
  await page.keyboard.press('Space');
  await expect(referee).toHaveCount(0);
  await expect(page.locator('body.cinematic')).toBeVisible();
}

/** Practice play, and every New attack, opens with an automatic pass from the centre spot
 * back to the closest teammate at least 10 m behind it: #7 for BAY, standing near
 * (38.5, 34), and Astrada (#5) for River. Skip its cinematic so he takes the ball and control.
 * @param {import('@playwright/test').Page} page
 * @param {string} team The home team's short name, `BAY` or `RIV`. */
export async function skipKickoff(page, team = 'BAY') {
  const receiver = team === 'RIV' ? '5' : '7';
  // The status line is hidden during play, so find it by id.
  await expect(page.locator('#status')).toContainText('Canvas ready');
  await skipReferee(page);
  await page.keyboard.press('Space');
  await expect(page.locator('body.cinematic')).toBeHidden();
  await expect(page.locator('#outcome')).toHaveText(`Pase completo · ${team} #${receiver}`);
  await expect(page.locator('#number')).toHaveText(receiver);
}

/** Hand the ball to a player through the debug tools, such as `RIV #7`, where he stands.
 * @param {import('@playwright/test').Page} page @param {string} label */
export async function giveBall(page, label) {
  await page.keyboard.press('b');
  await page.getByRole('combobox', { name: 'Give ball to' }).selectOption({ label });
  await page.keyboard.press('b');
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

/** Take the opening kickoff again, through the debug tools.
 * @param {import('@playwright/test').Page} page */
export async function restartAttack(page) {
  await page.keyboard.press('b');
  await page.getByRole('button', { name: 'New attack' }).click();
  await page.keyboard.press('b');
}
