import { StorageClient, StorageType, storageClient } from "@/lib/storage-client";

/**
 * Storage Service built on top of StorageClient's getter and setter methods.
 * Handles both raw string entries and JSON-serialized values safely.
 */
export class StorageService {
  constructor(private readonly client: StorageClient = storageClient) {}

  getItem(key: string, type: StorageType = "local"): string | null {
    return this.client.getItem(key, type);
  }

  setItem(key: string, value: string, type: StorageType = "local"): void {
    this.client.setItem(key, value, type);
  }

  get<T>(key: string, type: StorageType = "local"): T | null {
    const raw = this.client.getItem(key, type);
    if (raw === null) return null;

    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  set<T>(key: string, value: T, type: StorageType = "local"): void {
    try {
      this.client.setItem(key, JSON.stringify(value), type);
    } catch {
      // Ignore serialization errors
    }
  }

  removeItem(key: string, type: StorageType = "local"): void {
    this.client.removeItem(key, type);
  }

  remove(key: string, type: StorageType = "local"): void {
    this.removeItem(key, type);
  }

  clear(type: StorageType = "local"): void {
    this.client.clear(type);
  }
}

export const storageService = new StorageService(storageClient);
