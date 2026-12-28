import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer as vite } from 'vite'
import { createServer } from 'node:http'
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  lstatSync,
  realpathSync,
} from 'node:fs'
import { extname, join, dirname, resolve } from 'node:path'
import { unzipSync } from 'fflate'
const out = 'output/playwright'
mkdirSync(out, { recursive: true })
const temp = mkdtempSync(join(out, 'unpack-'))
const root = realpathSync(temp)
const mime = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
}
const paths = new Map(),
  errors = []
const server = createServer((req, res) => {
  const path = req.url.split('?')[0]
  if (paths.has(path)) {
    const file = paths.get(path)
    res.setHeader('Content-Type', mime[extname(file)] ?? 'text/plain')
    res.end(readFileSync(file))
  } else {
    res.statusCode = 404
    res.end()
  }
})
let dev, browser, base
async function page(size = [390, 844], extra = {}) {
  const p = await browser.newPage({ viewport: { width:size[0], height:size[1] }, hasTouch: true, ...extra })
  p.setDefaultTimeout(4500)
  p.on('pageerror', (e) => errors.push(String(e)))
  p.on('response', (r) => {
    if (r.status() >= 400 && r.url().includes('/test/')) errors.push(r.url())
  })
  return p
}
async function earlyAudio() {
  const p = await page()
  await p.route('https://integration.gamepix.com/**', r => r.fulfill({
    contentType: 'application/javascript',
    body: `
      window.GamePix = {
        events: { on() {} },
        lifecycle: { loading() {}, loaded: () => new Promise(resolve => window.finishLoading = resolve), gameStart() {} }
      }
      window.AudioContext = class extends AudioContext {
        constructor() { super(); window.gameAudio = this }
      }`,
  }))
  await p.goto(base + 'gamepix/', {waitUntil:'domcontentloaded'})
  await p.waitForFunction(() => !!window.finishLoading)
  await p.touchscreen.tap(2, 2)
  assert.equal(await p.evaluate(() => !!window.gameAudio), false)
  await p.evaluate(() => window.finishLoading())
  await p.waitForSelector('#game:not([inert])')
  await p.touchscreen.tap(2, 2)
  await p.waitForFunction(() => window.gameAudio?.state === 'running')
  await p.close()
  console.log('Lagoon audio after an early tap OK')
}
async function lagoon(tag) {
  const p = await page([390,844], {locale:'fi-FI'})
  p.setDefaultTimeout(18000)
  if (tag === 'web') await p.addInitScript(() => Object.defineProperty(navigator,'deviceMemory',{value:4}))
  // The No Engines player supplies this file. Exercise local storage without signing in.
  if (tag === 'noengines-lagoon')
    await p.route('**/.no-engines-v1.js', route => route.fulfill({contentType:'application/javascript',body:''}))
  await p.goto(base + tag + '/')
  await p.waitForSelector('#game:not([inert]) #finger')
  assert.equal(await p.getAttribute('html','lang'), 'en')
  assert.equal(await p.textContent('#level'), 'Level 1 of 100')
  if (tag === 'noengines-lagoon') await p.waitForSelector('html[data-no-engines-ready]', {state:'attached'})
  if (tag === 'web') {
    await p.waitForSelector('.painted #board canvas')
    // Unknown drawing commands must leave the worker ready for the next move.
    const [stage] = p.workers()
    assert.ok(stage)
    await stage.evaluate(() => {
      self.onmessage(new MessageEvent('message', {data:{id:0,message:{run:[{do:'unknown'},{do:'__proto__'}]}}}))
    })
    await p.context().setOffline(true)
  }
  await p.tap('.pointed')
  await p.tap('#next')
  await p.waitForFunction(() => document.querySelector('#level').textContent === 'Level 2 of 100')
  if (tag === 'web') {
    await p.waitForSelector('.painted #board canvas')
    await p.context().setOffline(false)
  }
  await p.tap('#sound')
  await p.reload()
  await p.waitForSelector('#game:not([inert]) #finger')
  assert.equal(await p.getAttribute('#sound','aria-pressed'), 'false')
  await p.setViewportSize({width:809, height:282})
  await p.tap('#pause')
  await p.tap('#restart')
  await p.waitForSelector('#finger')
  assert.equal(await p.textContent('#level'), 'Level 2 of 100')
  await p.close()
  console.log(tag, 'Lagoon opening and reload OK')
}
const platforms = ['itch', 'coolmath', 'gamepix', 'crazygames']
const packages = ['web', ...platforms, 'noengines-lagoon']
try {
  for (const tag of packages) {
    const files = unzipSync(readFileSync('bubble-breakaway-' + tag + '.zip'))
    assert(files['index.html'])
    for (const [name, bytes] of Object.entries(files)) {
      if (tag === 'noengines-lagoon' && name === 'project.json') continue
      assert.match(name, /^(assets\/)?[\w.-]+\.(html|webp|woff2|css|txt|js)$/)
      const path = join(root, tag, name)
      mkdirSync(dirname(path), { recursive: true })
      writeFileSync(path, bytes)
      paths.set('/test/' + tag + '/' + (name === 'index.html' ? '' : name), path)
    }
  }
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
  base = 'http://127.0.0.1:' + server.address().port + '/test/'
  browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome' })
  console.log('Browser', browser.version())
  await earlyAudio()
  for (const tag of packages) await lagoon(tag)
  dev = await vite({ server: { host: '127.0.0.1', port: 0 } })
  await dev.listen()
  const p = await page(undefined, { locale: 'fi-FI' })
  await p.addInitScript(() => Object.defineProperty(navigator, 'deviceMemory', { value: 4 }))
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.goto(dev.resolvedUrls.local[0])
  await p.waitForSelector('#game:not([inert]) #finger')
  assert.equal(await p.locator('#board .swimBody').count(), 2)
  assert.equal(await p.getAttribute('html', 'lang'), 'en')
  assert.equal(await p.textContent('#level'), 'Level 1 of 100')
  await p.click('.pointed')
  await p.click('#next')
  assert.equal(await p.locator('#board canvas').count(), 0)
  await p.click('.pointed')
  await p.waitForSelector('#help:enabled')
  await p.click('#pause')
  await p.click('#resume')
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await p.reload()
  await p.waitForSelector('#game:not([inert]) #finger')
  assert.equal(await p.textContent('#level'), 'Level 2 of 100')
  assert.equal(await p.locator('.bubble').count(), 4)
  await p.waitForSelector('.painted #board canvas.stage')
  assert.equal(await p.locator('#board canvas').count(), 1)
  await p.close()
  for (const tag of ['web','crazygames']) {
    const q = await page()
    await q.addInitScript(() => Object.defineProperty(window, 'localStorage', {
      get() { throw Error('blocked') }
    }))
    await q.route('**/deep.webp', r => r.abort())
    await q.route('https://sdk.crazygames.com/**', r => r.abort())
    await q.goto(base + tag + '/')
    await q.tap('.pointed')
    await q.tap('#next')
    await q.waitForFunction(() => document.querySelector('#level').textContent === 'Level 2 of 100')
    await q.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await dev?.close()
  await browser?.close()
  server.close()
  if (root === resolve(temp) && !lstatSync(temp).isSymbolicLink() && dirname(root) === realpathSync(out))
    rmSync(root, { recursive: true })
}
