# Game reference · São Paulo vs Fluminense

[Watch the reference match](https://www.youtube.com/watch?v=na4-08Df1rc) · Copa Rio · Spanish gameplay recording · 19 min 21 s

Use the links as starting points for studying movement, framing and player decisions. Times are YouTube playback times. The match clock counts down separately. This is a visual review of sampled frames, with closer inspection of the passing sequences. The recording shows outcomes, but it cannot establish hidden probabilities, exact input bindings or the formulas behind the ratings.

## Start here for teammate passes

Watch [5:40](https://www.youtube.com/watch?v=na4-08Df1rc&t=340s) for the target map, [5:48](https://www.youtube.com/watch?v=na4-08Df1rc&t=348s) for an attempted challenge, and [6:02](https://www.youtube.com/watch?v=na4-08Df1rc&t=362s) for a quick exchange. Compare the five seconds after each kick.

| Beat | What to watch | Why it reads clearly |
| --- | --- | --- |
| Choose | A small field diagram sits over part of the running view. | The player can connect a position on the pitch to the next close-up. |
| Strike | The kick is wide enough to see both feet. The passer holds the follow-through at the edge as the ball leaves. | The empty part of the frame tells the eye where to look next. |
| Contest | A rival enters from the far side. The horizon tips as he raises a leg into the path. | An attempted interception gets its own beat. A challenge alone does not tell the viewer who won. |
| Travel | The stadium drops out. A spinning ball crosses blue sky between isolated clouds. | Removing the players makes the ball easy to track. Scale and the passing clouds communicate depth. |
| Receive | The pitch returns. The runner leans into the arrival with one arm out, a planted leg and the opposite boot reaching. | The ball, boot and ground meet in one readable silhouette. |
| Resume | The carrier returns to a front-facing stride. The tactical map replaces commentary. | The change in the lower panel signals that live control is available again. |

### How this project adapts the pass

The current preview uses an original split portrait of the two teammates, a short hold at contact, a cloud tracking shot and a receiver who turns toward the live camera. The split portrait and timing are choices for this project. The reference uses more stadium-wide framing and written commentary.

```text
Choose #7 → resolve the pass once → show #10 and #7 → kick → track ball → #7 takes control
```

[actions.js](src/actions.js) determines possession. [director.js](src/director.js) takes a snapshot of distance and receiver for playback. [passArt.js](src/passArt.js) draws the successful ordinary exchange. [cinematicArt.js](src/cinematicArt.js) retains the other outcomes, goalkeeper deliveries and special moves. Keep future changes within the scope in [PLAN.md](PLAN.md).

## Scene index

### Prologue and team setup

| Jump | Visible scene and movement |
| --- | --- |
| [0:00](https://www.youtube.com/watch?v=na4-08Df1rc&t=0s) | Publisher card on black, then a staged football introduction. |
| [0:07](https://www.youtube.com/watch?v=na4-08Df1rc&t=7s) | Front-facing run. Opposite arm and knee drive together. A separate lower panel carries the narration. |
| [0:14–0:30](https://www.youtube.com/watch?v=na4-08Df1rc&t=14s) | Diagonal entry, a tight ball overlap, then alternating extended kicking poses against flat colour. A burst at contact and a held silhouette sell the combined strike. |
| [0:50](https://www.youtube.com/watch?v=na4-08Df1rc&t=50s) | Trophy isolated against black. Text establishes the tournament context. |
| [1:10–1:50](https://www.youtube.com/watch?v=na4-08Df1rc&t=70s) | Monochrome run and character portrait, then a return to colour and the São Paulo story. |
| [2:10–3:10](https://www.youtube.com/watch?v=na4-08Df1rc&t=130s) | Dialogue reuses the stadium strip. Mouth, eyes, expression and speaker change while the framing stays consistent. |
| [3:50](https://www.youtube.com/watch?v=na4-08Df1rc&t=230s) | Pre-match briefing with a section heading, speaker and dialogue. |
| [4:04–4:10](https://www.youtube.com/watch?v=na4-08Df1rc&t=244s) | Team management pairs the roster with formation, defensive setup, lineup, status and finish choices. A numbered pitch shows the shape. Formation choices include 4-3-3 and 4-4-2. |
| [4:20–4:50](https://www.youtube.com/watch?v=na4-08Df1rc&t=260s) | Individual status shows level, maximum energy, skill values and high and low ball options. Two level-one players show different capacities, 748 and 400. A roster view compares values. |
| [5:10–5:30](https://www.youtube.com/watch?v=na4-08Df1rc&t=310s) | Player introductions lead into a stadium portrait, then the running view with a carrier readout and tactical map. |

### First half

| Jump | Visible scene and movement |
| --- | --- |
| [5:40–6:10](https://www.youtube.com/watch?v=na4-08Df1rc&t=340s) | Targeting, passing, a rival's attempt, ball tracking, reception and the return to a dribble. See the pass breakdown above. |
| [6:20–6:30](https://www.youtube.com/watch?v=na4-08Df1rc&t=380s) | A stretched ball crosses the skyline past a leaping defender. A scoring cutaway gathers teammates around the scorer with raised fists. The score reads 1–0. |
| [6:40–7:10](https://www.youtube.com/watch?v=na4-08Df1rc&t=400s) | The opposing carrier faces a dark foreground challenger. A field inset, sky shot, extended kicking leg and low stadium tracking shot alternate. |
| [7:20](https://www.youtube.com/watch?v=na4-08Df1rc&t=440s) | Goalkeeper dives across the sky with a leading fist. The goal frame at the edge gives the dive direction. |
| [7:40–8:30](https://www.youtube.com/watch?v=na4-08Df1rc&t=460s) | A runner chases a separated ball across a tilted field. A boot collects it, then the front-facing runner alternates touches across his body. Contrast distant approach and close control. |
| [8:40–9:10](https://www.youtube.com/watch?v=na4-08Df1rc&t=520s) | Oval ball against sky, then wider travel in front of the crowd. The keeper reaches across the goal. |
| [9:20–9:50](https://www.youtube.com/watch?v=na4-08Df1rc&t=560s) | The goal and small keeper silhouette establish depth. Ball rises above the stand, an outfielder jumps with a bent knee, then the keeper extends a hand near the goal line. |
| [10:00–10:40](https://www.youtube.com/watch?v=na4-08Df1rc&t=600s) | Referee whistle pose, high ball, live dribble, contact and a long follow-through. Watch for the cut from the kicking foot to the travelling ball. |
| [11:00–11:30](https://www.youtube.com/watch?v=na4-08Df1rc&t=660s) | Outfield touch and run give way to sky tracking. The goalkeeper meets the ball with a glove in a steep angled view beside the goal. |
| [11:40–12:10](https://www.youtube.com/watch?v=na4-08Df1rc&t=700s) | An action prompt and small field diagram accompany the runner. A jumping kick, referee, pass and airborne torso contact follow. At 12:06 the score is 4–0. |
| [12:20–13:10](https://www.youtube.com/watch?v=na4-08Df1rc&t=740s) | Running, a flat colour cut, a new carrier, aerial travel and a goalkeeper dive. At 13:10 the first-half clock shows zero while a restart is still being shown. |

### Second half and ending

These links start at or just before the action. Allow a few seconds for each cut. The largest gap in the samples is between the early second-half pass and the volley. The score changes from 5–0 to 6–0 during that interval. The scoring move is unconfirmed.

| Jump | Visible scene and movement |
| --- | --- |
| [13:33](https://www.youtube.com/watch?v=na4-08Df1rc&t=813s) | Second half, 29:10 on the clock. Number 6 passes. A foreshortened ball travels high against scattered clouds. The commentary panel names the passer while the score remains visible. |
| [14:50](https://www.youtube.com/watch?v=na4-08Df1rc&t=890s) | Number 10 attempts a volley, striking before the ball lands. The body opens sideways with an arm raised for balance. A steep diagonal strip of pitch leaves space for the ball. |
| [15:29](https://www.youtube.com/watch?v=na4-08Df1rc&t=929s) | A planted boot holds the ball beside a small locator map. A second menu overlaps the command list with abbreviated pass choices, apparently standard and drive. The labels alone do not establish their costs. |
| [15:39–16:19](https://www.youtube.com/watch?v=na4-08Df1rc&t=939s) | The numbered map returns below the carrier. Compare the tiny ball against clouds with the much larger ball just ahead of the runner at ground level. The commentator identifies a pass during the approach. |
| [16:39](https://www.youtube.com/watch?v=na4-08Df1rc&t=999s) | A distant player moves under the ball against the stand. Commentary identifies a low ball. Height is useful information before the next touch. |
| [16:59–17:09](https://www.youtube.com/watch?v=na4-08Df1rc&t=1019s) | The top strip identifies opposing players. The map shows a crowd near the box. A wide view leaves the goal small and distant behind the kicking player. |
| [17:19](https://www.youtube.com/watch?v=na4-08Df1rc&t=1039s) | The pitch expands into the action area for recipient selection. A marker brackets a shirt number. The lower panel asks who should receive and keeps the carrier's energy and skill ratings visible. |
| [17:39](https://www.youtube.com/watch?v=na4-08Df1rc&t=1059s) | The score reads 7–0. Commentary credits a drive shot. A framed group celebration stages one large fist at the front with smaller teammates cheering behind. |
| [17:59](https://www.youtube.com/watch?v=na4-08Df1rc&t=1079s) | The pursuit shot puts the runner and ball apart on a diagonal pitch. Commentary signals that the ball is slowing. The gap makes a recovery look possible. |
| [18:19](https://www.youtube.com/watch?v=na4-08Df1rc&t=1099s) | Four dark silhouettes close on the carrier. Two defenders already have tackle assignments while another row awaits a choice. The selected defender's panel includes energy, tackling and blocking. |
| [18:39](https://www.youtube.com/watch?v=na4-08Df1rc&t=1119s) | At 0:00 number 10 sends the ball from beside the corner flag. The flag and intersecting white lines establish the location without a map. |
| [18:59](https://www.youtube.com/watch?v=na4-08Df1rc&t=1139s) | The referee raises one arm with the whistle at his mouth. The commentator announces São Paulo's win with the 7–0 result still on screen. |
| [19:19](https://www.youtube.com/watch?v=na4-08Df1rc&t=1159s) | Post-match dialogue replaces the scoreboard. A character framed by a tunnel appears above a separate text area, returning to the storytelling format of the opening. |

## How the match communicates a decision

- **Open play** keeps the carrier large enough to see alternating steps and touches. Read the numbered map for actual spacing. A centered runner can be moving toward either goal.
- **Choosing an action** holds a recognizable pose and adds a location inset. Choosing a recipient needs more room, so the pitch becomes the main view. The player name, energy and separate skill values stay beside the decision.
- **Meeting defenders** uses foreground silhouettes to show pressure before a choice. The action list distinguishes defenders who already have an instruction from the next one to command. A tilted horizon emphasizes a lunge, chase or jump.
- **Resolving a play** gives the lower panel to commentary. It can identify the actor, ball height or slowing ball while the upper view follows a single subject. A glove reaching or a leg rising is an attempt. Look for the next controlled touch, restart or score to confirm the outcome.
- **Ending play** separates the physical action, the official's signal and the result. Both halves show action with zero on the clock. The exact rule for allowing an action to finish remains unknown.

## Checks for future animation work

1. Pause at foot contact. Can you see the planted foot, striking foot and ball separately?
2. Step across the cut to the sky. Does the ball keep travelling the same way? Compare a short pass with a long one.
3. Watch the first touch with the labels covered. Can you tell whether the receiver controls it, a rival wins it or it stays loose?
4. Check the map and carrier after playback and after skipping. Both routes should show the same outcome. Check narrow screens for labels under controls.
5. Treat these observations as visual design guidance. Verify any proposed rule against this project's match model before implementing it. The footage does not establish defender-switch buttons, goalkeeper targeting restrictions or hand-versus-foot distance thresholds.
