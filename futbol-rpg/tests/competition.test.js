import { ballOut, foul } from '../src/competition.js';
import { expect, test } from 'vitest';
import { preview } from '../src/match.js';
import { createMatch, createRunner, elapsedSeconds, snapshot } from '../src/simulation.js';

test('kickoff holds the clock and halftime hands the restart to the visitors', () => {
  const m = createMatch(preview, 1, 'normal');
  const run = createRunner(m);
  run(500);
  expect(m.tick).toBe(0);
  expect(m.ball).toEqual({ ownerId: 9, x: 52.5, y: 34 });
  run(500);
  expect(m.ball.ownerId).toBe(6);
  m.tick = 5399;
  run(17);
  expect(m.half).toBe('HT');
  expect(elapsedSeconds(m)).toBe(2700);
  const interval = snapshot(m);
  run(1000);
  expect(m.players).toEqual(interval.players);
  run(1000);
  expect(m.half).toBe('2nd');
  expect(m.ball).toEqual({ ownerId: 20, x: 52.5, y: 34 });
});

function fixture() {
  const m = createMatch(preview, 1, 'normal', true);
  if (!m.ai) throw new Error('Missing AI');
  return { m, ai: m.ai, run: createRunner(m) };
}

test('last touch decides throw-ins, corners and goal kicks on both ends', () => {
  const { m, ai, run } = fixture();
  ballOut(m, ai, 'away', 42, 68);
  expect(ai.stop).toBe('Throw-in');
  expect(ai.side).toBe('home');
  expect(m.ball).toMatchObject({ x: 42, y: 68 });
  const thrower = m.ball.ownerId;
  run(1000);
  expect(m.ball.ownerId).not.toBe(thrower);
  expect(ai.home.passes).toBe(1);
  expect(ai.stop).toBeNull();
  ballOut(m, ai, 'home', 0, 26);
  expect(ai.away.corners).toBe(1);
  expect(m.ball).toMatchObject({ x: 0, y: 0 });
  ballOut(m, ai, 'away', 105, 45);
  expect(ai.home.corners).toBe(1);
  expect(m.ball).toMatchObject({ x: 105, y: 68 });
  ballOut(m, ai, 'home', 105, 45);
  expect(ai.away.goalKicks).toBe(1);
  expect(m.ball).toEqual({ x: 99.5, y: 34, ownerId: 11 });
  ballOut(m, ai, 'away', 0, 45);
  expect(m.ball).toEqual({ x: 5.5, y: 34, ownerId: 0 });
});

test('a foul inside the area awards a penalty, a goal restarts once for the conceding team', () => {
  const { m, ai, run } = fixture();
  foul(m, ai, 'home', 88, 34);
  expect(ai.stop).toBe('Free kick');
  expect(m.ball).toMatchObject({ x: 88, y: 34 });
  foul(m, ai, 'away', 10, 58);
  expect(ai.stop).toBe('Free kick');
  foul(m, ai, 'home', 88.5, 34);
  expect(ai.stop).toBe('Penalty');
  expect(m.ball.x).toBe(94);
  run(1000);
  expect(m.home.score).toBe(1);
  expect(ai.home.shots).toBe(1);
  expect(ai.side).toBe('away');
  expect(m.ball).toEqual({ x: 52.5, y: 34, ownerId: 20 });
  run(1000);
  expect(m.home.score).toBe(1);
  expect(ai.away.passes).toBe(1);
  m.randomState = 1500;
  foul(m, ai, 'away', 12, 32);
  expect(m.ball.x).toBe(11);
  run(1000);
  expect(m.away.score).toBe(0);
  expect(m.ball.ownerId).toBe(0);
});

test('a draw stands in regulation and the same seeded knockout plays both extra periods', () => {
  const draw = createMatch(preview, 2, 'normal');
  createRunner(draw)(300000);
  expect(draw.tick).toBe(10800);
  expect(draw.ai?.winner).toBeNull();
  expect(draw.ai?.home.substitutions).toHaveLength(1);
  const m = createMatch(preview, 2, 'normal', true);
  const ai = m.ai;
  if (!ai) throw new Error('Missing AI');
  const replay = snapshot(m);
  createRunner(m)(360000);
  const again = createRunner(replay);
  for (let i = 0; i < 3600; i++) again(100);
  expect(m).toEqual(replay);
  expect(m.half).toBe('FT');
  expect(elapsedSeconds(m)).toBe(7200);
  expect([m.home.score, m.away.score]).toEqual([4, 4]);
  expect(ai.home.kicks.filter(Boolean)).toHaveLength(5);
  expect(ai.away.kicks.filter(Boolean)).toHaveLength(3);
  expect(ai.winner).toBe('home');
  expect(ai.home.substitutions).toHaveLength(2);
  expect(ai.home.possessionTicks + ai.away.possessionTicks).toBeLessThanOrEqual(m.tick);
  expect(ai.log.some((line) => line.includes('Throw-in'))).toBe(true);
  expect(ai.log.some((line) => line.includes('Free kick'))).toBe(true);
});

test('a knockout winner at 90 or 120 minutes skips the shootout', () => {
  for (const tick of [10799, 14399]) {
    const { m, ai, run } = fixture();
    m.tick = tick;
    ai.stop = null;
    m.away.score++;
    run(17);
    expect(ai.finished).toBe(true);
    expect(ai.winner).toBe('away');
    expect(ai.home.kicks).toHaveLength(0);
  }
});

test('shootout stops when unreachable and sudden death waits for both kicks', () => {
  const { m, ai, run } = fixture();
  ai.stop = null;
  m.tick = 14399;
  run(17);
  expect(m.half).toBe('PEN');
  expect(m.ball.x).toBe(94);
  ai.home.kicks = [true, true];
  ai.away.kicks = [false, false];
  run(1000);
  expect(ai.side).toBe('away');
  expect(m.ball.x).toBe(11);
  m.randomState = 1500;
  run(1000);
  expect(ai.finished).toBe(true);
  expect(ai.winner).toBe('home');
  const sudden = fixture();
  sudden.ai.stop = null;
  sudden.m.tick = 14399;
  sudden.run(17);
  sudden.ai.home.kicks = Array(5).fill(true);
  sudden.ai.away.kicks = Array(5).fill(true);
  sudden.run(1000);
  expect(sudden.ai.finished).toBe(false);
  sudden.m.randomState = 1500;
  sudden.run(1000);
  expect(sudden.ai.winner).toBe('home');
});

test('open play can earn a penalty or corners without injecting a restart', () => {
  const penalty = createMatch(preview, 81, 'easy');
  createRunner(penalty)(300000);
  expect(penalty.ai?.away.penalties).toBe(1);
  expect(penalty.ai?.log).toContain('84′ BOC penalty goal · 2 – 6');
  const corners = createMatch(preview, 38, 'easy');
  createRunner(corners)(300000);
  expect(corners.ai?.home.corners).toBe(1);
});
