<script setup lang="ts">
// Apply the saved theme early.
useTheme()

// iOS Safari applies :active (the press feedback on buttons, rows and tabs) only once the page listens for touches.
// A passive listener that does nothing turns it on without slowing scrolling.
function noop() {}
onMounted(() => document.addEventListener('touchstart', noop, { passive: true }))
onBeforeUnmount(() => document.removeEventListener('touchstart', noop))
</script>

<template>
  <NuxtPwaManifest />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  <!-- The social layer's sheets work on every screen (docs/design/2026-10-14-together.md, 4.2). -->
  <PostComposer />
  <PostSheet />
  <FriendSheet />
  <InboxSheet />
  <ToastHost />
</template>
