import fs from 'fs';

const DEFAULT_MAX_ENTRIES = 500;

class CacheService {
  constructor(maxEntries = DEFAULT_MAX_ENTRIES) {
    this.maxEntries = maxEntries;
    this.store = new Map();
    this.inFlight = new Map();
  }

  get(key, expectedVersion = null) {
    const entry = this.store.get(key);
    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }

    if (expectedVersion !== null && entry.version !== expectedVersion) {
      this.store.delete(key);
      return null;
    }

    // Refresh insertion order for LRU eviction
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  set(key, value, ttlMs, version = null) {
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }

    this.store.set(key, {
      value,
      version,
      expiresAt: Date.now() + ttlMs
    });
    return value;
  }

  /**
   * Returns cached value if valid, or executes computeFn once for concurrent callers.
   */
  async getOrCompute(key, { ttlMs, version = null } = {}, computeFn) {
    const cached = this.get(key, version);
    if (cached !== null) {
      return { value: cached, hit: true };
    }

    const existingPromise = this.inFlight.get(key);
    if (existingPromise) {
      const value = await existingPromise;
      return { value, hit: true };
    }

    const promise = (async () => {
      const result = await computeFn();
      this.set(key, result, ttlMs, version);
      return result;
    })();

    this.inFlight.set(key, promise);
    try {
      const value = await promise;
      return { value, hit: false };
    } finally {
      this.inFlight.delete(key);
    }
  }

  invalidate(prefixOrKey) {
    for (const key of this.store.keys()) {
      if (key === prefixOrKey || key.startsWith(prefixOrKey)) {
        this.store.delete(key);
      }
    }
  }

  clear() {
    this.store.clear();
  }

  /**
   * Builds a lightweight mtime signature for a list of files without reading their contents.
   */
  getFilesSignature(filePaths) {
    return filePaths
      .map((filePath) => {
        try {
          return `${filePath}:${fs.statSync(filePath).mtimeMs}`;
        } catch {
          return `${filePath}:missing`;
        }
      })
      .join('|');
  }
}

const cacheService = new CacheService();
export default cacheService;
