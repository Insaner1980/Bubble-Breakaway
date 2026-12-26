// Standalone playtest. Build in memory, leaving portal outputs untouched.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { build } from 'vite'
import { solver } from '../src/rescue/rules.ts'
import { lagoonLevels as levels } from '../src/rescue/lagoon.ts'

for (const [i, { board, fish, giants, limit, best, bonus }] of levels.entries()) {
  const solve = solver(fish,giants)
  const {min, max} = solve(board)
  if (!Number.isFinite(max) || min !== best || (limit && min > limit)) throw Error('Invalid level ' + board)
  if (solve(board,bonus).min > (limit || 20))
    throw Error('Unreachable group rescue on level ' + (i+1))
}

const result = await build({
  configFile: false, publicDir: false,
  resolve: { alias: { '/title.webp': resolve('public/title.webp'), '/deep.webp': resolve('public/deep.webp'), '/reef.webp': resolve('public/reef.webp') } },
  build: { write: false, assetsInlineLimit: 1000000,
    rolldownOptions: { input: 'src/rescue/main.ts', output: { codeSplitting: false } } },
})
const files = result.output
const css = files.find(f => f.fileName.endsWith('.css')).source
const js = files.find(f => f.type === 'chunk').code
const license = readFileSync('public/Fredoka-LICENSE.txt', 'utf8')
if (files.length !== 2 || !css.includes('data:font') || !css.includes('data:image') || !js.includes('data:image'))
  throw Error('Missing inline resources')
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Bubble Breakaway (Lagoon)</title><link rel="icon" href="data:,">
<style>${css}</style></head>
<body><main id="game"></main><script type="module">${js}</script></body></html>
<!--
${license}
-->`
const file = `output/Bubble-Breakaway-Lagoon.html`
mkdirSync('output', { recursive: true })
writeFileSync(file, html)
console.log(file, levels.length, 'levels checked')
