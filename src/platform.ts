const key = 'finnvek.bubbleBreakaway.v1'
type Save = {
  version: 1
  sound: boolean
  music: boolean
  lagoon?: unknown
}
type Store = Pick<Storage, 'getItem' | 'setItem'>
declare function openNoEngines(key: string, freeze: (paused: boolean) => void): Promise<{
  store: Store
  report(badges: string[], scores: Record<string, number>): void
  backup(): Promise<string>
  ready(stage: HTMLElement, exitPosition: () => [number, number]): void
}>
type Settings = { muteAudio: boolean }
type SDK = {
  init(): Promise<void>
  environment: string
  data: Store
  game: {
    settings: Settings
    addSettingsChangeListener(f: (s: Settings) => void): void
    gameplayStart(): void
    gameplayStop(): void
    loadingStart(): void
    loadingStop(): void
  }
}
export function read(store?: Store, onFailure?: () => void): Save {
  const initial: Save = { version: 1, sound: true, music: true }
  try {
    const raw = store?.getItem(key)
    if (raw == null) return initial
    const saved = JSON.parse(raw)
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) throw Error('Invalid save')
    const settingsOnly = saved.version === undefined && saved.lagoon == null &&
      (typeof saved.sound === 'boolean' || typeof saved.music === 'boolean')
    if (saved.version !== 1 && saved.version !== 0 && !settingsOnly) throw Error('Unsupported save')
    // Preserve unrelated fields in the existing player slot when updating Lagoon.
    return { ...saved, version: 1, sound: saved.sound !== false, music: saved.music !== false }
  } catch {
    onFailure?.()
    return initial
  }
}
export function lifecycle(game?: Pick<SDK['game'], 'gameplayStart' | 'gameplayStop'>) {
  let active = false
  return (playing: boolean) => {
    if (active === playing) return
    active = playing
    try {
      if (active) game?.gameplayStart()
      else game?.gameplayStop()
    } catch {
      /* Host disconnected. */
    }
  }
}
async function connect() {
  const script = document.createElement('script')
  script.src = 'https://sdk.crazygames.com/crazygames-sdk-v3.js'
  await new Promise<void>((ok, fail) => {
    script.onload = () => ok()
    script.onerror = fail
    document.head.append(script)
  })
  const sdk = (window as Window & { CrazyGames?: { SDK: SDK } }).CrazyGames?.SDK
  if (!sdk) return
  await sdk.init()
  return ['local', 'crazygames'].includes(sdk.environment) ? sdk : undefined
}
type GamePix = {
  soundOff: () => void
  soundOn: () => void
  lifecycle: { loading(n: number): void; loaded(): Promise<unknown>; gameStart(): void }
  events: { on(event: string, handler: () => void): void }
  ads: { interstitial(): Promise<{ success: boolean }> }
}
export async function platform(onMute: (muted: boolean) => void, freeze: (paused: boolean) => void) {
  let sdk: SDK | undefined, store: Store | undefined
  const gp = import.meta.env.MODE === 'gamepix'
    ? (window as Window & { GamePix?: GamePix }).GamePix : undefined
  let paused = false, ad = false, started = false, loaded = false
  function suspend(value: boolean) {
    paused = value
    freeze(paused || ad)
  }
  const progress = document.querySelector<HTMLProgressElement>('#loading')
  if (gp) {
    gp.events.on('pause', () => suspend(true))
    gp.events.on('resume', () => suspend(false))
    gp.soundOff = () => onMute(true)
    gp.soundOn = () => onMute(false)
    // The Testing Toolkit also sends manual controls directly to the iframe.
    window.addEventListener('message', (event) => {
      if (event.source !== parent || event.origin !== 'https://my.gamepix.com') return
      let command = event.data
      if (typeof command === 'string') {
        try { command = JSON.parse(command) } catch { return }
      }
      if (command?.type === 'PAUSE') suspend(true)
      if (command?.type === 'RESUME') suspend(false)
    })
    gp.lifecycle.loading(10)
    if (progress) progress.value = 10
  }
  const portal = import.meta.env.MODE === 'noengines' ? await openNoEngines(key, suspend) : undefined
  if (portal) {
    store = portal.store
  } else if (import.meta.env.MODE === 'crazygames') {
    try {
      sdk = await Promise.race([connect(), new Promise<undefined>((ok) => setTimeout(ok, 9000))])
      if (sdk) {
        sdk.game.loadingStart()
        onMute(sdk.game.settings.muteAudio)
        sdk.game.addSettingsChangeListener((s) => onMute(s.muteAudio))
        store = sdk.data
      }
    } catch {
      store = undefined
    }
  } else {
    try {
      store = window.localStorage
    } catch {
      /* In-memory session. */
    }
  }
  // A failed read must never turn a later settings change into a new save.
  const data = read(store, () => { store = undefined })
  const notify = lifecycle(sdk?.game)
  return {
    data,
    portal,
    async backup() {
      if (!store || !portal) return 'Backup unavailable. Reopen the game to reconnect.'
      return portal.backup()
    },
    async ready() {
      if (gp || sdk) {
        await Promise.allSettled([document.fonts.ready, ...Array.from(document.images, i => i.decode())])
        if (progress) progress.value = 100
        try {
          sdk?.game.loadingStop()
          gp?.lifecycle.loading(100)
          await gp?.lifecycle.loaded()
          loaded = true
        } catch { /* Continue without ads when the host is unavailable. */ }
      }
      progress?.remove()
    },
    playing(active: boolean) {
      notify(active)
      if (gp && loaded && active && !started) {
        started = true
        gp.lifecycle.gameStart()
      }
    },
    async nextRound(next: () => void) {
      if (paused || ad) return
      if (gp && started) {
        ad = true
        freeze(true)
        try {
          await gp.ads.interstitial()
        } catch { /* Unavailable and cancelled ads never cost a turn. */ }
        finally {
          ad = false
          freeze(paused)
        }
      }
      next()
    },
    save() {
      try {
        store?.setItem(key, JSON.stringify(data))
      } catch {
        /* Still playable in memory. */
      }
    },
  }
}
