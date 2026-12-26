import { lagoonLevels } from './lagoon.ts'
import { solver, type Level } from './rules.ts'

export type Mode = 'journey' | 'daily' | 'endless'
export const today = () => Math.floor(Date.now()/86400000)
export const medals = [
  ['first-rescue','First Rescue','First friend saved','Ensipelastus','Pelasta yksi eläin'],
  ['bubble-master','Bubble Master','Pop 1,000 bubbles','Kuplamestari','Poksauta 1 000 kuplaa'],
  ['chain-reaction','Chain Reaction','Start a 5-step chain','Ketjureaktio','Tee viiden poksahduksen ketju'],
  ['perfect-ten','Perfect Ten','Get 3 stars in 10 levels','Täydellinen kymppi','Saa 3 tähteä 10 kentässä'],
  ['ocean-guardian','Ocean Guardian','Rescue 500 friends','Meren suojelija','Pelasta 500 eläintä'],
  ['lagoon-complete','Legend of the Deep','Clear all 100 levels','Syvyyksien legenda','Läpäise kaikki 100 kenttää'],
]

export function newVoyage() {
  return {
    mode:'journey' as Mode, language:'en' as 'fi'|'en', reduced:false,
    music:75, effects:80, popped:0, rescued:0, chain:0, lastGift:0, shells:[0,0,0,0,0,0,0],
    daily:{day:0,run:[] as number[],best:0}, endless:{wins:0,run:[] as number[]},
    unlocked:[] as number[],
  }
}
type Voyage = ReturnType<typeof newVoyage>
const count = (n: unknown) => typeof n==='number' && Number.isSafeInteger(n) && n>0 ? n : 0
const run = (ids?: number[]) => Array.isArray(ids) ? ids.slice(0,20) : []

export function refreshDaily(v: Voyage, day = today()) {
  // A saved run must be replayed against the board on which it began.
  if (v.daily.day !== day && !v.daily.run.length) v.daily = {day, best:0, run:[]}
}

export function readVoyage(records: number[], level: number, runs: number[][], saved?: Partial<Voyage>) {
  const v = newVoyage()
  v.reduced = saved?.reduced===true
  if (saved?.language==='fi') v.language='fi'
  for (const key of ['music','effects'] as const) {
    const volume = saved?.[key]
    if (volume!==undefined && count(volume)===volume && volume<=100) v[key]=volume
  }
  v.popped = count(saved?.popped)
  v.rescued = Math.max(count(saved?.rescued),records.reduce((n,r,i)=>n+(r?lagoonLevels[i].fish.length:0),0))
  v.chain = count(saved?.chain)
  v.lastGift = count(saved?.lastGift)
  v.shells = v.shells.map((_,i)=>count(saved?.shells?.[i]))
  v.daily = {day:count(saved?.daily?.day),run:run(saved?.daily?.run),best:count(saved?.daily?.best)}
  v.endless = {wins:count(saved?.endless?.wins),run:run(saved?.endless?.run)}
  if (saved?.mode==='daily' && v.daily.day) {
    v.mode='daily'
    refreshDaily(v)
  }
  if (saved?.mode==='endless' && records.every(Boolean)) v.mode='endless'
  // Keep old out-of-order saves selectable even after visiting a different island.
  v.unlocked = records.flatMap((_,i)=> i===level || runs[i]?.length ||
    (Array.isArray(saved?.unlocked) && saved.unlocked.includes(i)) ? [i] : [])
  return v
}
export function available(i: number, records: number[], v: Voyage) {
  return i>=0 && i<records.length && (i===0 || !!records[i-1] || !!records[i] || v.unlocked.includes(i))
}
export function earned(v: Voyage, ratings: number[]) {
  return [v.rescued>0,v.popped>=1000,v.chain>=5,ratings.filter(r=>r===3).length>=10,
    v.rescued>=500,ratings.length===100 && ratings.every(Boolean)]
}
export function claimShell(v: Voyage, day: number) {
  if (v.lastGift>=day) return -1
  v.lastGift=day
  const index = (day*3+Math.floor(day/11))%7
  v.shells[index]++
  return index
}

// Each pair of columns rises together. A legal pair always remains until the column is empty.
export function extraLevel(mode:'daily'|'endless', id: number): Level {
  let seed = (id+1) ^ (mode==='daily' ? 0x7c49d2 : 0x3e27b1)
  const random = (length:number) => {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0
    return Math.floor(seed*length/4294967296)
  }
  const hard = mode==='endless'
  const height = hard ? 5 : 4+random(2)
  const fish = [random(2),2+random(2),4+random(2)]
  for (let attempt=0;;attempt++) {
    const board = Array.from({length:3},() => {
      let col=''
      for (let y=0;y<height;y++) {
        const c = 'RBYVG'[random(hard?5:4)]
        col += hard && y===2 && random(3)===0 ? c.toLowerCase() : c
      }
      return col
    }).flatMap(col=>[col,col])
    const best = solver(fish)(board).min
    if (attempt<5 && (best<(hard?4:3) || best>8)) continue
    return {board,fish,best,giants:false,limit:best+(hard && id>=10?1:2)}
  }
}
