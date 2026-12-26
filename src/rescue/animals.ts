import { creature } from '../reef.ts'
import { fishArt } from './art.ts'

export const animals = ['goldfish','puffer','turtle','octopus','jelly','dolphin','crab','ray','seahorse','whale'] as const

const eye = (x: number,y: number) => `<g transform="translate(${x} ${y})"><g class="eye">
  <ellipse rx="7.6" ry="8.7" fill="#fffffa"/><ellipse cx="1" cy="-.5" rx="6.1" ry="7.2" fill="url(#iris)"/>
  <circle cx="1" cy="-1.5" r="5.3" fill="#161036"/><circle cx="-1" cy="-4" r="2.35" fill="white"/>
  <circle cx="3" cy="1" r=".92" fill="white"/></g></g>`
const face = (y:number) => `<g transform="translate(0 ${y})">
  ${eye(33,0)}${eye(63,0)}
  <ellipse cx="26" cy="8" rx="7" ry="4" fill="url(#cheek)"/>
  <ellipse cx="70" cy="8" rx="7" ry="4" fill="url(#cheek)"/>
  <path d="M42 5Q48 9 54 5Q48 19 42 5" fill="#68214a"/><path d="M45 10q3 -3 6 0q-3 3-6 0" fill="#ff91a2"/></g>`
const shine = '<path d="M30 22Q36 14 46 15" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".65"/>'
export const pigments = `<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs>${[
  ['rose','#ffdbb0','#ff6b85','#c9286c'],['aqua','#99fbff','#34bfff','#3546c2'],
  ['honey','#fff9ab','#ffcd37','#ed7414'],['mint','#f3ffb2','#5aec8f','#08947f'],
  ['berry','#ffddd5','#fc8ad9','#9440cb'],['indigo','#c4faff','#7f8fff','#513bc0'],
].map(([id,a,b,c])=>`<radialGradient id="${id}" cx=".4" cy=".2" r=".85">
  <stop stop-color="${a}"/><stop offset=".54" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`).join('')}</defs></svg>`

const art = {
  octopus: `<g fill="url(#rose)" stroke="#ae2e61" stroke-width="1.25">
    <g class="tendrils"><path d="M21 43C22 66 8 47 7 57S23 74 31 62C20 78 38 79 42 65Q48 81 54 65C61 81 79 75 65 61C79 77 94 58 86 55S73 67 74 40Z"/></g>
    <path d="M18 37C18 -4 78 -4 78 37C78 70 18 70 18 37Z"/>
    <path class="fin" d="M20 24Q0 9 7 29Q15 45 20 24M76 24Q96 9 89 29Q81 45 76 24"/></g>${shine}${face(35)}
    <g fill="#ffe5aa"><circle cx="59" cy="17" r="2.6"/><circle cx="65" cy="21" r="1.5"/></g>`,
  dolphin: `<path class="tail" d="M22 51Q19 37 2 41Q3 50 11 53Q4 57 7 69Q19 68 22 51" fill="url(#indigo)"/>
    <path d="M40 28Q40 15 29 10Q50 4 57 21M15 54Q26 20 58 18Q82 16 84 39Q101 38 91 47Q57 71 15 54Z" fill="url(#aqua)" stroke="#2756bd" stroke-width="1.1"/>
    <path d="M22 54Q48 57 65 44Q75 40 86 50Q63 69 22 54" fill="#d2fbff"/>
    <path d="M74 43Q79 47 90 43" fill="none" stroke="#142a64" stroke-width="1.7" stroke-linecap="round"/>
    <path class="fin" d="M55 46Q56 62 32 68Q39 58 39 48Z" fill="url(#aqua)"/>${eye(67,34)}
    <path d="M43 27Q52 21 59 23" stroke="white" opacity=".7" fill="none" stroke-width="3" stroke-linecap="round"/>`,
  crab: `<g class="tendrils" stroke="#ff854d" stroke-width="6" fill="none" stroke-linecap="round">
    <path d="M28 52Q6 48 7 63M34 59Q15 58 17 71M68 52Q90 48 89 63M62 59Q81 58 79 71M23 51L14 35M73 51L82 35"/></g>
    <g fill="url(#tangerine)" stroke="#cb4232" stroke-width="1.3">
    <path class="fin" d="M17 41Q-8 39 6 14L12 27L21 16Q33 34 17 41ZM79 41Q105 39 90 14L84 27L75 16Q63 34 79 41Z"/>
    <ellipse cx="48" cy="46" rx="29" ry="20"/></g><path d="M29 56Q48 62 67 56Q48 73 29 56" fill="url(#cream)"/>${face(39)}`,
  seahorse: `<path class="fin" d="M41 38Q13 30 24 48Q13 60 41 57" fill="url(#rose)"/>
    <path d="M37 24L28 16L40 14L37 4L49 10L58 3L60 13Q75 12 74 29L87 29Q91 37 83 39L65 38Q51 40 61 54C71 78 24 87 30 62C33 50 47 58 42 64Q37 60 37 66C44 74 55 65 44 55Q29 43 40 33Z" fill="url(#honey)" stroke="#cb6317" stroke-width="1.1"/>
    <path d="M53 39Q60 64 50 59Q36 46 53 39" fill="url(#cream)"/>${eye(60,25)}
    <circle cx="48" cy="32" r="5" fill="url(#cheek)"/><path d="M62 34Q66 39 72 34" stroke="#903531" stroke-width="1.9" fill="none"/>`,
}
export function animalArt(kind: typeof animals[number]) {
  if (kind==='goldfish') return fishArt
  if (kind==='crab'||kind==='octopus'||kind==='seahorse'||kind==='dolphin')
    return `<svg viewBox="0 0 96 80" aria-hidden="true">${art[kind]}</svg>`
  return creature(kind)
    .replaceAll('#ffdd41','url(#honey)').replaceAll('#68ed99','url(#mint)')
    .replaceAll('#ff97ee','url(#berry)').replaceAll('#5778ec','url(#indigo)').replaceAll('#7cf2ff','url(#aqua)')
    .replace(/<g transform="translate\((\d+) (\d+)\)"><circle r="5.8".*?<\/g>/g, (_,x,y)=>eye(+x,+y))
}

const symbol = (p:string) => `<svg viewBox="0 0 40 40" aria-hidden="true">${p}</svg>`
export const specialArt:Record<string,string> = {
  '*':symbol('<path d="M20 2Q23 17 38 20Q23 23 20 38Q17 23 2 20Q17 17 20 2" fill="white"/>'),
  '!':symbol('<path d="M20 14Q20 5 31 7" fill="none" stroke="white" stroke-width="3"/><circle cx="18" cy="24" r="13" fill="#291a53" stroke="#fff6c2" stroke-width="2"/><path d="M33 1L35 6L40 7L35 10L34 16L30 11L24 12L28 7L27 2L31 5Z" fill="#fff164"/><circle cx="14" cy="20" r="3" fill="#aeaaff"/>'),
  '#':symbol('<path d="M15 35Q-5 20 5 14Q5 7 12 9Q20-1 28 9Q35 7 35 14Q45 20 25 35Z" fill="url(#rose)" stroke="#fff4cc" stroke-width="2"/><path d="M6 15L17 31L12 9M34 15L23 31L28 9M20 6V31" stroke="#ffddd9" stroke-width="2" fill="none"/><circle cx="20" cy="31" r="6" fill="url(#cream)"/>'),
  '@':symbol('<path d="M20 1L28 10H23V17H30V12L39 20L30 28V23H23V30H28L20 39L12 30H17V23H10V28L1 20L10 12V17H17V10H12Z" fill="white" stroke="#be560b" stroke-width="1"/>'),
}
