// ============================================================================
// Couche HTTP générique de l'application.
//
// Toute la logique réseau (fetch, timeout, retries, throttle anti rate-limit,
// cache mémoire + localStorage) est centralisée ici. Les modules de données
// (jolpica.ts aujourd'hui, openf1.ts demain pour le live) ne font que décrire
// leurs endpoints et consommer `fetchCached`. Ajouter une source de données ne
// demande donc aucun changement dans les composants UI.
// ============================================================================

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
    /** Délai demandé par le serveur (en-tête Retry-After) en cas de 429. */
    public readonly retryAfterMs?: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface ApiResult<T> {
  data: T;
  /** true quand la donnée provient du cache (réseau indisponible ou TTL non atteinte). */
  fromCache: boolean;
}

export interface FetchOptions {
  /** force=true ignore le cache encore frais et relance un appel réseau. */
  force?: boolean;
  /** durée de validité du cache en ms (par défaut : calculée selon la saison). */
  ttlMs?: number;
}

const CACHE_PREFIX = 'f1tracker:v1:';
const TIMEOUT_MS = 12_000;
const MAX_ATTEMPTS = 3;
/** Espacement minimal entre deux requêtes réseau (Jolpica applique un rate limit). */
const REQUEST_GAP_MS = 300;

interface CacheEntry {
  ts: number;
  data: unknown;
}

const memoryCache = new Map<string, CacheEntry>();

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// File d'attente en série : espace les appels pour éviter les HTTP 429.
let queue: Promise<unknown> = Promise.resolve();
let lastRequestAt = 0;

function throttled<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const wait = REQUEST_GAP_MS - (Date.now() - lastRequestAt);
    if (wait > 0) await sleep(wait);
    lastRequestAt = Date.now();
    return task();
  });
  queue = run.catch(() => undefined);
  return run;
}

function readLocalCache(key: string): CacheEntry | undefined {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as CacheEntry) : undefined;
  } catch {
    return undefined;
  }
}

function writeCache(key: string, data: unknown): void {
  const entry: CacheEntry = { ts: Date.now(), data };
  memoryCache.set(key, entry);
  try {
    localStorage.setItem(key, JSON.stringify(entry));
  } catch {
    // Quota localStorage dépassé : le cache mémoire suffit pour la session.
  }
}

async function requestOnce(base: string, path: string): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(base + path, {
      signal: controller.signal,
      // Identifie l'application auprès de l'API (ignoré par les navigateurs,
      // utile hors navigateur) ; Jolpica recommande de s'identifier.
      headers: { Accept: 'application/json', 'User-Agent': 'f1-tracker/1.0 (application web client)' },
    });
    if (res.status === 429) {
      // Rate limit (Cloudflare) : on propage le délai demandé via Retry-After.
      const retryAfter = Number(res.headers.get('retry-after'));
      throw new ApiError('Trop de requêtes envoyées — patientez un instant.', 429, Number.isFinite(retryAfter) ? retryAfter * 1000 : 10_000);
    }
    if (!res.ok) throw new ApiError(`Le serveur a répondu HTTP ${res.status}`, res.status);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function requestWithRetry(base: string, path: string): Promise<unknown> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      return await throttled(() => requestOnce(base, path));
    } catch (err) {
      lastError = err;
      if (attempt < MAX_ATTEMPTS) {
        // Sur un rate limit (HTTP 429), on attend le délai indiqué par le serveur
        // (Retry-After, plafonné) ; sinon backoff court classique.
        const isRateLimited = err instanceof ApiError && err.status === 429;
        const wait = isRateLimited ? Math.min(err.retryAfterMs ?? 10_000, 12_000) : 400 * attempt;
        await sleep(wait);
      }
    }
  }
  throw lastError;
}

// TTL par défaut : la saison en cours peut évoluer (5 min), les saisons
// passées sont immuables (30 jours).
function defaultTtlMs(path: string): number {
  const currentYear = new Date().getFullYear();
  const match = path.match(/\/f1\/(\d{4}|current)/);
  const season = match ? (match[1] === 'current' ? currentYear : Number(match[1])) : currentYear;
  return season >= currentYear ? 5 * 60 * 1000 : 30 * 24 * 60 * 60 * 1000;
}

/**
 * fetchCached : tente le réseau, met la réponse en cache, puis en cas d'échec
 * retombe sur la dernière réponse réussie (mémoire puis localStorage). Si
 * aucune donnée n'est disponible, lève une ApiError (écran de retry côté UI).
 */
export async function fetchCached<T>(base: string, path: string, opts?: FetchOptions): Promise<ApiResult<T>> {
  const key = CACHE_PREFIX + base + path;
  const ttlMs = opts?.ttlMs ?? defaultTtlMs(path);

  if (!opts?.force) {
    const entry = memoryCache.get(key) ?? readLocalCache(key);
    if (entry && Date.now() - entry.ts < ttlMs) {
      return { data: entry.data as T, fromCache: true };
    }
  }

  try {
    const data = (await requestWithRetry(base, path)) as T;
    writeCache(key, data);
    return { data, fromCache: false };
  } catch (err) {
    const entry = memoryCache.get(key) ?? readLocalCache(key);
    if (entry) return { data: entry.data as T, fromCache: true };
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('La requête a expiré (délai dépassé).');
    }
    throw new ApiError('Connexion impossible — vérifiez votre réseau.');
  }
}
