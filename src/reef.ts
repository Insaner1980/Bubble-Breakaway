type Friend = 'puffer' | 'turtle' | 'jelly' | 'ray' | 'whale'

// Draw at a common scale so the same creatures can swim in the sea and in the collection.
const eye = (x: number, y: number) =>
  `<g transform="translate(${x} ${y})"><circle r="5.8" fill="#fcffff"/><circle cx="1" r="4.3" fill="#10224c"/><circle cy="-1.7" r="1.7" fill="white"/></g>`
const smile = '<path d="M66 45q4 5 9 -1" stroke="#38244a" stroke-width="2.4" fill="none" stroke-linecap="round"/>'
const art: Record<Friend, string> = {
  puffer: `<path class="fin" d="M29 36Q2 14 9 40Q3 64 29 47" fill="#ff9221"/>
    <path d="M16 41L9 32L21 31L17 16L32 20L33 6L46 13L55 4L62 15L75 11L74 24L87 25L81 35L89 46L79 48L78 62L66 59L59 73L48 65L37 73L32 60L17 62L21 50L10 50Z" fill="#ffaf24"/>
    <circle cx="49" cy="40" r="30" fill="#ffdd41"/>
    <path d="M23 45Q45 57 78 41Q75 69 49 70Q28 68 23 45" fill="#fff3cb"/>
    <path d="M29 27Q37 13 56 16" stroke="#fff9a4" stroke-width="5" fill="none" stroke-linecap="round"/>
    <g fill="#ed8533"><circle cx="36" cy="34" r="4"/><circle cx="31" cy="42" r="2"/><circle cx="45" cy="27" r="2.7"/></g>
    <path class="fin" d="M46 47Q21 39 34 55Q43 60 46 47" fill="#ff9728"/>
    ${eye(59,35)}${smile}`,
  turtle: `<path d="M14 44L3 52L24 52Q44 71 71 48L73 33L60 42Z" fill="#50ca8b"/>
    <path d="M12 47C12 9 58 5 68 45Q38 56 12 47" fill="#097676" stroke="#bdfa8e" stroke-width="3"/>
    <path d="M31 27L42 22L51 31L46 42L33 40ZM18 35L27 30L29 41L18 44ZM46 21L53 24L57 29L54 30Z" fill="#7ddb58"/>
    <path d="M18 45Q40 52 64 43Q47 67 18 45" fill="#ffe687"/>
    <path class="fin" d="M54 46Q64 51 46 66Q30 76 37 60Z" fill="#32d994" stroke="#12836d" stroke-width="2"/>
    <path d="M59 37Q56 16 77 19Q96 22 91 40Q87 55 68 51Q61 50 55 55" fill="#68ed99"/>
    <path d="M66 26L73 23" stroke="#c7ffb2" stroke-width="4" stroke-linecap="round"/>
    ${eye(78,34)}${smile}`,
  jelly: `<g class="tendrils" stroke-linecap="round" fill="none" stroke-width="6">
    <path d="M31 38Q21 48 30 55T26 68M64 37Q59 48 67 53T64 65" stroke="#c180ff"/>
    <path d="M44 40Q50 52 41 58T43 73M54 41Q48 50 56 58T54 69" stroke="#ff9adb"/></g>
    <path d="M18 38Q19 8 48 7Q76 7 80 38Q79 52 66 44Q59 54 49 45Q38 54 32 44Q17 51 18 38" fill="#b46af8"/>
    <path d="M18 36Q22 6 49 7Q76 8 80 36Q70 42 63 36Q54 44 45 37Q34 42 30 36Q24 40 18 36" fill="#ff97ee"/>
    <path d="M29 22Q35 13 48 13" fill="none" stroke="#ffe0ff" stroke-width="5" stroke-linecap="round"/>
    ${eye(39,29)}${eye(61,29)}<path d="M46 33q4 5 8 0" fill="none" stroke="#4b2258" stroke-width="2.5"/>`,
  ray: `<path d="M41 39Q15 70 7 41Q2 24 15 31" fill="none" stroke="#63d6ff" stroke-width="3"/>
    <path d="M26 42Q36 29 31 10Q51 9 64 23Q78 16 87 21L82 31Q92 40 81 49L90 57Q83 60 73 55Q58 67 26 42" fill="#4a8afa"/>
    <path class="fin" d="M25 42Q57 50 72 46Q57 75 20 70Q36 56 25 42" fill="#6ecaff"/>
    <path d="M25 42Q49 24 70 30Q86 35 81 47Q50 55 25 42" fill="#7cf2ff"/>
    <g fill="#e1feff"><circle cx="45" cy="25" r="3"/><circle cx="54" cy="21" r="2"/><circle cx="43" cy="57" r="3"/><circle cx="36" cy="64" r="2"/></g>
    ${eye(67,35)}${smile}`,
  whale: `<path class="fin" d="M24 50Q1 40 4 18Q15 19 18 29Q23 19 31 24Q30 33 21 36Z" fill="#739cff"/>
    <path d="M15 33Q26 47 39 30Q52 10 76 22Q96 32 87 50Q78 69 48 63Q18 59 15 33" fill="#5778ec"/>
    <path d="M19 44Q41 58 87 45Q83 65 54 64Q31 61 19 44" fill="#b5ecff"/>
    <path d="M54 26Q62 20 74 25" stroke="#a1cfff" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path class="fin" d="M56 49Q56 69 36 67Q35 55 56 49" fill="#3956ba"/>
    <path d="M54 16Q38 13 42 6Q49 4 54 16Q54 2 62 4Q68 7 54 16" fill="#71efff"/>
    ${eye(72,36)}${smile}`,
}
export const creature = (id: Friend) =>
  '<svg class="creature" viewBox="0 0 96 80" aria-hidden="true">' + art[id] + '</svg>'
