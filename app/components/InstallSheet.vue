<script setup lang="ts">
/**
 * How to add Travels to the Home Screen (docs/ux/decisions.md, slice 10). Words and the app's own icons only, never a
 * copy of the phone's menus. Safari and the Home Screen app keep separate storage, so the first line says what comes
 * along and what does not.
 */
defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()
/** iPhone or iPad (an iPad asks for the desktop site, so it says Mac with a touch screen): Safari's steps. */
const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent
const apple = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && (navigator.maxTouchPoints || 0) > 1)
</script>

<template>
  <BottomSheet :open="open" title="Add to Home Screen" @close="emit('close')">
    <div class="is">
      <p class="is-note">
        <AppIcon name="info" size="sm" />
        <span>Signed in? Your trips come with you. Not signed in? The Home Screen app starts empty, so sign in or export a backup first.</span>
      </p>
      <ol v-if="apple" class="is-steps">
        <li>
          <span class="is-n" aria-hidden="true">1</span>
          <span class="is-s">
            Tap <b>Share</b> <AppIcon name="share" size="sm" class="is-i" />, the square with an arrow.
            <span class="is-sub">On iOS 26 it can sit behind the ··· button.</span>
          </span>
        </li>
        <li>
          <span class="is-n" aria-hidden="true">2</span>
          <span class="is-s">Choose <b>Add to Home Screen</b>.</span>
        </li>
        <li>
          <span class="is-n" aria-hidden="true">3</span>
          <span class="is-s">Open <b>Travels</b> from your Home Screen.</span>
        </li>
      </ol>
      <p v-else class="is-other">
        Use your browser's menu: <b>Install app</b> or <b>Add to Home screen</b>.
      </p>
      <p class="is-then">
        Then open Travels from the Home Screen once while online and check your trip is there, and once in flight mode.
      </p>
      <button class="btn primary block" type="button" @click="emit('close')">
        Got it
      </button>
    </div>
  </BottomSheet>
</template>

<style scoped>
.is { display: flex; flex-direction: column; gap: 16px; padding: 4px 18px 0; }
.is-note { display: flex; gap: 10px; align-items: flex-start; padding: 12px 14px; border-radius: var(--r-md); background: var(--surface-2); color: var(--fg); font-size: 15px; line-height: 1.45; }
.is-note .i { flex: none; margin-top: 2px; color: var(--fg-2); }
.is-steps { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 14px; }
.is-steps li { display: flex; gap: 12px; align-items: flex-start; }
.is-n { flex: none; display: grid; place-items: center; width: 30px; height: 30px; border-radius: 999px; background: var(--accent); color: var(--accent-ink); font-weight: 700; font-size: 15px; }
.is-s { min-width: 0; padding-top: 4px; font-size: 16px; line-height: 1.45; color: var(--fg); }
.is-i { vertical-align: -3px; color: var(--accent); }
.is-sub { display: block; margin-top: 2px; font-size: 15px; color: var(--fg-2); }
.is-other { font-size: 16px; line-height: 1.45; color: var(--fg); }
.is-then { font-size: 15px; line-height: 1.45; color: var(--fg-2); }
.btn.block { min-height: 48px; }
</style>
