const icon = (body: string) => '<svg viewBox="0 0 40 40" aria-hidden="true">' + body + '</svg>'
export const speaker = (on: boolean) =>
  icon(
    '<path fill="currentColor" d="M3 14h7L21 5q2-1 2 2v26q0 3-2 2L10 26H3Q1 26 1 24v-8Q1 14 3 14"/><path stroke="currentColor" stroke-width="4" stroke-linecap="round" fill="none" d="' +
      (on ? 'M28 13q6 7 0 14M34 8q9 12 0 24' : 'M28 16l9 9m0-9-9 9') +
      '"/>',
  )
export const starfish = icon(
  '<path fill="#f07722" d="M17 6Q20 -1 23 6L26 14L36 15Q43 16 37 22L29 27L31 35Q32 42 25 38L20 34L12 39Q7 42 9 34L11 26L3 20Q-2 15 5 14L14 14Z"/><path fill="#ffce28" stroke="#ffe985" stroke-width="1.3" d="M17 5Q20 -2 23 5L26 13L35 14Q42 15 36 20L28 25L30 33Q31 39 25 35L20 31L13 36Q7 39 10 31L12 24L4 19Q-1 14 6 13L14 13Z"/><path stroke="#fff9b7" stroke-width="2.8" stroke-linecap="round" stroke-dasharray=".1 4.5" d="M20 6v8M7 16l7 2M33 16l-7 2M13 32l4-7M27 32l-4-7"/><circle cx="17" cy="19" r="1.5" fill="#6c341b"/><circle cx="23" cy="19" r="1.5" fill="#6c341b"/><path d="M18 22q2 2 4 0" fill="none" stroke="#6c341b" stroke-width="1.3" stroke-linecap="round"/>',
)
