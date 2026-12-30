import type { SavedTake, StudioDraft } from "../types";

const DB_NAME = "cadence_studio_db";
const DB_VERSION = 1;
const TAKES_STORE = "takes";
const DRAFT_KEY = "cadence_studio_draft_v1";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(TAKES_STORE)) {
        db.createObjectStore(TAKES_STORE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Failed to open IndexedDB"));
  });
}

export async function listSavedTakes(): Promise<SavedTake[]> {
  try {
    const db = await openDatabase();
    return await new Promise<SavedTake[]>((resolve, reject) => {
      const tx = db.transaction(TAKES_STORE, "readonly");
      tx.oncomplete = () => db.close();
      tx.onabort = () => db.close();
      tx.onerror = () => db.close();
      const store = tx.objectStore(TAKES_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = (req.result as SavedTake[]) || [];
        items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        resolve(items);
      };
      req.onerror = () => reject(req.error || new Error("Failed to read takes"));
    });
  } catch {
    return [];
  }
}

export async function saveTake(take: SavedTake): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(TAKES_STORE, "readwrite");
      tx.oncomplete = () => db.close();
      tx.onabort = () => db.close();
      tx.onerror = () => db.close();
      const store = tx.objectStore(TAKES_STORE);
      const req = store.put(take);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error || new Error("Failed to save take"));
    });
  } catch {
    // Storage quota or private browsing restriction; audio remains playable in session.
  }
}

export async function deleteSavedTake(id: string): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(TAKES_STORE, "readwrite");
      tx.oncomplete = () => db.close();
      tx.onabort = () => db.close();
      tx.onerror = () => db.close();
      const store = tx.objectStore(TAKES_STORE);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error || new Error("Failed to delete take"));
    });
  } catch {
    // Ignore deletion failure in restricted environments.
  }
}

export function loadStudioDraft(): Partial<StudioDraft> | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as Partial<StudioDraft>) : null;
  } catch {
    return null;
  }
}

export function saveStudioDraft(draft: StudioDraft): void {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors cleanly.
  }
}
