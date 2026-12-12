# Cinematic Football RPG architecture

The game has two views of one match. Phaser draws the close-up action. HTML and SVG
show the scoreboard, player information and tactical pitch. A match fact such as
possession must have one owner so both views agree, even when frames are dropped.

## Current runtime

The default route shows the static [Phase 1](PLAN.md#phase-1--visual-layout) preview.
Open `/?scene=environment` for the [Phase 2](PLAN.md#phase-2--stadium-and-environment)
stadium or `/?scene=player` for the [Phase 3](PLAN.md#phase-3--player-artwork-and-animation)
player. Run and Stop apply only to the environment preview. Both player previews
start at rest and run toward the camera when the controlled marker moves. Arrow keys and WASD move the highlighted
marker on the map. The ball follows its owner. The match clock and energy meter update live.
Both formations shift with the ball. The scoreboard reveals goals when playback ends.

| File | Responsibility |
| --- | --- |
| [index.html](index.html) | Page structure, HUD elements, SVG pitch, status and controls |
| [src/layout.css](src/layout.css) | Responsive 8:7 stage, typography, meter and canvas sizing |
| [src/main.js](src/main.js) | Startup, asset imports, Phaser configuration, `Pitch` scene, retry and diagnostics |
| [src/preview.js](src/preview.js) | Movement-driven player animation, environment controls and scene update lifecycle |
| [src/mapControls.js](src/mapControls.js) | Held keys, input axes and focus loss |
| [src/actions.js](src/actions.js) | Receiver selection, contested actions, defensive counters, possession outcomes and scoring |
| [src/techniques.js](src/techniques.js) | Special moves, rating bonuses, costs, position and partner requirements |
| [src/encounters.js](src/encounters.js) | Opponent proximity, repeat contact, possession checks, command costs and confirmation |
| [src/director.js](src/director.js) | Converts a resolved play to timed clips and advances the playback clock |
| [src/cinema.js](src/cinema.js) | Phaser overlay texture, speed and skip controls, and shutdown cleanup |
| [src/cinematicArt.js](src/cinematicArt.js) | Draws each camera view, player poses, ball flight and effects |
| [src/commandMenu.js](src/commandMenu.js) | Player preview dialog, keyboard navigation, command button and cancellation |
| [src/ai.js](src/ai.js) | Team tactics, movement targets, command selection and difficulty |
| [src/competition.js](src/competition.js) | Period boundaries, restarts, substitutions, shootout and winner |
| [src/spectator.js](src/spectator.js) | Format and speed controls, tactical display, event log and final scorecard |
| [src/simulation.js](src/simulation.js) | Match state, fixed ticks, movement, possession, energy, clock, events and snapshots |
| [src/environment.js](src/environment.js) | Cloud parallax, grass projection and scene texture lifetime |
| [src/kits.js](src/kits.js) | Player, kit colours and stride length shared by the stadium and character sheet |
| [src/gait.js](src/gait.js) | Pure stride, joint positions, idle breathing and contact timing |
| [src/dribble.js](src/dribble.js) | Ball position, rebound height and roll from gait and distance |
| [src/ball.js](src/ball.js) | Football panel geometry, projected rotation, shading and ground shadow |
| [src/player.js](src/player.js) and [src/portrait.js](src/portrait.js) | Projected body, kit, shadow, hair and expressions |
| [src/luna.js](src/luna.js) | Luna’s inked curls, headband, side and rear views and facial expressions |
| [src/sheet.js](src/sheet.js) | Character references and frame inspection in [sheet.html](sheet.html) |
| [src/stadium.js](src/stadium.js) | One-time drawing of stands, spectators, flags, floodlights and boards |
| [src/scroll.js](src/scroll.js) | Browser-independent preview speed and distance calculation |
| [src/hud.js](src/hud.js) | DOM updates, accessible energy meter and numbered SVG markers, ball and formation debug lines |
| [src/match.js](src/match.js) | Pitch size, preview ratings, seeded randomness, elapsed time and energy limits |
| [src/metrics.js](src/metrics.js) | Pure formatting of loading progress and frame diagnostics |

On startup, `main.js` creates a match from the preview and selected kit.
`drawFormation` replaces the SVG markers from that state. Player previews and AI matches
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

The standalone stadium demo uses `advance`. Its distance increment drives every
moving layer. Clouds wrap offscreen at two speeds. The renderer reuses the sky
until a cloud changes pixel position. The stands recede as one cached texture.
Each grass row samples a repeating eight-metre strip using a precomputed depth
and width. Randomness affects only decoration generated at scene creation.

The renderer skips updates at rest. On shutdown it removes its controls, update
listener and canvas textures. The stadium demo retains its own Run and Stop buttons.

## Player animation

The player preview reads the controlled player’s `moving` flag after each match
update. `advanceRun` eases the stride, ball and pitch together over 260 ms to
start and 340 ms to stop. A quick reversal continues from the current pace.
The map responds immediately. The close-up holds a still pose at rest while
the clock, possession and energy continue to update.

The preview derives stride phase from distance modulo each player's stride length.
Rivera uses 3.6 metres. Luna uses 3.15 metres and dips his shoulders with each step.
Open `/?scene=player&kit=river` or `/sheet.html?kit=river` for Luna's River Plate
1997 home kit. The River sheet links to the [still artwork](generated_images/ortega-river-concept.png).
The running player is drawn from joint positions. The sleeves follow the elbows
and wrists, and the shorts and stripes rotate with the thighs. Both the sheet
and the stadium call the same portrait renderer for Luna. The sheet plays at 12 frames per second for slow inspection. Speed controls
the blend from idle to running. The running player blinks. The idle pose stays still. Directional views remain available on the sheet.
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
Each player has a 4-3-3 starting position. In player mode, after ball updates, off-ball players
outside keyboard control move up to 4 m/s toward their starting positions shifted
by the ball’s displacement from midfield. Keepers shift less. Automated movement
pauses for loose balls. Movement events and energy apply to keyboard control.

The SVG uses one unit per metre. `drawFormation` builds the numbered markers once
and returns a frame update that moves them in place. Debug draws dashed lines
from starting positions. In player previews, Give ball to places a loose ball at
the selected player for the next simulation tick to resolve.

A possessed ball follows its owner. A loose ball goes to the closest player within
one metre. Equal distances use the seeded generator stored in the match.

`createRunner` accumulates elapsed milliseconds and in player mode reads input once per 60 Hz
tick. It normalizes diagonals and clamps movement to the 105 × 68 pitch. Maximum
speed is 9 m/s. Actual movement costs two energy points per second. Stationary
players under keyboard control regain one per second. Zero energy emits an event
and leaves movement available. The clock counts whole seconds from the initial
match time.

Each call returns movement, energy threshold and possession events in tick order.
The HUD reads the latest state once per frame. A snapshot copies match data at
a tick boundary, including random state. It excludes pending frame time and device
state. See [simulation tests](tests/simulation.test.js) for replay examples.

## AI spectator match

Open `/?scene=ai&kit=river`. The home team uses Normal. Changing the away
difficulty starts a new run. Restart uses the same seed so a replay is repeatable.

```text
elapsed time × speed → 60 Hz runner → planPlay → movement and recovery
                                          ↓
                                 shared command validation
                                          ↓
                                 action result → score and possession
                                          ↓
                                 SVG pitch and scoreboard
```

AI replaces keyboard input. Every 12 ticks and when possession changes, each
team assigns movement targets around its starting formation. One fresh player
closes down the ball carrier and Hard can send a second. Defenders stay near
individual opponents. Keepers cover the goal, collect nearby rebounds and pass.
Sprinting costs energy and walking restores it. After minute 60 the trailing
team pushes forward and the leader drops deeper.

Each new carrier waits for its own reaction time. The AI weighs distance to
goal, energy, pressure and passing lanes. It submits a command directly to
`finishEncounter`, using the same costs and outcomes as player mode. The
spectator counts attempts and displays the latest outcome without cutscenes.

## Complete matches

Open `/?scene=ai` for regulation or `/?scene=ai&format=knockout` for a knockout.
Changing format or difficulty starts a fresh match. Playback speed changes how
many ticks the runner processes per frame. One second of open play advances the
clock by 30 match seconds. During a stoppage, only the countdown advances.

```text
Kickoff → first half → halftime → away kickoff → second half
                                                     ↓
                                         90 minutes, tied knockout?
                                             no ↙          ↘ yes
                                           result       2 × 15 minutes
                                                             ↓
                                                still tied → shootout
```

The match snapshot includes the stoppage, restart team, countdown, statistics
and event log alongside the AI state. The runner checks the stoppage before
requesting movement or a decision. After a new action, `afterPlay` checks the
period boundary and awards restarts. The clock stops at 45, 90, 105 and 120
minutes when those boundaries apply. At halftime and before extra time each
team replaces its most tired outfield player. The new shirt takes the same
formation slot and role at full energy. Both teams keep their map orientation.

For example, if BAY scores, the action has already incremented the score.
The competition records the goal, resets the formation and gives VIO the
centre spot. After one simulation second the restart passes to the nearest
outfield teammate. Each restart clears old movement targets. Because actions
resolve instantly, seeded outcomes model fouls and deflections. A deflected
pass over the touchline gives the other side a throw-in. A defender's block
over their goal line gives a corner. A wide shot gives a goal kick. Fouls
give a free kick or a penalty inside the defending team's penalty area.

A shootout uses separate kick histories. It can end early when one side cannot
catch up in five kicks. If still level after five each, teams take pairs until
one leads. The final report reads the winner, shot and pass attempts, restarts,
substitutions and possession share from the frozen state. Possession excludes
loose balls and stoppages. Expand Match events for individual plays.

See the [competition tests](tests/competition.test.js), [AI tests](tests/ai.test.js)
and [spectator tests](tests/ai.spec.js).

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
The displayed energy rounds down to whole spendable points. Dribble costs 6,
Pass 4 and Shoot 12, regardless of the number of opponents or the outcome.

## Action resolution

The menu submits a command and optional receiver ID. The encounter validates
possession, available energy and receiver before drawing randomness. The match
stores the last result, including the opponents faced in order. The HUD reads
it alongside current ownership so that a rebound can change from loose to
recovered without resolving a second command.

```text
Command → validate → resolve challenges → update ball, score and energy → HUD
              ↓
         Invalid choices keep the menu open and leave the seed untouched.
```

The preview copies role ratings to each player. For each contest, the attack
threshold is 0.5 plus the attacking rating minus the defending rating divided
by 100, or `0.5 + (attack - defence) / 100`. A seeded roll below 0.05 wins
outright and one at or above 0.95 loses outright. Otherwise a margin under
0.04 produces a loose ball. Lower rolls favour the attacker.

- Dribble faces nearby tacklers starting with the closest.
- Pass defaults to the closest teammate. Opponents within two metres of the
  pass segment can intercept in travel order.
- Shoot checks the same corridor toward the goal centre, then tests the
  goalkeeper once. Every metre beyond 12 reduces shooting by 1.3 points
  against the keeper. A goal increments the score and gives the keeper the ball.

Control stays with the featured player. New attack resets positions and possession
while preserving score, seed, clock and energy. This preview control lets you
play successive attacks independently of the spectator match. See the
[action tests](tests/actions.test.js) for seeded outcomes and balance checks.

## Special techniques

Open `/?scene=player&kit=river`, press C and leave midfielder #7 selected.
Choose Twin Arc. On a fresh match the keeper answers with Sky Wall and saves.
The pass selector also chooses a partner. Changing it recalculates availability.

```text
Choose Twin Arc with #7 → validate possession, role, distance and energy
                            ↓
                 Resolve blocks → keeper if reached
                            ↓
                Commit result and energy charges
                            ↓
             Show setup → shot → counter → outcome
```

The menu uses `techniqueIssue` as a read-only eligibility check.
`finishEncounter` repeats validation before changing the match. A rejected
choice leaves the encounter open, preserving energy and random state. For
Twin Arc, the forward spends 30 energy and the midfielder spends 10. The
partner must be on the same team within 25 metres. The setup and shot form
a single action with one set of contests. The setup adds no extra pass attempt.

| Move | Eligible player | Energy | Rating bonus |
| --- | --- | ---: | ---: |
| Ghost Step | Outfield ball carrier | 16 | +22 dribble |
| Laser Thread | Outfield passer | 12 | +16 pass |
| Comet Drive | Forward | 24 | +23 shoot |
| Twin Arc | Forward and nearby midfielder | 30 + 10 | +36 shoot |
| Iron Slide | First eligible outfield tackler facing Ghost Step | 10 | +11 tackle |
| Sky Wall | Keeper facing a special shot | 14 | +12 save |

`resolveAction` applies the bonus only to the current contest. A counter
costs energy when attempted, including a failed attempt. A shot blocked before
reaching the keeper costs the keeper nothing. The result stores technique names,
the partner ID and the countering player's ID so `sequence` can order the
clips. Skipping or changing speed leaves all charges and outcomes intact.

Enable Specials in spectator mode or open `/?scene=ai&specials=on`.
Both teams consider techniques when shooting or under pressure with at least
40 energy. A forward prefers an eligible partner for Twin Arc. Match events
records the techniques and outcomes. Disabling Specials restores the standard
match sequence. See the [technique tests](tests/techniques.test.js) and
[browser tests](tests/techniques.spec.js).

## Cinematic playback

The simulation commits each action once. Think of the animation as a reader
of the committed result. It never makes a second decision about who won.

```text
Confirm → resolve action → show energy cost → copy result into clips
                                                    ↓
                               advance playback or skip to the end
                                                    ↓
                         reveal score and possession → resume ticks
```

For example, a saved shot goes from the player's close-up to the kick, the ball
in flight and the keeper catching it. The last opponent's role distinguishes a
keeper deflection from a field block. Dribbles show each defender in order.
The clips use fixed camera compositions and the selected kit. They illustrate
what happened without reconstructing exact field coordinates.

During playback, `main.js` advances the director with Phaser's elapsed frame
time and suspends match ticks. The hidden runner and pitch stay still.
`cinema.js` clears held keys on exit and releases its controls and texture
on scene shutdown. Cancelled commands never start a sequence. See the
[director tests](tests/director.test.js) and [browser tests](tests/player.spec.js).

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
