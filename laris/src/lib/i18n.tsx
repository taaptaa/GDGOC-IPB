import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  ActivityCategory,
  CampaignStatus,
  MenuCategory,
  OrderType,
  PageId,
  PaymentMethodPurchase,
  PosPaymentMethod,
  PurchasePaymentStatus,
  RoleId,
  SuggestionStatus,
} from '../types';
import type { StockStatus } from './format';

export type Language = 'id' | 'en';

export const LANG_STORAGE_KEY = 'laris_lang';

export function getSavedLanguage(): Language {
  if (typeof window === 'undefined') return 'id';
  try {
    const raw = window.localStorage.getItem(LANG_STORAGE_KEY);
    return raw === 'en' ? 'en' : 'id';
  } catch {
    return 'id';
  }
}

export function setSavedLanguage(lang: Language): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // ignore quota errors
  }
  document.documentElement.lang = lang;
}

export interface LocalizedRoleMeta {
  title: string;
  shortLabel: string;
  subtitle: string;
  description: string;
  features: string[];
}

export const ROLE_TEXT: Record<Language, Record<RoleId, LocalizedRoleMeta>> = {
  id: {
    owner: {
      title: 'Pemilik Usaha',
      shortLabel: 'Pemilik',
      subtitle: 'Pengambil Keputusan Utama',
      description:
        'Pantau omzet, laba kotor, stok menipis, persetujuan belanja PO, kampanye promo, dan pengaturan usaha.',
      features: [
        'Akses penuh 12 menu operasional',
        'Setujui belanja PO & kampanye promo',
        'Laporan laba kotor & jurnal SAK EMKM',
      ],
    },
    logistik: {
      title: 'Stok & Pembelian',
      shortLabel: 'Logistik',
      subtitle: 'Bahan Baku & Nota Belanja',
      description:
        'Kelola stok bahan, tinjau saran isi ulang, catat faktur pembelian SAK EMKM, resep, dan perubahan stok.',
      features: [
        'Pantau stok & perkiraan hari habis',
        'Faktur & jurnal otomatis SAK EMKM',
        'Atur takaran resep & poster menu',
      ],
    },
    marketing: {
      title: 'Pemasaran',
      shortLabel: 'Pemasaran',
      subtitle: 'Promo & Konten Visual',
      description:
        'Jalankan promo dari data penjualan atau bahan hampir kedaluwarsa, lalu buat poster siap tayang.',
      features: [
        'Saran promo cepat dari data nyata',
        'Studio poster berlapis + caption',
        'Laporan performa menu & periode',
      ],
    },
    kasir: {
      title: 'Kasir',
      shortLabel: 'Kasir',
      subtitle: 'Transaksi & Layani Pelanggan',
      description:
        'Layani pesanan makan di tempat & bawa pulang, potong stok otomatis dari resep, dan cetak struk.',
      features: [
        'Bayar cepat & pilihan uang tunai pas',
        'Cek stok resep otomatis saat memesan',
        'Riwayat & cetak ulang struk',
      ],
    },
  },
  en: {
    owner: {
      title: 'Business Owner',
      shortLabel: 'Owner',
      subtitle: 'Primary Decision Maker',
      description:
        'Track revenue, gross profit, low stock, PO purchase approvals, promo campaigns, and business settings.',
      features: [
        'Full access to all 12 operational modules',
        'Approve PO restocks & promo campaigns',
        'Gross profit analytics & SAK EMKM journal',
      ],
    },
    logistik: {
      title: 'Inventory & Purchasing',
      shortLabel: 'Inventory',
      subtitle: 'Stock & Supplier Invoices',
      description:
        'Manage ingredient stock, review restock ideas, record SAK EMKM invoices, recipes, and stock updates.',
      features: [
        'Track stock & estimated days remaining',
        'Auto invoices & SAK EMKM journal',
        'Manage recipe portions & menu posters',
      ],
    },
    marketing: {
      title: 'Marketing',
      shortLabel: 'Marketing',
      subtitle: 'Promos & Visual Content',
      description:
        'Launch promotions from sales drops or near-expiry stock, and create ready-to-post posters.',
      features: [
        'Quick promo ideas from live store data',
        'Layered poster studio + ready captions',
        'Menu & period performance reports',
      ],
    },
    kasir: {
      title: 'Cashier',
      shortLabel: 'Cashier',
      subtitle: 'Front-Desk Orders & Billing',
      description:
        'Handle dine-in & takeaway orders with automatic recipe stock deduction and receipt printing.',
      features: [
        'Fast checkout & smart cash buttons',
        'Real-time recipe stock checks',
        'Order history & reprint receipts',
      ],
    },
  },
};

export const PAGE_TEXT: Record<Language, Record<PageId, string>> = {
  id: {
    ringkasan: 'Ringkasan',
    stok: 'Daftar stok',
    'saran-beli': 'Saran pembelian',
    pembelian: 'Catatan pembelian',
    takaran: 'Takaran menu',
    mutasi: 'Perubahan stok',
    pemasaran: 'Pemasaran',
    kasir: 'Kasir',
    riwayat: 'Riwayat bayar',
    aktivitas: 'Aktivitas usaha',
    laporan: 'Laporan',
    pengaturan: 'Pengaturan',
  },
  en: {
    ringkasan: 'Overview',
    stok: 'Stock list',
    'saran-beli': 'Restock ideas',
    pembelian: 'Purchases',
    takaran: 'Menu recipes',
    mutasi: 'Stock changes',
    pemasaran: 'Marketing',
    kasir: 'Cashier',
    riwayat: 'Payment history',
    aktivitas: 'Activity log',
    laporan: 'Reports',
    pengaturan: 'Settings',
  },
};

export const GROUP_TEXT: Record<Language, Record<string, string>> = {
  id: {
    utama: 'Utama',
    penjualan: 'Penjualan & Kasir',
    inventaris: 'Stok & Pembelian',
    'menu-promo': 'Menu & Pemasaran',
    'laporan-sistem': 'Laporan & Sistem',
  },
  en: {
    utama: 'Main',
    penjualan: 'Sales & Cashier',
    inventaris: 'Stock & Purchasing',
    'menu-promo': 'Menu & Marketing',
    'laporan-sistem': 'Reports & System',
  },
};

export function labelStockStatus(status: StockStatus, lang: Language): string {
  if (lang === 'id') return status;
  if (status === 'Aman') return 'Safe';
  if (status === 'Menipis') return 'Low';
  return 'Critical';
}

export function labelSuggestionStatus(status: SuggestionStatus, lang: Language): string {
  if (lang === 'id') return status;
  if (status === 'Menunggu') return 'Pending';
  if (status === 'Disetujui') return 'Approved';
  if (status === 'Ditolak') return 'Rejected';
  return 'Completed';
}

export function labelCampaignStatus(status: CampaignStatus, lang: Language): string {
  if (lang === 'id') return status;
  if (status === 'Menunggu') return 'Pending';
  if (status === 'Disetujui') return 'Approved';
  return 'Rejected';
}

export function labelPaymentMethodPurchase(m: PaymentMethodPurchase, lang: Language): string {
  if (lang === 'id') return m;
  return m === 'Tunai' ? 'Cash' : 'Credit';
}

export function labelPurchasePaymentStatus(s: PurchasePaymentStatus, lang: Language): string {
  if (lang === 'id') return s;
  return s === 'Lunas' ? 'Paid' : 'Unpaid';
}

export function labelOrderType(t: OrderType, lang: Language): string {
  if (lang === 'id') return t;
  return t === 'Makan di tempat' ? 'Dine in' : 'Takeaway';
}

export function labelPosPayment(m: PosPaymentMethod, lang: Language): string {
  if (lang === 'id') return m;
  if (m === 'Tunai') return 'Cash';
  if (m === 'Debit') return 'Debit';
  return 'QRIS';
}

export function labelMenuCategory(cat: MenuCategory | 'Semua', lang: Language): string {
  if (lang === 'id') return cat;
  switch (cat) {
    case 'Semua':
      return 'All';
    case 'Kopi':
      return 'Coffee';
    case 'Non-kopi':
      return 'Non-coffee';
    case 'Makanan':
      return 'Food';
    case 'Paket':
      return 'Bundles';
  }
}

export function labelActivityCategory(cat: ActivityCategory, lang: Language): string {
  if (lang === 'id') return cat;
  switch (cat) {
    case 'kasir':
      return 'cashier';
    case 'stok':
      return 'stock';
    case 'pembelian':
      return 'purchases';
    case 'pemasaran':
      return 'marketing';
    case 'menu':
      return 'menu';
    case 'sistem':
      return 'system';
  }
}

export function labelUnit(unit: string, lang: Language): string {
  if (lang === 'id') return unit;
  if (unit === 'kemasan') return 'pack';
  return unit;
}

export function labelDemoName(role: RoleId, lang: Language): string {
  if (lang === 'en') {
    if (role === 'owner') return 'Demo Owner';
    if (role === 'logistik') return 'Demo Inventory Staff';
    if (role === 'marketing') return 'Demo Marketing Team';
    return 'Demo Cashier';
  }
  if (role === 'owner') return 'Pemilik Demo';
  if (role === 'logistik') return 'Staf Logistik Demo';
  if (role === 'marketing') return 'Tim Pemasaran Demo';
  return 'Kasir Demo';
}

export function formatDateByLang(dateStr: string, lang: Language): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return dt.toLocaleDateString(lang === 'en' ? 'en-US' : 'id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatTimeByLang(iso: string, lang: Language): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleTimeString(lang === 'en' ? 'en-US' : 'id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatCompactRpByLang(value: number, lang: Language): string {
  const abs = Math.abs(value);
  if (lang === 'en') {
    if (abs >= 1_000_000) return `Rp${(value / 1_000_000).toFixed(1)}M`;
    if (abs >= 1_000) return `Rp${Math.round(value / 1_000)}K`;
  } else {
    if (abs >= 1_000_000) return `Rp${(value / 1_000_000).toFixed(1).replace('.', ',')} jt`;
    if (abs >= 1_000) return `Rp${Math.round(value / 1_000)} rb`;
  }
  const rounded = Math.round(Number.isFinite(value) ? value : 0);
  const absStr = Math.abs(rounded).toLocaleString('id-ID');
  return rounded < 0 ? `-Rp${absStr}` : `Rp${absStr}`;
}

interface LanguageContextValue {
  lang: Language;
  setLang: (next: Language) => void;
  t: (idText: string, enText: string) => string;
  roleText: (role: RoleId) => LocalizedRoleMeta;
  pageLabel: (pageId: PageId) => string;
  groupLabel: (groupId: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => getSavedLanguage());

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === LANG_STORAGE_KEY) {
        setLangState(e.newValue === 'en' ? 'en' : 'id');
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    setSavedLanguage(next);
  }, []);

  const t = useCallback(
    (idText: string, enText: string) => (lang === 'en' ? enText : idText),
    [lang]
  );

  const roleText = useCallback((role: RoleId) => ROLE_TEXT[lang][role], [lang]);
  const pageLabel = useCallback((pageId: PageId) => PAGE_TEXT[lang][pageId], [lang]);
  const groupLabel = useCallback(
    (groupId: string) => GROUP_TEXT[lang][groupId] || groupId,
    [lang]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({ lang, setLang, t, roleText, pageLabel, groupLabel }),
    [lang, setLang, t, roleText, pageLabel, groupLabel]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      lang: 'id',
      setLang: () => undefined,
      t: (idText) => idText,
      roleText: (role) => ROLE_TEXT.id[role],
      pageLabel: (pageId) => PAGE_TEXT.id[pageId],
      groupLabel: (groupId) => GROUP_TEXT.id[groupId] || groupId,
    };
  }
  return ctx;
}
