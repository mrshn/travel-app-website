<script setup lang="ts">
import type { Trip, TripProgress } from '#shared/types/trip'
import { emptyProgress } from '#shared/utils/plan'
import { mergeProgress } from '#shared/utils/sync'
import { appInstalled } from '~/components/InstallCard.vue'

const trips = useTrips()
const store = useProgressStore()
const gmaps = useGoogleMaps()
const mapNote = computed(() => {
  if (!gmaps.key) return 'Google Maps isn’t set up in this copy of the app.'
  if (gmaps.provider.value === 'osm') return 'A clean map that’s saved for offline use as you look around. Leave-by times still come from Google when you’re online.'
  if (gmaps.tilesWork.value === false) return 'Google Maps isn’t answering yet (the key needs the Map Tiles API and billing), so the OpenStreetMap map shows instead.'
  return 'Shops, restaurants and transit from Google, with real walking and transit times for “leave by”. Offline, the map shows the areas you looked at with OpenStreetMap on.'
})
const { choice } = useTheme()
const fileInput = ref<HTMLInputElement | null>(null)

function exportAll() {
  const data = { app: 'travels', version: 1, exportedAt: new Date().toISOString(), trips: trips.trips.value, progress: store.value }
  downloadFile(`travels-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data, null, 1))
}

function isTrip(x: unknown): x is Trip {
  const t = x as Trip
  return !!t && typeof t.id === 'string' && typeof t.start === 'string' && typeof t.end === 'string' && Array.isArray(t.days) && typeof t.timezone === 'string'
}

async function importFile(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (!file) return
  try {
    const data = JSON.parse(await file.text()) as { app?: string, trips?: unknown[], progress?: Record<string, TripProgress> }
    const incoming = (data.trips ?? []).filter(isTrip)
    if (!incoming.length) throw new Error('no trips')
    let added = 0
    let replaced = 0
    const list = [...trips.trips.value]
    for (const t of incoming) {
      const i = list.findIndex(x => x.id === t.id)
      if (i >= 0) {
        list[i] = { ...t, bookings: t.bookings ?? [], packing: t.packing ?? [] }
        replaced++
      }
      else {
        list.push({ ...t, bookings: t.bookings ?? [], packing: t.packing ?? [] })
        added++
      }
      // What you did merges with what the backup holds (costs and stamps record by record, the newer copy
      // winning), so an older backup never takes away newer ticks, costs or stamps made on this device.
      const p = data.progress?.[t.id]
      if (p && typeof p === 'object' && !Array.isArray(p)) {
        // With nothing here yet, merged into an empty one all the same: a hand-edited backup whose costs or stamps
        // are lists (not records by id) would otherwise swallow every cost and stamp added after it.
        store.value[t.id] = mergeProgress(store.value[t.id] ?? emptyProgress(), p)
      }
    }
    trips.replaceAll(list)
    toast(`Imported: ${added} new, ${replaced} updated`, { tone: 'ok' })
  }
  catch {
    toast('That file is not a Travels backup', { tone: 'warn' })
  }
  finally {
    if (fileInput.value) fileInput.value.value = ''
  }
}

/** Sample trips not on this device yet (a copy keeps the sample's id and seedId). */
const samples = computed(() => SEED_TRIPS.filter(s => !trips.trips.value.some(t => t.id === s.id || (!!t.seedId && t.seedId === (s.seedId ?? s.id)))))
function addSample(seedId: string) {
  const t = trips.addSample(seedId)
  if (!t) return
  const id = t.id
  toast(`Added the sample trip: ${t.title}`, { tone: 'ok', action: { label: 'Open', run: () => void navigateTo(`/trips/${id}/now`) } })
}

// ---------- App version ----------
// A new version waits until you choose: "Update now" here (the update notice only points to this row), or the next
// time the app is fully closed and opened again. Nothing reloads the page without a tap.
const { $pwa } = useNuxtApp()
const route = useRoute()
const appVersion = ref<HTMLElement | null>(null)
const online = useOnline()
/** Hidden where service workers are unavailable (no offline app, so nothing to update). */
const canUpdate = ref(false)
const checking = ref(false)
const updating = ref(false)
const updateReady = computed(() => !!$pwa?.needRefresh)
const versionText = computed(() => updateReady.value ? 'A new version is ready' : !online.value ? 'You\'re offline' : 'Travels is up to date')
/** Arriving from the update notice (#app-version): the row comes into view and takes focus. */
async function showAppVersion() {
  if (route.hash !== '#app-version') return
  await nextTick()
  const el = appVersion.value
  if (!el) return
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' })
  el.focus({ preventScroll: true })
}
onMounted(() => {
  canUpdate.value = !!$pwa && 'serviceWorker' in navigator && !!navigator.serviceWorker
  void showAppVersion()
})
watch(() => route.hash, () => void showAppVersion())

async function checkForUpdate() {
  if (checking.value || !online.value) return
  checking.value = true
  try {
    const reg = $pwa?.getSWRegistration() ?? await navigator.serviceWorker.getRegistration()
    if (!reg) throw new Error('no service worker')
    await reg.update()
    // A new version found now installs in the background; the row turns to "A new version is ready" when it can start.
    if (reg.installing || reg.waiting) toast('Getting the new version. It is ready in a moment.', { tone: 'info' })
    else if (!$pwa?.needRefresh) toast('You have the latest version', { tone: 'ok' })
  }
  catch {
    toast('Couldn\'t check for updates. Try again later.', { tone: 'warn' })
  }
  finally {
    checking.value = false
  }
}

function updateNow() {
  if (!$pwa || updating.value) return
  // A deliberate tap on a page with no draft. Should a field here still hold focus (a name being typed), or a sheet be
  // open, the reload waits for you to finish.
  const el = document.activeElement as HTMLElement | null
  const busy = (!!el && el !== document.body && isTypingField(el.tagName, el.getAttribute('type'), el.isContentEditable))
    || !!document.querySelector('[aria-modal="true"]')
  if (busy) {
    toast('Finish what you are doing, then tap Update now', { tone: 'info' })
    return
  }
  updating.value = true
  // The waiting version takes over and the page reloads into it, after this tap only. The PWA module reloads only a
  // page that opened under an older version, so a page from the very first visit reloads here; running on with the
  // old scripts under the new version could load files that no longer match. If nothing happens within a while, the
  // button comes back.
  navigator.serviceWorker?.addEventListener('controllerchange', () => window.location.reload(), { once: true })
  void $pwa.updateServiceWorker(true)
  setTimeout(() => {
    updating.value = false
  }, 10000)
}

// ---------- Install (slice 10) ----------
// In the installed app the install steps have nothing left to say; the App version row stays in every mode.
const installed = import.meta.client && appInstalled()
const { value: howOpen, open: openHow, close: closeHow } = useQueryState('install')

useHead({ title: 'Settings · Travels' })
</script>

<template>
  <div class="page appsettings">
    <header class="nh">
      <NuxtLink to="/" class="btn icon plain round" aria-label="Back to all trips">
        <AppIcon name="chevl" />
      </NuxtLink>
      <h1 class="h2">
        Settings
      </h1>
    </header>

    <AccountCard />

    <section class="card pad stack">
      <h2 class="h3">
        Look
      </h2>
      <div class="seg">
        <button type="button" :aria-pressed="choice === 'auto'" @click="choice = 'auto'">
          <AppIcon name="screen" size="sm" />Like my phone
        </button>
        <button type="button" :aria-pressed="choice === 'light'" @click="choice = 'light'">
          <AppIcon name="sun" size="sm" />Light
        </button>
        <button type="button" :aria-pressed="choice === 'dark'" @click="choice = 'dark'">
          <AppIcon name="moon" size="sm" />Dark
        </button>
      </div>
    </section>

    <section class="card pad stack">
      <h2 class="h3">
        Map
      </h2>
      <div class="seg">
        <button type="button" :aria-pressed="gmaps.provider.value === 'google'" @click="gmaps.provider.value = 'google'">
          <AppIcon name="map" size="sm" />Google Maps
        </button>
        <button type="button" :aria-pressed="gmaps.provider.value === 'osm'" @click="gmaps.provider.value = 'osm'">
          <AppIcon name="layers" size="sm" />OpenStreetMap
        </button>
      </div>
      <p class="small muted">
        {{ mapNote }}
      </p>
    </section>

    <section class="card pad stack">
      <h2 class="h3">
        Your data
      </h2>
      <p class="small muted">
        Everything you record is saved to your account in the cloud and kept on this device for offline use: trips, ticks, notes, costs, stamps and photos.
      </p>
      <p class="small muted">
        The look, the map and alerts are set on each device. A backup file is an extra copy you keep yourself.
      </p>
      <div class="row wrap">
        <button class="btn primary" type="button" @click="exportAll">
          <AppIcon name="download" size="sm" />Export everything
        </button>
        <label class="btn ghost">
          <input ref="fileInput" class="sr-only" type="file" accept="application/json,.json" @change="importFile">
          <AppIcon name="upload" size="sm" />Import a backup
        </label>
      </div>
    </section>

    <section v-if="samples.length" class="card pad stack">
      <h2 class="h3">
        Try the sample trip
      </h2>
      <div v-for="s in samples" :key="s.id" class="row between">
        <span>{{ s.title }} · {{ fmtRange(s.start, s.end) }}</span>
        <button class="btn sm" type="button" :aria-label="`Add the sample trip: ${s.title}`" @click="addSample(s.seedId ?? s.id)">
          <AppIcon name="plus" size="sm" />Add
        </button>
      </div>
    </section>

    <section v-if="canUpdate || !installed" class="card pad stack">
      <h2 class="h3">
        Use it like an app
      </h2>
      <template v-if="canUpdate">
        <div id="app-version" ref="appVersion" class="appver" :class="{ ready: updateReady }" tabindex="-1" role="group" aria-label="App version">
          <div class="appver-t">
            <span class="appver-k">App version</span>
            <span class="appver-v">
              <AppIcon :name="updateReady ? 'sparkle' : !online ? 'signal-off' : 'check'" size="sm" />{{ versionText }}
            </span>
          </div>
          <button v-if="updateReady" class="btn primary" type="button" :disabled="updating" @click="updateNow">
            <AppIcon name="download" size="sm" />{{ updating ? 'Updating…' : 'Update now' }}
          </button>
          <button v-else class="btn ghost" type="button" :disabled="checking || !online" @click="checkForUpdate">
            <AppIcon name="refresh" size="sm" />{{ checking ? 'Checking…' : 'Check for updates' }}
          </button>
        </div>
        <p class="small muted">
          A new version also starts by itself the next time you fully close Travels and open it again.
        </p>
      </template>
      <template v-if="!installed">
        <p class="small muted">
          Add Travels to your Home Screen. It then opens full screen and works offline; OpenStreetMap areas you've looked at stay saved for when you have no signal.
        </p>
        <div>
          <button v-if="$pwa?.showInstallPrompt && !$pwa?.isPWAInstalled" class="btn ghost" type="button" @click="$pwa?.install()">
            <AppIcon name="download" size="sm" />Install
          </button>
          <button v-else class="btn ghost" type="button" @click="openHow('1')">
            <AppIcon name="screen" size="sm" />How to add it
          </button>
        </div>
      </template>
    </section>
    <InstallSheet v-if="!installed" :open="howOpen === '1'" @close="closeHow()" />
  </div>
</template>

<style scoped>
.appsettings { max-width: 760px; padding-top: calc(12px + var(--safe-t)); padding-bottom: 48px; display: flex; flex-direction: column; gap: 14px; }
.nh { display: flex; align-items: center; gap: 8px; }
.appver { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 12px; padding: 12px 12px 12px 14px; border-radius: var(--r-md); background: var(--surface-2); min-width: 0; }
.appver.ready { background: var(--ok-soft); }
.appver { scroll-margin: calc(16px + var(--safe-t)) 0 96px; }
.appver:focus { outline: 2.5px solid var(--accent); outline-offset: 2px; }
.appver-t { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1 1 220px; }
.appver-k { font-size: 13px; color: var(--fg-2); }
.appver-v { display: flex; align-items: center; gap: 6px; font-size: 16px; font-weight: 650; color: var(--fg); }
.appver-v .i { flex: none; color: var(--fg-2); }
.appver.ready .appver-v .i { color: var(--ok); }
.appver .btn { flex: none; }
.appver .btn.ghost { background: var(--surface); }
</style>
