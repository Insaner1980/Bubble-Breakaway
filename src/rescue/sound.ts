let context: AudioContext | undefined
let song: GainNode, effects: GainNode
let beat = 0, next = 0
let area = 0
export function changeMusic(index: number) {
  area = index
  beat = (index%8)*12
}
export function finale() {
  if (!context || !effects.gain.value) return
  const start = context.currentTime
  const notes = [50,57,62,69,74,78,81,86]
  notes.forEach((note,i) => {
    tone(effects,start+i*.087,hz(note),1.85,.055+i*.012)
  })
}
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

// A quiet 6/8 harp accompaniment with a second, higher answering voice.
const chords = [
  [50, 57, 62, 66, 69, 73], [45, 52, 61, 64, 69, 71],
  [47, 54, 59, 62, 66, 69], [43, 50, 59, 62, 66, 69],
  [50, 57, 62, 66, 69, 76], [42, 49, 57, 61, 66, 69],
  [43, 50, 59, 62, 67, 71], [45, 52, 57, 62, 64, 69],
]
const tune = [
  [78,0,0,76,0,73], [0,0,0,0,0,0], [74,0,73,71,0,0], [69,0,0,0,0,0],
  [66,0,69,76,0,0], [73,0,0,0,0,0], [71,0,74,78,0,0], [76,0,0,0,0,0],
  [0,0,0,0,0,0], [69,0,71,73,0,0], [78,0,0,0,0,0], [0,0,74,71,0,69],
  [78,0,0,81,0,0], [76,0,73,0,0,0], [71,0,0,69,0,66], [64,0,0,0,0,0],
]

function tone(bus: GainNode, time: number, freq: number, length: number, volume: number, end = freq) {
  const c = context!, osc = c.createOscillator(), gain = c.createGain()
  osc.frequency.setValueAtTime(freq, time)
  if (end !== freq) osc.frequency.exponentialRampToValueAtTime(end, time + length * 0.78)
  gain.gain.setValueAtTime(0, time)
  gain.gain.linearRampToValueAtTime(volume, time + Math.min(length * 0.08, 0.018))
  gain.gain.exponentialRampToValueAtTime(0.00005, time + length)
  osc.connect(gain).connect(bus)
  osc.start(time)
  osc.stop(time + length)
}
function compose() {
  const now = context!.currentTime
  if (context!.state !== 'running' || !song.gain.value) return
  if (next < now) next = now + 0.035
  while (next < now + 0.22) {
    const bar = Math.floor(beat / 6), pos = beat % 6
    const chord = chords[bar % chords.length]
    if (area === 10) {
      const pitch = hz(chord[[2,4,5,3,4,5][pos]]+12)
      if (!pos) tone(song,next,hz(chord[0]),3.2,.13)
      tone(song,next,pitch,2.1,.086)
      tone(song,next+.15,pitch*2.002,1.35,.028)
      next += .255
      beat = (beat+1)%48
      continue
    }
    const shift = [0,2,-3,-5,3,-2,5,2,-3,0][area]
    const pitch = (note: number) => hz(note + shift)
    if (!pos) {
      tone(song, next, pitch(chord[0]), 2.45, 0.14)
      tone(song, next, pitch(chord[2]), 2.25, 0.049)
    }
    const patterns = [[1,3,4,2,5,4], [1,2,4,3,5,2], [2,3,5,1,4,3], [1,4,3,2,5,3]]
    const note = pitch(chord[patterns[(area+bar%2)%4][pos]])
    tone(song, next, note, 1.65, pos % 3 ? 0.069 : 0.095)
    tone(song, next, note * 2.003, 0.45, 0.014)
    const melody = tune[bar][pos]
    if (melody) {
      tone(song, next, pitch(melody), 1.62, 0.078)
      tone(song, next + 0.26, pitch(melody), 1.5, 0.021)
      tone(song, next, pitch(melody) * 3, 0.34, 0.007)
    } else if (area && pos===3) {
      tone(song, next, note * (area%2 ? 2 : 1.5), 1.8, 0.043)
    }
    next += [0.32,0.29,0.35,0.34,0.31,0.37,0.3,0.35,0.28,0.31][area]
    beat = (beat + 1) % (tune.length * 6)
  }
}

export function enableAudio(sound: boolean, musicLevel: number, effectsLevel: number) {
  if (!context) {
    try {
      context = new AudioContext()
      song = context.createGain()
      effects = context.createGain()
      song.connect(context.destination)
      effects.connect(context.destination)
      window.setInterval(compose, 120)
    } catch { return }
  }
  if (context.state === 'suspended') void context.resume().catch(() => {})
  song.gain.value = sound ? .59*musicLevel/75 : 0
  effects.gain.value = sound ? .82*effectsLevel/80 : 0
}
export function pauseAudio() {
  if (context) void context.suspend().catch(() => {})
}
export function pop(color: string, count: number, chain: number) {
  if (!context || !effects.gain.value) return
  const start = context.currentTime
  const key = [62,66,69,71,74]['RBYVG'.indexOf(color)] ?? 76
  const scale = [62,66,69,74,78,81,86,90]
  for (let i = 0; i < Math.min(count, 7); i++) {
    const t = start + i * 0.033
    const f = hz(key + chain * 3 + i * 1.2)
    tone(effects, t, f * 0.53, 0.11, 0.22, f * 2.7)
    tone(effects, t, f * 1.5, 0.051, 0.051, f * 4)
  }
  const pitch = hz(chain ? scale[Math.min(chain + 2, 7)] : key + 12)
  tone(effects, start + 0.036, pitch, 0.7, 0.105)
  if (chain || count >= 4) {
    tone(effects, start + 0.135, pitch * 1.5, 0.7, 0.055)
    tone(effects, start + 0.215, pitch * 2, 0.65, 0.04)
  }
}
export function chime(notes: number[]) {
  if (!context || !effects.gain.value) return
  notes.forEach((m, i) => {
    const t = context!.currentTime + i * 0.092
    tone(effects, t, hz(m), 0.96, 0.106)
    tone(effects, t, hz(m) * 2, 0.45, 0.023)
  })
}
