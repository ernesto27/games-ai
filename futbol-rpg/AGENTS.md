# Working on Cinematic Football RPG

Read [ARCHITECTURE.md](ARCHITECTURE.md) for module boundaries and [PLAN.md](PLAN.md)
for the current checkpoint, scope and acceptance criteria.
For gameplay, movement and camera work, consult [gamereference.md](gamereference.md)
for timestamped examples from the reference match.

## Before editing

- Define one observable result and how to verify it. For a bug, reproduce it and add
  a failing regression test where practical.
- Always show all the code to be applied before changing any file: every new file in
  full and the complete diff of every changed file, tests and documentation included.
  Do not shorten it, summarize it or show only excerpts. Add an explanation of how the
  current code works and what the change does, and what the player will notice. Wait for
  explicit approval ("do it") before applying.
  Running the tests after a change also waits until the user asks.
- Trace the behavior from its caller to the module that owns it. Check existing tests
  and the working tree. Preserve unrelated changes, including untracked artwork.
- Follow the approval checkpoints in the plan. Keep the game runnable between tasks.
  Commit only when explicitly asked.
- Never create, switch, merge or delete git branches without asking first. Commit on
  the current branch unless told otherwise.

## Writing code

- Use JavaScript ES modules with strict `checkJs`. Describe unclear parameters and
  shared data shapes with JSDoc. Narrow uncertain values at the boundary instead of
  silencing errors with `any`, type suppressions or disabled lint rules.
- Keep each rule in one place. Pass state explicitly. A match rule should run in
  Vitest without a browser, Phaser mocks or real timers.
- Prefer a direct function call. Extract a module when it owns a distinct behavior
  or removes duplicated logic. Skip pass-through wrappers, generic utility buckets,
  unused extension points and scaffolding for later phases.
- Give quantities names that expose their units. Explain unusual constraints in
  comments, such as why an image is cropped. Remove obsolete branches and comments
  left by your change.
- Make failures visible. Preserve loading, failure and retry paths when changing
  assets. Clean up listeners and timers when their owner shuts down.
- Keep diffs focused. Justify new dependencies against the existing tools. Update
  the lockfile with dependency changes. Leave generated build and test output alone.

## Explaining changes

After every change, explain it so that someone who has never made a video game
can follow it. Keep it short.

- Start with what the player sees on screen, before and after, in one or two
  sentences. Point to a screenshot or mockup when there is one.
- Use everyday words. Avoid game-development jargon such as sprite, strip, cell,
  clip, tween, frame rate or anchor. When a term cannot be avoided, explain it in
  a few words the first time, for example "a sprite sheet: one image that holds
  every drawing of the animation".
- Say how to try it: which screen to open and which keys or buttons to press.
- Show the order of what happens on screen as a short before/after line or a
  small diagram, never as a diagram of the engine.
- Code is optional. Include at most one short excerpt, only when it helps, and
  say in plain words what it does. Name the files that changed without walking
  through their functions.
- Say what is unfinished, what you could not check and anything that needs a
  decision.

For example: when a rival comes close, the game pauses and shows a menu.
Choosing a play costs energy, cancelling keeps it, and then the game continues.

```text
Rival comes close → game pauses, menu opens → you choose a play (costs energy)
                                             or cancel (keeps energy) → game continues
```

## Verification

Use Node 22.20+ in the 22 series. On a fresh checkout run `npm ci` and
`npx playwright install chromium`. Use `npm run dev` for interactive checks.

| Command | What it verifies |
| --- | --- |
| `npm run lint` | ESLint and Prettier checks |
| `npm run typecheck` | Strict JavaScript types in source, tests and config |
| `npm run test` | Vitest behavior tests in `tests/*.test.js` |
| `npm run test:e2e` | Playwright browser tests in `tests/*.spec.js` with its own server on port 5174 |
| `npm run build` | Production bundle and asset resolution |

Run the checks above before reporting completion. For visual changes, inspect the
affected views at desktop and phone sizes. For documentation, check links and
commands directly because the format script excludes Markdown.

Report what changed, how to reproduce it, expected and actual results, and any
blocked checks. Mark roadmap items complete only after verification. Update
the architecture guide when ownership or data flow changes.
