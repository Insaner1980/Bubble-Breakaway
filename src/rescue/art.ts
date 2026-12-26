export const defs = `<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs>
  <radialGradient id="tangerine" cx=".62" cy=".26" r=".79">
    <stop stop-color="#fff18b"/><stop offset=".25" stop-color="#ffc13e"/><stop offset=".66" stop-color="#ff7921"/><stop offset=".91" stop-color="#f04b14"/><stop offset="1" stop-color="#ff984b"/>
  </radialGradient>
  <linearGradient id="fins" x2=".28" y2="1">
    <stop stop-color="#fff083"/><stop offset=".38" stop-color="#ff9c18"/><stop offset=".85" stop-color="#fa4e1b"/><stop offset="1" stop-color="#cb382a"/>
  </linearGradient>
  <linearGradient id="cream" x2=".25" y2="1">
    <stop stop-color="#fffef2"/><stop offset=".58" stop-color="#fff5c3"/><stop offset=".92" stop-color="#ffa965"/><stop offset="1" stop-color="#ffc15e"/>
  </linearGradient>
  <radialGradient id="iris" cy=".8" r=".65">
    <stop stop-color="#00bcef"/><stop offset=".65" stop-color="#154591"/><stop offset="1" stop-color="#131032"/>
  </radialGradient>
  <radialGradient id="cheek"><stop stop-color="#ff4861"/><stop offset="1" stop-color="#ff485d" stop-opacity="0"/></radialGradient>
</defs></svg>`

export const fishArt = `<svg class="goldfish" viewBox="0 0 124 98" aria-hidden="true">
  <g stroke="#ba401b" stroke-width="1.2" stroke-linejoin="round" fill="url(#fins)">
    <g class="tail"><path d="M47 48C32 45 14 16 6 24S3 46 12 53C3 68 6 87 18 80S32 64 49 58Z"/>
    <path d="M35 51Q18 36 9 32M33 53Q22 45 13 44M33 58Q21 61 12 72" fill="none" stroke="#ffe47a" stroke-width="2" opacity=".6"/></g>
    <path d="M41 32Q39 21 32 12C38 5 53 7 62 12Q58 5 64 5Q83 6 87 25ZM49 72Q43 102 73 79"/>
    <path d="M29 52C38 22 63 10 92 19C120 28 125 64 101 78C78 93 47 79 29 59Q26 56 29 52Z" fill="url(#tangerine)"/>
  </g>
  <path d="M46 69Q70 79 96 61Q107 55 113 61C106 84 72 92 46 69Z" fill="url(#cream)"/>
  <path d="M57 23Q35 45 52 73L63 79Q42 48 69 19Z" fill="url(#cream)"/>
  <path d="M68 23Q79 17 95 25Q83 22 73 27Q65 30 68 23" fill="white" opacity=".68"/>
  <ellipse cx="76" cy="59" rx="13" ry="8" fill="url(#cheek)"/>
  <g class="eye"><ellipse cx="88" cy="42" rx="15.7" ry="17.3" fill="#ffffef"/>
  <ellipse cx="91" cy="41" rx="12.4" ry="14.4" fill="url(#iris)"/>
  <ellipse cx="92" cy="39" rx="10" ry="11.5" fill="#100f2e"/>
  <circle cx="87.5" cy="33" r="4.3" fill="white"/><circle cx="96" cy="44" r="1.9" fill="#efffff"/></g>
  <path d="M93 62Q101 68 110 58Q102 80 93 62Z" fill="#79272a" stroke="#852124" stroke-width="1.5"/>
  <path d="M98 66Q101 64 105 65Q101 70 98 66Z" fill="#ff936a"/>
  <g class="fin"><path d="M66 54C50 47 37 52 43 63S60 70 66 54Z" fill="url(#fins)" stroke="#d44f17"/>
  <path d="M48 56Q52 53 60 55" stroke="#ffed99" fill="none" stroke-width="2" stroke-linecap="round"/></g>
  <g fill="#fff3a1"><circle cx="63" cy="36" r="2.8"/><circle cx="60" cy="43" r="1.8"/><circle cx="68" cy="41" r="1.4"/></g>
</svg>`

export const hand = `<svg viewBox="0 0 74 84" aria-hidden="true">
  <path d="M21 66C18 59 7 48 4 41C0 33 8 28 14 34L22 41L18 12C17 3 29 1 31 10L35 30C36 23 45 22 47 29C49 25 57 25 60 33C66 31 71 35 71 42L69 56Q68 63 61 68L23 72Z" fill="#fffefa" stroke="#092f5a" stroke-width="3.6" stroke-linejoin="round"/>
  <path d="M19 54Q26 65 45 62Q66 60 69 46Q68 64 60 66L24 68Z" fill="#c6e8fa"/>
  <rect x="21" y="65" width="43" height="14" rx="6" fill="#50dec9" stroke="#092f5a" stroke-width="3.6"/>
  <path d="M29 70H53" stroke="#e8ffff" stroke-width="3" stroke-linecap="round"/>
</svg>`

const icon = (path: string) => `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`
export const pause = icon('<path d="M11 7v18M21 7v18" stroke-width="6.5"/>')
export const undo = icon('<path d="M11 7L4 14l7 7M5 14h13q10 0 9 12" stroke-width="4"/>')
export const bulb = icon('<path fill="#ffdd53" stroke="#fff9cd" stroke-width="1.7" d="M11 22c0-5-5-5-5-11a10 10 0 1 1 20 0c0 6-5 6-5 11Z"/><path stroke-width="2" stroke="#ff9417" d="M12 11l4 4 4-4M16 15v7"/><path d="M12 26h8m-6 4h4"/>')
export const next = icon('<path d="M11 6l10 10-10 10" stroke-width="5"/>')
export const replay = icon('<path d="M5 14a11 11 0 1 0 4-7L5 12V4M5 12h8" stroke-width="3.6"/>')
export const close = icon('<path d="M8 8l16 16M8 24L24 8" stroke-width="4.5"/>')

export function glint(color: string) {
  const shape: Record<string, string> = {
    G: 'M12 2C26 14 24 22 12 22S-2 14 12 2Z',
    R: 'M12 21C-8 9 5 -1 12 7C19 -1 32 9 12 21',
    B: 'M12 1L16 8L24 12L16 16L12 23L8 16L0 12L8 8Z',
    Y: 'M12 0L16 8L24 9L18 15L20 24L12 19L4 24L6 15L0 9L8 8Z',
    V: 'M2 12a6 6 0 1 1 10 -7a6 6 0 1 1 10 7a6 6 0 1 1 -10 7a6 6 0 1 1 -10 -7',
  }
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="white" d="${shape[color]}"/></svg>`
}
