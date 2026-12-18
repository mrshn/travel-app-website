# UX overhaul: report

The overnight, mobile-first UX overhaul of Travels, 18 December 2026, from 00:20 CET. Every change below was
designed for an iPhone held in one hand outdoors, built on its own branch, checked by the gates in
[PROGRESS.md](PROGRESS.md), judged by three fresh judges who saw only the goal, the diff and the screenshots, and
then merged to `main` and deployed. The reasoning behind each change, and every option that was turned down, is in
[decisions.md](decisions.md); the audit that found the problems is in [audit.md](audit.md), and the research in
[research.md](research.md).

> **The run ended on 18 Dec at about 08:50 CET.** All 13 planned slices are live, with two more (02b and 15). The
> final full gate on `main` passed: 481 unit tests, typecheck and both builds clean, and 755 of 757 end-to-end checks,
> the two failures being landing checks that already failed before tonight (641 of 643 then).

## In short

- **Fifteen slices are live** on travela-emre.firebaseapp.com, each approved by fresh judges and gated on `main`:
  all 13 planned (01 to 13), plus 15 and 02b, which were built because time remained. Polish passes
  on 08 and 05 followed what all their judges noticed.
- **Two data bugs are fixed.** Editing a stop under a plan version no longer overwrites that version with the base
  plan (11), and an Undo can no longer bring back a deleted stop or overwrite a newer or synced edit (04).
- **Now gives one instruction**, in words and one colour shared by the hero and the Next card; Directions goes where
  the sentence says and says so (02, 02b); the next step and "Plans changed?" fit above the tab bar (05).
- **What you reach for is under the thumb**: the stop sheet's Directions and Edit (07), the way home on SOS (12),
  Running late's apply button (05) and Bookings on More during the trip (06).
- **The stop editor keeps the plan intact** (09): moving the start keeps the stop's length, Delete takes a deliberate
  second tap instead of the browser's dialog, and a stray tap never drops what you typed.
- **The app no longer reloads itself** when a new version arrives (03): you choose when, in Settings.
- **Installing on the iPhone is explained**, and the installed app opens on the live trip (10).
- **Offline is said in words** that stay true, without counts the app cannot know (13), and every error, loading and
  dead-link screen offers one way forward (15).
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

### 08. The cost pad says what a tap does (`9ef9eb4`, polish `403e75e`)

**Why.** Nothing on the pad said that tapping a category saves the cost. A coffee added from a walk's sheet got a
gold "suggested" ring on Transport. The Stay icon looked disabled, and the unlink button on the "For" chip was small.

**What changed.** With an amount typed, the hint reads "Tap what it was for to save €25.00" and the tiles take a
ready border without changing size. The gold suggestion appears only for a sight, food or night stop or a planned
price, never from a walk, and the suggested tile's spoken name ends ", suggested". The Stay icon is darker, the
unlink button is 44 px and the quick picks are 40 px. What is saved and where it links did not change.

**Proof.** New and existing checks in the costs suite (51 of 51), including Other staying above the tab bar at 320
and 390 px. Judges: 3 of 3 better.

A polish pass then followed what all three judges noticed: in light mode the ready border was nearly as dark as the
gold suggestion ring, so it now uses a lighter colour (still above 3:1) and the suggestion is the strongest outline
again. Judges: 3 of 3 better.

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

### 03. A calm update notice: no reload without a tap (`cc2c671`, test fix `f93264a`)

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
it was captured and checked before the merge. A later gate showed U5 depending on prerender timing: its
build B re-revisioned only the pages sharing the home page's revision, so a page prerendered a millisecond later kept
the old copy. The test now gives every page a new revision, as a real new build does; the app was unchanged.

### 10. Install guidance on iPhone, and the installed app opens where you are (`b3ccd2b`)

**Why.** There was no install guidance for an iPhone, where Safari offers no install prompt, and installing the wrong
way loses trips: Safari and the Home Screen app keep separate storage. The installed app also opened on the trip list,
one tap away from the live trip.

**What changed.** On a phone in a browser, Home shows "Add Travels to your Home Screen. It opens full screen and works
offline." with How and Not now (remembered on this device only). How opens a sheet that first says what happens to
your trips (signed in, they come with you; not signed in, the Home Screen app starts empty, so sign in or export a
backup first), then three steps for iPhone and iPad. The installed app opens straight on the live trip's Now, once per
session, and never skips past a "Sign in again" warning. Android and desktop Chrome get two app shortcuts, Now and Add
a cost. In the installed app, Settings no longer shows install steps.

**Proof.** 13 new end-to-end checks, including the installed launch staying on Home while "Sign in again" shows, and
the shortcuts landing on Now and on Costs with the pad open. Judges: 3 of 3 better.

### 05. Now fits above the tab bar, and Plans changed is in reach (`3d033b4`, polish `ef4742a`)

**Why.** At 16:40 on a 390 px phone, "Plans changed?" was cut off by the tab bar, a full-width sunset strip and every
heads-up stacked above the guide pushed it down, and inside Plans changed the button that applies a step ("Move 7
stops") needed a scroll to reach.

**What changed.** The sunset joins the clock line ("16:40 in Rome · Sunset 18:38"); its strip returns only in the last
45 minutes before sunset. Only the first heads-up shows, cut at two lines with a More that opens it in place, and the
rest fold into "N more heads-ups"; the last-metro heads-up hides while Getting back says the same. "Plans changed?" is
one row under the guide, and each step's apply button is pinned in the sheet's footer. Before the night stop, Getting
back is one row that opens in place; during the night it is the full card with Take me home above the tab bar. The
faster way into Running late waits until Running late itself is fixed (ruling 9).

**Proof.** New checks hit Plans changed, the Next card, Take me home and the pinned "Move 7 stops" at their centres on
390 × 844, with an iPhone's notch and home bar simulated, and on 393 × 852. Judges: 3 of 3 better.

A polish pass then followed what all three judges noticed at 320 px: below 360 px a heads-up is cut only after three
lines, so a practical rule such as "bag max 30×40×15 cm, no cloakroom" shows in full, and the sunset joins the clock
line only within four hours of sunset. Judges: 3 of 3 better.

### 13. Offline and sync said in words that stay true (`df7b62a`)

**Why.** Offline was a small chip whose explanation lived in a hover tooltip, which an iPhone never shows, and a
change made offline looked exactly like one that had reached your account.

**What changed.** The Offline chip is a button: a tap says "You're offline. Your trip still works on this phone.", and
when you are signed in with changes waiting, that they upload when you are back online. The first save of an offline
spell adds a line under its message: "Saved on this phone." (and "It syncs when you're back online." when signed in).
When you are signed in and online but changes have waited over a minute, or sync reports an error, a "Not synced"
chip says so in words. No message shows a count, because the app cannot know one, and the sync code is only read.

**Proof.** The offline end-to-end test now also opens SOS and Bookings offline, taps the chip, and checks that the
saved line shows once per offline spell and again after reconnecting. Judges: 3 of 3 better.

### 06. During the trip, what you have done and booked is one glance away (`97508ca`)

**Why.** Mid-trip, Bookings still opened under "Before you go" with fifteen "Do now" items first, so finding the
hostel's booking took five taps and six scrolls, and every done item was a live checkbox that a scroll slip could
untick. On More, Bookings sat under the progress card and three other groups, below the tab bar.

**What changed.** Once the trip has started, Bookings reads "On this trip" and lists what is done first, each with a
static check and the word Done; "Mark as not done" inside an item unticks it on purpose, with an Undo. More leads with
"On the trip" (Bookings, Map, Packing) and a one-row progress card, so Bookings shows without scrolling. Before the
trip both screens are unchanged.

**Proof.** The game suite checks the during-trip order, the Done group with static checks, and "Mark as not done" with
an Undo that restores the tick; the before-trip checks pass unchanged. Judges: 3 of 3 better.

### 02b. Now's Directions says where it goes (`e03d10b`)

**Why.** A judge of slice 02 noticed that once Directions follows the instruction to the next stop, its label still
read only "Directions" under a title naming the stop you are at, so a glance could suggest it leads there.

**What changed.** When Directions leads to the next stop, it reads "To Pantheon" (cut with an ellipsis at 320 px, where
the line above still names the stop in full); when it leads to the stop you are at, it reads "Directions". The spoken
name stays "Directions to Pantheon", and nothing else on Now changes.

**Proof.** Four new checks (the label at 390 and 320 px, the plain label with no next stop) and slice 02's link checks
unchanged. Judges: 3 of 3 better.

### 15. Honest first and last screens (`78365f0`)

**Why.** Rank 15 of the plan, built because time remained. An unknown page showed Nuxt's unstyled default (a big
"404", the path printed twice, a small link), the app showed an empty page until its scripts arrived, in the phone's colours
rather than the theme chosen in the app, and a dead invite link was a dead end with no button.

**What changed.** An unknown page is the app's own page in the chosen theme: "This page doesn't exist", one sentence
that your trips are safe, and "All trips". A trip that may still be arriving says "Getting your trip" with "All trips"
from the first frame, then "Trip not found" after 10 seconds. A dead invite or friend link keeps its words and gains
"Open Travels". The loading screen shows the app's mark on the chosen theme's background from the first paint, with no
script of its own and nothing fetched from elsewhere.

**Proof.** Five new landing checks, including the loading screen in dark and light with the app's scripts held back,
and the 404 and the dead links landing on Home. Judges: 3 of 3 better.

### 09. The stop editor keeps the plan intact (`8faf149`)

**Why.** Moving a stop's start silently changed its length (lunch lost 30 minutes in the audit), an error showed far
from the field that caused it, deleting went through the browser's own dialog with no way back, and a stray tap
outside the editor dropped everything typed.

**What changed.** Moving Starts moves Ends by the same amount, with a live duration line ("1 h 15 min"), unless that
would cross the 05:00 day boundary. "The end is before the start." sits under Ends. Delete is a quiet "Delete stop" in
the footer that needs a second tap within 4 seconds (a double tap never deletes), and an armed Delete has Keep. A tap
outside, a swipe down, Escape or the × asks "Discard your changes?" before dropping anything typed; the sheet springs
back. After Save, the changed stop is shown and outlined on Plan, and an offline save says it is kept on this phone.

**Proof.** New checks in the ui suite (the kept length, the two-tap delete with no dialog, the discard question, the
swipe that springs back) and the places and group delete paths updated on purpose for the two-tap delete. The first
version was judged better by one judge of three: all three caught that a number pad on the Cost field (asked for by
the plan) made "€12", "Free" or "~€15–25" impossible to type and stopped a typed price from reaching the cost pad. The
revision keeps Cost as free text; judges: 3 of 3 better.

## Before and after

Each image is the app before tonight (tag `pre-ux-overhaul`) beside `main` after it, in Playwright's WebKit at 390 px
on the Rome sample trip, at the same moment of the trip. Every slice's own comparisons at 320, 390 and 430 px, light
and dark, in WebKit and Chromium, were what its judges saw.

**Now at 16:40: one instruction in words, Directions that names where it goes, and Plans changed above the tab bar (02, 02b, 05)**

![Now at 16:40: one instruction in words, Directions that names where it goes, and Plans changed above the tab bar (02, 02b, 05)](screenshots/now-1640-light.webp)

**Now at 17:10, five minutes late: the hero and the Next card agree, in words and in red (02)**

![Now at 17:10, five minutes late: the hero and the Next card agree, in words and in red (02)](screenshots/now-1710-dark.webp)

**Time to go with no address: Where to meet, and Getting back folded to one row (02, 05)**

![Time to go with no address: Where to meet, and Getting back folded to one row (02, 05)](screenshots/now-2120-light.webp)

**A stop's sheet: Directions and Edit stop pinned under the thumb (07)**

![A stop's sheet: Directions and Edit stop pinned under the thumb (07)](screenshots/stop-sheet-light.webp)

**The cost pad says what a tap does, and the suggestion is the strongest outline (08)**

![The cost pad says what a tap does, and the suggestion is the strongest outline (08)](screenshots/cost-pad-light.webp)

**SOS in the dark: 112 readable, and the way home right under the numbers (12)**

![SOS in the dark: 112 readable, and the way home right under the numbers (12)](screenshots/sos-dark.webp)

**Bookings during the trip: what is done first, no live checkboxes to slip on (06)**

![Bookings during the trip: what is done first, no live checkboxes to slip on (06)](screenshots/bookings-light.webp)

**More during the trip: Bookings, Map and Packing first (06)**

![More during the trip: Bookings, Map and Packing first (06)](screenshots/more-dark.webp)

**Install guidance on Home, under the first-trip card (10)**

![Install guidance on Home, under the first-trip card (10)](screenshots/home-empty-light.webp)

**Settings shows whether Travels is up to date, and updating waits for your tap (03; new, so there is no before)**

![Settings shows whether Travels is up to date, and updating waits for your tap (03; new, so there is no before)](screenshots/app-version-light.webp)

**The stop editor: Ends follows Starts with a live duration, the Day select reads as a field, and Delete is a quiet two-tap button (09)**

![The stop editor: Ends follows Starts with a live duration, the Day select reads as a field, and Delete is a quiet two-tap button (09)](screenshots/stop-editor-light.webp)

**An unknown page in the app's own look and theme (15)**

![An unknown page in the app's own look and theme (15)](screenshots/page-404-dark.webp)

**A link that no longer works now has a way forward (15)**

![A link that no longer works now has a way forward (15)](screenshots/join-bad-link-light.webp)

**Opening the app: the loading screen follows the chosen theme (15)**

![Opening the app: the loading screen follows the chosen theme (15)](screenshots/loading-dark.webp)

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

Nothing that was built is left unmerged: every slice that reached its judges was approved and merged, 09 after one
revision. No slice was dropped.

**Not built tonight**, from the ranked list in [decisions.md](decisions.md#ranked-work):

- **Rank 14, the place sheet's single footer with Go and "I was here", and opening hours in words.** It was next in
  line, but its tests live in `places.e2e.mjs`, which slice 09 owned all night, and two builders never edit one file
  at the same time.
- **Ranks 16 to 36**, among them the shell's second part (44 px segmented controls and map zoom, focus on every
  input, 12 px tab labels), "Running late you can trust" (which brings the Running late row on the Next card and its
  link), the Costs page at a glance, Now's map card and Places at 320 px, Plan's first screen, invites and joining,
  the map's day pill, Home's cards, and keyboard-aware sheet footers (which need a real device). They are worth doing,
  but not at night without you: the plan's stop rule ends at rank 15.

Every merged slice's branch is on `origin` (`ux/<nn>-<name>`), and the worktrees used to build them are outside the
repository.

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
- **Before the night stop, Getting back is one row** that opens in place (05): Take me home is one extra tap away
  until the night stop starts. During the night stop the full card shows, as before.
- **Only the first heads-up shows on Now** (05); the others fold under "N more heads-ups", as on Plan.
- **The "Not synced" chip has not been seen on screen** (13): no test scene can produce a signed-in, unsynced state,
  so its wording is checked in the code and by the typecheck only.
- **The install card shows only on touch phones and tablets in a browser** (10); desktop browsers keep Settings' text.
- **At 320 px, Directions' new label is cut** ("To Panth…") because the half-width button is 121 px; the line above
  names the stop in full (02b).
- **The theme now loads from a small inline script in the page head** (15), so the loading screen can follow the
  theme chosen in the app before anything else arrives. Production sends no Content-Security-Policy today; one that
  forbids inline scripts would need to allow it.
- **The first deploy of the calm update**: a phone still running the old version switches once more the old way.
  Close the installed app and open it again once (see the four things above).
- **Mid-trip Bookings lists what is done first** (06), so an item still to book for today (the sample trip's Friday dinner
  at Armando) sits below the Done group; a judge suggested lifting anything due today above it.
- **Browser Back and the iOS edge swipe are not intercepted in the stop editor** (09): only a tap outside, a swipe
  down, Escape and the × ask before dropping typed changes.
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
- **Install from Safari** (10): on Home, the card's How opens the three steps; after installing, the app opens on the
  live trip's Now (once per session), and the chevron still leads to All trips.
- **Flight mode** (13): tap the Offline chip in the trip's header; tick something and check that its message adds
  "Saved on this phone."
- **Mid-trip Bookings and More** (06): Bookings reads "On this trip" with what is done first; More shows Bookings
  without scrolling.
- **Plans changed** (05): at a busy moment it is above the tab bar, and inside Running late "Move N stops" sits at the
  bottom of the sheet without scrolling.
- **A wrong link and a slow start** (15): open a made-up address under the app's site (it shows "This page doesn't
  exist" with All trips), and, with the app set to dark while the phone is light, the loading screen should already be
  dark.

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
| 08 polish | `403e75e` (revert before 08's own merge) |
| 03 | `f93264a` (the test fix), then `cc2c671` |
| 10 | `b3ccd2b` (before 03) |
| 05 | `ef4742a` (the polish), then `3d033b4` (before 02 and 04) |
| 13 | `df7b62a` |
| 06 | `97508ca` (before 13 and 04) |
| 02b | `e03d10b` (before 02 and 05) |
| 15 | `78365f0` (before 13, 10 and 03) |
| 09 | `8faf149` (before 07, 11, 12 and 13) |

A merge also carries that slice's row in PROGRESS.md, so reverting it removes the row too. A slice built on top of
another is reverted before the slice it builds on, as the table notes; reverting in the reverse of the table's order
always works.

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
  and the run's test lock was hardened. The judges also caught a flaw in the plan itself: slice 09, built as
  specified, put a number pad on the free-text Cost field; it was revised before it shipped.
- **Deviations.** The designer meant for the hardest calls (Fable) was out of quota for part of the night, so the
  reconciliation and the rulings ran on Opus at maximum effort. Slices 01, 03, 07 and 08 started before the
  challenge was ruled on; 03 and 07 were then revised and judged again. Details:
  [decisions.md](decisions.md#how-this-was-decided-process-and-choices-taken-without-the-owner).
- **In numbers.** 21 builder runs and 63 judge verdicts for the slices, after 54 agents in the design debate, 5 in
  research and 2 walking the tasks. 19 merges on `main` since `pre-ux-overhaul` (15 slices, two polish passes,
  slice 02's fix and slice 03's test fix). Every push of `main` came after a full gate on `main`: 16 in all, two of
  which stopped a push (slice 02's touch area, and slice 03's test that depended on prerender timing). The app's code
  changed in 47 files (about 4,900 lines added and 480 removed, tests included).
