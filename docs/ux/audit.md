# UX audit: seven real tasks on a phone (Phase 1)

Measured on 18 Dec 2026 against the production build of `main` at `ee91398`, before any change of the overhaul. Two
auditors drove the app with Playwright WebKit at 390 x 844 px with touch, signed in with a made-up test account on the
sample Rome trip, its clock set to moments of the trip (Fri 9 Oct 16:40 unless stated). The social tasks used a build
whose "cloud" lives in the browser. Step screenshots (`t1-1.png` and so on) were kept with the run, outside the repo.

Every screen was also photographed at 390 and 320 px, light and dark, in Chromium and WebKit (328 shots, including
loading, offline and error states): no page errors and no sideways scroll anywhere. The unknown-page route never
renders the app's normal page containers, and the loading state is a blank screen until the scripts arrive.

## W1: Phone-first task audit of Now, costs, running late and bookings

Production build on :4200, Rome sample, Seed S, WebKit 390 x 844 touch, outside requests blocked. Scripts in `audit/scripts/`, shots in `audit/shots/`. "y" is a control's centre in CSS px; the top third is y < 281; the tab bar covers y 778 to 844.

Counts are measured; Hesitations mix evidence with judgement, marked as such; fixes are opinion.

---

### Task 1: "What do I do now?"

#### Path
1. Open Now at Fri 16:40 (`t1a-1.png`), 17:10 (`t1b-1.png`), Sat 08:05 (`t1c-1.png`, `t1c-full.png`), and a real gap, Fri 21:20 (`t1d-1.png`, `t1d-full.png`).
2. Act: Done (`t1a-4-done.png`), Skip (`t1a-3-skip.png`), "..." (`t1a-2-dots.png`); same for `t1b-*`, `t1c-*`, `t1d-*`.

#### Counts (measured)
| | 16:40 | 17:10 | Sat 08:05 | 21:20 |
|---|---|---|---|---|
| Taps to be able to act | 0 | 0 | 0 | 0 for Skip; no Directions in the hero |
| Scrolls to read "next" | 0 | 0 | 1 (Next card 738 to 836, under the tab bar) | n/a |
| Words from top to end of Next card | 70 | 69 | 87 | 49 (no Next card) |
| Hero starts at | y 265 | 265 | 302 | 265 |
| Done / Go / Skip / ... row | y 559 | 559 | 678 | Skip and ... only, y 559 |
| Time left in current stop | "35 min left", 13 px | "5 min left", 13 px | "10 min left", 13 px | "Leave by 21:30 · in 10 min", 20 px |
| Next "Leave by" line | 13.5 px grey, y 688 | 13.5 px red, y 688 | 13.5 px, y 808 (covered) | n/a |

- Header, date, clock, Sunset strip and money row fill 265 px (31%) above the hero.
- Done and Skip act with no confirmation; an Undo toast lasts 5.2 s. After Done the hero becomes "Free time · Until 17:05, then Pantheon" with a big Directions button (`t1a-4-done.png`).
- Reading time (estimate at 240 wpm): about 17 s for all 70 words, about 5 s for the 20 that matter (title, time left, next, leave-by).

#### Hesitations
1. **17:10 gives two different instructions.** The hero says "5 min left" on the walk. The Next card says "Leave now · 5 min late" in red (`t1b-1.png`). Which one do I obey?
2. **At 08:05 the "next" is hidden.** A 3-line Metro C trivia tip pushes the action row to y 678, so the Next card's leave-by line (y 808) sits under the tab bar (`t1c-1.png`).
3. **21:20 "Time to go" has nowhere to go.** The hero says "Head to Rome's Ultimate Party pub crawl, Leave by 21:30" but shows only two icon buttons, Skip and "..." (`t1d-1.png`). The meeting point ("The Highlander Pub, Vicolo di S. Biagio 9") is only inside the "..." sheet, with no directions link next to it. In that sheet the option title "Pub crawl" is overlapped by its "Fastest way to make friends" badge (`t1d-2-dots.png`). A "Late night: Take me home" card sits right under the hero before the night has started, and the "Did you do these? 5 not marked" card is further down (`t1d-full.png`).
4. **Skip and "..." are icons only.** Their only text label is a hover tooltip. "..." opens a long sheet (status, costs, directions, rating, 11 tags, notes, photos) closed at y 76 (`t1a-2-dots.png`).
5. **The most important numbers are the smallest.** "35 min left" is 13 px white on art, leave-by 13.5 px grey, while the clock the status bar already shows is the largest text (`t1a-1.png`).

#### What a phone-first fix would change (ranked)
1. One instruction line in the hero: "Walk on, leave for Pantheon at 17:05", turning into "Leave now for Pantheon". The hero and the Next card should never disagree.
2. Shrink the top 265 px. Merge the clock, sunset and money into one line, so the hero and Next card always fit above the tab bar, banner or no banner.
3. Show the time left and the leave-by at 17 px or larger, with the stop title. Move trivia tips into the sheet.
4. Label Skip in words ("Skip") and rename "..." to "Details".
5. For choice stops with no place, give the hero a "Meeting point" or Directions button taken from the chosen option. Show "Take me home" only after the last stop.

---

### Task 2: "Add a cost one-handed" (12.50 coffee, Food)

#### Path
A. From Now: `t2a-1-now.png` → tap **Add** in the money row → cost sheet `t2a-2-sheet.png` → keypad 1, 2, ".", 5, 0 → `t2a-3-typed.png` → tap **Food**, which saves and closes → `t2a-4-saved.png` ("Added €12.50 · Food · Undo"; the money row goes from €37.00 to €49.50).
B. From a stop's sheet: "..." on the hero → `t2b-1-stopsheet.png` → **Add a cost** → `t2b-2-pad.png` (a second sheet over the first) → keypad → **Food** → back in the stop sheet with the cost listed (`t2b-4-saved.png`) → close (×).
C. From a food stop (Dinner at Armando): scroll Later today → tap the row → Add a cost → keypad → Food (`t2c-1` to `t2c-4`).
D. Offline: path A works, with the same toast (`off-2-cost.png`).

#### Counts (measured)
- A: **7 taps** (Add, 5 keys, Food). 0 system keyboard fields, 0 scrolls. Add is at y 218, in the top third. Keys are 116 x 44, at y 520 to 667. Categories are 116 x 46, at y 748 and 799. The "Counts for" select and the Note input are 16 px, so iOS will not zoom.
- B: **9 taps** (..., Add a cost at y 438, 5 keys, Food, close × at y 76). 0 scrolls.
- C: 1 scroll (to scrollY 770), then 9 taps. The pad offers €30 and €45 quick picks (drawn at 45 x 30).

#### Hesitations
1. **Add is at the top of the screen** (y 218). Everything after it is in the thumb zone. One-handed, the first tap is the hard one.
2. **From the hero's sheet, the coffee is filed against the walk.** The pad shows "For: Ponte Sant'Angelo → Via dei Coronari ..." and rings **Transport** in gold (`t2b-2-pad.png`). The saved cost reads "Food · at Ponte Sant'Angelo → ..." (`t2b-4-saved.png`). A first-time user will wonder whether to remove the link with the small × (drawn 23 x 30).
3. **The stacked sheets need an extra close.** After saving, the stop sheet is still open, and its × is at y 76.
4. Good: no system keyboard, the category tap saves, Undo offered. The best flow of the four (opinion).

#### What a phone-first fix would change (ranked)
1. Put a thumb-reachable "+ Cost" on Now (a floating button above the tab bar, or in the hero row).
2. Do not suggest a category or a "For" link from a walk or metro stop. Ring only categories that match the stop's kind.
3. After saving from a stop sheet, close both sheets, or say "Saved" and offer "Done".
4. Offer quick picks of recent amounts (for example the last €2.50 coffee) on the main pad.

---

### Task 3: "I am running late" (40 minutes, then undo)

#### Path
1. Now at 16:40: the "Plans changed?" card is cut off by the tab bar (`t1a-1.png`). Scroll (`t3-1-scrolled.png`).
2. Tap **Plans changed?** → sheet with 4 cards (`t3-2-sheet.png`).
3. Tap **Running late** (y 566) → "How late?" with 15 min / 30 / 45 / 1 h / 1 h 30, and a preview list (`t3-3-late.png`).
4. Tap **45**, the nearest to 40 (`t3-4-45.png`).
5. Scroll inside the sheet → **Move 7 stops** (`t3-5-applyvisible.png`) → tap. The sheet closes. Toast: "Moved 7 stops by 45 min · Undo" (`t3-6-applied.png`, `t3-7-top-after.png`, `t3-8-later-after.png`).
6. Tap **Undo** in the toast → the times are back (`t3-9-undone.png`).

#### Counts (measured)
- **5 taps** (Plans changed, Running late, 45, Move 7 stops, Undo) and **2 scrolls**.
- Plans changed card: top at y 749. Only 29 of its 72 px are above the tab bar. At its centre (y 785), `elementFromPoint` returns the **Places** tab.
- Move 7 stops starts at y 930, below the sheet's fold (content 899 px, window 757 px). After a scroll it is at y 788.
- Undo is drawn 50 x 31 at y 738 and lasts about 5.2 s. In the code, the toast is the only undo for a shift (`PlansChangedSheet.vue`, applyLate). The only other way back is Trip settings, "Put the plan back to the original", which also discards every other edit.

#### Hesitations
1. **There is no 40.** The options are fixed (15/30/45/60/90) with no custom entry, so the user has to round.
2. **After the shift, Now says "Free time".** The hero reads "Free time · Until 17:15, then Ponte Sant'Angelo ... · Starts in 35 min" (`t3-7-top-after.png`). That is the walk the user is already on, and the user is late, not free. Pantheon "Stays: booked" at 17:15, so it now overlaps the walk. Later today lists Pantheon first (`t3-8-later-after.png`).
3. **The sunset stop moves past sunset.** "Top of the Spanish Steps for sunset (18:38)" moves to 19:05. The only warning shown is an overlap with dinner (`t3-4-45.png`).
4. **The undo window is short.** Undo lasts 5 s and is easy to miss while walking.
5. The entry point is "Plans changed?" with the subtitle "Running late, starting later or a cancelled flight". Clear words, but below the fold.

#### What a phone-first fix would change (ranked)
1. Put a "Running late?" button on the Next card when the leave-by time is near or past, with a one-tap preset ("+ how late you are now", here 5 min) and a stepper of ±5 min.
2. Make the shift keep the current stop "now". Shift only what has not started, and flag time-bound stops ("sunset", "booked") that lose their point.
3. Keep a lasting "Times moved +45 min · Put back" chip on Now and Plan for the rest of the day.
4. Pin the apply button to the bottom of the sheet so it never needs a scroll.

---

### Task 4: "Find my booking" (hostel, Vatican ticket)

#### Path
1. Now → tap **More** tab (`t4on-1-now.png`, `t4on-2-more.png`).
2. "Bookings" row at y 796 is under the tab bar → scroll → tap.
3. Bookings page, titled "BEFORE YOU GO" on trip day 2. "Do now 15" pre-trip to-dos come first (`t4on-3-bookings.png`).
4. Scroll to the "Done" group → tap the hostel row → it expands in place (`t4on-4-hostel-row.png`, `t4on-5-hostel-sheet.png`).
5. Tap the Vatican row → it expands (`t4on-6-vatican-sheet.png`).
6. Alternative: Plan → Vatican Museums stop sheet, which has a "Booked" chip and a "Tickets" link (`t4p-1-plan.png`, `t4p-2-vatican-stop.png`).
7. Offline with the app open (`t4off-*`) and an offline cold start with the service worker (`t4cold-0-coldstart.png`, which shows an "Offline" pill). The path is identical.

#### Counts (measured)
- **5 taps, 6 scrolls** (1 on More, 5 on Bookings) online and offline. The page is 4879 px tall, and the hostel row is at page y 3411.
- Found: hostel "check-in Thu 8 Oct, check-out Mon 12 Oct (4 nights) · dorm ~€35–70/night" plus advice ("Book from the 8th ..."); Vatican "Fri 9 Oct, 08:00 · €25 · Official site only · tickets.museivaticani.va".
- There is no booking reference, name on the booking, address, QR code or attachment. The `Booking` type (`shared/types/trip.ts`, line 148) has fields only for title, detail, cost and links. The stop sheet's "Tickets" opens https://tickets.museivaticani.va/, an outside site.
- Done items are drawn in grey (rgb 97,104,110) against rgb 28,32,36 for to-dos. The confirmed bookings are the least prominent items on the page.

#### Hesitations
1. **"Bookings" is a pre-trip to-do list, not a wallet.** Mid-trip it opens with 15 "Do now" and overdue tasks above what you booked.
2. **Nothing can be shown at a desk.** The ticket is on an outside site, which fails exactly when signal is poor. The hostel address is somewhere else entirely: More → "Staying at", "Castro Pretorio (example area)".
3. Bookings is hidden twice: under More, then under the tab bar.
4. The done checkboxes are 24 x 24. A slip while scrolling unticks a booking.
5. Offline is a strength: the app and all its text work on a cold start.

#### What a phone-first fix would change (ranked)
1. Add a "Tickets & bookings" wallet: reference, name, address, time, and a saved ticket image or PDF kept offline. Show it full screen at high brightness.
2. On Now, put "Show ticket" on any stop marked Booked (Vatican, Colosseum at 08:05). Put "Show booking" on the hostel and Take me home cards.
3. During the trip, sort Bookings with booked items first and the pre-trip to-dos collapsed.
4. Promote Bookings out of More, or make it searchable from Now.

---

### Cross-cutting observations

**Measured**
- **The tab bar hides key content.** It covers y 778 to 844 (66 px). The cards it covers are Plans changed (`t1a-1.png`), the Next card at 08:05 (`t1c-1.png`) and the Bookings row on More (`t4on-2-more.png`). Each costs an extra scroll.
- **Now spends its top third on status.** The clock, Preview, Sunset strip and money row take 31% of the screen before the hero.
- **Undo depends on one short toast.** Done, Skip, adding a cost and shifting the day all act without confirmation. That makes them fast, which is good. Their only undo is a 5.2 s toast, and for the day shift nothing else brings the times back.
- **Thumb reach** is good for Done and Go (y 559 or 678) and the keypad (y 520 to 799), poor for Add cost (y 218), Preview (y 104) and sheet close buttons (y 76).
- **No input zooms iOS.** Every input checked is 16 px. The cost flow types nothing on the system keyboard.
- **Offline is solid.** A cold start from the service worker, costs, the plan and bookings all work offline (`t4cold-0-coldstart.png`, `off-2-cost.png`). Go, Directions and Tickets open outside sites.

**Opinion**
- Now answers "what is happening" well. It answers "what should I do next and by when" less well: the leave-by line is small, grey and sometimes off screen, and it can disagree with the hero.
- Pre-trip content (to-dos, trivia, budget) still gets in the way during the trip.
- The best patterns, the in-app keypad and act-then-undo, should be the model for the rest.

## W2: change tomorrow's plan, invite a friend, install on iPhone (tasks 5 to 7)

Method: Playwright WebKit, 390 x 844, touch, clock at Fri 9 Oct 2026 16:40 Rome, Seed S, other hosts blocked. A "scroll" is counted when the next control was off screen before the tap; y is its centre when tapped (top third: y < 281). Scripts and step logs: `audit/scripts/`; screenshots: `audit/shots/`. "Measured" is what the run recorded; "Opinion" is judgement. Not measurable here: the iOS keyboard, the time wheel, a real Home Screen launch.

### Task 5: Change tomorrow's plan (Saturday, from Fri 16:40)

#### Path
1. Now, tap the Plan tab (y 815). `t5-1`, `t5-2`
2. Tap the Sat 10 day card (y 224). `t5-3`
3. Move a time: scroll the timeline, tap "Lunch in Monti" (it was at y 1207). The stop sheet opens. `t5-4`
4. Scroll the sheet to "Edit stop" (it was at y 1455; the sheet holds 1483 px of content in 820 px). `t5-5`
5. Starts 13:15 to 13:45, Save (y 810). You land back on the stop sheet, scrolled to its bottom; close it with the X (y 76). `t5-6`, `t5-7`, `t5-8`
6. Remove: tap "Capitoline Hill" row, scroll the sheet, Edit stop, Delete (y 810), accept the browser's native confirm "Delete ... from your plan?". Toast "Stop deleted", no Undo. `t5-9`, `t5-10`, `t5-11`
7. Add a cafe: scroll to "Add a stop to Saturday" (it was at y 1133 on a 2704 px page), type the title, set Starts 16:15 (default was 10:00), tap Type: Food (y 506), paste "41.8981, 12.4755" and tap Use (y 431), tap Add stop (y 810). `t5-12` to `t5-16`
8. The cafe sits at 16:15 inside "Siesta 14:30 to 17:15" with no warning. `t5-17`
9. Pick an option: tap "Pick your afternoon" (y 361), tap "Largo Argentina + Ghetto" (card 358 x 78, y 674). The sheet title changes in place. `t5-18`, `t5-19`
10. Offline: edit "Via dei Fori", Starts 19:15 to 19:30: Save turns grey and a red line "The end is before the start." appears at y 445. Set Ends 19:50, Save: toast "Stop updated", same as online. `t5-20`, `t5-21`, `t5-22`

#### Counts (measured)
- Whole task: 20 taps, 6 fields typed, 7 scrolls (plus one native confirm). On iOS each time field adds wheel turns that the script cannot count.
- Move one time: 6 taps (Plan, Sat, row, Edit stop, Save, close X), 1 field, 2 scrolls.
- Remove one stop: 4 taps (row, Edit stop, Delete, confirm OK), 1 scroll.
- Add the cafe: 6 taps, 3 fields (What, Starts, paste), 2 scrolls.
- Pick an option: 2 taps, 0 scrolls.
- Fields: all 16 px (no iOS zoom). What: text, no enterkeyhint. Starts/Ends: `type=time` (iOS wheel; en-US WebKit showed "01:15 PM" where the app writes 13:15, `t5-5`). Paste and Cost: text, no inputmode.
- Positions: Plan tab y 815, Sat card y 224, Edit stop y 792 after scrolling (107 x 36), editor footer y 810 (44 high), sheet close X y 76 (36 x 36).

#### Hesitations
- Edit is hidden at the end of a long sheet. Measured: "Edit stop" sits below costs, tips, directions, rating, 11 chips, notes and photos (`t5-8`); all 4 edits needed a sheet scroll. Opinion: a first-time user looks near the title.
- Changing a start does not move the end. Measured: Lunch 13:15 to 14:30 became 13:45 to 14:30, silently 30 minutes shorter (`t5-17`). Via dei Fori: moving the start to its end disabled Save, with the reason 365 px above the button in a 16 px line (`t5-21`).
- No conflict check. Measured: the new cafe at 16:15 overlaps the Siesta block by an hour; nothing says so (`t5-17`).
- Delete is two levels deep and uses `confirm()`. Measured: row, Edit stop, Delete, native dialog; the toast has no Undo (`t5-11`), while a tick and a cost both offer Undo (`t7-6`, `t7-8`).
- After saving you do not see the result. Measured: Save returns to the stop sheet scrolled to the bottom (`t5-8`); Add stop leaves the page at the Add button while the new row is at y -215, off screen (`t5-16`).
- Offline looks identical. Measured: "Stop updated" offline, with only the small header chip saying Offline (`t5-22`).
- Works well: the choice cards (2 taps, no scroll, large targets, the title updates in place) and the sticky editor footer at y 810.

#### What a phone-first fix would change (ranked)
1. Put "Edit" next to the title at the top of the stop sheet, or open the editor from a long-press on the timeline row; give it 44 px.
2. Keep the duration when the start moves (shift the end), and show an inline "Overlaps Siesta (14:30 to 17:15)" with a "Shift later stops" option.
3. Delete at once with an Undo toast, like ticks and costs, instead of `confirm()`.
4. After Save or Add, close to the plan and scroll to and highlight the changed row.
5. When offline, say "Saved on this phone. It syncs when you're online."

### Task 6: Invite a friend (social build, 4201)

#### Path
1. Now, tap the header person-plus icon (aria-label "Plan with friends", y 29). The "Together" page opens. `t6-1`, `t6-2`
2. Tap "Invite people" (y 423). The sheet opens with "Can edit" preselected (y 587). `t6-3`
3. Tap "Create the invite link" (y 796). Toast "Rome is a group trip now"; the link appears with Copy, Share... and QR code (all y 600, 36 px high). `t6-4`
4. Copy (toast "Link copied"), then QR code: a 200 px QR in the sheet. `t6-5`
5. Ali joins (played with `joinGroup`). The sheet does not change; only a second 24 px avatar appears in the header; the chat stays empty. `t6-6`, `t6-7`
6. Friends: back arrow (y 29) to Home, Friends icon (y 42, one of 6 icon-only buttons). Friends opens on the Feed tab. `t6-8`, `t6-9`
7. Tap "Add friends" (top right, y 34): Friends tab with the Add friends card. `t6-10`
8. Show my QR (y 364): the QR pushes the handle field down to y 821. `t6-11`
9. Type "can.yildiz", Find (y 822); the result is below the fold; scroll, Add friend (36 px high). Toast "Request sent to Can" covers the field. `t6-12`, `t6-13`, `t6-14`
10. Can accepts (played): the result row changes live to "You're friends.", no toast; the Friends tab lists Can. `t6-15`, `t6-16`
11. Offline: the invite sheet says "You're offline. The group catches up when you're back." and greys "Create the invite link". `t6b-2`

#### Counts (measured)
- Trip invite to a shareable link or QR: 4 taps, 0 fields, 0 scrolls. First control at y 29.
- Friend request by handle: 6 taps (back, Friends, Add friends, field, Find, Add friend), 1 field, 2 scrolls. Showing the QR instead: 4 taps, 0 scrolls.
- Handle field: text, 16 px, enterkeyhint search, autocapitalize none. Good.
- Top-third controls: person-plus y 29, back y 29, Friends y 42, Add friends y 34. Lower duplicates exist (Feed empty state, Home card at y 682).

#### Hesitations
- One feature, five names. Measured labels: "Plan with friends" (icon), "Together" (page), "Invite people" (button and sheet), "Plan it together" (share sheet), "Can edit" (role). Opinion: a newcomer cannot tell that these are the same thing.
- Making the link changes the trip type ("This makes Rome a group trip", `t6-3`). Opinion: clear, but an unexpected decision.
- Small share buttons. Measured: Copy, Share..., QR code and Add friend are 36 px high.
- Awkward copy. Measured: "Anyone with the link can join as Can edit until you reset it." (`t6-5`).
- No sign that the invite worked. Measured: after Ali joined, nothing in the sheet, no toast, no chat line (`t6-6`, `t6-7`).
- Friends is hidden. Measured: one of 6 icon-only buttons at y 42 (Home, Notes, Theme, Friends, Account, Settings).
- Find needs scrolling once the QR is open: the field at y 821 and the result below 844 (`t6-12`, `t6-13`). Opinion: with the iOS keyboard up, both are hidden.
- The fast path comes too late. Measured: the invite sheet's "Send to friends" list was empty on the first visit (`t6-5`). The one-tap invite only exists after the Friends task.

#### What a phone-first fix would change (ranked)
1. One name ("Invite"), and a labelled button low on the Now or Plan screen. The sheet opens with Share... as a full-width 48 px primary and the QR one tap away.
2. Confirm the outcome live: "Ali joined as an editor" in the sheet, in a toast and as a chat line.
3. Friends: label the home icons, or move Friends into the reachable body. Put Find above Share/QR so the field stays above the keyboard, and submit with the search key.
4. Rewrite the role line: "Anyone with this link can change the plan until you reset it."
5. Offline: show the QR of an existing link, so two people with no signal can still connect (not tested here).

### Task 7: Install on iPhone

#### Path
1. Signed out: landing, 3714 px tall. No text mentions Home Screen or install; `$pwa.showInstallPrompt` is false in WebKit. `t7-1`, `t7-landing-full`
2. Signed in: Home has no install text either (`t7-2`). Settings icon (y 42), then scroll to the last card "Use it like an app" at document y 1148 of 1332: "Share -> Add to Home Screen on iPhone". `t7-3`, `t7-4`
3. Offline: Now shows an "Offline" chip (y 29, 80 x 26) `t7-5`; tick a stop on Plan (1 scroll, target 38 x 38): "Done: St Peter's Basilica ... Stamped, Undo" `t7-6`; Costs: keys 1, 2, Food (4 taps, in-app keypad, no system keyboard): "Added €12.00 · Food, Undo" `t7-8`; back online: nothing `t7-9`.

#### Counts (measured)
- Install guidance signed out: none exists. Signed in: 1 tap (y 42) and 1 long scroll.
- Offline tick: 2 taps, 1 scroll. Offline cost: 4 taps, 0 fields, 0 scrolls.

### What the build offers (measured from files)
- Manifest: name "Travels: trip companion", short_name "Travels", display standalone, start_url and scope "/", theme #8A1538, background #F2F3F0, icons 192, 512 and 512 maskable. No shortcuts, screenshots, id or orientation.
- Head: `viewport-fit=cover`; apple-touch-icon 180 x 180 PNG, opaque; status bar `black-translucent`; no `apple-mobile-web-app-title` (the title is "Travels: your trip, live" signed out, "Travels" signed in); no startup images.
- Safe areas: `--safe-t` and `--safe-b` from `env(safe-area-inset-*)`, used in 25 rules (tab bar, sheets, toasts, page tops). Left and right insets are not used (landscape only).
- Updates: `registerType: 'autoUpdate'`, skipWaiting and clientsClaim in `sw.js`, and no `onNeedReload`, so an update runs `window.location.reload()` (`_nuxt/DK32qGlD.js`). The only `$pwa` use is "Install the app" (`pages/index.vue:261`), which iOS never shows. CostPad and StopEditor keep no drafts.

#### Hesitations
- Installing is how the app is meant to be used, yet the landing, sign-in and Home never say so on iPhone; the guidance sits last in Settings (`t7-4`).
- Status bar contrast. Measured: black-translucent draws iOS's white clock and battery over the page; the top of Home is rgb(242, 243, 240) and the trip header is the same grey at 95% opacity. Opinion: in light mode the status bar is close to invisible, worse in sunlight. The landing's burgundy top is fine.
- Reload under the user. From the code: a deploy activates the new worker and reloads the page with no prompt. Opinion: on a Home Screen launch the update check runs at once, so typing a cost in the first seconds can be wiped.
- Offline feedback is generic. Measured: the tick and cost toasts read the same offline and online; the chip's explanation "Your plan, map pins and notes still work offline" is a `title` tooltip, which needs hover. The only "sync when you're back online" sentence is in `AccountCard.vue:32`, on Home and Settings. (The test account has no cloud, so real sync states were not exercised.)

#### What a phone-first fix would change (ranked)
1. An iOS install card (iPhone, Safari, not standalone): three steps with the Share icon, shown after sign-in and on Home until dismissed.
2. Status bar style `default`, or a dark header strip under it in standalone mode.
3. Updates: `registerType: 'prompt'`, or `onNeedReload` that waits until no sheet or input is open, then "Updated" on the next launch; save cost and editor drafts.
4. Offline toasts: "Saved on this phone, syncs later", a tappable Offline chip, and "All synced" on reconnect.
5. Add `apple-mobile-web-app-title` "Travels", plus manifest `id` and shortcuts (Now, Add a cost) for Android.

### Cross-cutting observations

- Entry points sit high: header controls at y 29 to 42 in every task, sheet close at y 76. Bottom placement works where it exists (tab bar y 815, sheet footers y 810).
- Actions sit at the end of long sheets: the stop sheet is 1483 px and Edit stop was always below the fold.
- Secondary buttons are often 36 px (Edit stop, Copy, Share..., QR code, Add friend, close X; tick 38 px).
- Feedback reads the same offline and online; Undo is inconsistent (ticks and costs yes, deleting a stop no). Hover-only text and icon-only rows add guessing.
- Good: every text field is 16 px (no zoom), the cost keypad skips the system keyboard, choice cards and category tiles are large, and the social sheets explain offline states (`t6b-2`).
