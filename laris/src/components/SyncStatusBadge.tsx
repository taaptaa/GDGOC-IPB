import React, { useEffect, useState } from 'react';
import { Cloud, CloudOff } from 'lucide-react';

export function SyncStatusBadge({ compact = false }: { compact?: boolean }) {
  const [online, setOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <span
      title={
        online
          ? 'Terhubung ke Cloud Firestore (cache offline aktif)'
          : 'Mode offline aktif: transaksi disimpan lokal di IndexedDB dan akan sinkron otomatis saat online'
      }
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
        online
          ? 'border-[#34D399]/35 bg-[#34D399]/10 text-[#34D399]'
          : 'border-[#FBBF24]/45 bg-[#FBBF24]/15 text-[#FBBF24]'
      }`}
    >
      {online ? <Cloud className="h-3.5 w-3.5 shrink-0" /> : <CloudOff className="h-3.5 w-3.5 shrink-0" />}
      {!compact && <span>{online ? 'Online · Sync' : 'Offline · Lokal'}</span>}
    </span>
  );
}
