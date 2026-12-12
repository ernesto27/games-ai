# Cinematic Football RPG architecture

The game has two views of one match. Phaser draws the close-up action. HTML and SVG
show the scoreboard, player information and tactical pitch. A match fact such as
possession must have one owner so both views agree, even when frames are dropped.

## Current runtime

The default route shows the static [Phase 1](PLAN.md#phase-1--visual-layout) preview.
Open `/?scene=environment` for the [Phase 2](PLAN.md#phase-2--stadium-and-environment)
stadium or `/?scene=player` for the [Phase 3](PLAN.md#phase-3--player-artwork-and-animation)
player. Run and Stop apply only to the environment preview. Both player previews
run toward the camera between encounters. Arrow keys and WASD move the highlighted
marker on the map. The ball follows its owner. The match clock and energy meter update live.
Both formations shift with the ball. The score remains fixed.

| File | Responsibility |
| --- | --- |
| [index.html](index.html) | Page structure, HUD elements, SVG pitch, status and controls |
| [src/layout.css](src/layout.css) | Responsive 8:7 stage, typography, meter and canvas sizing |
| [src/main.js](src/main.js) | Startup, asset imports, Phaser configuration, `Pitch` scene, retry and diagnostics |
| [src/preview.js](src/preview.js) | Continuous front-facing player animation, environment controls and scene update lifecycle |
| [src/mapControls.js](src/mapControls.js) | Held keys, input axes and focus loss |
| [src/encounters.js](src/encounters.js) | Opponent proximity, repeat contact, possession checks, command costs and confirmation |
| [src/commandMenu.js](src/commandMenu.js) | Player preview dialog, keyboard navigation, command button and cancellation |
| [src/simulation.js](src/simulation.js) | Match state, fixed ticks, movement, possession, energy, clock, events and snapshots |
| [src/environment.js](src/environment.js) | Cloud parallax, grass projection and scene texture lifetime |
| [src/kits.js](src/kits.js) | Player, kit colours and stride length shared by the stadium and character sheet |
| [src/gait.js](src/gait.js) | Pure stride, joint positions, idle breathing and contact timing |
| [src/dribble.js](src/dribble.js) | Ball position, rebound height and roll from gait and distance |
| [src/ball.js](src/ball.js) | Football panel geometry, projected rotation, shading and ground shadow |
| [src/player.js](src/player.js) and [src/portrait.js](src/portrait.js) | Projected body, kit, shadow, hair and expressions |
| [src/sheet.js](src/sheet.js) | Character references and frame inspection in [sheet.html](sheet.html) |
| [src/stadium.js](src/stadium.js) | One-time drawing of stands, spectators, flags, floodlights and boards |
| [src/scroll.js](src/scroll.js) | Browser-independent preview speed and distance calculation |
| [src/hud.js](src/hud.js) | DOM updates, accessible energy meter and numbered SVG markers, ball and formation debug lines |
| [src/match.js](src/match.js) | Preview data, elapsed-time formatting and energy clamping |
| [src/metrics.js](src/metrics.js) | Pure formatting of loading progress and frame diagnostics |

On startup, `main.js` creates a match from the preview and selected kit.
`drawFormation` replaces the SVG markers from that state. Only player previews
start a simulation runner. The static preview and stadium retain their initial HUD.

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
listener and canvas textures. Camera travel stays independent of tactical movement.

## Player animation

The preview derives stride phase from distance modulo each player's stride length.
Rivera uses 3.6 metres. Luna uses 3.15 metres and dips his shoulders with each step.
Open `/?scene=player&kit=river` or `/sheet.html?kit=river` for Luna's River Plate
1997 home kit. The sheet plays at 12 frames per second for slow inspection. Speed controls
the blend from idle to running. Time drives breathing and blinking. Directional views remain available on the sheet.
The gait defines two 112-unit leg segments and solves for each knee from the
hip and ankle. The renderer rotates the pose into the selected view, orders
limbs by depth and adjusts the shadow with foot clearance.

Rivera stands about 480 drawing units tall with a 238-unit hip height. His
silhouette uses swept navy hair and a gold streak. The cream shirt and socks
use teal trim, a diagonal sash and dark shorts. Use a single hard-edged shadow
tone per material with dark outlines. Inspect changes on the character sheet,
which samples the continuous motion at 24 points per stride.

## Ball animation

The stadium and character sheet pass the same gait pose and distance to
`dribble`. Each boot reaches the ball half a stride after the other. The
inside of the boot nudges the ball along a narrow path. It lifts briefly,
rolls for the rest of the step and settles as the player slows.
`drawPlayer` projects the ball with the same camera as the boots and draws it
behind or in front of the body according to depth. The sheet's Stop sequence
samples the same braking curve as the stadium.

The dribble is a visual cycle shown in the player preview only while the controlled player has possession. Tactical possession and the match ball position
belong to the simulation. The map offsets the ball icon for readability.

## Football simulation

Coordinates are metres from the top left. Positive x moves right and positive y
moves down. The 22 players have stable array IDs, team membership and positions.
Each player has a 4-3-3 starting position. After ball updates, off-ball players
outside keyboard control move up to 4 m/s toward their starting positions shifted
by the ball’s displacement from midfield. Keepers shift less. Automated movement
pauses for loose balls. Movement events and energy apply to keyboard control.

The SVG uses one unit per metre. `drawFormation` builds the numbered markers once
and returns a frame update that moves them in place. Debug draws dashed lines
from starting positions. In player previews, Give ball to places a loose ball at
the selected player for the next simulation tick to resolve.

A possessed ball follows its owner. A loose ball goes to the closest player within
one metre. Equal distances use the seeded generator stored in the match.

`createRunner` accumulates elapsed milliseconds and reads input once per 60 Hz
tick. It normalizes diagonals and clamps movement to the 105 × 68 pitch. Maximum
speed is 9 m/s. Actual movement costs two energy points per second. Stationary
players under keyboard control regain one per second. Zero energy emits an event
and leaves movement available. The clock counts whole seconds from the initial
match time.

Each call returns movement, energy threshold and possession events in tick order.
The HUD reads the latest state once per frame. A snapshot copies match data at
a tick boundary, including random state. It excludes pending frame time and device
state. See [simulation tests](tests/simulation.test.js) for replay examples.

## Encounters and commands

After formation movement each tick, `checkEncounter` looks for opponents within
four metres of the controlled ball carrier. A new contact opens one encounter
listing all opponents in range. A defender becomes eligible again after moving
more than five metres away or after possession is lost. The match snapshot
includes both the encounter and the set of engaged defenders.

The runner stops at the contact tick and discards extra frame time. The preview
also stops advancing while the dialog is open. Manual commands use the same
match state. The menu clears held movement keys on entry and exit. Arrow keys
and WASD move focus among enabled buttons. Enter confirms and Escape cancels.
`finishEncounter` checks affordability and charges a confirmed choice once.
The displayed energy rounds down to whole spendable points. Costs are provisional
and possession and score stay unchanged until Phase 9 adds action resolution.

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
