// A new version of Travels never reloads the app under your thumb. The service worker waits (registerType
// "prompt"), and this plugin says so once, quietly, at a calm moment: no sheet open, no field in focus, not on a form
// page or a trip's Costs. The notice never updates in place: its one action opens Settings, whose "Update now" is the
// only way into the new version from inside the app. Otherwise it starts the next time the app is fully closed and
// opened again.

/** How long the notice stays, in ms. */
const SHOW_MS = 8000
/** How often a waiting notice looks for a calm moment, in ms. It shows after two calm looks in a row. */
const LOOK_MS = 1500

/** The moment as the page has it now. */
function currentMoment(path: string): UpdateMoment {
  const el = document.activeElement as HTMLElement | null
  const typing = !!el && el !== document.body
    && isTypingField(el.tagName, el.getAttribute('type'), el.isContentEditable)
  const sheetOpen = !!document.querySelector('[aria-modal="true"]')
    || document.documentElement.classList.contains('sheet-open')
  return { path, sheetOpen, typing }
}

export default defineNuxtPlugin({
  name: 'travels:pwa-update',
  setup(nuxtApp) {
    const router = useRouter()
    const isCalm = () => updateBlocker(currentMoment(router.currentRoute.value.path)) === null

    // The PWA module's own plugin runs last, so $pwa is read once the app has mounted.
    nuxtApp.hook('app:mounted', () => {
      const pwa = nuxtApp.$pwa
      if (!pwa) return

      /** Notices shown in this launch, and how many it may show: one, and one more on the next return. */
      let shown = 0
      let allowed = 1
      let extraGiven = false
      let timer: ReturnType<typeof setInterval> | undefined
      let calmLooks = 0

      function stop() {
        if (timer) clearInterval(timer)
        timer = undefined
        calmLooks = 0
      }

      function openSettings() {
        // Checked again at tap time: leaving now would drop a sheet or a field you started since the notice came up.
        if (!isCalm()) {
          toast('Finish what you are doing, then update from Settings', { tone: 'info' })
          return
        }
        void navigateTo({ path: '/settings', hash: '#app-version' })
      }

      function look() {
        if (!pwa!.needRefresh || shown >= allowed || document.visibilityState !== 'visible') {
          stop()
          return
        }
        calmLooks = isCalm() ? calmLooks + 1 : 0
        if (calmLooks < 2) return
        stop()
        shown++
        toast('A new version is ready. Update it in Settings when you\'re done.', {
          tone: 'info',
          ms: SHOW_MS,
          action: { label: 'Settings', run: openSettings },
        })
      }

      function wait() {
        if (timer || !pwa!.needRefresh || shown >= allowed || document.visibilityState !== 'visible') return
        timer = setInterval(look, LOOK_MS)
      }

      watch(() => pwa.needRefresh, (ready) => {
        if (ready) wait()
        else stop()
      }, { immediate: true })

      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState !== 'visible') {
          stop()
          return
        }
        // Back in the app after the notice showed: it may show once more, and only this once.
        if (shown > 0 && !extraGiven && pwa.needRefresh) {
          extraGiven = true
          allowed = shown + 1
        }
        wait()
      })
    })
  },
})
