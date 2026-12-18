# UX overhaul: decisions

The reconciled direction for the overnight UX overhaul of Travels (18 Dec 2026), the decision for each of the ten
areas, the conflicts between them, the ranked work, and the ideas that need the owner. It draws on the ten area
debates (proposals, a four-persona critique with vetoes, two independent judges per area), the measured task audit
([audit.md](audit.md)), the competitor and platform research ([research.md](research.md)) and the accessibility
baseline of the current build.

How to read the marks: **Evidence** is something measured in the audit or the accessibility baseline, read in the
code, or cited in research.md (section numbers refer to it). Everything else is judgement, marked **Opinion** where it
could be mistaken for a fact. Copy shown in quotes is the intended UI text; the UI stays in English.

## Direction

Nine principles. Every slice below must follow all of them, and a slice that breaks one is not merged.

**1. One instruction, in words, at a glance.** At any moment the screen says one thing to do next and by when, in
the largest text on it, on a solid surface, with a status word and an icon next to every status colour. Two parts of
the screen never give different instructions.
- Evidence: at 17:10 the Now hero said "5 min left" while the Next card said "Leave now · 5 min late" in red (audit,
  task 1). The numbers that matter were the smallest text (13 to 13.5 px, partly white on art) and the clock was the
  largest. Research §2.4 (one board-style row for the next item) and §2.15 (status colour always paired with a word).
- Evidence: all three Now designers and both Now judges converged on one urgency state driving the whole screen.

**2. Act in the bottom half; nothing important under the bars.** Primary actions sit in the thumb zone: in the page
body above the tab bar, or in a sheet's pinned footer above the home indicator. No primary action, leave-by line or
recovery link may sit under the tab bar at the measured moments.
- Evidence: the tab bar covers y 778 to 844 at 390 x 844. Under it sat "Plans changed?" (29 of 72 px visible; a tap
  at its centre hits the Places tab), the Next card at 08:05 and the Bookings row on More. "Edit stop" sat at y 1455
  of a 1,483 px sheet, "Move 7 stops" at y 930 below the sheet's fold, and "Create trip" at y 2244. Bottom placement
  already works where it exists (sheet footers at y 810, the cost keypad, "I was here").
- Opinion: pinned sheet footers, not new floating controls. Every floating or docked control proposed tonight (the
  Now dock, the design system's thumb pill, the Costs till, the Places pill, the navigation dock) drew an accessibility
  veto or collided with the tab bar and the toasts.

**3. Solid, legible surfaces, in sunlight and in the dark.** Opaque bars, visible edges on every control (3:1),
glance text in heavier weights, and WCAG AA contrast treated as a floor, checked in both themes.
- Evidence: page text is drawn through the tab labels in `now-live`, `now-night`, `more` and `costs` at every width
  and theme. Checkbox and input borders are 1.42:1 (WCAG 1.4.11 asks 3:1). The dark SOS "112" card is white on salmon
  at 2.46:1. Research §2.14.
- Opinion: the real trip is in winter, with sunset around 16:00, so dark mode is the main mode for much of the day.

**4. Act first, undo generously, never undo into stale data.** Taps that change things act at once and offer an
Undo that can be caught while walking. An Undo never restores a snapshot that newer edits have overtaken. A delete
that cannot offer a safe Undo asks for a deliberate second tap, never a browser dialog.
- Evidence: Done, Skip, costs and the day shift act without confirmation, and their only undo is a toast of about
  5 s with a 50 x 31 px button (audit, tasks 1 to 3). For the day shift nothing else brings the times back. The shift's
  Undo restores a whole-day snapshot (`PlansChangedSheet.vue`, `list.splice(0, list.length, ...clone(was))`), and at
  most three toasts show, the oldest dropped first (`useToast.ts`). Research §2.9.
- Evidence: the critics vetoed a sticky Undo (it can erase later edits, a companion's included), "one toast at a time"
  (a newer toast can remove the only Undo of a day shift) and a delete that relies on a self-dismissing toast.

**5. Say what is true about data, connection and versions.** Offline is said in words that stay on screen, a save
says where it went, sync trouble is named, and a new version never reloads the app under the user's thumb.
- Evidence: offline toasts read the same as online ones; the Offline chip's explanation is a `title` tooltip, which
  needs hover; `registerType: 'autoUpdate'` reloads the page on every deploy with no prompt, so a cost typed in the
  first seconds after launch can be wiped (audit, task 7). Research §2.2 (silent loss is the category's worst failure)
  and §2.3, §5 (no forced reload).
- Opinion: copy never promises a sync to someone who is not signed in, because nothing leaves their phone.

**6. Touch-native and calm.** Every tap gets instant feedback that does not depend on hover, targets are at least
44 px, and no new gesture or shortcut may drop typed input.
- Evidence: `body` sets `-webkit-tap-highlight-color: transparent` and all nine `:hover` rules in `main.css` apply on
  touch, so rows give no press state and hover sticks after a tap. Skip and "..." are labelled only by hover tooltips.
  Measured targets: 36 px Edit stop, Copy, Share, QR and Add friend; 36 px segmented controls; 30 px map zoom buttons.
  Research §2.14 (44 pt Apple, 48 dp Android).
- Opinion: gloves make size and spacing matter more. Pull-down-to-close from a sheet's body and tap-the-tab-to-close
  were rejected because each is a new way to lose input.

**7. During the trip, the trip comes first.** Screens know the trip's phase: what you booked before what is left to
book, the next step before trivia, the way home only when the night needs it.
- Evidence: on day 2, Bookings opens "Before you go" with 15 "Do now" to-dos and puts booked items last, in grey (the
  hostel at page y 3411; 5 taps and 6 scrolls to find it). A three-line trivia tip pushes the Next card under the tab
  bar at 08:05. The "Late night: Take me home" card shows before the night has started. Research §2.10.

**8. Sharpen what exists; keep what works and what the owner decided.** Fix measured faults inside the screens the
owner knows, in small slices that each revert alone. "Leave as is" wins wherever the current design already passes
the one-hand test.
- Evidence: in all ten areas both judges chose the Sharpen proposal as the base (20 of 20 rulings), borrowing only
  parts of the others. "Leave as is" lost every area on measured faults but wins for these parts: the keypad that
  saves on a category tap (7 taps, no system keyboard), act-then-undo, choice cards, the offline cold start, the
  money row above the Now hero (owner decision 4.7), the Home header (5.8), the grouped More hub (4.6, reordered only
  during the trip), the day picture on Plan (4.8) and the five tabs.
- Opinion: the real trip starts in five days, so risk and effort weigh more than ambition.

**9. Honest about the iPhone Home Screen app.** No fake system UI, install guidance only in the browser and never on
an invite page before joining, no promises a web app cannot keep, and only fixes that need no reinstall.
- Evidence: iOS has no install prompt and ignores manifest shortcuts (research §2.12 and §3, Home and new trip);
  Safari and the Home Screen app do not share storage (research §2.12); the status bar style may be captured at
  install, and deleting the icon to reinstall deletes the app's storage, including anything not yet synced
  (onboarding critique).

## Decisions by area

Slice numbers refer to the ranked work below. "Tonight" slices are built in this run; the rest are ranked for later.

### Design system

**Decision:** D1 (Sharpen) as the base, with D2's opaque bars and hover media query and D3's accessibility pieces
(`prefers-contrast: more`, a white focus ring on art, scroll padding for the bars, the rule that a sheet's primary
action goes in its footer). Both judges agreed.

**What changes:** slice 01, started at 01:40 from both judges' joint first slice and checked against this plan:
opaque bars, the line tokens (`--line` stronger in both themes, a new `--line-strong` at 3:1 for control
boundaries), press feedback without hover (a passive `touchstart` listener so iOS applies `:active`), scroll padding
for the header and the tab bar, a static live dot, `prefers-contrast: more`, the light-mode status bar strip in the
installed app, the SOS pill's name and decorative art hidden from screen readers. Toast rules go to slice 04. Sheet
footers are applied per sheet through `BottomSheet`'s existing footer slot (05 and 07); `BottomSheet.vue` itself is not
changed tonight, except one minimal fix in slice 09: a drag-close that the sheet's owner refuses springs back
(challenge ruling 7). Later, as "shell, part two": 44 px segmented controls and map zoom buttons on touch, a visible focus
ring on the two inputs that have none, 12 px tab labels, and the 17 px glance text role as a shared token (slice 02
uses it on Now first, defined in the page).

**Rejected:**
- Leave as is: the bleed through the bars shows on every scrolling screen, the checkbox boundary fails WCAG 1.4.11,
  and a tapped row gives no feedback. All three fixes are cheap.
- D2 (Fewer surfaces) as a whole: it deletes `--shadow` while `--line` is 1.27:1 on the page, so cards dissolve in sun;
  its borderless neutral button is a 1.21:1 fill; it leaves the checkbox failing; it churns about 40 components; its
  status bar switch to `default` changes `--safe-t` under every layout and may need a reinstall.
- D3 (Read at the top, act at the bottom) as a whole: size L; a floating "Add a cost" pill competes with Done and
  covers list ends (vetoed as written); one-sheet-at-a-time can unmount a parent sheet holding a draft; a 16 px body
  reflow at 320 px five days before the trip.
- D1's sticky Undo: vetoed (below). D1's 96% blurred bar: replaced by opaque bars. D1's press scale on rows: a row
  that scales while you scroll reads as a tap; rows get a background change, only buttons scale.
- Chips at 13 px and Cinzel taken off times app-wide (judge 1): deferred. A 0.5 px change across 15 screens with chip
  rows risks new wraps at 320 px for little gain; the glance text role is used on Now first.
- D3's medium-height sheets: deferred; they change every sheet's gesture model and need a device. D3's status pill:
  the Offline chip does that job.

**Vetoes honoured:** D1's sticky Undo for bulk changes is not built; its lift conditions (dismiss when the day
changes, a time cap) are part of slice 04. D3's floating button is not adopted, so its focus-obscured veto does not
arise.

**Where the judges split:** dark `--line` (judge 2 darkens it to `#444B50`, judge 1 left it): taken, because dark
lines measured 1.27 to 1.59:1. Touch feedback as its own slice (judge 2): folded into 01, which owns the same files.
Judge 1's sheet-footer slice (`BottomSheet`, `StopSheet`, `PlansChangedSheet`): split by sheet into 05 and 07, so each
reverts with the screen it serves.

### Navigation

**Decision:** D1 (Sharpen) with two parts of D2 (opening into the live trip; a back chevron that says "More",
deferred) and D3's principle that offline is said in words. Both judges agreed.

**What changes:** slice 01 (opaque header and tab bar, scroll padding), slice 04 (an Undo that waits and never
restores stale data), slice 13 (the Offline chip as a button that explains itself in words; split from 04 after the
challenge), slice 06 (Bookings above the tab bar on More), slice 10 (the installed app opens on the live trip). Later: 12 px tab labels (shell, part two), the chevron that says "More" under
More, labelled Home icons.

**Rejected:**
- Leave as is: bleed-through, a 5 s Undo with a 50 x 31 px button, Bookings under the tab bar and a hover-only
  offline note each break an owner rule.
- D2 (Remove) as a whole: one toast at a time (vetoed); it removes the More headings (first-time words and VoiceOver
  rotor stops), makes offline an icon, drops the header date, and has the most e2e churn.
- D3 (Thumb dock): about 148 px of bottom chrome where the Next card is read, SOS one row above More (mis-taps), a dock
  that vanishes while typing, a trip name that silently becomes a menu, and a rewrite of `--top-h` and `--tab-h`, which
  the map, the preview bar, the toasts and the reach e2e all use.
- D1's pull-down-to-close from a sheet's body (a new way to drop a typed amount), icon-only Offline (a newcomer does
  not read the glyph) and "tap the lit tab to close a sheet" (unreachable: the sheet covers the bar).
- History replace between tabs (D1, D3): deferred. It mostly helps Android and desktop, the iOS standalone back swipe
  is unverified, and it touches the `history.state.back` logic that sheets rely on to close.

**Vetoes honoured:** D2's "one toast at a time": slice 04 never lets a lesser toast remove an Undo, and protects the
Undos that are the only way back.

**Where the judges split:** the Offline word's breakpoint (390 px versus 360 px): today's rule stays (the word from
361 px up, the icon alone below with its name for screen readers), which is also what `game.e2e.mjs` checks. Undo
eviction ("it queues" versus "never by a plain toast"): protected Undos are never evicted, plain toasts go first, and
there is no queue, because a queued confirmation would appear seconds after the tap it confirms.

### Now

**Decision:** D1 (Sharpen) with parts of D2 (hide the top metro alert while Getting back shows it; the trivia tip
shrinks to one line that expands in place, changed after the challenge (ruling 12); before the trip, one "Do now" heading instead of a red chip on every row) and D3's offline
rule, corrected by the critic so the urgency survives offline. Both judges agreed.

**What changes:** slice 02 (one urgency state for the hero and the Next card, following `guide.urgency`'s own
thresholds; the instruction at 17 px on the solid card; Directions that goes to the stop the instruction names; worded
Skip and Details; "Where to meet"; the tip as one line that expands in place; the offline suffix; the preview warning)
and slice 05 (Sunset on the clock line, one alert with the rest folded and the shown one expandable, the apply button
pinned in the Plans changed sheet, Plans changed as one 56 px row, Getting back collapsed until the night stop). The
"Running late?" row on the Next card waits for rank 17, after Running late itself is fixed (challenge ruling 9).
Later: the before and after phases.

**State table (slice 02, revised after the challenge, rulings 8 and 11):** the states and their thresholds are the ones
`shared/utils/guide.ts` already computes, which also decide Free time versus Go; that file is not edited. The Next card
keeps today's text in every state and gains the word, icon and colour.

| State (`guide.urgency`) | Hero line | Next card line | Colour, word, icon |
|---|---|---|---|
| relaxed: leave in more than 20 min | "Pantheon next · leave in 25 min" | "Leave by 17:05 · in 25 min" | neutral |
| soon: 6 to 20 min | "Leave in 12 min for Pantheon" | "Leave by 17:05 · in 12 min" | amber, "Leave soon", clock |
| now: 0 to 5 min | "Leave now for Pantheon" | "Leave by 17:05 · in 3 min" ("Leave now" at 0) | red, "Leave now", alert |
| late | "Leave now for Pantheon · 5 min late" | "Leave now · 5 min late" | red, "Late", alert |
| no travel estimate | "Pantheon at 17:15 · in 25 min" | "Starts at 17:15 · in 25 min" | by the same state |
| offline, any state | the same, plus " (plan time)" | the same | unchanged, never grey |

Whenever the hero's line names the next stop, the hero's Directions and its direction pill go to that stop; Done stays
for the stop you are at.

**Rejected:**
- Leave as is: the 17:10 contradiction, hover-only labels, and the Next card and Plans changed under the tab bar are
  measured failures at the moments the owner will use most.
- D2 (One instruction) as a whole: the date line as the Preview button invites accidental real marks
  (`PreviewSheet.vue`: "Marks you make while previewing are real"); once late it hides the next stop while Go still
  points at the current one; it overturns three owner decisions (4.7) and moves spending into Costs.
- D3 (Board and dock): two vetoes (below); a primary button that changes meaning each hour; "I'm home safe", which
  posts to the group with no confirmation, placed beside "Take me home"; a pattern no other screen uses; size L.
- Moving "Add a cost" into thumb reach: the money row stays above the hero (owner decision 4.7, e2e C17); it is drawn
  44 px tall, and the Done toast already offers "Log €7" at the bottom.
- A lasting "Times moved · Put back" chip (audit, task 3): it would restore a snapshot hours later, the same hazard
  as the vetoed sticky Undo. The guarded toast and Trip settings' full reset remain the ways back.

**Vetoes honoured:** D3's dock does not fit at 320 px (a 104 px primary, three 56 px secondaries and three gaps make
296 px against 288 px free) and fails at 200% text: not built. D3's grey "Plan only" offline state hid Late: offline
keeps the state and adds "(plan time)".

**Where the judges split:** the hero line for a stop with time to spare. Judge 1: "Pantheon next · leave in 25 min";
judge 2: "25 min left, then Pantheon". Judge 1's wins: it counts down to the same leave-by as the Next card, so the
two can never disagree, while "25 min left" counts to the stop's end, which is exactly what caused the 17:10
contradiction. Judge 1's page tint while previewing: deferred; tonight the preview bar says "marks are saved".

### Costs

**Decision:** D1 (Sharpen), with D3's 44 px unlink button and the rule from D2 and D3 that a walk does not ring a
category. Both judges agreed. The keypad flow itself stays exactly as it is.

**What changes:** slice 08 (an armed state and a live hint once an amount is typed, the gold suggestion only where it
is likely right and named as a suggestion, a legible Stay icon, larger drawn small controls). Later: the Costs page
reading at a glance.

**Rejected:**
- Leave as is: a coffee added from a walk's sheet gets a gold Transport ring, and nothing on screen says that tapping
  a category saves.
- D2 (One card): its own numbers move the digits up to y 260 to 450, against the owner's first rule; it deletes the
  hint, so a friend joining a trip that already has costs never learns the gesture; its "Today ▾" chip is vetoed;
  closing both sheets breaks C8 and removes "Costs here".
- D3 (The till): two vetoes (below), the most fragile layout in the app (fixed layers and the iOS keyboard), about
  90 px of list left on an 844 px phone, and "Log €18" right above the 1 2 3 keys.
- D1's `aria-describedby` hint: the tile's name already says the amount ("Save €12.50 as Food"), so VoiceOver would
  read it twice. Armed tiles copying the key style: 18 white buttons would look alike; tiles keep their tint and gain
  a border.
- Dropping the walk's "For" link (D2, D3): the link is the user's own choice and is what makes the cost appear under
  "Costs here"; it becomes a question for the owner (below).

**Vetoes honoured:** D2's "Today ▾" chip (no visible label, 3.3.2 and 2.5.3): not built, "Counts for" keeps its label
and date. D3's docked till (focus obscured, 200% text): not built. D3's draft that could restore Friday's amount and
day on Saturday: not built.

**Where the judges split:** drawn sizes. Judge 1 drew quick picks at 40 px and "+ Note" at 36 px; judge 2 wanted
44 px for all. Settled: the unlink button 44 px (both agree), quick picks 40 px, "+ Note" and "Counts for" unchanged
(they already have 44 px touch areas), because taller controls would push the tiles toward the tab bar (C2) and change
how the row wraps at 320 px. The rate's age (judge 1): later, with the Costs page; the trip data has no date field for
the rate.

### Plan

**Decision:** D1 (Sharpen) with D2's shorter sheet picture (220 to 140 px), the error under Ends, the 05:00 hint only
for early times, and the rule for folding feedback; the delete veto is resolved with an in-place two-step. Both judges
chose D1 as the base.

**What changes:** slice 11 (new after the challenge, ruling 2: the editor edits the copy of the stop in the plan
version you are looking at, and fields you did not touch keep what is stored), slice 07 (Directions and "Edit stop"
pinned in the stop sheet's footer, the shorter picture, "How was it?" folded on untouched planned stops) and slice 09
(the editor keeps a stop's length, errors next to their field, a deliberate two-tap delete, unsaved edits protected on
the backdrop, a drag, Escape and the ×, and the changed row shown after saving). Later: the first screen and rows, the
day-to-day links, and Back with unsaved edits.

**Rejected:**
- Leave as is: Edit is at y 1455 of a 1,483 px sheet, moving lunch's start silently cut 30 minutes from it, and delete
  goes through a native dialog with no Undo (audit, task 5).
- D2 (Half taken away) as a whole: it drops "Optional" and "Skip if tired" from the rows (the 9 pm question is what to
  drop), buries "Plans changed?" and the last metro, gates journals on the date (hiding entries written ahead), and
  removes the small-steps toggle, stranding phones that stored "hide".
- The deferred delete with an Undo toast (D1 and D2): vetoed (below); an evicted toast would never commit, leaving a
  stop that returns on reload.
- Overlap warning chips on timeline rows: they fire on the owner's own plans (a night stop inside the pub crawl
  option); the overlap is shown only in the editor, as a non-blocking line.
- The Now pill on today's plan: it shares the strip where toasts appear and adds little next to the Now tab.
- D2's one-line chips in the sheet: deferred; they change `costs.e2e` assertions owned tonight by slice 08.

**Vetoes honoured:** deleting a stop with no confirmation and only a self-dismissing toast fails WCAG 3.3.4 and
2.2.1. Resolved with the critic's in-place two-step ("Delete stop", then "Tap again to delete"), committed at once with
the existing `removeStop`, with no toast hook and no timing.

**Where the judges split:** judge 1 took the editor details above, judge 2 the hidden "Timeline" heading and one-line
chips; judge 1's go into tonight's slices and judge 2's into the later first-screen slice. Added in this
reconciliation (opinion): a tap outside the editor, a drag down or Escape with unsaved edits now asks first, because
today a stray tap on the backdrop drops everything typed.

### Places and map

**Decision:** D1 (Sharpen) with D2's map control (one bottom-left day pill opening a sheet of days and layers), with
D1's map key inside that sheet, a single filled button in the place sheet, opening hours in words during the trip,
and one Map-only pill on Places. Both judges agreed.

**What changes:** nothing tonight. The place sheet's footer is first in line for later (ranked 11), then the Now map
card that stops trapping scroll, readable cards and filters at 320 px, and the map's day pill and key.

**Why not tonight (opinion):** the measured Places problems (two filled buttons in two rows, clipped chip rows at
320 px, an unexplained map legend) slow a user down but do not mislead them; tonight's capacity goes first to Now,
costs, bookings, re-planning and trust.

**Rejected:**
- Leave as is: the two filled buttons, clipped chip rows, unlabelled map symbols and a map card on Now that captures
  the page's scroll all have low-risk fixes.
- D1's floating Search and Map pill: vetoed (below); search focused after a scroll is also unreliable on iOS.
- D1's two-row map bottom bar (about half the 320 px map and the attribution), crowded-pin zoom on first tap (a tap
  every time, breaks keyboard selection), pink dark route (same colour as upcoming pins), and offline chip copy that is
  false for Google tiles.
- D2's filter cut to two (removes Top picks and Not stamped, reverses 4.3), removed kicker and set blurbs, removed Now
  map card, 12 px done dots, Metro off by default, and slim bands for food and photo cards (reverses 4.3 and 4.4).

**Vetoes honoured:** D1's pill sat on the stamp toast's Undo at 320 px (a tap on Map could remove a stamp): any
floating pill must register with the toasts' existing `keepClear`. D2's 12 px done dots (target size): dropped.

**Where the judges split:** whether the Map pill ships with the Places legibility slice or with the Now map card;
settled with the legibility slice, which owns `places.vue`.

### More

**Decision:** D1 (Sharpen), trimmed by the critique, with D2's live sub lines and phase-correct kickers; open bookings
stay visible during the trip. Both judges agreed.

**What changes:** slice 06 (Bookings during the trip leads with what is done, in the word "Done" because the list
holds outfits and checks as well as tickets; unticking on purpose offers Undo; More shows Bookings without scrolling)
and slice 12, split from it after the challenge (rulings 6 and 14: SOS readable in the dark with the way home under
the numbers, and Trip settings saying that directions go to the pin, not to the address text). Later: Progress, Guide
and Packing polish.

**Rejected:**
- Leave as is: the dark 112 card fails WCAG 1.4.3 on the emergency screen, and finding a booking takes 5 taps and 6
  scrolls.
- D2 (Seven rows): reverses owner decision 4.6, hides Map, SOS and Claims, makes the Notes row pop in after first
  paint (a layout jump), keeps live checkboxes where the thumb lands, and leaves the 112 failure (vetoed).
- D1's split of combined SOS numbers into separate call links (it invents dial targets on the safety screen and does
  nothing for the real trip), Directions on text that looks like an address (one line holds two addresses), and a
  pinned "Unsaved changes" bar (likely to hide the focused field with the keyboard up).
- Collapsing all open bookings (both proposals): a booking has only a book-by date, so a booking needed later this
  week cannot be told apart from a stale errand.

**Vetoes honoured:** D2's unchanged SOS (2.46:1): the 112 card uses the light theme's deep red in both themes.

**Where the judges split:** judge 2 added the "Wrong place? Set it in Trip settings" link under the home card and the
phase-correct kickers; both adopted. Recorded owner decision: during the trip only, More leads with an "On the trip"
group (Bookings, Map, Packing), which changes the order fixed in spec 4.6.

### Home and new trip

**Decision:** D1 (Sharpen) with D2's structure for Home (the live trip as a variant of `TripCard`, the stats strip
removed, New trip after the trips), under both of the critic's conditional vetoes. Both judges agreed.

**What changes:** nothing tonight beyond the install card on Home, which slice 10 adds. Later: the short New trip form
with Create docked, one card per trip on Home, Settings and Notes trims, and select heights. These help planning at
home more than the trip.

**Rejected:**
- Leave as is: Create is 2.7 screens down as a pale disabled button, the selects render about 24 px tall, and the live
  trip is drawn twice on Home.
- D2's three-item header (overrides 5.8; Settings behind an avatar; sync shown by colour alone), "Who's coming" beside
  Create (a mis-tap flips the mode), removing the "With friends" helper, and the past-trips fold.
- D1's Home dock (about 76 px on every visit for a rare action), one-line stats (unlabelled), removing the live
  `TripCard` (breaks five `.tcard` checks and loses the group line), radiogroup lists without roving focus, and a
  global select restyle inside a "CSS only" slice.
- D2's "Change" line for time zone and money: it hides the field most likely to be silently wrong.

**Vetoes honoured (as conditions on the later slices):** the plan bar shows done only, or names skipped and missed in
words; an always-enabled Create uses `novalidate` and one validator that opens the fold, focuses the field and
announces the reason. Also required: a busy guard against a double-tap creating two trips.

**Where the judges split:** no split.

### Together and Meet

**Decision:** D1 (Sharpen) with D2's single Tonight card (built with the title as the link and the button as its
sibling), one-line empty Meet sections and "Fri 9 Oct" for the date, plus the critic's fixes: a jump row that is not
sticky, a confirm before Reset, no count-based "joined" toast, and a QR button that keeps its word at 320 px. Both
judges agreed.

**What changes:** nothing tonight. Later: invite at the thumb with a safe Reset, one name for inviting and joining
that never dead-ends, Meet with tonight first, and Add a friend above the keyboard.

**Why not tonight (opinion):** invites happen before the trip, and the measured problems (36 px share buttons, five
names for one feature, a dead-end bad link) cost a hesitation, not a failure on the street.

**Rejected:**
- Leave as is: a 36 px invite action among equals, Meet's primary below the fold, Add friend under the keyboard and a
  stranded bad link remain.
- D2 (Fewer doors) as a whole: overturns owner decisions 5.1, 5.5, 5.11 and S3; moves an unconfirmed Reset into the
  thumb zone; buries view-only sharing; removes the visible link; switches the Friends tab on an async count (a layout
  jump).
- D1's sticky jump row (vetoed), its member-count toast (fires falsely on a cold start) and its icon-only QR at 320 px.

**Vetoes honoured:** D1's sticky chip row hid jumped-to headings (2.4.11): not sticky. D2's Tonight card nested a
button in a tappable card (4.1.2): built as siblings.

**Where the judges split:** no split.

### Onboarding and install

**Decision:** D1 (Sharpen) with D2's restraint: a Settings row as the lasting path to an update, one offline line per
offline spell instead of one per save, a "Not synced" state in words, the install card hidden in the installed app,
and one heading, one sentence and one button for every error state. The critic's fixes are conditions: no install
guidance on `/j`, `/f` or `/p` before joining, the loading screen follows the saved theme, the install card sits
directly under the first trip card, the chip's touch area grows vertically only, "changes" counts changes and not
photos, and no update notice while a sheet is open or a field has focus. Both judges agreed.

**What changes:** slice 03 (a calm update notice; after the challenge, rulings 3 and 4, it points to Settings instead
of reloading in place, never shows on a Costs page, and Nuxt's own hourly outdated-build reload is turned off), slice
10 (iPhone install guidance, the installed app opening on the live trip unless Home shows a recovery card, app
shortcuts), slice 13 (the Offline chip, the first offline save and "Not synced", in words and without counts) and
slice 09 (the editor's own save). Later: honest first and last screens (an error page, a loading screen, a
trip-missing state with a way out, a bad invite link with a button).

**Rejected:**
- Leave as is: a blank launch, a forced reload that can drop a typed cost, two dead-end pages and no install guidance.
- D2's update applied while the page is hidden, and its "Getting your trip..." with no exit: vetoed (below).
- D2's status bar style `default`: unverified, shifts every header, and may only apply after a reinstall, which
  deletes the Home Screen app's storage.
- D2's one-line install hint: wrong for iOS 26, where Share can sit behind the "···" button, with nothing to recover.
- D2's shorter landing page (needs the owner's ruling on its demos, no trip value this month) and its removal of
  "Import or back up" from the empty Home (the restore path on a new phone).
- Manifest `id: '/'` (judge 1 took it, judge 2 did not): no benefit today, and with a non-root base it could split the
  app's identity on Android. Not added.
- D1's update notice that stays until tapped (it would cover the last card), its offline line on every save, and its
  30-word offline toast.
- Startup images: many generated sizes for a fraction of a second; an idea for later.

**Vetoes honoured:** a reload while the page is hidden can wipe a half-filled trip form: updates apply only after a
tap, or when the app is fully closed and opened again. "Getting your trip..." with no button and no timeout: the later
slice gives it a 10 s timeout and an "All trips" button from the first frame.

**Where the judges split:** the order of the two first slices (judge 1: honest screens first; judge 2: the update
first). The update goes tonight and the honest screens later: every deploy during the trip is a chance to wipe input,
while a dead end is rare in an installed app that opens on Home. Manifest shortcuts: both judges said no, because iOS
ignores them. Overruled: the owner asked for app shortcuts, they cost little and carry no data risk, they help
companions on Android, and the iPhone gets the equivalent through the app opening on the live trip.

## Conflicts between areas

One owner per shared file tonight. A slice that finds it must edit a file another slice owns names it and the reason.

| What was contested | Areas that wanted it | Resolution | Owner |
|---|---|---|---|
| Header and tab bar transparency | design system, navigation, Now, More, Places | opaque, no blur, hairline | 01 (`[id].vue`, `main.css`) |
| The trip shell `[id].vue` | design system (bars), navigation (Offline chip, chevron), onboarding (trip missing) | bars first, then the chip; the chevron and the trip-missing state later | 01, then 13 |
| Light status bar in the installed app | design system, navigation, onboarding | a CSS strip behind the top inset; no meta change, no reinstall | 01 (`main.css`) |
| Scroll padding (focus not obscured) | design system, navigation, Places, Home | once, globally, for the header and the tab bar; docked pages add their own later | 01 (`main.css`) |
| `main.css` after slice 01 | accessibility baseline (targets, focus), Home (selects), design system (glance role) | one later owner at a time: shell, part two, then select heights | later |
| Offline in words | navigation, onboarding, design system, Places | the chip and "Not synced" in the shell and the first offline save line in the toasts, in one slice split from the Undo work; the editor's own toast in 09; the map's line later | 13, 09 |
| Toast timing, eviction, Undo safety | design system, navigation, Plan, onboarding, Places, Home | one rule set (Direction 4), with a check on every guarded Undo | 04 (`useToast.ts`, `ToastHost.vue`, `useTripActions.ts`, `ClaimSheet.vue`), then 13 (the offline line) |
| The day shift's snapshot Undo | design system, navigation, Now | withdrawn when any day, list or mark it touched changes, capped at 60 s | 04, then 05 |
| `PlansChangedSheet.vue` | design system (footer, guard), Now (deep link) | guard first, then the pinned footer; the deep link later (rank 17) | 04, then 05 |
| `now.vue` | Now, Costs (Add size), Places (map card), design system (glance role) | 02 then 05; the map card later | 02, 05 |
| Primary actions in sheet footers | design system, Plan, Now, Places | per sheet, through the existing footer slot | 05, 07, later (place sheet) |
| `StopSheet.vue` | Plan (footer, fold), design system (footer) | the sheet first, the editor after it | 07, then 09 |
| `StopEditor.vue` | Plan (editor), data safety (plan versions) | the version fix first, then the editor | 11, then 09 |
| `BottomSheet.vue` | Plan (unsaved edits), design system | frozen, except one fix: a refused drag-close springs back | 09 |
| `useTripActions.ts` | Undo safety, More (unbooking Undo) | the checks first, then the unbooking toast | 04, then 06 |
| `sos.vue`, `TripForm.vue` | More (SOS), the way home | one slice | 12 |
| Hover-only labels and tooltips | Now, navigation, design system | words on buttons; no `title`-only meaning | 01, 02, 04 |
| `index.vue` | navigation (launch, labelled icons), onboarding (install card), Home (one card per trip) | the card, the launch rule and shortcuts tonight; the rest later, after 10 | 10 |
| `settings.vue` | onboarding (update row, install card), Home (trims) | the update row, then the install card rule; trims later | 03, then 10 |
| `nuxt.config.ts` | onboarding (update mode, title, shortcuts) | the PWA block and the outdated-build check first, then the head and manifest | 03, then 10 |
| `more.vue` | navigation (Bookings closer), More (hub) | one slice | 06 |
| Select heights | Home, More | later, as its own slice with a screenshot pass of every form | later |
| One name for inviting | Together, navigation | later | later |
| `game.e2e.mjs` | navigation (offline test), More (N4, G8), design system (header checks) | 01 keeps it passing, 13 updates the offline test, then 06 the More checks | 13, 06 |
| `day.e2e.mjs` | Now, More (SOS check), Costs (C17) | 02, then 05; other slices keep it passing without edits | 02, 05 |
| `changes.e2e.mjs` | navigation (toasts), Now (Running late) | 04, then 05 | 04, 05 |
| `costs.e2e.mjs` | Costs, Plan (one-line chips) | 08; the chip change deferred | 08 |
| `ui.e2e.mjs` | SOS offline, Plan (delete paths), design system | 12, then 09 | 12, 09 |
| `group.e2e.mjs` | Plan (delete paths) | 09 | 09 |
| `places.e2e.mjs` | Plan (version fix, delete), Places | 11, then 09 | 11, 09 |
| `landing.e2e.mjs` | onboarding (the two-build update test, the install card) | 03, then 10 | 03, 10 |
| `meet.e2e.mjs` | Plan (stop sheet order), Meet | 07 tonight; Meet later | 07 |

## Ranked work

Ranked by user value during the trip against risk (value 5 is most valuable, risk 1 is safest), in build order. The
owner's order holds (shared tokens and components first, then Now, then the rest) with one change made after the
challenge: data safety and correct directions come before new features. So the stop editor's plan-version fix (11),
the Undo checks (04) and the way home (12) are built before Now's slices, and the Running late shortcut waits until
Running late itself is fixed. Slice 03 must reach the phone before the trip, so that no deploy during the trip reloads
the app under the owner's thumb.

In "Depends on", "slice" names a slice by its id and "rank" names later work by its rank in this table.

| Rank | Id | Slice | Area | Value | Risk | When | Depends on |
|---|---|---|---|---|---|---|---|
| 1 | 01 | A solid, readable shell in sunlight (built, approved by three judges) | design system, navigation | 5 | 2 | tonight | none |
| 2 | 03 | A calm update notice: no reload without a tap (in flight; revised: the notice points to Settings, Nuxt's outdated-build reload off, a two-build test) | onboarding and install | 5 | 3 | tonight | none |
| 3 | 07 | Stop sheet: Directions and Edit under the thumb (in flight; revised: an installed-iPhone safe-area check) | Plan | 5 | 2 | tonight | none |
| 4 | 08 | The cost pad says what a tap does (in flight, unchanged) | Costs | 4 | 1 | tonight | none |
| 5 | 11 | Editing a stop changes the version of the plan you are looking at (new: a pre-existing data bug) | Plan | 5 | 1 | tonight | none |
| 6 | 04 | An Undo you can catch, and that never brings back stale data | navigation, design system, Now | 5 | 2 | tonight | slice 01 |
| 7 | 12 | SOS reads in the dark, and Take me home goes where you sleep (split from 06) | More | 5 | 1 | tonight | slice 01 |
| 8 | 02 | Now gives one instruction, in words, and Directions follows it | Now | 5 | 2 | tonight | slice 01 |
| 9 | 13 | Offline and sync said in words that stay true (split from 04) | navigation, onboarding | 4 | 2 | tonight | slice 04 |
| 10 | 05 | Now fits above the tab bar, and Plans changed is in reach | Now | 4 | 2 | tonight | slices 02, 04 |
| 11 | 06 | During the trip, what you have done and booked is one glance away | More | 4 | 2 | tonight | slices 04, 13 |
| 12 | 09 | The stop editor keeps the plan intact | Plan | 4 | 3 | tonight | slices 07, 11, 12, 13 |
| 13 | 10 | Install guidance on iPhone; the installed app opens where you are | onboarding and install, navigation | 3 | 2 | tonight | slice 03 |
| 14 | | Place sheet: one footer with Go and "I was here", opening hours in words | Places | 4 | 2 | later, first if time remains | |
| 15 | | Honest first and last screens (error page, loading screen, trip missing with a timeout, bad invite link) | onboarding | 3 | 1 | later, second if time remains | slice 13 |
| 16 | | Shell, part two: 44 px segmented controls and map zoom on touch, visible focus on every input, 12 px tab labels, the glance role as a shared token | design system | 3 | 2 | later | slice 01 |
| 17 | | Running late you can trust: it keeps the stop you are on and offers how late you are now; no false Free time after a shift; a booked stop's overlap and a sunset stop moved past sunset are flagged; then the "Running late?" row on the Next card and its `?changed=late` link (moved here from 05) | Now, Plan | 4 | 3 | later | slice 05 |
| 18 | | Costs page reads at a glance (left in 17 px bold, plain "Logged earlier", today bold) | Costs | 3 | 1 | later | |
| 19 | | Now's map card stops trapping scroll; one Map-only pill on Places | Places, Now | 3 | 2 | later | slice 05 |
| 20 | | Places cards and filters readable at 320 px | Places | 3 | 1 | later | rank 19 |
| 21 | | Plan's first screen and rows ("+2 more", the 320 px eyebrow, larger times, 44 px ticks) | Plan | 3 | 2 | later | slice 09 |
| 22 | | More polish: Progress tab semantics, the Guide chip row, Packing keyboard | More | 3 | 1 | later | |
| 23 | | Invite at the thumb with a safe Reset | Together | 3 | 2 | later | |
| 24 | | One name for inviting; joining that never dead-ends | Together | 3 | 1 | later | ranks 15, 23 |
| 25 | | Map: one day pill at the bottom and the key in its sheet | Places | 3 | 3 | later | |
| 26 | | Home: one card per trip and labelled header icons | Home, navigation | 3 | 3 | later | slice 10 |
| 27 | | Now before and after the trip | Now | 2 | 1 | later | slice 05 |
| 28 | | New trip: a short form with Create docked | Home | 2 | 2 | later | slice 12 |
| 29 | | Settings and Notes trims (Look and Map stop clipping at 320 px) | Home | 2 | 1 | later | slice 10 |
| 30 | | Meet: tonight first | Meet | 2 | 2 | later | |
| 31 | | Add a friend above the keyboard | Together | 2 | 1 | later | |
| 32 | | Select heights across every form | Home, More | 2 | 2 | later | rank 16 |
| 33 | | The back chevron says "More" under More | navigation | 2 | 2 | later | slice 13 |
| 34 | | Trip settings keep unsaved edits when you leave | More | 2 | 2 | later | slice 12 |
| 35 | | Keyboard-aware sheet footers and medium-height sheets | design system | 3 | 4 | later, needs a device | |
| 36 | | Stop editor: Back keeps unsaved edits, and a save that meets a newer synced edit says so | Plan | 3 | 2 | later | slice 09 |

**Build plan.** Slice 01 is merged. Slices 03, 07 and 08 are in flight; the rulings add requirements to 03 and 07 (in
the run's `revisions.json`), and 08 is unchanged. Next, 11, 12, 04 and 02 can run side by side (they share no file).
Then 13 after 04; 05 after 02 and 04; 06 after 04 and 13; 09 after 07, 11, 12 and 13; 10 after 03. The exact files,
scenes, suites, acceptance checks and the pairs that may run together are in the run's slice list.

**Stop rule.** If the night runs short, build in rank order and stop rather than skip: 11, 04 and 12 matter more to the
trip than anything after them. After slice 10, build ranks 14 and 15 only if time remains and the gates are green;
both are low risk. Stop there: what follows is worth doing, but not at night without the owner.

## For the owner

### Before the trip (in the app, no code)

- **Set where you are staying: the address and the pin.** Berlin's home in the trip data is a placeholder pin next to
  S+U Lichtenberg, and "Take me home", Getting back and the SOS card go to the pin, not to the address text. In the
  trip's Settings, type the real address, move the pin onto the door, then tap Take me home once to check. Berlin has
  no driver card, so "Show the driver" does not appear.
- **Check the installed trip once online and once in flight mode** before relying on it. Safari and the Home Screen
  app keep separate storage, so a trip seen in Safari is not proof that the installed app has it.
- **Load the calm-update version once.** After the night's last deploy, open the installed app, close it from the
  app switcher and open it again. From then on a new version waits for your tap instead of reloading the app.
- **Never delete the Home Screen icon to "refresh" the app.** That deletes its storage, including anything not yet
  synced. Check Settings shows everything synced before any reinstall.
- **Check on the iPhone** (screenshots cannot show these): the burgundy strip behind the status bar in light mode;
  press feedback on rows while scrolling; tab labels at the largest text size; sheet footers with the keyboard up; the
  installed app opening on Now during a live trip.

### Decisions taken tonight that change a recorded spec (for review)

- During the trip, More leads with "On the trip" (Bookings, Map, Packing), then Find your way, Together, If plans
  change, and Help and settings; the progress card becomes one row (spec 4.6; before the trip, unchanged).
- Deleting a stop takes two taps in the editor instead of the browser's dialog.
- Updates wait for your tap on "Update now" in Settings (`registerType: 'prompt'`), or for a full close and reopen,
  instead of reloading automatically; Nuxt's hourly outdated-build check, which reloaded on the next navigation, is
  turned off.
- During the trip, Bookings calls finished items "Done" and lists them first.
- Manifest shortcuts are added although iOS ignores them (you asked for app shortcuts).
- **A question for you:** should a "For" link from a walk or a transit leg attach only Transport costs? Today any
  category can be filed against the walk (spec 4.2, "For is always your choice"). Recommendation: yes, with the toast
  naming where the cost went. It changes which stop a new cost links to, but not the data shape.

### Proposals that need a change outside tonight's limits

1. **Tickets and bookings wallet** (stored data shape). A booking has fields only for title, detail, cost and links
   (`shared/types/trip.ts`), so there is nowhere for a confirmation code, the name on the booking, an address, a time
   or a ticket. Proposal: optional fields for those, plus an attached ticket image or PDF kept offline like photos;
   "Show ticket" on Now for a booked stop and on the hostel card, full screen and bright; codes never on any glance
   surface. Evidence: audit task 4 (the Vatican ticket lives on an outside site that fails without signal).
2. **Structured opening hours** (data shape). Hours are free text, so "open now" and "closed today" cannot be
   computed; the place sheet can only say "Open today" with the hours text under it. Structured hours would also
   flag holiday closures in late December.
3. **An exchange rate with a date** (data shape). The rate's source is text; an `asOf` date would let the pad say how
   old the rate is, and a refresh would keep the home-currency line honest three months on.
4. **Trip data for the real trip** (`app/data/*`): emergency entries beyond the three numbers (hospital, pharmacy,
   embassy), New Year's Eve copy for Getting back (transit runs all night; networks jam at midnight), and holiday
   closures. In the Rome sample, split the combined taxi and fraud number row so each number dials.
5. **Sync you can see per item, and a recently deleted list** (sync and merge). "On this phone" on each item until the
   cloud confirms it, and a way to restore a deleted stop or cost. Both need the sync internals (tombstones already
   exist).
6. **Sign-in in the installed app** (auth). Confirm that redirect sign-in works in the Home Screen app, and watch the
   reported re-login after about seven days in Home Screen apps (research, onboarding complaints): local data stays,
   but sync would stop mid-trip until you sign in again.
7. **Offline map areas** (cloud settings or a new tile source). OpenStreetMap's tile policy forbids bulk prefetching,
   so "save this city offline" needs a provider or licence that allows it.

### Closed-app push (proposal only)

- **What a server would do.** A "Remind me when to leave" opt-in on Now's Next card, in the installed app only (iOS
  16.4 or later asks permission only after a tap). While online, the phone writes its push subscription and the next
  24 hours of leave-by times to the app's Firebase project. A scheduled function sends one Web Push per leg, "Leave by
  17:05 for the Pantheon (as planned)", with a 10 minute time-to-live so a nudge delayed by poor signal is dropped
  rather than misleading. No chat pushes in a first version.
- **What it needs** (all outside tonight's limits): VAPID keys (a new secret), a Firestore collection and rules,
  Cloud Functions with a scheduler, which require the pay-as-you-go plan with a billing account.
- **Cost.** For a handful of users the function runs, scheduler jobs and database reads should stay inside the free
  allowances, but the plan needs a billing account; check current pricing before enabling it.
- **Privacy.** The server would hold each device's push endpoint and up to a day of leave-by times and stop names.
  Payloads carry no booking codes or addresses, the lock screen shows only the next leg, subscriptions are deleted on
  sign-out or when the trip ends, and the wording says "as planned" because a change made offline may not have reached
  the server.
- Without a server, Travels can remind only while it is open, as "Remind me when to leave" already does.

## Challenge and rulings

Codex (GPT-6.3 Astra) challenged the reconciled plan in a read-only review (15 points and a top three, in the run's
plan folder). Fable was unavailable, so the judge was Opus. Before each ruling, the judge read the lines the point
cites. **Evidence** is what the code, the audit or the trip data shows; **Opinion** is marked. No point was rejected
outright; four were accepted in part.

**The pre-existing bug (point 2).** Editing a stop while a plan version is chosen can overwrite that version's copy of
the stop with the base plan's. It threatens the trip's data, so a small, safe fix belongs tonight, as its own slice
(11) built first in line. It changes only how the editor picks the copy to edit and which fields it writes: no stored
shape, sync or merge logic changes.

1. **Slice 04: the Undo guard is incomplete. Accept.** Evidence: Starting later (`applyLater` in
   `PlansChangedSheet.vue`) moves stops across days and puts marks back. It is not a one-day snapshot. `moveStop`
   (`useTrips.ts`) pushes the stop into the target even when the source no longer has it, so a late Undo can bring
   back a copy of a deleted stop. Reason: that is data loss, the first hard limit. Plan: every guarded Undo in 04
   checks the state right after its change (each affected day, version list and mark) and refuses as a whole on any
   mismatch. New tests cover an own edit, an edit written the way a sync writes it, and a deleted moved stop.
2. **Slice 09: editing can silently change the Berlin plan. Accept the fix; partly accept the rest.** Evidence:
   `findStop` returns the base copy first, with no version. `StopEditor.vue` fills the form from it, then saves into
   the active version's list, replacing that version's copy. Berlin's `thu31-after` defaults to Sisyphos in the base
   plan and Renate in "Noel & şehir". The default version (balanced) is the base plan, so the bug hits anyone who picks
   "Full rave" or "Noel & şehir". Plan: new slice 11 resolves the active version's copy and takes untouched fields
   from the stored stop at save time. A test checks that a time-only edit keeps Renate. Deferred to rank 36: a dialog
   that rejects stale saves. Reason: the untouched-field rule already stops a stale form from overwriting what it did
   not change.
3. **Slice 03: prompt mode does not stop every reload. Accept.** Evidence: Nuxt's `check-outdated-build` plugin is on
   by default and polls `builds/latest.json` hourly. The query is cache-busting, so the service worker's precache
   cannot answer it. On a new build it calls `app:manifest:update`, and `chunk-reload` then reloads the app on the next
   route change. Sheets open through the query, so opening one counts. Plan (revision to 03): set
   `experimental.checkOutdatedBuildInterval: false`, and add a two-build production test. It covers a waiting update,
   navigation, hiding and showing the app, a wait, an offline cold reopen and "Update now".
4. **Slice 03: the update guard misses real drafts. Accept.** Evidence: `CostPad.vue` keeps the typed amount in memory
   while focus sits on its buttons. The Costs page shows the pad inline, with no `aria-modal`. research.md says never
   to prompt mid-entry on Costs. Plan (revision to 03): the notice only informs and points to Settings, where "Update
   now" is the only in-app reload, and it never shows on a Costs page. Opinion: one extra tap per update is cheap
   compared with a lost amount.
5. **Slice 04: longer Undo windows expose other destructive Undos. Partly accept.** Evidence: the Undo after adding a
   cost always removes it, even after it was edited (`useTripActions.ts`). A started claim's Undo deletes the claim
   while its edits autosave (`ClaimSheet.vue`). Reason: the hazard is real, but the fix is a check on the record, not
   only shorter timers. Plan: 8 to 10 s only for Undos with a check (day shift, starting later, rest of today off,
   Done and Skip, a new cost, a started claim, a booking tick). Other action toasts keep today's 5 to 6 s. The offline
   words move to their own slice (13), so the Undo safety can be reverted alone. Toast presentation stays with the
   timing because both live in the same two files.
6. **Slice 06: "Take me home" can still go to the station. Accept.** Evidence: Berlin's home pin is a placeholder by
   S+U Lichtenberg, and its address text says so. `TripForm.vue` keeps the address and the pin as separate inputs.
   `directionsUrl` uses only the pin. Berlin has no driver card. Plan: new slice 12 (SOS split from 06): Trip settings
   says that directions go to the pin and warns when only the address changed; an offline test checks Berlin's
   address and the Take me home URL. The owner's pre-trip list now says to set both the address and the pin.
7. **Slice 09: refusing a swipe can leave the editor displaced. Partly accept.** Evidence: `BottomSheet.vue` emits
   close after a 90 px drag without resetting the offset. The reset only happens when the sheet really closes. Escape,
   the × and the backdrop also emit close, and Back changes the route. Plan: 09 may make one minimal `BottomSheet`
   change (a refused drag-close springs back). Its guard covers the backdrop, a drag, Escape and the ×, and a test
   swipes, then keeps editing. Deferred to rank 36: intercepting Back, which touches how every sheet closes. The
   keyboard-open check needs the iPhone, so it stays on the owner's list.
8. **Slice 02: the new instruction can point to the wrong place. Accept.** Evidence: `guide.ts` puts the focus on the
   current stop whenever one is open, and Now's Go button and direction pill follow the focus. Meanwhile the planned
   line names the next stop. Also, without a travel estimate, leave-by is simply the next stop's start. Plan: in 02,
   Directions goes to the stop the line names, and a test asserts the href. With no estimate, the line says when the
   stop starts, not when to leave.
9. **Slice 05: Running late is made faster before it is trustworthy. Partly accept.** Evidence: the audit recorded a
   false Free time after a shift, the walk overlapping the booked Pantheon, and the sunset stop moved to 19:05. The
   fix was ranked later. Plan: 05 keeps the fit fixes, the 56 px Plans changed row and the pinned apply button (these
   improve reach; they add no new way in). The Running late row on the Next card and `?changed=late` move to rank 17,
   with the fixes. Opinion: a red Next card should say one thing, leave, and a second call to action there would
   compete with it.
10. **Slices 04 and 10: the offline and install promises exceed the evidence. Accept.** Evidence: `useCloud`'s
    pending count is stored documents (one per trip and one per progress record), leaves group plans out, and adds
    photos only when photo backup is on. So "3 changes" and "pending minus photos" would both be wrong. Safari and the
    Home Screen app do not share storage (research §2.12). Home shows "Sign in again" when the account needs it
    (`index.vue`). Plan: slice 13 says it in words, with no numbers and no claim about a group's plan. Slice 10 never
    leaves Home while it shows a recovery card, and tells the user to check the installed trip online and offline,
    which the owner's list also says.
11. **Slice 02: the urgency spec contradicts the code. Accept.** Evidence: `guide.ts` gives late below 0, now at 0 to
    5, soon at 6 to 20 and relaxed above 20 min, and only relaxed gives Free time. The plan's table had amber at 1 to
    10 and neutral above 10. Plan: the state table now follows `guide.urgency` exactly (`guide.ts` is not edited).
    Boundary tests run at 21, 20, 6, 5, 0 and -1 min, and a new amber scene sits at 16:50.
12. **Slices 02 and 05: Rome's "trivia" holds essential Berlin instructions. Accept.** Evidence: Berlin's tips carry
    the airport's ABC ticket and New Year's Eve admission (a personal ticket and ID), and its alerts carry closing
    times. Plan: in 02 the tip stays in the hero as one line that expands in place; in 05 a clamped alert always
    expands.
13. **Slices 01, 02, 05 and 07: the iPhone acceptance checks are not enough. Partly accept.** Evidence: the audit
    could not test a real Home Screen launch or the keyboard. costs.e2e C2 already simulates 47/34 and 59/34 px safe
    areas. Plan: 02, 05, 07 (by revision) and 12 rerun their reach checks with those safe areas, using
    `elementFromPoint` at the centre of each control. Status-bar contrast, footers with the keyboard open and the
    installed launch need the phone, so they stay on the owner's checklist rather than in a gate.
14. **Slice 06: the promised Undo for unbooking does not exist. Accept.** Evidence: `tickBooking` returns straight
    away when unticking, with no toast. Berlin's list also holds outfits and checks, not only bookings. Plan: 06 uses
    "Done" and "Mark as not done", and gives unticking an Undo (in `useTripActions.ts`, with a check under 04's rule).
    SOS becomes its own slice, 12.
15. **Slices 06 and 09: e2e contracts missing from the plan. Accept.** Evidence: game.e2e reads the `.you` progress
    lines during the trip (G3) and before it. places.e2e checks the editor's 320 px "Delete stop" and the map's day
    after "Add to plan". `heldToast()` focuses Undo, which pauses the timer. Plan: 06 keeps the `.you` lines, 09 runs
    and updates the places suite, and 04's 7 s test does not use `heldToast()`.

**Astra's top three** are all taken. To protect data first, 11 and 04 come before every remaining feature. To prove
that updates cannot interrupt work, 03 gets the two-build test and an informational notice. To put the Berlin trip
first, 12, the directions fix in 02 and the owner's address-and-pin check come ahead of the install and shortcut work
in 10.

## How this was decided (process, and choices taken without the owner)

- Budget: at 00:34 the seat had 15 percent of its weekly usage left, resetting in the morning; the owner's answer was
  "use it all till the morning". So the debate was sized to fit, and every choice below was logged rather than asked.
- Each area had its own debate. Designers worked independently: three for the design system, Now, navigation and
  Costs (directions: Sharpen, Remove, Rethink), two for the other six areas (Sharpen and Remove). Every area had one
  that mostly removes things.
- Critics: one critic agent per area wrote the four requested attacks as separate sections (a tired traveller outdoors
  with one hand and bad signal, a first-time user, an accessibility expert, the engineer who maintains the app),
  instead of four agents per area. Vetoes were reserved for data loss, broken offline use and accessibility failures.
- Judges: two independent judges per area, who wrote none of the proposals, scored every proposal and "leave as is" on
  mobile usability, clarity, consistency, craft, risk and effort, then picked or combined. Where the two disagreed,
  the cross-area reconciliation settled it.
- Models: Opus for the research, walkthroughs, designers, critics and judges (effort set per stage); the cross-area
  reconciliation and the final ruling planned on Fable (see the deviation below); the reconciled direction challenged by a second model (Codex, GPT-6.3
  Astra) before the ruling, per the owner's standing rule for critical decisions.
- Evidence: Phase 1 photographed 42 screens and states at 390 and 320 px, light and dark, in Chromium and WebKit, and
  two auditors walked the seven requested tasks on the real build with touch (docs/ux/audit.md). Phase 2 research is in
  docs/ux/research.md.
- Tests: the Firebase emulator suites need Java 21, which this Mac lacks (Java 17); they run on GitHub ("Cloud sync
  tests") for every pushed branch that touches the app, and their result is part of each slice's gate.
- Deviation: Fable was unavailable all night (its own usage limit was already reached at 01:16, resetting at 07:00), so
  the cross-area reconciliation and the final ruling ran on Opus at maximum effort instead. The Codex Astra challenge
  still came between them.
- Order: slice 01 (the shared shell and tokens) was started at 01:40 from the design-system judges' joint ranking, while
  the cross-area reconciliation was still running, because both judges put it first with low risk and it was on the
  critical path of a short night. Its scope was then checked against the reconciled plan.
- Slices 03, 07 and 08 (no dependencies, no shared files) were started at 01:53, while the Codex challenge was running;
  the ruling that followed could still change or stop them before any merge.
