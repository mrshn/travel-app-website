// https://nuxt.com/docs/api/configuration/nuxt-config
const base = process.env.NUXT_APP_BASE_URL || '/'

/**
 * The first script of the page head, ahead of the styles, so it runs before any paint: the saved theme on <html>
 * (travel:theme holds 'dark', 'light', or 'auto' or nothing: the phone's setting), as the app sets it, so a dark start
 * never flashes white; and, 400 ms after the load began, data-late on the loading screen
 * (app/spa-loading-template.html), which brings in the app's mark. Only reads storage.
 */
const BOOT_SCRIPT = `(function(){var d=document,t=null;try{t=localStorage.getItem('travel:theme')}catch(e){}`
  + `var k=t==='dark'||(t!=='light'&&!!window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches);`
  + `d.documentElement.setAttribute('data-theme',k?'dark':'light');`
  + `var n=window.performance&&performance.now?performance.now():0;`
  + `setTimeout(function s(){var l=d.getElementById('travels-loading');if(l)l.setAttribute('data-late','');`
  + `else if(d.readyState==='loading')setTimeout(s,50)},Math.max(0,400-n))})()`

export default defineNuxtConfig({
  compatibilityDate: '2026-09-01',
  ssr: false,
  devtools: { enabled: false },
  experimental: {
    // Nuxt's own hourly check for a newer build is off: on finding one it reloads the app on the next navigation
    // (opening a sheet counts), without a tap. New versions come through the service worker and Settings instead.
    checkOutdatedBuildInterval: false,
  },
  runtimeConfig: {
    public: {
      // Set NUXT_PUBLIC_FIREBASE_EMULATORS=127.0.0.1 when building to use local Firebase emulators (tests).
      firebaseEmulators: '',
      // Set NUXT_PUBLIC_SOCIAL_BACKEND=memory for browser checks of the social layer without a cloud (never in production).
      socialBackend: '',
    },
  },
  modules: ['@vueuse/nuxt', '@vite-pwa/nuxt'],
  css: [
    // Fonts are bundled with the app (no Google requests, and they work offline).
    '@fontsource/cinzel/600.css',
    '@fontsource/cinzel/700.css',
    '@fontsource-variable/instrument-sans/index.css',
    '@fontsource/ibm-plex-mono/latin-400.css',
    '@fontsource/ibm-plex-mono/latin-ext-400.css',
    '@fontsource/ibm-plex-mono/latin-600.css',
    '@fontsource/ibm-plex-mono/latin-ext-600.css',
    'leaflet/dist/leaflet.css',
    '~/assets/css/main.css',
  ],
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'Travels: your trip, live',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'description', content: 'Your trip plan, live on your phone: what to do now, when to leave, what you have spent, and a stamp for every place you visit. Free, private to your Google account, and it works offline.' },
        { name: 'theme-color', content: '#8A1538' },
        // A personal travel app: keep it out of search engines.
        { name: 'robots', content: 'noindex, nofollow' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' },
        // The name under the Home Screen icon (new installs; an icon already there keeps its name).
        { name: 'apple-mobile-web-app-title', content: 'Travels' },
      ],
      script: [{ key: 'travels-boot', innerHTML: BOOT_SCRIPT }],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: `${base}favicon.svg` },
        { rel: 'apple-touch-icon', href: `${base}apple-touch-icon.png` },
      ],
    },
  },
  pwa: {
    // A new version waits until you tap "Update now" in Settings, or until the app is fully closed and opened again:
    // never a reload under your thumb. No skipWaiting for that reason.
    registerType: 'prompt',
    manifest: {
      name: 'Travels: trip companion',
      short_name: 'Travels',
      description: 'Follow your travel plans live, track progress and keep a journal.',
      theme_color: '#8A1538',
      background_color: '#F2F3F0',
      display: 'standalone',
      categories: ['travel', 'navigation', 'lifestyle'],
      start_url: base,
      scope: base,
      icons: [
        { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        { src: 'maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
      // A long press on the app's icon (Android and desktop Chrome; iOS has no shortcuts): Home opens the live trip,
      // else the next one, on Now or on its Costs with the pad open (app/pages/index.vue). No manifest id on purpose.
      shortcuts: [
        { name: 'Now', short_name: 'Now', url: `${base}?go=now`, icons: [{ src: `${base}pwa-192x192.png`, sizes: '192x192', type: 'image/png' }] },
        { name: 'Add a cost', short_name: 'Add a cost', url: `${base}?go=cost`, icons: [{ src: `${base}pwa-192x192.png`, sizes: '192x192', type: 'image/png' }] },
      ],
    },
    workbox: {
      // The first install still controls the page at once, so the app works offline from its first visit.
      clientsClaim: true,
      navigateFallback: base,
      // Standalone pages kept in public/archive open as themselves, not as the app. So do Firebase's own pages under
      // /__/ (/__/auth/handler and /__/auth/iframe carry Google sign-in on the app's own address): served as the app,
      // a sign-in would come back to the landing page instead.
      navigateFallbackDenylist: [/\/archive\//, /^\/__\//],
      globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest,woff2}'],
      globIgnores: ['**/archive/**'],
      runtimeCaching: [
        {
          // OpenStreetMap tiles you looked at, so the map still shows them offline. Only tiles the map asked for
          // are kept: no prefetching (the OSM tile policy). Status 200 only: an opaque response would hide errors
          // and count about 7 MB against the phone's storage quota.
          urlPattern: /^https:\/\/tile\.openstreetmap\.org\/.*/i,
          handler: 'CacheFirst',
          options: {
            cacheName: 'map-tiles-v2',
            expiration: { maxEntries: 3000, maxAgeSeconds: 60 * 60 * 24 * 30 },
            cacheableResponse: { statuses: [200] },
          },
        },
      ],
    },
    client: { installPrompt: true },
    devOptions: { enabled: false },
  },
})
