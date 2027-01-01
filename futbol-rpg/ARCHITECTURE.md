# Cinematic Football RPG architecture

The game has two views of one match. Phaser draws the close-up action. HTML and SVG
show the scoreboard, player information and tactical pitch. A match fact such as
possession must have one owner so both views agree, even when frames are dropped.

## Current runtime

The default route `/` opens the River–Boca match (`/?scene=player&kit=river`).
The static [Phase 1](PLAN.md#phase-1--visual-layout) preview moved to `/?scene=preview`.
Open `/?scene=environment` for the [Phase 2](PLAN.md#phase-2--stadium-and-environment)
stadium or `/?scene=player` for the [Phase 3](PLAN.md#phase-3--player-artwork-and-animation)
player. Run and Stop apply only to the environment preview. Both player previews
start at rest and run toward the camera when the controlled marker moves. Arrow keys and WASD move the highlighted
marker on the map. During rival possession, X or its on-screen button selects another
home outfielder. The ball follows its owner. The match clock and energy meter update live.
Without input the carrier stands still while teammates push up. In practice,
the nearest eligible rival closes down a stationary carrier from any distance.
Map marker spacing does not block that approach.
While the carrier is stationary in practice, the AI spaces out the other
players' destinations before the simulation moves them.
The scoreboard reveals goals when playback ends.

| File                                                                  | Responsibility                                                                                                                                |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| [index.html](index.html)                                              | Page structure, HUD elements, SVG pitch, status and controls                                                                                  |
| [src/layout.css](src/layout.css)                                      | Responsive 8:7 stage, typography, meter and canvas sizing                                                                                     |
| [src/main.js](src/main.js)                                            | Startup, asset imports, Phaser configuration, `Pitch` scene, retry and diagnostics                                                            |
| [src/preview.js](src/preview.js)                                      | Movement-driven player animation, environment controls and scene update lifecycle                                                             |
| [src/stadiumPass.js](src/stadiumPass.js)                              | Run-up, low-angle kick and flight of River's and Boca's stadium pass from test-animations                                                     |
| [src/stadiumShot.js](src/stadiumShot.js)                              | Volley, camera pull-back and ball of River's stadium shot from test-animations                                                                |
| [src/stadiumCelebration.js](src/stadiumCelebration.js)                | Celebration drawings and confetti of River's goal celebration from test-animations                                                            |
| [src/stadiumIntercept.js](src/stadiumIntercept.js)                    | Jump close-up, low-angle stretch and deflected ball of River's interception from test-animations                                              |
| [src/stadiumReady.js](src/stadiumReady.js)                            | Goal net and the two poses of River's keeper bracing for a rival shot, from test-animations                                                   |
| [src/stadiumPunch.js](src/stadiumPunch.js)                            | Dive, climb to the crossbar and punched ball of River's keeper, from test-animations                                                          |
| [src/stadiumCatch.js](src/stadiumCatch.js)                            | Mirrored dive, stretch and held ball of River's keeper catching a shot, from test-animations                                                  |
| [src/stadiumGoalKick.js](src/stadiumGoalKick.js)                      | Drop, volley and ball in the sky when River's keeper puts it back into play, from test-animations                                             |
| [src/stadiumConceded.js](src/stadiumConceded.js)                      | Shot past the diving keeper and the net bulging behind him, from test-animations                                                              |
| [src/stadiumCorner.js](src/stadiumCorner.js)                          | The corner kick beside the flag and the cross in the sky, from test-animations                                                            |
| [src/refereeScene.js](src/refereeScene.js)                            | Javier Castrilli checking his watch and whistling, from test-animations                                                                       |
| [src/stadiumAreaPass.js](src/stadiumAreaPass.js)                      | The receiver waiting in the area as a pass drops toward him, from test-animations                                                             |
| [src/stadiumTrap.js](src/stadiumTrap.js)                              | A pass cushioned and brought down over the live stadium, from test-animations                                                                 |
| [src/stadiumHeader.js](src/stadiumHeader.js)                          | Jump, low-angle header drawings and ball of River's header from test-animations                                                               |
| [src/stadiumSlide.js](src/stadiumSlide.js)                            | Run, jump and slide of River's stadium slide from test-animations, over speed streaks and the Monumental                                      |
| [src/trackingShot.js](src/trackingShot.js)                            | The duel's sky or Monumental stands, tilted grass and speed lines, shared by dribble scenes and the run-up                                    |
| [src/sideRun.js](src/sideRun.js)                                      | Side-on live tracking shot from test-animations over the still stadium: grass blades, shadows and the pushed ball                             |
| [src/mapControls.js](src/mapControls.js)                              | Held keys, input axes, directional receiver selection and focus loss                                                                          |
| [src/actions.js](src/actions.js)                                      | Receiver selection, contested actions, defensive counters, possession outcomes and scoring                                                    |
| [src/techniques.js](src/techniques.js)                                | Special moves, rating bonuses, costs and role requirements                                                                                    |
| [src/driveShot.js](src/driveShot.js)                                  | Francescoli's special shot: his face, the wind-up, the boot on the ball and its glowing flight                                                |
| [src/encounters.js](src/encounters.js)                                | Opponent proximity, repeat contact, possession checks, command costs and confirmation                                                         |
| [src/corners.js](src/corners.js)                                      | Practice corners: where both teams stand and who can cut out the cross                                                                        |
| [src/freeKicks.js](src/freeKicks.js)                                  | Practice fouls: which plays can be one, and setting up the free kick                                                                          |
| [src/director.js](src/director.js)                                    | Converts a resolved play to timed clips and advances the playback clock                                                                       |
| [src/cinema.js](src/cinema.js)                                        | Phaser overlay texture, speed (F) and skip (Space, Escape) keys, and shutdown cleanup                                                                                |
| [src/cinematicArt.js](src/cinematicArt.js)                            | Draws each camera view, player poses, ball flight and effects                                                                                 |
| [src/passArt.js](src/passArt.js)                                      | Draws the strike, flight and first touch for completed ordinary passes                                                                        |
| [src/passMap.js](src/passMap.js)                                      | Temporary pass target, map highlight, confirmation and return to the command menu                                                             |
| [src/commandMenu.js](src/commandMenu.js)                              | Player preview dialog, keyboard navigation, command button and cancellation                                                                   |
| [src/ai.js](src/ai.js)                                                | Team tactics, movement targets, command selection and difficulty                                                                              |
| [src/competition.js](src/competition.js)                              | Period boundaries, restarts, substitutions, shootout and winner                                                                               |
| [src/spectator.js](src/spectator.js)                                  | Format and speed controls, tactical display, event log and final scorecard                                                                    |
| [src/simulation.js](src/simulation.js)                                | Match state, fixed ticks, movement, possession, energy, clock, events and snapshots                                                           |
| [src/environment.js](src/environment.js)                              | Cloud parallax or the Monumental, grass projection and scene texture lifetime                                                                 |
| [src/kits.js](src/kits.js)                                            | Opening player, home kit colours and default stride length                                                                                    |
| [src/roster.js](src/roster.js)                                        | Optional names, heads, body proportions, strides and animation files by team and shirt number                                                 |
| [src/appearances.js](src/appearances.js)                              | Combines each profile with the uniform, loads images once per URL and checks frame widths                                                     |
| [src/gait.js](src/gait.js)                                            | Pure stride, joint positions, idle breathing and contact timing                                                                               |
| [src/dribble.js](src/dribble.js)                                      | Ball position, rebound height and roll from gait and distance                                                                                 |
| [src/ball.js](src/ball.js)                                            | Football panel geometry, projected rotation, shading and ground shadow                                                                        |
| [src/runnerSprites.js](src/runnerSprites.js)                          | Selects a full-player sprite by stride phase and aligns the boots with the pitch                                                              |
| [src/spriteAnimations.js](src/spriteAnimations.js)                    | Adds loaded strips as Phaser sprite sheets and animations, and removes them on shutdown                                                       |
| [src/player.js](src/player.js) and [src/portrait.js](src/portrait.js) | Projected body, kit, shadow, hair and expressions                                                                                             |
| [src/luna.js](src/luna.js)                                            | Luna’s inked curls, headband, side and rear views and facial expressions                                                                      |
| [src/sheet.js](src/sheet.js)                                          | Character references and frame inspection in [sheet.html](sheet.html)                                                                         |
| [src/stadium.js](src/stadium.js)                                      | One-time drawing of stands, spectators, flags, floodlights and boards                                                                         |
| [src/scroll.js](src/scroll.js)                                        | Browser-independent preview speed and distance calculation                                                                                    |
| [src/hud.js](src/hud.js)                                              | DOM updates, accessible energy meter and numbered SVG markers (spread apart on the map only, so none overlap), ball and formation debug lines |
| [src/match.js](src/match.js)                                          | Pitch size, preview ratings, seeded randomness, elapsed time and energy limits                                                                |
| [src/loadingScreen.js](src/loadingScreen.js)                          | Block bar and percentage that cover the page until the match can start                                                                        |
| [src/addedTime.js](src/addedTime.js)                                  | The user's match clock, the minutes added for stoppages and when the referee ends a half                                                      |
| [src/startMenu.js](src/startMenu.js)                                  | Title, instructions, difficulty and Start button that hold the match, and its keys, until pressed                                             |
| [src/difficulty.js](src/difficulty.js)                                | What Easy, Regular and Hard change in the user's match                                                                                        |
| [src/music.js](src/music.js)                                          | Looping track for each team on the ball, the goal's own and the sound of the referee's calls; silent on pause and in a hidden tab             |
| [src/muteButton.js](src/muteButton.js)                                | Speaker button and M key that silence the music and turn it back on                                                                           |
| [src/spanish.js](src/spanish.js)                                      | Spanish names of plays, outcomes, roles and halves shown in the River–Boca match; the rules keep the English words                            |
| [src/metrics.js](src/metrics.js)                                      | Pure formatting of loading progress and frame diagnostics                                                                                     |

On startup, `main.js` creates a match from the preview and selected kit.
`drawFormation` replaces the SVG markers from that state. Player previews and AI matches
start a simulation runner. The static preview and stadium retain their initial HUD.

The scene loads either the Rivera illustration or the sky and cloud images.
It reports readiness after its first render.
A failed load leaves Retry visible and skips drawing the missing texture. Retry
reloads the page. The debug overlay samples Phaser timing every 250 ms.

The 1280 × 1120 design reserves 100 units for the header, 592 for the scene and
428 for the lower panel. CSS scales the stage together. Keep the 1280 × 592 canvas
in proportion. Windows at least 5:3 wide switch to a 1800 × 692 design: the scene
keeps the full height and the scoreboard and map stack in a 520-unit column beside
it. Sizes in [layout.css](src/layout.css) use `var(--cq)`, one 12.8-unit design step,
so both arrangements share the same type scale. The tactical pitch uses metres on a 105 × 68 field, independent of
display pixels.

Every match screen, including the AI match page, uses the NES Captain Tsubasa look of
the command menu: Press Start 2P lettering, flat NES colours (black, blue `#0000bc`,
yellow `#f8b800`, red `#d82800`, cyan `#3cbcfc`) and white borders with notched pixel
corners. `--px` sets the border width. The pixel font is about twice as wide as Barlow
Condensed, so its type sizes are roughly half the old ones. The painted scene and the
cinematic captions keep their anime artwork and lettering.

## Environment rendering

The standalone stadium demo uses `advance`. Its distance increment drives every
moving layer. Clouds wrap offscreen at two speeds. The renderer reuses the sky
until a cloud changes pixel position. The stands recede as one cached texture.
Each grass row samples a repeating eight-metre strip using a precomputed depth
and width. Randomness affects only decoration generated at scene creation.

The renderer skips updates at rest. On shutdown it removes its controls, update
listener and canvas textures. The stadium demo retains its own Run and Stop buttons.

The River–Boca match is played at the Monumental. `main.js` loads its
[painting](public/scenes/monumental.webp) only for that match, and it replaces the sky,
clouds and drawn stands: `environment.js` sets its turf line on the grass line, scaled so it
still fills the width when the stands recede. `cinema.js` hands it to the cinematic as the
backdrop's `stands`. `trackingShot.js` draws it behind the duels, the drawn dribble and slide
and the pass run-up, and `stadiumPass.js` tilts it behind River's kick and pans it behind the
ball's flight, as test-animations does. Scenes that look up at the sky, such as the keeper's
leap, keep the sky. The other modes keep the drawn stadium.

## Player animation

The player preview reads the controlled player’s `moving` flag after each match
update. `advanceRun` eases the stride, ball and pitch together over 260 ms to
start and 340 ms to stop. A quick reversal continues from the current pace.
The map responds immediately. Most players hold a still pose at rest while
the clock, possession and energy continue to update.

The preview derives stride phase from distance modulo each player's stride length.
The appearance layer runs sprite-sheet strides at 90% of their authored cadence.
Sprite runners restart their stride at boot contact when leaving rest.
The renderer shifts their weight over the planted foot using the same phase as the ball.
Rivera uses 3.6 metres. Luna uses 3.15 metres and dips his shoulders with each step.
Open `/?scene=player&kit=river` or `/sheet.html?kit=river` for Luna's River Plate
1997 home kit. The River sheet links to the [still artwork](generated_images/ortega-river-concept.png).
By default the running player is drawn from joint positions. An optional `body` in
[roster.js](src/roster.js) scales shoulder width, torso length and muscle thickness.
[appearances.js](src/appearances.js) supplies neutral multipliers when omitted.
[drawPlayer](src/player.js) uses the arm swing to tilt the chest and position the head.
Depth changes the size of the limbs and fists. The trailing boot swings outward
only behind the hips, so the ball contact and match simulation remain unchanged.
The sleeves follow the elbows
and wrists, and the shorts and stripes rotate with the thighs. Both the sheet
and the stadium call the same portrait renderer for Luna. The sheet plays at 12 frames per second for slow inspection. Speed controls
the blend from idle to running. The running player blinks. River #7 and #9 breathe with their heads steady while standing. Directional views remain available on the sheet.
The gait defines two 112-unit leg segments and solves for each knee from the
hip and ankle. The planted boot and the touchdown approach move in straight lines,
and the airborne boot follows a smooth curve through the stride keyframes. The
elbows stay near a right angle, so each fist rises toward the chin in front and
passes the hip behind, and the shoulders turn with the arms. The renderer rotates the pose into the selected view, orders
limbs by depth and adjusts the shadow with foot clearance.

Rivera stands about 480 drawing units tall with a 238-unit hip height. His
silhouette uses swept navy hair and a gold streak. The cream shirt and socks
use teal trim, a diagonal sash and dark shorts. Use a single hard-edged shadow
tone per material with dark outlines. Inspect changes on the character sheet,
which samples the continuous motion at 24 points per stride.

## Player artwork for both teams

Open `/sheet.html?kit=river&player=RIV-8` and switch Player to BOC #1.
The practice opponent is Boca Juniors 2000 (`BOC`). [roster.js](src/roster.js) names
its starting XI after the 2000 Copa Libertadores final, placed in the game's 4-3-3 shirt
slots rather than their historical numbers. `appearance` in [appearances.js](src/appearances.js)
gives outfield players the royal blue shirt with `band: true`. The shirt renderer in
[player.js](src/player.js) then draws a gold chest band, Quilmes on the front and a
gold back number above the band. Each kit's `fold` sets its cel-shading tone. Keepers
only exist as drawings.

[appearances.js](src/appearances.js) selects the full-body runner sheets and action strips
from RIV #10 (Gallardo) for River outfielders and BOC #10 (Riquelme) for Boca outfielders.
An outfielder of either team who blocks a shot or a header plays the interception too.
The shared River front runner sheet depicts Francescoli; the shared side runner and action
strips depict Gallardo. River #9 uses his own
[shot strip](public/players/river/francescoli/shoot-v2.webp).
The drawings include each source player's face, kit and number. Portraits, labels and
match attributes come from the selected player. Keepers play their
own stadium scenes and are never drawn by `player.js`. Undrawn angles still use the joint-based renderer.

While a River outfielder without his own is controlled, the live view shows Francescoli's side-on
[run](public/players/river/francescoli/run-side-stadium.webp) from test-animations' "Conducción
en estadio" instead. `preview.js` passes the metres run;
`sideRun.js` turns them into drawings, streams the grass and pushes the
[ball](public/scenes/rolling-ball.webp) ahead every second stride. River runs toward
the right of the screen, whichever way he moves on the map.
Boca outfielders get the same shot with Riquelme's
[run](public/players/boca/riquelme/run-side-stadium.webp), drawn facing left: the profile's
`facesLeft` makes the runner, the ball and the grass blades all go toward the left of the screen,
the way Boca attacks. A keeper with the ball holds the first drawing of his goal kick.
The stands stay in place behind him, while `preview.js` calls the environment's `stream`:
the turf's bands run toward the horizon under the blades, as in the front view, while the
stands hold still. At rest the shot holds its drawing. A controlled keeper keeps the front view below.

Ordinary River passes play test-animations' "Pase en estadio". `director.js` marks the
script `stadium` and opens it with a `runUp` clip and a longer `strike`, whatever the
outcome, so the opening gives nothing away. `stadiumPass.js` paints two strides of the
side-on run, pushing the ball with `pushedBall` from `sideRun.js`, then the
[kick](public/players/river/francescoli/pass-stadium.webp) under a tilted sky and, on a
completed pass, the [ball](public/scenes/aerial-ball.webp) flying toward the camera across
the pass sky.
Boca outfielders play the same pass with Riquelme's
[kick](public/players/boca/riquelme/pass-stadium.webp), framed the other way round: the profile's
`facesLeft` mirrors the run-up, the tilt and slide of the stands, the kick's positions and the
ball's flight about the middle of the frame, while the drawings keep their own direction.
Boca outfielders also share Riquelme's other drawn moves: the dribble
[regate](public/players/boca/riquelme/dribble-beat.webp), the
[slide](public/players/boca/riquelme/slide-stadium.webp), the
[interception](public/players/boca/riquelme/intercept-stadium.webp), the
[header](public/players/boca/riquelme/header-stadium.webp), the
[shot](public/players/boca/riquelme/shot-stadium.webp) and the
[celebration](public/players/boca/riquelme/celebrate-stadium.webp) with blue and gold paper.
Each art entry carries `facesLeft` and its scene computes `heading = -1`, mirroring only positions
(player, ball, shadows, streaks, the pan of the stand) through `screenX(x, heading)`. The drawing
and the Monumental backdrop are never flipped. The keeper has none of this art.

River #2 ([Ayala](public/players/river/ayala)), River #3 ([Sorín](public/players/river/sorin)), River #4 ([Díaz](public/players/river/diaz)), River #5 ([Astrada](public/players/river/astrada)), River #6 ([Berizzo](public/players/river/berizzo)), River #7 ([Salas](public/players/river/salas)),
River #8 ([Monserrat](public/players/river/monserrat)), River #10 ([Gallardo](public/players/river/gallardo)),
River #11 ([Berti](public/players/river/berti)), Boca #2 ([Bermúdez](public/players/boca/bermudez)), Boca #3 ([Arruabarrena](public/players/boca/arruabarrena)), Boca #4 ([Ibarra](public/players/boca/ibarra)), Boca #5 ([Serna](public/players/boca/serna)), Boca #6 ([Samuel](public/players/boca/samuel)), Boca #7 ([Barros Schelotto](public/players/boca/schelotto)), Boca #8 ([Battaglia](public/players/boca/battaglia)), Boca #9 ([Palermo](public/players/boca/palermo)) and Boca #11 ([Basualdo](public/players/boca/basualdo)) play all nine stadium scenes with their own
drawings. Every River and Boca outfielder also has his own drawings for receiving a pass and
waiting for one in the rival's area. `outfielderArt` in `roster.js` lists the nine stadium scenes,
and `appearance` prefers a player's own scenes to the ones his team shares. These
players' remaining strips are still the shared ones.

When a River outfielder scores, the `celebrate` clip plays test-animations' "Festejo de gol"
instead of the drawn strip and the GOAL! lettering. `stadiumCelebration.js` plays the six
[celebration drawings](public/players/river/francescoli/celebrate-stadium.webp) with him
standing in front of the Monumental, enlarged as in the shot: a pause with the fists low, the
arms opening and a salute, while red and white confetti falls behind him. The drawings take
2.3 seconds and the last one holds for the rest of the 3-second clip.

When a River outfielder cuts out a rival's pass, the receive clip plays test-animations'
"Interceptar pase" at its own 1167 ms pace. `stadiumIntercept.js` paints the
[close-up](public/players/river/francescoli/intercept-stadium.webp) of his jump over
diagonal streaks, then the low-angle stretch in front of the Monumental, its boot
deflecting the aerial ball. The Monumental sits 190 px further left than in
test-animations, so it also fills the game's wider frame.
B opens the Debug panel. Its "Play River interception" button plays it on demand: `main.js` builds a
Boca #10 pass intercepted by the controlled River outfielder and `cinema.js` plays it with
`rehearse`, which leaves the match untouched. "Play River goal celebration" does the same
with a made-up goal by that player and keeps only its `celebrate` scene.

A River outfielder who has just received a pass inside the area he attacks gets a second
way to finish: **Header** (12 energy) appears in the command menu next to Shoot.
`canHeader` in `encounters.js` checks that the last action was a completed pass to him,
that he still holds the ball and that `inPenaltyArea` is true for his team. Choosing it
resolves as a normal `Shoot`, so the keeper, the odds and the energy cost are the same, and
only marks the result with `header: true`. `director.js` then gives the `strike` clip two
seconds (`stadiumHeaderMs`) and `stadiumHeader.js` paints test-animations' "Cabezazo": the
jump borrows the interception's first drawing over the speed streaks, then four
[drawings](public/players/river/francescoli/header-stadium.webp) from a low angle in front of
the rising Monumental, with the ball dropping onto his forehead and flying at the camera.
The Debug panel's "Play River header" button plays it on demand without touching the match.

River outfielders' shots play test-animations' "Disparo en estadio". `director.js` marks the
script `stadiumShot` and gives its `strike` clip the volley's full two seconds, for special
shots too. `stadiumShot.js` paints the [volley](public/players/river/francescoli/shot-stadium.webp)
in front of the [Monumental's stands](public/scenes/monumental.webp) and the aerial ball, which
drops onto the instep and flies over the camera while it pulls back. The stand is enlarged about the turf
line so it also fills the game's wider frame. The usual `flight` clip and the keeper follow.

A completed pass to an outfielder of either team outside the area he attacks ends on `trap`:
[stadiumTrap.js](src/stadiumTrap.js) plays test-animations' "Recepción de pase" over the live
stadium, with no background of its own. He stands where the side-on run draws him (`feetY` and
`runnerBackX` in `sideRun.js`), so the cut to live play is smooth. Each River and Boca outfielder
has his own drawings, such as [Salas](public/players/river/salas/trap-stadium.webp) and
[Palermo](public/players/boca/palermo/trap-stadium.webp). Boca's scene mirrors positions only. A receiver
without one goes straight to live play if he has a side-on run, and otherwise keeps the receive scene.

Open `/sheet.html?kit=river&player=BOC-10&motion=1` to see Riquelme's
motion art, shared by every Boca outfielder. The [Riquelme portrait](public/players/boca/riquelme/portrait.png)
appears on his sheet and in encounters. The [Palermo portrait](public/players/boca/palermo/portrait.webp)
appears on the BOC #9 sheet. In River practice, choose any Boca outfielder under Debug → Give ball to
to see the shared running artwork.

The sheet reads each optional `concept` from [roster.js](src/roster.js).
Use **Inspect motion** on a portrait to open the animated sheet, for example
`/sheet.html?kit=river&player=RIV-7&motion=1`. For single-expression portraits
the sheet shows a side stride and front ball contact alongside the standing views.
River #1 shows the [Burgos portrait](public/players/river/burgos/portrait.png)
at `/sheet.html?kit=river&player=RIV-1`. He is never drawn by
`drawPlayer`: the live view and every scene use his own drawings, so the sheet has no motion view.
To preview distribution, open Debug in River practice and select RIV #1 under
Give ball to.

River #11 uses the [Berti illustration](public/players/river/berti/portrait.png)
on his sheet. The pitch and cinematics use his [front](public/players/river/berti/head.png)
and [turned](public/players/river/berti/turn.png) views with the short-sleeved River kit.
The pass selector uses his [avatar](public/players/river/berti/avatar.png).

River #7 has a [Salas illustration](public/players/river/salas/portrait.png) at
`/sheet.html?kit=river&player=RIV-7` and a [pass avatar](public/players/river/salas/avatar.png). His [front](public/players/river/salas/head.png)
and [turned](public/players/river/salas/turn.png) heads are used for the joint-based views.
When Salas receives a pass in River practice, the scene shows his [own first touch](public/players/river/salas/trap-stadium.webp)
outside the rival's area. Press Space during the scene to resume live play.

The `river97` setting selects the reference shirt and sleeve length independently
of the captain's armband. It has no effect on match speed. River #9 has a
[Francescoli concept](public/players/river/francescoli/portrait.png) at
`/sheet.html?kit=river&player=RIV-9`. His [avatar](public/players/river/francescoli/avatar.png) appears when choosing a receiver.
The [front](public/players/river/francescoli/head.png) and
[turned](public/players/river/francescoli/turn.png) heads cover portraits and other views.
For custom portraits, `preview.js` passes elapsed time to `gait.js` for breathing.
Head height follows the running stride independently of breathing.
In live play, the stadium scales the shared River and Boca runners and the ball
from 1.11 at rest to 1.15 at full stride. The vertical adjustment keeps the
ball shadow in view. The knees bend with the hips while both boots stay planted.
The pose fades into the running stride without changing match speed or possession.
The captain wears an armband and the reference shirt design. The stadium link starts a new
practice session with the team's opening player. The AI spectator map uses markers.

Put transparent PNG or WebP artwork under `public/players/` and configure it in
[roster.js](src/roster.js). Set the shared outfield `runner` and `animations`
on RIV #10 and BOC #9. Set `portrait`, `menu` and `concept` on the individual player's entry.
The built-in heads are `'luna'` and `'rivera'`. A supplied head uses a centered image for every expression, including the
opening close-up. Add an optional `turn` URL beside `src` for side views.
Unconfigured actions keep the animated body with its team uniform and number.
A missing configured image or an invalid frame count shows an error and Retry.

- Use one horizontal strip of equal-width frames per action. For example, eight
  256 × 512 frames make a 2048 × 512 PNG. Include the kit and shirt number.
  Center the feet at the bottom. Leave out the ball and shadow.
- Draw one view per strip. Face forward for live play and right for side views.
  The renderer mirrors leftward views and applies the cutscene's jump and tilt.
  The sheet samples the motion at 24 points and mirrors the same strip for left views.
- `idle` loops once a second. `run` loops once per stride. The other strips
  play once per clip. Use `dribble` for the duel, `pass` and `shoot` for kicks,
  `receive` for receptions and interceptions, `tackle` for challenges and counters,
  `block` for a field block, `save` for the keeper dive and `celebrate` after a goal.
  Set kick contact near 61% of the strip and pass reception at the end.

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
Each player has a 4-3-3 starting position. In player mode the controlled player
moves only with keyboard input. While he has the ball, everyone else follows
`positionTeams` from [ai.js](src/ai.js), the same targets AI matches use: his
teammates push forward, the nearest fresh rival closes him down and rival defenders
mark his forwards. Practice positioning presses at 4 m/s instead of 8, so a rival
reaches a carrier who stands still within a few seconds, as in Captain Tsubasa 2,
but the 6 m/s carrier can run away. `moveOthers` in [simulation.js](src/simulation.js)
applies these targets each tick.

With `leadCarrier`, set only while the user has the ball, his forwards aim 20 m ahead of the
carrier and his midfielders 10 m, at 7.5 m/s. Defenders stay to cover. A runner goes round a
teammate in his way (`wayRound`), and `separate` moves the rival marking him aside.

When BOC wins the ball, `cpuStep` hands that possession to the CPU. `planPlay`
points `controlledId` at the carrier, so the scene, header and command checks follow
him, and he runs, passes, dribbles and shoots by the AI match rules. Meanwhile
`cpuStep` orders the ten home outfielders by distance to the ball each time it reaches another
rival. The first ID in `defenderOrder` selects the gold map marker and the
player who receives directional input through `steer`. He holds position at rest.
The remaining players follow AI positioning. The goalkeeper stays automatic.

```text
BOC #10 takes possession → nearest RIV outfielder turns gold
  → X or its button selects RIV #7 → arrows move #7 while the camera follows BOC #10
  → BOC #10 passes to #9 → the RIV outfielder nearest #9 turns gold
  → home recovery clears the selection and restores attack controls
```

While Boca attack, the teammate who closes the carrier down stands three metres from him on River's
goal side, and `positionTeams` in [ai.js](src/ai.js) counts anyone the carrier has passed as eight
metres further away. He does it alone, even near goal, while the defenders hold their line. Boca keep approaching from whichever side they are on.

In [commandMenu.js](src/commandMenu.js), X and its button both call
`switchDefender` in [simulation.js](src/simulation.js). Rotating the list lets the
user reach every outfielder while players move. [hud.js](src/hud.js) draws the
gold selection independently of the white ring around the ball carrier.
Use Debug → Give ball to → BOC #10 in River practice to try it. Move focus
off the dropdown before using the keyboard.

During rival possession `canCommand` keeps the command menu closed. Each CPU action plays its
cinematic like a confirmed command. When the home team wins the ball, `returnControl`
gives control to the new carrier, or to the teammate nearest a loose ball, and marks
rivals already in contact as engaged so they must separate before challenging him.
A loose ball uses the same positioning, so the nearest player on each team chases
it. A rival who collects it starts CPU possession; a teammate who collects it takes
over keyboard control. When a teammate the user does not control holds the ball
(Give ball to), off-ball players move up to 4 m/s toward their starting positions
shifted by the ball’s displacement from midfield. Keepers shift less. Movement
events and energy apply to keyboard control.

The SVG uses one unit per metre. `drawFormation` builds the numbered markers once
and returns a frame update that moves them in place. `#carrier`, a fuchsia ring and arrow,
follows whoever has the ball on either team; gold only marks the player under control. Debug draws dashed lines
from starting positions. In player previews, Give ball to places a loose ball at
the selected player for the next simulation tick to resolve.

A possessed ball follows its owner. A loose ball goes to the closest player within
one metre. Equal distances use the seeded generator stored in the match.

`createRunner` accumulates elapsed milliseconds and in player mode reads input once per 60 Hz
tick. It normalizes diagonals and clamps movement to the 105 × 68 pitch. Maximum
speed is 9 m/s. Actual movement costs two energy points per second, and the player
the user moves gets none back, even standing still. In practice play everyone else,
rivals included, regains one every four seconds, running or not, except the rival on
the ball (`restPlayers`). Zero energy emits an event
and leaves movement available. The clock counts whole seconds from the initial
match time. The user's match plays its 90 minutes in two real minutes of play; AI matches take three.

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
The competition records the goal, resets the formation and gives BOC the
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

## Formation changes

In the playable match, P or the on-screen **Opciones** button pauses play. Up and Down
choose **Reanudar** or **Formación**. `formationMenu.js` renders three previews of the
home team's shirt positions using `lineUp` from `formations.js`. Left and Right change
the selected card. Enter confirms and resumes play. Escape goes back without applying the
selection. Confirming updates the home formation, base positions and roles in
`simulation.js`. Players move toward their new positions, and the next kickoff uses the new formation.
The change keeps the same score, timer, player identities, energy and ball.

## Encounters and commands

After formation movement each tick, `checkEncounter` looks for opponents within
four metres of the controlled ball carrier. A new contact opens one encounter
listing all opponents in range. A defender becomes eligible again after moving
more than five metres away or after possession is lost. The match snapshot
includes both the encounter and the set of engaged defenders.

The runner stops at the contact tick and discards extra frame time. The preview
also stops advancing while the dialog is open. Manual commands use the same
match state. A movement key held into the menu stays held, so after a won duel the
carrier keeps running without pressing it again. Keys pressed inside the menu only
choose a play. Each arrow, or its WASD key, lights the play on that side of the cross, and pressing
it again moves through the plays stacked there. Enter confirms and Escape
cancels; there is no on-screen Cancel button.

The plays are laid over the scene in two glass panels beside the scoreboard: Gambeta up, Pase left,
every shot right and Pared down, each with its cost, then the energy and ratings of the player who
acts. `playSlot` in [commandMenu.js](src/commandMenu.js) places them. The dialog covers exactly the
stage, so its panels line up with the scoreboard, while the map, the player's tag and the C button
hide. On a phone held upright the panels go under the scene.

`finishEncounter` checks affordability and charges a confirmed choice once.
The displayed energy rounds down to whole spendable points. Dribble costs 6,
Pass 4 and Shoot 12, regardless of the number of opponents or the outcome.

### Choosing a pass receiver

Pass opens a second view of the same pending encounter. The
pitch uses SVG references to the existing field, players and ball. The
highlight and dashed line are local to the dialog. Aiming starts on the
nearest teammate.

```text
Pass → highlight #7 → Down highlights #8 → Enter submits #8 to finishEncounter
                           ↓
                       Escape returns to Pass without spending energy
```

`passTargets` excludes opponents, the ball carrier and both goalkeepers. The AI,
the pass map and command validation use this same list. `nextReceiver` looks
in the direction of an arrow key or WASD, preferring short moves with less
sideways travel. Q and E cycle through the whole list, even when teammates
overlap. Tapping a teammate also selects them. The clock, possession and
energy stay frozen until confirmation. `finishEncounter` validates the chosen
ID again and `resolveAction` checks the pass for interceptions. See the
[map controls tests](tests/mapControls.test.js) and [player tests](tests/player.spec.js).

### Goalkeeper distribution

In practice, [simulation.js](src/simulation.js) pauses when the home keeper
catches a shot or collects a loose ball. After any save playback,
[commandMenu.js](src/commandMenu.js) opens the regular pass map if the keeper
can afford a pass. Escape returns to the commands without spending energy.

```text
Burgos catches a shot → choose #3 at 17 m → confirm Kick
  → resolve interceptions → play the goal kick → control #3 if complete
```

`passDelivery` in [actions.js](src/actions.js) names every keeper's pass a kick, near or
far, and the map shows it. The action stores it before possession changes, even on an
interception. Each keeper plays his [goal kick](public/players/river/burgos/goal-kick-stadium.webp)
(`stadiumGoalKick.js`) in place of the strike and flight scenes, and the live view holds its
first drawing while he has the ball. When he cuts out a pass or stops a dribble he plays his
catch, or his punch if the ball runs loose.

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
  After a successful dribble, beaten defenders cannot move or start another
  encounter for two seconds of live play. Cinematic playback pauses that timer.
- Pass defaults to the closest teammate. Opponents near the pass segment can
  intercept in travel order: within 2 m beside the passer, growing to 4 m from 25 m on,
  as they have longer to react (`inLane`). The last one it beats is shown missing it. The automatic practice kickoff instead
  goes back to the closest teammate at least 10 m behind the centre spot, so play does
  not open on a duel with the rivals near the halfway line.
- Shoot checks the same corridor toward the goal centre, then tests the
  goalkeeper once. Every metre beyond 12 reduces shooting by 1.3 points
  against the keeper. A goal increments the score and retains the scorer's ID for playback.

### Added time

Each half of the user's match lasts 45 minutes, plus what its stoppages are worth: half a minute for a
goal or a foul, a whole one for a penalty and a quarter for a corner, rounded and up to five. A half
without any ends on time. [addedTime.js](src/addedTime.js) fixes the figure as the 45 minutes run
out, and the HUD shows it above the scoreboard until the whistle.

Added minutes last three real seconds each instead of 1.3. The referee then waits for a pending shot,
set piece or attack within 30 m of goal to end, for a minute at most. The second half starts at
45:00. AI matches keep their own clock.

### Difficulty

The start menu sets `match.mode` to Easy, Regular or Hard from [difficulty.js](src/difficulty.js).
Without a mode, as in AI matches, the plain rules above decide.

- `resolveAction` adds the mode's `rivalRating` to Boca's side of every duel, but not to penalties.
- The mode also sets how long Boca takes to decide and how fast it closes the user down.
- `passRivals` adds the outfielder closest to the receiver to a pass that gains 5 m or travels
  20 m, if he is within `markMetres`. Every metre beyond 20 costs the passer half a point.
  Both teams' passes follow this, but corners do not.

### Keeper saves

In practice every Boca shot waits for the River keeper. `decide` in [ai.js](src/ai.js)
leaves the shot pending, so the match freezes before any roll. The encounter records whether
Riquelme chose Drive Shot so the keeper answers that same shot. The command menu names the shooter,
shows the keeper's ratings and offers two saves, picked with the arrows and Enter like any other play:

| Save  | Effect                                                                                     |
| ----- | ------------------------------------------------------------------------------------------ |
| Catch | Normal keeper rating. Holds the ball, then the keeper distributes. A near tie spills it.   |
| Punch | +15 save rating. Never holds: the ball lands loose 13 m out, away from the shooter's side. |

Every dive costs the keeper 6 energy. From half his energy down he saves worse, up to 15 rating
points less when exhausted (`saveFatigue` in [actions.js](src/actions.js)), for both teams and both
saves. `restPlayers` in simulation.js gives a waiting keeper one point back every four seconds, only
while the ball is outside his own area.

`answerShot` in [simulation.js](src/simulation.js) resolves the shot through
`finishEncounter`, which passes the save to `resolveAction`. Control then returns as after
any rival action. Escape cannot cancel a pending shot. The cut-in holds the ball in the
air for 1.1 s and Burgos [bracing](public/players/river/burgos/ready-stadium.webp) in front of his
net for 1.5 s before the menu opens (`stadiumReady.js`). AI matches keep the old automatic save.
Both keepers, Burgos and [Córdoba](public/players/boca/cordoba/portrait.webp), play the same
scenes with their own drawings, which `keeperArt` in [roster.js](src/roster.js) lists. Every save
opens on the dive, so it never gives away how it ends:

- He holds the ball: `stadiumCatch.js`.
- He punches it away or it spills loose: `stadiumPunch.js`.
- A goal: `stadiumConceded.js`, then the celebration.

Córdoba also braces for the user's shots, before his dive.

```text
Boca shoots ─► encounter { shot: true } ─► strike ─► flight ─► Burgos braces ─► menu: Burgos vs shooter
   Catch ─► Saved (keeper passes next) · Loose ball · Goal
   Punch ─► Punched (corner, or the nearest player collects it) · Loose ball · Goal
```

### Corners

In practice 55% of the blocked shots go out for a corner, the same share as in AI matches. So do
70% of the shots a keeper punches away (`punchCornerChance`), on the side away from the shooter:
the user's Punch, or any save the keeper could not hold.
`followCorner` in [encounters.js](src/encounters.js) decides it and `startCorner` in
[corners.js](src/corners.js) sets both teams: the #10 at the flag, four finishers with their
markers in the area and one teammate short. `match.corner` holds the step.

```text
blocked or punched shot ─► corner: 'kick' ─► pass map: choose a receiver (no Back) ─► cross
   his marker wins ─► Intercepted · Loose ball
   reaches the area ─► corner: 'control' ─► Header, or Control to bring it down and play on
   short pass ─► normal play
```

The cross flies over everyone but the receiver's marker. The rival's corner runs by itself in
`cpuCorner` ([simulation.js](src/simulation.js)): he waits 1.5 s, crosses to a random finisher,
and a completed cross is always headed. The header waits for the user's keeper as any other rival
shot does: `pendingShot` in [encounters.js](src/encounters.js) tells the two apart.

The Debug panel's "Force River corner" and "Force Boca corner" buttons call `forceCorner` and start a
real corner in the match, unlike the scenes the other buttons rehearse.

The referee gives every corner a shot wins: `followCorner` marks the action `cornerWon` and
`director.js` ends its scenes on his `whistle`.

A pass or a cross completed in the rival's area ends on `areaPass` (`stadiumAreaPass.js`).
The scene shows the receiver's own drawing, such as [Salas](public/players/river/salas/area-pass-stadium.webp)
or [Palermo](public/players/boca/palermo/area-pass-stadium.webp).
After the user's own pass `offerAreaPlay` in [encounters.js](src/encounters.js) also stops play
for his choice. `cinema.js` keeps the end of the scene behind that menu until `main.js` finds no
encounter pending and calls `release`.

```text
pass into the area ─► areaPass scene ─► its last picture stays ─► menu
   play chosen ─► its cinematic      Esc · Control ─► live play
```

When a pass or a shot gets past an outfielder, `director.js` adds `missed` after the flight: the
same jump as an interception, then `drawMiss` in `stadiumIntercept.js` sends the ball under his
raised leg for 900 ms. Only the last one beaten is shown, and never for a shot the user's keeper
answers. The tactical map hides during both scenes, so it does not give the result away.

### Fouls

In practice 28% of the dribbles an outfielder tackles are fouls (`foulChance`), the same share as
in AI matches. `callFoul` in [encounters.js](src/encounters.js) decides it and `startFreeKick` in
[freeKicks.js](src/freeKicks.js) returns the ball to the fouled player and sends the rivals back
9.15 m. One in the attacked area is not given, as practice play has no penalties.

```text
dribble tackled ─► slide ─► foul? ─► referee whistles
   River fouled ─► match.freeKick ─► menu: Pass or Shoot (no Escape)
   Boca fouled  ─► waits 1 s ─► plays on by itself
```

While he whistles for a corner, a free kick or a penalty, `refereeScene.js` writes the call over him.
`refereeDecision` in [director.js](src/director.js) reads it from the action.

The Debug panel's "Force foul on River" and "Force foul on Boca" buttons foul the #10 of each team.

In River–Boca, `blowWhistle` in [main.js](src/main.js) plays the referee whenever `match.half`
changes: before the kickoff, before the second half and at full time. A play that ends the half
finishes first. Match time stands still while he is on screen, and Space skips him.
`cinema.js` exposes the whistle pose for every appearance. `music.js` plays the same short
whistle once at that pose. A corner, free kick or penalty also restarts the background track
after the whistle and a short pause. The whistles at the start and end of periods play over
the background track.

In the playable match, `main.js` opens the final score dialog after the full-time whistle
finishes or is skipped. **Jugar otra vez** reloads the same match URL and returns to the
difficulty menu to start a fresh match.

River's corners play Francescoli's [corner kick](public/players/river/francescoli/corner-stadium.webp)
(`stadiumCorner.js`) in place of the strike and flight scenes. Boca's play
[Riquelme's](public/players/boca/riquelme/corner-stadium.webp), mirrored toward the left. Each entry
gives the drawing's `height` and `bootX`, which keep both takers equally tall and their standing boot still.

### Restarting after a goal

In practice, `finishEncounter` calls `placeKickoff` in [competition.js](src/competition.js)
with the conceding side. Both teams return to formation and the new carrier takes
the centre spot. The simulation stops on the scoring tick so movement cannot
displace the kicker before playback ends. The HUD then reveals the score and carrier.

```text
River scores → celebration ends or is skipped → Boca #10 at centre → CPU starts after 1 s
Boca scores  → celebration ends or is skipped → River #10 at centre → user can play immediately
```

AI matches use the same formation reset after `afterPlay` checks period boundaries.

### One-two in player practice

Choose **Pared** in the command menu and select a partner on the pass map. The starter pays
8 energy. If the first pass reaches the partner, the starter runs 12 metres toward goal or stops
at the goal line if it is closer. The partner returns the ball to that position with his own passing
rating. Either pass can be intercepted or spill loose. Control follows the resulting possession
using the same rules as a regular pass.

```text
Pick partner → first pass → starter runs off the ball → first-time return → starter receives
                  └─ first pass cut: stop there              └─ return cut: rival wins the ball
```

Both passes resolve in `actions.js` before a single playback starts. The first leg keeps its
original distance and replaces its first touch with the starter's run. The return uses the
partner's kick drawings from just before contact, then the usual reception or interception.
The tactical map stays hidden through the one-two and returns with the resolved positions.
Skipping the scenes resumes with the same result.

### Controlling the receiver

For passes in player mode, `finishEncounter` charges the passer and changes `controlledId`
only for a completed Pass or Laser Thread. An interception or loose ball leaves
keyboard control with the passer. Debug transfers still change possession alone.

```text
Luna #10 passes to #8 → resolve and charge #10
                              ↓
             Complete → #8 gets the ball and keyboard control
                              ↓
             Playback ends or is skipped → show #8 and resume input
```

The menu and pass map look up the current player each time they open. The
next pass starts at #8, who can pass back to #10. During playback the HUD
shows the passer's remaining energy. When playback ends, `preview.js` looks up
the receiver's appearance by controlled ID. The HUD switches the gold marker,
number, name and energy together. Each player keeps their own ratings and energy.

On a completed pass the receiving clip ends at ball contact. The live runner
starts in stride. With no input, the receiver takes a 1.5 metre touch toward
the opposing goal and slows to a stop over 20 ticks (one third of a second).
The simulation stores the start tick so a replay uses the same braking curve.
The touch costs no extra energy. Steering replaces it immediately, and opening
a command, losing the ball or starting a new attack cancels the remaining touch.

New attack, in the Debug panel, restores the opening formation and gives the original
player control and possession, preserving score, seed, clock and energy.
See the [action tests](tests/actions.test.js) for handoffs and interceptions.

## Special techniques

The player's command menu offers Dribble, Pass and Shoot, plus Header right after a pass received in the area. River's
Francescoli (#9) and Boca's Riquelme (#10) have Drive Shot (`hasDriveShot` on the player).
Riquelme can choose it when he shoots under pressure in practice, or in spectator matches with
Specials on. Shoot costs 12 energy. Both shots follow the same block and goalkeeper checks.
The keeper's special counter is deferred. Distance does not weaken Drive Shot.

| Move         | Eligible player                                   | Energy | Rating bonus |
| ------------ | ------------------------------------------------- | -----: | -----------: |
| Ghost Step   | Outfield ball carrier                             |     16 |  +22 dribble |
| Laser Thread | Outfield passer                                   |     12 |     +16 pass |
| Iron Slide   | First eligible outfield tackler facing Ghost Step |     10 |   +11 tackle |
| Drive Shot   | Francescoli and Riquelme                          |     40 |    +50 shoot |

The menu and AI use `canUseTechnique` to check eligibility. `finishEncounter`
validates the command again before spending energy or drawing randomness.
`resolveAction` applies the bonus to the current action. Iron Slide costs
energy when attempted, including a failed attempt. The result identifies
the countering player so the director can show Iron Slide before that duel.

Drive Shot plays test-animations' scene of the same name (`src/driveShot.js`) in place of the title
card, the strike and the ball's flight. It borrows the volley drawings of `stadiumShot`;
Francescoli's `driveDetails` supplies his face and boot close-ups. Riquelme uses his own portrait
and the contact drawing from his stadium volley. `cinema.js` starts the shared 6.9-second sound with
the scene so the wind-up, impact and flight stay in sync.

Enable Specials in spectator mode or open `/?scene=ai&specials=on`.
Both teams consider techniques under pressure with at least 40 energy.
Match events records the techniques and outcomes. See the
[technique tests](tests/techniques.test.js) and [browser tests](tests/techniques.spec.js).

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

For example, a saved shot goes from the kick to the ball in flight and the keeper
catching it. `cinema.js` starts the sound when the drawing reaches contact.
`music.js` loads a distinct sound for shots and passes and plays them through the match
audio controls. Each kick of a one-two plays the short pass sound. Pausing or muting also
affects these sounds, and skipping cuts the effect if it has already started.
Only special techniques open on a title card. The last opponent's role distinguishes a
keeper deflection from a field block. Dribbles show each defender in order.
When the last defender has a drawn slide, as River's outfielders share Francescoli's
"Barrida en estadio" from test-animations, `director.js` replaces the duels with his `slide`
clip, 2.7 seconds at the scene's own pace. `cinema.js` tells the director who has one, and
`stadiumSlide.js` paints it: a close-up of the run over diagonal speed streaks, the jump in
front of the Monumental and the long slide over the turf, all cut from one
[sheet](public/players/river/francescoli/slide-stadium.webp). It never plays on an unopposed run.
When the River defender wins the ball, the cinematic ends on the slide and play resumes with
him; when the dribbler beats it, his `carry` clip follows.
When a dribbler with a drawn move wins, as River's outfielders share
[Francescoli's](public/players/river/francescoli/dribble-beat.webp), `director.js` replaces
his duels with one `beat` clip before the carry. `cinematicArt.js` places the ball from the
strip's per-cell position, lift and size, eased between drawings. Lost dribbles and special
techniques keep the duels.
For each duel, `cinematicArt.js` shows an approaching silhouette and cuts to
a tilted side view. Only the last defender can stop the run. Unless the ball
breaks loose, `director.js` ends on the winner's `carry` clip. That front view
uses the live runner's stride and ball contact from `gait.js` and `dribble.js`.
When the winner uses a running sheet, `cinematicArt.js` keeps the sprite and ball
front-facing as the camera slides across to the live view.
A dribble has no title card: it opens on the first duel, or straight on that run when unopposed.

The result stores the original carrier in `actorId`. The director copies each
participant's ID into the relevant clip, so the kick shows the passer and the
reception shows the receiver even when control has already changed. The camera
uses fixed positions. The clips illustrate
what happened without reconstructing exact field coordinates.

For completed ordinary passes, `director.js` snapshots the receiver and distance.
Longer passes spend more time in flight. `cinematicArt.js` delegates this sequence
to [passArt.js](src/passArt.js), which uses the shared knee calculation in `gait.js`
and the sky and cloud textures from `cinema.js`. Goalkeeper deliveries, special
techniques and interceptions keep their existing views.

During playback, `main.js` advances the director with Phaser's elapsed frame
time and suspends match ticks. The hidden runner and pitch stay still.
Throughout every cinematic, `cinema.js` lets the input handler track held directions, so the
carrier moves on the first live tick with the keys that are down, diagonals included. Releasing
a key before the cut cancels that input. The scene releases controls and texture
on shutdown. Cancelled commands never start a sequence. See the
[director tests](tests/director.test.js) and [browser tests](tests/player.spec.js).

## Loading and publishing

`loadAppearances` asks for every player image at once and reports the share loaded; Phaser then
loads the stadium. `loadingScreen.js` shows both as one percentage and hides on the first frame,
or when a file fails and Retry appears. AI matches need no artwork and skip it. `matchArtwork`
leaves out the older drawings of players with every stadium scene; only the character sheet
downloads those.

Artwork paths in `roster.js` start with `/`. The loaders add a dot, and links use `./`, so the
build works in any folder. [pages.yml](../.github/workflows/pages.yml) builds and publishes it on
GitHub Pages after each push to `main` that changes this project.

## Where changes belong

| Change                     | Implementation and verification                                                                                                            |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Adjust stadium parallax    | Keep layer offsets in the scene. Check seams during acceleration and stopping.                                                             |
| Change energy recovery     | Compute recovery in the simulation. Test exhaustion and capacity in Vitest. Check that HUD text, fill and ARIA values agree in Playwright. |
| Change tactical projection | Test the transform at the pitch corners and centre. Render twice and verify 22 markers remain.                                             |
| Change match timing        | Replay identical commands and seed with different render schedules. Compare state and ordered events after the same number of ticks.       |

Keep [unit tests](tests/match.test.js) independent of rendering and exercise browser
integration in [game.spec.js](tests/game.spec.js). The [roadmap](PLAN.md#engineering-and-testing)
sets performance and simulation coverage targets. The current test command runs
Vitest without enforcing a coverage threshold.
