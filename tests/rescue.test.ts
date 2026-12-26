import { expect, test } from 'vitest'
import { cell, chooseHint, freed, groups, moves, play, rescued, solver, stars } from '../src/rescue/rules.ts'
import { originalLevels, previousLevels } from '../src/rescue/levels.ts'
import { firstLagoonLevels, lagoonLevels } from '../src/rescue/lagoon.ts'
import { dives, earnedPrizes, prizes, rewardsFor } from '../src/rescue/rewards.ts'
import { available, claimShell, earned, extraLevel, newVoyage, readVoyage, refreshDaily, today } from '../src/rescue/voyage.ts'

test('new players follow the route, old unfinished and out-of-order levels remain accessible', () => {
  const records = lagoonLevels.map(()=>0)
  const runs = lagoonLevels.map(()=>[] as number[])
  const start = readVoyage(records,0,runs)
  expect(records.filter((_,i)=>available(i,records,start))).toHaveLength(1)
  records[0]=1
  records[24]=5
  runs[47]=[0]
  const v=readVoyage(records,36,runs,{mode:'endless'})
  expect(v.mode).toBe('journey')
  expect([1,24,25,36,47,99].map(i=>available(i,records,v))).toEqual([true,true,true,true,true,false])
  expect(available(36,records,readVoyage(records,0,runs,v))).toBe(true)
})

test('daily treasure can only be collected once per UTC day, including after reload', () => {
  const v=newVoyage()
  expect(claimShell(v,20000)).toBeGreaterThanOrEqual(0)
  const reloaded=readVoyage([0],0,[[]],v)
  expect(claimShell(reloaded,20000)).toBe(-1)
  expect(claimShell(reloaded,19999)).toBe(-1)
  expect(claimShell(reloaded,20001)).toBeGreaterThanOrEqual(0)
  expect(reloaded.shells.reduce((a,b)=>a+b)).toBe(2)
})

test('daily rollover keeps unfinished runs but replaces a completed or empty day', () => {
  const saved = newVoyage()
  saved.mode = 'daily'
  saved.daily = {day:today()-1, best:4, run:[0]}
  const restored = readVoyage([0],0,[[]],saved)
  expect(restored.daily).toEqual(saved.daily)
  restored.daily.run = []
  refreshDaily(restored)
  expect(restored.daily).toEqual({day:today(),best:0,run:[]})
  saved.daily.run = []
  expect(readVoyage([0],0,[[]],saved).daily).toEqual(restored.daily)
})

test('hint prefers the pearl but falls back when the bonus is impossible', () => {
  const {board,fish,bonus,limit} = lagoonLevels[4]
  const solve = solver(fish)
  expect(solve(board,bonus)).toMatchObject(chooseHint(solve,board,bonus,limit))
  expect(solve(board)).toMatchObject(chooseHint(solve,board,fish.length+1,limit))
})

test('daily and endless puzzles are deterministic and solvable within their budgets', () => {
  for (const mode of ['daily','endless'] as const) {
    const shapes = new Set<string>()
    for (const id of [1,11,20543,20544]) {
      const puzzle = extraLevel(mode,id)
      expect(extraLevel(mode,id)).toEqual(puzzle)
      const solved = solver(puzzle.fish)(puzzle.board)
      expect(solved.min).toBe(puzzle.best)
      expect(solved.min).toBeLessThan(puzzle.limit)
      expect(Number.isFinite(solved.max)).toBe(true)
      shapes.add(puzzle.board.join())
    }
    expect(shapes.size).toBe(4)
  }
})

test('medals depend on earned progress and survive separate challenge saves',()=>{
  const v=newVoyage()
  const ratings=lagoonLevels.map(()=>0)
  expect(earned(v,ratings)).toEqual(Array(6).fill(false))
  v.rescued=500
  v.popped=1000
  v.chain=5
  v.mode='endless'
  v.endless={wins:14,run:[0,1]}
  v.daily={day:20000,best:3,run:[7]}
  ratings.fill(3)
  const after = readVoyage(lagoonLevels.map(l=>l.best),99,[],v)
  expect(earned(after,ratings)).toEqual(Array(6).fill(true))
  expect(after.daily).toEqual(v.daily)
  expect(after.endless).toEqual(v.endless)
  expect(after.mode).toBe('endless')
})

test('every glow dive accepts every tap and offers all five chain rewards', () => {
  expect(dives.length * 10).toBe(lagoonLevels.length)
  for (const board of dives) {
    const taps = moves(board)
    expect(taps.flat().sort((a,b) => a-b)).toEqual(Array.from({length:36},(_,i) => i))
    expect(new Set(taps.map(g => play(board,g).length))).toEqual(new Set([1,2,3,4,5]))
  }
})

test('older scores grant all earned chests without blocking the next level', () => {
  const records = lagoonLevels.map((l,i) => i < 25 ? l.best : 0)
  expect(prizes.length * 5).toBe(lagoonLevels.length)
  expect(earnedPrizes(records)).toEqual([5,10,15,20,25])
  expect(rewardsFor(records)).toEqual({chest:0,style:0,lights:Array(10).fill(0)})
  const prior = {chest:25,style:5,lights:[3,0,5,0,0,0,0,0,0,0]}
  expect(rewardsFor(records,prior)).toEqual(prior)
  expect(rewardsFor(records,{chest:35,style:35,lights:[6,-1,1.2,5]})).toEqual(rewardsFor(records))
})

test('only touching sides count, and a single bubble cannot start a turn', () => {
  const b = ['RY', 'YR']
  expect(groups(b).map(g => g.length)).toEqual([1, 1, 1, 1])
  expect(play(b, [0])).toEqual([])
})

test('removing the yellow pair joins two reds and starts a chain', () => {
  const board = ['RB', 'RB', 'YR', 'YR']
  const result = play(board, [2, 3])
  expect(result.map(w => w.after)).toEqual([['RB', 'RB', 'R', 'R'], ['B', 'B', '', '']])
  expect(board).toEqual(['RB', 'RB', 'YR', 'YR'])
  expect(solver([0, 3])(board)).toMatchObject({ min: 2, max: 4 })
  expect([2, 3, 4].map(taps => stars(taps, 2))).toEqual([3, 2, 1])
})

test('rising triples and larger groups chain, but pairs and stationary groups wait for a tap', () => {
  const board = ['YR', 'YR', 'YR', 'YB', 'YB', 'VVV']
  const steps = play(board, [0,1,2,3,4])
  expect(steps.map(w => w.after)).toEqual([
    ['R','R','R','B','B','VVV'],
    ['','','','B','B','VVV'],
  ])
  expect(play(['YR','YR','YR','YR'], [0,1,2,3]).at(-1)!.after).toEqual(['','','',''])
  expect(play(['Yrr','Yrr'], [0,1]).at(-1)!.after).toEqual(['RR','RR'])
})

test('level 27 chains from purple down to one pink pair and keeps the old replay intact', () => {
  const {board,fish} = previousLevels[26]
  const purple = moves(board).find(g => cell(board,g[0]) === 'V')!
  const waves = play(board,purple)
  expect(waves.map(w => w.pop.length)).toEqual([2,15,12,5])
  expect(waves.at(-1)!.after).toEqual(['','','R','R','',''])
  expect(solver(fish)(board)).toMatchObject({ min: 2, hint: purple })
  expect(play(board,purple,false,true)).toHaveLength(2)
  expect(solver(fish,false,true)(board).min).toBe(4)
})

test('a possible win is insufficient if another move strands a fish', () => {
  const result = solver([0])(['R', 'YR', 'YR'])
  expect(result.min).toBe(1)
  expect(result.max).toBe(Infinity)
})

test('one tap can free four across several waves, but two taps cannot be added together', () => {
  const {board,fish} = previousLevels[26]
  const solve = solver(fish)
  const pink = [32,33], purple = [12,13]
  expect(solve(board).hint).toEqual(purple)
  expect(solve(board,4).hint).toEqual(pink)
  const split = play(board,purple).at(-1)!.after
  expect(freed(board,split,fish)).toHaveLength(3)
  expect(solve(split,4).min).toBe(Infinity)
  const ready = play(board,pink).at(-1)!.after
  const waves = play(ready,purple)
  expect(waves.length).toBeGreaterThan(1)
  expect(freed(ready,waves.at(-1)!.after,fish)).toEqual(fish)
})

test.each(lagoonLevels.map((l,i) => [i+1, l] as const))('Lagoon %i allows any first two moves and a three-star pearl', (n,l) => {
  const solve = solver(l.fish)
  expect(solve(l.board).max).toBeLessThan(Infinity)
  expect(solve(l.board).min).toBe(l.best)
  expect(solve(l.board,l.bonus).min).toBe(l.best)
  if (n <= 3) return expect(l.limit).toBe(0)
  expect(l.limit).toBeGreaterThan(l.best)
  for (const first of moves(l.board)) {
    const after = play(l.board,first).at(-1)!.after
    if (rescued(after,l.fish)) continue
    for (const second of moves(after)) {
      const next = play(after,second).at(-1)!.after
      expect(solve(next).min + 2).toBeLessThanOrEqual(l.limit)
    }
  }
})

test('Lagoon rewards planning over always picking the biggest group, even with ties', () => {
  for (const n of [5,6,9,10,12,15,18,21,24,27]) {
    const {board,fish,limit} = lagoonLevels[n-1]
    function greedyWin(b: string[], left: number): boolean {
      if (rescued(b,fish)) return true
      if (!left) return false
      const groups = moves(b)
      const size = Math.max(...groups.map(g => g.length))
      return groups.some(g => g.length === size && greedyWin(play(b,g).at(-1)!.after,left-1))
    }
    expect(greedyWin(board,limit)).toBe(false)
  }
})

test('Lagoon has 100 distinct boards', () => {
  expect(lagoonLevels).toHaveLength(100)
  expect(new Set(lagoonLevels.map(l=>l.board.join('/'))).size).toBe(100)
  // Saved reef counts and pearl targets must also work for earlier runs.
  lagoonLevels.forEach((level,i) => {
    expect(level.fish.length).toBe(firstLagoonLevels[i].fish.length)
    expect(level.bonus).toBe(firstLagoonLevels[i].bonus)
  })
})

test('Lagoon 26 gives room for the obvious opening and keeps the original three-tap rescue', () => {
  const level = lagoonLevels[25]
  expect(level.board.join('').length).toBeLessThanOrEqual(lagoonLevels[24].board.join('').length)
  expect(level.limit).toBeGreaterThanOrEqual(lagoonLevels[24].limit-1)
  const groups = moves(level.board)
  const biggest = Math.max(...groups.map(g=>g.length))
  const solve = solver(level.fish)
  for (const g of groups.filter(g=>g.length===biggest))
    expect(solve(play(level.board,g).at(-1)!.after).min + 1).toBeLessThan(level.limit)
  const old = firstLagoonLevels[25]
  let board = old.board
  for (const id of [0,14,14]) board = play(board,moves(board).find(g=>g.includes(id))!).at(-1)!.after
  expect(rescued(board,old.fish)).toBe(true)
})

test('Lagoon 11–100 gradually rewards planning, with a breather every five levels', () => {
  // Compare uniform choices with a preference for large groups: a group twice
  // as large gets four times the weight. Neither strategy uses the hints.
  const rates = lagoonLevels.slice(10).map(({board,fish,limit}) => {
    type Rates = { uniform: number; large: number }
    const cache = new Map<string,Rates>()
    function chance(b: string[], left: number): Rates {
      if (rescued(b,fish)) return {uniform:1,large:1}
      if (!left) return {uniform:0,large:0}
      const key = left + ':' + b.join('/')
      const known = cache.get(key)
      if (known !== undefined) return known
      const options = moves(b)
      let uniform = 0, large = 0, weights = 0
      for (const g of options) {
        const next = chance(play(b,g).at(-1)!.after,left-1)
        const weight = g.length ** 2
        uniform += next.uniform
        large += next.large * weight
        weights += weight
      }
      const rate = {uniform:uniform/options.length,large:large/weights}
      cache.set(key,rate)
      return rate
    }
    return chance(board,limit)
  })
  expect(rates).toHaveLength(90)
  for (let i=1;i<rates.length;i++) {
    expect(Math.abs(rates[i].uniform - rates[i-1].uniform)).toBeLessThan(.10)
    if (i%5 === 0) expect(rates[i].uniform).toBeGreaterThan(rates[i-1].uniform)
    if (i>=5) expect(rates[i].uniform).toBeLessThan(rates[i-5].uniform)
    if (i>=10) expect(rates[i-1].large - rates[i].large, 'Level '+(i+11)).toBeLessThan(.14)
  }
}, 60000)

test('rainbows connect either adjacent color, and shells open from neighboring pops', () => {
  const b = ['R','*','B','#']
  expect(moves(b)).toEqual([[0,1],[2,1]])
  expect(play(b,[2,1])[0].after).toEqual(['R','','',''])
  expect(play(b,[0,1])[0].after).toEqual(['','','B','#'])
})

test('an ice layer, a bomb and a giant each resolve as one move', () => {
  const thaw = play(['r','r'],[0,1])
  expect(thaw[0].after).toEqual(['R','R'])
  expect(play(thaw[0].after,[0,1])[0].after).toEqual(['',''])
  expect(play(['RR','!Y','BB','VV'],[1])[0].after).toEqual(['','','','VV'])
  const giant = play(['RRRR','RRR','BB'],[0,1,3,4,6,7,9],true)[0].after
  expect(giant).toEqual(['@','','BB'])
  expect(play(giant,[0])[0].after).toEqual(['','','B'])
})

test('the first four-animal rescue allows every route and teaches a purple-to-yellow combo', () => {
  const {board, fish, limit} = previousLevels[15]
  expect(solver(fish)(board).max).toBeLessThanOrEqual(limit)
  const purple = moves(board).find(g => cell(board,g[0]) === 'V')!
  const chain = play(board,purple)
  expect(chain).toHaveLength(2)
  expect(chain[1].after).toEqual(['B','B','','','RB','RB'])
})

test('legacy puzzles preserve the original star targets and rescue counts', () => {
  expect(previousLevels).toHaveLength(100)
  previousLevels.forEach((level,i) => {
    expect(level.best).toBe(originalLevels[i].best)
    expect(level.fish).toHaveLength(originalLevels[i].fish.length)
  })
})
