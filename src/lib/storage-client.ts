export type StorageType = "local" | "session";

/**
 * Low-level browser storage client that safely gets, sets, removes,
 * and clears items in localStorage or sessionStorage.
 */
export class StorageClient {
  private getStorage(type: StorageType = "local"): Storage | null {
    if (typeof window === "undefined") {
      return null;
    }

    try {
      return type === "session" ? window.sessionStorage : window.localStorage;
    } catch {
      return null;
    }
  }

  getItem(key: string, type: StorageType = "local"): string | null {
    const storage = this.getStorage(type);
    if (!storage) return null;

    try {
      return storage.getItem(key);
    } catch {
      return null;
    }
  }

  setItem(key: string, value: string, type: StorageType = "local"): void {
    const storage = this.getStorage(type);
    if (!storage) return;

    try {
      storage.setItem(key, value);
    } catch {
      // Ignore storage quota or access errors
    }
  }

  removeItem(key: string, type: StorageType = "local"): void {
    const storage = this.getStorage(type);
    if (!storage) return;

    try {
      storage.removeItem(key);
    } catch {
      // Ignore storage access errors
    }
  }

  clear(type: StorageType = "local"): void {
    const storage = this.getStorage(type);
    if (!storage) return;

    try {
      storage.clear();
    } catch {
      // Ignore storage access errors
    }
  }
}

export const storageClient = new StorageClient();
