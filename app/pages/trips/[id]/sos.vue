<script setup lang="ts">
import { directionsUrl } from '#shared/utils/geo'

const v = useTripView()
const trip = v.trip
const driver = ref(false)
const calls = computed(() => (trip.value?.sos ?? []).filter(s => s.tel))
const notes = computed(() => (trip.value?.sos ?? []).filter(s => !s.tel))

async function copyAddress() {
  const h = trip.value?.home
  if (!h) return
  const ok = await copyText([h.name, h.address].filter(Boolean).join(', '))
  toast(ok ? 'Address copied' : 'Could not copy', { tone: ok ? 'ok' : 'warn' })
}
</script>

<template>
  <div v-if="trip" class="page sos-page">
    <p class="kicker k">
      Emergency
    </p>
    <h1 class="h2">
      SOS
    </h1>

    <div class="calls">
      <a v-for="c in calls" :key="c.value" :href="`tel:${c.tel}`" class="call card" :class="{ big: c.big }">
        <span class="ic"><AppIcon name="phone" :size="c.big ? 'xl' : 'lg'" /></span>
        <span class="grow">
          <b class="num nm">{{ c.value }}</b>
          <span class="small">{{ c.label }}</span>
        </span>
      </a>
    </div>

    <template v-if="trip.home">
      <section class="card pad home">
        <div class="row top">
          <AppIcon name="bed" class="hi" />
          <div class="grow">
            <b>{{ trip.home.label }}</b>
            <p v-if="trip.home.address" class="small muted addr">
              {{ trip.home.address }}
            </p>
          </div>
        </div>
        <a class="btn primary block go" :href="directionsUrl(trip.home, 'walking')" target="_blank" rel="noopener"><AppIcon name="navigate" size="sm" />Take me home</a>
        <div class="more-acts">
          <button class="btn" type="button" @click="copyAddress">
            <AppIcon name="copy" size="sm" />Copy address
          </button>
          <button v-if="trip.driverCard?.length" class="btn gold" type="button" @click="driver = true">
            <AppIcon name="taxi" size="sm" />Show the driver
          </button>
        </div>
      </section>
      <NuxtLink class="fix" :to="`/trips/${trip.id}/settings`">
        <span class="ft"><span class="u">Wrong place? Fix the address and the pin in Trip settings</span><AppIcon name="chevr" size="sm" class="fchev" /></span>
      </NuxtLink>
    </template>

    <div v-if="notes.length" class="card pad notes">
      <div v-for="n in notes" :key="n.label" class="note">
        <b>{{ n.label }}</b>
        <span class="small muted">{{ n.value }}</span>
      </div>
    </div>

    <section v-if="trip.sosSteps?.length" class="card pad">
      <h2 class="h3">
        If something goes wrong
      </h2>
      <ol class="steps">
        <li v-for="(s, i) in trip.sosSteps" :key="i">
          {{ s }}
        </li>
      </ol>
    </section>

    <DriverCard v-model:open="driver" :lines="trip.driverCard" />
  </div>
</template>

<style scoped>
/* The 112 card keeps the light theme's deep red in both themes: white on it is 6.6:1 (dark's salmon was 2.46:1). */
.sos-page { --sos-red: #B42318; padding-top: 18px; max-width: 760px; }
.k { color: var(--bad); }
.calls { display: flex; flex-direction: column; gap: 10px; margin: 16px 0 14px; }
.call { display: flex; align-items: center; gap: 14px; padding: 14px 16px; text-decoration: none; color: var(--fg); }
.call .grow { display: flex; flex-direction: column; gap: 2px; }
.nm { font-size: 20px; }
.ic { width: 52px; height: 52px; border-radius: 50%; display: grid; place-items: center; background: var(--bad-soft); color: var(--bad); flex: none; }
.call.big { background: var(--sos-red); color: #fff; border-color: var(--sos-red); }
.call.big .ic { background: rgba(255, 255, 255, .18); color: #fff; width: 64px; height: 64px; }
.call.big .nm { font-size: 34px; }
.home { display: flex; flex-direction: column; gap: 12px; }
.hi { color: var(--accent); margin-top: 1px; }
.addr { margin-top: 2px; overflow-wrap: anywhere; }
.go { min-height: 52px; font-size: 16px; }
.more-acts { display: flex; flex-wrap: wrap; gap: 8px; }
.more-acts .btn { flex: 1 1 140px; }
.fix { display: flex; align-items: center; gap: 6px; min-height: 44px; margin: 2px 0 12px; padding: 6px 4px; font-size: 14px; font-weight: 600; line-height: 1.3; color: var(--accent); text-decoration: none; border-radius: 10px; }
.fix .u { text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1px; }
.fix:active { background: var(--surface-2); }
.fchev { display: inline-block; vertical-align: -3px; margin-left: 2px; }
.notes { display: flex; flex-direction: column; gap: 10px; margin-bottom: 14px; }
.note { display: flex; flex-direction: column; }
.steps { padding-left: 20px; display: flex; flex-direction: column; gap: 8px; margin-top: 10px; }
</style>
