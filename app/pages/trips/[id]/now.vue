<script setup lang="ts">
import { useOnline, useResizeObserver, useWakeLock } from '@vueuse/core'
import { costToCents } from '#shared/utils/costs'
import { liveGuide } from '#shared/utils/guide'
import { directionsUrl, fmtDistance, type LatLng } from '#shared/utils/geo'
import { placeStampDate } from '#shared/utils/places'
import { dayTally, type ResolvedStop } from '#shared/utils/plan'
import { gettingBackShows } from '~/components/HomeCard.vue'
import { deviceTimeZone, fmtClock, fmtCountdown, fmtDuration, parseClock, zoned, zonedToDate, zoneGap } from '#shared/utils/time'

const v = useTripView()
const route = useRoute()
const geo = useGeo()
const sheet = useQueryState('stop')
const editor = useQueryState('edit')
const actions = useTripActions()
const costSheet = useCostSheet()
const trip = v.trip
const m = v.moment
const previewOpen = ref(false)
const follow = ref(true)
const wake = useWakeLock()
const alertsCtl = useAlertSettings()

// ?at=2026-10-09T10:30 opens a preview of that moment (trip time).
onMounted(() => {
  const at = route.query.at
  const t = trip.value
  if (typeof at === 'string' && t) {
    const [d, hm] = at.split('T')
    const mins = hm ? parseClock(hm) : null
    if (d && mins !== null) v.clock.previewAt(zonedToDate(d, mins < 300 ? mins + 1440 : mins, t.timezone))
  }
})

const today = v.today
const day = computed(() => today.value?.view.day)
const minutes = computed(() => m.value?.minutes ?? 0)
const you = computed<LatLng | null>(() => (geo.fix.value ? { lat: geo.fix.value.lat, lng: geo.fix.value.lng } : null))
const gmaps = useGoogleMaps()
// Real walking and transit times from Google (not while previewing another moment).
const travel = computed(() => (trip.value && day.value && !v.clock.previewing.value ? gmaps.lookupFor(trip.value.timezone, day.value.date) : undefined))
const guide = computed(() =>
  today.value ? liveGuide(today.value.stops, today.value.states, minutes.value, { you: you.value, home: trip.value?.home, travel: travel.value }) : null,
)
const focus = computed(() => guide.value?.focus)
const next = computed(() => guide.value?.next)
const tally = computed(() => (today.value ? dayTally(today.value) : null))
const tod = computed(() => todFor(minutes.value))

const clockText = computed(() => (m.value ? fmtClock(m.value.local.minutes) : ''))
const gap = computed(() => (trip.value ? zoneGap(v.clock.now.value, trip.value.timezone, deviceTimeZone()) : 0))
const phoneTime = computed(() => {
  if (!gap.value) return ''
  const z = zoned(v.clock.now.value, deviceTimeZone())
  return fmtClock(z.minutes)
})
const tripCity = computed(() => trip.value?.destination ?? '')

function mapsMode(leg?: { meters: number, est: { mode: string } }) {
  if (!leg) return 'walking'
  return leg.est.mode === 'transit' || leg.meters > 2800 ? 'transit' : 'walking'
}
function directionsTo(s: ResolvedStop) {
  const g = guide.value
  return directionsUrl(s.place!, mapsMode(s === g?.focus ? (g?.focusLeg ?? g?.leg) : g?.leg), you.value)
}

// Every tick goes through markStop(): the same toast (stamps, "Log €7", Undo) as on every other screen.
// A marked stop leaves its list (or the hero moves on) and the next one takes its place under your finger: the
// second tap of a double tap is ignored, so it can't mark that one too.
const tapOk = tapGuard()
function mark(s: ResolvedStop, status: 'done' | 'skipped' | null, e?: Event) {
  if (tapOk(e)) actions.markStop(s, status)
}
function toggleDone(s: ResolvedStop, e?: Event) {
  mark(s, today.value?.states[s.id] === 'done' ? null : 'done', e)
}
/** Get ready: a ticked booking leaves the list, so a double tap must not tick the next one too. */
function guardBox(e: MouseEvent) {
  if (!tapOk(e)) e.preventDefault()
}

// ---------- money row (during the trip) ----------
const todayMoney = computed(() => {
  const c = v.todayCosts.value
  const t = trip.value
  if (!c || !t) return null
  const spent = costToCents(c.spent)
  const plan = costToCents(c.planned)
  return {
    spent: moneyExact(spent / 100, t.currency),
    left: plan > 0 && spent <= plan ? moneyExact((plan - spent) / 100, t.currency) : '',
    over: plan > 0 && spent > plan ? moneyExact((spent - plan) / 100, t.currency) : '',
    home: spent > 0 ? moneyHome(spent / 100, t) : '',
  }
})
/**
 * Opens the cost sheet for today. Its pad links the cost to the sight, food or night stop on now ("At …", as on
 * Costs), and only a cost of that stop's own kind, since the plan's now is a guess of where you are.
 */
function addCost() {
  costSheet.open({ dayId: day.value?.id })
}

// ---------- stamps ----------
/** Stamps from stops of today's plan, and places stamped by hand today (05:00 rule). */
const stampsToday = computed(() => {
  const t = today.value
  const tr = trip.value
  const date = m.value?.dayDate
  if (!t || !tr || !date) return 0
  const ids = new Set(t.stops.map(s => s.id))
  let n = 0
  for (const info of v.stamps.value.values()) {
    if (info.via === 'stop' ? !!info.stopId && ids.has(info.stopId) : placeStampDate(tr, info) === date) n++
  }
  return n
})
const stampCount = (n: number) => `${n} stamp${n === 1 ? '' : 's'}`

// ---------- getting back (late at night) ----------
/**
 * During the trip, not on its last day, from 21:00 until 05:00 on the trip's clock (it runs past 24:00 until
 * the day rolls over), when the day is done, a night stop is on now, or the next stop is one.
 */
const lateNight = computed(() => {
  const mm = m.value
  const t = trip.value
  const g = guide.value
  if (!mm || !t || !g || mm.phase !== 'during' || mm.dayIndex < 0 || mm.dayIndex >= t.days.length - 1) return false
  if (mm.minutes < 21 * 60) return false
  return g.mode === 'done' || g.mode === 'empty' || g.current?.kind === 'night' || g.next?.kind === 'night'
})
/** Above the hero once the day is done; otherwise under the Next card. */
const homeFirst = computed(() => lateNight.value && (guide.value?.mode === 'done' || guide.value?.mode === 'empty'))
/** Before the night stop starts, Getting back is one row that opens in place; during it and after, the whole card. */
const homeFolded = computed(() => lateNight.value && !homeFirst.value && guide.value?.current?.kind !== 'night')
/** Getting back shows, with the day's last-metro fact: the metro heads-up would say it twice. */
const homeHasMetro = computed(() => lateNight.value && gettingBackShows(trip.value) && !!day.value?.facts?.some(f => f.icon === 'metro'))

// ---------- heads-ups ----------
/**
 * The day's alerts on now. The metro one steps aside while Getting back shows the same last-metro fact. Only the
 * first shows, on two lines with "More" when it is cut (a closing time or a meeting point must always be readable);
 * the rest fold into "N more heads-ups", as on Plan.
 */
const alerts = computed(() => (day.value?.alerts ?? []).filter(a => a.from <= minutes.value && minutes.value < a.to && !(a.icon === 'metro' && homeHasMetro.value)))
const topAlert = computed(() => alerts.value[0])
const restAlerts = computed(() => alerts.value.slice(1))
const alertsId = useId()
const restOpen = ref(false)
const alertOpen = ref(false)
const alertCut = ref(false)
const alertEl = ref<HTMLElement | null>(null)
/**
 * Cut or not is judged at the text's full width: More takes room of its own, and a heads-up that fits on two lines
 * without it must not be cut because of it. Measured a frame later, so More coming or going is not measured in the
 * same resize.
 */
function measureAlert() {
  const el = alertEl.value
  if (!el || alertOpen.value) return
  const more = el.nextElementSibling instanceof HTMLElement ? el.nextElementSibling.getBoundingClientRect().width : 0
  if (more) el.style.marginRight = `-${more}px`
  alertCut.value = el.scrollHeight > el.clientHeight + 1
  if (more) el.style.marginRight = ''
}
let alertFrame = 0
function measureAlertSoon() {
  if (typeof requestAnimationFrame === 'undefined') return
  cancelAnimationFrame(alertFrame)
  alertFrame = requestAnimationFrame(measureAlert)
}
useResizeObserver(alertEl, measureAlertSoon)
watch(() => topAlert.value?.text, () => {
  alertOpen.value = false
  nextTick(measureAlertSoon)
})
onMounted(() => document.fonts?.ready.then(measureAlertSoon))
onBeforeUnmount(() => typeof cancelAnimationFrame !== 'undefined' && cancelAnimationFrame(alertFrame))
watch(() => day.value?.id, () => (restOpen.value = false))

/**
 * The sun as plain text on the clock line ("Sunset 18:38"), only within 4 h of sunset (in the morning it is hours
 * away and would only crowd the most-read line); its own strip, with the time left, only in the last 45 min before
 * sunset and when no heads-up shows. A heads-up about the sunset says it already.
 */
const sun = computed(() => {
  const s = day.value?.sun
  if (!s) return null
  const mm = minutes.value
  if (mm < s.rise) return { line: `Sunrise ${fmtClock(s.rise)}`, strip: '' }
  if (mm < s.set) return { line: s.set - mm <= 240 ? `Sunset ${fmtClock(s.set)}` : '', strip: s.set - mm <= 45 ? `Sunset ${fmtClock(s.set)} · in ${fmtDuration(s.set - mm)}` : '' }
  return null
})
const sunStrip = computed(() => (!alerts.value.length && sun.value?.strip) || '')
const sunText = computed(() => (sun.value && !sunStrip.value && !alerts.value.some(a => a.icon === 'sunset') ? sun.value.line : ''))

/** Where the plan has you now: the latest stop that has started (not skipped) with a place. */
const planHere = computed<LatLng | null>(() => {
  const t = today.value
  if (!t) return null
  for (let i = t.stops.length - 1; i >= 0; i--) {
    const s = t.stops[i]!
    if (s.start <= minutes.value && s.place && t.states[s.id] !== 'skipped') return { lat: s.place.lat, lng: s.place.lng }
  }
  return null
})

const legText = computed(() => {
  const g = guide.value
  const n = next.value
  if (!g || !n) return ''
  if (n.kind === 'move' && n.via && typeof n.via === 'object') return `Metro ${n.via.line} · ${n.via.from} → ${n.via.to}`
  if (!g.leg) return ''
  const from = g.leg.from === 'you' ? 'from you' : g.leg.from === 'home' ? `from ${trip.value?.home?.label ?? 'home'}` : 'from here'
  const e = g.leg.est
  return `${fmtDistance(g.leg.meters)} · ${e.source === 'google' ? '' : '~'}${e.minutes} min ${e.mode === 'walk' ? 'walk' : 'by transit'} ${from}${e.ride ? ` · ${e.ride}` : ''}`
})

/**
 * With no travel estimate (no place to start from or to go to) leave-by is only the next stop's start: then the
 * lines say when it starts, not when to leave.
 */
const noEstimate = computed(() => !!next.value && next.value.kind !== 'move' && !guide.value?.leg)

const leaveText = computed(() => {
  const g = guide.value
  if (!g?.next || g.leaveBy === undefined || g.leaveIn === undefined) return ''
  if (g.next.kind === 'move') return g.leaveIn <= 0 ? 'Go now' : nb(`Starts in ${fmtDuration(g.leaveIn)}`)
  if (noEstimate.value) return nb(`Starts at ${fmtClock(g.next.start)} · in ${fmtDuration(g.startsIn ?? g.leaveIn)}`)
  if (g.leaveIn < 0) return nb(`Leave now · ${fmtDuration(-g.leaveIn)} late`)
  if (g.leaveIn === 0) return 'Leave now'
  return nb(`Leave by ${fmtClock(g.leaveBy)} · in ${fmtDuration(g.leaveIn)}`)
})

// ---------- the one instruction (the hero's line and the Next card share its state) ----------
/** The one urgency state (guide.urgency, thresholds unchanged): its word and icon. Relaxed has neither. */
const URGENCY: Record<string, { word: string, icon: string }> = {
  soon: { word: 'Leave soon', icon: 'clock' },
  now: { word: 'Leave now', icon: 'alert' },
  late: { word: 'Late', icon: 'alert' },
}
/** The stop the hero's line is about: the next stop while you are at one, else the focus. */
const target = computed(() => {
  const g = guide.value
  if (!g?.focus) return undefined
  return g.mode === 'at' && g.next ? g.next : g.focus
})
/** The state the hero and the Next card show; none when nothing is coming up (only the time left). */
const urgency = computed(() => (next.value && guide.value?.mode !== 'free' ? guide.value?.urgency : undefined))
const ustate = computed(() => (urgency.value ? URGENCY[urgency.value] : undefined))
const online = useOnline()

const sayText = computed(() => {
  const g = guide.value
  const n = next.value
  if (!g || !g.focus) return ''
  let line = ''
  if (g.mode === 'free' && n) line = `Free until ${fmtClock(g.leaveBy ?? n.start)}, then ${n.title}`
  else if (!n || g.leaveIn === undefined) line = g.mode === 'at' ? `${fmtDuration(g.minutesLeftInCurrent ?? 0)} left` : ''
  else if (g.mode === 'go') line = leaveText.value
  else if (n.kind === 'move') line = `${leaveText.value} · ${n.title}`
  else if (noEstimate.value) line = `${n.title} at ${fmtClock(n.start)} · in ${fmtDuration(g.startsIn ?? g.leaveIn)}`
  else if (g.urgency === 'late') line = `Leave now for ${n.title} · ${fmtDuration(-g.leaveIn)} late`
  else if (g.urgency === 'now') line = `Leave now for ${n.title}`
  else if (g.urgency === 'soon') line = `Leave in ${fmtDuration(g.leaveIn)} for ${n.title}`
  else line = `${n.title} next · leave in ${fmtDuration(g.leaveIn)}`
  if (line && !online.value) line += ' (plan time)'
  return nb(line)
})

// Screen readers hear the line when its state changes (a new stop, a new urgency), never every minute.
const announce = ref('')
let announceTimer: ReturnType<typeof setTimeout> | undefined
watch(() => `${guide.value?.mode}|${target.value?.id}|${urgency.value ?? ''}`, (_k, old) => {
  if (old === undefined) return
  announce.value = sayText.value
  clearTimeout(announceTimer)
  announceTimer = setTimeout(() => (announce.value = ''), 8000)
})
onBeforeUnmount(() => clearTimeout(announceTimer))

/** The option's meeting point ("Meet at The Highlander Pub, …"), for a stop with no place to go to. */
const meetLine = computed(() => (target.value && !target.value.place ? target.value.lines?.find(l => /\bmeet\b/i.test(l)) ?? '' : ''))
/** Time to go with no address: "Where to meet" opens the stop's details instead of directions. */
const whereToMeet = computed(() => {
  const g = guide.value
  const t = target.value
  if (!g || !t || t.place) return false
  // At a stop, only when the line names the next one (already at the meeting point, there is nothing to find).
  return g.mode === 'at' ? !!g.next && !!meetLine.value : true
})
/** Directions follow the instruction: to the stop the line names, else (it has no place) the stop you are at. */
const dirStop = computed(() => {
  if (whereToMeet.value) return undefined
  const t = target.value
  if (t?.place) return t
  return focus.value?.place ? focus.value : undefined
})
/**
 * Directions says where it goes: "To Pantheon" when it leads to a stop other than the one the title names, else
 * "Directions". The accessible name ("Directions to Pantheon") holds the visible words (WCAG 2.5.3).
 */
const dirLabel = computed(() => (dirStop.value && dirStop.value !== focus.value ? `To ${dirStop.value.title}` : 'Directions'))
const dirEst = computed(() => {
  const g = guide.value
  if (!g || !dirStop.value) return undefined
  if (dirStop.value === g.focus) return g.focusLeg?.est
  return g.leg?.from === 'you' ? g.leg.est : undefined
})

// The tip: one line, and "More" opens it in place when it does not fit.
const tipEl = ref<HTMLElement | null>(null)
const tipOpen = ref(false)
const tipCut = ref(false)
function measureTip() {
  const el = tipEl.value
  if (el && !tipOpen.value) tipCut.value = el.scrollWidth > el.clientWidth + 1
}
useResizeObserver(tipEl, measureTip)
watch(() => focus.value?.id, () => {
  tipOpen.value = false
  nextTick(measureTip)
})

// Map
const markers = computed(() => (today.value ? stopMarkers(today.value.stops, today.value.states) : []))
const lines = computed(() => {
  const out = today.value && trip.value ? routeLines(today.value.stops, trip.value, today.value.states) : []
  // The way from you to where you're going next, as Google routes it.
  const path = guide.value?.leg?.from === 'you' ? guide.value.leg.est.points : undefined
  return path && path.length > 1 ? [...out, { points: path, color: '--you', weight: 5, opacity: 0.85 }] : out
})
function showMe() {
  if (!geo.active.value) geo.start(true)
  follow.value = true
}

// Later today
const laterList = computed(() => (guide.value ? guide.value.later.slice(0, 6) : []))
const moreLater = computed(() => Math.max(0, (guide.value?.later.length ?? 0) - laterList.value.length))

// Tomorrow
const tomorrow = computed(() => {
  const i = m.value?.dayIndex ?? -1
  const p = i >= 0 ? v.plans.value[i + 1] : undefined
  if (!p) return null
  return { plan: p, first: p.stops.find(s => !s.minor) ?? p.stops[0] }
})

// Day rating
const dayNote = computed(() => (day.value ? v.progress.value.dayNotes[day.value.id] : undefined))
const dayRating = computed({
  get: () => dayNote.value?.rating,
  set: (r?: number) => day.value && v.setDayNote(day.value.id, { rating: r }),
})

// ---------- before the trip ----------
const firstStop = computed(() => {
  const p = v.plans.value[0]
  if (!p) return null
  return p.stops.find(s => !s.minor) ?? p.stops[0] ?? null
})
const countdownTarget = computed(() => {
  const t = trip.value
  const p = v.plans.value[0]
  if (!t || !p) return null
  return zonedToDate(p.view.day.date, firstStop.value?.start ?? 0, t.timezone)
})
const countdown = computed(() => (countdownTarget.value ? fmtCountdown(countdownTarget.value.getTime() - v.clock.now.value.getTime()) : ''))
const openBookings = computed(() => {
  const t = trip.value
  if (!t) return []
  return t.bookings
    .filter(b => !v.progress.value.bookings[b.id])
    .sort((a, b) => Number(!!b.asap) - Number(!!a.asap) || (a.due ?? '9999').localeCompare(b.due ?? '9999'))
})
const todayDate = computed(() => m.value?.local.date ?? '')
function dueChip(due: string | null, asap?: boolean, label = '') {
  return dueInfo({ due, asap, dueLabel: label }, todayDate.value)
}
const packed = computed(() => v.summary.value?.packing ?? { total: 0, done: 0 })
const booked = computed(() => v.summary.value?.bookings ?? { total: 0, done: 0 })

// ---------- after ----------
const s = v.summary
</script>

<template>
  <div v-if="trip && m" class="page now">
    <!-- ================= DURING ================= -->
    <template v-if="m.phase === 'during'">
      <div class="statusline">
        <p class="kicker sl-k">
          <span class="nowrap">{{ fmtDate(m.dayDate) }}</span><template v-if="day">
            · {{ day.label }}
          </template>
        </p>
        <div class="row wrap clockrow">
          <span class="clock num">{{ clockText }}</span>
          <span class="small muted clock-sub">in {{ tripCity }}<template v-if="phoneTime">
            · your phone {{ phoneTime }}
          </template><template v-if="sunText">
            · <span class="nowrap tnum">{{ sunText }}</span>
          </template></span>
        </div>
        <button class="btn sm ghost sl-pv" type="button" @click="previewOpen = true">
          <AppIcon name="eye" size="sm" />Preview
        </button>
      </div>

      <!-- Heads-ups: the first, cut at two lines (three under 360 px) with More; the rest fold away, as on Plan -->
      <div v-if="topAlert || sunStrip" :id="alertsId" class="alerts">
        <div v-if="topAlert" class="alert" :class="{ warn: topAlert.tone === 'warn' }">
          <AppIcon :name="topAlert.icon" size="sm" />
          <span :id="`${alertsId}-top`" ref="alertEl" class="al-t" :class="{ cut: !alertOpen }">{{ topAlert.text }}</span>
          <button
            v-if="alertCut || alertOpen"
            class="btn plain al-more"
            type="button"
            :aria-expanded="alertOpen"
            :aria-controls="`${alertsId}-top`"
            @click="alertOpen = !alertOpen"
          >
            {{ alertOpen ? 'Less' : 'More' }}
          </button>
        </div>
        <template v-if="restOpen">
          <div v-for="(a, i) in restAlerts" :key="i" class="alert" :class="{ warn: a.tone === 'warn' }">
            <AppIcon :name="a.icon" size="sm" /><span class="al-t">{{ a.text }}</span>
          </div>
        </template>
        <button v-if="restAlerts.length" class="btn plain more-alerts" type="button" :aria-expanded="restOpen" :aria-controls="alertsId" @click="restOpen = !restOpen">
          <AppIcon :name="restOpen ? 'chevu' : 'chev'" size="sm" />{{ restOpen ? 'Hide' : restAlerts.length === 1 ? '1 more heads-up' : `${restAlerts.length} more heads-ups` }}
        </button>
        <div v-if="sunStrip" class="alert sun">
          <AppIcon name="sunset" size="sm" /><span class="num">{{ sunStrip }}</span>
        </div>
      </div>

      <div class="cols">
        <div class="main">
          <!-- Late at night with the day done: the way home comes first -->
          <HomeCard v-if="homeFirst" :day="day" :you="you" :near="planHere" />

          <!-- Today's money: tap for Costs, Add for the cost sheet -->
          <div v-if="todayMoney" class="card money">
            <NuxtLink :to="`/trips/${trip.id}/costs`" class="mn-link">
              <span class="mn-ic" aria-hidden="true"><AppIcon name="wallet" size="sm" /></span>
              <span class="mn-txt">
                <span class="mn-l1 parts tnum">
                  <b class="part">{{ todayMoney.spent }} today</b>
                  <span v-if="todayMoney.over || todayMoney.left" class="part"><span class="part-sep">&nbsp;·&nbsp;</span><span v-if="todayMoney.over" class="over">{{ todayMoney.over }} over today's plan</span><template v-else>{{ todayMoney.left }} left</template></span>
                </span>
                <span v-if="todayMoney.home" class="small muted tnum">{{ todayMoney.home }} spent</span>
              </span>
            </NuxtLink>
            <button class="btn sm mn-add" type="button" aria-label="Add a cost" @click="addCost">
              <AppIcon name="plus" size="sm" />Add
            </button>
          </div>

          <!-- A group trip: where everyone is, and the chat -->
          <NowGroupStrip />

          <!-- The one thing to do now -->
          <section v-if="guide && (guide.mode === 'at' || guide.mode === 'go' || guide.mode === 'free') && focus" class="hero card" :class="`mode-${guide.mode} u-${guide.urgency ?? 'relaxed'}`">
            <div class="pic art-frame">
              <SceneArt class="scene" :scene="guide.mode === 'free' ? day?.cover.scene : sceneFor(focus)" :tod="tod" :label="focus.title" :lazy="false" />
              <div class="scrim" />
              <div class="pic-top on-art">
                <span v-if="guide.mode === 'at'" class="chip on-art"><span class="live-dot" aria-hidden="true" />Now</span>
                <span v-else-if="guide.mode === 'go'" class="chip on-art"><AppIcon name="walk" />Time to go</span>
                <span v-else class="chip on-art"><AppIcon name="coffee" />Free time</span>
                <span class="chip on-art num">{{ fmtClock(focus.start) }}–{{ fmtClock(focus.endMin) }}</span>
              </div>
              <div class="pic-in on-art">
                <p v-if="guide.mode === 'at' && focus.base.options" class="lead">
                  {{ focus.base.title }}
                </p>
                <h1 class="ttl">
                  <button type="button" class="ttl-btn hit" @click="sheet.open(focus.id)">
                    {{ focus.title }}
                  </button>
                </h1>
                <div v-if="(guide.mode === 'at' && guide.currentProgress !== undefined) || ustate" class="prog">
                  <div v-if="guide.mode === 'at' && guide.currentProgress !== undefined" class="bar thin glassbar">
                    <i class="gold" :style="{ width: `${Math.round(guide.currentProgress * 100)}%` }" />
                  </div>
                  <!-- The state's word and icon, solid, as on the Next card -->
                  <span v-if="ustate" class="ustate" :class="`u-${urgency}`"><AppIcon :name="ustate.icon" size="sm" />{{ ustate.word }}</span>
                </div>
              </div>
            </div>
            <div class="hero-body">
              <!-- The one instruction: what is next and when to leave, in the state's colour -->
              <p v-if="sayText" class="say" :class="urgency ? `u-${urgency}` : 'u-calm'">
                {{ sayText }}
              </p>
              <span class="sr-only" aria-live="polite">{{ announce }}</span>
              <div v-if="focus.tip" class="tiprow" :class="{ open: tipOpen }">
                <p :id="`tip-${focus.id}`" ref="tipEl" class="tip">
                  {{ focus.tip }}
                </p>
                <button
                  v-if="tipCut || tipOpen"
                  class="btn plain tip-more"
                  type="button"
                  :aria-expanded="tipOpen"
                  :aria-controls="`tip-${focus.id}`"
                  @click="tipOpen = !tipOpen"
                >
                  {{ tipOpen ? 'Less' : 'More' }}
                </button>
              </div>
              <p v-if="whereToMeet && meetLine" class="meet">
                <AppIcon name="pin" size="sm" /><span>{{ meetLine }}</span>
              </p>
              <DirectionPill
                v-if="you && dirStop?.place"
                :from="you"
                :to="dirStop.place"
                :heading="geo.heading.value"
                :name="dirStop.place.name"
                :est="dirEst"
              />
              <p v-else-if="guide.mode !== 'at' && legText" class="small muted leg">
                <AppIcon name="route" size="sm" />{{ legText }}
              </p>
              <div class="acts">
                <button v-if="guide.mode === 'at'" class="btn ok lg" type="button" @click="mark(focus, 'done', $event)">
                  <AppIcon name="check" />Done
                </button>
                <a v-if="dirStop?.place" class="btn lg dir" :class="guide.mode === 'at' ? '' : 'primary'" :href="directionsTo(dirStop)" target="_blank" rel="noopener" :aria-label="`Directions to ${dirStop.title}`">
                  <AppIcon name="navigate" /><span class="dir-l">{{ dirLabel }}</span>
                </a>
                <button v-else-if="whereToMeet && target" class="btn lg" :class="guide.mode === 'at' ? '' : 'primary'" type="button" @click="sheet.open(target.id)">
                  <AppIcon name="pin" />Where to meet
                </button>
              </div>
              <div class="acts acts-2">
                <button class="btn" type="button" :aria-label="`Skip ${focus.title}`" @click="mark(focus, 'skipped', $event)">
                  <AppIcon name="skip" size="sm" />Skip
                </button>
                <button class="btn" type="button" @click="sheet.open(focus.id)">
                  <AppIcon name="info" size="sm" />Details
                </button>
              </div>
            </div>
          </section>

          <!-- Day over -->
          <section v-else-if="guide && guide.mode === 'done'" class="hero card mode-done">
            <div class="pic art-frame">
              <SceneArt class="scene" :scene="day?.cover.scene ?? 'skyline'" tod="night" :lazy="false" />
              <div class="scrim" />
              <div class="pic-in on-art">
                <p class="lead">
                  {{ fmtDate(m.dayDate, 'weekdayLong') }}
                </p>
                <h1 class="ttl">
                  That's today done
                </h1>
                <p v-if="tally" class="num small">
                  {{ tally.done }} done · {{ tally.skipped }} skipped<template v-if="tally.missed">
                    · {{ tally.missed }} not marked
                  </template>
                </p>
              </div>
            </div>
            <div class="hero-body">
              <div class="row wrap">
                <span class="strong">Rate today</span>
                <StarRating v-model="dayRating" :size="30" />
              </div>
              <p v-if="tomorrow?.first" class="small muted">
                Tomorrow starts {{ fmtClock(tomorrow.first.start) }}: {{ tomorrow.first.title }}.
              </p>
            </div>
          </section>

          <section v-else-if="guide && guide.mode === 'empty'" class="card pad empty">
            <AppIcon name="calendar" />
            <h3>Nothing planned today</h3>
            <p>Add a few stops and the guide will walk you through them.</p>
            <p v-if="v.canEdit.value" style="margin-top: 12px">
              <button class="btn primary" type="button" @click="editor.open('new')">
                <AppIcon name="plus" size="sm" />Add a stop
              </button>
            </p>
          </section>

          <!-- Next up -->
          <!-- The hero's Directions already go here: the card says when, in the hero's word and colour. -->
          <section v-if="next && guide?.mode === 'at'" class="card next" :class="urgency ? `u-${urgency}` : 'u-calm'">
            <button type="button" class="thumb art-frame" :aria-label="`Open ${next.title}`" @click="sheet.open(next.id)">
              <SceneArt class="scene" :scene="sceneFor(next)" :tod="todFor(next.start, next.tod)" />
            </button>
            <div class="grow nx">
              <div class="nx-k">
                <span class="kicker">Next · {{ fmtClock(next.start) }}</span>
                <span v-if="ustate" class="ustate"><AppIcon :name="ustate.icon" size="xs" />{{ ustate.word }}</span>
              </div>
              <button type="button" class="nx-title hit" @click="sheet.open(next.id)">
                {{ next.title }}
              </button>
              <span class="leave tnum"><AppIcon v-if="!ustate" name="clock" size="sm" /><span class="ellipsis">{{ leaveText }}</span></span>
              <span v-if="legText" class="small muted ellipsis">{{ legText }}</span>
            </div>
          </section>

          <!-- Late at night: the way home, under the Next card -->
          <HomeCard v-if="lateNight && !homeFirst" :day="day" :you="you" :near="planHere" :folded="homeFolded" />

          <!-- Running late, starting later, a cancelled flight -->
          <PlansChangedLink phase="during" />

          <!-- Catch up -->
          <section v-if="guide?.behind.length" class="card catch">
            <div class="row between catch-h">
              <h2 class="h3">
                Did you do these?
              </h2>
              <span class="chip">{{ guide.behind.length }} not marked</span>
            </div>
            <div class="rows">
              <div v-for="b in guide.behind.slice(0, 4)" :key="b.id" class="row-item">
                <span class="num small faint tm">{{ fmtClock(b.start) }}</span>
                <button type="button" class="grow ellipsis link-like" @click="sheet.open(b.id)">
                  {{ b.title }}
                </button>
                <button class="btn xs ok" type="button" @click="mark(b, 'done', $event)">
                  <AppIcon name="check" size="xs" />Yes
                </button>
                <button class="btn xs" type="button" @click="mark(b, 'skipped', $event)">
                  No
                </button>
              </div>
            </div>
          </section>

          <!-- Later -->
          <section v-if="laterList.length" class="later">
            <div class="sec-h">
              <h2>Later today</h2>
              <NuxtLink class="aside hit" :to="{ path: `/trips/${trip.id}/plan`, query: { day: day?.id } }">
                Full day
              </NuxtLink>
            </div>
            <ol class="tl card">
              <StopRow
                v-for="(st, i) in laterList"
                :key="st.id"
                :stop="st"
                :state="today!.states[st.id] ?? 'upcoming'"
                :feedback="v.progress.value.feedback[st.id]"
                :last="i === laterList.length - 1"
                @open="sheet.open(st.id)"
                @toggle="(e) => toggleDone(st, e)"
              />
            </ol>
            <p v-if="moreLater" class="small faint more">
              + {{ moreLater }} more
            </p>
          </section>
        </div>

        <aside class="side">
          <section class="card mapcard">
            <ClientOnly>
              <MapView
                v-model:follow="follow"
                :markers="markers"
                :lines="lines"
                :home="trip.home"
                :you="geo.fix.value"
                :heading="geo.heading.value"
                :selected="focus?.id"
                :fit-key="day?.id"
                :zoom-control="false"
                label="Today's map"
                @select="(id) => sheet.open(id)"
              />
            </ClientOnly>
            <div class="map-ctl">
              <button class="btn sm round" :class="geo.active.value && follow ? 'primary' : ''" type="button" @click="showMe">
                <AppIcon name="locate" size="sm" />{{ geo.active.value ? (follow ? 'Following you' : 'Follow me') : 'Show me' }}
              </button>
              <NuxtLink class="btn sm icon round" :to="{ path: `/trips/${trip.id}/map`, query: { day: day?.id } }" aria-label="Open the full map">
                <AppIcon name="expand" size="sm" />
              </NuxtLink>
            </div>
            <p v-if="geo.error.value === 'denied'" class="geo-err small">
              Location is blocked for this site. Allow it in your browser settings to see yourself on the map.
            </p>
          </section>

          <section v-if="tally" class="card pad daycard">
            <ProgressRing
              class="dc-ring"
              :size="92"
              :stroke="10"
              :total="tally.total"
              :segments="[
                { value: tally.done, color: 'var(--ok)', label: 'Done' },
                { value: tally.skipped, color: 'var(--closed)', label: 'Skipped' },
                { value: tally.missed, color: 'var(--warn)', label: 'Not marked' },
              ]"
            >
              <b class="num ringnum">{{ tally.done }}<small>/{{ tally.total }}</small></b>
            </ProgressRing>
            <div class="stack tight dc-text">
              <b>Today so far</b>
              <span class="small muted parts"><span class="part">{{ tally.done }} done</span><span class="part"><span class="part-sep">&nbsp;·&nbsp;</span>{{ tally.left }} to go</span><span v-if="tally.skipped" class="part"><span class="part-sep">&nbsp;·&nbsp;</span>{{ tally.skipped }} skipped</span></span>
              <span v-if="stampsToday" class="small dc-stamps"><AppIcon name="stamp" size="xs" />{{ stampCount(stampsToday) }} today</span>
            </div>
            <div class="dc-toggles">
              <button class="btn xs" :class="alertsCtl.enabled.value ? 'gold' : 'ghost'" type="button" @click="alertsCtl.enabled.value ? alertsCtl.disable() : alertsCtl.enable()">
                <AppIcon name="bolt" size="xs" />{{ alertsCtl.enabled.value ? 'Leave reminders on' : 'Remind me when to leave' }}
              </button>
              <button v-if="wake.isSupported.value" class="btn xs" :class="wake.isActive.value ? 'gold' : 'ghost'" type="button" @click="wake.isActive.value ? wake.release() : wake.request('screen')">
                <AppIcon name="screen" size="xs" />{{ wake.isActive.value ? 'Screen stays on' : 'Keep screen on' }}
              </button>
            </div>
          </section>

          <section v-if="day?.nearby?.food?.length" class="card pad nearby">
            <h2 class="h3">
              Hungry around here?
            </h2>
            <div class="nb-list">
              <a v-for="f in day.nearby.food" :key="f.name" class="nb" :href="`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(f.query)}`" target="_blank" rel="noopener">
                <span class="nb-pic art-frame"><SceneArt class="scene" :scene="f.scene" tod="day" /></span>
                <span class="grow"><b>{{ f.name }}</b><span class="small muted">{{ f.sub }}</span></span>
                <AppIcon name="ext" size="sm" />
              </a>
            </div>
            <template v-if="day.nearby.photos?.length">
              <h3 class="label photos-h">
                Photo spots today
              </h3>
              <div class="row wrap">
                <span v-for="p in day.nearby.photos" :key="p" class="chip long"><AppIcon name="camera" />{{ p }}</span>
              </div>
            </template>
          </section>
        </aside>
      </div>
    </template>

    <!-- ================= BEFORE ================= -->
    <template v-else-if="m.phase === 'before'">
      <section class="countdown art-frame card">
        <SceneArt class="scene" :scene="trip.cover.scene" :tod="trip.cover.tod" :lazy="false" />
        <div class="scrim" />
        <div class="cd-in on-art">
          <p class="kicker on-art-k">
            {{ fmtRange(trip.start, trip.end) }}
          </p>
          <h1 class="cd-title display">
            {{ trip.title }}
          </h1>
          <div class="cd-num num">
            {{ countdown }}
          </div>
          <p class="cd-sub">
            until {{ firstStop ? `${firstStop.title} (${fmtDate(trip.days[0]!.date, 'short')} ${fmtClock(firstStop.start)})` : 'day one' }}
          </p>
          <div class="row wrap">
            <button class="btn on-art sm" type="button" @click="previewOpen = true">
              <AppIcon name="eye" size="sm" />Preview the live guide
            </button>
          </div>
        </div>
      </section>

      <!-- Travel day trouble: a cancelled or delayed flight -->
      <PlansChangedLink phase="before" />

      <div class="cols">
        <div class="main">
          <section class="card pad">
            <div class="row between">
              <div>
                <p class="kicker">
                  Do now
                </p>
                <h2 class="h2">
                  Get ready
                </h2>
              </div>
              <div class="row">
                <ProgressRing :size="58" :stroke="7" :total="booked.total" :segments="[{ value: booked.done, color: 'var(--ok)' }]" :label="`${booked.done} of ${booked.total} booked`">
                  <b class="num tiny">{{ booked.done }}/{{ booked.total }}</b>
                </ProgressRing>
              </div>
            </div>
            <div v-if="openBookings.length" class="rows book-rows">
              <label v-for="b in openBookings.slice(0, 6)" :key="b.id" class="row-item bk">
                <input type="checkbox" class="check" :checked="false" :aria-label="`${b.title}: done`" @click="guardBox" @change="actions.tickBooking(b, true)">
                <span class="grow">
                  <span class="bk-t">{{ b.title }}</span>
                  <span class="row wrap bk-m">
                    <span class="chip" :class="dueChip(b.due, b.asap, b.dueLabel).tone">{{ dueChip(b.due, b.asap, b.dueLabel).text }}</span>
                    <span v-if="b.cost" class="small muted num">{{ b.cost }}</span>
                  </span>
                </span>
              </label>
            </div>
            <p v-else class="muted">
              Everything's booked.
            </p>
            <NuxtLink :to="`/trips/${trip.id}/bookings`" class="btn ghost block see-all">
              All bookings<AppIcon name="arrow" size="sm" />
            </NuxtLink>
          </section>
        </div>
        <aside class="side">
          <NuxtLink :to="`/trips/${trip.id}/packing`" class="card pad card-link packcard">
            <ProgressRing :size="72" :stroke="8" :total="packed.total" :segments="[{ value: packed.done, color: 'var(--gold)' }]">
              <AppIcon name="bag" />
            </ProgressRing>
            <div class="grow">
              <b>Packing</b>
              <p class="small muted">
                {{ packed.done }} of {{ packed.total }} packed
              </p>
            </div>
            <AppIcon name="chevr" />
          </NuxtLink>

          <section class="card pad">
            <p class="kicker">
              Day one
            </p>
            <h2 class="h3">
              {{ v.plans.value[0]?.view.title || trip.days[0]?.label }}
            </h2>
            <ol class="mini-tl">
              <li v-for="st in (v.plans.value[0]?.stops ?? []).slice(0, 7)" :key="st.id" :class="{ minor: st.minor }">
                <span class="num">{{ fmtClock(st.start) }}</span>
                <button type="button" class="link-like ellipsis" @click="sheet.open(st.id)">
                  {{ st.title }}
                </button>
              </li>
            </ol>
            <NuxtLink :to="`/trips/${trip.id}/plan`" class="btn ghost block see-all">
              Whole plan<AppIcon name="arrow" size="sm" />
            </NuxtLink>
          </section>
        </aside>
      </div>
    </template>

    <!-- ================= AFTER ================= -->
    <template v-else>
      <section class="countdown art-frame card">
        <SceneArt class="scene" :scene="trip.cover.scene" tod="night" :lazy="false" />
        <div class="scrim" />
        <div class="cd-in on-art">
          <p class="kicker on-art-k">
            {{ fmtRange(trip.start, trip.end) }}
          </p>
          <h1 class="cd-title display">
            {{ trip.title }}, done.
          </h1>
          <p v-if="s" class="cd-sub num">
            {{ s.all.done }} done · {{ s.all.skipped }} skipped<template v-if="s.avgRating">
              · ★ {{ s.avgRating.toFixed(1) }}
            </template><template v-if="s.spent">
              · {{ moneyExact(s.spent, trip.currency) }}&nbsp;spent
            </template><template v-if="v.stamps.value.size">
              · {{ stampCount(v.stamps.value.size) }}
            </template>
          </p>
          <div class="row wrap">
            <NuxtLink :to="`/trips/${trip.id}/progress`" class="btn gold sm">
              <AppIcon name="book" size="sm" />Open your journal
            </NuxtLink>
          </div>
        </div>
      </section>
      <section v-if="s && s.all.missed" class="card pad after-miss">
        <AppIcon name="alert" />
        <div class="grow">
          <b>{{ s.all.missed }} stops aren't marked yet</b>
          <p class="small muted">
            Mark what you did so your journal tells the real story.
          </p>
        </div>
        <NuxtLink :to="{ path: `/trips/${trip.id}/progress`, query: { view: 'left' } }" class="btn sm">
          Review
        </NuxtLink>
      </section>
    </template>

    <PreviewSheet v-model="previewOpen" />
  </div>
</template>

<style scoped>
.now { padding-top: 12px; }
/* The date line has the row to itself: one line at 320 px, never broken at its dot. */
.statusline { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: end; gap: 2px 12px; margin-bottom: 8px; }
.sl-k { grid-column: 1 / -1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.clockrow { gap: 4px 10px; align-items: baseline; }
.clock { font-size: 30px; font-weight: 600; line-height: 1.1; }
.alerts { display: flex; flex-direction: column; gap: 6px; margin-bottom: 12px; }
.alert { display: flex; gap: 10px; align-items: flex-start; padding: 10px 14px; border-radius: 14px; background: var(--gold-soft); color: var(--fg); font-size: 14px; font-weight: 550; line-height: 1.4; }
.alert .i { flex: none; color: var(--gold-ink); margin-top: 2px; }
.alert.warn { background: var(--warn-soft); }
.alert.warn .i { color: var(--warn); }
.alert.sun { background: var(--surface); border: 1px solid var(--line); color: var(--fg-2); }
.al-t { flex: 1 1 auto; min-width: 0; }
/* Two lines at most (three under 360 px, where a short heads-up wraps to three anyway); More (44 px to the touch,
   inside the strip's own height) opens the rest in place. */
.al-t.cut { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; }
@media (max-width: 359px) { .al-t.cut { -webkit-line-clamp: 3; line-clamp: 3; } }
.al-more { flex: none; align-self: center; min-height: 44px; margin: -10px -10px -10px 0; padding: 0 10px; color: var(--accent); font-size: 14px; font-weight: 650; }
.more-alerts { align-self: flex-start; min-height: 44px; margin: -4px 0 -6px -4px; padding: 0 10px 0 6px; color: var(--fg-2); font-size: 14px; }
/* The sun on the clock line, as plain text. */
.clock-sub { min-width: 0; }

.cols { display: grid; gap: 16px; grid-template-columns: minmax(0, 1fr); }
.main, .side { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
/* Phones: a tighter rhythm, so the Next card's leave line stays above the tab bar. */
@media (max-width: 599px) { .main { gap: 12px; } }
@media (min-width: 960px) {
  .cols { grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); align-items: start; }
  .side { position: sticky; top: calc(var(--top-h) + 16px); }
}

/* hero */
.hero { overflow: hidden; }
/*
 * The picture names the stop; the instruction is on the solid card below it. On a phone the picture takes the
 * height the screen can spare (less on an installed iPhone, whose notch and home bar take their share), so Done,
 * Directions and the Next card's leave line stay above the tab bar.
 */
.pic { min-height: clamp(100px, calc(100svh - var(--safe-t) - var(--safe-b) - 680px), 200px); display: flex; flex-direction: column; justify-content: space-between; }
@media (min-width: 600px) { .pic { min-height: 290px; } }
.pic-top { display: flex; justify-content: space-between; gap: 8px; padding: 12px 12px 0; }
.pic-in { padding: 8px 16px 12px; display: flex; flex-direction: column; gap: 6px; }
.lead { font-size: 13px; font-weight: 650; letter-spacing: .06em; text-transform: uppercase; color: var(--on-art-2); }
.ttl { font-size: clamp(22px, 5.8vw, 30px); font-weight: 700; line-height: 1.12; letter-spacing: -.01em; text-shadow: 0 2px 16px rgba(0, 0, 0, .4); }
/* The title opens the stop's details, as Details does. */
.ttl-btn { display: inline; padding: 0; border: 0; background: none; color: inherit; font: inherit; letter-spacing: inherit; text-align: left; text-shadow: inherit; cursor: pointer; }
/* Its 44 px touch area (.hit) reaches over the progress bar just below: lift it above the bar so a tap there
   opens Details and the area is whole. The ::after is transparent, so nothing changes on screen. */
.ttl-btn.hit { position: relative; z-index: 1; }
.ttl-btn:focus-visible { outline-color: var(--on-art); }
.prog { display: flex; align-items: center; gap: 10px; margin-top: 2px; min-height: 4px; }
.prog .bar { flex: 1; }
.prog .ustate { flex: none; margin-left: auto; text-shadow: none; }
.glassbar { background: rgba(255, 255, 255, .25); }
.hero-body { padding: 14px; display: flex; flex-direction: column; gap: 8px; }

/*
 * The glance line: the one instruction at 17 px, even figures, on the solid card. Amber and red text use --warn
 * and --bad (4.5:1 or more in both themes); relaxed is plain --fg. Defined here first; a shared token comes later.
 */
.say { font-size: 17px; font-weight: 650; line-height: 1.3; font-variant-numeric: tabular-nums; color: var(--fg); }
.say.u-soon { color: var(--warn); }
.say.u-now, .say.u-late { color: var(--bad); }
/* The state's word and icon, the same in the hero and on the Next card. */
.ustate { display: inline-flex; align-items: center; gap: 5px; padding: 2px 10px 2px 8px; border-radius: 999px; font-size: 14px; font-weight: 700; line-height: 20px; white-space: nowrap; }
.u-soon .ustate, .ustate.u-soon { background: var(--warn-soft); color: var(--warn); }
.u-now .ustate, .u-late .ustate, .ustate.u-now, .ustate.u-late { background: var(--bad-soft); color: var(--bad); }

/* The tip: one line, and More opens it in place (Berlin's tips carry tickets, ID and admission). */
.tiprow { display: flex; align-items: center; gap: 4px; min-height: 44px; margin: -4px 0; }
.tip { flex: 1 1 auto; min-width: 0; font-size: 15px; line-height: 1.45; color: var(--fg); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tiprow.open { align-items: flex-end; flex-direction: column; gap: 0; }
.tiprow.open .tip { white-space: normal; align-self: stretch; padding-top: 6px; }
.tip-more { flex: none; min-height: 44px; padding: 0 10px; margin-right: -10px; color: var(--accent); font-size: 15px; font-weight: 650; }
.meet { display: flex; align-items: flex-start; gap: 8px; font-size: 15px; line-height: 1.4; color: var(--fg); }
.meet .i { flex: none; margin-top: 2px; color: var(--fg-2); }
.leg { display: flex; align-items: center; gap: 8px; }

/* Row one: Done and Directions, half each (or Directions alone); row two: Skip and Details, in words. */
.acts { display: flex; gap: 8px; }
.acts > .btn { flex: 1 1 0; min-width: 0; }
.acts .btn.lg { min-height: 48px; padding: 0 12px; }
/* "To Pantheon": one line, cut with an ellipsis when the stop's name does not fit the half-width button. */
.dir-l { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; line-height: 1.3; }
.acts-2 { margin-top: -2px; }
.acts-2 .btn { min-height: 44px; padding: 0 10px; gap: 6px; }
@media (max-width: 359px) {
  .acts .btn.lg { padding: 0 8px; gap: 6px; }
  /* Room for "To Pantheon" in the half-width button at 320 px: the same box, a little less inner space. */
  .acts .btn.lg.dir { padding: 0 4px; gap: 4px; }
}
.mode-go.u-late .hero-body, .mode-go.u-now .hero-body { background: color-mix(in srgb, var(--bad-soft) 60%, var(--surface)); }

/* money row */
.money { display: flex; align-items: center; gap: 8px; padding: 6px 10px 6px 6px; }
.mn-link { flex: 1 1 auto; min-width: 0; min-height: 44px; display: flex; align-items: center; gap: 12px; padding: 4px 6px; border-radius: 12px; color: var(--fg); text-decoration: none; }
.mn-link:hover { background: var(--surface-2); }
.mn-ic { width: 36px; height: 36px; border-radius: 50%; flex: none; display: grid; place-items: center; background: var(--gold-soft); color: var(--gold-ink); }
.mn-txt { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.mn-l1 { font-size: 15px; line-height: 1.3; }
.mn-l1 b { font-weight: 700; }
.over { color: var(--warn); font-weight: 650; }
/* Drawn at its full 44 px (it already had the touch area). */
.mn-add { flex: none; min-height: 44px; }

/*
 * Phrases joined by dots that wrap as wholes ("€37.00 today", "€134.50 left"): an amount never parts from its
 * words, and a phrase that starts a line drops its dot, which then sits in the clipped strip on the left.
 * The dot stays in the text for screen readers.
 */
.parts { display: flex; flex-wrap: wrap; margin-left: -.8em; clip-path: inset(-4px -4px -4px .8em); }
.part { min-width: 0; padding-left: .8em; }
.part-sep { display: inline-block; width: .8em; margin-left: -.8em; text-align: center; }

/* next */
.next { display: flex; align-items: center; gap: 12px; padding: 12px; }
.thumb { width: 72px; height: 72px; border-radius: 14px; border: 0; padding: 0; flex: none; }
.nx { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.nx-k { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 8px; min-height: 20px; }
.nx-k .ustate { font-size: 13px; line-height: 16px; padding: 2px 8px 2px 6px; gap: 4px; }
.nx-title { align-self: flex-start; font-weight: 700; font-size: 16px; line-height: 1.25; text-align: left; background: none; border: 0; padding: 0; color: var(--fg); }
/* The leave-by line: the reading face at 16 px with even figures, on one line, in the state's colour. */
.leave { display: flex; align-items: center; gap: 6px; min-width: 0; margin-top: 1px; font-size: 16px; font-weight: 650; line-height: 1.3; color: var(--fg); white-space: nowrap; }
.leave .i { flex: none; color: var(--fg-2); }
.u-soon .leave { color: var(--warn); }
.u-now .leave, .u-late .leave { color: var(--bad); }
/* The narrowest phones: the picture steps aside so the leave line has the card's width. */
@media (max-width: 359px) {
  .next .thumb { display: none; }
}

/* catch-up */
.catch { overflow: hidden; }
.catch-h { padding: 14px 16px 10px; }
.catch .row-item { padding: 3px 14px; gap: 8px; }
.tm { width: 42px; flex: none; }
.link-like { background: none; border: 0; padding: 0; text-align: left; color: var(--fg); font-weight: 600; }
.link-like:hover { color: var(--accent); }
.catch .link-like { min-height: 44px; }

.later .tl { padding: 6px 6px 6px 0; margin: 0; }
.more { margin: 8px 4px 0; }

/* map */
/* Its own layer: the map's buttons (z-index 500) stay inside the card, under the header and the tab bar. */
.mapcard { position: relative; overflow: hidden; height: 300px; isolation: isolate; }
@media (min-width: 960px) { .mapcard { height: 380px; } }
.map-ctl { position: absolute; right: 10px; bottom: 10px; z-index: 500; display: flex; gap: 8px; }
.map-ctl .btn { box-shadow: var(--shadow); background: var(--surface); }
.map-ctl .btn.primary { background: var(--accent); }
.geo-err { position: absolute; left: 10px; right: 10px; top: 10px; z-index: 500; padding: 8px 12px; border-radius: 12px; background: var(--surface); box-shadow: var(--shadow); }

/* The toggles sit beside the ring, and under it on the narrowest phones so they never push the page sideways. */
.daycard { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; column-gap: 16px; row-gap: 12px; }
.dc-ring { grid-row: 1 / span 2; }
.dc-text { grid-column: 2; }
.dc-toggles { grid-column: 2; display: flex; flex-wrap: wrap; gap: 14px 8px; min-width: 0; }
.dc-stamps { display: inline-flex; align-items: center; gap: 5px; color: var(--gold-ink); font-weight: 650; }
@media (max-width: 380px) {
  .dc-ring { grid-row: 1; }
  .dc-toggles { grid-column: 1 / -1; }
}
.ringnum { font-size: 22px; }
.ringnum small { font-size: 13px; color: var(--fg-3); }

.nearby { display: flex; flex-direction: column; gap: 12px; }
.nb-list { display: flex; flex-direction: column; gap: 8px; }
.nb { display: flex; align-items: center; gap: 12px; text-decoration: none; color: var(--fg); padding: 6px; margin: -6px; border-radius: 12px; }
.nb:hover { background: var(--surface-2); }
.nb .grow { display: flex; flex-direction: column; }
.nb-pic { width: 48px; height: 48px; border-radius: 12px; flex: none; }
.nb .i { color: var(--fg-3); }
.photos-h { margin-top: 4px; }

/* before / after */
.countdown { min-height: 330px; display: flex; align-items: flex-end; overflow: hidden; margin-bottom: 16px; }
.cd-in { padding: 22px; display: flex; flex-direction: column; gap: 8px; width: 100%; }
.on-art-k { color: var(--on-art-2); }
.cd-title { font-size: clamp(40px, 11vw, 76px); letter-spacing: .16em; line-height: 1; text-transform: uppercase; text-shadow: 0 2px 24px rgba(0, 0, 0, .35); }
.cd-num { font-size: clamp(30px, 8vw, 44px); font-weight: 600; line-height: 1.1; margin-top: 6px; }
.cd-sub { color: var(--on-art-2); font-size: 14.5px; }
.book-rows { margin: 14px -16px 0; border-top: 1px solid var(--line); }
.bk { align-items: flex-start; cursor: pointer; }
.bk-t { display: block; font-weight: 600; line-height: 1.35; }
.bk-m { gap: 6px; margin-top: 5px; }
.see-all { margin-top: 12px; }
.packcard { display: flex; align-items: center; gap: 14px; }
.mini-tl { list-style: none; margin: 6px 0 0; display: flex; flex-direction: column; }
.mini-tl li { display: grid; grid-template-columns: 48px minmax(0, 1fr); gap: 8px; align-items: baseline; font-size: 14.5px; }
.mini-tl .link-like { min-height: 44px; }
.mini-tl li.minor { font-size: 13px; color: var(--fg-2); }
.mini-tl li.minor .link-like { font-weight: 500; color: var(--fg-2); }
.after-miss { display: flex; align-items: center; gap: 14px; }
.after-miss > .i { color: var(--warn); }
</style>
