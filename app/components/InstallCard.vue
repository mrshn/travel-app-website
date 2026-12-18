<script lang="ts">
/** "Not now" on the install card: a device-only UI preference, never part of trips or the account. */
export const INSTALL_HIDE_KEY = 'travel:ui:install-hide:v1'

function media(q: string): boolean {
  try {
    return window.matchMedia(q).matches
  }
  catch {
    return false
  }
}

/**
 * Running as the installed app: opened from the iPhone Home Screen (navigator.standalone) or as an installed app
 * elsewhere (display-mode standalone). False outside the browser.
 */
export function appInstalled(): boolean {
  if (typeof window === 'undefined') return false
  return (navigator as Navigator & { standalone?: boolean }).standalone === true || media('(display-mode: standalone)')
}

/** A touch phone or tablet (the card is not for a desktop with a mouse). */
export function touchDevice(): boolean {
  return typeof window !== 'undefined' && media('(pointer: coarse)')
}
</script>

<script setup lang="ts">
/**
 * Home's card that offers the Home Screen app (docs/ux/decisions.md, slice 10): only in a browser on a touch phone or
 * tablet, until "Not now". "How" opens the steps (InstallSheet); where the browser offers its own install prompt,
 * "Install" runs it instead.
 */
const { $pwa } = useNuxtApp()
const { value: howOpen, open: openHow, close: closeHow } = useQueryState('install')

function hiddenBefore(): boolean {
  try {
    return localStorage.getItem(INSTALL_HIDE_KEY) === '1'
  }
  catch {
    return false
  }
}
// Worked out before the first frame (the app renders on the device only), so the card never pops in late.
const hidden = ref(hiddenBefore())
const fits = import.meta.client && !appInstalled() && touchDevice()
const show = computed(() => fits && !hidden.value && !$pwa?.isPWAInstalled)
const canPrompt = computed(() => !!$pwa?.showInstallPrompt)

function notNow() {
  hidden.value = true
  try {
    localStorage.setItem(INSTALL_HIDE_KEY, '1')
  }
  catch { /* storage refused: hidden for this visit */ }
  toast('Hidden. Settings has the steps any time.', { tone: 'info' })
}

function install() {
  void $pwa?.install()
}
</script>

<template>
  <section v-if="show" class="card install" aria-labelledby="install-t">
    <span class="ic-art" aria-hidden="true"><AppIcon name="screen" /></span>
    <div class="ic-body">
      <p id="install-t" class="ic-t">
        Add Travels to your Home Screen. It opens full screen and works offline.
      </p>
      <div class="ic-acts">
        <button v-if="canPrompt" class="btn primary" type="button" @click="install">
          <AppIcon name="download" size="sm" />Install
        </button>
        <button v-else class="btn primary" type="button" @click="openHow('1')">
          How
        </button>
        <button class="btn ghost" type="button" @click="notNow">
          Not now
        </button>
      </div>
    </div>
  </section>
  <InstallSheet v-if="fits" :open="howOpen === '1'" @close="closeHow()" />
</template>

<style scoped>
.install { display: flex; gap: 14px; align-items: flex-start; padding: 16px; margin-top: 16px; }
.ic-art { flex: none; display: grid; place-items: center; width: 44px; height: 44px; border-radius: 12px; background: var(--accent-soft); color: var(--accent); }
.ic-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 12px; }
.ic-t { font-size: 16px; line-height: 1.4; font-weight: 600; color: var(--fg); }
.ic-acts { display: flex; flex-wrap: wrap; gap: 10px; }
.ic-acts .btn { flex: 1 1 96px; }
@media (min-width: 600px) { .ic-acts .btn { flex: 0 1 auto; min-width: 110px; } }
</style>
