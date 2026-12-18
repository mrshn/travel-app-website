<script setup lang="ts">
import type { Booking } from '#shared/types/trip'

const v = useTripView()
const trip = v.trip
const today = computed(() => v.moment.value?.local.date ?? '')
const open = ref<string | null>(null)
/** Once the trip has started, what is done comes first, as a record rather than a live checkbox (no scroll slip unticks it). */
const live = computed(() => !!v.moment.value && v.moment.value.phase !== 'before')

const groups = computed(() => {
  const t = trip.value
  if (!t) return []
  const done = (b: Booking) => !!v.progress.value.bookings[b.id]
  const byDue = (a: Booking, b: Booking) => (a.due ?? '9999').localeCompare(b.due ?? '9999')
  const now = t.bookings.filter(b => !done(b) && (b.asap || (b.due && b.due <= today.value))).sort(byDue)
  const later = t.bookings.filter(b => !done(b) && !now.includes(b)).sort(byDue)
  const finished = t.bookings.filter(done)
  const list = [
    { key: 'now', title: 'Do now', items: now },
    { key: 'later', title: 'Coming up', items: later },
  ]
  const doneGroup = { key: 'done', title: 'Done', items: finished }
  return (live.value ? [doneGroup, ...list] : [...list, doneGroup]).filter(g => g.items.length)
})
const s = computed(() => v.summary.value?.bookings ?? { total: 0, done: 0 })
const actions = useTripActions()

/** Ticks or unticks it; a tick says "Booked. One less thing." with "Log €25" when it has one price, and Undo. */
function toggle(b: Booking) {
  actions.tickBooking(b)
}
/** On purpose, from the open card: it goes back to the to-dos, and the toast offers Undo. */
function notDone(b: Booking) {
  open.value = null
  actions.tickBooking(b, false)
}
/** A ticked booking moves to Done and the next slides into its place: the second tap of a double tap leaves it. */
const tapOk = tapGuard()
function guard(e: MouseEvent) {
  if (!tapOk(e)) e.preventDefault()
}
</script>

<template>
  <div v-if="trip" class="page bookings" :class="{ live }">
    <header class="head">
      <div class="grow">
        <p class="kicker">
          {{ live ? 'On this trip' : 'Before you go' }}
        </p>
        <h1 class="h2">
          Bookings
        </h1>
      </div>
      <ProgressRing :size="64" :stroke="8" :total="s.total" :segments="[{ value: s.done, color: 'var(--ok)' }]" :label="`${s.done} of ${s.total} done`">
        <b class="num small">{{ s.done }}/{{ s.total }}</b>
      </ProgressRing>
    </header>

    <div v-if="!trip.bookings.length" class="card empty">
      <AppIcon name="ticket" />
      <h3>No bookings</h3>
      <p>Tickets and reservations you need to make show up here.</p>
    </div>

    <section v-for="g in groups" :key="g.key">
      <div class="sec-h">
        <h2>{{ g.title }}</h2>
        <span class="aside">{{ g.items.length }}</span>
      </div>
      <div class="list">
        <article v-for="b in g.items" :key="b.id" class="card bk" :class="{ done: g.key === 'done' }">
          <div class="bk-main">
            <span v-if="live && g.key === 'done'" class="bk-check bk-ok" aria-hidden="true">
              <span class="ok-box"><AppIcon name="check" size="sm" /></span>
            </span>
            <label v-else class="bk-check">
              <input type="checkbox" class="check" :checked="g.key === 'done'" :aria-label="`${b.title}: done`" @click="guard" @change="toggle(b)">
            </label>
            <button type="button" class="bk-txt" :aria-expanded="open === b.id" @click="open = open === b.id ? null : b.id">
              <span class="row wrap chips">
                <span v-if="g.key !== 'done'" class="chip" :class="dueInfo(b, today).tone">{{ dueInfo(b, today).text }}</span>
                <span v-else class="chip t-ok"><AppIcon v-if="!live" name="check" />Done</span>
                <span v-if="b.key" class="chip t-plain">{{ b.key }}</span>
              </span>
              <b class="bk-t">{{ b.title }}</b>
              <span v-if="b.cost" class="small muted num">{{ b.cost }}</span>
            </button>
            <div v-if="b.scene" class="bk-pic art-frame">
              <SceneArt class="scene" :scene="b.scene.scene" :tod="b.scene.tod" />
            </div>
          </div>
          <div v-if="open === b.id || g.key === 'now'" class="bk-more">
            <p v-if="b.detail" class="small">
              {{ b.detail }}
            </p>
            <div v-if="b.links?.length" class="row wrap">
              <a v-for="l in b.links" :key="l.url" class="btn xs ghost" :href="l.url" target="_blank" rel="noopener">
                <AppIcon name="ext" size="xs" />{{ l.label }}
              </a>
            </div>
            <button v-if="live && g.key === 'done'" type="button" class="undone" @click="notDone(b)">
              Mark as not done
            </button>
          </div>
        </article>
      </div>
    </section>

    <section v-if="trip.bookingTips?.length">
      <div class="sec-h">
        <h2>If something goes wrong</h2>
      </div>
      <div class="tips">
        <div v-for="c in trip.bookingTips" :key="c.title" class="card pad tip">
          <h3 class="h3 row">
            <AppIcon :name="c.icon" size="sm" />{{ c.title }}
          </h3>
          <ul>
            <li v-for="(it, i) in c.items" :key="i">
              <AppIcon :name="it.icon" size="sm" /><span>{{ it.text }}</span>
            </li>
          </ul>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.bookings { padding-top: 18px; }
.head { display: flex; align-items: center; gap: 12px; }
.list { display: flex; flex-direction: column; gap: 10px; }
.bk { overflow: hidden; }
.bk-main { display: flex; align-items: flex-start; gap: 12px; padding: 14px; }
/* A 44 px target around the 24 px box, drawn where the box was. */
.bk-check { flex: none; display: grid; place-items: center; width: 44px; height: 44px; margin: -8px -10px -12px -10px; cursor: pointer; }
.bk-txt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 5px; text-align: left; background: none; border: 0; padding: 0; color: var(--fg); }
.chips { gap: 6px; }
.bk-t { font-size: 15.5px; line-height: 1.35; }
.bk-pic { width: 64px; height: 64px; border-radius: 12px; flex: none; }
.bk-more { padding: 0 14px 14px 50px; display: flex; flex-direction: column; gap: 10px; }
.bk.done .bk-t { color: var(--fg-3); }
/* During the trip, Done is the record you look things up in: full ink, and a check that is not a control. */
.live .bk.done .bk-t { color: var(--fg); }
.bk-ok { cursor: default; }
.ok-box { display: grid; place-items: center; width: 24px; height: 24px; border-radius: 8px; background: var(--ok); color: var(--ok-ink); }
.undone { align-self: flex-start; min-height: 44px; margin: -6px 0 -12px -4px; padding: 0 4px; background: none; border: 0; border-radius: 8px; color: var(--fg-2); font: inherit; font-size: 14px; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
.undone:active { color: var(--fg); background: var(--surface-2); }
/* At 320 px the picture gives its width to the title, so titles keep to two lines. */
@media (max-width: 359px) {
  .live .bk-pic { display: none; }
}
.tips { display: grid; gap: 12px; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); }
.tip h3 { gap: 8px; }
.tip ul { list-style: none; display: flex; flex-direction: column; gap: 8px; margin-top: 10px; }
.tip li { display: flex; gap: 10px; font-size: 14px; }
.tip li .i { color: var(--gold-ink); margin-top: 2px; }
</style>
