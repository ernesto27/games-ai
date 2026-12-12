# Cinematic Football RPG architecture

The game has two views of one match. Phaser draws the close-up action. HTML and SVG
show the scoreboard, player information and tactical pitch. A match fact such as
possession must have one owner so both views agree, even when frames are dropped.

## Current runtime

The default route shows the static [Phase 1](PLAN.md#phase-1--visual-layout) preview.
Open `/?scene=environment` for the [Phase 2](PLAN.md#phase-2--stadium-and-environment)
stadium. Run and Stop move the preview camera. The clock, players and score
remain static until the match simulation exists.

| File | Responsibility |
| --- | --- |
| [index.html](index.html) | Page structure, HUD elements, SVG pitch, status and controls |
| [src/layout.css](src/layout.css) | Responsive 8:7 stage, typography, meter and canvas sizing |
| [src/main.js](src/main.js) | Startup, asset imports, Phaser configuration, `Pitch` scene, retry and diagnostics |
| [src/environment.js](src/environment.js) | Preview controls, cloud parallax, grass projection and scene texture lifetime |
| [src/stadium.js](src/stadium.js) | One-time drawing of stands, spectators, flags, floodlights and boards |
| [src/scroll.js](src/scroll.js) | Browser-independent preview speed and distance calculation |
| [src/hud.js](src/hud.js) | DOM updates, accessible energy meter and static SVG player markers |
| [src/match.js](src/match.js) | Preview data, elapsed-time formatting and energy clamping |
| [src/metrics.js](src/metrics.js) | Pure formatting of loading progress and frame diagnostics |

On startup, `main.js` passes `preview` to `renderHud` and calls `drawFormation` once.
The formation has its own static coordinates. Calling it again appends another 22
markers. Neither source of preview data should become mutable live match state.

The scene loads either the Rivera illustration or the sky and cloud images.
It reports readiness after its first render.
A failed load leaves Retry visible and skips drawing the missing texture. Retry
reloads the page. The debug overlay samples Phaser timing every 250 ms.

The 1280 × 1120 design reserves 100 units for the header, 592 for the scene and
428 for the lower panel. CSS scales the stage together. Keep the 1280 × 592 canvas
in proportion. The tactical pitch uses metres on a 105 × 68 field, independent of
display pixels.

## Environment rendering

The scene passes elapsed seconds to `advance`. Its distance increment drives every
moving layer. Clouds wrap offscreen at two speeds. The renderer reuses the sky
until a cloud changes pixel position. The stands recede as one cached texture.
Each grass row samples a repeating eight-metre strip using a precomputed depth
and width. Randomness affects only decoration generated at scene creation.

The renderer skips updates at rest. On shutdown it removes its controls, update
listener and canvas textures. When match movement exists, replace the preview
distance source with simulation movement. Keep projection in the renderer.

## When gameplay arrives

Introduce each boundary with the feature that needs it. Keep the current flat
module layout while responsibilities remain small.

```text
keyboard / gamepad / AI
          |
          v
   commands for a tick
          |
          v
   match simulation (60 Hz)
          |
          +-- latest state --> Phaser scene, HUD and tactical map
          +-- events -------> one-shot effects and audio
```

- **Input** translates device state into gameplay commands. AI can issue the same
  commands. Clear held input on focus loss.
- **Runtime** owns the active match and schedules updates. Accumulate elapsed time
  and advance in fixed 1/60-second steps. Render the latest result once per frame.
  Discard paused time on resume to prevent a jump in the match clock.
- **Simulation** owns player and ball positions, possession, energy, score, clock
  and action outcomes. Use pitch metres, tick-indexed commands and seeded randomness.
  Keep Phaser, DOM APIs, wall time and unseeded randomness out of this code.
- **Views** treat match data as read-only. Project positions into scene or SVG
  coordinates at the display boundary. Replace the static formation with markers
  keyed by player ID and update them in place. Derive the highlight from the
  controlled player ID.
- **Effects** consume events once, including events from intermediate ticks when
  several steps run before a frame. A goal animation can replay without adding
  another goal. The scoreboard always reads the score from match state.

## Where changes belong

| Change | Implementation and verification |
| --- | --- |
| Adjust stadium parallax | Keep layer offsets in the scene. Check seams during acceleration and stopping. |
| Change energy recovery | Compute recovery in the simulation. Test exhaustion and capacity in Vitest. Check that HUD text, fill and ARIA values agree in Playwright. |
| Change tactical projection | Test the transform at the pitch corners and centre. Render twice and verify 22 markers remain. |
| Change match timing | Replay identical commands and seed with different render schedules. Compare state and ordered events after the same number of ticks. |

Keep [unit tests](tests/match.test.js) independent of rendering and exercise browser
integration in [game.spec.js](tests/game.spec.js). The [roadmap](PLAN.md#engineering-and-testing)
sets performance and simulation coverage targets. The current test command runs
Vitest without enforcing a coverage threshold.
