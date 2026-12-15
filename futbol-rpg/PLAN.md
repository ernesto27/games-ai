# Development roadmap — Cinematic Football RPG

**Phase 13 · Special shots deferred** · Phase 5 pause and gamepad controls remain open · **Next approval** Before Phase 14

**Proposed work** · [Individual player attributes](#proposed-work--individual-player-attributes)

Run `npm ci` and `npm run dev` with Node 22.20 or later in the Node 22 series. Use Debug to inspect FPS, frame time and scene. For browser tests, install Chromium with `npx playwright install chromium`.

**Checkpoint 0 passed** — Chromium rendered the artwork without console errors. Tests cover responsive sizing, diagnostics, loading failure and recovery.

## Game direction

Build an original football RPG in Phaser, JavaScript ES modules and Vite. Use a classic 1980s Japanese anime look. The upper scene follows one centered player running toward the camera as the pitch scrolls. Show the player's name, number and energy above the scene. Place the clock and score at lower left beside a tactical map showing all 22 players and the ball. Both views follow the same simulation.

## Milestones

| Milestone | Phases | Deliverable |
| --- | --- | --- |
| M0 | 0 | Development foundation |
| M1 | 1–2 | Complete game environment |
| M2 | 3–5 | Controllable animated player |
| M3 | 6–7 | Synchronized tactical simulation |
| M4 | 8–9 | Functional tactical encounters |
| M5 | 10 | Cinematic gameplay |
| M6 | 11–12 | Complete football match |
| M7 | 13–14 | Special techniques and audio |
| M8 | 15 | Playable campaign |
| M9 | 16 | Release candidate |

## Workflow and acceptance

1. Work on one independently testable task at a time. Define the expected result before coding.
2. Keep the project runnable. Demonstrate a visible result or an automated test for each task.
3. Report changes, reproduction steps, expected and actual results, and any blocked checks.
4. Mark a task complete only after verification. Wait for approval before advancing. Commit only on explicit instruction.

## Engineering and testing

- Keep simulation independent of rendering. Avoid global mutable state, duplicated rules, hardcoded player attributes and frame-dependent behavior.
- Avoid unnecessary dependencies, speculative abstractions and empty future classes. Surface errors and identify incomplete work.
- Run `npm run lint`, `npm run typecheck`, `npm run test`, `npm run test:e2e` and `npm run build` for each task as the tooling becomes available. Document unavailable checks.
- Target 60 FPS with a 16.67 ms frame budget and a fixed 60 Hz simulation. Test from 720p to 4K.
- Require at least 90% simulation coverage, zero console errors or uncaught exceptions, and no sustained memory growth.

## Phase 0 — Project foundation

- [x] 0.1 Initialize project — npm run dev starts the application
- [x] 0.2 Install and configure Phaser — canvas renders
- [x] 0.3 Configure ESLint and Prettier — clean checks
- [x] 0.4 Enable JavaScript type checking — invalid types are detected
- [x] 0.5 Configure Vitest — unit tests run
- [x] 0.6 Configure Playwright — browser smoke test passes
- [x] 0.7 Make the canvas responsive — preserve proportions
- [x] 0.8 Load assets with progress and error handling
- [x] 0.9 Add debug overlay with FPS, frame time and scene
- [x] 0.10 Configure production build — npm run build succeeds

**Checkpoint 0** — Launch the browser application without console errors.

## Phase 1 — Visual layout

- [x] 1.1 Define internal resolution and aspect ratio
- [x] 1.2 Position screen sections
- [x] 1.3 Choose a classic anime color palette
- [x] 1.4 Set readable typography
- [x] 1.5 Display player name, number and energy
- [x] 1.6 Implement dynamic energy indicator
- [x] 1.7 Format match clock
- [x] 1.8 Display both teams and scores
- [x] 1.9 Draw tactical pitch with correct markings and proportions
- [x] 1.10 Review complete static layout

**Checkpoint 1 passed** — Reviewed the 1280 × 1120 layout (8:7) with its 1280 × 592 Phaser scene in Chromium at 1280 × 720, 3840 × 2160, 390 × 844 and 844 × 390. Score, clock and formation use preview data. Energy updates are tested independently.

## Phase 2 — Stadium and environment

- [x] 2.1 Create illustrated sky
- [x] 2.2 Create cloud layers
- [x] 2.3 Create stadium stands
- [x] 2.4 Create spectator layer
- [x] 2.5 Create grass texture
- [x] 2.6 Implement perspective grass bands
- [x] 2.7 Implement environment scrolling
- [x] 2.8 Implement parallax
- [x] 2.9 Implement acceleration and deceleration
- [x] 2.10 Optimize environment rendering

**Checkpoint 2 passed** — Open `/?scene=environment` on the Vite server. Select
Run to accelerate to 8 m/s and Stop to brake. Check the grass bands, stands and
clouds as the camera moves. The default route keeps the Rivera preview.

Reviewed desktop and phone layouts in Chromium. Three 2.2-second samples averaged
about 60 FPS during motion. Unit tests compare travel at 30, 60 and 144 FPS.

## Phase 3 — Player artwork and animation

### 3A Character design

- [x] 3.1 Define character proportions
- [x] 3.2 Create original character concept
- [x] 3.3 Create front-facing character reference
- [x] 3.4 Create side-facing character reference
- [x] 3.5 Create rear-facing character reference
- [x] 3.6 Define uniform colors and details
- [x] 3.7 Define consistent cel shading
- [x] 3.8 Create character expression sheet

### 3B Running animation

- [x] 3.9 Create idle animation
- [x] 3.10 Create front-facing running cycle
- [x] 3.11 Create left-facing running cycle
- [x] 3.12 Create right-facing running cycle
- [x] 3.13 Create rear-facing running cycle
- [x] 3.14 Create diagonal running animations
- [x] 3.15 Implement animation state transitions
- [x] 3.16 Implement dynamic ground shadow
- [x] 3.17 Synchronize running and scrolling speeds
- [x] 3.18 Review animation frame by frame

**Checkpoint 3 passed** — Open `/?scene=player` and hold a movement key to run toward the camera. Open `/sheet.html` to inspect the three references, four expressions
and 24 samples of the running cycle. Reviewed all eight directions and checked
leg lengths, ground contact, turning and idle transitions.

## Phase 4 — Ball animation

- [x] 4.1 Create football artwork
- [x] 4.2 Implement ball rotation
- [x] 4.3 Implement ball shadow
- [x] 4.4 Implement dribbling movement
- [x] 4.5 Synchronize foot contact
- [x] 4.6 Implement small ball bounces
- [x] 4.7 Implement directional changes
- [x] 4.8 Implement stopping animation

**Checkpoint 4 passed** — Reviewed 24 frames each for Dribble and Stop on
`/sheet.html`. Inspect alternating boot contacts on frames 11 and 23 of Dribble.
Stop settles on frame 24. Both player previews use the same ball renderer.

## Phase 5 — Player controls

- [x] 5.1 Create keyboard input manager
- [x] 5.2 Support arrow keys
- [x] 5.3 Support WASD
- [x] 5.4 Support diagonal movement
- [x] 5.5 Normalize diagonal speed
- [x] 5.6 Handle direction changes
- [x] 5.7 Face the camera and ease between standing and running as map movement changes
- [x] 5.8 Add command button
- [ ] 5.9 Implement pause and resume
- [x] 5.10 Handle browser focus loss
- [ ] 5.11 Add gamepad support

Use WASD or arrow keys on either player preview to move the gold marker and ball.
Releasing the keys stops map movement immediately. The close-up eases to a complete stop.

**Checkpoint 5** — Test movement, direction changes and focus loss without stuck inputs.

## Phase 6 — Football simulation

- [x] 6.1 Define pitch coordinate system
- [x] 6.2 Define player data model
- [x] 6.3 Define team data model
- [x] 6.4 Define ball data model
- [x] 6.5 Define match state
- [x] 6.6 Implement fixed simulation timestep
- [x] 6.7 Implement player movement
- [x] 6.8 Enforce pitch boundaries
- [x] 6.9 Track ball possession
- [x] 6.10 Implement match clock
- [x] 6.11 Implement energy consumption
- [x] 6.12 Implement energy recovery
- [x] 6.13 Implement seeded random generator
- [x] 6.14 Emit simulation events
- [x] 6.15 Create simulation snapshots

**Checkpoint 6 passed** — Verified identical snapshots and ordered events at
30, 60 and 144 FPS. Both player previews run a 60 Hz match from the existing
second-half starting state. Hold an arrow key to spend energy and release to
recover. The clock advances independently of movement. Other players remain in
their starting positions until Phase 7.

## Phase 7 — Tactical map

- [x] 7.1 Render home markers
- [x] 7.2 Render away markers
- [x] 7.3 Display player numbers
- [x] 7.4 Highlight controlled player
- [x] 7.5 Show ball position
- [x] 7.6 Transform pitch coordinates into map coordinates
- [x] 7.7 Synchronize player movement
- [x] 7.8 Define basic formations
- [x] 7.9 Implement initial teammate movement
- [x] 7.10 Implement initial opponent movement
- [x] 7.11 Reflect possession changes
- [x] 7.12 Add debug visualization

**Checkpoint 7 passed** — Open `/?scene=player` and move with WASD or arrows.
Both 4-3-3 formations shift with the ball. Gold marks keyboard control and a
white outline marks possession. Enable Debug to see displacement from starting
positions and use Give ball to for test transfers. Verified all 22 markers,
corner and centre projection, and transfers across both teams in Chromium.

## Phase 8 — Encounters and command system

- [x] 8.1 Detect approaching opponents
- [x] 8.2 Pause movement during encounters
- [x] 8.3 Create encounter state
- [x] 8.4 Display opponent introduction
- [x] 8.5 Create offensive command menu
- [x] 8.6 Implement keyboard navigation
- [x] 8.7 Display available actions
- [x] 8.8 Display energy costs
- [x] 8.9 Implement manual command activation
- [x] 8.10 Implement command cancellation
- [x] 8.11 Implement multiple-defender encounters
- [x] 8.12 Resume simulation after resolution

**Checkpoint 8 passed** — Open `/?scene=player` and hold Right until BOC #10
closes in. Choose with arrows or WASD and confirm with Enter. Escape cancels.
Press Right again to meet #7 and #10 together. Press C or tap Command while
in possession to open the same menu manually. Verified that the scene, map,
clock and energy freeze together and resume once. Confirming spends the
displayed energy. Football outcomes and cost balancing belong to Phase 9.

## Phase 9 — Action resolution

- [x] 9.1 Define player attributes
- [x] 9.2 Define action effectiveness formulas
- [x] 9.3 Define energy costs
- [x] 9.4 Resolve dribble vs. tackle
- [x] 9.5 Resolve pass vs. interception
- [x] 9.6 Resolve shot vs. block
- [x] 9.7 Implement shot distance penalties
- [x] 9.8 Implement goalkeeper resolution
- [x] 9.9 Implement loose balls
- [x] 9.10 Implement consecutive defenders
- [x] 9.11 Implement critical outcomes
- [x] 9.12 Implement statistical balance tests

**Checkpoint 9 passed** — Verified seeded dribbles, interceptions, blocks, saves,
goals, rebounds, energy charges and possession changes. Balance tests compare
shot distance, keeper skill and multiple defenders over 2,000 trials per case.
Open `/?scene=player&kit=river`, press C, choose Pass and press Down on the receiver map.
Confirm #8 with Enter. With no input, #8 takes a short touch and slows to a stop.
Hold a direction during the pass to steer immediately, or press C after receiving
to pass again. New attack returns control to Luna and restores the opening
formation without resetting score, clock, energy or the random sequence.

## Phase 10 — Cinematic action system

- [x] 10.1 Build cinematic director infrastructure
- [x] 10.2 Camera transitions
- [x] 10.3 Character close-ups
- [x] 10.4 Opponent approach
- [x] 10.5 Successful dribble
- [x] 10.6 Failed dribble
- [x] 10.7 Successful tackle
- [x] 10.8 Failed tackle
- [x] 10.9 Normal pass
- [x] 10.10 Intercepted pass
- [x] 10.11 Normal shot
- [x] 10.12 Ball trajectory
- [x] 10.13 Defensive block
- [x] 10.14 Goalkeeper dive
- [x] 10.15 Goalkeeper catch
- [x] 10.16 Goalkeeper deflection
- [x] 10.17 Goal animation
- [x] 10.18 Celebration
- [x] 10.19 Cinematic skipping
- [x] 10.20 Playback speed controls

**Checkpoint 10 passed** — Open `/?scene=player&kit=river`, press C and choose
Shoot. Use F or the speed button to cycle through 1×, 2× and 0.5×. Use Space,
Escape or Skip to finish early. Verified that the clock pauses during playback,
the cost applies once and all playback modes preserve the resolved match.
To see a goal from a fresh preview, shoot from the starting position five times
using New attack between shots.

## Phase 11 — Artificial intelligence

- [x] 11.1 Offensive positioning
- [x] 11.2 Defensive positioning
- [x] 11.3 Formation maintenance
- [x] 11.4 Player marking
- [x] 11.5 Defensive pressing
- [x] 11.6 Passing decisions
- [x] 11.7 Shooting decisions
- [x] 11.8 Energy management
- [x] 11.9 Goalkeeper decisions
- [x] 11.10 Tactical behavior
- [x] 11.11 Difficulty levels
- [x] 11.12 Automated AI match testing

**Checkpoint 11 passed** — Open `/?scene=ai&kit=river` and select 60× to
watch two autonomous teams reach 90:00 in about three seconds. Verified all
three away difficulties, deterministic replays and a frozen final state.
Regulation restarts and halftime remain in Phase 12.

## Phase 12 — Complete match

- [x] 12.1 Kickoff
- [x] 12.2 First half
- [x] 12.3 Halftime
- [x] 12.4 Second half
- [x] 12.5 Goals and restarts
- [x] 12.6 Throw-ins
- [x] 12.7 Corners
- [x] 12.8 Goal kicks
- [x] 12.9 Free kicks
- [x] 12.10 Penalties
- [x] 12.11 Extra time
- [x] 12.12 Penalty shootout
- [x] 12.13 Substitutions
- [x] 12.14 Match statistics
- [x] 12.15 Final results

**Checkpoint 12 passed** — Open `/?scene=ai` and choose 60×. Normal ends in a
1–1 draw at 90:00. Select Knockout, then 60× again. The same match reaches
120:00 and BAY wins 4–3 on penalties. Match events lists restarts, substitutions
and individual kicks. Verified all five restart types across 150 seeded knockout
matches, early shootout wins, sudden death and the final scorecard. Substitutions
are automatic. Player mode remains a single-attack preview.

## Phase 13 — Special techniques

- [x] 13.1 Special technique data model
- [x] 13.2 Individual abilities
- [ ] 13.3 Combination abilities
- [ ] 13.4 Special shots
- [x] 13.5 Special passes
- [x] 13.6 Special dribbles
- [x] 13.7 Special tackles
- [ ] 13.8 Special goalkeeper saves
- [x] 13.9 Unique cinematic sequences
- [x] 13.10 Visual effects
- [x] 13.11 Technique balancing

**Checkpoint 13 updated** — Special shots, their combination setup and the
keeper's special counter are deferred. Shoot costs 12 energy and uses normal
blocks and saves. Press C in `/?scene=player&kit=river` to try Ghost Step or
Laser Thread. The first eligible tackler can counter Ghost Step with Iron Slide.
Enable Specials in `/?scene=ai` to watch both teams use these techniques.

## Proposed work — Individual player attributes

Give all 22 players and their substitutes individual strengths in practice and
AI matches. Build on the role ratings from Phase 9. Keep the same rules for
the controlled player, teammates and rivals.

### Attribute rules

| Category | Attribute | Intended effect |
| --- | --- | --- |
| Offense | Dribble | Beat a tackle when carrying the ball or starting a one-two. Resolve each successive defender separately. |
| Offense | Pass | Improve ground and through-pass accuracy, increase ball speed and resist Pass Cut. |
| Offense | Shot | Increase ball speed and scoring power for ground shots, headers and volleys. |
| Defense | Tackle | Win possession from a dribbler. |
| Defense | Pass Cut | Intercept a pass in a direct duel or automatically contest it when positioned in the passing lane. Use the existing `intercept` rating. |
| Defense | Block | Deflect or stop a shot when standing in its path. |
| Aerial | High Ball | Apply a hidden modifier to contested headers and headed shots. |
| Aerial | Low Ball | Apply a separate hidden modifier to contested low balls and volleys. |
| Field | Field Speed | Set movement speed on the tactical map when advancing with the ball or tracking back. Keep visual stride length independent. |
| Goalkeeping | Save | Determine the keeper's chance of stopping a shot after it clears the defenders. |

### First delivery — Individual ratings and movement

- [ ] 1. Add optional `skills` to [player profiles](src/roster.js) keyed by team and shirt number. Validate ratings from 0 to 100. Inherit omitted values from [role defaults](src/match.js). Keep current energy, position and possession in match state.
- [ ] 2. Apply each participant's ratings to existing dribbles, tackles, passes, interceptions, shots, blocks and saves. Recalculate ratings for substitutes and retain the receiver's own skills after a pass.
- [ ] 3. Apply Field Speed to controlled and AI movement. Preserve current movement speeds when no override is configured.

**Checkpoint** — Give River #8 and rival #8 different ratings. Pass from
River #10 to #8 and verify that the receiver moves and contests the next duel
with his own ratings. Compare distance over equal match time and success rates
over the same set of random seeds. Verify that unchanged profiles retain their
previous results and that a substitute inherits no overrides from the outgoing player.

### Follow-up — Ball flight, new actions and inspection

- [ ] 4. Derive pass and shot velocity from ratings and reflect it in flight timing. Keep playback speed and skipping independent of match outcomes.
- [ ] 5. Distinguish high and low deliveries. Apply the corresponding modifier when players contest the ball.
- [ ] 6. Add through passes, headers, volleys and one-twos. Resolve both passes in a one-two and transfer control to the actual receiver.
- [ ] 7. Add a statistics view for both teams showing effective ratings after defaults and overrides. Keep the two aerial modifiers hidden during play.

**Checkpoint** — Compare equal-distance passes and shots at different ratings.
Verify that changing High Ball affects headers independently of Low Ball and
vice versa for volleys. Test a completed one-two and an intercepted return
pass. Compare visible ratings with the values used by the simulation.

## Phase 14 — Audio

- [ ] 14.1 Audio manager
- [ ] 14.2 Original retro anime soundtrack
- [ ] 14.3 Stadium ambience
- [ ] 14.4 Crowd reactions
- [ ] 14.5 Footsteps
- [ ] 14.6 Ball contact
- [ ] 14.7 Shooting effects
- [ ] 14.8 Goalkeeper effects
- [ ] 14.9 Referee whistle
- [ ] 14.10 Menu sounds
- [ ] 14.11 Dynamic music transitions
- [ ] 14.12 Volume controls

**Checkpoint 14** — Check sound timing, transitions and volume controls during play and skipped scenes.

## Phase 15 — RPG and campaign

- [ ] 15.1 Player experience
- [ ] 15.2 Level progression
- [ ] 15.3 Attribute growth
- [ ] 15.4 Technique unlocking
- [ ] 15.5 Team management
- [ ] 15.6 Formation editor
- [ ] 15.7 Original teams and characters
- [ ] 15.8 Story dialogue system
- [ ] 15.9 Campaign progression
- [ ] 15.10 Tournament structure
- [ ] 15.11 Save and load
- [ ] 15.12 Autosave

**Checkpoint 15** — Resume a saved campaign with team, progression and tournament state intact.

## Phase 16 — Production quality

- [ ] 16.1 Main menu
- [ ] 16.2 Settings
- [ ] 16.3 Fullscreen mode
- [ ] 16.4 Controller configuration
- [ ] 16.5 Localization
- [ ] 16.6 Performance profiling
- [ ] 16.7 Memory leak testing
- [ ] 16.8 Asset compression
- [ ] 16.9 Cross-browser testing
- [ ] 16.10 Long-running match tests
- [ ] 16.11 Visual regression testing
- [ ] 16.12 Production deployment

**Checkpoint 16** — Verify the deployed build against the performance, compatibility and regression targets.

_Restored from the earlier roadmap. Task wording and some checkpoint descriptions were reconstructed from conversation records._
