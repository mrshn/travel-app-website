# UX overhaul: progress

The overnight, mobile-first UX overhaul of Travels, started 18 Dec 2026 at 00:20 CET. This file is the run's
public log: what is done, what comes next, and where to pick it up again. Decisions and rejected options go in
[decisions.md](decisions.md), the competitor research in [research.md](research.md), and the final write-up in
[REPORT.md](REPORT.md).

## Rules for this run

- Phone first: designed at 390 px, then checked at 320 and 430 px, light and dark, with touch, in Playwright
  Chromium and WebKit. Desktop only has to keep working.
- Left alone: `firebase/*.rules`, auth, sync and merge logic, stored data shapes, `app/data/*`, the deploy
  workflows and cloud settings. Ideas that need them go in the report.
- No new runtime dependencies. The UI stays in English.
- One branch per slice (`ux/<nn>-<name>`), small enough to revert on its own, merged to `main` only after its
  gates: unit tests, typecheck, the production build and the e2e suites with no new failures against the baseline;
  before and after screenshots at 320, 390 and 430 px, light and dark; WCAG AA contrast, 44 px touch targets,
  visible focus, reduced motion and no sideways scroll; and at least two of three fresh judges finding it clearly
  better on a phone, with any data loss, offline or accessibility objection as a veto.
- The state before the run is the tag `pre-ux-overhaul` (`ee91398`).

## Current position

Phase 0, preflight.

## Phases

- [ ] 0. Preflight: tools, baseline, tag, this file deployed
- [ ] 1. Understand: every screen at 390 and 320 px, light and dark, its states, and task walkthroughs
- [ ] 2. Competitor research ([research.md](research.md))
- [ ] 3. Debate and decide, area by area ([decisions.md](decisions.md))
- [ ] 4. Build in slices
- [ ] 5. Final validation and [REPORT.md](REPORT.md)

## Baseline (`main` at `ee91398`)

Filled in when the baseline gate finishes.

## Slices

None yet.
