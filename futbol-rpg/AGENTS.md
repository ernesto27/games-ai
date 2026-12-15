# Working on Cinematic Football RPG

Read [ARCHITECTURE.md](ARCHITECTURE.md) for module boundaries and [PLAN.md](PLAN.md)
for the current checkpoint, scope and acceptance criteria.
For gameplay, movement and camera work, consult [gamereference.md](gamereference.md)
for timestamped examples from the reference match.

## Before editing

- Define one observable result and how to verify it. For a bug, reproduce it and add
  a failing regression test where practical.
- Always show a code preview before changing any file: a diff of each file that will
  change, an explanation of how the current code works and what the change does, and
  what the player will notice. Wait for explicit approval ("do it") before applying.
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

After every change, explain in plain language what changed, what the user will
notice and how to try it. Keep the explanation short and define unfamiliar terms.

Write for a backend engineer who is new to game development. Start with what
the player sees. Explain new game terms in plain language and connect them to
familiar backend concepts such as state machines, validation and read models.

For gameplay changes, include a small flow diagram or sequence diagram. Walk
through one concrete example from input to state change to visible result.
Identify which module owns each rule and which parts only display state.
Call out what is still a preview and give a quick way to try the change.

When explaining a code change, include a short, syntax-highlighted excerpt
from the actual implementation. Link to the source file and name the function.
Use the same example as the diagram to explain what the code receives, what
it changes or returns, and how that affects the player. Label any additional
simplified code as pseudocode.

For example, Phase 8 treats an encounter as a pending decision in the match.
While the decision is pending, the match clock and players stop advancing.

```text
Defender approaches or player presses C while in possession
                         |
                  Pause and show menu
                    /             \
             Confirm               Cancel
          Spend energy          Keep energy
                    \             /
                     Resume play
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
