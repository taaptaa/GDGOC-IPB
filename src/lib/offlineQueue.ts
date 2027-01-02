const QUEUE_KEY = 'laris_offline_sync_queue_v1';
const SIM_OFFLINE_KEY = 'laris_simulated_offline_v1';

export interface OfflineSyncItem {
  id: string;
  receiptNo: string;
  total: number;
  createdAtIso: string;
}

export function getSimulatedOffline(): boolean {
  if (typeof window === 'undefined') return false;
  return window.localStorage.getItem(SIM_OFFLINE_KEY) === '1';
}

export function setSimulatedOffline(val: boolean): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(SIM_OFFLINE_KEY, val ? '1' : '0');
}

export function readOfflineQueue(): OfflineSyncItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeOfflineQueue(items: OfflineSyncItem[]): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(QUEUE_KEY, JSON.stringify(items.slice(0, 200)));
}

export function enqueueOfflineTransaction(item: OfflineSyncItem): OfflineSyncItem[] {
  const current = readOfflineQueue().filter((x) => x.id !== item.id);
  const next = [item, ...current];
  writeOfflineQueue(next);
  return next;
}

export async function flushOfflineQueue(): Promise<{ syncedIds: string[]; remaining: OfflineSyncItem[] }> {
  const queue = readOfflineQueue();
  if (queue.length === 0) return { syncedIds: [], remaining: [] };

  const res = await fetch('/api/sync/transactions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids: queue.map((q) => q.id) }),
  });
  if (!res.ok) {
    throw new Error('Server sinkronisasi belum merespons.');
  }
  const data = await res.json();
  const syncedSet = new Set<string>(Array.isArray(data?.syncedIds) ? data.syncedIds : []);
  const remaining = queue.filter((q) => !syncedSet.has(q.id));
  writeOfflineQueue(remaining);
  return { syncedIds: Array.from(syncedSet), remaining };
}
