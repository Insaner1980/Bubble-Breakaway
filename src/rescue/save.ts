import type { platform } from '../platform.ts'
import { lagoonLevels as levels, firstLagoonLevels } from './lagoon.ts'
import { originalLevels, previousLevels } from './levels.ts'
import { rewardsFor } from './rewards.ts'
import { stars } from './rules.ts'
import { newVoyage, readVoyage } from './voyage.ts'

const key = 'finnvek.bubbleBreakaway.rescue.lagoon1'
export const editions = { original: originalLevels, puzzle: previousLevels, rising: firstLagoonLevels, lagoon2: levels }
export const currentEdition = 'lagoon2'

export function openLagoon(host: Awaited<ReturnType<typeof platform>>) {
  // Both cloud providers use the existing player slot. Local editions keep their own keys.
  const cloud = import.meta.env.MODE === 'noengines' || import.meta.env.MODE === 'crazygames'
  const voyage = newVoyage()
  const rewards = rewardsFor([])
  const storage = {
    rewards, voyage,
    level: 0, runs: levels.map(() => [] as number[]), records: levels.map(() => 0),
    pearls: levels.map(() => false), ratings: levels.map(() => 0),
    editions: levels.map((): keyof typeof editions => currentEdition), sound: host.data.sound,
    // Preserve the old flag in serialized saves without maintaining a second volume setting.
    get music() { return voyage.music > 0 },
  }
  let continuingLagoon = 0
  let writable = true
  try {
    let saved = host.data.lagoon
    if (!cloud) {
      const raw = localStorage.getItem(key)
      saved = raw === null ? undefined : JSON.parse(raw)
    }
    if (saved === undefined) {
      if (!host.data.music) voyage.music = 0
    } else {
      restore(saved as typeof storage & {originalRuns?: boolean[]})
    }
  } catch {
    // Keep an unreadable save intact, even when writes would succeed.
    writable = false
  }

  function restore(saved: typeof storage & {originalRuns?: boolean[]}) {
    if (!saved || !Number.isInteger(saved.level) || !levels[saved.level] ||
        (saved.records != null && !Array.isArray(saved.records)) ||
        (saved.runs != null && !Array.isArray(saved.runs)) ||
        (saved.editions != null && !Array.isArray(saved.editions))) throw Error('Invalid Lagoon save')
    storage.level = saved.level
    levels.forEach((level,i) => {
      const taps = saved.runs?.[i], record = saved.records?.[i]
      const edition = saved.editions?.[i] ?? (saved.originalRuns?.[i] === false ? 'puzzle' : 'original')
      const version = edition === 'original' || edition === 'puzzle' || edition === 'rising' ? edition : currentEdition
      const layout = editions[version][i]
      // Replay unfinished games with their own boards, move limits and cascade rules.
      if (Array.isArray(taps) && taps.length) {
        storage.editions[i] = version
        storage.runs[i] = taps.slice(0,layout.limit || 20)
      }
      const prior = firstLagoonLevels[i]
      const maxScore = Math.max(originalLevels[i].limit,previousLevels[i].limit,prior.limit,level.limit) || 20
      if (Number.isInteger(record) && record >= Math.min(level.best,prior.best,previousLevels[i].best) && record <= maxScore) {
        storage.records[i] = record
        storage.pearls[i] = saved.pearls?.[i] === true
        // Completed records can retain an edition even after the replay is cleared.
        const rating = saved.ratings?.[i]
        storage.ratings[i] = [1,2,3].includes(rating) ? rating : stars(record,layout.best)
      }
    })
    storage.sound = saved.sound !== false
    Object.assign(rewards,rewardsFor(storage.records,saved.rewards))
    Object.assign(voyage,readVoyage(storage.records,storage.level,storage.runs,saved.voyage))
    if (saved.music === false) voyage.music=0
    voyage.chain = Math.max(voyage.chain,...rewards.lights)
    const count = saved.records?.length
    if ((count === 10 || count === 30) && saved.level === count-1 && storage.records[count-1])
      continuingLagoon = count
  }

  function persist(initial: boolean) {
    if (!writable) return
    if (cloud) {
      if (initial) return
      host.data.lagoon = storage
      host.save()
    } else {
      try { localStorage.setItem(key, JSON.stringify(storage)) } catch { /* Session only. */ }
    }
  }
  return {storage, continuingLagoon, persist, writable}
}
