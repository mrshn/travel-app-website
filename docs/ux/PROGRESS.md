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

Done. All 13 planned slices are merged and live, with 02b and 15; the final full gate on `main` (`8faf149`) passed
with only landing's two checks that failed before the run. The write-up is [REPORT.md](REPORT.md).

## Phases

- [x] 0. Preflight: tools, baseline, tag, this file deployed (deploy of 9adb450 green, live smoke ok in Chromium and WebKit)
- [x] 1. Understand: 42 screens and states at 390 and 320 px, light and dark, both engines; seven tasks walked ([audit.md](audit.md))
- [x] 2. Competitor research ([research.md](research.md)): 4 researchers and a writer, 125 sources
- [x] 3. Debate and decide, area by area: 54 agents, then a reconciled plan challenged by a second model ([decisions.md](decisions.md))
- [x] 4. Build in slices: 13 of 13 planned, plus 02b and 15
- [x] 5. Final validation and [REPORT.md](REPORT.md)

## Baseline (`main` at `ee91398`)

- Unit tests: 461 of 461 pass (18 files). Typecheck: clean. `npm run generate`: builds (default and memory backend).
- E2E (Playwright Chromium, phone size), against the served build: smoke 56/56, costs 50/50, day 103/103,
  game 124/124, changes 22/22, places 47/47, ui 38/38, group 76/76, friends 67/67, meet 21/21.
- Already failing before the run: landing 37 of 39. Two Settings checks expect one sample trip, and `main` now ships
  several (Rome, Berlin, Munich): "Settings offers the sample trip while it isn't on the device, and Add puts it there"
  (a strict-mode locator now matches four buttons) and "Settings: Your data ... offers the sample it already has".
  Confirmed when run alone. Not in CI.
- Emulator suites (cloud, social-cloud): not runnable on this Mac (firebase-tools needs Java 21, Java 17 is installed).
  The "Cloud sync tests" workflow runs them on GitHub for every pushed branch that touches the app; it was green on
  `ee91398`.

## Slices

Each slice is one `--no-ff` merge on `main`: `git revert -m 1 <merge>` undoes it alone.

| # | Slice | Branch | Status |
|---|---|---|---|
| 01 | A solid, readable shell in sunlight | `ux/01-shell-sunlight` | Merged after 3 of 3 judges said better; axe violations on its 12 scenes 45 to 0 |
| 11 | Editing a stop edits the plan version you are looking at (data safety) | `ux/11-edit-right-version` | Merged after 3 of 3 judges; 5 new e2e checks on Berlin's plan versions |
| 02 | Now gives one instruction, in words | `ux/02-now-one-voice` | Merged after 3 of 3 judges; hero and Next card always agree; 31 new e2e checks. The full gate on main then caught the hero title's touch area at 41.8 px (group S6); fixed on the branch, judged again 3 of 3, merged as a second merge |
| 04 | An Undo you can catch, and that never brings back stale data | `ux/04-undo-you-can-trust` | Merged after 3 of 3 judges; Undos check the records they would restore |
| 07 | Stop sheet: Directions and Edit under the thumb | `ux/07-stop-sheet` | Merged after 3 of 3 judges twice (before and after the ruling's added iPhone-inset check) |
| 08 | The cost pad says what a tap does | `ux/08-cost-pad` | Merged after 3 of 3 judges; the At chip's unlink x is drawn 30 px (a 44 px chip pushed Other under the tab bar, C2). A polish pass on what all three judges noticed (the suggestion is the strongest outline again in light mode) was judged 3 of 3 and merged second |
| 12 | SOS reads in the dark, and Take me home goes where you sleep | `ux/12-sos-home` | Merged after 3 of 3 judges; 112 card 2.46:1 to 6.6:1 in dark; Take me home checked to go to the pin, offline |
| 03 | A calm update notice: no reload without a tap | `ux/03-calm-update` | Merged after 2 of 3 judges (the third asked to see the new Settings row, which no first-screen shot showed; captured and checked before the merge); five two-build e2e checks. The gate of a later merge then showed U5 depending on prerender timing (its build B kept one page's old revision); the test was fixed on the branch and merged second |
| 10 | Install guidance on iPhone, and the installed app opens where you are | `ux/10-install-launch` | Merged after 3 of 3 judges; 13 new landing checks, including the installed launch staying on Home while Sign in again shows |
| 05 | Now fits above the tab bar, and Plans changed is in reach | `ux/05-now-fits` | Merged after 3 of 3 judges; Plans changed, the Next card and Take me home checked above the tab bar with iPhone insets; Running late's apply button pinned. A polish pass on what all three judges noticed at 320 px (a heads-up cut before its practical part; a sunset ten hours ahead on the morning clock line) was judged 3 of 3 and merged second |
| 13 | Offline and sync said in words that stay true | `ux/13-offline-words` | Merged after 3 of 3 judges; no number in any sync or offline copy; useCloud only read |
| 06 | During the trip, what you have done and booked is one glance away | `ux/06-bookings-more` | Merged after 3 of 3 judges; before the trip both screens are unchanged; unticking a done item offers Undo |
| 02b | Now's Directions says where it goes (a follow-up on what a judge of 02 noticed) | `ux/02b-directions-says-where` | Merged after 3 of 3 judges; the label reads "To Pantheon" when Directions leads to the next stop |
| 15 | Honest first and last screens (rank 15 of the plan, built because time remained) | `ux/15-honest-screens` | Merged after 3 of 3 judges; the 404, a trip still arriving, dead invite links and the loading screen each say where you are and offer one way forward |
| 09 | The stop editor keeps the plan intact | `ux/09-stop-editor` | Merged after its revision was judged 3 of 3 (the first version, 1 of 3: a number pad on the Cost field, asked for by the plan, blocked free-text costs; restored) |
