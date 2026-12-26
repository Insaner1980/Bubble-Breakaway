import './style.css'
import './rewards.css'
import './voyage.css'
import HintWorker from './hint.worker.ts?worker&inline'
import { swimmer } from './swimmers.ts'
import { layerArt, type Shade } from './liveArt.ts'
import logo from '/title.webp'
import { speaker, starfish } from '../ui.ts'
import { platform } from '../platform.ts'
import { animals, animalArt, pigments, specialArt } from './animals.ts'
import { worlds, scene, clarity } from './worlds.ts'
import { chooseHint, solver, moves, cell, play, rescued, freed, stars, type Board, type Group, type Level, type Wave } from './rules.ts'
import { coralGarden, discoveries, treasures } from './treasures.ts'
import { lagoonLevels as levels } from './lagoon.ts'
import { currentEdition, editions, openLagoon } from './save.ts'
import { fishArt, hand, defs, glint, pause, replay, undo, bulb, close, next } from './art.ts'
import { enableAudio, pauseAudio, chime, pop, changeMusic, finale } from './sound.ts'
import { dives, earnedPrizes, prizes, styles } from './rewards.ts'
import { shark, chestArt, prizeArt } from './reefArt.ts'
import { available, claimShell, earned, extraLevel, medals, refreshDaily, today, type Mode } from './voyage.ts'
import { localize, translate } from './language.ts'

function animalAt(i: number, position: number) {
  if (i < 10) return animals[i - position % (i+1)]
  const first = i === 19 ? 2 : i === 29 ? 8 : i*3
  return animals[(first + position*7) % animals.length]
}
const pearl = '<i class="goldPearl" aria-hidden="true"></i>'
const root = document.querySelector<HTMLElement>('#game')!
root.classList.add('lagoon')
const button = (id: string, label: string, icon: string) =>
  `<button type="button" class="round" id="${id}" title="${label}" aria-label="${label}">${icon}</button>`
root.innerHTML = defs + pigments + `
<section id="sea" class="rescue">
  <div id="scene" aria-hidden="true"></div>
  <div id="drift" aria-hidden="true"></div>
  <header>
    <button id="reef" aria-label="My reef">${fishArt}<span>My reef</span><b id="wallet">${pearl}<span>0</span></b></button>
    ${button('explore','Daily rewards',specialArt['#'])}
    <div id="brand"><img alt="Bubble Breakaway" src="${logo}"><div class="summary"><div id="level"></div><div id="budget" role="status"></div>
    </div><div id="goal" role="status"></div></div>
    <div class="tools">${button('sound','Sound', speaker(true))}${button('pause','Pause',pause)}</div>
  </header>
  <div id="pool">
    <div id="board" role="group" aria-label="Rescue the sea creatures"></div>
    <div id="combo" aria-live="polite"></div>
  </div>
  <footer>
    ${button('undo','Undo move',undo)}
    <div id="hint" role="status"></div>
    ${button('help','Hint',bulb)}
  </footer>
</section>
<dialog aria-labelledby="heading" aria-modal="true" closedby="closerequest"></dialog>`
const get = (s: string) => document.querySelector<HTMLElement>(s)!
const sea = get('#sea'), pool = get('#pool'), board = get('#board')
const panel = document.querySelector('dialog')!
let hostPaused = false, hostMuted = false, loaded = false, interacting = false
root.inert = true
const host = await platform(mute => {
  hostMuted = mute
  if (loaded) syncPlayback()
}, paused => {
  hostPaused = paused
  if (loaded) syncPlayback()
})
const session = openLagoon(host)
const { storage } = session
const { rewards, voyage } = storage
const $button = (s: string) => get(s) as HTMLButtonElement
const systemMotion = matchMedia('(prefers-reduced-motion: reduce)')
const quiet = {get matches() {return systemMotion.matches || voyage.reduced}}
const t = (en:string,fi:string) => voyage.language==='fi'?fi:en
const tr = (en:string) => voyage.language==='fi'?translate(en):en
const side = () => voyage.mode!=='journey'
const names: Record<string, string> = { R:'Pink', Y:'Yellow', B:'Turquoise', V:'Purple', G:'Green', '*':'Rainbow', '!':'Bomb', '#':'Shell', '@':'Giant' }
function preferences() {
  document.documentElement.lang = voyage.language
  root.classList.toggle('still',voyage.reduced)
  get('#reef>span').textContent = tr('My reef')
  for (const [id,label] of Object.entries({reef:'My reef',pause:'Pause',sound:'Sound',undo:'Undo move',help:'Hint',explore:'Daily rewards'})) {
    const el = get('#'+id)
    if (el) {
      el.title=tr(label)
      el.setAttribute('aria-label',el.title)
    }
  }
  board.setAttribute('aria-label',tr('Rescue the sea creatures'))
}
preferences()
const badges = () => earned(voyage,storage.ratings)
function reportJourney() {
  if (!host.portal) return
  const earnedNow = badges()
  host.portal.report(medals.filter((_,i)=>earnedNow[i]).map(m=>m[0]), {
    'lagoon-stars':storage.ratings.reduce((sum,n)=>sum+n,0),
    'lagoon-rescues':voyage.rescued, 'lagoon-endless':voyage.endless.wins,
  })
}
const pearlCount = () => storage.pearls.filter(Boolean).length
const save = (initial = false) => {
  get('#wallet span').textContent = String(pearlCount())
  get('#explore').classList.toggle('unclaimed',voyage.lastGift<today())
  get('#explore').hidden = !storage.records.some(Boolean)
  session.persist(initial)
  if (!initial && session.writable) reportJourney()
}
function audio() {
  if (!loaded || hostPaused || document.hidden || panel.dataset.fromPause) return
  document.removeEventListener('pointerdown', audio)
  document.removeEventListener('keydown', audio)
  interacting = true
  enableAudio(storage.sound && !hostMuted,voyage.music,voyage.effects)
}
for (const event of ['pointerdown','keydown']) document.addEventListener(event, audio)
function toggleSound() {
  storage.sound = !storage.sound
  updateSound()
  audio()
  if (!panel.open) chime([74,81])
  save()
}
function updateSound() {
  const audible = storage.sound && !hostMuted
  const sound = $button('#sound')
  if (sound.disabled !== hostMuted) sound.disabled = hostMuted
  if (sound.getAttribute('aria-pressed') === String(audible) && sound.firstChild) return
  sound.innerHTML = speaker(audible)
  sound.setAttribute('aria-pressed',String(audible))
}
get('#sound').onclick = toggleSound
updateSound()

let level: Level, columns: Board, solve: ReturnType<typeof solver>, width = 0, rows = 0
let bubbles = new Map<number, HTMLButtonElement>()
const fish = new Map<number, HTMLElement>()
let playable: Group[] = [], history: { board: Board; largest: number }[] = []
let largest = 0, newPearl = false
const target = () => side() ? 0 : legacy ? Math.min(2,level.fish.length) : levels[storage.level].bonus
const taps = (i=storage.level) => voyage.mode==='journey'?storage.runs[i]:voyage[voyage.mode].run
const pending = () => largest < target()
function remember(id: number, saved: number[]) {
  history.push({ board: columns, largest })
  taps().push(id)
  largest = Math.max(largest,saved.length)
}
let busy = false, ticket = 0, legacy = false
const remaining = () => level.limit - history.length
const finger = document.createElement('span')
finger.id = 'finger'
finger.innerHTML = hand
const px = () => board.clientWidth / width
const touch = matchMedia('(pointer: coarse)')
const memory = (navigator as Navigator & {deviceMemory?:number}).deviceMemory
const graphics = touch.matches && (memory ?? 4)<=4
  ? await import('./stage.ts').catch(() => undefined) : undefined
const mobileArt = !!graphics
root.classList.toggle('mobileArt',mobileArt)
function calmArt(parent: HTMLElement, ...shades: Shade[]) {
  const svg = parent.querySelector('svg')
  if (mobileArt && svg) layerArt(svg,...shades)
}
calmArt(get('#reef'),{y:'2px',blur:2.2,color:'#02183b'})
calmArt(get('#explore'),{y:'2px',blur:.7,color:'#01365b'})
// Phones draw the whole board on one canvas. The buttons stay for taps and screen
// readers, and their CSS artwork returns if the canvas is unavailable or lost.
let painted = false, handOver = 0, settled = 0
// The bonus dive borrows the canvas while it is open.
let drawDive: (() => void) | undefined
let confetti: ReturnType<typeof import('./stage.ts').createStage> | undefined
const stage = graphics ? graphics.createStage(graphics.boardSheets,() => {
  if (!stage!.live) usePainted(false)
  else {
    confetti ??= graphics.createStage(graphics.burstSheets,() => {
      if (panel.matches('.chest[open]') && get('#loot')?.firstChild) confetti?.look(panel,1)
    })
    if (drawDive) drawDive()
    else if (!busy) afterIntro()
  }
}) : undefined
// The stage may finish loading behind a restored reward. Retry when play resumes.
function afterIntro() {
  clearTimeout(handOver)
  if (!stage?.live || quiet.matches) return
  const left=settled-performance.now()
  if (left<=0) drawBoard()
  else handOver=window.setTimeout(() => {
    if (!busy && !drawDive) drawBoard()
  },left)
}
function usePainted(on: boolean) {
  painted = on
  root.classList.toggle('painted',on)
}
function fit() {
  const size = Math.min(pool.clientWidth / (width + 0.18), pool.clientHeight / (rows + 0.15),
    innerHeight * 0.22, innerWidth * 0.292, 290)
  board.style.width = size * width + 'px'
  board.style.height = size * rows + 'px'
  board.style.setProperty('--size', size + 'px')
}
function drawBoard(intro = false) {
  clearTimeout(handOver)
  if (!stage?.live || quiet.matches) { usePainted(false); return }
  lookAtBoard()
  stage.run({do:'clear'})
  if (!painted) {
    const tide = sea.getAnimations({subtree:true}).find(a => a instanceof CSSAnimation && a.animationName==='tide')
    if (tide) stage.run({do:'tide',ms:Number(tide.currentTime)})
  }
  for (const [id,el] of bubbles) {
    const x = id%width, y = Math.floor(id/width)
    stage.run({do:'tile',key:stage.key(el),x,y,code:cell(columns,id),delay:intro ? (x+y)*26 : undefined})
    if (el.classList.contains('lit')) stage.run({do:'lit',key:stage.key(el),on:true})
  }
  for (const [x,el] of fish) {
    const kind = friendAt(x)
    stage.run({do:'friend',key:stage.key(el),x,y:columns[x].length,kind,dir:el.classList.contains('left') ? -1 : 1,
      width:friendWidth(kind,x),phase:x*460,delay:intro ? 140 : undefined})
  }
  if (!painted) stage.whenShown(() => { if (stage.live && !busy && !quiet.matches) usePainted(true) })
}
root.addEventListener('pointerdown', e => {
  const el = painted && (e.target as Element).closest('.bubble')
  if (!el) return
  const press = (on: boolean) => stage!.run({do:'press',key:stage!.key(el),on})
  press(true)
  const release = new AbortController()
  for (const event of ['pointerup','pointercancel'])
    document.addEventListener(event,() => { release.abort(); press(false) },{signal:release.signal})
})
function lookAtBoard() {
  stage?.look(board,width,{row:rewards.style===65 ? 2 : rewards.style===35 ? 1 : 0,star:rewards.style===5,
    clear:clarity(+sea.dataset.world!)})
}
new ResizeObserver(() => {
  fit()
  if (painted && stage!.canvas.parentElement===board) lookAtBoard()
}).observe(pool)
function put(el: HTMLElement, x: number, y: number) {
  el.style.left = (100 * x / width) + '%'
  el.style.top = (100 * y / rows) + '%'
}
function anim(el: Element, frames: Keyframe[], ms: number, delay = 0, easing = 'ease-out') {
  return el.animate(frames, { duration: quiet.matches ? 1 : ms, delay: quiet.matches ? 0 : delay, easing, fill: 'backwards' })
}
const friendAt = (x: number) => animalAt(storage.level,level.fish.indexOf(x))
const friendWidth = (kind: ReturnType<typeof animalAt>, x: number) => ['whale','dolphin','ray'].includes(kind) ? 1.06 :
  ['jelly','seahorse'].includes(kind) ? .88 : [.82,.92,1][(storage.level+x)%3]
// Delays that pause with the game. An empty animation would make the browser restyle every frame.
type Delay = {left: number; since: number; timer: number; done: () => void}
const delays = new Set<Delay>()
function runDelay(d: Delay) {
  d.since = performance.now()
  d.timer = window.setTimeout(() => { delays.delete(d); d.done() },d.left)
}
function pauseDelay(d: Delay) {
  if (!d.timer) return
  clearTimeout(d.timer)
  d.timer = 0
  d.left -= performance.now()-d.since
}
const wait = (ms: number) => new Promise<void>(done => {
  const delay = {left:ms,since:0,timer:0,done}
  delays.add(delay)
  runDelay(delay)
})
function ephemeral(parent: HTMLElement, cls: string, frames: Keyframe[], ms: number, delay = 0, easing = 'ease-out') {
  const part = document.createElement('i')
  part.className = cls
  parent.append(part)
  anim(part, frames, ms, delay, easing).onfinish = () => part.remove()
  return part
}
function drift(container: HTMLElement, count: number) {
  for (let i=0;i<count;i++) {
    const mote = document.createElement('i')
    mote.style.cssText = `left:${(i*67.7)%100}%;width:${2 + (i*37)%9}px;animation-delay:-${(i*13)%31}s;animation-duration:${16+i%13}s`
    container.append(mote)
  }
}
drift(get('#drift'), touch.matches ? 18 : 36)

let hintWorker: Worker | undefined
let suggestion: ReturnType<typeof chooseHint> | undefined
function stopHint() {
  hintWorker?.terminate()
  hintWorker=undefined
  get('#help').removeAttribute('aria-busy')
}
function clearHelp() {
  stopHint()
  suggestion = undefined
  get('#undo').classList.remove('suggested')
  finger.remove()
  for (const el of bubbles.values()) {
    if (painted && el.classList.contains('lit')) stage!.run({do:'lit',key:stage!.key(el),on:false})
    el.classList.remove('lit','pointed')
  }
}
function guide() {
  if (busy || panel.open || hintWorker) return
  if (suggestion) {
    if (!finger.isConnected) pointTo(suggestion)
    return
  }
  const goal = pending() ? target() : 0, left = level.limit ? remaining() : 20
  const localHint = () => pointTo(chooseHint(solve,columns,goal,left))
  if (columns.join('').length>18 && typeof Worker!=='undefined') {
    try {
      const worker=hintWorker=new HintWorker()
      get('#help').setAttribute('aria-busy','true')
      worker.onmessage=({data})=>{
        if (hintWorker!==worker) return
        stopHint()
        pointTo(data)
      }
      worker.onerror=e=>{
        e.preventDefault()
        if (hintWorker!==worker) return
        stopHint()
        if (!panel.open && !busy) localHint()
      }
      worker.postMessage({fish:level.fish,giants:level.giants,columns,legacy,goal,left})
      return
    } catch { stopHint() } // Some embedded players disallow inline workers.
  }
  localHint()
}
function pointTo(result: ReturnType<typeof chooseHint>) {
  suggestion = result
  if (busy || panel.open) return
  const {min,hint} = result
  if (level.limit && min > remaining()) {
    get('#hint').textContent = tr('Undo a move to try another path')
    get('#undo').classList.add('suggested')
    return
  }
  if (!hint.length) return
  for (const id of hint) {
    const el = bubbles.get(id)!
    el.classList.add('lit')
    if (painted) stage!.run({do:'lit',key:stage!.key(el),on:true})
  }
  const first = bubbles.get(hint[0])!
  finger.className = hint[0] % width === width - 1 ? 'flip' : ''
  first.classList.add('pointed')
  first.append(finger)
  describeHint(hint)
}
function describeHint(hint: Group) {
  get('#hint').textContent = tr(!side() && storage.level === 0 ? 'Tap a pink bubble!' :
    !side() && storage.level === 1 && !history.length ? 'Tap the pink pair' :
    hint.length === 1 ? (cell(columns,hint[0]) === '@' ? 'Tap the arrows' : 'Tap the bomb') : 'Tap the glowing group')
}
function message() {
  const i = storage.level
  const hint = get('#hint'), budget = get('#budget')
  const layout = columns.join('')
  const left = level.fish.filter(x => columns[x]).length
  const goal = get('#goal')
  goal.textContent = !left ? 'All safe!' : left === 1 ? 'One more to go!' :
    left < level.fish.length ? `Rescue ${left} more` : !side() && i === 0 && left === 2 ? 'Rescue both fish' :
    left === 2 ? 'Rescue both friends' : `Rescue all ${left} friends`
  goal.classList.toggle('met', !left)
  hint.innerHTML = side() ? (/[a-z]/.test(layout)?'Match twice to break through ice':'Groups of 3+ pop as they rise') : i < 2 ? 'Tap matching colors' :
    i === 2 && !history.length ? 'Groups of 3+ pop as they rise' :
    i === 3 && !history.length ? 'Each tap uses one move' :
    i === 7 && layout.includes('!') ? 'Tap the bomb to pop nearby bubbles' :
    i === 12 && layout.includes('!') ? 'Bombs don’t match colors' :
    i >= 30 && i < 33 && /[a-z]/.test(layout) ? 'Match twice to break through ice' :
    layout.includes('@') && i < 44 ? 'Tap the arrows to clear a row and column' :
    storage.pearls[i] ? `${pearl} Pearl collected!` :
    !pending() ? `${pearl} Finish to earn your pearl!` :
    left < target() ? 'Clear the way to the surface!' :
    `${pearl} Bonus for saving ${target()} in one tap`
  budget.textContent = level.limit ? `${remaining()} move${remaining()===1?'':'s'}` : ''
  budget.classList.toggle('low',remaining() === 1)
  if (voyage.language==='fi') {
    localize(goal)
    localize(hint)
    localize(budget)
  }
}
function controls() {
  $button('#undo').disabled = busy || !history.length
  get('#undo').style.visibility = history.length ? 'visible' : 'hidden'
  $button('#help').disabled = busy
  $button('#reef').disabled = busy
  $button('#explore').disabled = busy
}
function ready() {
  busy = false
  playable = moves(columns)
  controls()
  message()
  if (painted && quiet.matches) usePainted(false)
  if (!painted) afterIntro()
  if (!side() && storage.level < 2) guide()
}
function paintBubble(el: HTMLButtonElement, code: string, example = false) {
  const color = code.toUpperCase()
  el.className = 'bubble ' + (specialArt[color] ? 'power ' + names[color] : color) + (color!==code?' ice':'')
  // Mobile sprites already include the symbol. Manual illustrations still use SVG.
  el.innerHTML = `<span class="orb">${specialArt[color] || (mobileArt && !example ? '' : glint(color))}</span>`
}
function hover(id: number, on: boolean) {
  const el = bubbles.get(id)
  if (!el || el.classList.contains('hover')===on) return
  el.classList.toggle('hover',on)
  if (painted) stage!.run({do:'hover',key:stage!.key(el),on})
}
function clearPreview() {
  bubbles.forEach((_,i) => hover(i,false))
}
function makeBubble(color: string) {
  const el = document.createElement('button')
  el.type = 'button'
  paintBubble(el,color)
  let hold = 0, held = false
  function showPreview() {
    if (busy || panel.open) return
    const group = playable.find(g => g.includes(Number(el.dataset.id)))
    if (!group) return
    group.forEach(i => hover(i,true))
  }
  function hidePreview() {
    clearTimeout(hold)
    if (busy) return
    clearPreview()
  }
  el.onclick = e => {
    if (!held || !e.detail) tap(Number(el.dataset.id))
    held = false
  }
  el.onpointerenter = e => {
    if (e.pointerType !== 'touch' && matchMedia('(hover:hover) and (pointer:fine)').matches) showPreview()
  }
  el.onpointerleave = hidePreview
  el.onfocus = () => { if (el.matches(':focus-visible')) showPreview() }
  el.onblur = hidePreview
  el.onpointerdown = e => {
    held = false
    if (e.pointerType !== 'touch' || busy) return
    hold = window.setTimeout(() => { held = true; showPreview() },300)
  }
  el.onpointerup = el.onpointercancel = e => {
    if (e.pointerType === 'touch') hidePreview()
  }
  el.oncontextmenu = e => e.preventDefault()
  return el
}
function placeBubble(el: HTMLButtonElement, x: number, y: number) {
  const id = y * width + x
  el.dataset.id = String(id)
  el.setAttribute('aria-label', tr(`${el.classList.contains('ice')?'Frozen ':''}${names[columns[x][y].toUpperCase()]}, row ${y+1}, column ${x+1}`))
  put(el, x, y)
  bubbles.set(id, el)
}
function render(intro: boolean) {
  for (const el of [...board.children]) if (el!==stage?.canvas) el.remove()
  get('#combo').replaceChildren()
  bubbles.clear()
  fish.clear()
  fit()
  columns.forEach((column, x) => {
    for (let y=0;y<column.length;y++) {
      const el = makeBubble(column[y])
      placeBubble(el,x,y)
      board.append(el)
      if (intro && !painted) anim(el, [{opacity:0,translate:'0 30%',scale:0.6},{opacity:1,translate:'0 0',scale:1}],330, (x+y)*26,'cubic-bezier(.15,.83,.3,1.35)')
    }
    if (!column || !level.fish.includes(x)) return
    const el = document.createElement('div')
    el.className = 'fish' + (x < (width-1)/2 ? ' left' : '')
    el.style.setProperty('--phase', -x * 0.46 + 's')
    const kind = friendAt(x)
    el.classList.add(kind)
    el.style.setProperty('--animal-size', friendWidth(kind,x)*100+'%')
    if (mobileArt) el.append(swimmer(kind))
    else el.innerHTML = animalArt(kind)
    put(el,x,column.length)
    fish.set(x,el)
    board.append(el)
    if (intro && !painted) anim(el,[{opacity:0,translate:'0 35%'},{opacity:1,translate:'0 0'}],380,140)
  })
  if (intro) settled = performance.now()+330+(width+rows)*26
  if (painted) drawBoard(intro)
  ready()
}
function levelTitle() {
  const n=storage.level+1
  return voyage.mode==='daily' ? tr('Daily challenge') :
    voyage.mode==='endless' ? `${tr('Endless')} ${voyage.endless.wins+1}` :
    t(`Level ${n} of ${levels.length}`,`Kenttä ${n} / ${levels.length}`)
}
function areaIndex() {
  return voyage.mode==='daily' ? voyage.daily.day%10 :
    voyage.mode==='endless' ? voyage.endless.wins%10 : Math.floor(storage.level/10)
}
function start(index: number, saved = taps(index)) {
  ticket++
  clearHelp()
  storage.level = index
  if (voyage.mode==='journey') storage.runs[index] = []
  else voyage[voyage.mode].run = []
  largest = 0
  newPearl = false
  history = []
  if (!side() && !saved.length) storage.editions[index] = currentEdition
  const edition = storage.editions[index]
  legacy = !side() && (edition === 'original' || edition === 'puzzle')
  level = voyage.mode==='journey' ? editions[edition][index] :
    extraLevel(voyage.mode,voyage.mode==='daily'?voyage.daily.day:voyage.endless.wins)
  columns = level.board
  width = columns.length
  rows = Math.max(...columns.map((col,x) => col.length + Number(level.fish.includes(x))))
  solve = solver(level.fish,level.giants,legacy)
  const world = areaIndex()
  if (sea.dataset.world !== String(world)) {
    sea.dataset.world = String(world)
    sea.style.setProperty('--clear',String(clarity(world)))
    get('#scene').innerHTML = scene(world)
    changeMusic(world)
  }
  board.dataset.style = String(rewards.style)
  sea.querySelector('.visitor')?.remove()
  const visit = (index+1)%20
  if (!quiet.matches && [3,7,12,15].includes(visit)) {
    const giant = document.createElement('div')
    giant.className = 'visitor' + (visit===15 || storage.records[14] ? ' revealed' : '')
    giant.innerHTML = shark
    giant.onanimationend = e => { if (e.target===giant) giant.remove() }
    sea.insertBefore(giant,get('#drift'))
    calmArt(giant,giant.classList.contains('revealed') ? {blur:8,color:'#59ebff'} : {blur:2,color:'#000'})
  }
  for (const id of saved) {
    const group = moves(columns).find(g => g.includes(id))
    if (!group || rescued(columns,level.fish)) break
    const after = play(columns,group,level.giants,legacy).at(-1)!.after
    remember(id,freed(columns,after,level.fish))
    columns = after
  }
  if (session.continuingLagoon) {
    const nextLevel = session.continuingLagoon
    session.continuingLagoon = 0
    if (!saved.length || rescued(columns,level.fish)) {
      storage.runs[index] = []
      return start(nextLevel)
    }
  }
  get('#level').textContent = levelTitle()
  render(true)
  const chest = (index+1)%5===0 && !storage.records[index]
  if (mobileArt && !side()) {
    const turn=ticket
    const warm=()=>{
      if (turn!==ticket || busy || panel.open) return
      if (chest && (!chestLayer || chestSize!==innerWidth+'x'+innerHeight)) prepareChest()
      preparePrize(index+1,chest)
      // Give Chrome a paint before the first frame of the incoming chest.
      if (chest && !quiet.matches) get('#twilight').animate([{opacity:.004},{opacity:.004}],180)
    }
    if (typeof requestIdleCallback==='function') requestIdleCallback(warm)
    else setTimeout(warm,850)
  }
  save(!loaded)
  if (rescued(columns,level.fish)) finish(true)
  else if (level.limit && !remaining()) outOfMoves()
}
function back() {
  if (busy || !history.length) return
  clearHelp()
  const last = history.pop()!
  columns = last.board
  largest = last.largest
  taps().pop()
  chime([69,66])
  render(false)
  save()
}
get('#undo').onclick = back
get('#help').onclick = guide

function bump(el: HTMLElement, peak: number, ms: number) {
  if (painted) stage!.run({do:'bump',key:stage!.key(el),peak,ms})
  else anim(el,[{scale:1},{scale:peak},{scale:1}],ms)
}
function burst(parent: HTMLElement, x: number, y: number, radius: number, color: string, count: number) {
  if (quiet.matches) return
  if (touch.matches && radius<56) count = Math.ceil(count/2)
  if (painted && parent!==panel) {
    stage!.run({do:'burst',x,y,r:radius,color,count})
    return
  }
  if (confetti?.live) {
    confetti.look(parent,1)
    confetti.run({do:'burst',x,y,r:radius,color,count})
    return
  }
  const style = `left:${x}px;top:${y}px;--radius:${radius}px`
  const ring = ephemeral(parent, 'ring ' + color, [{ scale:0.65,opacity:1 },{scale:1.55,opacity:0}],370)
  ring.style.cssText = style
  for (let i=0;i<count;i++) {
    const angle = 6.28 * i/count + Math.random()*0.43
    const dist = radius * (0.65 + Math.random()*0.9)
    const dx = Math.cos(angle)*dist, dy = Math.sin(angle)*dist
    const part = ephemeral(parent, ['spark','drop','pearl'][i%3]+' '+color,[
      {translate:'0px 0px',scale:0.35,opacity:1},
      {translate:`${dx*0.6}px ${dy*0.65}px`, scale:1,opacity:1,offset:0.36},
      {translate:`${dx}px ${dy-radius*0.38}px`,scale:0.15,rotate:'96deg',opacity:0}
    ], 410 + Math.random()*330)
    part.style.cssText = style
  }
}
function shoal(parent: HTMLElement) {
  if (quiet.matches) return
  if (painted) {
    stage!.run({do:'shoal',kinds:Array.from({length:5},(_,i) => animalAt(storage.level,i))})
    return
  }
  for (let i=0;i<5;i++) {
    const f = ephemeral(parent,'swimmer',[
      { translate:'-15vw 0' }, {translate:'40vw -6vh'}, {translate:'110vw 1vh'}
    ],1950,i*140)
    f.style.top = (34 + [0,6,-6,9,-9][i]) + '%'
    const kind=animalAt(storage.level,i)
    if (mobileArt) f.append(swimmer(kind))
    else f.innerHTML=animalArt(kind)
  }
}
function chainEffect(parent: HTMLElement, count: number) {
  if (count === 2) chime([81,86])
  if (count === 5) finale()
  if (quiet.matches) return
  if (count === 3) {
    const dolphin = storage.records.some((r,i) => r && levels[i].fish.some((_,k)=>animalAt(i,k)==='dolphin'))
    if (painted) {
      stage!.run({do:'wave'})
      if (dolphin) stage!.run({do:'leap',lights:touch.matches ? 8 : 16})
      return
    }
    ephemeral(parent,'goldWave',[{scale:.14,opacity:0},{scale:.49,opacity:1,offset:.36},{scale:1.55,opacity:0}],1040)
    if (dolphin) {
      const leap = Array.from({length:41},(_,i) => {
        const t = i/40
        return {translate:`${t*130-15}vw ${-Math.sin(t*Math.PI)*29}vh`,
          rotate:`${360*Math.max(0,Math.min(1,(t-.28)*2.5)) - 25*Math.cos(t*Math.PI)}deg`}
      })
      const friend = ephemeral(parent,'returning',leap,1760,0,'linear')
      if (mobileArt) friend.append(swimmer('dolphin'))
      else friend.innerHTML=animalArt('dolphin')
      for (let i=0;i<16;i+=touch.matches?2:1) {
        const {translate} = leap[i*2+4]
        ephemeral(parent,'returning wakeLight',[
          {translate,opacity:0,scale:.1},{translate,opacity:1,scale:1,offset:.25},
          {translate,transform:'translateY(-4vh)',opacity:0,scale:.4}
        ],680,44*(i*2+4)+100)
      }
    }
  }
  if (count === 4) shoal(parent)
  if (count === 5 && painted) stage!.run({do:'glow'})
  else if (count === 5) ephemeral(parent,'seaGlow',[{opacity:0},{opacity:1,offset:.32},{opacity:0}],1560)
}
function finsOf(el:HTMLElement) {
  return el.getAnimations({subtree:true}).filter(a =>
    a instanceof CSSAnimation && (a.animationName === 'swish' || a.animationName === 'fin'))
}
function swim(el: HTMLElement, x: number, y: number, distance: number, delay: number, waitForGroup = false) {
  put(el,x,y)
  const free = !columns[x] && !waitForGroup
  if (free) {
    fish.delete(x)
    el.classList.add('escaping')
  }
  const riseTime = 280 + distance * 70
  if (quiet.matches) {
    if (free) el.remove()
    return riseTime
  }
  const duration = free ? 850 + distance * 120 : riseTime
  const golden = el.classList.contains('golden')
  if (painted) {
    stage!.run({do:'swim',key:stage!.key(el),y,distance,ms:duration,delay,free,golden})
    if (free) el.remove()
    return riseTime
  }
  const dir = el.classList.contains('left') ? -1 : 1
  // Follow the cleared column, then turn into open water without stopping at the surface.
  const upright = el.matches('.jelly,.octopus,.crab,.seahorse')
  const frames = Array.from({length: 41}, (_, i) => {
    const t = i / 40
    const progress = free ? t*t*(2-t) : t*t*(3-2*t)
    const height = distance - (distance + (free ? 1.8 : 0)) * progress
    const out = Math.max(0, -height)
    const stroke = Math.sin(t * Math.PI * 2) * Math.sin(t * Math.PI)
    const side = 0.085 * stroke + 0.62 * out*out
    const tilt = free ? Math.sin(Math.min(1, t*3) * Math.PI/2) * 62 / (1 + out*out) : Math.sin(t*Math.PI) * 38
    const angle = -dir * (tilt * (upright ? 0.18 : 1) + 6 * stroke)
    return {
      transform: `translate(${dir*side*100}%,${(height+0.18*out*out)*100}%) rotate(${angle}deg) scale(${1-0.25*out})`,
      opacity: golden ? Math.max(0,1-out*1.6) : Math.min(1, (1.8-out)/1.2),
    }
  })
  const fins = finsOf(el)
  for (const fin of fins) fin.updatePlaybackRate(free ? 3 : 2)
  if (free && golden) {
    for (let i=0;i<8;i++) {
      const spark = ephemeral(board,'wake',frames,duration,delay + 46*i)
      put(spark,x,0)
      spark.style.setProperty('--shift', (i*37%47+24) + '%')
    }
  }
  const path = anim(el, frames, duration, delay, 'linear')
  path.finished.then(() => {
    if (free) el.remove()
    else for (const fin of fins) fin.updatePlaybackRate(1)
  })
  return riseTime
}
function celebrate(saved: number[]) {
  // Early arrivals wait at the surface until the final wave has settled.
  get('#combo').replaceChildren()
  const hint = get('#hint')
  hint.textContent = tr(`${saved.length} together!`)
  anim(hint,[{scale:0.92},{scale:1.16,color:'#fff38a'},{scale:1}],650)
  chime([62,69,74,78,81,86,90])
  const size=px()
  saved.forEach((x,i) => {
    const el = fish.get(x)!
    el.classList.add('golden')
    burst(board,(x+0.5)*size,size*0.5,size*0.65,'Y',10)
    swim(el,x,0,1,i*38)
  })
}
function collectPearl(saved: number[], turn: number) {
  const wallet = get('#wallet')
  const dest = wallet.querySelector('.goldPearl')!.getBoundingClientRect()
  const start = board.getBoundingClientRect()
  const x = start.left + (saved.reduce((sum,col) => sum + col,0)/saved.length + .5)*px()
  const y = start.top + px()*.65
  const dx = dest.left + dest.width/2 - x, dy = dest.top + dest.height/2 - y
  const gem = ephemeral(sea,'goldPearl flying',[
    {scale:0.3,opacity:0}, {scale:1.35,opacity:1,offset:.21},
    {translate:`${dx*.45}px ${dy*.88}px`,scale:1,offset:.68},
    {translate:`${dx}px ${dy}px`,scale:dest.width/42}
  ],730)
  gem.style.left = x - sea.offsetLeft + 'px'
  gem.style.top = y - sea.offsetTop + 'px'
  gem.getAnimations()[0].finished.then(() => {
    if (turn !== ticket) return
    get('#wallet span').textContent = String(pearlCount())
    anim(wallet,[{scale:1.28},{scale:1}],330)
    chime([81,86,93])
  })
}
async function wave(w: Wave, depth: number, turn: number, joint: boolean, following?: Wave) {
  const first = w.pop[0] ?? w.changed[0]
  const color = cell(columns,first).toUpperCase()
  pop(color, w.pop.length + w.changed.length, depth)
  const size=px()
  for (const id of w.changed) {
    bump(bubbles.get(id)!,1.12,220)
    burst(board,(id%width+0.5)*size,(Math.floor(id/width)+0.5)*size,size*0.61,'B',9)
  }
  if (depth) {
    const badge = get('#combo')
    badge.textContent = tr(`×${depth+1} Combo!`)
    anim(badge,[{scale:0.68,opacity:0},{scale:1.16,opacity:1,offset:0.38},{scale:1,opacity:1}],300)
    chainEffect(sea,depth+1)
  }
  w.pop.forEach((id, i) => {
    const el = bubbles.get(id)!
    const delay=Math.min(i,6)*10
    if (painted) {
      stage!.run({do:'pop',key:stage!.key(el),delay,bonus:false})
      return
    }
    el.style.zIndex = '2'
    anim(el,[{scale:1},{scale:1.13,offset:0.33},{scale:0.05,opacity:0}],182,delay).finished.then(() => el.style.opacity = '0')
  })
  await wait(quiet.matches ? 50 : 72)
  if (turn !== ticket) return
  for (const id of w.pop)
    burst(board,(id%width+0.5)*size,(Math.floor(id/width)+0.5)*size,size*0.61,('RBYVG'.includes(cell(columns,id)) ? cell(columns,id) : 'Y'),w.pop.length>6 ? 6 : 10)
  await wait(quiet.matches ? 50 : 172)
  if (turn !== ticket) return
  const old = bubbles, prev = columns
  columns = w.after
  bubbles = new Map()
  let leaving = 0
  let settleTime = 0
  for (const id of w.pop) {
    old.get(id)!.remove()
    old.delete(id)
  }
  function rise(el: HTMLElement, distance: number) {
    if (!distance) return
    const duration = 240 + distance * 43
    settleTime = Math.max(settleTime,duration)
    if (painted) {
      stage!.run({do:'rise',key:stage!.key(el),distance,ms:duration})
      return
    }
    if (!quiet.matches) el.classList.add('rising')
    const movement = anim(el,[{translate:`0 ${distance*100}%`},{translate:'0 -5%',offset:0.79},{translate:'0 0'}],duration,0,'ease-in-out')
    movement.onfinish = () => el.classList.remove('rising')
  }
  columns.forEach((col,x) => {
    let y = 0
    for (let row=0; row<prev[x].length; row++) {
      const el = old.get(row*width+x)
      if (!el) continue
      if (w.changed.includes(row*width+x)) paintBubble(el,col[y])
      if (row!==y || w.changed.includes(row*width+x)) {
        placeBubble(el,x,y)
        if (painted) stage!.run({do:'tile',key:stage!.key(el),x,y,code:col[y]})
      } else bubbles.set(y*width+x,el)
      rise(el,row-y)
      y++
    }
    const el = fish.get(x)
    const distance = prev[x].length - col.length
    if (el && distance) {
      const staging = joint && !col.length ? 1 : 0
      const delay = col.length ? 0 : leaving++ * 45
      settleTime = Math.max(settleTime,swim(el,x,col.length+staging,distance-staging,delay,joint)+delay)
    }
  })
  // Give the player time to see the rising group connect before the next wave.
  if (following && !quiet.matches) {
    settleTime += 125
    get('#combo').textContent = tr(depth ? `×${depth+2} Combo!` : 'Rising match!')
    for (const id of [...following.pop, ...following.changed]) {
      const el = bubbles.get(id)!
      if (painted) stage!.run({do:'halo',key:stage!.key(el),delay:settleTime-280})
      else ephemeral(el, 'chainHalo', [
        { opacity:0 }, { opacity:1, offset:.6 }, { opacity:.55 },
      ], 280, settleTime - 280)
    }
  }
  if (settleTime) await wait(quiet.matches ? 60 : settleTime + 5)
  if (turn !== ticket) return
  if (leaving && !joint) chime([78,81,86])
}
function countWaves(waves: Wave[]) {
  voyage.popped += waves.reduce((total,w)=>total+w.pop.length,0)
  voyage.chain = Math.max(voyage.chain,waves.length)
}
async function tap(id: number) {
  if (panel.open || busy || hostPaused) return
  const group = playable.find(g => g.includes(id))
  clearHelp()
  clearPreview()
  if (!group) {
    bump(bubbles.get(id)!,.83,260)
    get('#hint').textContent = tr(cell(columns,id)==='#' ? 'Pop bubbles beside the shell' : 'Tap a matching pair')
    if (!side() && storage.level < 2) guide()
    return
  }
  const waves = play(columns,group,level.giants,legacy)
  const after = waves.at(-1)!.after
  const saved = freed(columns,after,level.fish)
  const keyboard = document.activeElement === bubbles.get(id) && bubbles.get(id)!.matches(':focus-visible')
  const turn = ++ticket
  busy = true
  controls()
  get('#combo').replaceChildren()
  remember(id,saved)
  const won = rescued(after,level.fish)
  const joint = saved.length >= 2
  const before = badges()
  countWaves(waves)
  if (won) voyage.rescued+=level.fish.length
  if (won && side()) {
    if (voyage.mode==='daily') {
      voyage.daily.best=Math.min(voyage.daily.best || Infinity,history.length)
      voyage.daily.run=[]
    } else {
      voyage.endless.wins++
      voyage.endless.run=[]
    }
  } else if (won) {
    const record = storage.records[storage.level]
    if (!record && (storage.level+1)%5===0) rewards.chest = storage.level+1
    if (!record || history.length < record) storage.records[storage.level] = history.length
    storage.ratings[storage.level] = Math.max(storage.ratings[storage.level],stars(history.length,level.best))
    if (!pending() && !storage.pearls[storage.level]) {
      newPearl = true
      storage.pearls[storage.level] = true
    }
  }
  save()
  announce(before)
  const fly = newPearl && !quiet.matches
  if (fly) get('#wallet span').textContent = String(pearlCount()-1)
  message()
  if (joint) get('#hint').textContent = tr('Here they come!')
  if (level.limit) anim(get('#budget'),[{scale:1.12},{scale:1}],180)
  for (const [depth, step] of waves.entries()) {
    await wave(step,depth,turn,joint,waves[depth+1])
    if (turn !== ticket) return
  }
  if (saved.length) message()
  if (fly) collectPearl(saved,turn)
  if (joint) {
    celebrate(saved)
    await wait(quiet.matches ? 140 : 850)
    if (turn !== ticket) return
  }
  if (waves.length > 1 || joint) {
    const combo = get('#combo')
    anim(combo, [{opacity:1},{opacity:0}],280,240).onfinish = () => {
      if (turn === ticket) combo.replaceChildren()
    }
  }
  if (won) {
    get('#hint').textContent = tr(newPearl ? 'Golden pearl!' : 'Nice work!')
    const hold = quiet.matches ? 160 : joint ? 270 : 940
    // Paint the result during the win celebration unless a chest comes first.
    const prepare = mobileArt && !quiet.matches && (side() || !rewards.chest)
    const delay = prepare ? hold-resultPaintTime : hold
    if (delay > 0) await wait(delay)
    if (turn === ticket) finish(false,prepare)
  } else if (level.limit && !remaining()) {
    outOfMoves()
  } else {
    ready()
    if (keyboard) bubbles.get(playable[0][0])?.focus()
  }
}

const starsArt = (count: number, compact=false) => `<div class="stars" aria-label="${count} of 3 stars">${[1,2,3].map(n => `<span class="${n<=count?'gold':'empty'}">${compact?'':starfish}</span>`).join('')}</div>`
const rating = (i: number) => storage.ratings[i]
let frozen: Animation[] = []
function freezeAnimations(scope: HTMLElement) {
  for (const a of scope.getAnimations({subtree:true})) {
    if (a.playState !== 'running') continue
    a.pause()
    frozen.push(a)
  }
}
function syncPlayback() {
  if (root.inert !== hostPaused) root.inert = hostPaused
  if (panel.inert !== hostPaused) panel.inert = hostPaused
  updateSound()
  const stopped = hostPaused || document.hidden
  // The reef, map and chest cover the board completely. The bonus dive plays on it.
  const covered = panel.open && panel.classList.contains('aquarium') && !panel.contains(stage?.canvas ?? null)
  stage?.pause(stopped || !!panel.dataset.fromPause || covered || (quiet.matches && !painted))
  confetti?.pause(stopped)
  if (stopped || panel.dataset.fromPause) {
    // Keep the pause menu usable. Host suspension also freezes the bonus and chest.
    if (!panel.dataset.fromPause) freezeAnimations(root)
    delays.forEach(pauseDelay)
    pauseAudio()
  } else {
    frozen.forEach(a => { if (a.playState === 'paused') a.play() })
    frozen = []
    delays.forEach(d => { if (!d.timer) runDelay(d) })
    if (interacting) audio()
  }
  host.playing(loaded && !stopped && (!panel.open || panel.matches('.glowDive,.winHold.priming')))
}
const crestShadow = {y:'.15em',blur:1.4,color:'#02355666'}
function show(kind: string, html: string, arrival?: Element, crest?:Element) {
  if (sea.inert) {
    panel.close()
    sea.inert = false
  }
  if (mobileArt) get('#twilight')?.getAnimations().forEach(a => a.cancel())
  panel.className = kind
  panel.innerHTML = html
  if (arrival) get('.arrival,.upcoming').prepend(arrival)
  if (crest) get('.crest').append(crest)
  if (voyage.language==='fi') localize(panel)
  if (!panel.open) {
    // Keep the victory card in the game's existing layer tree on small phones.
    // The board stays inert just as it does behind a native modal dialog.
    if (panel.classList.contains('winHold')) {
      panel.show()
      sea.inert = true
    } else panel.showModal()
  }
  if (!crest && get('.crest')) calmArt(get('.crest'),crestShadow)
  if (mobileArt && kind.startsWith('result') && !arrival) {
    for (const art of panel.querySelectorAll<SVGSVGElement>(':is(.arrival,.upcoming)>span>svg:not(.crown)')) {
      layerArt(art)
    }
  }
  panel.querySelectorAll<HTMLElement>('.prize').forEach(prize => calmArt(prize))
  syncPlayback()
}
function dismiss() {
  delete panel.dataset.fromPause
  panel.close()
  if (sea.inert) sea.inert = false
  panel.replaceChildren()
  syncPlayback()
}
function go(i: number, restart = false, mode:Mode=voyage.mode) {
  if (!side() && storage.records[storage.level] && rescued(columns,level.fish)) storage.runs[storage.level] = []
  voyage.mode=mode
  if (mode==='daily') {
    if (restart) voyage.daily.run=[]
    refreshDaily(voyage)
  }
  dismiss()
  start(i,restart ? [] : taps(i))
}
function outOfMoves() {
  busy = true
  clearHelp()
  controls()
  const i = storage.level
  show('loss', `<div class="crest">${animalArt(animalAt(i,0))}</div><h1 id="heading">Out of moves</h1>
    <p>${side()?levelTitle():`Beat level ${i+1} in ${level.limit} moves`}<br>${legacy ? 'Try linking colors for a combo.' : tr('Groups of 3+ pop as they rise') + '.'}</p>
    <button class="primary" id="retry">${replay} Try again</button>
    <button class="sub" id="takeBack">${undo} Undo last move</button>`)
  get('#retry').onclick = () => go(i,true)
  get('#takeBack').onclick = () => { dismiss(); busy=false; back() }
}
function reefLights(count: number) {
  return Array.from({length:count},(_,i) =>
    `<i style="left:${5+(i*37+21)%91}%;top:${12+(i*47+36)%78}%;animation-delay:-${i*.53}s"><b></b></i>`
  ).join('')
}
const lightLabel = (n: number) => t(`${n} reef light${n===1?'':'s'}`,`${n} riuttavalo${n===1?'':'a'}`)

// A dive has its own board and never spends a move or replaces the player's run.
function glowDive(n: number, done: () => void, replaying = false) {
  const area = Math.floor(n/10), layout = dives[area]
  const choices = moves(layout)
  let playing = false
  changeMusic(10)
  // A restored win skipped the idle preparation during play. Use one set
  // of lights for both scenes even when starting directly in the dive.
  if (mobileArt && !replaying && !get('#twilight')) prepareChest()
  show('aquarium glowDive', `${get('#twilight') ? '' : `<div class="lights" aria-hidden="true">${reefLights(35)}</div>`}
    ${replaying ? button('close','Back to my reef',close) : ''}
    <div class="diveContent">
      <div><h1 id="heading">Glow dive</h1><div id="diveStatus" role="status">One tap. Start a chain!</div></div>
      <div id="glowGrid" role="group" aria-label="Tap any bubble"></div>
      <div id="divePrize">Longer chains light up your reef</div>
    </div>`)
  const grid = get('#glowGrid')
  const fitDive = () => {
    if (stage?.live && grid.isConnected && !quiet.matches)
      stage.look(grid,6,{row:3,glow:.45*parseFloat(getComputedStyle(grid).fontSize)})
  }
  const resizeDive = new ResizeObserver(() => {
    if (stage?.canvas.parentElement === grid) fitDive()
  })
  resizeDive.observe(panel)
  resizeDive.observe(grid)
  const leave = () => {
    resizeDive.disconnect()
    drawDive = undefined
    changeMusic(areaIndex())
    if (painted) drawBoard()
    done()
  }
  if (replaying) get('#close').onclick = leave
  const tiles = new Map<number,HTMLButtonElement>()
  for (let id=0;id<36;id++) {
    const tile = document.createElement('button')
    const color = cell(layout,id)
    paintBubble(tile,color)
    tile.setAttribute('aria-label',tr(`${names[color]}, row ${Math.floor(id/6)+1}, column ${id%6+1}`))
    tile.style.left = (id%6)*100/6+'%'
    tile.style.top = Math.floor(id/6)*100/6+'%'
    tile.onclick = () => dive(choices.find(g=>g.includes(id))!)
    grid.append(tile)
    tiles.set(id,tile)
  }
  drawDive = () => {
    if (!stage?.live || quiet.matches || playing || !grid.isConnected) return
    fitDive()
    stage.run({do:'clear'})
    for (const [id,el] of tiles) stage.run({do:'tile',key:stage.key(el),x:id%6,y:Math.floor(id/6),code:cell(layout,id)})
    syncPlayback()
    if (!painted) stage.whenShown(() => { if (stage.live && !playing) usePainted(true) })
  }
  drawDive()
  async function dive(group: Group) {
    if (playing || hostPaused) return
    playing = true
    if (replaying) get('#close').remove()
    grid.inert = true
    const waves = play(layout,group)
    const previous = badges()
    countWaves(waves)
    const best = rewards.lights[area]
    rewards.lights[area] = Math.max(best,waves.length)
    save()
    let before = layout
    for (const [k,w] of waves.entries()) {
      const size = grid.clientWidth/6
      get('#diveStatus').textContent = tr(k ? `×${k+1} Combo!` : 'Splash!')
      get('#divePrize').textContent = lightLabel(k+1)
      pop(cell(before,w.pop[0]),w.pop.length,k)
      chainEffect(panel,k+1)
      for (const id of w.pop) {
        const tile = tiles.get(id)!
        if (painted) {
          stage!.run({do:'pop',key:stage!.key(tile),delay:0,bonus:true})
          tile.remove()
        } else anim(tile,[{scale:1},{scale:1.12},{scale:0,opacity:0}],185).onfinish = () => tile.remove()
        burst(grid,(id%6+.5)*size,(Math.floor(id/6)+.5)*size,size*.72,cell(before,id),6)
        tiles.delete(id)
      }
      await wait(quiet.matches?40:190)
      before.forEach((col,x) => {
        let y=0
        for (let r=0;r<col.length;r++) {
          const tile = tiles.get(r*6+x)
          if (!tile) continue
          if (y!==r) {
            tiles.delete(r*6+x)
            tiles.set(y*6+x,tile)
            tile.style.top = y*100/6+'%'
            if (painted) stage!.run({do:'tile',key:stage!.key(tile),x,y,code:col[r]},
              {do:'rise',key:stage!.key(tile),distance:r-y,ms:245,fall:true})
            else anim(tile,[{translate:`0 ${(r-y)*100}%`},{translate:'0 0'}],245)
          }
          y++
        }
      })
      before = w.after
      await wait(quiet.matches?85:315)
    }
    panel.classList.remove('glowDive')
    panel.classList.add('diveEnd')
    syncPlayback()
    const count = waves.length
    get('#diveStatus').textContent = tr(count===5?'Perfect chain!':'Beautiful!')
    get('#divePrize').textContent = count>best ? `+${lightLabel(count-best)}!` : `${t('Best of','Paras tulos')} ${lightLabel(best)}`
    announce(previous)
    chime([69,74,78,81,86,90,93].slice(0,2+count))
    const span=grid.clientWidth, center=grid.clientHeight*.46
    for (let k=0;k<count;k++) burst(grid,span*(k+.5)/count,center,span*.19,'Y',10)
    if (mobileArt && !quiet.matches && !replaying) {
      // Paint the chest and prize separately after the dive celebration.
      // Keep both in the same dialog so Chrome can reuse their layers.
      await wait(550)
      await stageChest(n)
    } else await wait(1450)
    leave()
  }
}

// Prepare the moving lid, lock and shadows before the reward transition.
let chestLayer:Element|undefined
let chestSize=''
// Rasterize each star and its original five-pixel glow once for all 35 lights.
function paintLights(art: HTMLElement) {
  const size = parseFloat(getComputedStyle(art.querySelector('i')!).width)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = Math.ceil((size+32)*devicePixelRatio)
  const ctx = canvas.getContext('2d')
  if (!ctx || !('filter' in ctx)) return
  const scale = canvas.width/(size+32)
  const star = new Path2D('M50 0L62 38L100 50L62 62L50 100L38 62L0 50L38 38Z')
  for (const [name,color] of [['blue','#54fffc'],['gold','#ffcc0c']]) {
    ctx.resetTransform()
    ctx.clearRect(0,0,canvas.width,canvas.height)
    ctx.setTransform(scale*size/100,0,0,scale*size/100,16*scale,16*scale)
    ctx.filter = `drop-shadow(0 0 ${5*scale}px ${color})`
    ctx.fillStyle = '#fffeed'
    ctx.fill(star)
    art.style.setProperty('--'+name+'Light',`url(${canvas.toDataURL()})`)
  }
  art.classList.add('paintedLights')
}
// Cache the masked, rotating gradient at the same physical size as the CSS
// rays. A full-screen mask is expensive to rasterize at the scene change.
function paintRays() {
  const rays = get('#twilight .rays')
  const canvas = document.createElement('canvas')
  const size = Math.ceil(parseFloat(getComputedStyle(rays).width)*devicePixelRatio)
  if (!size) return
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx?.createConicGradient) return
  const r = size/2
  const beams = ctx.createConicGradient(-Math.PI/2,r,r)
  for (let angle=0;angle<360;angle+=18) {
    beams.addColorStop(angle/360,'#fff9a829')
    beams.addColorStop((angle+7)/360,'#fff9a829')
    beams.addColorStop((angle+8)/360,'#fff9a800')
    beams.addColorStop((angle+18)/360,'#fff9a800')
  }
  ctx.fillStyle = beams
  ctx.fillRect(0,0,size,size)
  const sunlight = ctx.createRadialGradient(r,r,0,r,r,r)
  sunlight.addColorStop(.04,'#fff5ab')
  sunlight.addColorStop(.33,'#ffc44070')
  sunlight.addColorStop(.78,'#ffc44000')
  ctx.fillStyle = sunlight
  ctx.fillRect(0,0,size,size)
  const mask = ctx.createRadialGradient(r,r,0,r,r,r)
  mask.addColorStop(.3,'black')
  mask.addColorStop(1,'transparent')
  ctx.globalCompositeOperation = 'destination-in'
  ctx.fillStyle = mask
  ctx.fillRect(0,0,size,size)
  canvas.oncontextlost = () => canvas.remove()
  // On rotation the original CSS rays immediately fit the new viewport.
  window.addEventListener('resize',() => canvas.remove(),{once:true})
  rays.replaceChildren(canvas)
}
function prepareChest() {
  // The chest and the bonus use the same static backdrop.
  if (!get('#twilight')) {
    const art = document.createElement('div')
    art.id = 'twilight'
    art.setAttribute('aria-hidden','true')
    art.innerHTML = `<div class="lights">${reefLights(35)}</div><div class="chestContent"><div class="rays"></div></div>`
    root.append(art)
  }
  paintLights(get('#twilight'))
  paintRays()
  const host=document.createElement('div')
  host.style.cssText='position:fixed;visibility:hidden;pointer-events:none;width:min(78vw,58vh,530px)'
  host.innerHTML=chestArt
  root.append(host)
  try {
    calmArt(host,{y:'1.5vh',blur:innerHeight*2.4/host.clientWidth,color:'#0806326b'})
    chestLayer=host.firstElementChild!
    chestSize=innerWidth+'x'+innerHeight
  } finally {host.remove()}
}
// Build the SVG stacks during idle time. Only one level's art is retained.
let preparedPrize: {level:number; size:string; loot?:Element; arrival?:Element; crest?:Element} | undefined
function fillPrize(loot:HTMLElement,n:number) {
  loot.innerHTML = prizeArt(n)
  if (!mobileArt) return
  const scale = 320/loot.clientWidth
  const gold = {blur:.014*innerHeight*scale,color:'#ffeaa9b0'}
  if (n===15) calmArt(loot,gold,{blur:10*scale,color:'#50eeff'})
  else calmArt(loot,gold)
}
function preparePrize(n:number,chest:boolean) {
  const host=document.createElement('div')
  host.style.cssText='position:fixed;visibility:hidden;pointer-events:none;width:min(86vw,58vh,600px);contain:layout style'
  root.append(host)
  try {
    if(chest) fillPrize(host,n)
    const loot=host.firstElementChild ?? undefined
    host.replaceChildren()
    // The last three previews use the same creature as the discovery.
    if(n%10===0 || hasPreview(n-1)){
      host.innerHTML=discoveries[Math.floor((n-1)/10)].art
      for (const art of host.querySelectorAll<SVGSVGElement>('span>svg:not(.crown)')) layerArt(art)
    }
    preparedPrize={level:n,size:chestSize,loot,arrival:host.firstElementChild ?? undefined}
    if (n%10!==0) {
      host.innerHTML=animalArt(animalAt(n-1,0))
      calmArt(host,crestShadow)
      preparedPrize.crest=host.firstElementChild!
    }
  } finally {host.remove()}
}
async function primeChest(box:HTMLElement,loot:HTMLElement,n:number) {
  const heading = get('#heading')
  const frame = () => new Promise<number>(resolve => requestAnimationFrame(resolve))
  for (let i=1; i<=4; i++) {
    await frame()
    if (!heading.isConnected) return
    if (i===2 && !box.firstChild) box.append(chestLayer!.cloneNode(true))
    if (i===3) loadPrize(loot,n)
  }
  while (heading.isConnected && (hostPaused || document.hidden)) await frame()
  if (heading.isConnected) panel.classList.remove('priming')
}
async function stageChest(n:number) {
  panel.insertAdjacentHTML('beforeend',chestContent(n,true))
  const content = get('dialog .chestContent')
  if (voyage.language==='fi') localize(content)
  if (chestLayer) get('#openChest').append(chestLayer.cloneNode(true))
  await wait(325)
  loadPrize(get('#loot'),n)
  await wait(325)
}
function chestContent(n:number, pending=false) {
  if (mobileArt && (!chestLayer || chestSize!==innerWidth+'x'+innerHeight)) prepareChest()
  return `${mobileArt ? '' : `<div class="lights" aria-hidden="true">${reefLights(20)}</div>`}
    <div class="chestContent" ${pending?'inert':''}>${mobileArt ? '' : '<div class="rays"></div>'}
      <h1 ${pending?'':'id="heading"'}>Level ${n} treasure</h1>
      <button id="openChest" aria-label="Open treasure chest">${chestLayer?'':chestArt}</button>
      <div id="loot" aria-hidden="true"></div>
      <button class="primary" id="claim">Tap to open</button>
    </div>`
}
function loadPrize(loot:HTMLElement,n:number) {
  if (loot.firstChild || !loot.isConnected) return
  if (preparedPrize?.level===n && preparedPrize.size===chestSize && preparedPrize.loot) loot.append(preparedPrize.loot)
  else fillPrize(loot,n)
  if (confetti?.live) confetti.look(panel,1)
}
function openChest(n: number, done: () => void) {
  const prime = mobileArt && !quiet.matches
  const ready = panel.querySelector<HTMLElement>('.chestContent[inert]')
  if (ready) {
    get('.diveContent').remove()
    get('dialog h1').id = 'heading'
    ready.inert = false
    panel.className = 'aquarium chest'
    syncPlayback()
  } else {
    show(prime ? 'aquarium chest priming' : 'aquarium chest',chestContent(n))
    if (chestLayer && !prime) get('#openChest').append(chestLayer.cloneNode(true))
  }
  const box = get('#openChest'), claim = get('#claim'), loot = get('#loot')
  if (!mobileArt) void wait(450).then(()=>loadPrize(loot,n))
  else if (prime && !ready) void primeChest(box,loot,n)
  else loadPrize(loot,n)
  function reveal() {
    if (hostPaused || !rewards.chest) return
    if (!box.firstChild && chestLayer) box.append(chestLayer.cloneNode(true))
    loadPrize(loot,n)
    rewards.chest = 0
    save()
    box.inert = true
    claim.onclick = null
    get('#heading').textContent = tr(prizes[n/5-1])
    panel.classList.add('opened')
    chime([62,69,74,78,81,86,90])
    burst(panel,panel.clientWidth/2,panel.clientHeight*.53,Math.min(innerWidth,innerHeight)*.25,'Y',28)
    claim.textContent = tr('Added to my reef!')
    // The prize has finished rising. Warm the board while the chest is
    // still visible, without keeping the board animating under the reward.
    if (prime) void wait(1510).then(async () => {
      if (!claim.isConnected) return
      panel.classList.add('returningToSea')
      await wait(240)
      if (claim.isConnected) panel.classList.add('returningControls')
    })
    const proceed = () => {
      if (!claim.isConnected || hostPaused || document.hidden) return
      done()
    }
    void wait(quiet.matches?150:720).then(() => { claim.onclick = proceed })
    // Include the card's initial paint in the automatic hold, not in the
    // animation timeline. A manual claim still advances immediately.
    void wait(prime ? 2300 : 2600).then(proceed)
  }
  box.onclick = claim.onclick = reveal
}
function hasPreview(i:number) {
  const left = 9 - i%10
  return left > 0 && left <= 3 && !storage.records[i+left]
}
const resultPaintTime = 270
async function primeResult(confettiNeeded:boolean) {
  const heading = get('#heading')
  for (const phase of ['waitingForArt','waitingForStars','priming']) {
    await wait(resultPaintTime/3)
    if (!heading.isConnected) return false
    if (phase==='waitingForArt' && confettiNeeded && confetti?.live) confetti.look(panel,1)
    panel.classList.remove(phase)
  }
  syncPlayback()
  return true
}
async function finish(restored: boolean, winHold=false) {
  busy = true
  controls()
  clearHelp()
  const i = storage.level, n = history.length
  const prime = mobileArt && !restored && !quiet.matches
  const result = 'result'+(prime ? ' priming waitingForStars waitingForArt' : '')+(winHold?' winHold':'')
  if (side()) {
    const daily=voyage.mode==='daily'
    show(result,`<div class="crest">${animalArt(daily?'whale':'dolphin')}</div>
      <h1 id="heading">${daily?tr('Daily challenge'):tr('Endless')+' '+voyage.endless.wins}</h1>
      ${starsArt(stars(n,level.best))}
      <p>${daily?t(`Best in ${voyage.daily.best} moves`,`Paras tulos ${voyage.daily.best} siirtoa`):tr('All safe!')}</p>
      <button id="extraNext" class="primary">${daily?'Play again':'Next dive'}</button>
      <button id="journey" class="sub">Back to adventure</button>`)
    if (prime && !await primeResult(false)) return
    get('#extraNext').onclick=()=>go(i,true)
    get('#journey').onclick=()=>go(i,false,'journey')
    chime([69,74,78,81,86])
    return
  }
  if (rewards.chest === i+1) {
    const chest = () => openChest(i+1,() => finish(restored))
    if (i%10===4 && !rewards.lights[Math.floor(i/10)]) glowDive(i+1,chest)
    else chest()
    return
  }
  const won = stars(n,level.best)
  const last = i === levels.length - 1
  const pearls = newPearl ? pearlCount() : 0
  const unlock = newPearl && treasures.find(t => t.cost === pearls)
  const prize = newPearl ? `<div class="prize">${pearl} +1 Golden pearl</div>` +
    (unlock ? `<div class="prize">${unlock.art} ${unlock.name} joined your reef!</div>` : '') : ''
  const title = won === 3 ? 'Perfect rescue!' : 'All safe!'
  const nextPrize = newPearl && treasures.find(t => t.cost === pearls+1)
  const progress = nextPrize ? `<p>One more pearl for ${nextPrize.name}!</p>` :
    won < 3 ? `<p>Earn 3 stars in ${level.best} ${level.best === 1 ? 'move' : 'moves'}</p>` : ''
  const nextWorld = (i+1)%10 === 0
  const target = nextWorld ? worlds[(i+1)/10] : 'Level ' + (i+2)
  const area = Math.floor(i/10)
  const reward = nextWorld ? discoveries[area] : null
  const left = 9 - i%10
  const upcoming = hasPreview(i)
  const arrival = (reward || upcoming) && preparedPrize?.level===i+1 ? preparedPrize.arrival : undefined
  const crest = preparedPrize?.level===i+1 ? preparedPrize.crest : undefined
  const preview = upcoming ?
    `<div class="upcoming">${arrival?'':discoveries[area].art} ${left} ${left===1?'level':'levels'} until a new discovery!</div>` : ''
  preparedPrize = undefined
  const heading = reward ?
    `<div class="arrival">${arrival?'':reward.art}</div><h1 id="heading">${reward.name}</h1>
      <div class="welcome">${last && !storage.records.includes(0) ? `All ${levels.length} levels complete!` : 'Now in your reef!'}</div>` :
    `<div class="crest">${crest?'':animalArt(animalAt(i,0))}</div><h1 id="heading">${title}</h1>`
  show(result+(reward ? ' discovery' : ''), `${heading}
    ${starsArt(won)}${prize}${reward ? '' : preview || progress}
    ${last ? `${storage.records.every(Boolean)?'<button id="keepGoing" class="primary">Endless</button>':''}<button id="review" class="setting">My reef</button>
      <button id="viewLevels" class="sub">Levels</button>` :
      `<button id="next">${reward ? 'Level ' + (i+2) + ' in ' : ''}${target} ${next}</button>`}`,arrival,crest)
  if (prime && !await primeResult(!!reward || won===3)) return
  if (last) {
    if (get('#keepGoing')) get('#keepGoing').onclick = () => go(i,false,'endless')
    get('#viewLevels').onclick = () => oceanMap()
    get('#review').onclick = () => openReef()
  } else {
    const turn = ticket
    const advance = () => {
      if (ticket !== turn || hostPaused || document.hidden) return
      if (reward) void host.nextRound(() => go(i+1))
      else go(i+1)
    }
    get('#next').onclick = advance
    void wait(reward ? 3600 : unlock ? 2700 : preview || progress ? 2200 : newPearl ? 1900 : 1500).then(advance)
  }
  if (restored) return
  chime(reward ? [62,69,74,78,81,86,90,93] : won===3 ? [69,74,78,81,86] : [69,74,78])
  panel.querySelectorAll<HTMLElement>('.gold').forEach((el,k) => {
    anim(el,[{scale:0,rotate:'-55deg'},{scale:1.24,rotate:'12deg',offset:0.66},{scale:1,rotate:'0deg'}],390,110+k*125)
  })
  if (reward || won===3) {
    for (const x of [0.07,0.93]) burst(panel,panel.clientWidth*x,panel.clientHeight*0.34,68,'Y',15)
  }
}
function pauseGame() {
  if (panel.open) return
  // Read the animation list before inserting the menu to avoid forcing its layout.
  freezeAnimations(sea)
  panel.dataset.fromPause = 'yes'
  show('paused options', `<h1 id="heading">Paused</h1>
    <button class="primary" id="resume">Resume</button>
    ${side()?'<button class="setting" id="journey">Back to adventure</button>':''}
    <button class="setting" id="viewLevels">World map ${next}</button>
    <button class="setting" id="extras">${t('Daily & rewards','Päivän aarteet')} ${next}</button>
      <button class="setting" id="guideBook">How to play ${next}</button>
    <button class="setting" id="settings">Settings ${next}</button>
    ${host.portal ? '<button class="setting" id="backup">Cloud backup</button>' : ''}
    <button class="sub" id="restart">${replay} Restart level</button>`)
  get('#settings').onclick=settings
  if (side()) get('#journey').onclick=()=>go(storage.level,false,'journey')
  get('#extras').onclick=()=>extras(returnToPause)
  get('#guideBook').onclick=()=>book(0)
  if (host.portal) get('#backup').onclick = () => {
    show('backup', `<h1 id="heading">Cloud backup</h1>
      <p role="status">Back up your progress to your No Engines account?</p>
      <button class="primary" id="sync">Back up</button><button class="sub" id="resume">Back</button>`)
    get('#sync').onclick = async () => {
      const notice = get('dialog p')
      $button('#sync').disabled = true
      notice.textContent = t('Checking your save…','Tarkistetaan tallennusta…')
      save()
      notice.textContent = tr(session.writable ? await host.backup() : 'Backup unavailable. Reopen the game to reconnect.')
    }
    get('#resume').onclick = returnToPause
  }
  get('#resume').onclick = () => { dismiss(); audio() }
  get('#restart').onclick = () => { go(storage.level,true); audio() }
  get('#viewLevels').onclick = () => oceanMap()
}
function returnToPause() {
  panel.close()
  pauseGame()
}
function settings() {
  const slider = (key:'music'|'effects',label:string) => `<label>${label}
    <input id="${key}" type="range" min="0" max="100" value="${voyage[key]}"><output>${voyage[key]}%</output></label>`
  show('settings',`<h1 id="heading">Settings</h1>
    ${slider('music',t('Music','Musiikki'))}${slider('effects',t('Effects','Tehosteet'))}
    <label>${t('Sound','Äänet')}<input id="volume" type="checkbox" ${storage.sound?'checked':''}></label>
    <label>${t('Reduce motion','Vähennä liikettä')}<input id="reduce" type="checkbox" ${voyage.reduced?'checked':''}></label>
    <label>${t('Language','Kieli')}<select id="lang"><option value="en">English</option><option value="fi">Suomi</option></select></label>
    <button id="resume" class="primary">Back</button>`)
  const lang = get('#lang') as HTMLSelectElement
  lang.value=voyage.language
  lang.onchange=()=>{
    voyage.language=lang.value==='fi'?'fi':'en'
    preferences()
    get('#level').textContent=levelTitle()
    message()
    if (finger.isConnected && suggestion) describeHint(suggestion.hint)
    else if (get('#undo').classList.contains('suggested')) get('#hint').textContent=tr('Undo a move to try another path')
    bubbles.forEach((el,id)=>placeBubble(el,id%width,Math.floor(id/width)))
    save()
    settings()
    get('#lang').focus()
  }
  for (const key of ['music','effects'] as const) {
    const input=get('#'+key) as HTMLInputElement
    input.oninput=()=>{
      voyage[key]=input.valueAsNumber
      input.nextElementSibling!.textContent=input.value+'%'
      if (voyage[key]) {
        storage.sound=true
        ;(get('#volume') as HTMLInputElement).checked=true
      }
      updateSound()
    }
    input.onchange=()=>save()
  }
  get('#volume').onchange=toggleSound
  get('#reduce').onchange=()=>{
    voyage.reduced=!voyage.reduced
    preferences()
    if (!busy) drawBoard()
    save()
  }
  get('#resume').onclick=returnToPause
}

const crown = '<svg class="perfectCrown" viewBox="0 0 42 25" aria-hidden="true"><path d="M3 4 14 12 21 2 28 12 39 4 35 22H7Z" fill="url(#honey)" stroke="#fff094" stroke-width="2"/><path d="M21 10 25 15 21 20 17 15Z" fill="#ff4387"/></svg>'
const padlock = '<svg class="padlock" viewBox="0 0 32 36" aria-hidden="true"><path d="M7 17V12a9 9 0 0 1 18 0v5" stroke="#bce9fb" stroke-width="5" fill="none"/><rect x="2" y="14" width="28" height="21" rx="6" fill="#90cce4"/><path d="M16 21v7" stroke="#123661" stroke-width="5" stroke-linecap="round"/></svg>'
function oceanMap(page = Math.floor(storage.level/10)) {
  const offset=page*10, finishAt=offset+9
  const points=[[10,30],[29,19],[48,32],[67,20],[87,30],[87,71],[67,81],[48,69],[29,82],[10,70]]
  const active=storage.level, found=storage.records[finishAt]
  const steps=points.map(([x,y],k)=>{
    const i=offset+k, locked=!available(i,storage.records,voyage)
    const label=tr('Level '+(i+1))+' '+(locked?t('locked','lukittu'):rating(i)+' '+t('stars','tähteä'))
    const chest=(k===4 || k===9) && !storage.records[i]
    return `<button data-index="${i}" style="left:${x}%;top:${y}%" aria-label="${label}"
      ${locked?'disabled':''} ${active===i?'aria-current="true"':''}>
      ${rating(i)===3?crown:''}${chest?`<span class="mapChest">${chestArt.replaceAll('brass','brass'+i).replaceAll('lapis','lapis'+i)}</span>`:''}
      ${i+1}${locked?padlock:storage.records[i]?starsArt(rating(i),touch.matches):''}
      ${storage.pearls[i]?pearl:''}</button>`
  }).join('')
  const trail=points.slice(1).map(([x,y],k)=>{
    const [a,b]=points[k]
    return `<path d="M${a} ${b} Q${k===4?99:(a+x)/2} ${k===4?50:b} ${x} ${y}" stroke="${storage.records[offset+k]?'#ffed8d':'#83d7e2'}"/>`
  }).join('')
  const nextChest=[offset+4,finishAt].find(i=>!storage.records[i])
  const count=nextChest===undefined?0:storage.records.slice(offset,nextChest+1).filter(r=>!r).length
  const progress=count?t(`${count} ${count===1?'level':'levels'} to the next chest`,`Seuraava arkku ${count} kentän päästä`):t('Both treasures found','Molemmat aarteet löydetty')
  const area=scene(page).replaceAll('id="','id="map-').replaceAll('url(#','url(#map-')
  show('aquarium atlas',`<div class="mapSea" aria-hidden="true">${area}</div>
    ${button('close','Back',close)}
    <div class="islands"><div class="region">${button('prev','Previous area',next)}
      <div><small>${t('Area','Alue')} ${page+1} / 10</small><h1 id="heading">${worlds[page]}</h1></div>
      ${button('more','Next area',next)}</div>
      <div class="pathway"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${trail}</svg>${steps}</div>
      <div class="landfall ${found?'found':''}">${discoveries[page].art}<div>${progress}
      <small>${found?tr(discoveries[page].name):t('Mystery friend at level ','Salainen ystävä kentässä ')+(finishAt+1)}</small></div></div></div>`)
  $button('#prev').disabled=page===0
  $button('#more').disabled=page===9
  get('#prev').onclick=()=>oceanMap(page-1)
  get('#more').onclick=()=>oceanMap(page+1)
  get('#close').onclick=()=>panel.dataset.fromPause?returnToPause():finish(true)
  panel.querySelectorAll<HTMLButtonElement>('[data-index]').forEach(el=>{
    const i=Number(el.dataset.index)
    if (el.disabled) return
    el.onclick=()=>{
      if (i===active && !side() && !rescued(columns,level.fish)) dismiss()
      else go(i,false,'journey')
      audio()
    }
  })
}
const secrets = [
  {id:2, name:'Prism turtle', fi:'Prismakilpikonna', animal:'turtle', hue:118},
  {id:3, name:'Sun dolphin', fi:'Aurinkodelfiini', animal:'dolphin', hue:188},
  {id:4, name:'Midnight whale', fi:'Yövalas', animal:'whale', hue:39},
] as const
const secretArt = (friend: typeof secrets[number]) =>
  `<span class="secretFish" style="--hue:${friend.hue}deg">${animalArt(friend.animal)}${crown}</span>`
function announce(previous:boolean[]) {
  const now=badges(), names=medals.flatMap((m,i)=>now[i] && !previous[i]?[t(m[1],m[3])]:[])
  if (!names.length) return
  const parent=panel.open ? panel : sea
  const toast=ephemeral(parent,'medalToast',[{opacity:0,translate:'-50% -40%'},{opacity:1,translate:'-50% 0',offset:.17},
    {opacity:1,translate:'-50% 0',offset:.84},{opacity:0,translate:'-50% -25%'}],1840)
  toast.setAttribute('role','status')
  toast.innerHTML=starfish+`<b>${names.join('<br>')}</b>`
  if (quiet.matches) {
    toast.getAnimations()[0]?.cancel()
    void wait(1750).then(()=>toast.remove())
  }
}
function shell(i:number) {
  return `<span class="keepsake" style="--hue:${[0,45,95,170,215,260,310][i]}deg">${specialArt['#']}</span>`
}
function extras(back:()=>void) {
  const day=today(), claimed=voyage.lastGift>=day, best=voyage.daily.day===day && voyage.daily.best
  const unlocked=storage.records.every(Boolean)
  show('options extras',`<h1 id="heading">${t('Dive deeper','Sukella syvemmälle')}</h1>
    <button class="primary" id="gift" ${claimed?'disabled':''}>${specialArt['#']} ${claimed?t('Opened today','Avattu tänään'):t('Daily treasure','Päivän aarre')}</button>
    <button class="setting" id="daily">${animalArt('whale')} ${tr('Daily challenge')} ${best?'✓':next}</button>
    <button class="setting" id="awards">${starfish} ${t('Achievements','Saavutukset')} ${next}</button>
    <button class="setting" id="endless" ${unlocked?'':'disabled'}>${unlocked?animalArt('dolphin'):padlock}
      ${tr('Endless')} ${unlocked?next:`<small>${storage.records.filter(Boolean).length}/100</small>`}</button>
    <button id="resume" class="sub">Back</button>`)
  get('#resume').onclick=back
  get('#daily').onclick=()=>go(storage.level,false,'daily')
  if (unlocked) get('#endless').onclick=()=>go(storage.level,false,'endless')
  get('#awards').onclick=()=>awards(()=>extras(back))
  get('#gift').onclick=()=>{
    const index=claimShell(voyage,today())
    if (index<0) return
    save()
    const colors=t('Rose,Coral,Sunshine,Seafoam,Aqua,Bluebell,Violet','Ruusu,Koralli,Aurinko,Merivaahto,Turkoosi,Sinikello,Orvokki').split(',')
    show('gift',`<h1 id="heading">${t('Daily treasure','Päivän aarre')}</h1>
      <div class="unwrap">${shell(index)}</div>
      <strong>${colors[index]}</strong>
      <p>${t('A new shell for your collection!','Uusi simpukka kokoelmaasi!')}</p>
      <button id="resume" class="primary">${t('See collection','Katso kokoelma')}</button>`)
    burst(panel,panel.clientWidth/2,panel.clientHeight*.42,panel.clientWidth*.29,'Y',22)
    get('#resume').onclick=()=>awards(()=>extras(back))
  }
}
function awards(back:()=>void) {
  const list=badges()
  const perfect=storage.ratings.filter(r=>r===3).length
  const stats=[voyage.rescued,voyage.popped,voyage.chain,perfect,voyage.rescued,storage.records.filter(Boolean).length]
  show('aquarium trophies',`${button('close','Back',close)}<div class="cabinet">
    <h1 id="heading">${t('Achievements','Saavutukset')}</h1>
    <div class="badges">${medals.map((m,i)=>`<div class="${list[i]?'won':''}">${list[i]?starfish:padlock}
      <div>${t(m[1],m[3])}<small>${t(m[2],m[4])}</small></div>
      <b>${list[i]?'✓':stats[i]+'/'+[1,1000,5,10,500,100][i]}</b></div>`).join('')}</div>
    <h2>${t('Secret friends','Salaiset ystävät')}</h2>
    <div class="secretList">${secrets.map(f=>`<div class="${list[f.id]?'':'mystery'}">${secretArt(f)}
      <span>${list[f.id]?t(f.name,f.fi):t(medals[f.id][1],medals[f.id][3])}</span></div>`).join('')}</div>
    <h2>${t('Daily shells','Päivän simpukat')}</h2>
    <div class="shellList">${voyage.shells.map((n,i)=>`<div class="${n?'':'mystery'}">${shell(i)}${n||'?'}</div>`).join('')}</div>
    <button class="primary" id="resume">Back</button></div>`)
  get('#resume').onclick=get('#close').onclick=back
}

function book(page:number) {
  const prizes = earnedPrizes(storage.records)
  const seen=(index:number)=>index<=storage.level || storage.records.some((r,i)=>i>=index && !!r)
  const pages = [
    {title:t('Matching colors','Samanväriset kuplat'), colors:'RR', text:t('Tap two or more matching bubbles that touch side to side.','Napauta vähintään kahta samanväristä kuplaa, jotka koskettavat toisiaan sivuilta.')},
    {title:t('Chain reaction','Ketjureaktio'), colors:'BBB', text:t('A group of three or more pops when a bubble rises into place.','Kun kupla nousee vähintään kolmen ryhmään, koko ryhmä poksahtaa.'), kind:'rise',seen:seen(2)},
    {title:t('Golden pearl','Kultahelmi'), colors:'YY', text:t('Free the number of friends shown in one tap, then finish the level.','Pelasta pyydetty määrä eläimiä yhdellä napautuksella ja läpäise kenttä.'), kind:'friends',seen:seen(2)},
    {title:t('Glow dive','Valosukellus'), colors:'VVRR', text:t('Tap once. Each step in the chain adds a reef light. Try again in My reef.','Napauta kerran. Jokainen ketjun vaihe tuo riutalle valon. Yritä uudelleen omalla riutalla.'),kind:'shine',seen:prizes.some(n=>n%10===5)},
    {title:t('Treasure chest','Aarrearkku'),colors:'',text:t('Open a chest every five levels. Visit My reef to see your rewards.','Avaa arkku viiden kentän välein. Palkinnot löydät omalta riutalta.'),kind:'box',seen:prizes.length>0},
    {title:t('Bomb','Pommi'),colors:'Y!B',text:t('Tap the bomb to pop nearby bubbles of any color.','Poksauta kaikki lähikuplat väristä riippumatta napauttamalla pommia.'), seen:seen(7)},
    {title:t('Ice','Jää'),colors:'bb',text:t('Match once to break the ice. Match again to pop the bubbles.','Ensimmäinen osuma rikkoo jään, toinen poksauttaa kuplat.'),kind:'twice',seen:seen(30) || /[a-z]/.test(columns.join(''))},
    {title:t('Arrows','Nuolet'),colors:'G@R',text:t('Tap the arrows to clear a row and a column.','Napauta nuolia, niin rivi ja sarake tyhjenevät.'),seen:levels.some((l,i)=>l.board.join('').includes('@') && seen(i))},
  ].filter(p=>p.seen!==false)
  const demo=pages[page]
  const orbs=Array.from(demo.colors,c=>{
    const tile=document.createElement('button')
    paintBubble(tile,c,true)
    return `<div class="${tile.className}">${tile.innerHTML}</div>`
  }).join('')
  show('manual',`<h1 id="heading">${demo.title}</h1>
    <div class="example ${demo.kind||''}" aria-hidden="true">${orbs||chestArt}
      ${demo.kind==='friends'?`<div class="exampleFriends">${fishArt}${animalArt('turtle')}</div>${pearl}`:''}
      ${demo.kind==='rise'?'':`<span class="pointer">${hand}</span>`}</div>
    <p>${demo.text}</p>
    <div class="pages">${button('prev',t('Previous tip','Edellinen ohje'),next)} ${page+1} / ${pages.length}
      ${button('more',t('Next tip','Seuraava ohje'),next)}</div>
    <button id="resume" class="primary">Back</button>`)
  $button('#prev').disabled=page===0
  $button('#more').disabled=page===pages.length-1
  get('#prev').onclick=()=>book(page-1)
  get('#more').onclick=()=>book(page+1)
  get('#resume').onclick=returnToPause
}
function openReef(selected?: number) {
  if (busy && !panel.open) return
  const total = levels.reduce((s,_,i)=>s+rating(i),0)
  const found = levels.flatMap((l,i) => storage.records[i] ? l.fish.map((_,j)=>animalAt(i,j)) : [])
  const achievements = badges(), pearls = pearlCount()
  const specials=secrets.filter(f=>achievements[f.id])
  const shoal = animals.filter(a=>found.includes(a)).map((a,i) => {
    const count = found.filter(kind=>kind===a).length
    const family = discoveries.find((d,k) => d.kind === a && storage.records[k*10+9])
    const group = a === 'goldfish' && count >= 2 ? `<span class="school">${animalArt(a).repeat(Math.min(count,3))}</span>` : animalArt(a)
    const name = family?.name ?? a
    const label = t(`${name}, ${count} rescued`,`${translate(name)}, pelastettu ${count}`)
    return `<div class="resident ${a}" style="--phase:-${i*1.41}s" role="img" aria-label="${label}" title="${label}">
      ${family?.art ?? group}</div>`
  }).join('')
  const rare = '<div id="treasures">' + treasures.map(t => {
    const locked = pearls < t.cost
    const price = `${pearl} ${t.cost - pearls} more`
    return `<div class="${locked ? 'locked' : ''}">${t.art}<span>${locked ? price : t.name}</span></div>`
  }).join('') + '</div>'
  const earned = earnedPrizes(storage.records)
  const lights = rewards.lights.reduce((s,n)=>s+n,0)
  show('aquarium', `<div class="reefPage">${button('close','Back to game',close)}
    ${button('reefAwards',t('Achievements','Saavutukset'),starfish)}
    ${coralGarden(storage.records.filter(Boolean).length)}
    ${lights ? `<div class="lights" aria-hidden="true">${reefLights(lights)}</div>` : ''}
    <div><h1 id="heading">My reef</h1>
    <div class="stats">${fishArt} ${found.length} ${starfish} ${total} ${pearl} ${pearls}</div></div>
    ${rare}
    <div id="shoal">${shoal || 'Your rescued friends will swim here.'}</div>
    <div class="reefActions">
    ${earned.length ? '<button id="habitats" class="setting">Treasures</button>' : ''}
    <button id="discoveries" class="setting">Discoveries</button>
    <button id="return" class="primary">${busy || earned.length?'Back':'Back to game'}</button></div></div>`)
  const list = get('#shoal')
  const gallery = get('#discoveries')
  const trip = get('#habitats')
  let current = selected ?? earned.at(-1)!
  function view(mode: string) {
    list.className = mode
    gallery.textContent = tr(mode==='gallery' ? 'Friends' : 'Discoveries')
    if (trip) trip.textContent = tr(mode==='tour' ? 'Friends' : 'Treasures')
    if (mode==='tour') {
      const n = current
      const index = earned.indexOf(n)
      const best = rewards.lights[Math.floor(n/10)]
      const swimmers = found.filter(a=>['goldfish','turtle','dolphin','ray','whale'].includes(a))
      list.innerHTML = `<div class="landmarkTitle" aria-live="polite"><small>Level ${n}</small> ${prizes[n/5-1]}</div>
        <div class="panorama">
          ${swimmers.slice(-4).map((a,k)=>`<div class="reefGuest" aria-hidden="true">${specials[k]?secretArt(specials[k]):animalArt(a)}</div>`).join('')}
          ${earned.length>1 ? button('previousPrize','Previous treasure',next) : ''}
          <div class="island">${prizeArt(n)}</div>
          ${earned.length>1 ? button('nextPrize','Next treasure',next) : ''}
        </div>
        <div class="tripActions">
          ${n%10===5 ? `<button id="diveAgain" class="setting">Glow dive${best?`<span>${best}/5</span>`:''}</button>` : ''}
          ${styles.includes(n) ? '<button id="wear" class="primary"></button>' : ''}
        </div>`
      if (earned.length>1) {
        for (const step of [-1,1]) get(step<0?'#previousPrize':'#nextPrize').onclick = () => {
          current = earned[(index+step+earned.length)%earned.length]
          view('tour')
          get(step<0?'#previousPrize':'#nextPrize').focus({preventScroll:true})
        }
      }
      if (n%10===5) get('#diveAgain').onclick = () => glowDive(n,() => openReef(n),true)
      if (styles.includes(n)) {
        const wear = get('#wear')
        const label = () => tr(rewards.style===n ? 'Use original' : 'Use bubbles')
        wear.textContent = label()
        wear.onclick = () => {
          rewards.style = rewards.style===n ? 0 : n
          board.dataset.style = String(rewards.style)
          if (painted) lookAtBoard()
          wear.textContent = label()
          chime([74,81])
          save()
        }
      }
    } else list.innerHTML = mode==='gallery' ? discoveries.map((d,k) => {
      const at = (k+1)*10, unlocked = storage.records[at-1]
      return `<div class="${unlocked?'earned':'locked'}">${d.art}<b>${unlocked?d.name:'Level '+at}</b></div>`
    }).join('') : shoal
    if (voyage.language==='fi') localize(list)
  }
  if (earned.length) {
    view('tour')
    trip.onclick = () => view(list.className==='tour' ? '' : 'tour')
  }
  gallery.onclick = () => view(list.className==='gallery' ? '' : 'gallery')
  get('#reefAwards').onclick=()=>awards(()=>openReef(current))
  get('#close').onclick = get('#return').onclick = () => {
    dismiss()
    if (rescued(columns,level.fish)) finish(true)
  }
}
get('#pause').onclick = pauseGame
get('#explore').onclick=()=>extras(dismiss)
get('#reef').onclick = () => openReef()
panel.oncancel = e => {
  e.preventDefault()
  panel.querySelector<HTMLButtonElement>('#close, #resume')?.click()
}
document.addEventListener('keydown', e => {
  if (hostPaused || panel.open || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
  const k = e.key.toLowerCase()
  if (k==='escape' || k==='p') pauseGame()
  if (k==='h') get('#help').click()
  if (k==='u') back()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !hostPaused) pauseGame()
  syncPlayback()
})
start(storage.level)
await host.ready()
loaded = true
reportJourney()
syncPlayback()
host.portal?.ready(sea, () => [0,1])
