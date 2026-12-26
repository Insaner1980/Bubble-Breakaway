export const worlds = [
  'Sunny Reef', 'Blue Lagoon', 'Kelp Forest', 'Shipwreck Cove', 'Crystal Caves',
  'Glowing Depths', 'Pearl Gardens', 'Polar Bay', 'Ember Reef', 'Starfall Sea',
]
const tints = ['#00689900','#00dba033','#003c44a6','#1132679c','#2b0d7791','#080633cd','#8e437455','#4ba6e655','#9f334967','#22074dbe']
const lights = ['#fff8a8','#8affef','#acffa7','#fed59b','#cbb3ff','#61ffdc','#fff0cf','#e0ffff','#ff9664','#ffd5ff']

// How much of the light behind the area's tint reaches the eye.
export const clarity = (i: number) => (1-parseInt(tints[i].slice(7),16)/255)*(i===1 ? .6 : 1)

function shoal() {
  const school = [[16,31,1],[58,7,.8],[82,40,.72],[45,69,.65],[130,26,.55],[158,50,.44]]
  return `<svg class="distant" viewBox="0 0 200 95">${school.map(([x,y,size]) =>
    `<g transform="translate(${x} ${y}) scale(${size})">
      <path d="M0 10 5 0 9 10Q28 -2 43 10Q30 24 9 13L4 22Z" fill="#003965"/>
      <path d="M12 9Q29 0 40 9Q29 5 12 11" fill="#81ffe8"/></g>`).join('')}</svg>`
}

function fronds() {
  return Array.from({length:6},(_,k)=>{
    const h=140+(k*73)%175
    const leaves=Array.from({length:7},(_,y)=>{
      const direction = y%2 ? 1 : -1
      return `<path transform="translate(${Math.sin(y*.95)*9} ${-h*(.14+y*.114)}) scale(${direction*(1-y*.065)} 1)"
        d="M0 2C16 -34 39 -19 44 -53Q58 -10 0 4Z" fill="url(#leaf)" stroke="#77fcba" stroke-opacity=".27"/>`
    }).join('')
    return `<g transform="translate(${k*47+7} 326) rotate(${k*5-13})" opacity="${.48+k*.065}">
      <path fill="none" stroke="#009679" stroke-width="4" d="M0 0q18 -${h*.25} 0 -${h*.5}t0 -${h*.5}"/>
      ${leaves}</g>`
  }).join('')
}

// Side scenery stays beyond the central play area in both orientations.
export function scene(i: number) {
  if (!i) return ''
  const light = lights[i]
  const crystals = Array.from({length:7},(_,k)=>{
    const x = k*39, y=105+(k*29)%100
    return `<g transform="translate(${x} 300) rotate(${k*9-32})">
      <path d="M-25 0V-${y-40}L0 -${y}L25 -${y-40}V0" fill="url(#facet)" stroke="${light}"/>
      <path d="M0 -${y}L25 -${y-40}L0 -${y-61}L-25 -${y-40}Z" fill="white" opacity=".42"/>
      <path d="M0 -${y-61}L25 -${y-40}V0H0Z" fill="#141772" opacity=".35"/></g>`
  }).join('')
  const wreck = `<g transform="rotate(-14 140 145)" fill="#06253e" stroke="#154568" stroke-width="4">
    <path d="M0 130L75 160H200L280 119Q245 238 165 241H75Q42 198 0 130Z"/>
    <path d="M45 145L67 72H93V155M140 183V0M96 35L218 42M173 181L214 69M241 150L298 87" stroke="#052642" stroke-width="7" fill="none"/>
    <path d="M138 36L102 38Q75 75 98 99L99 80L116 103L118 86L127 102L134 88L157 100Q129 64 138 36Z"/>
    ${[70,110,150,190].map(x=>`<circle cx="${x}" cy="183" r="8" fill="#eda55a"/>`).join('')}</g>`
  const garden = Array.from({length:12},(_,k)=>`<circle cx="${8+(k*79)%269}" cy="${193+(k*47)%110}" r="${18+(k*19)%28}" fill="url(#pearl)"/>`).join('')
  const plants = [2,3,5,8].includes(i) ? fronds() : ''
  const shapes = ['', '', plants, wreck, crystals, plants, garden, crystals, plants, crystals]
  const edge = (right:boolean) => `<svg class="edge ${right?'right':''}" viewBox="0 0 320 320">${i===3 && right ? plants : shapes[i]}</svg>`
  const points = Array.from({length:32},(_,k)=>{
    const x = (k*73+3)%100, y=(k*41+5)%97
    const radius = (i===1 || i===6 ? 6 : 1)+(k%4)
    return `<circle cx="${x}%" cy="${y}%" r="${radius}" fill="${i===1 || i===6?'url(#pearl)':light}" opacity="${.14+(k%4)*.1}"/>`
  }).join('')
  return `<div class="tint" style="background:radial-gradient(ellipse at 50% 0%,${light}40,transparent 58%),linear-gradient(${tints[i]},${tints[i]} 60%,#030f384d)"></div>
    <svg width="100%" height="100%"><defs>
    <linearGradient id="facet" x2="0" y2="1"><stop stop-color="${light}"/><stop offset="1" stop-color="#161761"/></linearGradient>
    <linearGradient id="leaf" x2="0" y2="1"><stop stop-color="${light}"/><stop offset=".45" stop-color="${i===8?'#d34844':'#036c64'}"/><stop offset="1" stop-color="#001933"/></linearGradient>
    <radialGradient id="pearl" cy=".29" cx=".35" r=".75"><stop stop-color="#fff"/><stop offset=".3" stop-color="#ffefe3"/><stop offset=".8" stop-color="#bb91bb"/><stop offset="1" stop-color="#48749e"/></radialGradient>
    </defs>${points}</svg>${edge(false)}${edge(true)}${shoal()}`
}
