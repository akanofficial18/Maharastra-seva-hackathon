import type {
  ColdChainEvidenceType,
  ColdChainMethod,
  FieldSampleDispatch,
  SampleJourneyStage,
} from '../types/hvisa.ts';

export type OfflineItemSyncStatus = 'PENDING' | 'SYNCING' | 'CONFLICT' | 'FAILED';

export interface OfflineDispatchDraft {
  localId: string;
  sampleCode: string;
  sampleType: string;
  clusterId: string;
  experimentId: string | null;
  villageName: string;
  chwId: string;
  collectedAt: string;
  coldChainMethod: ColdChainMethod;
  transitHours: number;
  coldChainIntact: boolean;
  coldChainEvidenceType: ColdChainEvidenceType;
  recordedTemperatureC: number | null;
  sensorDeviceId: string;
  initialStage: SampleJourneyStage;
  notes: string;
  syncStatus: OfflineItemSyncStatus;
  errorMessage?: string | null;
  conflictServerRecord?: FieldSampleDispatch | null;
  retryCount: number;
  queuedAt: string;
}

const DB_NAME = 'sukshmavedh_offline_v1';
const DB_VERSION = 1;
const STORE_NAME = 'dispatch_queue';
const LEGACY_LOCALSTORAGE_KEY = 'hvisa_tribal_offline_queue_v1';

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined' && indexedDB !== null;
}

function openOfflineDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'localId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB offline store'));
  });
}

function normalizeDraft(raw: Partial<OfflineDispatchDraft>): OfflineDispatchDraft {
  return {
    localId: raw.localId || `off-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    sampleCode: String(raw.sampleCode || '').trim().toUpperCase(),
    sampleType: String(raw.sampleType || 'Anonymized clinical swab'),
    clusterId: String(raw.clusterId || ''),
    experimentId: raw.experimentId ?? null,
    villageName: String(raw.villageName || ''),
    chwId: String(raw.chwId || ''),
    collectedAt: raw.collectedAt || new Date().toISOString(),
    coldChainMethod: raw.coldChainMethod || 'ICE_BOX_2_8C',
    transitHours: Number(raw.transitHours ?? 0),
    coldChainIntact: raw.coldChainIntact !== undefined ? Boolean(raw.coldChainIntact) : true,
    coldChainEvidenceType: raw.coldChainEvidenceType || 'MANUAL_CONFIRMATION',
    recordedTemperatureC:
      raw.recordedTemperatureC !== undefined && raw.recordedTemperatureC !== null
        ? Number(raw.recordedTemperatureC)
        : null,
    sensorDeviceId: String(raw.sensorDeviceId || ''),
    initialStage: raw.initialStage || 'IN_TRANSIT',
    notes: String(raw.notes || ''),
    syncStatus: raw.syncStatus || 'PENDING',
    errorMessage: raw.errorMessage ?? null,
    conflictServerRecord: raw.conflictServerRecord ?? null,
    retryCount: Number(raw.retryCount ?? 0),
    queuedAt: raw.queuedAt || new Date().toISOString(),
  };
}

export async function loadOfflineDispatchQueue(): Promise<{
  items: OfflineDispatchDraft[];
  storageBackend: 'indexeddb' | 'localstorage_fallback';
}> {
  if (!hasIndexedDb()) {
    try {
      const raw = localStorage.getItem(LEGACY_LOCALSTORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return {
        items: Array.isArray(parsed) ? parsed.map(normalizeDraft) : [],
        storageBackend: 'localstorage_fallback',
      };
    } catch {
      return { items: [], storageBackend: 'localstorage_fallback' };
    }
  }

  try {
    const db = await openOfflineDb();
    const items = await new Promise<OfflineDispatchDraft[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result as Partial<OfflineDispatchDraft>[]).map(normalizeDraft));
      req.onerror = () => reject(req.error);
    });
    db.close();

    // One-time migration from legacy localStorage queue if present
    try {
      const legacyRaw = localStorage.getItem(LEGACY_LOCALSTORAGE_KEY);
      if (legacyRaw) {
        const legacyParsed = JSON.parse(legacyRaw);
        if (Array.isArray(legacyParsed) && legacyParsed.length > 0) {
          const existingCodes = new Set(items.map((i) => i.sampleCode));
          const migrated = legacyParsed
            .map(normalizeDraft)
            .filter((i) => i.sampleCode && !existingCodes.has(i.sampleCode));
          if (migrated.length > 0) {
            const combined = [...migrated, ...items];
            await saveOfflineDispatchQueue(combined);
            localStorage.removeItem(LEGACY_LOCALSTORAGE_KEY);
            return { items: combined, storageBackend: 'indexeddb' };
          }
        }
        localStorage.removeItem(LEGACY_LOCALSTORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }

    items.sort((a, b) => b.queuedAt.localeCompare(a.queuedAt));
    return { items, storageBackend: 'indexeddb' };
  } catch {
    return { items: [], storageBackend: 'localstorage_fallback' };
  }
}

export async function saveOfflineDispatchQueue(items: OfflineDispatchDraft[]): Promise<void> {
  if (!hasIndexedDb()) {
    try {
      localStorage.setItem(LEGACY_LOCALSTORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
    return;
  }

  const db = await openOfflineDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.clear();
    for (const item of items) {
      store.put(item);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to persist IndexedDB offline queue'));
  });
  db.close();
}
