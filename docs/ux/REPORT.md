# UX overhaul: report

The overnight, mobile-first UX overhaul of Travels, 18 December 2026, from 00:20 CET. Every change below was
designed for an iPhone held in one hand outdoors, built on its own branch, checked by the gates in
[PROGRESS.md](PROGRESS.md), judged by three fresh judges who saw only the goal, the diff and the screenshots, and
then merged to `main` and deployed. The reasoning behind each change, and every option that was turned down, is in
[decisions.md](decisions.md); the audit that found the problems is in [audit.md](audit.md), and the research in
[research.md](research.md).

> **Status, 18 Dec 05:05 CET: the run is still going.** Eight slices are live, five are being built or judged, and
> this report is rewritten when the run ends. What is listed below is already on `main` and deployed.

## In short

- **Eight slices are live**, each approved by fresh judges and gated on `main`: 01, 11, 02, 04, 07, 08, 12 and 03.
- **Two data bugs are fixed.** Editing a stop under a plan version no longer overwrites that version with the base
  plan (11), and an Undo can no longer bring back a deleted stop or overwrite a newer or synced edit (04).
- **Now gives one instruction**, in words and one colour shared by the hero and the Next card, with Directions going
  where the sentence says (02).
- **What you reach for is under the thumb**: the stop sheet's Directions and Edit (07), and the way home on SOS (12).
- **The app no longer reloads itself** when a new version arrives (03): you choose when, in Settings.
- **In sunlight**: opaque bars, stronger lines, press feedback and readable emergency colours (01, 12).

**Before the trip, four things only you can do** (the reasons are in
[decisions.md](decisions.md#before-the-trip-in-the-app-no-code)):

1. In the Berlin trip's Settings, type the real address of where you stay and move the pin onto the door. Take me
   home, Getting back and the SOS card go to the pin, and Berlin's pin is still the placeholder near S+U Lichtenberg.
2. Open the installed app once after the last deploy, close it from the app switcher and open it again. From then on
   a new version waits for your tap instead of reloading the app.
3. Check the installed app once online and once in flight mode.
4. Never delete the Home Screen icon to refresh the app: that deletes its storage, including anything not yet synced.

## What changed, and why

Each slice is one `--no-ff` merge on `main`, listed in the order it went live.

### 01. A solid, readable shell in sunlight (`6619042`)

**Why.** The header and tab bar were translucent with a blur, so every scrolling screen showed content bleeding
through them. Card and field borders were 1.27:1 against the page, so cards dissolved in sunlight, and checkboxes
failed the WCAG non-text contrast rule. A tapped row gave no feedback, hover styles fired on touch, and in the
installed app in light mode the white status bar text sat on a light background.

**What changed.** Opaque bars with a hairline edge. Stronger lines (`--line`, and a new `--line-strong` for
checkboxes, fields, selects, ghost buttons and segmented controls). Press feedback on rows and buttons, with hover
styles only on devices that can hover. Scroll padding so a focused field never hides under a bar. A burgundy strip
behind the status bar in the installed app in light mode. The live dot no longer pulses, a high-contrast mode
strengthens lines further, the SOS button's spoken name now matches what it shows, and decorative art is hidden from
screen readers.

**Proof.** Accessibility violations (axe) on its 12 scenes went from 45 to 0. Judges: 3 of 3 better.

### 11. Editing a stop edits the plan version you are looking at (`1654d26`)

**Why.** A data bug found in the audit. Under a plan version (Berlin's "Noel & şehir" or "Full rave"), Edit stop
loaded the base plan's copy of the stop and saved it over the version's copy. Changing only the start time of New
Year's night under the calm version turned its default back from Renate to Sisyphos.

**What changed.** The editor opens the version's own copy, and Save, a move to another day and Delete write to that
same copy. A field you did not change keeps the value stored at the moment you save, so an edit that arrived from
another phone while the editor was open is no longer overwritten. The editor looks exactly as before.

**Proof.** Five new end-to-end checks on Berlin's versions, including the time-only edit, a delete under a version and
an edit made meanwhile on a second page. Judges: 3 of 3 better.

### 02. Now gives one instruction, in words (`1f125b8`, fix `4ff51c0`)

**Why.** At 17:10 Now contradicted itself: the hero counted down the time left in the stop you were at, while the Next
card said you were 5 minutes late for the next one. The leave time was small grey text, the hero's time was white
text on the picture, and Skip and Details were icon-only buttons explained only by hover tooltips.

**What changed.** One urgency state drives both the hero and the Next card, with the same word, icon and colour:
"Leave soon" in amber, "Leave now" and "Late" in red. The hero says one sentence in large text on the solid card
("Pantheon next · leave in 25 min", "Leave now for Pantheon · 5 min late"). Skip and Details are worded buttons;
Directions follows the sentence, to the next stop. When the next option has no address, a "Where to meet" button
shows the meeting point. Offline keeps the colour and adds "(plan time)". The tip is one line with More, and the
preview bar says that marks made while previewing are saved.

**Proof.** 31 new end-to-end checks, including the boundaries at 21, 20, 6, 5, 0 and -1 minutes, the Directions link
at 17:10, and reach on an installed iPhone (notch and home bar simulated). The full gate on `main` then found the hero
title's touch area at 41.8 px; it was fixed and judged again. Judges: 3 of 3 better, twice.

### 04. An Undo you can catch, and that never brings back stale data (`2ca440b`)

**Why.** An Undo lasted 5 seconds on a button about 31 px tall, a "Copied" message could push it off the screen, and
some Undos could restore stale data: after "Starting later", deleting a moved stop and then tapping Undo brought the
deleted stop back, and the day shift's Undo could overwrite a later edit or one that arrived by sync.

**What changed.** Undos that are checked stay 8 seconds (10 with two actions), wait while your finger is on them or
the app is in the background, close after 60 seconds at most, and are never pushed out by a plain message. Each one
compares the records it would restore with the state right after its change, and withdraws itself when they differ;
a tap that races that check does nothing and says "Can't undo: this changed since". Toast buttons are 44 px.

**Proof.** Six new end-to-end checks (an Undo still on screen at 7 seconds, withdrawn after your own edit and after a
sync-style edit, no deleted stop coming back, surviving three plain messages, a cost's Undo withdrawn after the cost
is edited) and 13 new unit tests. Judges: 3 of 3 better.

### 07. Stop sheet: Directions and Edit under the thumb (`1eae7d0`)

**Why.** In a stop's sheet, Edit stop was a 36 px button at the very end of a 1,483 px scroll, and Directions sat in
the middle of the sheet.

**What changed.** A footer pinned above the home indicator holds Directions and Edit stop (48 px). The picture is
140 px instead of 220, so the facts and "Costs here" fit the first screen. "How was it?" folds to one line on a
planned stop you have not rated yet, and never folds while you are typing a note.

**Proof.** A new end-to-end check taps both footer buttons with an iPhone's notch and home bar simulated, at the top
of the sheet and scrolled to its end. Judges: 3 of 3 better, before and after that check was added.

### 08. The cost pad says what a tap does (`9ef9eb4`)

**Why.** Nothing on the pad said that tapping a category saves the cost. A coffee added from a walk's sheet got a
gold "suggested" ring on Transport. The Stay icon looked disabled, and the unlink button on the "For" chip was small.

**What changed.** With an amount typed, the hint reads "Tap what it was for to save €25.00" and the tiles take a
ready border without changing size. The gold suggestion appears only for a sight, food or night stop or a planned
price, never from a walk, and the suggested tile's spoken name ends ", suggested". The Stay icon is darker, the
unlink button is 44 px and the quick picks are 40 px. What is saved and where it links did not change.

**Proof.** New and existing checks in the costs suite (51 of 51), including Other staying above the tab bar at 320
and 390 px. Judges: 3 of 3 better.

### 12. SOS reads in the dark, and Take me home goes where you sleep (`8a8c9d6`)

**Why.** In dark mode the 112 card's text was 2.46:1, below the WCAG minimum on the emergency screen. The way home
was at the bottom of SOS, after hospitals and pharmacies, and nothing said that Take me home goes to the pin rather
than to the address text.

**What changed.** The 112 card keeps its deep red in dark mode (white text at 6.6:1). The way home follows the call
rows: a full-width Take me home, Copy address, and Show the driver when the trip has a driver card, then "Wrong place?
Fix the address and the pin in Trip settings". Trip settings says under the map that Take me home uses the pin, and
warns when you change the address but not the pin. No geocoding, and nothing is saved differently.

**Proof.** Six new end-to-end checks, including Berlin's SOS opened offline from a cold start with Take me home's link
going to the pin. Judges: 3 of 3 better.

### 03. A calm update notice: no reload without a tap (`cc2c671`)

**Why.** With `registerType: 'autoUpdate'`, a new version took over and reloaded the app by itself, which could
happen mid-walk or with a cost half typed. Nuxt's hourly outdated-build check could also reload the page on the next
navigation, a sheet opening included. During the trip, every deploy would have done this.

**What changed.** A new version now waits (`registerType: 'prompt'`, `clientsClaim` kept, no `skipWaiting`), and
Nuxt's hourly check is off. At a calm moment (no sheet open, no field in focus, not on a form or on Costs) one notice
says "A new version is ready. Update it in Settings when you're done." Its one action opens Settings at a new App
version row, which says whether Travels is up to date and offers "Update now" or "Check for updates". A full close
and reopen also starts the new version.

**Proof.** Five two-build end-to-end checks serve build A and then build B from the same address. They show that the
page never reloads without the tap (through a sheet, tab switches, the app hidden and shown again, and 70 seconds of
waiting), that the notice shows once at a calm moment, that offline a cold reopen still opens A, and that Update now
loads B. Judges: 2 of 3 better. The third asked to see the new Settings row, which no first-screen screenshot showed;
it was captured and checked before the merge.

## Before and after

_The before-and-after images are added when the run ends. Every slice's own comparisons (320, 390 and 430 px, light and dark, WebKit and Chromium) are in the run's working folder._

## Turned down

Every area's design debate had three competing designs; the turned-down ones, and why, are listed area by area under
"Rejected" in [decisions.md](decisions.md#decisions-by-area). The main themes:

- **Anything that adds a new way to lose input or data**: a sticky Undo that restores a snapshot hours later, a
  deferred delete that never commits if its toast is evicted, pull-down-to-close on a sheet holding a typed amount, an
  update applied while the page is hidden.
- **Designs that move the primary actions away from the thumb** or that cover the content read at a glance: a 148 px
  thumb dock, a floating "Add a cost" pill over Done, a cost pad whose digits move up to the top half of the screen.
- **Removing what the owner decided to keep**: More's headings and progress card, the money row above Now's hero,
  Plans changed under the guide, view-only sharing, the walk's "For" link on a cost (now a question below).
- **Wide restyles five days before the trip**: a 16 px body reflow, 13 px chips app-wide, a global select restyle,
  medium-height sheets (these need a real device to verify).

## Not merged

_Listed when the run ends: every slice built so far was merged._

## Known issues

- **Two landing checks fail, as they did before tonight.** "Settings offers the sample trip..." and "Settings: Your
  data...": their locator expects one sample trip and `main` ships several (Rome, Berlin, Munich). They are not in
  CI and were left alone: fixing them is a test change unrelated to the UX work.
- **The emulator suites run only on GitHub** (firebase-tools needs Java 21; this Mac has 17). "Cloud sync tests"
  passed on every slice branch before it was merged.
- **27 hover styles in 19 components still apply on touch.** After a tap, iOS keeps a `:hover` style until you tap
  elsewhere. The shared ones in `main.css` were fixed (01); these are cosmetic.
- **Undo messages can stack past three** during a quick run of taps, because a checked Undo is never pushed out (04).
- **Now's Directions goes to the next stop** whenever the sentence names it, even while the title still shows the walk
  you are on, and the time left in the current stop shows only when there is no next stop (02, by design: ruling 8).
- **The "At" chip's unlink button on Costs is drawn 30 px**; a 44 px chip pushed Other under the tab bar on short
  phones (08).
- **The first deploy of the calm update**: a phone still running the old version switches once more the old way.
  Close the installed app and open it again once (see the four things above).
- **Screenshots come from Playwright's WebKit, not Safari on an iPhone**; see the checklist below.

## Check on the iPhone

Playwright's WebKit is not Safari on an iPhone. These need your thumb and your phone:

- **The status bar in light mode**: in the installed app, a burgundy strip now sits behind the clock and battery so
  they stay readable (`black-translucent` draws them white).
- **Press feedback**: rows and buttons darken while pressed; check that scrolling over a list does not flash rows.
- **Tab labels at the largest text size** (Settings, Accessibility, Larger Text): five labels must still fit.
- **Sheet footers with the keyboard up**: the stop editor, the cost pad's note, Trip settings.
- **Now at the moments that matter** (02): the colour and word change at 20, 5 and 0 minutes before leaving, and
  Directions opens the next stop in Maps.
- **The stop sheet's footer** (07) above the home bar, with Directions and Edit stop in thumb reach.
- **SOS in dark mode** (12): the 112 card, and Take me home opening Maps at your pin.
- **The update notice** (03): after the next deploy, the notice appears once at a calm moment and Settings shows
  "A new version is ready"; nothing reloads until you tap Update now.
- **Undo while walking** (04): tick a stop, then hold the Undo with your thumb; it waits.

## How to undo

Each slice is one merge on `main`. To undo one slice and keep the rest:

```sh
git switch main
git revert --no-edit -m 1 <merge>   # the merge commit from the table below
git push origin main                # deploys
```

| Slice | Merge commit to revert |
|---|---|
| 01 | `6619042` |
| 11 | `1654d26` |
| 02 | `4ff51c0`, then `1f125b8` |
| 04 | `2ca440b` |
| 07 | `1eae7d0` |
| 08 | `9ef9eb4` |
| 12 | `8a8c9d6` |
| 03 | `cc2c671` |

A merge also carries that slice's row in PROGRESS.md, so reverting it removes the row too. Slices built on top of
another (05 on 02 and 04, 06 on 13, 10 on 03) should be reverted before the slice they build on.

To return the app to how it was before tonight without rewriting history (the docs stay):

```sh
git switch main
git restore --source=pre-ux-overhaul --staged --worktree -- app shared tests nuxt.config.ts
git commit -m "Back to the app as it was before the UX overhaul"
git push origin main
```

`git restore --source` also removes the files tonight added under those paths. The tag `pre-ux-overhaul` is
`ee91398`. After either, open the installed app, close it and open it again to load the version you pushed.

## For you to decide

- **A question:** should a "For" link from a walk or a transit leg attach only Transport costs? Today any category
  can be filed against the walk (spec 4.2, "For is always your choice"). Recommendation: yes, with the toast naming
  where the cost went. It changes which stop a new cost links to, not the data shape.
- **Decisions taken tonight that change a recorded spec** are listed for your review in
  [decisions.md](decisions.md#decisions-taken-tonight-that-change-a-recorded-spec-for-review).
- **Proposals that need a change outside tonight's limits** (stored data shapes, sync, auth, cloud settings): a
  tickets and bookings wallet, structured opening hours, an exchange rate with a date, trip data for the real trip,
  per-item sync status with a recently deleted list, sign-in in the installed app, and offline map areas. See
  [decisions.md](decisions.md#proposals-that-need-a-change-outside-tonights-limits).
- **Closed-app push** ("Remind me when to leave" while Travels is closed) needs a server, a new secret and the
  pay-as-you-go plan; the proposal, its cost and its privacy terms are in
  [decisions.md](decisions.md#closed-app-push-proposal-only).

## How it was done

- **Preflight.** The baseline on `ee91398`: 461 unit tests, typecheck and both builds clean, ten e2e suites green
  and landing at 37 of 39 (two checks that already failed). Tagged `pre-ux-overhaul`.
- **Understand.** 42 screens and states captured at 390 and 320 px, light and dark, in Chromium and WebKit, and seven
  real tasks walked on the trip's own data ([audit.md](audit.md)).
- **Research.** Four researchers and a writer, 125 sources, every point marked as evidence or opinion
  ([research.md](research.md)).
- **Decide.** For each of ten areas, three designers (one of them asked mostly to remove things), a critic in four
  roles (a tired traveller, a first-time user, an accessibility reviewer and an engineer, with vetoes for data loss,
  offline and accessibility) and two independent judges: 54 agents. Their results were reconciled into [decisions.md](decisions.md), which a second
  model (Codex) then challenged point by point; 11 of its 15 points were accepted and 4 partly, and the rulings are in
  [decisions.md](decisions.md#challenge-and-rulings).
- **Build.** Each slice had its own branch and worktree and one builder agent, then the slice gate: unit tests,
  typecheck, both builds, screenshots at 320, 390 and 430 px in light and dark in WebKit and Chromium, an
  accessibility diff (axe, 44 px targets, focus, reduced motion, sideways scroll) and the relevant e2e suites. Three
  fresh judges then saw only the goal, the diff and the screenshots.
- **Ship.** The main session merged each approved slice with `--no-ff`, ran the full gate on `main` (all eleven e2e
  suites), waited for GitHub's emulator suites ("Cloud sync tests") on the branch, pushed, waited for the deploy and
  smoke-tested the live site signed out in Chromium and WebKit.
- **What the gates caught.** The full gate on `main` found a regression a slice's own suites missed (02: the hero
  title's touch area under the progress bar), which was fixed and judged again before it shipped. Two builders
  reported "blocked" only because leftover test processes held fixed ports; their suites were rerun alone and passed,
  and the run's test lock was hardened.
- **Deviations.** The designer meant for the hardest calls (Fable) was out of quota for part of the night, so the
  reconciliation and the rulings ran on Opus at maximum effort. Slices 01, 03, 07 and 08 started before the
  challenge was ruled on; 03 and 07 were then revised and judged again. Details:
  [decisions.md](decisions.md#how-this-was-decided-process-and-choices-taken-without-the-owner).
