/**
 * Module de cache (sessionStorage avec repli en mémoire).
 * Aucun cookie utilisé. Si sessionStorage est bloqué (anti-cookies, iframe tierce),
 * on bascule automatiquement sur une Map en mémoire, sans erreur.
 */
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 heure
const memoryStore = new Map();
let storage = null;
let keyPrefix = "ecna:";

function detectStorage() {
  try {
    const testKey = "__ecna_test__";
    window.sessionStorage.setItem(testKey, "1");
    window.sessionStorage.removeItem(testKey);
    return window.sessionStorage;
  } catch (error) {
    console.warn(
      "sessionStorage indisponible, utilisation d'un cache en mémoire.",
      error,
    );
    return null;
  }
}

function initCache(projectId, userId) {
  keyPrefix = `ecna:${projectId}:${userId}:`;
  storage = detectStorage();
}

function readRaw(fullKey) {
  try {
    if (storage) return storage.getItem(fullKey);
  } catch (e) {
    /* repli mémoire */
  }
  return memoryStore.get(fullKey) ?? null;
}

function getCached(key) {
  const raw = readRaw(keyPrefix + key);
  if (!raw) return null;
  try {
    const entry = JSON.parse(raw);
    if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
      removeCached(key);
      return null;
    }
    return entry.data;
  } catch (e) {
    removeCached(key);
    return null;
  }
}

function setCached(key, data) {
  const fullKey = keyPrefix + key;
  const raw = JSON.stringify({ timestamp: Date.now(), data });
  try {
    if (storage) {
      storage.setItem(fullKey, raw);
      return;
    }
  } catch (error) {
    console.warn(
      "Écriture sessionStorage impossible (quota ?), repli en mémoire.",
      error,
    );
  }
  memoryStore.set(fullKey, raw);
}

function removeCached(key) {
  const fullKey = keyPrefix + key;
  try {
    if (storage) storage.removeItem(fullKey);
  } catch (e) {
    /* ignore */
  }
  memoryStore.delete(fullKey);
}

function clearProjectCache() {
  try {
    if (storage) {
      Object.keys(storage)
        .filter((k) => k.startsWith(keyPrefix))
        .forEach((k) => storage.removeItem(k));
    }
  } catch (e) {
    /* ignore */
  }
  for (const k of [...memoryStore.keys()]) {
    if (k.startsWith(keyPrefix)) memoryStore.delete(k);
  }
}

export { initCache, getCached, setCached, removeCached, clearProjectCache };
