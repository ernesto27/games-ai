import { expect, test } from 'vitest';
import { preview } from './fixture.js';
import { answerShot, createMatch, createRunner, newAttack, snapshot } from '../src/simulation.js';
import { checkEncounter, commands, finishEncounter, pendingShot } from '../src/encounters.js';
import { planPlay } from '../src/ai.js';
import { sequence, shotWindup } from '../src/director.js';
import { driveShot, specials } from '../src/techniques.js';
import { driveShotMs, stadiumReadyMs } from '../src/director.js';
import { preview as game } from '../src/match.js';
import { selectKit } from '../src/kits.js';

const [step, thread] = specials;

test('the keeper saves the regular shot without a special', () => {
  const match = createMatch(preview);
  const shots = commands.filter((command) => command.name === 'Shoot');
  expect(shots).toEqual([{ name: 'Shoot', cost: 12 }, driveShot]);
  checkEncounter(match, true);
  expect(finishEncounter(match, shots[0])).toBe(true);
  expect(match.lastAction?.outcome).toBe('Saved');
  expect(match.lastAction?.technique).toBeUndefined();
  expect(match.lastAction?.counter).toBeUndefined();
  expect(match.players[9].energy).toBe(66);
  // The keeper pays 6 for the dive, never a special counter.
  expect(match.players[11].energy).toBe(94);
});

test('keepers and exhausted players cannot spend energy on outfield techniques', () => {
  for (const id of [0, 9]) {
    const match = createMatch(preview);
    match.controlledId = id;
    match.ball.ownerId = id;
    if (id === 9) match.players[id].energy = 11;
    checkEncounter(match, true);
    const before = snapshot(match);
    expect(finishEncounter(match, step)).toBe(false);
    expect(finishEncounter(match, thread, 6)).toBe(false);
    expect(match).toEqual(before);
  }
});

test('only the first eligible opponent uses Iron Slide, before their own duel', () => {
  const match = createMatch(preview);
  for (const id of [12, 13, 14]) Object.assign(match.players[id], { x: 54 + (id - 12), y: 34 });
  match.players[12].energy = 9;
  checkEncounter(match, false);
  finishEncounter(match, step);
  const result = match.lastAction;
  if (!result) throw new Error('Expected dribble');
  expect(result.counter).toEqual({ title: 'Iron Slide', playerId: 13 });
  expect([9, 12, 13, 14].map((id) => match.players[id].energy)).toEqual([62, 9, 90, 100]);
  expect(
    sequence(result, match.players)
      .clips.slice(1, 4)
      .map((c) => [c.scene, c.number]),
  ).toEqual([
    ['duel', 2],
    ['counter', 3],
    ['duel', 3],
  ]);
});

test('pass targets are checked before special moves spend energy', () => {
  const match = createMatch(preview);
  match.controlledId = 6;
  match.ball.ownerId = 6;
  checkEncounter(match, true);
  expect(finishEncounter(match, thread, 11)).toBe(false);
  expect(finishEncounter(match, thread, 9)).toBe(true);
  expect(match.players[6].energy).toBe(88);
  expect(match.ball.ownerId).toBe(9);
  expect(match.controlledId).toBe(9);
});

test('specials improve contested odds without guaranteeing a win over 2000 paired seeds', () => {
  /** @param {typeof commands[number]} choice */
  function rate(choice) {
    const m = createMatch(preview);
    let wins = 0;
    for (let i = 0; i < 2000; i++) {
      // The last play may have left a free kick to take.
      m.encounter = null;
      newAttack(m);
      m.randomState = Math.imul(i, 2654435761) >>> 0;
      for (const p of m.players) p.energy = 100;
      Object.assign(m.players[12], { x: choice.name === 'Pass' ? 45 : 54, y: 34 });
      checkEncounter(m, true);
      finishEncounter(m, choice, 6);
      if (['Beat tackle', 'Pass complete'].includes(m.lastAction?.outcome ?? '')) wins++;
    }
    return wins / 2000;
  }
  const [dribble, pass, ghost, laser] = commands.filter((c) => c.name !== 'Shoot').map(rate);
  for (const [base, boost] of [
    [dribble, ghost],
    [pass, laser],
  ]) {
    expect(boost - base).toBeGreaterThan(0.08);
    expect(boost - base).toBeLessThan(0.19);
    expect(boost).toBeLessThan(0.75);
  }
});

test('AI specials are optional and replay identically at different playback rates', () => {
  const m = createMatch(preview, 1, 'normal');
  if (!m.ai) throw new Error('Missing AI');
  m.ai.techniques = true;
  const replay = snapshot(m);
  createRunner(m)(360000);
  const run = createRunner(replay);
  for (let i = 0; i < 1800; i++) run(200);
  expect(m.ai.finished).toBe(true);
  expect(m.ai.log.join(' ')).toContain('Ghost Step vs Iron Slide');
  expect(m.players.every((p) => p.energy >= 0)).toBe(true);
  expect(replay).toEqual(m);
});

/** River against Boca, with the ball at the feet of the River player with this number.
 * @param {number} number */
function riverMatch(number) {
  const kit = selectKit('?kit=river');
  const home = { ...game.home, name: 'RIV', formation: kit.formation };
  const match = createMatch({ ...game, player: kit.player, home });
  const player = match.players.find((p) => p.team === 'home' && p.number === number);
  if (!player) throw new Error('Missing player');
  match.controlledId = player.id;
  match.ball = { ownerId: player.id, x: player.x, y: player.y };
  return { match, player };
}

test('Francescoli and Riquelme have a special shot, as often as their energy allows', () => {
  const { match, player } = riverMatch(9);
  expect(match.players.filter((p) => p.hasDriveShot).map((p) => p.name)).toEqual([
    'Francescoli',
    'Riquelme',
  ]);
  const shoot = () => {
    match.controlledId = player.id;
    match.ball = { ownerId: player.id, x: player.x, y: player.y };
    match.encounter = { defenderIds: [], manual: true };
    return finishEncounter(match, driveShot);
  };
  for (const left of [60, 20]) {
    expect(shoot()).toBe(true);
    expect(match.lastAction).toMatchObject({ action: 'Shoot', technique: 'Drive Shot' });
    expect(player.energy).toBe(left);
  }
  expect(shoot()).toBe(false);
  expect(player.energy).toBe(20);

  const other = riverMatch(10).match;
  checkEncounter(other, true);
  expect(finishEncounter(other, driveShot)).toBe(false);
});

test("Riquelme's Drive Shot waits for the keeper and still costs 40 energy", () => {
  const { match, player: defender } = riverMatch(9);
  const shooter = match.players.find((p) => p.team === 'away' && p.number === 10);
  const { cpu } = match;
  if (!cpu || !shooter) throw new Error('Missing rival shooter');
  Object.assign(shooter, { x: 12, y: 34, energy: 100 });
  Object.assign(defender, { x: 15, y: 34 });
  match.ball = { ownerId: shooter.id, x: shooter.x, y: shooter.y };
  planPlay(match, cpu);
  match.tick = cpu.nextDecision;
  planPlay(match, cpu);

  expect(pendingShot(match)).toBe(driveShot);
  expect(match.lastAction).toBeNull();
  expect(shooter.energy).toBe(100);
  const script = shotWindup(shooter.id, match.players, { drive: () => true }, false, true);
  expect(script.clips.map(({ scene }) => scene)).toEqual(['drive', 'ready']);
  expect(finishEncounter(match, commands[2], undefined, 'Catch')).toBe(false);
  expect(answerShot(match, 'Catch')).toBe(true);
  expect(match.lastAction).toMatchObject({
    actorId: shooter.id,
    technique: 'Drive Shot',
    save: 'Catch',
  });
  expect(shooter.energy).toBe(60);
});

test('the special shot scores as often from anywhere on the pitch, but not always', () => {
  const [regular] = commands.filter((command) => command.name === 'Shoot');
  /** Goals with only the keeper to beat.
   * @param {typeof commands[number]} choice @param {number} metres From the goal line. */
  function rate(choice, metres) {
    let goals = 0;
    for (let i = 0; i < 1000; i++) {
      const { match, player } = riverMatch(9);
      match.randomState = Math.imul(i, 2654435761) >>> 0;
      for (const p of match.players) if (p.team === 'away' && p.role !== 'keeper') p.y = 0;
      Object.assign(player, { x: 105 - metres, y: 34 });
      Object.assign(match.ball, { x: 105 - metres, y: 34 });
      checkEncounter(match, true);
      finishEncounter(match, choice);
      if (match.lastAction?.outcome === 'Goal') goals++;
    }
    return goals / 1000;
  }
  for (const metres of [18, 35, 60]) {
    expect(rate(driveShot, metres)).toBeGreaterThan(0.9);
    expect(rate(driveShot, metres)).toBeLessThan(0.98);
    expect(rate(regular, metres)).toBeLessThan(0.4);
  }
});

test('a drawn special shot is one scene before the keeper, without a title card', () => {
  const { match, player } = riverMatch(9);
  /** @param {import('../src/director.js').DrawnArt} art */
  const clips = (art) =>
    sequence(
      {
        actorId: player.id,
        action: 'Shoot',
        outcome: 'Saved',
        playerId: 11,
        faced: [11],
        critical: false,
        technique: 'Drive Shot',
      },
      match.players,
      art,
    ).clips.map((clip) => [clip.scene, clip.durationMs]);
  expect(clips({ drive: () => true }).slice(0, 2)).toEqual([
    ['drive', driveShotMs],
    ['ready', stadiumReadyMs],
  ]);
  expect(clips({})[0][0]).toBe('closeup');
});
