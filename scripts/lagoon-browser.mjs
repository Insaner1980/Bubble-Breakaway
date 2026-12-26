// Run with Node --experimental-strip-types after scripts/rescue.mjs.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { firstLagoonLevels, lagoonLevels } from '../src/rescue/lagoon.ts'
import { originalLevels, previousLevels } from '../src/rescue/levels.ts'
import { play, rescued, solver } from '../src/rescue/rules.ts'

const game = readFileSync('output/Bubble-Breakaway-Lagoon.html')
const key = 'finnvek.bubbleBreakaway.rescue.lagoon1'
function reward(n) {
  const {board, fish, giants} = lagoonLevels[n-1]
  const solve = solver(fish, giants)
  const runs = lagoonLevels.map(() => [])
  let state = board
  while (!rescued(state, fish)) {
    const group = solve(state).hint
    runs[n-1].push(group[0])
    state = play(state, group, giants).at(-1).after
  }
  return {
    level: n-1, runs, rewards: {chest:n}, editions: lagoonLevels.map(() => 'lagoon2'),
    records: lagoonLevels.map((l,i) => i<n ? l.best : 0),
  }
}

async function verifySaves(browser) {
  const page = await browser.newPage({reducedMotion:'reduce'})
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.route('http://lagoon.test/', r => r.fulfill({contentType:'text/html', body:game}))
  await page.addInitScript(k => {
    const read = Storage.prototype.getItem
    Storage.prototype.getItem = function(name) {
      if (name === k && location.search === '?failed') throw Error('Read failed')
      return read.call(this,name)
    }
  }, key)
  await page.route('http://lagoon.test/?failed', r => r.fulfill({contentType:'text/html', body:game}))
  const open = async (value, failed=false) => {
    await page.evaluate(([k,v])=>localStorage.setItem(k,v),[key,value])
    await page.goto('http://lagoon.test/' + (failed?'?failed':''))
    await page.waitForSelector('#game:not([inert]) #level')
  }
  await page.goto('http://lagoon.test/')
  const saved = () => page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  for (const raw of ['{','null','{"level":-1}','{"level":4,"runs":true}']) {
    await open(raw)
    await page.click('#sound')
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),raw)
  }
  await open('{"level":4,"records":[1,2,1,2]}',true)
  await page.click('#sound')
  await page.goto('http://lagoon.test/')
  await page.waitForSelector('#game:not([inert]) #level')
  assert.equal(await page.innerText('#level'),'Level 5 of 100')
  assert.deepEqual((await saved()).records.slice(0,4),[1,2,1,2])

  // Completed records may have no replay from which to infer the edition.
  for (const [edition,record,rating,expected] of [
    [undefined,2,undefined,3], ['original',2,undefined,3], ['puzzle',3,undefined,2],
    ['rising',3,undefined,3], ['lagoon2',3,undefined,3], ['original',2,1,1],
  ]) {
    const records = [], editions = [], ratings = []
    records[5]=record
    editions[5]=edition
    ratings[5]=rating
    await open(JSON.stringify({level:6,records,editions,ratings}))
    assert.equal((await saved()).ratings[5],expected,`Level 6 rating for ${edition}`)
  }

  // Original level 5 has two friends. The second tap rescues both.
  await open(JSON.stringify({level:4,runs:[[],[],[],[],[0]]}))
  await page.click('#board [data-id="0"]')
  assert.equal((await saved()).pearls[4],true)
  await page.reload()
  await page.waitForSelector('#level')
  assert.equal((await saved()).pearls[4],true)

  for (const [edition,levels] of Object.entries({original:originalLevels,puzzle:previousLevels,rising:firstLagoonLevels,lagoon2:lagoonLevels})) {
    const i=25, {board,fish,giants}=levels[i]
    const legacy = edition==='original' || edition==='puzzle'
    const hint = solver(fish,giants,legacy)(board).hint
    const after = play(board,hint,giants,legacy).at(-1).after
    const runs = levels.map(()=>[])
    runs[i]=[hint[0]]
    const version = legacy ? {originalRuns:levels.map(()=>edition==='original')} : {editions:levels.map(()=>edition)}
    await open(JSON.stringify({level:i,runs,...version}))
    assert.equal((await saved()).editions[i],edition)
    assert.equal(await page.locator('#board .bubble').count(),after.join('').length)
    await page.click('#undo')
    assert.equal(await page.locator('#board .bubble').count(),board.join('').length)
  }
  for (const count of [10,30]) {
    await open(JSON.stringify({level:count-1,records:lagoonLevels.slice(0,count).map(l=>l.best)}))
    assert.equal((await saved()).level,count)
  }
  await page.evaluate(k=>{
    localStorage.removeItem(k)
    localStorage.setItem('finnvek.bubbleBreakaway.v1', JSON.stringify({version:1,music:false}))
  },key)
  for(let i=0;i<2;i++) {
    await page.reload()
    await page.click('#game:not([inert]) #pause')
    await page.click('#settings')
    assert.equal(await page.inputValue('#music'),'0')
    assert.equal((await saved()).music,false)
  }
  await page.click('#resume')
  await page.click('#extras')
  await page.click('#daily')
  assert.equal(await page.innerText('#goal'),'Rescue all 3 friends')
  assert.equal(await page.locator('#board .fish').count(),3)
  assert.deepEqual(errors,[])
  await page.close()
  console.log('Read failures, legacy replays, music and daily goals passed')
}

const browser = await chromium.launch({channel:process.env.BROWSER || 'chrome',args:['--enable-unsafe-swiftshader']})
try {
  await verifySaves(browser)
  const page = await browser.newPage({viewport:{width:384,height:677}, hasTouch:true, isMobile:true})
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.route('http://lagoon.test/', r => r.fulfill({contentType:'text/html', body:game}))
  await page.addInitScript(() => Object.defineProperty(navigator,'deviceMemory',{value:4}))
  await page.goto('http://lagoon.test/')
  await page.waitForSelector('#game:not([inert]) #finger')
  const saved = () => page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const fresh = await saved()
  assert.equal(fresh.voyage.language,'en')
  assert.ok(!('attempts' in fresh))
  // Restore a real loss, then verify the translated retry, preview and hint paths.
  fresh.level = 4
  fresh.runs[4] = [6,0,8,2,4]
  fresh.records[0] = 1
  fresh.voyage.language = 'fi'
  await page.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[key,fresh])
  await page.reload()
  await page.waitForSelector('dialog.loss[open]')
  assert.match(await page.innerText('dialog p'),/Kolme tai useampi/)
  await page.tap('#retry')
  await page.waitForSelector('.painted #board canvas')
  const tile = page.locator('#board [data-id="0"]')
  const box = await tile.boundingBox()
  const input = await page.context().newCDPSession(page)
  await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
    {x:box.x+box.width/2,y:box.y+box.height/2},
  ]})
  await page.waitForFunction(()=>document.querySelectorAll('#board .hover').length===2,null,{timeout:3000})
  await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await input.detach()
  await page.waitForSelector('#board .hover',{state:'detached'})
  assert.deepEqual((await saved()).runs[4],[])
  let workers = 0
  page.on('worker',()=>workers++)
  await page.tap('#help')
  await page.waitForSelector('.pointed')
  assert.equal(workers,1)
  await page.tap('#help')
  await page.keyboard.press('h')
  assert.equal(await page.getAttribute('#help','aria-busy'),null)
  await page.tap('#reef')
  assert.match(await page.getAttribute('.resident','aria-label'),/Kultakala, pelastettu 2/)
  await page.tap('#close')
  for (const id of ['pause','settings']) await page.tap('#'+id)
  await page.selectOption('#lang','en')
  for (const id of ['resume','resume']) await page.tap('#'+id)
  assert.equal(await page.innerText('#hint'),'Tap the glowing group')
  assert.equal(workers,1)
  await tile.tap()
  await page.waitForSelector('#undo:enabled')
  assert.deepEqual((await saved()).runs[4],[0])
  async function restore(n) {
    await page.evaluate(([k,v]) => localStorage.setItem(k,JSON.stringify(v)), [key,reward(n)])
    await page.reload()
  }
  await restore(5)
  await page.waitForSelector('.painted #glowGrid canvas')
  assert.equal(await page.locator('.lights i:visible').count(),35)
  await page.setViewportSize({width:785,height:254})
  await page.waitForFunction(() => {
    const r=document.querySelector('#glowGrid canvas').getBoundingClientRect()
    return r.width===innerWidth && r.height===innerHeight && Math.abs(r.x)<1 && Math.abs(r.y)<1
  })
  await page.setViewportSize({width:384,height:677})
  // The dive prepares the real chest in place. It must not be tappable
  // or start its entrance while the last bonus is still on screen.
  await page.tap('#glowGrid button')
  const pending = await page.waitForSelector('.diveEnd [inert] #openChest',{state:'attached'})
  assert.equal(await pending.evaluate(el=>getComputedStyle(el).animationName),'none')
  await page.waitForSelector('dialog.chest[open]:not(.priming)')
  assert.ok(await pending.evaluate(el=>el.isConnected && !el.closest('[inert]')))
  assert.equal(await pending.evaluate(el=>getComputedStyle(el).animationName),'emerge')
  assert.equal(await page.locator('#heading').count(),1)
  assert.equal(await page.locator('.lights i:visible').count(),20)
  assert.equal(await page.locator('#loot > *').count(),1)
  await page.tap('#claim')
  await page.waitForSelector('dialog.opened #loot')
  await page.waitForSelector('dialog.result')
  assert.equal(await page.locator('#board canvas.stage').count(),1)
  await restore(10)
  await page.waitForSelector('dialog.chest[open]:not(.priming)')
  assert.equal(await page.locator('.lights i:visible').count(),20)
  assert.equal(await page.locator('#loot > *').count(),1)
  assert.equal(await page.$eval('#openChest',el=>getComputedStyle(el).animationName),'emerge')
  const rays = page.locator('#twilight .rays')
  assert.ok(await rays.evaluate(el=>el.querySelector('canvas').width >= el.offsetWidth*devicePixelRatio))
  const opacity = selector => page.$eval(selector, el => getComputedStyle(el).opacity)
  assert.equal(await opacity('#twilight'), '1')
  assert.equal(await opacity('#sea'), '0')
  await page.waitForSelector('dialog.chest > canvas.stage',{state:'attached',timeout:5000})
  await page.setViewportSize({width:677,height:384})
  await page.waitForSelector('#twilight .rays canvas',{state:'detached'})
  assert.notEqual(await rays.evaluate(el=>getComputedStyle(el,'::before').backgroundImage),'none')
  await page.setViewportSize({width:384,height:677})
  await page.tap('#claim')
  await page.waitForSelector('dialog.opened > canvas.stage:visible')
  await page.waitForSelector('dialog.opened > canvas.stage[hidden]',{state:'attached'})
  await page.waitForSelector('.arrival .liveArt')
  assert.equal(await opacity('#twilight'), '0')
  assert.equal(await opacity('#sea'), '1')
  await page.tap('#next')
  await page.waitForSelector('.painted #board canvas')
  assert.match(await page.innerText('#level'), /Level 11 /)
  for (const id of ['pause','guideBook','more','more','more']) await page.tap('#'+id)
  assert.equal(await page.locator('.example.shine').evaluate(el=>getComputedStyle(el).animationName),'none')
  for (const id of ['resume','resume']) await page.tap('#'+id)
  for (const id of ['pause','settings','reduce','resume','resume']) await page.tap('#'+id)
  await page.waitForSelector('#board canvas',{state:'hidden'})
  await page.waitForSelector('#board .orb')
  // A restored win skips the celebration. Play the last move to exercise it.
  for (const n of [19,44]) {
    const last = reward(n)
    const move = last.runs[n-1].pop()
    last.records[n-1] = last.rewards.chest = 0
    await page.evaluate(([k,v]) => localStorage.setItem(k,JSON.stringify(v)), [key,last])
    await page.reload()
    await page.waitForSelector('.painted #board canvas')
    await page.tap(`#board [data-id="${move}"]`)
    // Each result uses the last part of the win celebration. Its entrance
    // must wait for the animals and stars, with no dimming of the board.
    await page.waitForSelector('dialog.result.winHold.priming',{state:'attached'})
    assert.deepEqual(await page.$eval('dialog.result',el=>[
      getComputedStyle(el).animationPlayState,
      getComputedStyle(document.querySelector('#game'),'::after').content,
      getComputedStyle(el).pointerEvents,
      document.querySelector('#sea').inert,
    ]),['paused','none','none',true])
    await page.waitForSelector('dialog.result:not(.priming) > canvas.stage:visible',{timeout:10000})
    assert.equal(await page.$eval('#game',el=>getComputedStyle(el,'::after').backgroundColor),'rgba(0, 21, 54, 0.41)')
    await page.waitForSelector('dialog.result > canvas.stage[hidden]',{state:'attached',timeout:3000})
    assert.equal(await opacity('dialog.result'),'1')
    assert.equal(await page.locator('dialog.result .stars .gold').count(),3)
    assert.equal(await page.locator('.result .stars .gold:visible').count(),3)
    assert.equal(await page.locator('.result .upcoming .hatchlings > .liveArt:visible').count(),n===19 ? 3 : 0)
    assert.equal(await page.locator('.result .crest > .liveArt:visible').count(),1)
    await page.waitForFunction(next=>document.querySelector('#level').innerText.includes('Level '+next+' '),n+1)
    assert.equal(await page.$eval('#sea',el=>el.inert),false)
  }
  // Exercise a live reward as well as a restored one. The early claim must
  // cancel the pending return to the board even after the next level starts.
  const live = reward(20)
  const win = live.runs[19].pop()
  live.records[19] = live.rewards.chest = 0
  await page.evaluate(([k,v]) => localStorage.setItem(k,JSON.stringify(v)), [key,live])
  await page.reload()
  await page.waitForSelector('.painted #board canvas')
  await page.waitForSelector('#twilight',{state:'attached'})
  await page.tap(`#board [data-id="${win}"]`)
  await page.waitForSelector('dialog.chest:not(.priming)')
  assert.equal(await page.locator('#loot .landmark').count(),1)
  await page.tap('#claim')
  await page.waitForSelector('dialog.opened > canvas.stage:visible')
  await page.waitForSelector('dialog.opened > canvas.stage[hidden]',{state:'attached'})
  await page.waitForFunction(() => !!document.querySelector('#claim')?.onclick)
  await page.tap('#claim')
  await page.waitForSelector('dialog.result:not(.priming) .arrival .hatchlings')
  assert.equal(await page.locator('.hatchlings > .liveArt').count(),3)
  await page.waitForSelector('.result .stars .gold:last-child:visible')
  assert.equal(await page.locator('.result .stars .gold:visible').count(),3)
  await page.tap('#next')
  await page.waitForTimeout(1500)
  assert.match(await page.innerText('#level'), /Level 21 /)
  assert.equal(await opacity('#sea'),'1')
  assert.equal(await page.locator('dialog[open]').count(),0)
  assert.deepEqual(errors,[])
  console.log('Lagoon rotation, restored chest and reduced motion passed')
} finally {
  await browser.close()
}
