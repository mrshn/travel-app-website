// Browser checks of the landing page, the signed-in home and the account screens (spec D30 to D39; acceptance W1,
// W2, W6, W7 and W8, and the landing's sign-in button), on phone-sized Chromium from ./lib.mjs:
//   node tests/e2e/landing.e2e.mjs            (against TRAVELS_URL or the dev server)
//   node tests/e2e/landing.e2e.mjs --build    (serves .output/public on port 4173 and checks that)
// With --build it also checks that a new version never reloads the app without a tap (U1 to U5, docs/ux/decisions.md,
// slice 03): build A and a build B made from it are served in turn from port 4185.
// Nothing here reaches Firebase or Google: every request that would leave the app's own address is stopped (and noted),
// and the devices sign in only as lib.mjs's made-up TEST_ACCOUNT, remembered on the device.
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import {
  BASE, TEST_ACCOUNT, TRIP, assert, check, go, live, noSideScroll, phone, ready, romeCopy, seedS, serveBuild, sideScroll, smallTargets, useBase,
} from './lib.mjs'

const ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)))
const srv = process.argv.includes('--build') ? await serveBuild(4173) : null
if (srv) useBase(srv.url)
const ORIGIN = new URL(BASE).origin
const HOME_PATH = new URL(BASE).pathname
const browser = await chromium.launch()

const flat = s => String(s ?? '').replace(/\s+/g, ' ').trim()
/** U+2014, written by its code so this file never holds one. */
const EM_DASH = String.fromCharCode(0x2014)
const sleep = ms => new Promise(r => setTimeout(r, ms))
/** The page background of each theme (--bg in main.css). */
const PAGE_BG = { light: 'rgb(242, 243, 240)', dark: 'rgb(17, 19, 21)' }

/** The height of the element `loc` points at, in CSS px. */
const heightOf = async loc => (await loc.boundingBox())?.height ?? 0

/** What the update notice says (app/plugins/pwa-update.client.ts). */
const NOTICE = 'A new version is ready. Update it in Settings when you\'re done.'

/** The jobs of the landing page's feature cards, in order (spec D38, and Together of docs/design/2026-10-14-together.md). */
const FEATURES = [
  ['now', 'Now'], ['plan', 'Plan'], ['places', 'Places'], ['costs', 'Costs'], ['badges', 'Badges and ranks'],
  ['together', 'Together'], ['offline', 'Offline and on every device'], ['private', 'Private'],
]

/**
 * A phone from lib.mjs (signed in as TEST_ACCOUNT unless `signedOut`), whose requests to any other address than the
 * app's are stopped: `away` lists them. `landingSeen()` says whether the landing page was ever on screen.
 */
async function device(opts = {}) {
  const d = await phone(browser, opts)
  d.away = []
  await d.ctx.route('**/*', (route) => {
    const url = route.request().url()
    if (url.startsWith(ORIGIN) || url.startsWith('data:') || url.startsWith('blob:')) return route.continue()
    d.away.push(url)
    return route.abort()
  })
  await d.ctx.addInitScript(() => {
    new MutationObserver(() => {
      if (document.querySelector('main.landing')) window.__landingSeen = true
    }).observe(document, { childList: true, subtree: true })
  })
  d.landingSeen = () => d.page.evaluate(() => !!window.__landingSeen)
  return d
}

/** A full load of an app path ("", "settings", "trips/rome-sample/now"). */
async function open(page, path = '') {
  await page.goto(`${BASE}${path.replace(/^\//, '')}`, { waitUntil: 'domcontentloaded' })
  await ready(page)
}

const stored = (page, key) => page.evaluate((k) => {
  try {
    return JSON.parse(localStorage.getItem(k) ?? 'null')
  }
  catch {
    return 'unreadable'
  }
}, key)

async function until(what, fn, timeout = 8000) {
  const end = Date.now() + timeout
  let last
  while (Date.now() < end) {
    last = await fn()
    if (last) return last
    await sleep(120)
  }
  throw new Error(`timed out: ${what}`)
}

const onLanding = async page => (await page.locator('main.landing').count()) === 1 && new URL(page.url()).pathname === HOME_PATH

/**
 * Text whose contrast with what is behind it is under `min` (WCAG: 4.5 for text). The colours come from the computed
 * styles: the text colour (with every opacity above it) over the background colours of its boxes, composited from the
 * first opaque one. Text in SVG art, in 1 px screen-reader text, in disabled controls and on a picture is left out.
 */
async function lowContrast(page, min = 4.5) {
  return page.evaluate((MIN) => {
    const parse = (c) => {
      let m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+)(%?))?\s*\)$/.exec(c)
      if (m) return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : m[5] ? m[4] / 100 : +m[4]]
      m = /^color\(srgb\s+([\d.e+-]+)\s+([\d.e+-]+)\s+([\d.e+-]+)(?:\s*\/\s*([\d.]+)(%?))?\s*\)$/.exec(c)
      if (m) return [m[1] * 255, m[2] * 255, m[3] * 255, m[4] === undefined ? 1 : m[5] ? m[4] / 100 : +m[4]]
      return null
    }
    const over = (top, under) => [0, 1, 2].map(i => top[i] * top[3] + under[i] * (1 - top[3])).concat(1)
    const lum = (c) => {
      const f = (v) => {
        const x = v / 255
        return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
      }
      return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2])
    }
    const ratio = (a, b) => {
      const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
      return (hi + 0.05) / (lo + 0.05)
    }
    /** The colour behind an element, or null when it is a picture or a gradient. */
    function behind(el) {
      const layers = []
      for (let e = el; e; e = e.parentElement) {
        const s = getComputedStyle(e)
        if (s.backgroundImage && s.backgroundImage !== 'none') return null
        const c = parse(s.backgroundColor)
        if (c && c[3] > 0) {
          layers.push(c)
          if (c[3] >= 1) break
        }
      }
      return layers.reverse().reduce((under, c) => over(c, under), [255, 255, 255, 1])
    }
    const out = []
    const seen = new Set()
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement
      if (!el || seen.has(el) || !n.textContent.trim()) continue
      seen.add(el)
      if (el.closest('svg, .sr-only, :disabled, [aria-disabled="true"]')) continue
      const r = el.getBoundingClientRect()
      if (r.width < 2 || r.height < 2) continue
      const s = getComputedStyle(el)
      if (s.visibility === 'hidden') continue
      let alpha = 1
      for (let e = el; e; e = e.parentElement) alpha *= +getComputedStyle(e).opacity
      if (alpha < 0.05) continue
      const fg = parse(s.color)
      const bg = behind(el)
      if (!fg || !bg) continue
      const k = ratio(over([fg[0], fg[1], fg[2], fg[3] * alpha], bg), bg)
      if (k < MIN) out.push({ text: flat(n.textContent).slice(0, 40), ratio: Math.round(k * 100) / 100, color: s.color, cls: typeof el.className === 'string' ? el.className : '' })
    }
    return out
    function flat(t) {
      return String(t).replace(/\s+/g, ' ').trim()
    }
  }, min)
}

/** Scrolls through the whole page (lazy pictures draw), then back to the top. */
async function scrollThrough(page) {
  const h = await page.evaluate(() => document.documentElement.scrollHeight)
  const vh = await page.evaluate(() => innerHeight)
  for (let y = 0; y < h; y += Math.round(vh * 0.8)) {
    await page.evaluate(top => scrollTo(0, top), y)
    await sleep(90)
  }
  await page.evaluate(() => scrollTo(0, 0))
  await sleep(200)
}

/** A trip only an old device has (from before accounts): it must never show on the landing page. */
function oldTrip() {
  const t = romeCopy()
  delete t.seedId
  delete t.seedVersion
  return { ...t, id: 'lisbon-2026-11', title: 'Lisbon Hideaway', destination: 'Lisbon', country: 'Portugal', subtitle: 'Only on this phone', edited: true }
}

try {
  // ---------- W1: a device with no account ----------
  {
    const d = await device({ signedOut: true })
    await check('W1 a fresh device at "/" sees the landing page (Travels, the promise, Sign in with Google) and nothing else', async () => {
      await open(d.page)
      assert(await onLanding(d.page), `not the landing page at ${d.page.url()}`)
      assert(flat(await d.page.locator('h1').first().innerText()).toLowerCase() === 'travels', 'no "Travels" heading')
      const text = flat(await d.page.locator('body').innerText())
      for (const s of ['Your trip, live.', 'Sign in with Google', 'Free · private to your Google account · works offline', 'How it works']) assert(text.includes(s), `missing "${s}"`)
      assert(!(await d.page.locator('.home, .tcard, .shell').count()), 'the trips home or a trip shows')
      assert(await d.page.title() === 'Travels: your trip, live', `title: ${await d.page.title()}`)
      // D39: the data is kept under the Google sign-in, in the app's cloud (not in the Google account itself).
      const priv = flat(await d.page.locator('[data-feature="private"]').innerText())
      assert(priv.includes('stored under your Google sign-in') && priv.includes('No other account can open it') && !/saved to your own Google account|only you can see/.test(priv), `the Private card: ${priv}`)
      assert(!d.errors.length, d.errors.join(' / '))
    })
    for (const path of [`trips/${TRIP}/now`, 'notes', 'settings', 'trips/new']) {
      await check(`W1 /${path} on a device with no account goes to "/" and the landing page`, async () => {
        await open(d.page, path)
        await until(`back at "/" from /${path}`, () => onLanding(d.page))
        assert(!d.errors.length, d.errors.join(' / '))
      })
    }
    await check('W1 moving inside the app (client-side) to /settings also lands on "/"', async () => {
      await open(d.page)
      await go(d.page, '/settings')
      await until('back at "/"', () => onLanding(d.page))
    })
    await ctxClose(d)
  }
  {
    const d = await device({ signedOut: true, trips: [oldTrip()], progress: seedS() })
    await check('W1 a device with trips but no account (from before accounts) shows none of them on the landing page, and keeps them', async () => {
      await open(d.page)
      assert(await onLanding(d.page), 'not the landing page')
      await scrollThrough(d.page)
      const text = flat(await d.page.locator('body').innerText())
      assert(!/Lisbon|Hideaway|Only on this phone/.test(text), 'the device\'s own trip shows')
      assert(!(await d.page.locator('.tcard, .stats, .livecard').count()), 'trip cards show')
      await open(d.page, 'trips/lisbon-2026-11/now')
      await until('back at "/"', () => onLanding(d.page))
      const kept = await stored(d.page, 'travel:trips:v1')
      assert(Array.isArray(kept) && kept.some(t => t.id === 'lisbon-2026-11'), 'the device copy was changed')
    })
    await ctxClose(d)
  }
  {
    // D43: the notes load only for the signed-in home.
    const d = await device({ signedOut: true })
    const scripts = []
    d.page.on('response', (r) => {
      if ((r.headers()['content-type'] ?? '').includes('javascript')) scripts.push(r.text().catch(() => ''))
    })
    await check('D43 the landing page loads none of the notes', async () => {
      await open(d.page)
      await scrollThrough(d.page)
      const bodies = await Promise.all(scripts)
      assert(bodies.length > 3, `only ${bodies.length} scripts seen`)
      // A heading of the how-to note (content/notes), found only in the notes' own bundle.
      assert(!bodies.some(b => b.includes('Saving chats with Claude')), 'a note came with the landing page')
    })
    await ctxClose(d)
  }

  // ---------- W2: the landing page on phones and a desktop, light and dark ----------
  const SIZES = [
    { name: '390 x 844', width: 390, height: 844, phone: true },
    { name: '320 x 640', width: 320, height: 640, phone: true },
    { name: '1280 x 800', width: 1280, height: 800, phone: false },
  ]
  for (const size of SIZES) {
    for (const dark of [false, true]) {
      const label = `${size.name}${dark ? ', dark' : ''}`
      const extra = size.phone ? {} : { isMobile: false, hasTouch: false, deviceScaleFactor: 1 }
      const d = await device({ signedOut: true, width: size.width, height: size.height, dark, ...extra })
      await check(`W2 landing at ${label}: no sideways scroll, targets of 44 px, text at 4.5:1, all eight features, one sign-in button above the fold, only the app's own address asked`, async () => {
        await open(d.page)
        await d.page.evaluate(() => document.fonts.ready)
        const fold = await d.page.evaluate(() => {
          const shown = [...document.querySelectorAll('button')].filter(b => /Sign in with Google/.test(b.textContent))
          return shown.map((b) => {
            const r = b.getBoundingClientRect()
            return { top: r.top, bottom: r.bottom, inCover: !!b.closest('.cover'), gold: b.classList.contains('gold') }
          })
        })
        const above = fold.filter(b => b.top >= 0 && b.bottom <= size.height)
        assert(above.length === 1 && above[0].inCover, `sign-in buttons above the fold: ${JSON.stringify(fold)}`)
        await scrollThrough(d.page)
        assert(await noSideScroll(d.page), `sideways scroll: ${JSON.stringify(await sideScroll(d.page))}`)
        const small = await smallTargets(d.page)
        assert(!small.length, `small targets: ${JSON.stringify(small)}`)
        const low = await lowContrast(d.page)
        assert(!low.length, `low contrast: ${JSON.stringify(low.slice(0, 6))}`)
        const names = await d.page.locator('[data-feature]').evaluateAll(els => els.map(e => [e.dataset.feature, e.querySelector('h3')?.textContent.replace(/\s+/g, ' ').trim()]))
        assert(JSON.stringify(names) === JSON.stringify(FEATURES), `feature cards: ${JSON.stringify(names)}`)
        assert(!d.away.length, `requests away from the app: ${d.away.join(', ')}`)
        assert(!d.errors.length, d.errors.join(' / '))
      })
      await ctxClose(d)
    }
  }

  // ---------- the landing's sign-in buttons ----------
  {
    const d = await device({ signedOut: true })
    await check('Sign in with Google on the landing page calls signIn (the cover\'s button and the last one), and the message shows under the button used', async () => {
      await open(d.page)
      const hasHandle = await d.page.evaluate(() => !!document.querySelector('main.landing')?.__vueParentComponent?.setupState?.cloud)
      if (!hasHandle) {
        console.log('     (the stand-in for signIn needs the dev server\'s component handles: checked through the real sign-in below)')
        return
      }
      await d.page.evaluate(() => {
        const cloud = document.querySelector('main.landing').__vueParentComponent.setupState.cloud
        window.__signIns = 0
        cloud.signIn = () => {
          window.__signIns++
          cloud.message.value = `Test message ${window.__signIns}`
          return Promise.resolve()
        }
      })
      const buttons = d.page.getByRole('button', { name: 'Sign in with Google' })
      assert(await buttons.count() === 2, `${await buttons.count()} sign-in buttons`)
      await buttons.first().click()
      assert(await d.page.evaluate(() => window.__signIns) === 1, 'the cover\'s button did not call signIn')
      assert(flat(await d.page.locator('.cover .msg').textContent()) === 'Test message 1', 'no message under the cover\'s button')
      await buttons.last().click()
      assert(await d.page.evaluate(() => window.__signIns) === 2, 'the last button did not call signIn')
      assert(flat(await d.page.locator('.how .msg').textContent()) === 'Test message 2', 'no message under the last button')
      assert(!flat(await d.page.locator('.cover .msg').textContent()), 'the message shows twice')
    })
    await ctxClose(d)
  }
  {
    const d = await device({ signedOut: true })
    await check('the real sign-in starts from the cover\'s button (Google\'s sign-in script is asked for, and stopped here), then the button is back with a message', async () => {
      await open(d.page)
      // Firebase is loaded ahead of the tap (prepare), from the app's own address only.
      await sleep(800)
      assert(!d.away.length, `asked before the tap: ${d.away.join(', ')}`)
      await d.page.locator('.cover').getByRole('button', { name: 'Sign in with Google' }).click()
      await until('a request for Google\'s sign-in', () => d.away.some(u => /apis\.google\.com|\/__\/auth\/|accounts\.google\.com/.test(u)), 10000)
      const msg = d.page.locator('.cover .msg')
      await until('a message under the button', async () => flat(await msg.textContent()), 15000)
      await until('the button is back', async () => (await d.page.locator('.cover').getByRole('button', { name: 'Sign in with Google' }).isEnabled()), 15000)
      assert(!d.errors.length, d.errors.join(' / '))
    })
    await ctxClose(d)
  }

  // ---------- a remembered account opens straight into its trips ----------
  {
    const d = await device({ progress: seedS() })
    await check('a remembered account opens into its trips at "/" and on a trip\'s page, never showing the landing page, with no "Sign in again" while its session isn\'t checked', async () => {
      await open(d.page)
      await d.page.locator('.tcard').first().waitFor()
      assert(!(await d.landingSeen()), 'the landing page showed')
      assert(!(await d.page.locator('.again').count()), '"Sign in again" shows without Firebase having answered')
      assert(await d.page.title() === 'Travels', `title: ${await d.page.title()}`)
      await open(d.page, `trips/${TRIP}/now`)
      assert(new URL(d.page.url()).pathname.endsWith(`/trips/${TRIP}/now`), `sent to ${d.page.url()}`)
      assert(!(await d.landingSeen()), 'the landing page showed')
      assert(!d.errors.length, d.errors.join(' / '))
    })
    await ctxClose(d)
  }

  // ---------- W6: signed in with no trips ----------
  {
    const d = await device({ trips: [] })
    await check('W6 signed in with no trips: "No trips yet" with "Plan a trip" (to /trips/new) and "Try the sample trip"', async () => {
      await open(d.page)
      const card = d.page.locator('.firsttrip')
      await card.waitFor()
      assert(flat(await card.innerText()).includes('No trips yet'), 'no "No trips yet"')
      const plan = card.getByRole('link', { name: 'Plan a trip' })
      assert(new URL(await plan.getAttribute('href'), BASE).pathname.endsWith('/trips/new'), 'Plan a trip does not go to /trips/new')
      assert(await card.getByRole('button', { name: 'Try the sample trip' }).isVisible(), 'no Try the sample trip')
      assert(!(await d.page.locator('.actions').getByRole('link', { name: 'New trip' }).count()), 'New trip shows twice')
      await plan.click()
      await until('the new-trip page', () => new URL(d.page.url()).pathname.endsWith('/trips/new'))
      assert(!d.errors.length, d.errors.join(' / '))
    })
    await check('W6 "Try the sample trip" adds the sample with its seedId and opens it', async () => {
      await open(d.page)
      await d.page.locator('.firsttrip').getByRole('button', { name: 'Try the sample trip' }).click()
      await until('the sample\'s Now', () => new URL(d.page.url()).pathname.endsWith(`/trips/${TRIP}/now`))
      const trips = await until('the stored sample', async () => {
        const t = await stored(d.page, 'travel:trips:v1')
        return Array.isArray(t) && t.length ? t : null
      })
      const want = romeCopy()
      assert(trips.length === 1 && trips[0].id === TRIP && trips[0].seedId === want.seedId, `stored: ${JSON.stringify(trips.map(t => [t.id, t.seedId]))}`)
      assert(trips[0].seedVersion === want.seedVersion && trips[0].edited === false, `seedVersion ${trips[0].seedVersion}, edited ${trips[0].edited}`)
      assert(!d.errors.length, d.errors.join(' / '))
    })
    /** Gives the stored sample an older plan version and a change of its own, as when a newer plan was pushed. */
    const older = (v, title) => d.page.evaluate(([v, title, id]) => {
      const list = JSON.parse(localStorage.getItem('travel:trips:v1'))
      const t = list.find(x => x.id === id)
      Object.assign(t, { seedVersion: v, edited: true, title })
      localStorage.setItem('travel:trips:v1', JSON.stringify(list))
    }, [v, title, TRIP])
    await check('W6 a newer version of the sample\'s plan still reaches it: Keep mine keeps your copy', async () => {
      await older('0ld0ld00', 'Rome, my way')
      await open(d.page, `trips/${TRIP}/now`)
      const bar = d.page.locator('.updbar')
      await bar.waitFor()
      await bar.getByRole('button', { name: 'Keep mine' }).click()
      await until('the bar gone', async () => !(await bar.count()))
      const t = (await stored(d.page, 'travel:trips:v1')).find(x => x.id === TRIP)
      assert(t.title === 'Rome, my way' && t.seedVersion === romeCopy().seedVersion, `after Keep mine: ${t.title}, ${t.seedVersion}`)
      await open(d.page, `trips/${TRIP}/now`)
      assert(!(await d.page.locator('.updbar').count()), 'offered again after Keep mine')
    })
    await check('W6 ... and Update takes the newer plan', async () => {
      await older('0ld0ld01', 'Rome, my way')
      await open(d.page, `trips/${TRIP}/now`)
      const bar = d.page.locator('.updbar')
      await bar.waitFor()
      await bar.getByRole('button', { name: 'Update' }).click()
      await until('the bar gone', async () => !(await bar.count()))
      const t = (await stored(d.page, 'travel:trips:v1')).find(x => x.id === TRIP)
      assert(t.title === 'Rome' && t.seedId === TRIP && t.seedVersion === romeCopy().seedVersion, `after Update: ${t.title}, ${t.seedVersion}`)
      assert(!d.errors.length, d.errors.join(' / '))
    })
    await ctxClose(d)
  }
  // D37: the sample opens on the live guide it is there to show, as a preview of its second day at 16:40 (the
  // moment the landing page shows), unless the sample's dates are today.
  for (const [at, preview] of [['2026-09-30T12:00', true], ['2026-12-02T12:00', true], ['2026-10-10T11:00', false]]) {
    const d = await device({ trips: [] })
    await live(d.page, at)
    await check(`D37 "Try the sample trip" on ${at.slice(0, 10)} opens ${preview ? 'a preview of Fri 9 Oct 16:40 on Now' : 'the live guide'}`, async () => {
      await open(d.page)
      await d.page.locator('.firsttrip').getByRole('button', { name: 'Try the sample trip' }).click()
      await until('the sample\'s Now', () => new URL(d.page.url()).pathname.endsWith(`/trips/${TRIP}/now`))
      await ready(d.page)
      const bar = d.page.locator('.pvbar')
      if (preview) {
        assert(new URL(d.page.url()).searchParams.get('at') === '2026-10-09T16:40', `opened ${d.page.url()}`)
        await bar.waitFor({ timeout: 5000 })
        assert(flat(await bar.innerText()).includes('16:40'), `preview bar: ${flat(await bar.innerText())}`)
        assert(flat(await d.page.locator('main, .shell').first().innerText()).includes('Pantheon'), 'Now does not show the 16:40 moment (next: Pantheon)')
      }
      else {
        assert(!new URL(d.page.url()).searchParams.get('at'), `opened ${d.page.url()}`)
        assert(!(await bar.count()), 'a preview opened on the trip\'s own dates')
      }
      assert(!d.errors.length, d.errors.join(' / '))
    })
    await ctxClose(d)
  }
  {
    // D43: another trip's notes stay out of an account that doesn't have that trip.
    const d = await device({ trips: [] })
    const listed = async () => (await d.page.locator('.notes .ncard, .notes a').allInnerTexts()).map(flat).join(' | ')
    await check('D43 a new account\'s home and Notes list only the notes of no trip (the how-to); the sample brings no personal notes', async () => {
      await open(d.page)
      await d.page.getByRole('heading', { name: 'Notes & chats' }).waitFor()
      const home = await listed()
      assert(home.includes('How to use the Travels app') && !/Rome|planning chat|Conquer/.test(home), `home lists: ${home}`)
      await open(d.page, 'notes')
      const all = flat(await d.page.locator('.notes-page').innerText())
      assert(all.includes('How to use the Travels app') && !/our planning chat|Conquer Rome|illustrated Rome/.test(all), `Notes lists: ${all.slice(0, 300)}`)
      await open(d.page)
      await d.page.locator('.firsttrip').getByRole('button', { name: 'Try the sample trip' }).click()
      await until('the sample\'s Now', () => new URL(d.page.url()).pathname.endsWith(`/trips/${TRIP}/now`))
      await open(d.page)
      await d.page.getByRole('heading', { name: 'Notes & chats' }).waitFor()
      // The research and chat notes of the owner's own trip left the repository (30 Sep decision): the sample has none.
      const withSample = await listed()
      assert(withSample.includes('How to use the Travels app') && !/planning chat|Conquer Rome|illustrated Rome/.test(withSample), `with the sample, home lists: ${withSample}`)
      assert(!d.errors.length, d.errors.join(' / '))
    })
    await check('a note\'s Back link never leaves the app (?from=//another-site)', async () => {
      await open(d.page, 'notes/2026-09-30-how-to-use-travels?from=//evil.example/x')
      const href = await d.page.locator('a[aria-label="Back"]').first().getAttribute('href')
      assert(href && href.startsWith('/') && !href.startsWith('//') && !href.includes('evil'), `Back goes to ${href}`)
    })
    await ctxClose(d)
  }
  // The home's header holds five buttons for every signed-in device (Notes, Theme, Friends, Account, Settings): each keeps
  // 44 x 44, and the logo stays whole.
  for (const width of [390, 360, 320]) {
    const d = await device({ width })
    await check(`the home's header at ${width} px: the Travels link and each button at least 44 x 44, the logo whole, nothing cut`, async () => {
      await open(d.page)
      const m = await d.page.evaluate(() => {
        const top = document.querySelector('.home-top')
        const size = (el) => {
          const r = el.getBoundingClientRect()
          return [Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10]
        }
        return {
          controls: [...top.querySelectorAll('a, button')].map(el => [el.getAttribute('aria-label') ?? '', ...size(el)]),
          logo: size(top.querySelector('.brand svg')),
          cut: top.scrollWidth - top.clientWidth,
        }
      })
      assert(m.controls.length === 6, `controls: ${JSON.stringify(m.controls)}`)
      const small = m.controls.filter(([, w, h]) => w < 44 || h < 44)
      assert(!small.length, `under 44 px: ${JSON.stringify(small)}`)
      assert(m.logo[0] >= 29.5 && m.logo[1] >= 29.5, `the logo is ${m.logo.join(' x ')}`)
      assert(m.cut <= 0 && await noSideScroll(d.page), `the header overflows by ${m.cut} px`)
    })
    await ctxClose(d)
  }
  {
    const d = await device({ trips: [] })
    await check('Settings offers the sample trip while it isn\'t on the device, and Add puts it there', async () => {
      await open(d.page, 'settings')
      const sec = d.page.locator('section').filter({ has: d.page.getByRole('heading', { name: 'Try the sample trip' }) })
      await sec.getByRole('button', { name: /Add the sample trip/ }).click()
      await until('the toast', async () => flat(await d.page.locator('body').innerText()).includes('Added the sample trip: Rome'))
      const t = await stored(d.page, 'travel:trips:v1')
      assert(Array.isArray(t) && t.length === 1 && t[0].seedId === TRIP, `stored: ${JSON.stringify(t?.map?.(x => x.id))}`)
      await until('the section gone', async () => !(await sec.count()))
    })
    await ctxClose(d)
  }

  // ---------- W7: signing out ----------
  {
    // The remembered account's trip and progress have never reached its cloud copy (no sync memory): 2 changes.
    const d = await device({ progress: seedS() })
    await check('W7 Sign out with changes not in the account yet: the warning, with the count; Stay signed in keeps everything', async () => {
      await open(d.page, 'settings')
      const card = d.page.locator('#account')
      await card.getByRole('button', { name: 'Sign out', exact: true }).click()
      const warn = card.getByRole('alert')
      await warn.waitFor()
      const text = flat(await warn.innerText())
      assert(text.startsWith('2 changes haven\'t reached your account yet. Stay signed in until you\'re online, or sign out anyway.'), `warning: ${text}`)
      assert(await d.page.evaluate(() => document.activeElement?.textContent.trim()) === 'Stay signed in', 'focus is not on Stay signed in')
      await warn.getByRole('button', { name: 'Stay signed in' }).click()
      await until('the warning gone', async () => !(await warn.count()))
      assert(new URL(d.page.url()).pathname.endsWith('/settings'), `moved to ${d.page.url()}`)
      const a = await stored(d.page, 'travel:account:v1')
      assert(a?.uid === TEST_ACCOUNT.uid && !a.out, `account: ${JSON.stringify(a)}`)
      assert((await stored(d.page, 'travel:trips:v1'))?.length === 1, 'the trips changed')
      await open(d.page)
      assert(await d.page.locator('.tcard').count(), 'the home lost its trips')
    })
    await check('W7 ... Sign out anyway goes to the landing page; the device copy stays for the same account, hidden', async () => {
      await open(d.page, 'settings')
      const card = d.page.locator('#account')
      await card.getByRole('button', { name: 'Sign out', exact: true }).click()
      await card.getByRole('alert').getByRole('button', { name: 'Sign out anyway' }).click()
      await until('the landing page', () => onLanding(d.page))
      const a = await stored(d.page, 'travel:account:v1')
      assert(a?.uid === TEST_ACCOUNT.uid && a.out === true, `account: ${JSON.stringify(a)}`)
      assert((await stored(d.page, 'travel:trips:v1'))?.length === 1, 'the device copy was removed')
      assert(!/ROME|Upcoming/.test(await d.page.locator('body').innerText()), 'the trips show')
      await open(d.page, `trips/${TRIP}/now`)
      await until('back at "/"', () => onLanding(d.page))
      assert(!d.errors.length, d.errors.join(' / '))
    })
    await ctxClose(d)
  }
  {
    const d = await device({ trips: [] })
    await check('W7 Sign out with nothing waiting goes straight to the landing page', async () => {
      await open(d.page, 'settings')
      await d.page.locator('#account').getByRole('button', { name: 'Sign out', exact: true }).click()
      await until('the landing page', () => onLanding(d.page))
      assert(!(await d.page.getByRole('alert').count()), 'a warning showed')
    })
    await ctxClose(d)
  }
  {
    const d = await device({ progress: seedS() })
    await check('"Sign out and remove from this device" asks first (naming what would be lost); No changes nothing', async () => {
      await open(d.page, 'settings')
      let asked = ''
      d.page.once('dialog', (dlg) => {
        asked = dlg.message()
        void dlg.dismiss()
      })
      await d.page.getByRole('button', { name: 'Sign out and remove from this device' }).click()
      await until('the question', () => asked)
      assert(asked.startsWith('Sign out and remove your trips from this device? 2 changes haven\'t reached your account yet and will be lost.'), `asked: ${asked}`)
      await sleep(300)
      assert(new URL(d.page.url()).pathname.endsWith('/settings'), 'left settings')
      assert((await stored(d.page, 'travel:account:v1'))?.uid === TEST_ACCOUNT.uid, 'the account was forgotten')
    })
    await check('... Yes signs out, removes the device copy and the remembered account, and shows the landing page', async () => {
      d.page.once('dialog', dlg => void dlg.accept())
      await d.page.getByRole('button', { name: 'Sign out and remove from this device' }).click()
      await until('the landing page', () => onLanding(d.page))
      assert(await stored(d.page, 'travel:account:v1') === null, 'the account is still remembered')
      const trips = await stored(d.page, 'travel:trips:v1')
      assert(!trips || !trips.length, `trips left: ${trips?.length}`)
      assert(!Object.keys((await stored(d.page, 'travel:progress:v1')) ?? {}).length, 'progress left')
      assert(!d.errors.length, d.errors.join(' / '))
    })
    await ctxClose(d)
  }

  // ---------- W8: the session is gone ----------
  {
    const d = await device({})
    // This device uses the cloud, so Firebase starts and finds no session of the remembered account.
    await d.ctx.addInitScript(() => {
      try {
        localStorage.setItem('travel:cloud:on', 'true')
      }
      catch { /* storage refused */ }
    })
    await check('W8 a remembered account whose session is gone: the app opens into the trips, and Home asks to sign in again', async () => {
      await open(d.page)
      await d.page.locator('.tcard').first().waitFor()
      const again = d.page.locator('.again')
      await again.waitFor({ timeout: 15000 })
      assert(flat(await again.innerText()).startsWith('Sign in again to keep saving to your account.'), `home: ${flat(await again.innerText())}`)
      assert(await again.getByRole('button', { name: 'Sign in with Google' }).isVisible(), 'no sign-in button')
      assert(!(await d.landingSeen()), 'the landing page showed')
      assert(await d.page.locator('.tcard').count(), 'the trips are gone')
    })
    await check('W8 ... and Settings asks too, with the account still there to sign out of or remove', async () => {
      await go(d.page, '/settings')
      const card = d.page.locator('#account')
      await card.locator('.again').waitFor()
      const text = flat(await card.innerText())
      assert(text.includes('Sign in again to keep saving to your account.'), `settings: ${text}`)
      assert(text.includes(TEST_ACCOUNT.email), 'no account shown')
      for (const name of ['Sign in with Google', 'Sign out', 'Sign out and remove from this device']) assert(await card.getByRole('button', { name, exact: true }).count() === 1, `no ${name}`)
      assert(!d.away.length, `requests away from the app: ${d.away.join(', ')}`)
      assert(!d.errors.length, d.errors.join(' / '))
    })
    await ctxClose(d)
  }

  // ---------- slice 10: install guidance, the installed app's launch and the app shortcuts (docs/ux/decisions.md) ----------
  {
    const LIVE_AT = '2026-10-09T16:40'
    const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'
    const CARD_TEXT = 'Add Travels to your Home Screen. It opens full screen and works offline.'
    const pathOf = page => new URL(page.url()).pathname
    /** The Home Screen app on an iPhone (navigator.standalone), from the first script on. */
    const installedApp = d => d.ctx.addInitScript(() => {
      try {
        Object.defineProperty(Navigator.prototype, 'standalone', { get: () => true, configurable: true })
      }
      catch { /* read-only */ }
    })
    /** What sits just before and after the install card: "trips", "firsttrip", a section's heading, or a class. */
    const around = page => page.evaluate(() => {
      const card = document.querySelector('section.install')
      const tag = el => !el ? null : el.classList.contains('firsttrip') ? 'firsttrip' : el.querySelector('.tcard') ? 'trips' : el.querySelector('h2')?.textContent.trim() ?? el.className
      return { before: tag(card?.previousElementSibling), after: tag(card?.nextElementSibling) }
    })
    const sizes = loc => loc.evaluateAll(els => els.map((el) => {
      const r = el.getBoundingClientRect()
      return [el.textContent.trim(), Math.round(r.width), Math.round(r.height)]
    }))

    for (const dark of [false, true]) {
      const d = await device({ dark })
      await live(d.page, LIVE_AT)
      await check(`I1 a phone browser's Home${dark ? ', dark' : ''}: the install card right after the trip list, with How and Not now (44 px, text at 4.5:1), no gold Install button, and Home stays Home with a live trip`, async () => {
        await open(d.page)
        const card = d.page.locator('section.install')
        await card.waitFor()
        assert(flat(await card.locator('.ic-t').innerText()) === CARD_TEXT, `card: ${flat(await card.innerText())}`)
        const btns = await sizes(card.locator('button'))
        assert(JSON.stringify(btns.map(b => b[0])) === '["How","Not now"]', `buttons: ${JSON.stringify(btns)}`)
        assert(btns.every(([, w, h]) => w >= 44 && h >= 44), `under 44 px: ${JSON.stringify(btns)}`)
        const where = await around(d.page)
        assert(where.before === 'trips' && ['Notes & chats', 'actions'].includes(where.after), `card between ${JSON.stringify(where)}`)
        const low = (await lowContrast(d.page)).filter(l => l.text.startsWith(CARD_TEXT.slice(0, 30)) || ['How', 'Not now'].includes(l.text))
        assert(!low.length, `low contrast: ${JSON.stringify(low)}`)
        assert(!(await d.page.getByRole('button', { name: /Install the app/ }).count()) && !(await d.page.locator('.actions .btn.gold').count()), 'the gold Install button is still there')
        await sleep(1500)
        assert(pathOf(d.page) === HOME_PATH, `a browser tab left Home for ${d.page.url()}`)
        assert(await noSideScroll(d.page), `sideways scroll: ${JSON.stringify(await sideScroll(d.page))}`)
        assert(!d.errors.length, d.errors.join(' / '))
      })
      await ctxClose(d)
    }
    {
      const d = await device({ userAgent: IPHONE })
      await check('I2 How opens the steps as a sheet: the storage line first, three steps for iPhone Safari, then the online and flight mode check; closing it keeps Home', async () => {
        await open(d.page)
        await d.page.locator('section.install').getByRole('button', { name: 'How', exact: true }).click()
        const sheet = d.page.getByRole('dialog', { name: 'Add to Home Screen' })
        await sheet.waitFor()
        const text = flat(await sheet.innerText())
        const order = [
          'Signed in? Your trips come with you. Not signed in? The Home Screen app starts empty, so sign in or export a backup first.',
          'Tap Share', 'the square with an arrow', 'On iOS 26 it can sit behind the ··· button.', 'Choose Add to Home Screen.', 'Open Travels from your Home Screen.',
          'Then open Travels from the Home Screen once while online and check your trip is there, and once in flight mode.',
        ]
        const at = order.map(s => text.indexOf(s))
        assert(at.every((i, k) => i >= 0 && (k === 0 || i > at[k - 1])), `sheet: ${text}`)
        assert(await sheet.locator('ol li').count() === 3, 'not three steps')
        assert(new URL(d.page.url()).searchParams.get('install') === '1', 'the sheet is not in the URL')
        await sheet.getByRole('button', { name: 'Got it' }).click()
        await until('the sheet closed', async () => !(await d.page.getByRole('dialog').count()))
        assert(pathOf(d.page) === HOME_PATH && !new URL(d.page.url()).searchParams.has('install'), `after closing: ${d.page.url()}`)
        assert(!d.errors.length, d.errors.join(' / '))
      })
      await ctxClose(d)
    }
    {
      const d = await device({})
      await check('I2 on another browser the sheet says to use the browser\'s menu', async () => {
        await open(d.page, '?install=1')
        const sheet = d.page.getByRole('dialog', { name: 'Add to Home Screen' })
        await sheet.waitFor()
        const text = flat(await sheet.innerText())
        assert(text.includes('Use your browser\'s menu: Install app or Add to Home screen.') && !text.includes('Tap Share'), `sheet: ${text}`)
      })
      await check('I3 Not now hides the card on this device for good (travel:ui:install-hide:v1) and leaves the trips alone', async () => {
        await open(d.page)
        const before = JSON.stringify(await stored(d.page, 'travel:trips:v1'))
        await d.page.locator('section.install').getByRole('button', { name: 'Not now' }).click()
        await until('the card gone', async () => !(await d.page.locator('section.install').count()))
        assert(await stored(d.page, 'travel:ui:install-hide:v1') === 1, `stored: ${await stored(d.page, 'travel:ui:install-hide:v1')}`)
        assert(JSON.stringify(await stored(d.page, 'travel:trips:v1')) === before, 'the trips changed')
        await open(d.page)
        await d.page.locator('.tcard').first().waitFor()
        assert(!(await d.page.locator('section.install').count()), 'the card is back after a reload')
        assert(!d.errors.length, d.errors.join(' / '))
      })
      await ctxClose(d)
    }
    {
      const d = await device({ trips: [] })
      await check('I4 signed in with no trips: the install card directly under the first-trip card, above Notes', async () => {
        await open(d.page)
        await d.page.locator('section.install').waitFor()
        await d.page.getByRole('heading', { name: 'Notes & chats' }).waitFor()
        const where = await around(d.page)
        assert(where.before === 'firsttrip' && where.after === 'Notes & chats', `card between ${JSON.stringify(where)}`)
      })
      await ctxClose(d)
    }
    {
      const d = await device({})
      await installedApp(d)
      await live(d.page, LIVE_AT)
      await check('I5 installed: the first Home of a session with one live trip opens its Now in place of Home; All trips then shows Home for the rest of the session', async () => {
        await open(d.page)
        await until('the live trip\'s Now', () => pathOf(d.page).endsWith(`/trips/${TRIP}/now`))
        assert(!(await d.page.evaluate(() => history.state?.back)), 'Home stayed in the history (not replaced)')
        await d.page.getByRole('link', { name: 'All trips' }).first().click()
        await until('Home', () => pathOf(d.page) === HOME_PATH)
        await d.page.locator('.tcard').first().waitFor()
        await sleep(1200)
        assert(pathOf(d.page) === HOME_PATH, `left Home again for ${d.page.url()}`)
        assert(!(await d.page.locator('section.install').count()), 'the install card shows in the installed app')
        await open(d.page)
        await d.page.locator('.tcard').first().waitFor()
        await sleep(1200)
        assert(pathOf(d.page) === HOME_PATH, `a reload in the same session left Home for ${d.page.url()}`)
        assert(!d.errors.length, d.errors.join(' / '))
      })
      await check('I5 installed: Settings has no install steps', async () => {
        await open(d.page, 'settings')
        const text = flat(await d.page.locator('.appsettings').innerText())
        assert(!text.includes('Add Travels to your Home Screen') && !(await d.page.getByRole('button', { name: 'How to add it' }).count()), `settings: ${text.slice(-300)}`)
      })
      await ctxClose(d)
    }
    {
      const d = await device({})
      await installedApp(d)
      await live(d.page, LIVE_AT)
      await d.ctx.addInitScript(() => {
        try {
          localStorage.setItem('travel:cloud:on', 'true')
        }
        catch { /* storage refused */ }
      })
      await check('I6 installed, with "Sign in again" on Home: the launch stays on Home, so the warning is seen', async () => {
        await open(d.page)
        await d.page.locator('.again').waitFor({ timeout: 15000 })
        await sleep(1500)
        assert(pathOf(d.page) === HOME_PATH, `left Home for ${d.page.url()}`)
        assert(await d.page.locator('.again').isVisible() && await d.page.locator('.tcard').count(), 'no warning or no trips')
        console.log('    (installed launch with signInAgain shown: stayed on Home)')
        assert(!d.errors.length, d.errors.join(' / '))
      })
      await ctxClose(d)
    }
    {
      const d = await device({})
      await live(d.page, LIVE_AT)
      await check('S1 the "Add a cost" shortcut (/?go=cost) opens the live trip\'s Costs with the pad open, and "Now" (/?go=now) its Now', async () => {
        await open(d.page, '?go=cost')
        await until('the live trip\'s Costs', () => pathOf(d.page).endsWith(`/trips/${TRIP}/costs`) && new URL(d.page.url()).searchParams.get('cost') === 'new')
        await d.page.locator('.padcard').waitFor()
        await open(d.page, '?go=now')
        await until('the live trip\'s Now', () => pathOf(d.page).endsWith(`/trips/${TRIP}/now`))
        assert(!d.errors.length, d.errors.join(' / '))
      })
      await ctxClose(d)
    }
    {
      const d = await device({})
      await live(d.page, '2026-10-01T10:00')
      await check('S2 before the trip, /?go=now opens the next upcoming trip\'s Now', async () => {
        await open(d.page, '?go=now')
        await until('the upcoming trip\'s Now', () => pathOf(d.page).endsWith(`/trips/${TRIP}/now`))
      })
      await ctxClose(d)
    }
    {
      const d = await device({ trips: [] })
      await check('S2 with no trips, /?go=cost keeps Home and drops the query', async () => {
        await open(d.page, '?go=cost')
        await d.page.locator('.firsttrip').waitFor()
        await until('the query dropped', () => !new URL(d.page.url()).searchParams.has('go'))
        assert(pathOf(d.page) === HOME_PATH, `went to ${d.page.url()}`)
      })
      await ctxClose(d)
    }
    if (srv) {
      await check('S3 the built manifest has the shortcuts "Now" and "Add a cost" under the app\'s base, and no id; the page names the Home Screen app "Travels"', async () => {
        const man = JSON.parse(readFileSync(join(ROOT, '.output/public/manifest.webmanifest'), 'utf8'))
        const sc = (man.shortcuts ?? []).map(s => [s.name, s.url])
        assert(JSON.stringify(sc) === JSON.stringify([['Now', `${HOME_PATH}?go=now`], ['Add a cost', `${HOME_PATH}?go=cost`]]), `shortcuts: ${JSON.stringify(sc)}`)
        assert(!('id' in man), `manifest id: ${man.id}`)
        const html = readFileSync(join(ROOT, '.output/public/index.html'), 'utf8')
        assert(/<meta name="apple-mobile-web-app-title" content="Travels">/.test(html), 'no apple-mobile-web-app-title')
      })
    }
  }

  // ---------- D39: what Settings says about your data ----------
  {
    const d = await device({})
    await check('Settings: "Your data" says everything is saved to your account in the cloud and kept on this device, with Export everything and Import a backup', async () => {
      await open(d.page, 'settings')
      const sec = d.page.locator('section').filter({ has: d.page.getByRole('heading', { name: 'Your data' }) })
      const text = flat(await sec.innerText())
      assert(text.includes('Everything you record is saved to your account in the cloud and kept on this device for offline use'), `your data: ${text}`)
      assert(await sec.getByRole('button', { name: 'Export everything' }).count() === 1, 'no Export everything')
      assert(await sec.locator('input[type=file]').count() === 1, 'no Import a backup')
      assert(!(await d.page.getByText('Delete all data on this device').count()), 'the old wipe is still there')
      assert(!(await d.page.getByRole('heading', { name: 'Try the sample trip' }).count()), 'offers the sample it already has')
    })
    await ctxClose(d)
  }

  // ---------- E1 to E5: honest first and last screens (slice 15) ----------
  await honestScreenChecks()

  // ---------- U1 to U5: a new version waits for your tap (slice 03) ----------
  if (srv) await newVersionChecks()

  // ---------- copy ----------
  await check('no em dash in the files of this package; the page head reads "Travels: your trip, live" and keeps noindex', async () => {
    const files = ['app/pages/index.vue', 'app/components/InstallCard.vue', 'app/components/InstallSheet.vue', 'app/components/LandingPage.vue', 'app/components/AccountCard.vue', 'app/pages/settings.vue', 'app/app.config.ts', 'nuxt.config.ts', 'tests/e2e/landing.e2e.mjs',
      'app/error.vue', 'app/spa-loading-template.html', 'app/pages/trips/[id].vue', 'app/pages/f/[token].vue']
    const bad = files.filter(f => readFileSync(join(ROOT, f), 'utf8').includes(EM_DASH))
    assert(!bad.length, `em dash in ${bad.join(', ')}`)
    const cfg = readFileSync(join(ROOT, 'nuxt.config.ts'), 'utf8')
    assert(cfg.includes('title: \'Travels: your trip, live\'') && cfg.includes('noindex, nofollow'), 'nuxt.config.ts head')
    const app = readFileSync(join(ROOT, 'app/app.config.ts'), 'utf8')
    assert(!app.includes('firebaseLive'), 'firebaseLive is still in app.config.ts')
    const home = readFileSync(join(ROOT, 'app/pages/index.vue'), 'utf8') + readFileSync(join(ROOT, 'app/components/AccountCard.vue'), 'utf8')
    assert(!home.includes('not-owner') && !home.includes('github.io'), 'not-owner or the GitHub Pages block is still there')
  })
}
finally {
  await browser.close()
  await srv?.close()
}

/** Every file under a folder, as paths relative to it. */
function filesIn(dir, rel = '') {
  return readdirSync(join(dir, rel)).flatMap((f) => {
    const r = rel ? `${rel}/${f}` : f
    return statSync(join(dir, r)).isDirectory() ? filesIn(dir, r) : [r]
  })
}

/**
 * Build A (the generated site) and build B made from it: every page carries its build's stamp
 * (<meta name="travels-build">), and B's service worker lists the pages under a new revision and its build has a new
 * id, as a new build would. `put(name)` puts one of them in the folder served at one address.
 */
function twoBuilds() {
  const src = join(ROOT, '.output/public')
  const tmp = mkdtempSync(join(tmpdir(), 'travels-builds-'))
  const dirs = {}
  for (const name of ['A', 'B']) {
    const dir = join(tmp, name)
    cpSync(src, dir, { recursive: true })
    for (const f of filesIn(dir).filter(f => f.endsWith('.html'))) {
      const p = join(dir, f)
      writeFileSync(p, readFileSync(p, 'utf8').replace('</head>', `<meta name="travels-build" content="${name}"></head>`))
    }
    if (name === 'B') {
      const sw = join(dir, 'sw.js')
      const text = readFileSync(sw, 'utf8')
      assert(/url:"\/",revision:"[^"]+"/.test(text), 'no revision for "/" in sw.js')
      // Every page of B differs from A (its stamp), so, as in a real new build, every page entry (a URL with no file
      // extension, "/" included) gets a new revision. Matching only the entries that share "/"'s revision missed a page
      // prerendered a millisecond later (its HTML carries its own prerenderedAt), so B kept A's copy of that page.
      let pages = 0
      writeFileSync(sw, text.replace(/url:"([^"]*)",revision:"([^"]+)"/g, (entry, url, rev) => {
        if (url !== '/' && /\.[a-z0-9]+$/i.test(url)) return entry
        pages++
        return `url:"${url}",revision:"build-b-${rev}"`
      }))
      assert(pages > 1, `only ${pages} page entries in sw.js`)
      const latest = join(dir, '_nuxt/builds/latest.json')
      try {
        writeFileSync(latest, JSON.stringify({ ...JSON.parse(readFileSync(latest, 'utf8')), id: 'build-b', timestamp: Date.now() }))
      }
      catch { /* no build manifest */ }
    }
    dirs[name] = dir
  }
  const live = join(tmp, 'live')
  return {
    live,
    put(name) {
      rmSync(live, { recursive: true, force: true })
      cpSync(dirs[name], live, { recursive: true })
    },
    remove: () => rmSync(tmp, { recursive: true, force: true }),
  }
}

/**
 * U1 to U5 (docs/ux/decisions.md, slice 03 and rulings 3 and 4 of the challenge): with build A open and in control,
 * build B is put in place and found. No page load happens until "Update now" in Settings, through a sheet opened and
 * closed by its query, two tabs, a hidden then visible cycle and 70 s; the notice shows only at calm moments; offline,
 * a cold reopen still opens A; online, Update now loads B.
 */
async function newVersionChecks() {
  await check('U1 the built app has no outdated-build poll (builds/latest.json), and its service worker waits: skipWaiting only on a message, clientsClaim kept', async () => {
    const out = join(ROOT, '.output/public')
    // The app's own scripts. The service worker lists the file _nuxt/builds/latest.json among those it keeps, which is
    // no poll.
    const polls = filesIn(out).filter(f => f.startsWith('_nuxt/') && f.endsWith('.js') && readFileSync(join(out, f), 'utf8').includes('builds/latest.json'))
    assert(!polls.length, `builds/latest.json in ${polls.join(', ')}`)
    const sw = readFileSync(join(out, 'sw.js'), 'utf8')
    assert(sw.split('skipWaiting()').length === 2 && /"SKIP_WAITING"===\w+\.data\.type&&self\.skipWaiting\(\)/.test(sw), 'skipWaiting outside the SKIP_WAITING message')
    assert(sw.includes('clientsClaim()'), 'no clientsClaim')
  })

  const builds = twoBuilds()
  builds.put('A')
  const two = await serveBuild(4185, builds.live)
  const at = path => new URL(path, two.url).href
  const d = await phone(browser, { sw: true })
  const { ctx, page } = d
  let loads = 0
  page.on('load', () => loads++)
  const stamp = p => p.evaluate(() => document.querySelector('meta[name="travels-build"]')?.content ?? null)
  const sameLoad = () => page.evaluate(() => window.__sameLoad === true).catch(() => false)
  const notices = () => page.evaluate(() => window.__notices ?? [])
  const sheetOpen = () => page.evaluate(() => !!document.querySelector('[aria-modal="true"]'))
  /** As if the phone showed another app, then this one again. */
  const hideAndShow = async () => {
    await page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' })
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await sleep(1500)
    await page.evaluate(() => {
      delete document.visibilityState
      delete document.hidden
      document.dispatchEvent(new Event('visibilitychange'))
    })
  }
  let firstLoads = 0
  try {
    await check('U2 with build A open and in control, build B is found and waits; meanwhile a sheet opened by its query, and the notice waits until it closes, then shows once', async () => {
      await page.goto(at(`trips/${TRIP}/now`), { waitUntil: 'domcontentloaded' })
      await ready(page)
      await page.waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 20000 })
      assert(await stamp(page) === 'A', `build ${await stamp(page)} opened`)
      firstLoads = loads
      await page.evaluate((text) => {
        window.__sameLoad = true
        window.__notices = []
        const seen = new WeakSet()
        new MutationObserver(() => {
          for (const t of document.querySelectorAll('.toast')) {
            if (seen.has(t) || t.querySelector('.txt')?.textContent.trim() !== text) continue
            seen.add(t)
            const el = document.activeElement
            window.__notices.push({
              path: location.pathname,
              sheet: !!document.querySelector('[aria-modal="true"]'),
              focus: el && el !== document.body ? el.tagName : null,
              actions: [...t.querySelectorAll('button')].map(b => b.textContent.trim()),
            })
          }
        }).observe(document.body, { childList: true, subtree: true })
      }, NOTICE)
      await go(page, 'plan?day=fri&stop=pantheon')
      await until('the stop sheet', sheetOpen)
      builds.put('B')
      await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update())
      await until('build B waiting', () => page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting), 30000)
      await sleep(5000)
      assert(!(await notices()).length, `the notice showed over the sheet: ${JSON.stringify(await notices())}`)
      await page.keyboard.press('Escape')
      await until('the sheet to close', async () => !(await sheetOpen()))
      await until('the notice', async () => (await notices()).length > 0, 10000)
      const [n] = await notices()
      assert(!n.sheet && !n.focus && !n.path.endsWith('/costs'), `not a calm moment: ${JSON.stringify(n)}`)
      assert(JSON.stringify(n.actions) === '["Settings"]', `actions: ${JSON.stringify(n.actions)}`)
      assert(await sameLoad() && loads === firstLoads, `the page loaded again (${loads - firstLoads})`)
      assert(await stamp(page) === 'A', 'not build A')
    })

    await check('U3 no page load through a sheet opened and closed again by its query, two tabs and a hidden then visible cycle; on the return the notice shows once more, and its Settings opens the App version row, in view and focused', async () => {
      await go(page, 'plan?day=fri&stop=pantheon')
      await until('the stop sheet', sheetOpen)
      await go(page, 'plan?day=fri')
      await until('the sheet to close', async () => !(await sheetOpen()))
      await go(page, 'now')
      await go(page, 'plan')
      await go(page, 'now')
      await sleep(9000)
      assert((await notices()).length === 1, `notices before the return: ${(await notices()).length}`)
      await hideAndShow()
      await until('the notice on the return', async () => (await notices()).length === 2, 10000)
      const n = (await notices())[1]
      assert(!n.sheet && !n.focus, `not a calm moment: ${JSON.stringify(n)}`)
      await page.locator('.toast').filter({ hasText: NOTICE }).getByRole('button', { name: 'Settings' }).click()
      await until('Settings', () => page.evaluate(() => location.pathname.endsWith('/settings')))
      await until('the App version row in focus', () => page.evaluate(() => document.activeElement?.id === 'app-version'))
      const box = await page.locator('#app-version').boundingBox()
      const vh = page.viewportSize().height
      assert(box && box.y >= 0 && box.y + box.height <= vh, `row out of view: ${JSON.stringify(box)} in ${vh}`)
      const row = flat(await page.locator('#app-version').innerText())
      assert(row.includes('A new version is ready') && row.includes('Update now'), `row: ${row}`)
      assert(await sameLoad() && loads === firstLoads, `the page loaded again (${loads - firstLoads})`)
    })

    await check('U4 70 s later the page is still the same load, build A, the notice showed only those two times, and no page error', async () => {
      for (let i = 0; i < 7; i++) await sleep(10000)
      assert(await sameLoad() && loads === firstLoads, `the page loaded again (${loads - firstLoads})`)
      assert(await stamp(page) === 'A', 'not build A')
      assert((await notices()).length === 2, `notices: ${(await notices()).length}`)
      assert(await page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting), 'build B no longer waits')
      assert(!d.errors.length, d.errors.join(' / '))
    })

    await check('U5 offline, a cold reopen of the app still opens build A; online, Settings\' "Update now" (44 px) loads build B', async () => {
      await ctx.setOffline(true)
      const again = await ctx.newPage()
      try {
        await again.goto(at(`trips/${TRIP}/now`), { waitUntil: 'domcontentloaded' })
        await ready(again)
        assert(await stamp(again) === 'A', `offline reopen opened build ${await stamp(again)}`)
        assert(await again.locator('.shell').count() === 1, 'no app shell offline')
      }
      finally {
        await again.close()
        await ctx.setOffline(false)
      }
      assert(await sameLoad() && loads === firstLoads, 'the first page loaded again')
      const btn = page.getByRole('button', { name: 'Update now' })
      const h = (await btn.boundingBox())?.height ?? 0
      assert(h >= 44, `Update now is ${h} px tall`)
      await btn.click()
      await until('a load into the new version', async () => loads > firstLoads, 20000)
      await ready(page)
      assert(await stamp(page) === 'B', `after Update now: build ${await stamp(page)}`)
      assert(!(await sameLoad()), 'the page did not load again')
      const row = flat(await page.locator('#app-version').innerText())
      assert(row.includes('Travels is up to date'), `row after the update: ${row}`)
      assert(!d.errors.length, d.errors.join(' / '))
    })
  }
  finally {
    await ctx.close().catch(() => {})
    await two.close()
    builds.remove()
  }
}

/** A phone (signed in unless `signedOut`) with a theme chosen in Settings: travel:theme holds 'light' or 'dark'. */
async function themed(theme, opts = {}) {
  // The phone's own setting is the other one, so only the stored choice can explain the colours.
  const d = await device({ ...opts, dark: theme !== 'dark' })
  await d.ctx.addInitScript((t) => {
    try {
      localStorage.setItem('travel:theme', t)
    }
    catch { /* storage refused */ }
  }, theme)
  return d
}

/**
 * E1 to E5 (docs/ux/decisions.md, slice 15): every first and last screen says where you are and offers one way forward,
 * in the app's look and the theme you chose.
 */
async function honestScreenChecks() {
  for (const theme of ['light', 'dark']) {
    const d = await themed(theme)
    await check(`E1 an unknown page (${theme}, chosen in Settings): "This page doesn't exist", one sentence and a 48 px "All trips" on the theme's page background; no path, status code or stack; All trips lands on Home`, async () => {
      await open(d.page, 'no-such-page')
      const main = d.page.locator('main.errpage')
      await main.waitFor()
      const heads = main.getByRole('heading')
      assert(await heads.count() === 1 && flat(await heads.innerText()) === 'This page doesn\'t exist', `headings: ${await heads.allInnerTexts()}`)
      const text = flat(await d.page.locator('body').innerText())
      assert(text.includes('The link may be old or mistyped. Your trips are safe on this phone.'), `page: ${text}`)
      assert(!text.includes('no-such-page') && !/\b404\b/.test(text) && !text.includes('Page not found'), `the path or the code shows: ${text}`)
      const btn = main.getByRole('button', { name: 'All trips' })
      assert(await btn.count() === 1 && await btn.isVisible(), 'no All trips')
      assert(await heightOf(btn) >= 48, `All trips is ${await heightOf(btn)} px tall`)
      const bg = await d.page.evaluate(() => [getComputedStyle(document.body).backgroundColor, document.documentElement.getAttribute('data-theme')])
      assert(bg[0] === PAGE_BG[theme] && bg[1] === theme, `background ${bg[0]}, theme ${bg[1]}`)
      assert(await noSideScroll(d.page), `sideways scroll: ${JSON.stringify(await sideScroll(d.page))}`)
      await btn.click()
      await d.page.locator('.tcard').first().waitFor()
      assert(new URL(d.page.url()).pathname === HOME_PATH, `landed on ${d.page.url()}`)
      assert(!(await d.page.locator('main.errpage').count()), 'the error page stays')
      assert(!d.errors.length, d.errors.join(' / '))
    })
    await ctxClose(d)
  }

  {
    const d = await device({})
    await check('E2 any other error: "Something went wrong", "Your trips are safe on this phone." and a 48 px "Reload" that reloads the page; no message, code or stack', async () => {
      await open(d.page)
      await d.page.locator('.tcard').first().waitFor()
      await d.page.evaluate(() => {
        window.__sameLoad = true
        const nuxt = document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$nuxt
        nuxt.payload.error = { statusCode: 500, statusMessage: 'Internal oops', message: 'boom in a store', stack: 'Error: boom\n    at secretFn (app.js:1:1)' }
      })
      const main = d.page.locator('main.errpage')
      await main.waitFor()
      assert(flat(await main.getByRole('heading').innerText()) === 'Something went wrong', 'heading')
      const text = flat(await main.innerText())
      assert(text.includes('Your trips are safe on this phone.'), `page: ${text}`)
      assert(!/boom|secretFn|oops|\b500\b/.test(text), `the error itself shows: ${text}`)
      const btn = main.getByRole('button', { name: 'Reload' })
      assert(await heightOf(btn) >= 48, `Reload is ${await heightOf(btn)} px tall`)
      await Promise.all([d.page.waitForEvent('load'), btn.click()])
      await ready(d.page)
      assert(!(await d.page.evaluate(() => window.__sameLoad === true)), 'Reload did not load the page again')
      await d.page.locator('.tcard').first().waitFor()
    })
    await ctxClose(d)
  }

  {
    const d = await device({ signedOut: true })
    await check('E3 a /j link that doesn\'t work: "This link doesn\'t work", its sentence and a 48 px "Open Travels" that goes to "/"; no install guidance', async () => {
      await open(d.page, 'j/nope')
      const msg = d.page.locator('.j-msg')
      await d.page.getByRole('heading', { name: 'This link doesn\'t work' }).waitFor()
      assert(flat(await msg.innerText()).includes('Ask the person who sent it for a new one.'), 'no sentence')
      const btn = msg.getByRole('link', { name: 'Open Travels' })
      assert(await heightOf(btn) >= 48, `Open Travels is ${await heightOf(btn)} px tall`)
      assert(!(await d.page.getByText('Add to Home Screen').count()) && !(await d.page.locator('.install').count()), 'install guidance on a join page')
      await btn.click()
      await until('Home', async () => new URL(d.page.url()).pathname === HOME_PATH && onLanding(d.page))
    })
    await check('E3 ... and a /f link that doesn\'t work has the same way out', async () => {
      await open(d.page, 'f/nope')
      await until('"This link doesn\'t work"', async () => flat(await d.page.locator('.who').innerText()).includes('This link doesn’t work'))
      const btn = d.page.locator('.who').getByRole('link', { name: 'Open Travels' })
      assert(await heightOf(btn) >= 48, `Open Travels is ${await heightOf(btn)} px tall`)
      await btn.click()
      await until('Home', async () => new URL(d.page.url()).pathname === HOME_PATH && onLanding(d.page))
      assert(!d.errors.length, d.errors.join(' / '))
    })
    await ctxClose(d)
  }
  {
    const d = await device({})
    await check('E3 ... signed in, Open Travels lands on Home with the trips', async () => {
      await open(d.page, 'j/nope')
      await d.page.locator('.j-msg').getByRole('link', { name: 'Open Travels' }).click()
      await d.page.locator('.tcard').first().waitFor()
      assert(new URL(d.page.url()).pathname === HOME_PATH, `landed on ${d.page.url()}`)
    })
    await ctxClose(d)
  }

  for (const theme of ['dark', 'light']) {
    const d = await themed(theme)
    await check(`E4 with the app's scripts held back, the loading screen shows the app's mark on the ${theme} page background (${theme} chosen in Settings, the phone set to the other), then goes when the app starts`, async () => {
      const held = []
      await d.page.route('**/_nuxt/**', (r) => {
        if (r.request().resourceType() === 'script') held.push(r)
        else return r.continue()
      })
      await d.page.goto(`${BASE}trips/${TRIP}/now`, { waitUntil: 'commit' })
      const loader = d.page.locator('#travels-loading')
      await loader.waitFor({ state: 'attached' })
      const look = await d.page.evaluate(() => ({
        theme: document.documentElement.getAttribute('data-theme'),
        bg: getComputedStyle(document.getElementById('travels-loading')).backgroundColor,
        html: getComputedStyle(document.documentElement).backgroundColor,
        fixed: getComputedStyle(document.getElementById('travels-loading')).position,
        mark: !!document.querySelector('#travels-loading svg rect'),
      }))
      assert(look.theme === theme && look.bg === PAGE_BG[theme] && look.html === PAGE_BG[theme], JSON.stringify(look))
      assert(look.fixed === 'fixed' && look.mark, JSON.stringify(look))
      // The mark comes in 400 ms after the load began, so a fast start is only a calm page in the right colour.
      await until('the mark', () => d.page.evaluate(() => document.getElementById('travels-loading').hasAttribute('data-late')
        && getComputedStyle(document.querySelector('#travels-loading svg')).opacity === '1'), 3000)
      assert(!(await d.page.locator('#__nuxt').evaluate(el => el.children.length)), 'the app started while its scripts were held')
      await d.page.unroute('**/_nuxt/**')
      for (const r of held) await r.continue().catch(() => {})
      await ready(d.page)
      await until('the loading screen gone', async () => !(await d.page.locator('#__nuxt-loader, #travels-loading').count()))
      const bg = await d.page.evaluate(() => getComputedStyle(document.body).backgroundColor)
      assert(bg === PAGE_BG[theme], `the app's background ${bg}`)
      assert(!d.errors.length, d.errors.join(' / '))
    })
    await ctxClose(d)
  }

  if (srv) {
    await check('E4 the built page sets the theme in a script ahead of every stylesheet, so it holds from the first paint; the loading screen has no script and asks no other host', async () => {
      const html = readFileSync(join(ROOT, '.output/public/index.html'), 'utf8')
      const boot = html.indexOf('travel:theme')
      const firstSheet = html.indexOf('rel="stylesheet"')
      assert(boot > 0 && firstSheet > 0 && boot < firstSheet && boot < html.indexOf('<body'), `theme script at ${boot}, first stylesheet at ${firstSheet}`)
      const loader = html.slice(html.indexOf('<div id="__nuxt-loader">'))
      const end = loader.indexOf('<div id="teleports">')
      const own = loader.slice(0, end > 0 ? end : undefined)
      assert(own.includes('id="travels-loading"') && !own.includes('<script') && !/https?:\/\//.test(own.replace('http://www.w3.org/2000/svg', '')), 'the loading screen')
    })
  }

  {
    const d = await device({})
    await d.ctx.addInitScript(() => {
      new MutationObserver(() => {
        const el = document.querySelector('main.missing')
        if (el && !window.__missingFirst) {
          window.__missingFirst = { heading: el.querySelector('h1')?.textContent?.trim(), button: el.querySelector('a.btn')?.textContent?.trim() ?? null }
        }
      }).observe(document, { childList: true, subtree: true })
    })
    await check('E5 a trip that isn\'t on the device, with nothing loading: "Trip not found" at once, its sentence and a 48 px "All trips" that lands on Home', async () => {
      await open(d.page, 'trips/no-such-trip/now')
      const main = d.page.locator('main.missing')
      await main.waitFor()
      const first = await d.page.evaluate(() => window.__missingFirst)
      assert(first?.heading === 'Trip not found' && first.button === 'All trips', `first frame: ${JSON.stringify(first)}`)
      assert(flat(await main.innerText()).includes('It may have been deleted on this device.'), 'no sentence')
      const btn = main.getByRole('link', { name: 'All trips' })
      assert(await heightOf(btn) >= 48, `All trips is ${await heightOf(btn)} px tall`)
      await btn.click()
      await d.page.locator('.tcard').first().waitFor()
      assert(new URL(d.page.url()).pathname === HOME_PATH, `landed on ${d.page.url()}`)
    })
    await ctxClose(d)
  }
  {
    const d = await device({})
    await d.ctx.addInitScript(() => {
      try {
        localStorage.setItem('travel:cloud:on', 'true')
      }
      catch { /* storage refused */ }
      new MutationObserver(() => {
        const el = document.querySelector('main.missing')
        if (el && !window.__missingFirst) {
          window.__missingFirst = { heading: el.querySelector('h1')?.textContent?.trim(), button: el.querySelector('a.btn')?.textContent?.trim() ?? null }
        }
      }).observe(document, { childList: true, subtree: true })
    })
    await check('E5 ... while the account is still starting: "Getting your trip" with "All trips" from the first frame, then "Trip not found" (10 s at most)', async () => {
      await open(d.page, 'trips/no-such-trip/now')
      const main = d.page.locator('main.missing')
      await main.waitFor()
      const first = await d.page.evaluate(() => window.__missingFirst)
      assert(first?.heading === 'Getting your trip' && first.button === 'All trips', `first frame: ${JSON.stringify(first)}`)
      await until('"Trip not found"', async () => flat(await main.getByRole('heading').innerText()) === 'Trip not found', 12000)
      assert(await heightOf(main.getByRole('link', { name: 'All trips' })) >= 48, 'All trips under 48 px')
    })
    await ctxClose(d)
  }
}

async function ctxClose(d) {
  await d.ctx.close().catch(() => {})
}
