// End-to-end check of joining a group trip from an invite link on a phone, the way friends do it: a phone with no
// account opens /j/<token> on the app's own address, signs in with Google (a redirect to Google's page and back, as on
// every phone), taps Join and gets the plan. Against the Firebase emulators, with the real sign-in redirect (the
// Auth emulator's account page stands in for Google's). Run by .github/workflows/cloud-tests.yml:
//   NUXT_PUBLIC_FIREBASE_EMULATORS=127.0.0.1 npm run generate
//   npx firebase-tools emulators:exec --only auth,firestore,storage --project demo-travels "node tests/e2e/join-link.e2e.mjs"
//
// The phone opens the app on its real host name (mapped to this machine), so the app takes the redirect path it takes
// in production; the organiser's device uses 127.0.0.1 and the tests' sign-in.
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { chromium, devices } from 'playwright'

const ROOT = '.output/public'
const PORT = 4176
const HOST = 'travela-emre.firebaseapp.com'
const OWNER_BASE = `http://127.0.0.1:${PORT}/`
const PHONE_BASE = `http://${HOST}:${PORT}/`
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' }

async function builtFile(pathname) {
  let file = join(ROOT, normalize(decodeURIComponent(pathname)))
  try {
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html')
  }
  catch {
    file = join(ROOT, 'index.html')
  }
  try {
    return { body: await readFile(file), type: TYPES[extname(file)] ?? 'application/octet-stream' }
  }
  catch {
    return { body: await readFile(join(ROOT, 'index.html')), type: TYPES['.html'] }
  }
}
const server = createServer(async (req, res) => {
  const { body, type } = await builtFile(new URL(req.url, OWNER_BASE).pathname)
  res.writeHead(200, { 'content-type': type })
  res.end(body)
}).listen(PORT, '0.0.0.0')

const browser = await chromium.launch({ args: [`--host-resolver-rules=MAP ${HOST} 127.0.0.1`] })
const problems = []
let passed = 0
const esc = s => String(s).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A')
const escProp = s => esc(s).replace(/:/g, '%3A').replace(/,/g, '%2C')
function annotate(level, title, msg) {
  if (process.env.GITHUB_ACTIONS) console.log(`::${level} title=${escProp(title)}::${esc(msg)}`)
}
const flat = s => String(s ?? '').replace(/\s+/g, ' ').trim()
function assert(cond, message) {
  if (!cond) throw new Error(message)
}

const logs = []
async function device(name, opts, base) {
  const ctx = await browser.newContext(opts)
  const page = await ctx.newPage()
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning' || /\[(cloud|social|groups)\]/.test(m.text())) logs.push(`[${name}] ${m.type()}: ${m.text()}`)
  })
  page.on('pageerror', e => logs.push(`[${name}] pageerror: ${e.message}`))
  page.on('framenavigated', (f) => {
    if (f === page.mainFrame()) logs.push(`[${name}] at ${f.url().slice(0, 140)}`)
  })
  await page.goto(base)
  return { name, ctx, page }
}

/** What the phone shows and holds, for a failure's message. */
async function stateOf(d) {
  return d.page.evaluate(() => {
    const T = window.__travelsTest
    return {
      url: location.href,
      cloud: T?.cloud.status.value,
      user: T?.cloud.user.value?.email ?? null,
      account: T?.cloud.account.value?.email ?? null,
      message: T?.cloud.message.value,
      social: T?.social.state?.value ?? null,
      me: T?.social.me.value?.name ?? null,
      trips: T?.trips.value.map(t => t.title) ?? [],
      text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 400),
    }
  }).catch(e => ({ error: String(e) }))
}

let phone
async function step(title, fn) {
  const t = Date.now()
  try {
    await fn()
    passed++
    console.log(`✓ ${title} (${Date.now() - t} ms)`)
    annotate('notice', `✓ ${title}`, `${Date.now() - t} ms`)
  }
  catch (e) {
    const state = phone ? JSON.stringify(await stateOf(phone)) : ''
    problems.push(`${title}: ${e.message.split('\n')[0]}`)
    console.log(`✗ ${title}\n   ${e.message.split('\n').slice(0, 3).join('\n   ')}\n   phone: ${state}`)
    annotate('error', `✗ ${title}`, `${e.message.split('\n')[0]}\nphone: ${state}\n${logs.slice(-25).join('\n')}`)
  }
}

// ---------- the organiser shares the Munich trip ----------
const owner = await device('owner', { viewport: { width: 1200, height: 900 } }, OWNER_BASE)
await owner.page.waitForFunction(() => !!window.__travelsTest)
let token = ''
await step('the organiser signs in, adds the Munich trip and makes an edit link', async () => {
  await owner.page.evaluate(() => window.__travelsTest.cloud.testSignIn('emre-owner', 'emre-owner@example.com'))
  await owner.page.waitForFunction(() => window.__travelsTest.cloud.status.value === 'synced' && window.__travelsTest.social.ready.value, null, { timeout: 30000 })
  token = await owner.page.evaluate(async () => {
    const T = window.__travelsTest
    const t = T.addSample('munich-2026-11')
    const gid = await T.groups.makeGroup(t.id)
    const inv = await T.social.backend.value.createInvite({
      kind: 'trip', trip: gid, role: 'editor', tripTitle: t.title, tripDestination: t.destination, tripStart: t.start, tripEnd: t.end, tripCover: t.cover,
    })
    return inv.token
  })
  assert(token, 'no invite token')
})

// ---------- a friend's phone opens the link ----------
phone = await device('phone', { ...devices['iPhone 13'] }, `${PHONE_BASE}j/${token}`)

await step('the link shows the trip and asks to sign in', async () => {
  await phone.page.getByRole('button', { name: 'Sign in with Google to join' }).waitFor({ timeout: 20000 })
  assert(flat(await phone.page.locator('body').innerText()).toLowerCase().includes('münih ve nürnberg'), 'the trip is not on the invite page')
})

await step('Sign in goes to Google’s page (the redirect a phone uses)', async () => {
  await phone.page.getByRole('button', { name: 'Sign in with Google to join' }).click()
  await phone.page.waitForURL(/emulator\/auth\/handler|accounts\.google/, { timeout: 20000 })
})

await step('a new Google account signs in and comes back to the link', async () => {
  const p = phone.page
  await p.getByText(/Add new account/i).click({ timeout: 15000 })
  await p.locator('#email-input, input[type=email], input[name=email]').first().fill('tugba@example.com')
  const nameBox = p.locator('#display-name-input, input[name=displayName]').first()
  if (await nameBox.count()) await nameBox.fill('Tuğba Bıçakçı')
  await p.getByRole('button', { name: /Sign in with Google/i }).click()
  await p.waitForURL(u => u.toString().startsWith(PHONE_BASE), { timeout: 30000 })
  await p.waitForFunction(() => window.__travelsTest?.cloud.user.value?.email === 'tugba@example.com', null, { timeout: 30000 })
})

await step('back on the link, signed in: the Join button works', async () => {
  const p = phone.page
  assert(p.url().includes(`/j/${token}`), `came back to ${p.url()}, not the invite link`)
  const btn = p.getByRole('button', { name: 'Join Münih ve Nürnberg' })
  await btn.waitFor({ timeout: 30000 })
  await p.waitForFunction(() => {
    const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('Join Münih'))
    return b && !b.disabled
  }, null, { timeout: 30000 })
  await btn.click()
  await p.waitForURL(/\/trips\/[^/]+\/(now|plan)/, { timeout: 30000 })
})

await step('the friend has the whole plan, and the organiser sees them in the trip', async () => {
  const p = phone.page
  await p.getByText('Marienplatz').first().waitFor({ timeout: 20000 })
  const stops = await p.evaluate(() => window.__travelsTest.trips.value.find(t => t.title === 'Münih ve Nürnberg')?.days.flatMap(d => d.stops.map(s => s.id)) ?? [])
  assert(stops.includes('sat-felsengaenge') && stops.includes('sun-flight'), `the phone has ${stops.length} stops`)
  await owner.page.waitForFunction(() => {
    const T = window.__travelsTest
    return [...T.groups.docs.value.values()].some(d => Object.keys(d.roles ?? {}).length === 2)
  }, null, { timeout: 30000 })
})

await step('the profile of the new account is in the cloud', async () => {
  const has = await phone.page.evaluate(async () => {
    const T = window.__travelsTest
    return !!(await T.social.backend.value.getProfile(T.cloud.user.value.uid))
  })
  assert(has, 'no profile for the new account')
})

// ---------- another friend signs in on the landing page first, then opens the link ----------
const second = await device('phone2', { ...devices['Pixel 7'] }, PHONE_BASE)
phone = second
await step('a second phone signs in from the landing page (redirect) and gets a profile', async () => {
  const p = second.page
  await p.getByRole('button', { name: /Sign in with Google|Continue with Google|Get started/i }).first().click({ timeout: 20000 })
  await p.waitForURL(/emulator\/auth\/handler/, { timeout: 20000 })
  await p.getByText(/Add new account/i).click({ timeout: 15000 })
  await p.locator('#email-input, input[type=email], input[name=email]').first().fill('emre2@example.com')
  const nameBox = p.locator('#display-name-input, input[name=displayName]').first()
  if (await nameBox.count()) await nameBox.fill('Emre Turan')
  await p.getByRole('button', { name: /Sign in with Google/i }).click()
  await p.waitForURL(u => u.toString().startsWith(PHONE_BASE), { timeout: 30000 })
  await p.waitForFunction(() => window.__travelsTest?.cloud.user.value?.email === 'emre2@example.com' && window.__travelsTest.social.ready.value, null, { timeout: 30000 })
  await p.waitForFunction(async () => {
    const T = window.__travelsTest
    return !!(await T.social.backend.value.getProfile(T.cloud.user.value.uid))
  }, null, { timeout: 20000, polling: 500 })
})

await step('the second phone opens the link, already signed in, and joins', async () => {
  const p = second.page
  await p.goto(`${PHONE_BASE}j/${token}`)
  const btn = p.getByRole('button', { name: 'Join Münih ve Nürnberg' })
  await btn.waitFor({ timeout: 30000 })
  await p.waitForFunction(() => {
    const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('Join Münih'))
    return b && !b.disabled
  }, null, { timeout: 30000 })
  await btn.click()
  await p.waitForURL(/\/trips\/[^/]+\/(now|plan)/, { timeout: 30000 })
  await p.getByText('Marienplatz').first().waitFor({ timeout: 20000 })
})

console.log(`\n${passed} passed, ${problems.length} failed`)
if (problems.length) {
  console.log(logs.slice(-60).join('\n'))
  annotate('error', 'Join link: failures', problems.join('\n'))
}
await browser.close()
server.close()
process.exit(problems.length ? 1 : 0)
