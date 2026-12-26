// Columns are written from the surface down. Lowercase colors are encased in ice.
export type Board = string[]
export type Level = { board: Board; fish: number[]; limit: number; best: number; giants: boolean }
export type Group = number[]
export type Wave = { pop: Group; after: Board; changed: number[] }

export function cell(board: Board, id: number) {
  return board[id % board.length][Math.floor(id / board.length)]
}
function neighbors(id: number, width: number) {
  const x = id % width, list = [id-width, id+width]
  if (x) list.push(id-1)
  if (x+1 < width) list.push(id+1)
  return list
}

// A rainbow can belong to adjacent groups of different colors. Tap the color to choose.
export function groups(board: Board) {
  const width = board.length
  const seen = new Set<number>()
  const result: Group[] = []
  board.forEach((column, x) => {
    for (let y = 0; y < column.length; y++) {
      const first = y * width + x
      const color = column[y].toUpperCase()
      if (seen.has(first) || color === '*' || color === '#') continue
      const group = [first]
      result.push(group)
      seen.add(first)
      if (color === '!' || color === '@') continue
      for (const id of group) {
        for (const other of neighbors(id,width)) {
          if (other < 0 || seen.has(other)) continue
          const c = cell(board,other)
          if (c === '*') {
            if (!group.includes(other)) group.push(other)
          } else if (c?.toUpperCase() === color) {
            seen.add(other)
            group.push(other)
          }
        }
      }
    }
  })
  return result
}

export const moves = (board: Board) => groups(board).filter(g =>
  g.length > 1 || ['!','@'].includes(cell(board,g[0])))

export function play(board: Board, group: Group, giants = false, legacy = false) {
  const waves: Wave[] = []
  const width = board.length
  let hit = group
  if (hit.length < 2 && (!hit.length || !['!', '@'].includes(cell(board,hit[0])))) return waves
  while (hit.length) {
    const targets = new Set(hit)
    const giant = giants && !waves.length && hit.length >= 7 ? hit[0] : -1
    // A blast can set off another power. Each tile is hit at most once per wave.
    for (const id of targets) {
      const c = cell(board,id), x = id%width, y = Math.floor(id/width)
      if (c === '#') continue
      if (c === '!' || c === '@') {
        board.forEach((col,a) => {
          for (let b=0;b<col.length;b++)
            if (c === '!' ? Math.abs(x-a)<=1 && Math.abs(y-b)<=1 : x===a || y===b) targets.add(b*width+a)
        })
      }
      for (const n of neighbors(id,width)) if (n>=0 && cell(board,n)==='#') targets.add(n)
    }
    const pop: Group = [], changed: number[] = [], origin: number[] = []
    const after = board.map((column, x) => {
      let next = ''
      for (let y = 0; y < column.length; y++) {
        const id = y * width + x
        let c = column[y]
        if (targets.has(id)) {
          if (id === giant) c = '@'
          else if (c !== c.toUpperCase()) c = c.toUpperCase()
          else { pop.push(id); continue }
          changed.push(id)
        }
        origin[next.length * width + x] = id
        next += c
      }
      return next
    })
    waves.push({ pop, after, changed })
    // A group of three or more chains as soon as any of its bubbles rises.
    // Unfinished older games used to require a new connection instead.
    const before = legacy ? groups(board) : null
    hit = groups(after).filter(g => g.length >= 3 && (before
      ? !before.some(old => g.every(id => old.includes(origin[id])))
      : g.some(id => origin[id] !== id))).flat()
    board = after
  }
  return waves
}

export const rescued = (board: Board, fish: number[]) => fish.every(x => !board[x])
// All waves caused by the same tap count as one rescue.
export const freed = (before: Board, after: Board, fish: number[]) => fish.filter(x => before[x] && !after[x])
export const stars = (taps: number, best: number) => taps === best ? 3 : taps === best + 1 ? 2 : 1

export function solver(fish: number[], giants = false, legacy = false) {
  const cache = new Map<string, { min: number; max: number; hint: Group }>()
  function solve(board: Board, together = 0) {
    const key = together + ':' + board.join('/')
    const saved = cache.get(key)
    if (saved) return saved
    if (together && fish.filter(x => board[x]).length < together)
      return { min: Infinity, max: Infinity, hint: [] }
    if (rescued(board, fish)) return { min: 0, max: 0, hint: [] }
    let min = Infinity, max = 0, hint: Group = []
    for (const group of moves(board)) {
      const waves = play(board, group, giants, legacy)
      const after = waves.at(-1)!.after
      const pending = together && freed(board,after,fish).length < together ? together : 0
      const next = solve(after,pending)
      if (next.min + 1 < min) {
        min = next.min + 1
        hint = group
      }
      max = Math.max(max, next.max + 1)
    }
    const result = { min, max: max || Infinity, hint }
    cache.set(key, result)
    return result
  }
  return solve
}

export function chooseHint(solve: ReturnType<typeof solver>, columns: Board, goal: number, left: number) {
  const best = solve(columns, goal)
  const {min, hint} = goal && best.min > left ? solve(columns) : best
  return {min, hint}
}
