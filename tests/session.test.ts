import { expect, test } from 'vitest'
import { lifecycle, read } from '../src/platform.ts'

test('single read distinguishes new players from unreadable or unsupported saves', () => {
  for (const raw of [null, '{"version":1}', '{', 'null', '{"version":2}', '[]', 'throw']) {
    let calls = 0, failed = false
    read({
      getItem() {
        calls++
        if (raw === 'throw') throw Error('offline')
        return raw
      },
      setItem() {},
    }, () => { failed = true })
    expect(calls).toBe(1)
    expect(failed).toBe(raw !== null && raw !== '{"version":1}')
  }
})

test('preserve the saved language, settings and unrelated account fields', () => {
  const save = { version: 1, sound: false, music: false, extra: 42, lagoon: { voyage: { language: 'fi' } } }
  const store = { getItem: () => JSON.stringify(save), setItem() {} }
  expect(read(store)).toEqual(save)
  expect(read({ ...store, getItem: () => '{"sound":false}' })).toEqual({ version: 1, sound: false, music: true })
})

test('host trace excludes duplicate transitions', () => {
  const calls: string[] = []
  const event = lifecycle({
    gameplayStart: () => calls.push('start'),
    gameplayStop: () => calls.push('stop'),
  })
  ;[false, true, true, false, false, true, false].forEach(event)
  expect(calls).toEqual(['start', 'stop', 'start', 'stop'])
})
