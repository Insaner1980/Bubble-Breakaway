import { animalArt } from './animals.ts'
import { starfish } from '../ui.ts'

// Each group swims together on the journey screen and in the player's reef.
const whale = animalArt('whale')
const turtle = animalArt('turtle')
const crown = `<svg class="crown" viewBox="0 0 42 25" aria-hidden="true">
  <path d="M3 4 14 12 21 2 28 12 39 4 35 22H7Z" fill="url(#honey)" stroke="#fff094" stroke-width="2"/>
  <path d="M21 10 25 15 21 20 17 15Z" fill="#ff4387"/></svg>`

// Pearl rewards live in the reef and never replace the animals on a puzzle.
const eye = (x: number,y: number) => `<g transform="translate(${x} ${y})"><g class="eye">
  <ellipse rx="6.3" ry="7.5" fill="#fff"/><ellipse rx="5" ry="6.4" fill="url(#iris)"/>
  <circle cx="-1" cy="-2" r="2" fill="#fff"/><circle cx="2" cy="2" r=".9" fill="#acefff"/></g></g>`
const smile = '<path d="M43 43q5 7 10 0" fill="none" stroke="#572451" stroke-linecap="round" stroke-width="2"/>'
const icon = (art: string) => `<svg viewBox="0 0 96 80" aria-hidden="true">${art}</svg>`
const rare = (art: string) => `<span class="rare">${art}</span>`
const oyster = icon(`
  <path d="M17 53Q-2 32 14 26Q8 10 29 13Q36 1 48 10Q63 0 70 14Q89 10 83 28Q99 36 78 54Z" fill="url(#berry)" stroke="#ffd9f7" stroke-width="2"/>
  <path d="M24 24 48 55 42 17M71 25 48 55 59 19" fill="none" stroke="#fff4ff" opacity=".58" stroke-width="3"/>
  <ellipse cx="48" cy="55" rx="38" ry="15" fill="#613baf"/>
  <circle cx="48" cy="41" r="22" fill="url(#cream)" stroke="white" stroke-width="2"/>
  <g transform="translate(12 10) scale(.75)">${eye(35,38)}${eye(61,38)}${smile}</g>
  <path d="M9 51Q48 71 87 51Q85 72 64 69Q48 81 30 69Q11 72 9 51Z" fill="url(#indigo)" stroke="#ffdefe" stroke-width="2"/>`)
const dragon = icon(`
  <path class="fin" d="M39 54Q13 50 7 11Q16 20 24 16L26 26 38 22 36 35 50 34Z" fill="url(#honey)" stroke="#ffef8a" stroke-width="2"/>
  <path class="tail" d="M62 43C78 78 16 89 9 58C4 35 32 38 27 52Q20 46 19 54C22 66 51 62 44 43" fill="url(#mint)" stroke="#65ffe4" stroke-width="2"/>
  <path d="M46 51Q48 65 29 65Q61 71 61 47Z" fill="url(#cream)"/>
  <path d="M51 25 39 5 54 13 61 3 65 18 80 7 77 25" fill="url(#honey)" stroke="#fff7b5" stroke-width="2"/>
  <path d="M40 43Q29 36 35 19L46 25C55 10 78 16 79 32L92 34Q96 51 70 49Q52 59 40 43" fill="url(#mint)" stroke="#bdfff7" stroke-width="2"/>
  ${eye(65,32)}<path d="M73 40Q79 47 89 40" fill="none" stroke="#203267" stroke-width="2"/>
  <path d="M53 37Q37 33 32 26Q26 47 47 46Z" fill="url(#aqua)"/>
  <path d="M58 19 61 24 58 28 55 24Z" fill="#fff5a9"/>`)
export const discoveries = [
  { name: 'Whale family', kind: 'whale', art: `<span class="pod">${whale}${whale}</span>` },
  { name: 'Turtle hatchlings', kind: 'turtle', art: `<span class="hatchlings">${turtle}${turtle}${turtle}</span>` },
  { name: 'Golden seahorse', kind: 'seahorse', art: `<span class="royal">${animalArt('seahorse')}${crown}</span>` },
  { name: 'Glow ray', kind: 'ray', art: rare(animalArt('ray').replaceAll('#4a8afa','#00d6cf').replaceAll('#6ecaff','#79ffec')) },
  { name: 'Amethyst octopus', kind: 'octopus', art: rare(animalArt('octopus').replace('#rose','#indigo').replace('#ae2e61','#6547bc')) },
  { name: 'Pearl oyster', kind: 'oyster', art: rare(oyster) },
  { name: 'White dolphin', kind: 'dolphin', art: rare(animalArt('dolphin').replaceAll('url(#aqua)','#fffefa').replace('#2756bd','#8cd8ff')) },
  { name: 'Fire starfish', kind: 'starfish', art: rare(starfish.replace('#ffce28','url(#tangerine)')) },
  { name: 'Star jellyfish', kind: 'jelly', art: rare(animalArt('jelly').replace('#berry','#indigo')
    .replace('</svg>','<path fill="#fffaa5" d="m48 9 2 5 6 1-5 3 1 6-4-3-5 3 1-6-4-3 6-1Z"/></svg>')) },
  { name: 'Legendary sea dragon', kind: 'dragon', art: rare(dragon) },
]
const gills = `<g class="fin" stroke="#ff73a1" stroke-width="6" stroke-linecap="round">
  <path d="M23 35 9 15M21 39 5 34M21 43 9 52"/></g>`

// The first ten corals grow more branches as the next two areas are cleared.
export function coralGarden(count: number) {
  const places = [18,87,25,76,4,96,33,66,42,55]
  const stems = 'M55 124Q48 81 63 55T57 13M54 84Q20 78 22 42M56 103Q96 88 93 47M62 60Q40 52 41 30M80 89Q83 68 77 63M67 40Q85 38 86 21M29 68Q30 56 10 54'
  return places.slice(0,count).map((x,i) => {
    const color = ['rose','honey','berry','mint','aqua'][i%5]
    const fan = count > i+10 ? '<path d="M49 103Q33 74 9 86M69 91Q98 95 102 73M54 79Q69 62 68 45"/>' : ''
    const buds = count > i+20 ? '<path stroke="#fff79c" stroke-width="7" d="M9 85v-4M102 73v-5M68 45v-5M22 42v-4M86 20v-4"/>' : ''
    return `<svg aria-hidden="true" class="coral" viewBox="0 0 110 125"
      style="left:${x}%;height:min(${[14,16,10,10,17,18,8,7,5,6][i]}%,17vw);animation-delay:-${i*.7}s">
      <g fill="none" stroke-linecap="round">
        <path stroke="#08254e" stroke-width="17" opacity=".42" d="${stems}"/>
        <path stroke="url(#${color})" stroke-width="13" d="${stems}"/>
        <g stroke="url(#${color})" stroke-width="9">${fan}${buds}</g>
        <path stroke="#fffbe0" stroke-width="3" opacity=".58" d="M54 12Q61 24 61 30M38 31Q37 44 43 48M84 21L81 28M19 43L20 49M90 47L89 56"/>
      </g></svg>`
  }).join('')
}

export const treasures = [
  { cost: 1, name: 'Axolotl', art: icon(`
    <path class="tail" d="M43 59Q63 73 87 52Q84 81 46 72Z" fill="url(#rose)"/>
    ${gills}<g transform="translate(96) scale(-1 1)">${gills}</g>
    <g fill="#ffcce1" stroke="#e874a6" stroke-width="1.5">
      <ellipse cx="48" cy="59" rx="17" ry="14"/>
      <path class="fin" d="M33 53Q17 56 24 65L36 61M62 53Q78 56 72 65L60 61"/>
      <ellipse cx="48" cy="36" rx="31" ry="23"/></g>
    <path d="M30 23Q36 18 44 18" fill="none" stroke="white" stroke-width="3" stroke-linecap="round"/>
    ${eye(33,36)}${eye(63,36)}${smile}
    <ellipse cx="26" cy="44" rx="5" ry="3" fill="#ff91a9"/><ellipse cx="70" cy="44" rx="5" ry="3" fill="#ff91a9"/>`) },
  { cost: 4, name: 'Narwhal', art: icon(`
    <path class="tail" fill="url(#indigo)" d="M25 51Q4 54 3 35L14 38L17 23Q29 28 25 51"/>
    <path d="M64 29 89 2 76 37Z" fill="url(#honey)" stroke="#ffda73" stroke-width="1.6"/>
    <path d="m75 18 6 3m-13 3 9 5" stroke="#fffacc" stroke-width="3"/>
    <path d="M14 43Q24 52 38 32C59 5 93 24 89 49C86 74 31 81 14 43" fill="url(#indigo)"/>
    <path d="M24 55Q54 69 84 46Q92 42 88 54Q64 85 24 55" fill="#d3fbff"/>
    <path class="fin" d="M54 54Q49 73 30 65Q39 58 39 50" fill="url(#aqua)"/>
    ${eye(67,41)}<path d="M72 51q8 6 13-3" stroke="#28193a" stroke-linecap="round" stroke-width="2" fill="none"/>
    <path d="M49 29Q56 24 62 25" stroke="white" stroke-linecap="round" stroke-width="3" fill="none"/>`) },
  { cost: 8, name: 'Sea bunny', art: icon(`
    <path d="M32 57Q45 73 83 52L92 44Q98 67 72 71H36Z" fill="url(#berry)"/>
    <path class="fin" d="M30 31Q6 0 25 4Q38 3 40 29M56 29Q60 -5 72 5Q83 14 64 34" fill="url(#indigo)"/>
    <path d="M11 53C15 9 76 7 79 53Q91 62 72 67Q56 73 47 67Q38 76 22 68Q2 68 11 53" fill="#fff7fc" stroke="#bb9dff" stroke-width="2"/>
    <g fill="#b897ff"><circle cx="39" cy="27" r="3"/><circle cx="50" cy="24" r="2.4"/><circle cx="56" cy="29" r="2"/></g>
    <g transform="translate(-2 6)">${eye(33,36)}${eye(63,36)}${smile}</g>`) },
]
