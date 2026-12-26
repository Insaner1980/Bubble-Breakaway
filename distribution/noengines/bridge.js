// No Engines v1. The host supplies the SDK. No creator credentials belong in the game.
async function openNoEngines(key, freeze) {
  const sdk = window.NoEngines;
  let storage;
  try { storage = window.localStorage; } catch { /* Sandboxed player. */ }
  let readFailed = false;
  function read(k) {
    try { return storage?.getItem(k) ?? null; } catch { readFailed = true; return null; }
  }
  function write(k, value) {
    try {
      if (!storage || readFailed) return false;
      storage.setItem(k, value);
      return true;
    } catch { return false; }
  }
  function bounded(operation) {
    let timer;
    return Promise.race([operation, new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error("No Engines unavailable")), 5000);
    })]).finally(() => clearTimeout(timer));
  }

  let paused = false, exited = false;
  function updatePause() { freeze(exited || paused || document.hidden); }
  document.addEventListener("visibilitychange", updatePause);
  let player;
  try {
    if (sdk) {
      player = await bounded(sdk.init());
      sdk.onLifecycle(event => {
        if (event === "exit") exited = true;
        if (event === "pause" || event === "resume") paused = event === "pause";
        updatePause();
      });
    }
  } catch { /* Keep playing locally. */ }
  updatePause();
  const connected = player?.id != null;
  const slot = connected ? key + ":noengines:" + player.id : key;
  const pendingKey = slot + ":pending";
  let value = read(slot);
  let device = null;
  let conflict = false, blocked = false;
  const saves = connected ? sdk.saves : null;
  const saveId = "game-v1";
  // A local write that did not reach the device SDK can be retried only
  // against the same snapshot. Never silently replace a restored save.
  if (saves) {
    try {
      device = await bounded(saves.get(saveId));
      if (device !== null && typeof device !== "string") throw Error("Unexpected save");
      const pending = read(pendingKey);
      if (pending && value !== null && value !== device) {
        conflict = JSON.parse(pending).base !== device;
      } else if (device !== null) {
        value = device;
        write(slot, value);
        write(pendingKey, "");
      } else if (value === null) {
        const owner = read(key + ":imported");
        const legacy = !owner || owner === slot ? read(key) : null;
        if (legacy !== null) {
          // Reserve the import for this player before copying it. Only they may retry.
          if ((!owner && !write(key + ":imported", slot)) || !write(slot, legacy)) readFailed = true;
          else value = legacy;
        }
      }
    } catch {
      blocked = true;
      if (!read(pendingKey)) write(pendingKey, JSON.stringify({base: value}));
    }
  }

  let saving, syncing = false, writeFailed = false;
  function flush() {
    if (!saves || blocked || conflict || saving || value === null || value === device) return saving;
    saving = Promise.resolve().then(async () => {
      try {
        while (value !== device) {
          const next = value;
          const current = await saves.get(saveId);
          if (current !== device && current !== next) { conflict = true; break; }
          if (current !== next) await saves.set(saveId, next);
          device = next;
          write(pendingKey, value === device ? "" : JSON.stringify({base: device}));
        }
      } catch {
        // Keep the pending snapshot for the next checkpoint or explicit sync.
      } finally { saving = undefined; }
    });
    return saving;
  }
  const store = {
    getItem(k) {
      if (k !== key) return null;
      if (readFailed) throw Error("Storage unavailable");
      return value;
    },
    setItem(k, next) {
      if (k !== key || readFailed) throw Error("Storage unavailable");
      const online = saves && !blocked && !conflict;
      // During a conflict keep the original base across reopens, even as play continues.
      const needsMarker = online || (conflict && !read(pendingKey));
      if (needsMarker && storage && !write(pendingKey, JSON.stringify({base: device}))) {
        writeFailed = true;
        throw Error("Storage unavailable");
      }
      if (!write(slot, next) && !online) throw Error("Storage unavailable");
      writeFailed = false;
      value = next;
      if (online) flush();
    }
  };

  async function checkDevice() {
    while (!conflict) {
      await flush();
      const expected = device;
      const current = await saves.get(saveId);
      // A checkpoint can finish while this read is still returning the previous save.
      if (saving || expected !== device) continue;
      if (current !== expected) conflict = true;
      return;
    }
  }

  async function backup() {
    if (!connected) return "No Engines is unavailable. Reopen the game to reconnect.";
    if (!player.signedIn) return "Sign in to No Engines and reopen the game to back up your progress.";
    if (blocked || readFailed || !saves) return "Backup unavailable. Reopen the game to reconnect.";
    if (writeFailed) return "Device save unavailable. Please try again.";
    if (syncing) return "Backup in progress.";
    syncing = true;
    try {
      await checkDevice();
      if (conflict) return "Two saves found. Your local game was kept. Check your No Engines saves before restoring.";
      if (device !== value) return "Device save unavailable. Please try again.";
      if (value === null) return "Play a turn first, then try again.";
      // Only a player action may open the platform's backup consent flow.
      await saves.sync();
      const state = await saves.status();
      if (!state?.conflict) await checkDevice();
      if (state?.conflict || conflict) {
        conflict = true;
        return "Saves differ. Check your No Engines saves before continuing.";
      }
      return "Backup requested. Check No Engines for its status.";
    } catch (e) {
      return e?.code === "cancelled" ? "Backup cancelled." : "Backup not confirmed. Your local progress is unchanged.";
    } finally { syncing = false; }
  }

  // Coalesce updates while a request is pending. Replaying a checkpoint
  // is safe: achievements unlock once and boards retain only the maximum.
  const earned = new Set(), high = new Map(), wanted = new Set(), scores = new Map();
  let sending = false, lastScores = -Infinity, timer, retryAfter = 0;
  async function send() {
    if (sending || !player?.signedIn || exited || Date.now() < retryAfter) return;
    sending = true;
    try {
      for (const id of wanted) {
        await sdk.achievements.unlock(id);
        earned.add(id);
        wanted.delete(id);
      }
      if (!scores.size) return;
      const wait = lastScores + 5000 - Date.now();
      if (wait > 0) {
        clearTimeout(timer);
        timer = setTimeout(send, wait);
        return;
      }
      lastScores = Date.now();
      for (const [id, score] of scores) {
        await sdk.leaderboards.submit(id, score);
        high.set(id, score);
        if (scores.get(id) === score) scores.delete(id);
      }
    } catch (error) {
      // Recheck stored records at the next milestone; never spin on a failed request.
      retryAfter = error?.code === "cancelled" ? Infinity : Date.now() + 10000;
      return;
    }
    finally { sending = false; }
    if (wanted.size || scores.size) send();
  }
  function report(badges, records) {
    if (!player?.signedIn || conflict) return;
    for (const id of badges) if (!earned.has(id)) wanted.add(id);
    for (const [id, n] of Object.entries(records)) {
      if (Number.isSafeInteger(n) && n > (high.get(id) || 0)) scores.set(id, Math.max(scores.get(id) || 0, n));
    }
    if (wanted.size || scores.size) send();
  }
  function ready(stage, exitPosition) {
    document.documentElement.dataset.noEnginesReady = "";
    if (connected && sdk.setExitPosition) {
      let previous;
      function reposition() {
        const [x, y] = exitPosition();
        if (previous === x + ":" + y) return;
        previous = x + ":" + y;
        Promise.resolve().then(() => sdk.setExitPosition(x, y)).catch(() => {});
      }
      new ResizeObserver(reposition).observe(stage);
      window.addEventListener("resize", reposition);
      reposition();
    }
  }
  return {store, report, backup, ready};
}
