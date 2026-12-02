// Persistent Client Cache (IndexedDB + localStorage fallback), Request Deduplication & Retry

const DB_NAME = 'georenew_ai_cache_v1';
const STORE_NAME = 'api_cache';
const LS_PREFIX = 'georenew_cache_v1_';

interface CacheRecord<T> {
  key: string;
  value: T;
  storedAt: number;
  expiresAt: number;
}

const memoryCache = new Map<string, CacheRecord<unknown>>();
const inflightRequests = new Map<string, Promise<unknown>>();

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function getCachedEntry<T>(
  key: string,
  allowExpired: boolean = false
): Promise<{ value: T; storedAt: number; isExpired: boolean } | null> {
  const now = Date.now();

  // 1. In-memory lookup
  const mem = memoryCache.get(key) as CacheRecord<T> | undefined;
  if (mem) {
    const expired = now > mem.expiresAt;
    if (!expired || allowExpired) {
      return { value: mem.value, storedAt: mem.storedAt, isExpired: expired };
    }
  }

  // 2. IndexedDB lookup
  const db = await openDb();
  if (db) {
    try {
      const record = await new Promise<CacheRecord<T> | undefined>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const getReq = store.get(key);
        getReq.onsuccess = () => resolve(getReq.result as CacheRecord<T> | undefined);
        getReq.onerror = () => resolve(undefined);
      });
      if (record) {
        memoryCache.set(key, record);
        const expired = now > record.expiresAt;
        if (!expired || allowExpired) {
          return { value: record.value, storedAt: record.storedAt, isExpired: expired };
        }
      }
    } catch {
      // Fall through to localStorage
    }
  }

  // 3. localStorage fallback
  try {
    const raw = localStorage.getItem(LS_PREFIX + key);
    if (raw) {
      const record = JSON.parse(raw) as CacheRecord<T>;
      memoryCache.set(key, record);
      const expired = now > record.expiresAt;
      if (!expired || allowExpired) {
        return { value: record.value, storedAt: record.storedAt, isExpired: expired };
      }
    }
  } catch {
    // Ignore storage read errors
  }

  return null;
}

export async function setCachedEntry<T>(key: string, value: T, ttlMs: number): Promise<void> {
  const now = Date.now();
  const record: CacheRecord<T> = {
    key,
    value,
    storedAt: now,
    expiresAt: now + ttlMs
  };
  memoryCache.set(key, record);

  const db = await openDb();
  if (db) {
    try {
      await new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
      return;
    } catch {
      // Fall back to localStorage
    }
  }

  try {
    localStorage.setItem(LS_PREFIX + key, JSON.stringify(record));
  } catch {
    // Quota exceeded or disabled — in-memory cache remains active
  }
}

/**
 * Deduplicates identical concurrent requests so simultaneous component mounts share one HTTP call.
 */
export function deduplicateInFlight<T>(key: string, factory: () => Promise<T>): Promise<T> {
  const existing = inflightRequests.get(key) as Promise<T> | undefined;
  if (existing) return existing;

  const promise = factory().finally(() => {
    inflightRequests.delete(key);
  });
  inflightRequests.set(key, promise);
  return promise;
}

export interface FetchRetryOptions {
  timeoutMs?: number;
  retries?: number;
  retryDelayMs?: number;
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

/**
 * Fetch wrapper with AbortSignal propagation, timeout, and exponential backoff retries (including 429 rate limits).
 */
export async function fetchJsonWithRetry<T>(
  url: string,
  options: FetchRetryOptions = {}
): Promise<T> {
  const {
    timeoutMs = 8000,
    retries = 2,
    retryDelayMs = 600,
    signal,
    headers
  } = options;

  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    if (signal?.aborted) {
      throw new DOMException('Request aborted', 'AbortError');
    }

    const controller = new AbortController();
    const onExternalAbort = () => controller.abort();
    signal?.addEventListener('abort', onExternalAbort, { once: true });

    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        signal: controller.signal,
        headers
      });
      clearTimeout(timeoutId);
      signal?.removeEventListener('abort', onExternalAbort);

      if (response.status === 429 || response.status >= 500) {
        throw new Error(`HTTP ${response.status} from upstream API`);
      }

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return (await response.json()) as T;
    } catch (err: any) {
      clearTimeout(timeoutId);
      signal?.removeEventListener('abort', onExternalAbort);
      lastError = err;

      if (err?.name === 'AbortError' && signal?.aborted) {
        throw err; // Do not retry caller-initiated cancellation
      }

      if (attempt < retries) {
        const waitMs = retryDelayMs * Math.pow(2, attempt);
        await new Promise((res) => setTimeout(res, waitMs));
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Network request failed');
}
