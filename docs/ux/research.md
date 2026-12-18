# Travels UX overhaul: competitor and platform research

## 1. How this was done

Date: 18 Dec 2026.

This document merges four research notes written for the overnight UX overhaul of Travels, plus a small number of web searches made while merging them to fill two gaps (Meet people, and onboarding and permissions). All four notes were present:

- R1: trip planners and journals (Wanderlog, TripIt, Polarsteps).
- R2: getting around and glanceable status (Flighty, Citymapper, Google Maps, Apple HIG on Live Activities and sheets).
- R3: money on a trip (Splitwise, Tricount, TravelSpend; Trail Wallet considered and dropped because a 2023 review says the app has come to an end).
- R4: platform guidance and strong PWAs (Apple HIG, Material 3, iOS Home Screen web apps, WCAG 2.2 AA).

Sources are public only: official sites, help centres, App Store listings and their visible reviews, Apple, Google, WebKit, MDN and W3C documentation, trade press, and forum threads. Visible App Store reviews are a small sample (three or four per listing), so complaint lists are indicative, not statistical. No tap counts were measured on a device; any count is an opinion.

Marking: every point carries either [Evidence: url], meaning the source states the fact, or [Opinion], meaning it is our reading of what Travels should do. Where a sentence states a fact and then a recommendation, both marks appear. Quotes are copied from the researchers' notes, which copied them from the cited pages; none are invented.

Gaps that remain: none of the sources documents a competitor's first-run flow in detail, and no dedicated "meet strangers while travelling" product was studied in depth beyond Couchsurfing's help pages.

## 2. What matters most for Travels

1. **Offline is the default, not a download step.** Wanderlog says plans are "automatically stored offline" [Evidence: https://apps.apple.com/us/app/wanderlog/id1476732439]; Splitwise and Tricount both state offline entry with later sync as a headline feature [Evidence: https://apps.apple.com/us/app/splitwise/id458023433] [Evidence: https://tricount.com/expense-tracker-features/offline-expense-tracking]. Travels should cache the current trip (days, stops, bookings, packing, SOS) silently on open. [Opinion]

2. **Unsynced data must be visible, because silent loss is the worst failure in the category.** A Tricount reviewer lost a week of trip data mid-trip and the developer replied it "wasn't uploaded to our servers" [Evidence: https://apps.apple.com/us/app/tricount/id349866256]; Wanderlog has a report of offline edits not being saved [Evidence: https://apps.apple.com/ZA/app/id1476732439]; Polarsteps loses offline drafts on logout [Evidence: https://support.polarsteps.com/hc/en-us/articles/24267722659730-Which-trip-content-data-is-stored]. Polarsteps shows the good version: an "Offline draft" label, automatic sync on a solid connection, and a manual "Sync now" with a success confirmation [Evidence: https://support.polarsteps.com/article/308-i-see-offline-draft-steps-what-does-this-mean]. Travels needs a per-item "saved on this phone, will sync" state and a warning before sign-out when anything is unsynced. [Opinion]

3. **Be honest about iOS limits and data freshness.** Polarsteps says sync on iPhone runs only with the app open and unlocked [Evidence: https://support.polarsteps.com/article/115-does-polarsteps-work-offline]; Google Maps says plainly that offline it has no transit or walking directions and no traffic [Evidence: https://support.google.com/maps/answer/6291838?hl=en]; Citymapper users complain of wrong realtime times [Evidence: https://www.trustpilot.com/review/citymapper.com?page=2]. Every live number in Travels should carry its source and a "last updated" time, and offline countdowns should say they are based on the plan. [Opinion]

4. **Now leads with one row, the most time-critical thing.** Flighty's designers modelled one line per flight on airport boards, which "have had 50 years of figuring out what's important" [Evidence: https://developer.apple.com/news/?id=970ncww4]; TripIt's widget lets a flight override other plans within two hours of departure [Evidence: https://help.tripit.com/en/support/solutions/articles/103000063288-widget-for-iphone-and-ipad]. The top of Now should be one sentence-sized row: next thing, leave-by, status word, freshness. [Opinion]

5. **Leave-by is a countdown with a recovery path.** TripIt computes a leave time from location and traffic, notifies 10 minutes before, then shows an ETA en route [Evidence: https://help.tripit.com/en/support/solutions/articles/103000063349-go-now]; Google Maps lists up to two later departures under each one [Evidence: https://support.google.com/maps/answer/6142130?hl=en]. Under every leave-by time, Travels should show the next fallback so being late has an obvious next step. [Opinion]

6. **Alerts: few, debounced, by type.** Flighty users report "probably 20 per flight" and gate alerts flipping back and forth [Evidence: https://justuseapp.com/en/app/1358823008/flighty-live-flight-tracker/reviews] [Evidence: https://www.australianfrequentflyer.com.au/community/threads/flighty-app.109628/]; Citymapper sends a single "get off" alert that also works offline [Evidence: https://content.citymapper.com/news/823/get-off-alerts]; Apple says to alert only for essential updates and update only when content changes [Evidence: https://developer.apple.com/design/human-interface-guidelines/live-activities.md]. One nudge per leg by default, separate settings for "my trip" and "group members". [Opinion]

7. **"Plans changed" is the screen that must shine.** Flighty: "We really have to shine when things go awry" [Evidence: https://developer.apple.com/news/?id=970ncww4]. Apple suggests a full-screen flow rather than sheets for complex, prolonged tasks [Evidence: https://developer.apple.com/design/human-interface-guidelines/sheets.md]. Re-planning should be a full-screen flow that says what changed, why, and the next option, in that order. [Opinion]

8. **Never put anything between the user and saving a cost.** Splitwise's free tier allows four new expenses a day, per the developer's own store reply [Evidence: https://apps.apple.com/nz/app/splitwise/id458023433], and reviewers resent it and the delay before entry [Evidence: https://apps.apple.com/us/app/splitwise/id458023433]; Tricount markets "No limits. No ads. No fees." against it [Evidence: https://apps.apple.com/us/app/tricount/id349866256]. Travels' keypad-first Costs flow should stay, with amount first and everything else optional. [Opinion]

9. **Undo beats confirm.** Splitwise keeps edit history and lets users restore deleted expenses [Evidence: https://splitwise.uservoice.com/knowledgebase/articles/298437-how-do-i-restore-un-delete-an-expense]; Material 3 places snackbars above the bottom bar and FAB with at most one action [Evidence: https://material.io/components/app-bars-bottom] [Evidence: https://developer.android.com/reference/kotlin/androidx/compose/material3/Snackbar.composable], and action snackbars now stay until dismissed [Evidence: https://docs.flutter.dev/release/breaking-changes/snackbar-with-action-behavior-update]. Instant delete plus a persistent Undo above the tab bar, plus a recently deleted list. [Opinion]

10. **Tabs navigate, they do not act, and nothing important hides in More.** Apple: tab bars are for navigation, stay visible, use single-word labels, never hide or disable an empty tab, and a More tab "makes it harder for people to reach and notice content" [Evidence: https://developer.apple.com/design/human-interface-guidelines/tab-bars.md]. TripIt drew complaints when a redesign hid details behind extra taps and "More" links [Evidence: https://skift.com/2012/10/11/tripit-streamlines-itinerary-design-for-nimble-user-experience]. Keep five tabs, but surface today's booking code and SOS on Now. [Opinion]

11. **Sheets over the map, one at a time, map always reachable.** Google Maps moved to floating sheets that leave a sliver of map visible [Evidence: https://9to5google.com/2025/03/07/google-maps-iphone-sheet-redesign/], yet users complained the redesign shrank the map [Evidence: https://9to5google.com/2025/04/24/google-maps-sheet-redesign-android/]; Apple asks for a medium detent, a grabber, swipe to dismiss and only one sheet at a time [Evidence: https://developer.apple.com/design/human-interface-guidelines/sheets.md]. Peek, half and full heights, primary action in the lower half, one-tap map-only. [Opinion]

12. **Install is a manual two-step on iOS, so ask after value.** iOS has no automatic install prompt; users go Share, then Add to Home Screen [Evidence: https://docs.oracle.com/en/cloud/paas/integration-cloud/visual-developer/guidelines-using-pwa-support.html]; since iOS 26 such sites open as web apps by default [Evidence: https://webkit.org/?p=16993]; Home Screen apps do not share storage with Safari [Evidence: https://bugs.webkit.org/show_bug.cgi?id=181849]. Show a small Safari-only card after the first trip is created, and make sign-in restore anything entered in Safari. [Opinion]

13. **Ask for permissions at the moment of use.** Apple: wait to request permission until people use a feature that needs it, and avoid launch-time requests unless the app cannot function without them [Evidence: https://developer.apple.com/design/human-interface-guidelines/privacy.md]; iOS web push may be requested only after a user gesture in an installed web app [Evidence: https://webkit.org/?p=13878]. Ask for notifications from a button such as "Tell me when it is time to leave", and location from the live map. [Opinion]

14. **Touch, type and contrast for outdoors.** Apple's minimum is 44 x 44 pt [Evidence: https://developer.apple.com/design/tips], Android's 48 x 48 dp [Evidence: https://support.google.com/accessibility/android/answer/7101858], WCAG 2.2 AA's floor 24 x 24 CSS px [Evidence: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html]; iOS Safari zooms into inputs under 16 px [Evidence: https://css-tricks.com/?p=339455]. Adopt 48 px targets, 16 px minimum input text, and AA contrast as a floor rather than a target. [Opinion]

15. **Status colour always paired with a word.** Google Maps gives each transit colour a defined meaning and uses black for "not live" [Evidence: https://support.google.com/maps/answer/6142130?hl=en]. Travels should define four states (on time, tight, late, scheduled only), each with a word and icon, checked in dark mode and in sun. [Opinion]

## 3. By area

### Now

Patterns worth adapting:
- One board-style row for the next item, key information first, detail on tap [Evidence: https://developer.apple.com/news/?id=970ncww4]. [Opinion] that this replaces any card stack at the top of Now.
- Leave-by countdown, a notification shortly before, then an "on the way, arriving at" state [Evidence: https://help.tripit.com/en/support/solutions/articles/103000063349-go-now] [Evidence: https://www.tripit.com/web/blog/news-culture/announcing-go-now-more-new-tripit-features].
- A "heading there" mode that swaps the day overview for the current leg, like pressing go on a route turns Citymapper into a step-by-step assistant [Evidence: https://citymapper.com/i/517/go-your-personal-trip-assistant]; it should exit by itself on arrival. [Opinion]
- At-risk reasons in plain words, as Flighty gives delay predictions "including the reason why" [Evidence: https://apps.apple.com/us/app/id1358823008], for example "closes at 17:00, you arrive 16:40". [Opinion]
- End "you are here" states promptly; Apple says 15 to 30 minutes of summary after an event is usually enough [Evidence: https://developer.apple.com/design/human-interface-guidelines/live-activities.md].
- Animate a changed number rather than reloading the card [Evidence: https://developer.apple.com/design/human-interface-guidelines/live-activities.md].
- Offline countdowns computed from the cached plan, labelled with the last update time, because Flighty designs for the hours a traveller has no data [Evidence: https://developer.apple.com/news/?id=970ncww4]. [Opinion]
- Booking reference two taps from Now, offline, since TripIt stores confirmation numbers and documents offline [Evidence: https://apps.apple.com/us/app/-/id311035142]. [Opinion]
- An evening spend line on Now, borrowed from TravelSpend's daily totals widget [Evidence: https://apps.apple.com/us/app/id1434284824]. [Opinion]

Complaints to avoid: Live Activities lingering after the event [Evidence: https://www.techradar.com/computing/websites-apps/this-app-changed-the-way-i-fly-by-making-it-more-fun-and-less-stressful]; notification floods [Evidence: https://justuseapp.com/en/app/1358823008/flighty-live-flight-tracker/reviews].

Not to copy: TripIt's "Go Now" name, Flighty's board visuals. [Opinion]

### Plan

Patterns worth adapting:
- One list per day mixing places and bookings, with optional times [Evidence: https://apps.apple.com/us/app/wanderlog/id1476732439]. Untimed stops stay an ordered list; only timed stops get leave-by maths. [Opinion]
- Travel time and distance between stops, and a route optimiser [Evidence: https://apps.apple.com/us/app/wanderlog/id1476732439]; "reorder by distance" suits Plans changed. [Opinion]
- Gap verdicts between stops (relaxed, tight, at risk), adapting Flighty's "relaxed or tight" connection rating [Evidence: https://flighty.com/help/flighty-notifications]. [Opinion]
- A per-stop "how to arrive" note, adapting Citymapper's best carriage and best exit details [Evidence: https://apps.apple.com/gb/app/citymapper-your-transport-app/id469463298]. [Opinion]
- Plans changed as a full-screen flow [Evidence: https://developer.apple.com/design/human-interface-guidelines/sheets.md].

Complaints to avoid: TripIt users want to duplicate events and drag and drop, and one merged two vacations by accident [Evidence: https://apps.apple.com/us/app/-/id311035142]; "one scrolling view of plans" is clunky [Evidence: https://uk.trustpilot.com/review/www.tripit.com]; Wanderlog is slow with large itineraries [Evidence: https://kimola.com/reports/wanderlog-app-feedback-report-in-depth-user-insights-app-store-gb-156376]; users still keep a spreadsheet and want plans printable [Evidence: https://apps.apple.com/us/app/wanderlog/id1476732439]. Travels should support duplicate and reorder, never merge without asking, and offer a plain printable day. [Opinion]

Not to copy: Wanderlog's look or premium names. [Opinion]

### Costs

Patterns worth adapting:
- Keypad first; the amount is the one thing always known. Splitwise's form-first flow is slower for someone at a till. [Opinion]
- Offline entry, per-row sync state [Evidence: https://apps.apple.com/us/app/splitwise/id458023433] [Evidence: https://tricount.com/expense-tracker-features/offline-expense-tracking].
- Trip currency plus per-expense currency, a daily rate the user can override and keep [Evidence: https://tricount.com/en/manage-a-tricount-with-many-currencies]. Last-used currency in the trip should beat location, because a TravelSpend reviewer says location-based currency failed on a cruise ship [Evidence: https://apps.apple.com/us/app/id1434284824]. [Opinion]
- A "+" on the keypad, from Tricount's built-in calculator [Evidence: https://apps.apple.com/us/app/tricount/id349866256].
- Spread one cost over several days, so hotel nights keep "today" honest [Evidence: https://apps.apple.com/us/app/id1434284824].
- Today, trip and per-day totals in a single line; search with totals and date filters [Evidence: https://apps.apple.com/us/app/id1434284824].
- Group defaults: everyone equally, changeable per expense [Evidence: https://joingerald.com/learn/life--lifestyle/how-does-splitwise-work]; anyone in the group can edit [Evidence: https://splitwise.uservoice.com/knowledgebase/articles/89944-why-can-other-people-edit-or-delete-expenses-that], so show "edited by". [Opinion]
- iOS input mechanics: inputs at 16 px or more, and a pinned Save that follows `visualViewport`, since window resize does not fire when the keyboard opens [Evidence: https://developer.mozilla.org/docs/Web/API/VisualViewport]. Our own keypad avoids the system keyboard altogether. [Opinion]

Complaints to avoid: daily caps and ads [Evidence: https://www.moneycrashers.com/splitwise-review/]; a limit introduced without notice [Evidence: https://au.trustpilot.com/review/splitwise.com]; no overview or export, and having to open every expense to check it [Evidence: https://apps.apple.com/us/app/tricount/id349866256]; history not moving to a new phone [Evidence: https://apps.apple.com/us/app/id1434284824].

Not to copy: brand colours, "tricount" as a noun, AI quick add branding. [Opinion]

### Places and map

Patterns worth adapting:
- Pins and route lines alongside the list [Evidence: https://apps.apple.com/us/app/wanderlog/id1476732439].
- Three-height sheet over the map with a one-tap map-only state [Evidence: https://9to5google.com/2025/01/21/google-maps-redesign-sheets/] [Evidence: https://9to5google.com/2025/04/24/google-maps-sheet-redesign-android/]. [Opinion] on the exact heights.
- Directions handed off to Apple or Google Maps rather than rebuilt, as TripIt does [Evidence: https://apps.apple.com/us/app/-/id311035142].
- Stamps that hold a photo and one line, adapting Polarsteps "steps" that hold photos and a short story, posted on the spot or saved as a draft [Evidence: https://apps.apple.com/gb/app/id947925763]. [Opinion]
- Offer to save the city for offline when a trip is created, and show its age in days; Google Maps offline areas expire and auto-update [Evidence: https://support.google.com/maps/answer/6291838?hl=en]. [Opinion]

Complaints to avoid: poor map search, photo order changing on upload, distances that cannot be corrected [Evidence: https://apps.apple.com/gb/app/id947925763]; confusing offline expiry [Evidence: https://www.ghacks.net/?p=147069]; battery and privacy worries about always-on location [Evidence: https://www.trustpilot.com/review/polarsteps.com?page=3]. Let users correct anything derived automatically. [Opinion]

Not to copy: Google pin styles and map colours; Polarsteps' always-on tracking as a default. [Opinion]

### More (bookings, packing, guide, SOS, settings)

Patterns worth adapting:
- Bookings from pasted or shared confirmation text, mirroring forwarding in TripIt [Evidence: https://www.tripit.com/uhp/pricing] and Wanderlog [Evidence: https://apps.apple.com/us/app/wanderlog/id1476732439]. [Opinion] that paste should be the default, not mailbox access.
- Documents, PDFs and QR codes kept with the trip and available offline [Evidence: https://apps.apple.com/us/app/-/id311035142].
- Show parsed times for confirmation before saving: TripIt misread a flight as AM versus PM [Evidence: https://apps.apple.com/in/app/id311035142]. [Opinion]
- Whose booking it is, in group trips: TripIt's at-a-glance view lacks passenger names [Evidence: https://apps.apple.com/us/app/-/id311035142].
- Alert settings split by type and by own versus friends' trips [Evidence: https://flighty.com/help/flighty-notifications].
- Keep sensitive detail (booking codes, SOS details) off any glance surface [Evidence: https://developer.apple.com/design/human-interface-guidelines/live-activities.md].

Complaints to avoid: hesitation about granting full email access [Evidence: https://apps.apple.com/us/app/-/id311035142]; excursion reservations with nowhere to live [Evidence: https://apps.apple.com/us/app/wanderlog/id1476732439].

Not to copy: TripIt's airport maps or safety scores; they are bloat for Travels. [Opinion]

### Home and new trip

Patterns worth adapting:
- Seed a trip from bookings: a new trip's empty Plan offers "paste a booking" and "add a place". [Opinion, based on how Wanderlog and TripIt seed trips: https://apps.apple.com/us/app/wanderlog/id1476732439]
- A trip recap after the trip (days, places stamped, distance, total cost), a cheap version of Polarsteps' stats and reel [Evidence: https://apps.apple.com/gb/app/id947925763] and TravelSpend's shareable recap [Evidence: https://apps.apple.com/us/app/id1434284824]. [Opinion]
- Manifest shortcuts do not work on iOS [Evidence: https://caniuse.com/mdn-manifests_webapp_shortcuts], so quick actions such as "Log cost" must be one tap from Now. [Opinion]
- A fast first view from cache, then useful offline content; Trivago found about 3 percent of sessions interrupted by going offline and 67 percent of those returning kept browsing [Evidence: https://web.dev/articles/drive-business-success].

Complaints to avoid: a booking import that silently merged two trips [Evidence: https://apps.apple.com/us/app/-/id311035142].

### Together and Meet

Patterns worth adapting:
- Invite by link with edit or view-only permission and real-time co-editing [Evidence: https://apps.apple.com/us/app/wanderlog/id1476732439].
- Per-trip visibility (everyone, followers, only me) and travel buddies on one trip [Evidence: https://apps.apple.com/gb/app/id947925763].
- Live sharing with people who lack the app, as Flighty does [Evidence: https://developer.apple.com/news/?id=970ncww4]; a read-only web link "arriving around 15:10" fits a PWA. [Opinion]
- Time-boxed location sharing with an obvious stop: Google Maps lets users choose who sees their location and for how long, including "until you turn this off" [Evidence: https://support.google.com/maps/answer/15437054?hl=en], and stopping is under Location sharing, per person [Evidence: https://support.google.com/maps/answer/7326816?hl=en]. Travels should default to a short duration and show who can see you. [Opinion]
- Meet people: Couchsurfing's Hangouts shows others that a member is in the general area, never the exact location, and the member controls when it is active [Evidence: https://support.couchsurfing.org/hc/en-us/articles/50048775643035-Is-Couchsurfing-Safe-Your-Questions-Answered]. It also advises keeping conversations on the platform until meeting in person, so its safety team can help [Evidence: https://support.couchsurfing.org/hc/en-us/articles/50040358124571-Why-Should-I-Use-Couchsurfing-When-Communicating-With-Someone-New]. Travels' Meet should be off by default, approximate area only, with report and block one tap away. [Opinion]
- Group balance line ("you owe / you are owed") on Costs [Evidence: https://apps.apple.com/us/app/splitwise/id458023433].

Complaints to avoid: everyone having to sign up to join a group [Evidence: https://apps.apple.com/us/app/splitwise/id458023433]; community members describing a nearby-people feature as mostly used for dating [Evidence: https://community.couchers.org/t/hangouts-vs-events/60]. Meet should frame activities and group plans, not profiles to browse. [Opinion]

Not to copy: Couchsurfing's or Flighty's social feature names. [Opinion]

### Onboarding and install

Patterns worth adapting:
- Apple: onboarding should ideally be unnecessary; if needed, it should be "fast, fun, and optional", and people want to start using an app immediately [Evidence: https://developer.apple.com/design/human-interface-guidelines/onboarding.md]. The launch screen is not a branding opportunity [Evidence: https://developer.apple.com/design/human-interface-guidelines/launching.md].
- Permissions in context, not at launch [Evidence: https://developer.apple.com/design/human-interface-guidelines/privacy.md].
- Install card in Safari only, never in the installed app; detect standalone, the only display mode iOS supports [Evidence: https://web.dev/learn/pwa/enhancements]. [Opinion]
- State the offline promise once in plain words, as Tricount does [Evidence: https://tricount.com/expense-tracker-features/offline-expense-tracking]. [Opinion]
- Updates: let users choose when to apply a new service worker; avoid `skipWaiting()` mixing versions [Evidence: https://web.dev/learn/pwa/update.md.txt] [Evidence: https://developer.chrome.com/docs/workbox/handling-service-worker-updates]. Never prompt mid-entry on Costs. [Opinion]

Complaints to avoid: Home Screen web app users asked to log in again after about seven days [Evidence: https://bugs.webkit.org/show_bug.cgi?id=237350]; trade press still calls iOS web apps "second class" [Evidence: https://www.forrester.com/blogs/web-push-comes-to-ios-but-web-apps-are-still-second-class/].

Not to copy: a fake native install sheet. A plain card pointing at Safari's real Share button is honest. [Opinion]

### Navigation

- Five tabs is Material's ceiling (three to five destinations) [Evidence: https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns?hl=th]; no sixth tab. [Opinion]
- Tabs navigate; actions live in the view. One floating primary action per screen at most (log cost on Costs, add stop on Plan) [Evidence: https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns?hl=th]. [Opinion] on placement.
- Tab bar visible everywhere except under a modal; empty tabs explain themselves; badges only for critical information such as a changed plan [Evidence: https://developer.apple.com/design/human-interface-guidelines/tab-bars.md].
- Never stack a sheet on a sheet [Evidence: https://developer.apple.com/design/human-interface-guidelines/sheets.md].
- A thin persistent offline strip with last-synced time and a shortcut to what still works, adapting Citymapper's offline bar [Evidence: https://citymapper.com/news/1282/offline-support]. [Opinion]
- Focus must not hide behind the fixed tab bar or pinned buttons (WCAG 2.4.11, AA) [Evidence: https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured.html]; use `scroll-padding-bottom`. [Opinion]

### Design system

- Targets 48 px, spacing 8 px; the icon may be smaller than its target [Evidence: https://support.google.com/accessibility/android/answer/7101858]. Sheet handles get the same target [Evidence: https://super12138.github.io/material-components-android/components/BottomSheet.html].
- Text contrast 4.5:1, non-text 3:1 at AA [Evidence: https://webaim.org/standards/wcag/wcag22]; treat as a floor for outdoor glare. [Opinion]
- Dynamic Type via `font: -apple-system-body` in `@supports` [Evidence: https://webkit.org/?p=3709]; Safari otherwise ignores the system size for `rem` [Evidence: https://bugs.webkit.org/show_bug.cgi?id=260880].
- Safe areas need `viewport-fit=cover` and `env(safe-area-inset-*)` [Evidence: https://developer.mozilla.org/en-US/docs/Web/CSS/env]; bottom bars have reported bugs with translucent status bars [Evidence: https://bugs.webkit.org/show_bug.cgi?id=236445], and `visualViewport.offsetTop` has been reported not to reset after the keyboard closes on iOS 26 [Evidence: https://developer.apple.com/forums/thread/800125]. Test on a device in standalone mode. [Opinion]
- No haptics: `navigator.vibrate` is not implemented in any iOS browser [Evidence: https://caniuse.com/vibration]. Confirm with motion, colour and an `aria-live` message. [Opinion]
- Glance text in heavier weights, tested in dark and light [Evidence: https://developer.apple.com/design/human-interface-guidelines/live-activities.md].
- One row grammar shared by Now and Plan; a four-state status palette with words; respect `prefers-reduced-motion` for map fly-tos and stamp celebrations. [Opinion]

## 4. By product

- **Wanderlog.** Strong on automatic offline plans, mixed place and booking lists, maps with routes, co-editing and in-trip splitting [Evidence: https://apps.apple.com/us/app/wanderlog/id1476732439]. Weak on import accuracy, performance with big trips, offline save reliability and an offline paywall [Evidence: https://trustpilot.com/review/wanderlog.com].
- **TripIt.** The reference for a master itinerary from confirmations and for leave-by with traffic [Evidence: https://help.tripit.com/en/support/solutions/articles/103000063349-go-now]. Its priority rule for glance surfaces transfers [Evidence: https://www.tripit.com/web/blog/news-culture/lock-screen-joins-suite-tripit-widgets-ios]. Weak on parsing, editing (no duplicate, no drag and drop) and hidden detail [Evidence: https://apps.apple.com/us/app/-/id311035142].
- **Polarsteps.** Best model of visible offline state [Evidence: https://support.polarsteps.com/article/308-i-see-offline-draft-steps-what-does-this-mean] and of journal-like stops [Evidence: https://apps.apple.com/gb/app/id947925763]. Weak on tracking gaps, battery and uncorrectable data.
- **Flighty.** One row per item, design for disconnection, predictive alerts with reasons [Evidence: https://developer.apple.com/news/?id=970ncww4]. Weak on notification volume and flapping [Evidence: https://www.flyertalk.com/forum/36624445-post7.html], and paywalled alerts [Evidence: https://www.macstories.net/reviews/flighty-a-pro-level-ios-app-for-frequent-travelers/].
- **Citymapper.** One alert that matters, a focused "go" mode, a visible offline bar [Evidence: https://citymapper.com/news/1282/offline-support]. Weak outside big cities [Evidence: https://community.ricksteves.com/travel-forum/general-europe/favored-app-for-walking-directions] and on realtime accuracy, with advice to double-check the local operator [Evidence: https://medium.com/mashable/why-i-use-this-app-instead-of-google-maps-to-get-around-4b6da57d712e].
- **Google Maps.** Status colours with defined meanings and a "not live" state [Evidence: https://support.google.com/maps/answer/6142130?hl=en]; floating sheets; offline areas; time-boxed location sharing [Evidence: https://support.google.com/maps/answer/15437054?hl=en]. Weak where sheets crowd the map and offline expiry is opaque [Evidence: https://support.google.com/built-in/answer/11013995].
- **Splitwise.** Offline entry, edit history, restore, default equal split, one balance per person [Evidence: https://apps.apple.com/us/app/splitwise/id458023433]. Its daily cap, delay and ads are the category's most resented pattern; offline is not peer to peer [Evidence: https://splitwise.uservoice.com/forums/162446-general/suggestions/6110300-to-let-people-synchronize-without-internet-connect].
- **Tricount.** Offline in one sentence, multi-currency with overridable rates, calculator, emoji tags [Evidence: https://tricount.com/en/manage-a-tricount-with-many-currencies]. Weak on silent data loss, no export and weak search [Evidence: https://apps.apple.com/us/app/tricount/id349866256].
- **TravelSpend.** Spread costs over days, daily totals, search, CSV export, unlimited free logging with paid analysis [Evidence: https://apps.apple.com/us/app/id1434284824]. Weak on phone migration and location-based currency.
- **Trail Wallet.** Dropped as a reference: its developer described a Quick Add screen against a daily budget [Evidence: https://voyagetravelapps.com/announcing-trail-wallet], but a 2023 review says it has ended [Evidence: https://www.thetraveler.org/is-trail-wallet-the-best-travel-budget-app-a-full-review/].
- **Couchsurfing.** Nearby availability shown by general area only, user-controlled, with on-platform messaging advised for safety [Evidence: https://support.couchsurfing.org/hc/en-us/articles/50048775643035-Is-Couchsurfing-Safe-Your-Questions-Answered].
- **Apple HIG.** Tab bars, sheets, Live Activities, onboarding, launching and privacy pages set the structural rules used above [Evidence: https://developer.apple.com/design/human-interface-guidelines/tab-bars.md].
- **Material 3 and Android.** Three to five destinations, one FAB, 48 dp targets, snackbars above bars [Evidence: https://material.io/components/app-bars-bottom].
- **iOS Home Screen web apps and WebKit.** Manual install, standalone only, web push after a gesture with badging [Evidence: https://webkit.org/?p=13878] [Evidence: https://9to5mac.com/2023/02/16/iphone-web-app-new-features-ios-16-4/], separate storage from Safari, keyboard and safe-area quirks [Evidence: https://webkit.org/?p=7929] [Evidence: https://bugs.webkit.org/show_bug.cgi?id=254868] [Evidence: https://bugs.webkit.org/show_bug.cgi?id=230225] [Evidence: https://developer.apple.com/forums/thread/710157].
- **Strong PWAs.** Trivago's offline figures [Evidence: https://web.dev/articles/drive-business-success]; Starbucks' offline ordering and Pinterest's engagement gains are reported in secondary 2017-era summaries [Evidence: https://business.adobe.com/blog/basics/progressive-web-app-examples], so they are direction, not benchmarks. [Opinion]

## 5. Deliberately not copying

- **Branding and names.** No competitor names, logos, colours, icon sets, mascots, typography or feature names as our own: not Go Now, GO, SmartCommute, Connection Assistant, Flighty Friends, Hangouts, steps or tricount. No Liquid Glass imitation or SF Symbols artwork as Travels assets [Evidence: https://developer.apple.com/design/human-interface-guidelines/tab-bars.md]; no Material pill indicator or Roboto, which would feel foreign on iPhone. [Opinion]
- **Paywalls in the core path.** No caps, countdowns, ads or waits before saving a cost [Evidence: https://apps.apple.com/nz/app/splitwise/id458023433], and no paid offline access to the user's own plan [Evidence: https://trustpilot.com/review/wanderlog.com]. Any future monetisation stays on analysis extras, never on logging. [Opinion]
- **Dark patterns.** No limits introduced without notice [Evidence: https://au.trustpilot.com/review/splitwise.com]; no fake install sheet; no notification floods or alerts that continue after being turned off [Evidence: https://justuseapp.com/en/app/1358823008/flighty-live-flight-tracker/reviews]; no forced reload for updates. [Opinion]
- **Privacy overreach.** No mailbox scanning as the default import [Evidence: https://apps.apple.com/us/app/-/id311035142]; no always-on background tracking by default, given battery and privacy complaints [Evidence: https://apps.apple.com/au/app/id947925763]; no exact location in Meet; no permission prompts at launch [Evidence: https://developer.apple.com/design/human-interface-guidelines/privacy.md]; no booking codes on glance surfaces. [Opinion]
- **Feature bloat.** No airport maps, safety scores, printed photo books, video reels, peer-to-peer offline sync or AI quick add in this overhaul. Each would add surface without helping a one-handed, offline user in the moment. [Opinion]
- **Silent behaviour.** No silent local-only storage, no silent merges, no stale numbers shown as live. [Opinion]
- **Things a PWA cannot do honestly.** No promise of background sync, widgets, Live Activities, haptics or iOS home screen shortcuts; design their intent into Now instead. [Opinion, based on https://caniuse.com/vibration and https://caniuse.com/mdn-manifests_webapp_shortcuts]

## 6. Sources

Trip planners and journals
- https://apps.apple.com/us/app/wanderlog/id1476732439
- https://apps.apple.com/ZA/app/id1476732439
- https://kimola.com/reports/wanderlog-app-feedback-report-in-depth-user-insights-app-store-gb-156376
- https://trustpilot.com/review/wanderlog.com
- https://apps.apple.com/us/app/-/id311035142
- https://apps.apple.com/EG/app/id311035142
- https://apps.apple.com/in/app/id311035142
- https://www.tripit.com/uhp/pricing
- https://help.tripit.com/en/support/solutions/articles/103000063349-go-now
- https://www.tripit.com/web/blog/news-culture/announcing-go-now-more-new-tripit-features
- https://help.tripit.com/en/support/solutions/articles/103000063288-widget-for-iphone-and-ipad
- https://www.tripit.com/web/blog/news-culture/lock-screen-joins-suite-tripit-widgets-ios
- https://skift.com/2013/09/18/tripit-iphone-app/amp/
- https://skift.com/2012/10/11/tripit-streamlines-itinerary-design-for-nimble-user-experience
- https://uk.trustpilot.com/review/www.tripit.com
- https://www.polarsteps.com/
- https://apps.apple.com/gb/app/id947925763
- https://apps.apple.com/au/app/id947925763
- https://support.polarsteps.com/article/308-i-see-offline-draft-steps-what-does-this-mean
- https://support.polarsteps.com/article/115-does-polarsteps-work-offline
- https://support.polarsteps.com/hc/en-us/articles/24267722659730-Which-trip-content-data-is-stored
- https://www.trustpilot.com/review/polarsteps.com?page=3

Getting around and status
- https://developer.apple.com/news/?id=970ncww4
- https://apps.apple.com/us/app/id1358823008
- https://flighty.com/help/flighty-notifications
- https://justuseapp.com/en/app/1358823008/flighty-live-flight-tracker/reviews
- https://www.australianfrequentflyer.com.au/community/threads/flighty-app.109628/
- https://www.flyertalk.com/forum/36624445-post7.html
- https://www.macstories.net/reviews/flighty-a-pro-level-ios-app-for-frequent-travelers/
- https://www.techradar.com/computing/websites-apps/this-app-changed-the-way-i-fly-by-making-it-more-fun-and-less-stressful
- https://content.citymapper.com/news/823/get-off-alerts
- https://citymapper.com/i/517/go-your-personal-trip-assistant
- https://citymapper.com/news/1282/offline-support
- https://apps.apple.com/gb/app/citymapper-your-transport-app/id469463298
- https://www.trustpilot.com/review/citymapper.com?page=2
- https://community.ricksteves.com/travel-forum/general-europe/favored-app-for-walking-directions
- https://medium.com/mashable/why-i-use-this-app-instead-of-google-maps-to-get-around-4b6da57d712e
- https://support.google.com/maps/answer/6142130?hl=en
- https://support.google.com/maps/answer/6291838?hl=en
- https://support.google.com/built-in/answer/11013995
- https://www.ghacks.net/?p=147069
- https://9to5google.com/2025/03/07/google-maps-iphone-sheet-redesign/
- https://9to5google.com/2025/01/21/google-maps-redesign-sheets/
- https://9to5google.com/2025/04/24/google-maps-sheet-redesign-android/
- https://support.google.com/maps/answer/15437054?hl=en
- https://support.google.com/maps/answer/7326816?hl=en

Money
- https://apps.apple.com/us/app/splitwise/id458023433
- https://apps.apple.com/nz/app/splitwise/id458023433
- https://apps.apple.com/app/splitwise-bill-splitter/id458023433
- https://splitwise.uservoice.com/forums/162446-general/suggestions/6110300-to-let-people-synchronize-without-internet-connect
- https://splitwise.uservoice.com/knowledgebase/articles/298437-how-do-i-restore-un-delete-an-expense
- https://splitwise.uservoice.com/knowledgebase/articles/89944-why-can-other-people-edit-or-delete-expenses-that
- https://joingerald.com/learn/life--lifestyle/how-does-splitwise-work
- https://www.moneycrashers.com/splitwise-review/
- https://au.trustpilot.com/review/splitwise.com
- https://apps.apple.com/us/app/tricount/id349866256
- https://tricount.com/expense-tracker-features/offline-expense-tracking
- https://tricount.com/en/manage-a-tricount-with-many-currencies
- https://apps.apple.com/us/app/id1434284824
- https://voyagetravelapps.com/announcing-trail-wallet
- https://www.thetraveler.org/is-trail-wallet-the-best-travel-budget-app-a-full-review/

Meeting people
- https://support.couchsurfing.org/hc/en-us/articles/50048775643035-Is-Couchsurfing-Safe-Your-Questions-Answered
- https://support.couchsurfing.org/hc/en-us/articles/50040358124571-Why-Should-I-Use-Couchsurfing-When-Communicating-With-Someone-New
- https://community.couchers.org/t/hangouts-vs-events/60

Apple platform guidance
- https://developer.apple.com/design/human-interface-guidelines/tab-bars.md
- https://developer.apple.com/design/human-interface-guidelines/sheets.md
- https://developer.apple.com/design/human-interface-guidelines/live-activities.md
- https://developer.apple.com/design/human-interface-guidelines/onboarding.md
- https://developer.apple.com/design/human-interface-guidelines/launching.md
- https://developer.apple.com/design/human-interface-guidelines/privacy.md
- https://developer.apple.com/design/tips

Material and Android
- https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns?hl=th
- https://support.google.com/accessibility/android/answer/7101858
- https://super12138.github.io/material-components-android/components/BottomSheet.html
- https://material.io/components/app-bars-bottom
- https://m1.material.io/components/bottom-navigation.html
- https://developer.android.com/reference/kotlin/androidx/compose/material3/Snackbar.composable
- https://docs.flutter.dev/release/breaking-changes/snackbar-with-action-behavior-update

iOS web apps, WebKit and the web platform
- https://webkit.org/?p=3709
- https://dev.to/colingourlay/how-to-support-apple-s-dynamic-text-in-your-web-content-with-css-40c0
- https://bugs.webkit.org/show_bug.cgi?id=260880
- https://docs.oracle.com/en/cloud/paas/integration-cloud/visual-developer/guidelines-using-pwa-support.html
- https://webkit.org/?p=16993
- https://heise.de/-10749652
- https://web.dev/learn/pwa/enhancements
- https://developer.mozilla.org/en-US/docs/Web/CSS/env
- https://webkit.org/?p=7929
- https://bugs.webkit.org/show_bug.cgi?id=236445
- https://bugs.webkit.org/show_bug.cgi?id=254868
- https://weblog.west-wind.com/posts/2023/Apr/17/Preventing-iOS-Textbox-Auto-Zooming-and-ViewPort-Sizing
- https://css-tricks.com/?p=339455
- https://developer.mozilla.org/docs/Web/API/VisualViewport
- https://saricden.substack.com/p/how-to-make-fixed-elements-respect-the-virtual-keyboard-on-ios
- https://bugs.webkit.org/show_bug.cgi?id=230225
- https://developer.apple.com/forums/thread/800125
- https://caniuse.com/vibration
- https://w3c.github.io/vibration/reports/implementation.html
- https://caniuse.com/mdn-manifests_webapp_shortcuts
- https://webkit.org/?p=13878
- https://9to5mac.com/2023/02/16/iphone-web-app-new-features-ios-16-4/
- https://web.dev/learn/pwa/update.md.txt
- https://developer.chrome.com/docs/workbox/handling-service-worker-updates
- https://web.dev/articles/drive-business-success
- https://bugs.webkit.org/show_bug.cgi?id=237350
- https://developer.apple.com/forums/thread/710157
- https://bugs.webkit.org/show_bug.cgi?id=181849
- https://business.adobe.com/blog/basics/progressive-web-app-examples
- https://www.forrester.com/blogs/web-push-comes-to-ios-but-web-apps-are-still-second-class/

Accessibility
- https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
- https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured.html
- https://www.getstark.co/wcag-explained/operable/navigable/focus-not-obscured-minimum/
- https://w3.org/WAI/standards-guidelines/wcag/new-in-22/
- https://webaim.org/standards/wcag/wcag22
