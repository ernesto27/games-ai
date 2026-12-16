import { expect, test } from 'vitest';
import { markerLayout, spreadMarkers } from '../src/hud.js';
import { preview } from './fixture.js';
import { createMatch, createRunner } from '../src/simulation.js';

/** @param {{x:number,y:number}[]} spots */
function closestGap(spots) {
  let closest = Infinity;
  for (let i = 0; i < spots.length; i++)
    for (let j = i + 1; j < spots.length; j++)
      closest = Math.min(closest, Math.hypot(spots[j].x - spots[i].x, spots[j].y - spots[i].y));
  return closest;
}

test('map markers on the same spot are drawn apart and the pinned one keeps its place', () => {
  const carrier = { x: 52.5, y: 34 };
  const spots = spreadMarkers([carrier, { ...carrier }, { x: 53, y: 34 }], new Set([0]));
  expect(spots[0]).toEqual(carrier);
  expect(closestGap(spots)).toBeGreaterThan(5.8);
});

test('a marker pressed into a corner makes the pinned neighbour give way', () => {
  const spots = spreadMarkers(
    [
      { x: 0, y: 68 },
      { x: 4.7, y: 65.3 },
    ],
    new Set([1]),
  );
  expect(closestGap(spots)).toBeGreaterThan(5.8);
  for (const { x, y } of spots) expect(x >= 0 && x <= 105 && y >= 0 && y <= 68).toBe(true);
});

test('no two map markers overlap at any moment of an AI match', () => {
  const match = createMatch(preview, 7, 'normal');
  const run = createRunner(match);
  let closest = Infinity;
  for (let frame = 0; frame < 3 * 60 * 60 && !match.ai?.finished; frame++) {
    run(1000 / 60);
    const pinned = new Set([match.controlledId]);
    if (match.ball.ownerId !== null) pinned.add(match.ball.ownerId);
    closest = Math.min(closest, closestGap(spreadMarkers(match.players, pinned)));
  }
  // The match itself lets rivals in contact stand closer than a marker is wide.
  expect(closest).toBeGreaterThan(5.8);
});

test('when the ball changes hands, markers slide aside instead of jumping', () => {
  const layout = markerLayout();
  const carrier = { x: 50, y: 34 };
  const rival = { x: 52, y: 34 };
  // The first layout is drawn settled: the rival is pushed 6 m from the pinned carrier.
  expect(layout([carrier, rival], new Set([0]))[1].x).toBeCloseTo(56);
  // The rival wins the ball: now he is pinned and the old carrier slides 1 m per redraw.
  const first = layout([carrier, rival], new Set([1]));
  expect(first[1]).toEqual(rival);
  expect(first[0].x).toBeCloseTo(carrier.x - 1);
  // When the match stands still, the marker settles at once.
  expect(layout([carrier, rival], new Set([1]), true)[0].x).toBeCloseTo(rival.x - 6);
});
