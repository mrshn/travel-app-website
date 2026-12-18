<script setup lang="ts">
import type { Day, Stop, StopKind, StopTag } from '#shared/types/trip'
import { parseLatLng } from '#shared/utils/geo'
import { placeFirstClock } from '#shared/utils/places'
import { editableStops, findStop, slugify, uid } from '#shared/utils/plan'
import { socialFirstName } from '#shared/utils/social'
import { fmtClock, fmtDuration } from '#shared/utils/time'

const v = useTripView()
const route = useRoute()
const editor = useQueryState('edit')
const geo = useGeo()
/** The stop Plan scrolls to and outlines once the editor has closed after a Save or an Add (plan.vue reads it). */
const flash = useState<{ id: string } | null>('plan:flash', () => null)

const isNew = computed(() => editor.value.value === 'new')
/**
 * The stop being edited, as it is stored now. Under a version of the plan ("Full rave", "Noel & şehir") that
 * version's own copy of the stop comes first, so the form shows it and Save, a move and Delete write to that copy;
 * otherwise the stop where findStop finds it (the base plan first), as before. Only how the editor picks the copy:
 * the stored shape and findStop are unchanged.
 */
const found = computed<{ day: Day, stop: Stop, variant?: string } | null>(() => {
  const t = v.trip.value
  const id = editor.value.value
  if (!t || !id || isNew.value) return null
  const any = findStop(t, id)
  const k = v.variant.value
  if (!any || !k) return any
  for (const day of [any.day, ...t.days.filter(d => d.id !== any.day.id)]) {
    const stop = day.variants?.[k]?.stops.find(s => s.id === id)
    if (stop) return { day, stop, variant: k }
  }
  return any
})
// A group trip you can only view keeps its plan as the group made it (docs/design/2026-10-14-together.md, T22).
const open = computed(() => v.canEdit.value && (isNew.value || !!found.value))
watch(() => !!editor.value.value && !!v.trip.value && !v.canEdit.value, (refused) => {
  if (!refused) return
  toast('You can view this trip, so its plan stays as the group made it.', { tone: 'info', ms: 4000 })
  const q = { ...route.query }
  delete q.edit
  void navigateTo({ query: q }, { replace: true })
}, { immediate: true })

// ---------- saying in a group trip's chat what changed ----------
const tg = useTripGroup()
/** "Fri 9": a day of the plan, short. */
function dayShort(dayId: string): string {
  const d = v.trip.value?.days.find(x => x.id === dayId)
  return d ? `${fmtDate(d.date, 'weekday')} ${Number(d.date.slice(8, 10))}` : ''
}
/** One line for the chat: "Ali added “Gelato” on Fri 9", "… moved “X” to Sat 10", "… changed “X” to 17:30". */
function changeLine(before: { stop: Stop, dayId: string } | null, after: Stop, dayId: string): string {
  const who = socialFirstName(tg.me.value?.name ?? '')
  const what = `“${after.title}”`
  if (!before) return `${who} added ${what} on ${dayShort(dayId)}`
  const timeMoved = before.stop.start !== after.start
  if (before.dayId !== dayId) return `${who} moved ${what} to ${dayShort(dayId)}${timeMoved ? ` at ${fmtClock(after.start)}` : ''}`
  if (timeMoved) return `${who} changed ${what} to ${fmtClock(after.start)}`
  return `${who} changed ${what}`
}
/** What a change to a stop is about (not the bookkeeping, as a time label or an empty place). */
const gist = (s: Stop) => JSON.stringify([s.title, s.start, s.end ?? null, s.kind, s.tip ?? '', s.cost ?? '', [...(s.tags ?? [])].sort(), !!s.minor, s.place ? [s.place.name, s.place.lat, s.place.lng] : null])

interface FormState {
  title: string
  dayId: string
  start: string
  end: string
  kind: StopKind
  tip: string
  cost: string
  placeName: string
  lat: number | null
  lng: number | null
  tags: StopTag[]
  minor: boolean
  /** The saved place a new stop was added from (Stop.placeId): it stamps that place when done. */
  placeId: string
}

const f = reactive<FormState>({ title: '', dayId: '', start: '10:00', end: '', kind: 'sight', tip: '', cost: '', placeName: '', lat: null, lng: null, tags: [], minor: false, placeId: '' })
const paste = ref('')
const pasteError = ref(false)
const fitKey = ref(0)

const toInput = (m?: number) => (m === undefined ? '' : fmtClock(m))
function fromInput(s: string): number | undefined {
  if (!s) return undefined
  const [h, m] = s.split(':').map(Number)
  const min = (h ?? 0) * 60 + (m ?? 0)
  // Small hours belong to the night before.
  return min < 300 ? min + 1440 : min
}

/**
 * Where a new stop starts: a photo spot at the first time of its best light (on today's day only while that
 * is still ahead); otherwise on today's day the next half hour after now, and on any other day 10:00.
 */
function defaultStart(dayId: string, bestTime?: string): string {
  const today = v.today.value?.view.day.id === dayId ? v.moment.value?.minutes : undefined
  const best = placeFirstClock(bestTime)
  // A best time in the small hours (before 05:00) is that night, after midnight.
  const bestMin = best === null ? null : best < 300 ? best + 1440 : best
  if (bestMin !== null && (today === undefined || bestMin > today)) return fmtClock(bestMin)
  if (today !== undefined) return fmtClock(Math.floor(today / 30) * 30 + 30)
  return '10:00'
}

/** The form for a stored stop (what the editor shows for it). */
function formOf(s: Stop, dayId: string): FormState {
  return {
    title: s.title,
    dayId,
    start: toInput(s.start),
    end: toInput(s.end),
    kind: s.kind,
    tip: s.tip ?? '',
    cost: s.cost ?? '',
    placeName: s.place?.name ?? '',
    lat: s.place?.lat ?? null,
    lng: s.place?.lng ?? null,
    tags: [...(s.tags ?? [])],
    minor: !!s.minor,
    placeId: s.placeId ?? '',
  }
}

// ---------- unsaved edits: a stray tap, a swipe, Escape or × asks before it drops what you typed ----------
/** The form (and a typed link) as text, to tell whether anything changed since the editor opened. */
const snap = () => JSON.stringify([f, paste.value])
const baseline = ref('')
/** "Discard your changes?" shows in the footer instead of closing. */
const asking = ref(false)
const keepBtn = ref<HTMLButtonElement | null>(null)
let beforeAsk: HTMLElement | null = null

// ---------- Delete: a deliberate second tap, never a double tap ----------
const armed = ref(false)
let armedAt = 0
let armTimer: ReturnType<typeof setTimeout> | undefined
function disarm() {
  clearTimeout(armTimer)
  armTimer = undefined
  armed.value = false
}

/** The last start the form held: moving Starts moves Ends by as much (see the watch below). */
let lastStart: number | undefined
/** Starts and Ends as the form opened ("10:00|"): a new stop's overlap line waits until you change them. */
const timesAtOpen = ref('')

/** The form as it opened on a stored stop: Save compares each field with it to tell what you changed. */
let opened: FormState | null = null

function load() {
  const t = v.trip.value
  opened = null
  asking.value = false
  disarm()
  if (!t || !open.value) return
  paste.value = ''
  pasteError.value = false
  if (found.value) {
    opened = formOf(found.value.stop, found.value.day.id)
    Object.assign(f, formOf(found.value.stop, found.value.day.id))
  }
  else {
    const qDay = typeof route.query.day === 'string' ? route.query.day : undefined
    const dayId = t.days.find(d => d.id === qDay)?.id ?? v.today.value?.view.day.id ?? t.days[0]?.id ?? ''
    Object.assign(f, { title: '', dayId, start: defaultStart(dayId), end: '', kind: 'sight', tip: '', cost: '', placeName: '', lat: null, lng: null, tags: [], minor: false, placeId: '' })
    const from = typeof route.query.from === 'string' ? route.query.from : ''
    if (from.startsWith('place:')) {
      const p = t.places?.find(x => x.id === from.slice(6))
      if (p) {
        f.title = p.name
        f.kind = p.category === 'food' ? 'food' : 'sight'
        f.tip = [p.text, p.bestTime ? `Best: ${p.bestTime}` : ''].filter(Boolean).join(' ')
        f.cost = p.price ?? ''
        f.placeName = p.place?.name ?? p.name
        f.lat = p.place?.lat ?? null
        f.lng = p.place?.lng ?? null
        f.placeId = p.id
        if (p.category === 'photo') f.start = defaultStart(dayId, p.bestTime)
      }
    }
    // An opener may name the start ("?at=14:30"); a preview's "?at=2026-10-09T16:40" on Now is not a start.
    const at = route.query.at
    if (typeof at === 'string' && /^\d{1,2}:\d{2}$/.test(at)) f.start = at.padStart(5, '0')
  }
  lastStart = fromInput(f.start)
  timesAtOpen.value = `${f.start}|${f.end}`
  baseline.value = snap()
  fitKey.value++
}
watch(() => [editor.value.value, v.trip.value?.id], load, { immediate: true })

const dayStops = computed(() => {
  const t = v.trip.value
  const day = t?.days.find(d => d.id === f.dayId)
  return day ? editableStops(day, v.variant.value) : []
})

const markers = computed(() => {
  const ctx = dayStops.value
    .filter(s => s.place && s.id !== found.value?.stop.id)
    .map(s => ({ id: s.id, lat: s.place!.lat, lng: s.place!.lng, title: s.title, kind: s.kind, state: 'place', icon: stopIcon(s) }))
  if (f.lat !== null && f.lng !== null) ctx.push({ id: 'pick', lat: f.lat, lng: f.lng, title: f.placeName || 'Here', kind: f.kind, state: 'next', icon: 'pin' })
  return ctx
})

function onPick(p: { lat: number, lng: number }) {
  f.lat = p.lat
  f.lng = p.lng
  if (!f.placeName) f.placeName = f.title || 'Pinned place'
}

function useMine() {
  const fx = geo.fix.value
  if (fx) {
    onPick({ lat: +fx.lat.toFixed(6), lng: +fx.lng.toFixed(6) })
    fitKey.value++
  }
  else {
    geo.start()
    toast('Finding you… tap again in a moment')
  }
}

function applyPaste() {
  const p = parseLatLng(paste.value)
  pasteError.value = !p
  if (p) {
    onPick(p)
    fitKey.value++
    paste.value = ''
  }
}

function clearPlace() {
  f.lat = null
  f.lng = null
  f.placeName = ''
}

function toggleTag(t: StopTag) {
  f.tags = f.tags.includes(t) ? f.tags.filter(x => x !== t) : [...f.tags, t]
}

const startMin = computed(() => fromInput(f.start))
const endMin = computed(() => fromInput(f.end))
const valid = computed(() => f.title.trim().length > 0 && startMin.value !== undefined && !!f.dayId)
const endBeforeStart = computed(() => endMin.value !== undefined && startMin.value !== undefined && endMin.value <= startMin.value)

/** Where a plan day ends: 05:00 the next morning (fromInput counts the small hours as that night). */
const DAY_END = 1740
/**
 * Moving Starts keeps the stop's length: Ends moves by as much, unless that would take it past 05:00 the next
 * morning; then Ends stays, and the duration line shows the new length.
 */
watch(() => f.start, (val) => {
  const s = fromInput(val)
  if (s === undefined) return
  const prev = lastStart
  lastStart = s
  if (prev === undefined || s === prev) return
  const e = fromInput(f.end)
  if (e === undefined || e <= prev) return
  const next = e + (s - prev)
  if (next > s && next < DAY_END) f.end = toInput(next)
})

/** "1 h 15 min", while the end is after the start. */
const duration = computed(() => (startMin.value !== undefined && endMin.value !== undefined && endMin.value > startMin.value ? fmtDuration(endMin.value - startMin.value) : ''))
/** The small-hours rule, said only when a time before 05:00 is in the form. */
const nightHint = computed(() => [f.start, f.end].some(t => /^0[0-4]:/.test(t)))
/**
 * Another stop of the chosen day (in the version you see) that these times run into: "Overlaps Siesta, 14:30 to
 * 17:15". It only informs; small logistics steps and stops with no end are left out.
 */
const overlap = computed(() => {
  const s = startMin.value
  if (s === undefined) return ''
  // A new stop's start is the app's guess until you change a time: nothing to warn about yet.
  if (isNew.value && `${f.start}|${f.end}` === timesAtOpen.value) return ''
  const e = endMin.value !== undefined && endMin.value > s ? endMin.value : undefined
  const self = found.value?.stop.id
  const hits = dayStops.value
    .filter(o => o.id !== self && !o.minor && o.end !== undefined && o.end > o.start
      && (e !== undefined ? o.start < e && s < o.end : o.start <= s && s < o.end))
    .sort((a, b) => a.start - b.start)
  const o = hits[0]
  if (!o) return ''
  const more = hits.length > 1 ? `, and ${hits.length - 1} more` : ''
  return `Overlaps ${o.title}, ${fmtClock(o.start)} to ${fmtClock(o.end!)}${more}`
})

const endId = useId()
const endErrId = useId()
const endInput = ref<HTMLInputElement | null>(null)
/** What the editor says to a screen reader (a refused Save, the delete step, the discard question). */
const said = ref('')
function say(text: string) {
  said.value = ''
  void nextTick(() => {
    said.value = text
  })
}

const sameTags = (a: StopTag[], b: StopTag[]) => [...a].sort().join() === [...b].sort().join()

/**
 * What Save writes for a stop being edited: each field you changed (compared with the form as it opened) from the
 * form, every other field from the stop as it is stored now, so an edit that came from another phone meanwhile is
 * kept. The place (name and pin) counts as one field. If that would put the end at or before the start, the times
 * are taken from the form as a pair, as you saw them.
 */
function merged(stored: FormState): FormState {
  const o = opened
  if (!o) return { ...f, tags: [...f.tags] }
  const placeChanged = f.placeName !== o.placeName || f.lat !== o.lat || f.lng !== o.lng
  const m: FormState = {
    title: f.title !== o.title ? f.title : stored.title,
    dayId: f.dayId !== o.dayId ? f.dayId : stored.dayId,
    start: f.start !== o.start ? f.start : stored.start,
    end: f.end !== o.end ? f.end : stored.end,
    kind: f.kind !== o.kind ? f.kind : stored.kind,
    tip: f.tip !== o.tip ? f.tip : stored.tip,
    cost: f.cost !== o.cost ? f.cost : stored.cost,
    placeName: placeChanged ? f.placeName : stored.placeName,
    lat: placeChanged ? f.lat : stored.lat,
    lng: placeChanged ? f.lng : stored.lng,
    tags: [...(sameTags(f.tags, o.tags) ? stored.tags : f.tags)],
    minor: f.minor !== o.minor ? f.minor : stored.minor,
    placeId: stored.placeId,
  }
  const s = fromInput(m.start)
  const e = fromInput(m.end)
  if (s === undefined || (e !== undefined && e <= s)) {
    m.start = f.start
    m.end = f.end
  }
  return m
}

function save() {
  const t = v.trip.value
  if (!t || !valid.value || endBeforeStart.value) return
  const cur = found.value
  const base: Stop = cur ? { ...cur.stop } : { id: `${slugify(f.title)}-${uid('s').slice(-5)}`, start: 0, timeLabel: '', kind: f.kind, title: '', custom: true }
  // A stop added from a saved place is that place: done, it stamps it, and the place reads "In your plan".
  if (!cur && f.placeId && t.places?.some(p => p.id === f.placeId)) base.placeId = f.placeId
  const m = cur ? merged(formOf(cur.stop, cur.day.id)) : f
  const start = fromInput(m.start)!
  const next: Stop = {
    ...base,
    title: m.title.trim(),
    start,
    end: fromInput(m.end),
    timeLabel: fmtClock(start),
    kind: m.kind,
    tip: m.tip.trim() || undefined,
    cost: m.cost.trim() || undefined,
    tags: m.tags.length ? m.tags : undefined,
    minor: m.minor || undefined,
    place: m.lat !== null && m.lng !== null ? { name: m.placeName.trim() || m.title.trim(), lat: m.lat, lng: m.lng, query: base.place?.query } : null,
  }
  if (next.end === undefined) delete next.end
  const variant = v.variant.value
  const before = cur ? { stop: cur.stop, dayId: cur.day.id } : null
  const changed = !before || before.dayId !== m.dayId || gist(before.stop) !== gist(next)
  if (cur && cur.day.id !== m.dayId) {
    v.trips.moveStop(t.id, cur.day.id, m.dayId, cur.variant ?? variant, next)
  }
  else {
    v.trips.upsertStop(t.id, m.dayId, cur?.variant ?? variant, next)
  }
  if (tg.isGroup.value && changed) tg.announce(changeLine(before, next, m.dayId))
  // `saved`: the first save of an offline spell says it is kept on this phone (online, the words are as before).
  toast(cur ? 'Stop updated' : 'Stop added to your plan', { tone: 'ok', saved: true })
  void closeAfterSave(next.id, m.dayId)
}

/** The keyboard's Done on What hides the keyboard (it does not save and close): Save stays one tap away. */
function doneTyping(e: KeyboardEvent) {
  if (e.isComposing) return
  e.preventDefault()
  ;(e.target as HTMLInputElement).blur()
}

/** A tap on Save (or Enter) while the end is before the start: focus goes to Ends, and the reason is said. */
function trySave() {
  if (endBeforeStart.value) {
    endInput.value?.focus()
    say('The end is before the start.')
    return
  }
  save()
}

const router = useRouter()
const stopSheet = useQueryState('stop')
/** Runs a navigation and resolves once it has finished (or after 800 ms, if none came). */
function afterNav(go: () => unknown): Promise<void> {
  return new Promise((resolve) => {
    let off = () => {}
    const timer = setTimeout(() => {
      off()
      resolve()
    }, 800)
    off = router.afterEach(() => {
      clearTimeout(timer)
      off()
      resolve()
    })
    go()
  })
}

/**
 * After a Save or an Add the editor and the stop sheet under it close, each the way its own close does it (back
 * in history when it was opened on top of this page, so Back afterwards reopens neither). On Plan the day shown
 * then becomes the stop's day, and Plan scrolls to the stop and outlines it.
 */
async function closeAfterSave(id: string, dayId: string) {
  const onPlan = /\/plan\/?$/.test(route.path)
  await afterNav(() => editor.close())
  if (stopSheet.value) await afterNav(() => stopSheet.close())
  if (!onPlan) return
  if (route.query.day !== dayId) await router.replace({ query: { ...route.query, day: dayId } })
  flash.value = { id }
}

/** The plan version the stop being edited sits in ("Sat 10"), when it sits in one: Delete removes it from that one. */
const versionLabel = computed(() => {
  const k = found.value?.variant
  return k ? v.trip.value?.variant?.options.find(o => o.id === k)?.label ?? '' : ''
})

/**
 * Delete takes two taps: the first turns the button into a red "Tap again to delete" for 4 s (Keep beside it backs
 * out), the second deletes. A second tap within 400 ms of the first is ignored, so a double tap never deletes.
 */
function tapDelete() {
  if (!armed.value) {
    armed.value = true
    armedAt = performance.now()
    clearTimeout(armTimer)
    armTimer = setTimeout(disarm, 4000)
    say(versionLabel.value ? `Delete from the ${versionLabel.value} version? Tap again to delete.` : 'Tap again to delete.')
    return
  }
  if (performance.now() - armedAt < 400) return
  disarm()
  remove()
}
const delBtn = ref<HTMLButtonElement | null>(null)
/** Keep, next to an armed Delete: it goes back to "Delete stop" at once, and focus with it. */
function keepStop() {
  disarm()
  say('Not deleted.')
  void nextTick(() => delBtn.value?.focus({ preventScroll: true }))
}
onBeforeUnmount(disarm)

// ---------- closing with unsaved edits ----------
const dirty = computed(() => open.value && snap() !== baseline.value)
/** The sheet asks to close (backdrop, a swipe down, Escape, × or Cancel): with unsaved edits it asks first. */
function requestClose() {
  if (!dirty.value) {
    editor.close()
    return
  }
  if (!asking.value) {
    const a = document.activeElement
    beforeAsk = a instanceof HTMLElement ? a : null
    disarm()
    asking.value = true
    say('Discard your changes?')
  }
  void nextTick(() => keepBtn.value?.focus())
}
function keepEditing() {
  asking.value = false
  const back = beforeAsk
  beforeAsk = null
  void nextTick(() => {
    if (back?.isConnected) back.focus({ preventScroll: true })
  })
}
function discard() {
  asking.value = false
  beforeAsk = null
  baseline.value = snap()
  editor.close()
}

function remove() {
  const t = v.trip.value
  if (!t || !found.value) return
  const title = found.value.stop.title
  v.trips.removeStop(t.id, found.value.day.id, found.value.variant ?? v.variant.value, found.value.stop.id)
  if (tg.isGroup.value) tg.announce(`${socialFirstName(tg.me.value?.name ?? '')} removed “${title}”`)
  toast('Stop deleted')
  const q = { ...route.query }
  delete q.edit
  delete q.stop
  navigateTo({ query: q }, { replace: true })
}
</script>

<template>
  <BottomSheet :open="open" :title="isNew ? 'Add a stop' : 'Edit stop'" size="lg" :guarded="dirty" @close="requestClose">
    <form class="form" @submit.prevent="trySave">
      <label class="field">
        <span>What</span>
        <input v-model="f.title" class="input" required placeholder="e.g. Aperitivo at a rooftop bar" autocomplete="off" enterkeyhint="done" @keydown.enter="doneTyping">
      </label>

      <label class="field">
        <span>Day</span>
        <span class="daysel">
          <select v-model="f.dayId" class="select">
            <option v-for="d in v.trip.value?.days ?? []" :key="d.id" :value="d.id">{{ fmtDate(d.date, 'short') }} · {{ d.label }}</option>
          </select>
          <AppIcon name="chev" size="sm" class="daysel-chev" />
        </span>
      </label>

      <div class="when">
        <div class="times">
          <label class="field">
            <span>Starts</span>
            <input v-model="f.start" class="input num" type="time" required>
          </label>
          <div class="field">
            <label class="lab" :for="endId">Ends <span class="hint">(optional)</span></label>
            <input
              :id="endId"
              ref="endInput"
              v-model="f.end"
              class="input num"
              type="time"
              :aria-invalid="endBeforeStart || undefined"
              :aria-describedby="endBeforeStart ? endErrId : undefined"
            >
            <p v-if="endBeforeStart" :id="endErrId" class="small bad">
              The end is before the start.
            </p>
          </div>
        </div>
        <p v-if="duration" class="tline dur small">
          <AppIcon name="clock" size="sm" /><span class="tnum">{{ duration }}</span>
        </p>
        <p v-if="overlap" class="tline small">
          <AppIcon name="info" size="sm" /><span>{{ overlap }}</span>
        </p>
        <p v-if="nightHint" class="small faint">
          Times before 05:00 count as that night (after midnight).
        </p>
      </div>

      <div class="field">
        <span>Type</span>
        <div class="seg block kinds" role="group" aria-label="Type">
          <button v-for="k in KINDS" :key="k" type="button" :aria-pressed="f.kind === k" @click="f.kind = k">
            <AppIcon :name="KIND_META[k].icon" size="sm" /><span>{{ KIND_META[k].short }}</span>
          </button>
        </div>
      </div>

      <div class="field">
        <span>Where</span>
        <div class="mapbox">
          <ClientOnly>
            <MapView
              :markers="markers"
              :home="v.trip.value?.home"
              :you="geo.fix.value"
              :fit-key="fitKey"
              pick
              label="Pick a place"
              @pick="onPick"
            />
          </ClientOnly>
          <span class="maphint small">Tap the map to drop the pin</span>
        </div>
        <div class="row wrap">
          <button class="btn sm" type="button" @click="useMine">
            <AppIcon name="locate" size="sm" />Where I am
          </button>
          <button v-if="f.lat !== null" class="btn sm plain" type="button" @click="clearPlace">
            <AppIcon name="x" size="sm" />No place
          </button>
          <span v-if="f.lat !== null" class="small faint num">{{ f.lat.toFixed(4) }}, {{ f.lng?.toFixed(4) }}</span>
        </div>
        <div class="row">
          <input v-model="paste" class="input grow" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="off" placeholder="…or paste a Google Maps link / “41.90, 12.49”" @keydown.enter.prevent="applyPaste">
          <button class="btn" type="button" :disabled="!paste" @click="applyPaste">
            Use
          </button>
        </div>
        <p v-if="pasteError" class="small bad">
          No coordinates in that. In Google Maps, long-press the spot and copy the numbers.
        </p>
        <input v-if="f.lat !== null" v-model="f.placeName" class="input" placeholder="Place name">
      </div>

      <label class="field">
        <span>Notes & tips</span>
        <textarea v-model="f.tip" class="textarea" rows="3" placeholder="Opening hours, what to order, how to get in…" />
      </label>

      <div class="form-grid">
        <label class="field">
          <span>Cost</span>
          <input v-model="f.cost" class="input" placeholder="e.g. €12 or Free">
        </label>
        <div class="field">
          <span>Tags</span>
          <div class="row wrap tags">
            <button type="button" class="chip" :aria-pressed="f.tags.includes('must')" @click="toggleTag('must')">
              Must
            </button>
            <button type="button" class="chip" :aria-pressed="f.tags.includes('optional')" @click="toggleTag('optional')">
              Optional
            </button>
            <button type="button" class="chip" :aria-pressed="f.tags.includes('skipIfTired')" @click="toggleTag('skipIfTired')">
              Skip if tired
            </button>
          </div>
        </div>
      </div>

      <label class="row minor">
        <input v-model="f.minor" type="checkbox" class="check">
        <span><b>Small logistics step</b><br><span class="small muted">Shown compact and not counted in your progress.</span></span>
      </label>
    </form>
    <template #footer>
      <div class="ef">
        <p class="sr-only" aria-live="assertive">
          {{ said }}
        </p>
        <template v-if="asking">
          <p class="ef-line">
            Discard your changes?
          </p>
          <div class="ef-row">
            <button ref="keepBtn" class="btn ghost ef-half" type="button" @click="keepEditing">
              Keep editing
            </button>
            <button class="btn danger ef-half" type="button" @click="discard">
              Discard
            </button>
          </div>
        </template>
        <template v-else>
          <p v-if="armed && versionLabel" class="ef-line small">
            Delete from the {{ versionLabel }} version?
          </p>
          <div class="ef-row">
            <button v-if="!isNew" ref="delBtn" class="btn del" :class="{ armed }" type="button" @click="tapDelete">
              {{ armed ? 'Tap again to delete' : 'Delete stop' }}
            </button>
            <span class="grow" />
            <button v-if="armed" class="btn ghost" type="button" @click="keepStop">
              Keep
            </button>
            <button v-else class="btn ghost" type="button" @click="requestClose">
              Cancel
            </button>
            <button
              v-if="!armed"
              class="btn primary save"
              type="button"
              :disabled="!valid"
              :aria-disabled="endBeforeStart ? 'true' : undefined"
              @click="trySave"
            >
              <AppIcon name="check" size="sm" />{{ isNew ? 'Add stop' : 'Save' }}
            </button>
          </div>
        </template>
      </div>
    </template>
  </BottomSheet>
</template>

<style scoped>
.form { padding: 4px 16px 20px; display: flex; flex-direction: column; gap: 16px; }
.kinds { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); }
.kinds button { flex-direction: column; gap: 2px; min-height: 52px; padding: 4px 2px; font-size: 12px; }
@media (max-width: 480px) { .kinds { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
.mapbox { position: relative; height: 230px; border-radius: 14px; overflow: hidden; border: 1px solid var(--line); }
.maphint { position: absolute; left: 10px; top: 10px; z-index: 500; padding: 4px 10px; border-radius: 999px; background: var(--surface); box-shadow: var(--shadow); pointer-events: none; font-weight: 600; }
.tags { gap: 6px; }
.tags .chip { min-height: 34px; border-color: var(--line); background: var(--surface); }
.minor { align-items: flex-start; gap: 12px; cursor: pointer; }
.bad { color: var(--bad); font-weight: 600; }

/* The Day select: 48 px, as tall as the time fields, with its own chevron (WebKit ignores a native select's height). */
.daysel { position: relative; display: block; font-size: 16px; font-weight: 400; color: var(--fg); }
.daysel .select { appearance: none; -webkit-appearance: none; height: 48px; min-height: 48px; padding: 0 40px 0 12px; line-height: 46px; text-overflow: ellipsis; white-space: nowrap; overflow: hidden; }
.daysel-chev { position: absolute; right: 14px; top: 50%; transform: translateY(-50%); color: var(--fg-2); pointer-events: none; }

/* Starts and Ends side by side at every width, the lines about them underneath. */
.when { display: flex; flex-direction: column; gap: 8px; }
.times { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; align-items: start; }
.times .input { min-height: 48px; }
.lab { font-size: 13px; font-weight: 650; color: var(--fg-2); }
.lab .hint { font-size: 12.5px; color: var(--fg-3); font-weight: 400; }
.tline { display: flex; align-items: flex-start; gap: 8px; color: var(--fg-2); font-weight: 600; }
.tline .i { flex: none; margin-top: 1px; color: var(--fg-3); }

/* The footer: Delete stop as a quiet text button, Cancel and Save on the right; one line down to 320 px. Armed, it
   reads "Tap again to delete" in red, with Keep on the right in place of Cancel and Save. */
.ef { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 10px; }
.ef-row { display: flex; align-items: center; gap: 10px; }
.ef-line { font-size: 15px; font-weight: 650; color: var(--fg); }
.ef-line.small { font-size: 14px; color: var(--bad); }
.ef-half { flex: 1 1 0; }
.del { background: transparent; color: var(--bad); padding: 0 10px; margin-left: -10px; }
.del.armed { background: var(--bad); color: var(--bg); margin-left: 0; padding: 0 16px; }
@media (hover: hover) { .del:not(.armed):hover { background: var(--bad-soft); } }
/* Save says why it cannot save yet when tapped (the end is before the start), so it stays tappable. */
.save[aria-disabled="true"] { pointer-events: auto; }
@media (max-width: 360px) {
  .ef-row { gap: 8px; }
  .ef-row .btn { padding: 0 12px; }
  .ef-row .del:not(.armed) { padding: 0 8px; margin-left: -8px; }
}
</style>
