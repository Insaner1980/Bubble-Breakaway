import { animalArt } from './animals.ts'
import { discoveries } from './treasures.ts'
import { styles } from './rewards.ts'

export const chestArt = `<svg viewBox="0 0 240 180" aria-hidden="true">
  <defs>
    <linearGradient id="brass" x2="0" y2="1"><stop stop-color="#fffbc7"/><stop offset=".24" stop-color="#ffc62a"/><stop offset=".64" stop-color="#ff9920"/><stop offset=".9" stop-color="#ffda40"/><stop offset="1" stop-color="#c25014"/></linearGradient>
    <linearGradient id="lapis" x2="0" y2="1"><stop stop-color="#51f6ed"/><stop offset=".3" stop-color="#079cba"/><stop offset=".69" stop-color="#155499"/><stop offset="1" stop-color="#2e2267"/></linearGradient>
  </defs>
  <ellipse cx="120" cy="158" rx="100" ry="15" fill="#001035" opacity=".48"/>
  <g stroke="#812e19" stroke-width="3" stroke-linejoin="round">
    <rect x="26" y="67" width="188" height="93" rx="13" fill="url(#brass)"/>
    <rect x="36" y="79" width="168" height="70" rx="6" fill="url(#lapis)"/>
    <path d="M37 110H203M37 131H203" stroke="#111954" stroke-width="4"/>
    <path d="M37 113H203M37 134H203" stroke="#44dcfb" stroke-width="2" opacity=".5"/>
    <path d="M54 84H74V157H54ZM166 84H186V157H166Z" fill="url(#brass)"/>
    <rect x="24" y="65" width="192" height="24" rx="10" fill="#551844"/>
    <path class="lootGlow" fill="#fffdb1" stroke="#ffbb27" d="M27 81Q20 59 51 66Q57 44 87 55Q110 36 131 54Q165 39 178 65Q214 50 213 81Z"/>
    <g class="lid">
      <path d="M21 88V59Q21 23 54 21Q120 14 186 21Q219 23 219 59V88Z" fill="url(#brass)"/>
      <path d="M31 77V58Q31 33 55 31Q120 24 185 31Q209 33 209 58V77Z" fill="url(#lapis)"/>
      <path d="M33 53Q120 45 207 53M32 68Q120 63 208 68" fill="none" stroke="#16346e" opacity=".7"/>
      <path d="M52 78Q50 32 65 21L84 19Q72 30 75 78ZM188 78Q190 32 175 21L156 19Q168 30 165 78Z" fill="url(#brass)"/>
      <path d="M61 49V45M75 26L77 25M93 32L143 32M177 46V51" stroke="#fffcd0" stroke-linecap="round" stroke-width="5"/>
      <path d="M103 50L120 32L137 50L120 67Z" fill="url(#berry)" stroke="#ffde65" stroke-width="4"/>
    </g>
    <rect x="19" y="76" width="202" height="16" rx="6" fill="url(#brass)"/>
    <g fill="#fff886" stroke="#c96416" stroke-width="2">
      <circle cx="64" cy="105" r="4"/><circle cx="64" cy="144" r="4"/><circle cx="176" cy="105" r="4"/><circle cx="176" cy="144" r="4"/>
    </g>
    <g class="lock">
      <path d="M93 76Q120 59 147 76L144 113Q120 137 96 113Z" fill="url(#brass)"/>
      <path d="M100 80Q120 68 140 80" fill="none" stroke="#fffbb4" stroke-width="4"/>
      <path d="M116 98A8 8 0 1 1 124 98L128 110H112Z" fill="#331540" stroke="none"/>
    </g>
  </g>
</svg>`

export const shark = `<svg viewBox="0 0 320 132" aria-hidden="true">
  <g fill="url(#aqua)" stroke="#2462ae" stroke-width="2">
    <path class="tail" d="M68 73C41 65 38 11 4 5Q24 40 20 69Q24 94 9 120Q32 116 49 83L68 78Z"/>
    <path d="M127 57Q147 34 134 8Q165 13 181 49M183 91Q170 112 139 115L148 85"/>
    <path d="M39 69C106 79 149 18 257 34C329 44 332 99 259 104C161 113 109 76 41 80Z"/>
  </g>
  <path d="M59 76C139 75 199 110 292 80L311 73Q302 104 255 104C169 111 99 77 59 76" fill="#c8ffff"/>
  <g fill="#dcffff" class="spots">${Array.from({length:25},(_,i) =>
    `<circle cx="${96+i*6.4}" cy="${(i%3)*7+39+(25-i)**2*.038}" r="${1.4+i%4*.38}"/>`).join('')}</g>
  <path class="fin" d="M228 83Q223 120 159 128L193 85Z" fill="url(#indigo)" stroke="#5bd9fb" stroke-width="2"/>
  <path d="M235 69q-6 10-1 16m8-16q-6 10-1 15m8-15q-6 10-1 14" stroke="#196aaa" fill="none" stroke-width="2.6" stroke-linecap="round"/>
  <g class="eye"><circle cx="274" cy="63" r="13" fill="#fff"/><circle cx="276" cy="63" r="10.8" fill="url(#iris)"/><circle cx="272" cy="59" r="4" fill="white"/></g>
  <path d="M288 78Q296 87 311 72" fill="none" stroke="#162b68" stroke-linecap="round" stroke-width="3"/>
</svg>`

// All vignettes share a 320 x 180 stage. Reuse the same animated characters as the board.
function actor(art: string, x: number, y: number, w: number, flip = false) {
  const svg = art.slice(art.indexOf('<svg'),art.indexOf('</svg>')+6)
  const scale = w / Number(svg.match(/viewBox="0 0 (\d+) /)![1])
  return `<g transform="translate(${flip?x+w:x} ${y}) scale(${flip?-scale:scale} ${scale})">
    <g class="floating" style="animation-delay:-${x%4}s">${svg.slice(svg.indexOf('>')+1,-6)}</g></g>`
}
const mound = `<ellipse cx="160" cy="151" rx="135" ry="22" fill="#001137" opacity=".44"/>
  <path d="M24 147Q45 125 96 127Q160 90 241 126Q284 129 297 146Q260 164 161 164Q65 165 24 147" fill="url(#indigo)"/>
  <ellipse cx="158" cy="138" rx="110" ry="19" fill="url(#cream)"/>`
function fan(x: number,y: number,scale: number,color: string) {
  return `<g transform="translate(${x} ${y}) scale(${scale})"><g class="frond" stroke="url(#${color})" stroke-width="9" stroke-linecap="round" fill="none">
    <path d="M0 0Q-14-35 3-66M-4-16Q27-20 23-38M-4-32Q-30-36-25-57M-1-52Q16-51 16-68"/>
    <path d="M-25-57v-3M4-67v-3M16-67v-3M23-38v-3" stroke="#fff4b7" stroke-width="6"/></g></g>`
}
const shells = `<path d="M156 141C118 121 66 66 104 61Q97 31 130 34Q146 4 168 29Q202 12 211 47Q248 42 232 84Q219 112 169 141Z" fill="url(#berry)" stroke="#ffe0ff" stroke-width="4"/>
  <path d="M111 69L159 134L132 44M168 37L162 134L204 52M221 75L167 134" stroke="#ffdcef" stroke-width="5" fill="none"/>
  <path d="M127 139Q161 106 192 137Q167 157 127 139Z" fill="url(#rose)"/>`
const ship = `<g class="wreck" transform="rotate(-9 160 114)">
  <path d="M153 18V122M213 54V109M105 46H201" stroke="#643252" stroke-linecap="round" stroke-width="8"/>
  <path d="M155 15Q184 5 205 23L193 28L201 38Q178 26 155 36Z" fill="#341c56"/>
  <path d="M166 24l16 5m-15-1 16-7" stroke="#fff" stroke-width="3"/>
  <path d="M110 45H196Q171 59 199 93L176 86L169 91L162 85Q132 86 109 100Q93 77 110 45" fill="url(#cream)"/>
  <path d="M62 88L113 99L122 111L177 111L190 95H214L226 76L255 72Q243 134 211 146H113Q83 136 62 88Z" fill="url(#fins)" stroke="#6d2e36" stroke-width="5"/>
  <path d="M64 89L109 98L121 110H178L190 94H215L227 75L256 72M95 129Q159 150 232 125" stroke="#ffdb67" stroke-width="5" fill="none"/>
  ${[118,148,178,208].map(x=>`<circle cx="${x}" cy="${x===208?113:123}" r="8" fill="#312754" stroke="#ffcd52" stroke-width="3"/>`).join('')}</g>`
const tower = (x:number,y:number) => `<g transform="translate(${x} ${y})">
  <rect x="-16" width="32" height="82" rx="8" fill="url(#indigo)" stroke="#7cfaff" stroke-width="2"/>
  <path d="M-23 4L0-33L23 4Z" fill="url(#honey)"/><path d="M-6 36V17Q0 6 6 17V36Z" fill="#fffbaf"/></g>`

function landmark(n: number) {
  const turtle = animalArt('turtle'), horse = animalArt('seahorse'), dolphin = animalArt('dolphin')
  switch (n) {
    case 10: return `<ellipse cx="152" cy="132" rx="66" ry="19" fill="#bf643e"/>
      ${[112,135,159,182].map((x,i)=>`<ellipse cx="${x}" cy="${127-i%2*13}" rx="14" ry="17" fill="url(#cream)" stroke="#fff" stroke-width="2"/>`).join('')}
      ${actor(turtle,94,17,116,true)}${actor(turtle,172,91,65)}`
    case 20: return `<g class="luminous">${shells}</g>`
    case 30: return fan(98,130,1.3,'rose')+fan(209,143,1.7,'mint')+fan(162,145,.7,'berry')+
      actor(horse,85,32,90)+actor(horse,150,3,111,true)
    case 40: return ship+fan(215,152,.64,'mint')+actor(animalArt('goldfish'),36,56,50)
    case 45: return actor(animalArt('crab'),78,19,164)+
      '<path fill="url(#honey)" stroke="#fffbd0" stroke-width="3" d="M136 61L128 20L148 35L160 12L171 35L192 20L182 61Z"/>'
    case 50: return `<path d="M55 139Q46 82 90 72Q122 4 182 27Q222 27 236 84Q274 92 266 144Z" fill="url(#indigo)" stroke="#7f89fb" stroke-width="5"/>
      <path d="M98 140C97 36 223 18 222 140Z" fill="#041546"/>
      <path d="M91 143L76 85L101 107L111 72L124 137ZM205 140L218 98L226 123L248 108L233 143" class="luminous" fill="url(#aqua)"/>
      ${actor(animalArt('octopus'),127,78,67)}`
    case 60: return actor(discoveries[5].art,70,0,180)
    case 70: return actor(dolphin,26,15,144)+actor(discoveries[6].art,164,1,125,true)+actor(dolphin,119,78,85,true)
    case 75: return actor(animalArt('ray').replaceAll('#4a8afa','#c189ff').replaceAll('#6ecaff','#f0b5ff'),64,4,192)
    case 80: return `<path d="M42 145Q116 76 122 58H187Q206 94 277 145Z" fill="url(#indigo)" stroke="#533181" stroke-width="4"/>
      <path class="luminous" d="M119 60Q146 43 191 58L213 104L174 72L165 126L148 78L88 122Z" fill="url(#fins)"/>
      <g class="vent" fill="url(#honey)"><circle cx="147" cy="44" r="9"/><circle cx="174" cy="23" r="6"/><circle cx="131" cy="15" r="4"/></g>`
    case 90: return [0,1,2,3,4].map((i)=>actor(i%2?animalArt('jelly'):discoveries[8].art,
      24+i*53,[64,10,37,2,72][i],[63,73,109,66,54][i])).join('')
    case 95: return actor(animalArt('octopus').replace('#rose','#honey').replace('#ae2e61','#dd7217'),76,8,168)
    case 100: return tower(86,57)+tower(234,57)+tower(160,34)+actor(discoveries[9].art,84,20,154)
    default: {
      const shade = n===25?'rose':n===55?'aqua':'berry'
      return fan(111,144,1.36,shade)+fan(164,136,1.73,shade)+fan(213,152,1,shade)
    }
  }
}
export function prizeArt(n: number) {
  if (n === 15) return `<div class="bigShark">${shark}</div>`
  if (styles.includes(n)) return `<div class="sample" data-style="${n}">${['V','B','R'].map(c=>
    `<span class="bubble ${c}"><b><span class="orb"></span></b></span>`).join('')}</div>`
  return `<svg class="landmark" viewBox="0 0 320 180" aria-hidden="true">
    ${mound}${fan(68,138,.84,'mint')}${fan(256,137,.78,'rose')}${landmark(n)}
    ${fan(80,153,.48,'berry')}${fan(243,156,.46,'honey')}</svg>`
}
