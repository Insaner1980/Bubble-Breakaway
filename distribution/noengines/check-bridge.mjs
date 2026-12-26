import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const source = readFileSync(new URL('./bridge.js', import.meta.url), 'utf8')
const { progress } = JSON.parse(readFileSync(new URL('../lagoon/noengines/project.json', import.meta.url)))
const tick = () => new Promise(resolve => setImmediate(resolve))

function player(signedIn = true) {
  const local = new Map(), calls = []
  const sdk = {
    init: async () => ({ id: 'alice', signedIn }),
    onLifecycle(fn) { this.event = fn },
    saves: {
      value: null,
      async get() { return this.value },
      async set(_, value) { this.value = value },
      async sync() { calls.push('sync') },
      async status() { return {} },
    },
    achievements: { async unlock(id) { calls.push(id) } },
    leaderboards: { async submit(id, n) { calls.push([id, n]) } },
  }
  const open = runInNewContext(source + '\nopenNoEngines', {
    window: { NoEngines: sdk, localStorage: {
      getItem: k => local.get(k) ?? null, setItem: (k, v) => local.set(k, v),
    } },
    document: { hidden: false, addEventListener() {} }, setTimeout, clearTimeout,
  })
  return { sdk, calls, local, open: () => open('game', paused => { sdk.paused = paused }) }
}

test('a failed local read cannot overwrite a pending save or sync a blank slot', async () => {
  const { sdk, calls, local, open } = player()
  const slot = 'game:noengines:alice'
  local.set(slot, 'pending')
  local.get = () => { throw Error('read failed') }
  sdk.saves.value = 'earlier'
  const game = await open()
  assert.throws(() => game.store.getItem('game'))
  assert.throws(() => game.store.setItem('game','empty'))
  assert.match(await game.backup(), /unavailable/)
  assert.equal(Map.prototype.get.call(local,slot),'pending')
  assert.equal(sdk.saves.value,'earlier')
  assert.deepEqual(calls,[])
})

const slot = 'game:noengines:alice'
for (const failedKey of ['game:imported', slot]) {
  test('legacy import can retry after a failed write to ' + failedKey, async () => {
    const { sdk, local, open } = player()
    const legacy = JSON.stringify({ version: 1, lagoon: { voyage: { language: 'fi' } } })
    local.set('game', legacy)
    local.set = (key, value) => {
      if (key === failedKey) throw Error('quota')
      return Map.prototype.set.call(local, key, value)
    }
    const failed = await open()
    assert.throws(() => failed.store.getItem('game'))
    assert.throws(() => failed.store.setItem('game', 'blank'))
    assert.match(await failed.backup(), /unavailable/)
    assert.equal(sdk.saves.value, null)
    delete local.set
    assert.equal((await open()).store.getItem('game'), legacy)
    sdk.init = async () => ({ id: 'bob', signedIn: true })
    assert.equal((await open()).store.getItem('game'), null)
  })
}

test('checkpoint requires a recovery marker before replacing the local save', async () => {
  const { sdk, local, open, calls } = player()
  sdk.saves.value = 'A'
  const game = await open()
  local.set = (key, value) => {
    if (key === slot + ':pending' && value) throw Error('quota')
    return Map.prototype.set.call(local, key, value)
  }
  assert.throws(() => game.store.setItem('game', 'B'))
  assert.equal(local.get(slot), 'A')
  assert.match(await game.backup(), /unavailable/)
  assert.deepEqual(calls, [])
  delete local.set
  game.store.setItem('game', 'B')
  await tick()
  assert.equal((await open()).store.getItem('game'), 'B')
})

test('checkpoints after a restore conflict survive repeated reopens without replacing the device save', async () => {
  const { sdk, open, calls } = player()
  sdk.saves.value = 'A'
  let game = await open()
  sdk.saves.value = 'C'
  assert.match(await game.backup(), /Two saves/)
  for (const checkpoint of ['D', 'E']) {
    game.store.setItem('game', checkpoint)
    game = await open()
    assert.equal(game.store.getItem('game'), checkpoint)
    assert.match(await game.backup(), /Two saves/)
    assert.equal(sdk.saves.value, 'C')
  }
  assert.deepEqual(calls, [])
})

for (const delayRead of [1, 2]) {
  test('a checkpoint during backup read ' + delayRead + ' is not a restore', async () => {
    const { sdk, open } = player()
    sdk.saves.value = 'A'
    const game = await open()
    let reads = 0, release
    sdk.saves.get = async () => {
      const snapshot = sdk.saves.value
      if (++reads === delayRead) await new Promise(resolve => { release = resolve })
      return snapshot
    }
    const backup = game.backup()
    await tick()
    game.store.setItem('game', 'B')
    await tick()
    assert.equal(sdk.saves.value, 'B')
    release()
    assert.match(await backup, /Backup requested/)
    game.store.setItem('game', 'C')
    await tick()
    assert.equal(sdk.saves.value, 'C')
    assert.equal((await open()).store.getItem('game'), 'C')
  })
}

test('device writes are local until backup is requested, and a competing restore survives', async () => {
  const { sdk, calls, open } = player()
  const game = await open()
  game.store.setItem('game', '1')
  await tick()
  assert.equal(sdk.saves.value, '1')
  assert.deepEqual(calls, [])
  await game.backup()
  assert.deepEqual(calls, ['sync'])
  sdk.saves.value = '2'
  assert.match(await game.backup(), /Two saves/)
  assert.deepEqual(calls, ['sync'])
  assert.equal((await open()).store.getItem('game'), '2')
})

test('failed save survives reload and is isolated from other players', async () => {
  const { sdk, open } = player()
  const set = sdk.saves.set
  sdk.saves.set = async () => { throw Error('offline') }
  const game = await open()
  game.store.setItem('game', '3')
  await tick()
  sdk.saves.set = set
  const resumed = await open()
  assert.equal(resumed.store.getItem('game'), '3')
  await resumed.backup()
  assert.equal(sdk.saves.value, '3')
  sdk.init = async () => ({ id: 'bob', signedIn: true })
  sdk.saves.value = null
  assert.equal((await open()).store.getItem('game'), null)
})

test('only signed-in players submit records and duplicate results are skipped', async () => {
  const badge = progress.achievements[0].id, board = progress.leaderboards[0].id
  for (const signedIn of [true, false]) {
    const { sdk, calls, open } = player(signedIn)
    const game = await open()
    game.report([badge], { [board]: 20 })
    await tick()
    game.report([badge], { [board]: 10 })
    await tick()
    assert.deepEqual(calls, signedIn ? [badge, [board, 20]] : [])
    for (const [event, paused] of [['pause', true], ['resume', false], ['exit', true], ['resume', true]]) {
      sdk.event(event)
      assert.equal(sdk.paused, paused)
    }
  }
})
