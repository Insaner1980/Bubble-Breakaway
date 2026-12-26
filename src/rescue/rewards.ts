// Each pair of identical columns guarantees that every bubble starts a legal move.
export const dives = [
  ['BRBBRY', 'YBBYRY', 'RYBYBY'],
  ['BRRBBR', 'RYYRBR', 'YYYYRB'],
  ['RYYBBR', 'RBRRBY', 'RYYRBY'],
  ['RYBYRY', 'YBBBRV', 'YYBBYB'],
  ['BBBYYY', 'YYRYBV', 'RVVYBB'],
  ['RYYBYY', 'BBVVRR', 'RRRBBV'],
  ['YRRVVB', 'VVBVBR', 'YBBBBR'],
  ['VBBVGG', 'YBBVBY', 'VVGGRY'],
  ['BRRGGR', 'YGGRYR', 'RRRRYR'],
  ['GVRRYG', 'RGVYYY', 'GGGGBG'],
].map(cols => cols.flatMap(col => [col,col]))

export const prizes = [
  'Starlight bubbles', 'Turtle nest', 'Whale shark', 'Glowing shell',
  'Sunset coral', 'Seahorse garden', 'Moonlight bubbles', 'Pirate ship',
  'King crab', 'Secret cave', 'Ice coral', 'Giant pearl oyster',
  'Sunburst bubbles', 'Dolphin family', 'Amethyst ray', 'Undersea volcano',
  'Star coral', 'Jellyfish forest', 'Golden octopus', 'Sea dragon kingdom',
]
export const styles = [5,35,65]
export const earnedPrizes = (records: number[]) =>
  prizes.map((_,k) => (k+1)*5).filter(n => records[n-1])

export function rewardsFor(records: number[], saved?: {lights?: number[], style?: number, chest?: number}) {
  const earned = earnedPrizes(records)
  const lights = dives.map((_,k) => {
    const best = saved?.lights?.[k] ?? 0
    return earned.includes(k*10+5) && Number.isInteger(best) && best > 0 && best <= 5 ? best : 0
  })
  const style = saved?.style ?? 0, chest = saved?.chest ?? 0
  // Old saves already own all their scenery. Only an interrupted reveal needs a chest.
  return { lights, style: styles.includes(style) && earned.includes(style) ? style : 0,
    chest: earned.includes(chest) ? chest : 0 }
}
