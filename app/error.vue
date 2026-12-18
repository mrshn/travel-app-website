<script setup lang="ts">
import type { NuxtError } from '#app'

/**
 * The app's own error page (Nuxt shows it in place of app.vue): one heading, one sentence and one way forward, in the
 * app's look and the theme you chose. Never the path, a status code as the headline, or a stack.
 */
const props = defineProps<{ error: NuxtError }>()
// app.vue doesn't run behind this page: apply the saved theme here too.
useTheme()

const missing = computed(() => {
  const e = props.error as (NuxtError & { status?: number }) | null
  return (e?.statusCode ?? e?.status) === 404
})

function allTrips() {
  void clearError({ redirect: '/' })
}
function reload() {
  window.location.reload()
}

useHead({ title: computed(() => (missing.value ? 'Page not found · Travels' : 'Something went wrong · Travels')) })
</script>

<template>
  <main class="page errpage">
    <div class="err-in">
      <AppLogo :size="56" />
      <h1 class="err-h">
        {{ missing ? 'This page doesn\'t exist' : 'Something went wrong' }}
      </h1>
      <p class="err-p">
        {{ missing ? 'The link may be old or mistyped. Your trips are safe on this phone.' : 'Your trips are safe on this phone.' }}
      </p>
      <button v-if="missing" class="btn primary err-btn" type="button" @click="allTrips">
        All trips
      </button>
      <button v-else class="btn primary err-btn" type="button" @click="reload">
        <AppIcon name="refresh" size="sm" />Reload
      </button>
    </div>
  </main>
</template>

<style scoped>
/* Centred between the notch and the home indicator; no tab bar here, so no room kept for one. */
.errpage {
  min-height: 100dvh;
  display: grid;
  place-items: center;
  padding: calc(24px + var(--safe-t)) 20px calc(24px + var(--safe-b));
}
.err-in { display: flex; flex-direction: column; align-items: center; gap: 12px; width: 100%; max-width: 360px; text-align: center; }
.err-in > .logo { margin-bottom: 6px; }
.err-h { font-size: 22px; font-weight: 700; letter-spacing: -.01em; color: var(--fg); }
.err-p { font-size: 16px; line-height: 1.5; color: var(--fg-2); max-width: 30ch; }
.err-btn { width: 100%; max-width: 320px; min-height: 48px; margin-top: 12px; font-size: 16px; border-radius: 14px; }
</style>
