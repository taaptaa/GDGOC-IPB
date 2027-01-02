export type RoleId = 'owner' | 'logistik' | 'marketing' | 'kasir';

export type PageId =
  | 'ringkasan'
  | 'stok'
  | 'saran-beli'
  | 'pembelian'
  | 'takaran'
  | 'mutasi'
  | 'pemasaran'
  | 'kasir'
  | 'riwayat'
  | 'aktivitas'
  | 'laporan'
  | 'pengaturan';

export interface RoleMeta {
  id: RoleId;
  title: string;
  shortLabel: string;
  subtitle: string;
  description: string;
  homePage: PageId;
  allowedPages: PageId[];
  features: string[];
}

export const ROLES: Record<RoleId, RoleMeta> = {
  owner: {
    id: 'owner',
    title: 'General Manager',
    shortLabel: 'Owner',
    subtitle: 'Pemilik & Pengambil Keputusan',
    description: 'Pantau omzet, laba kotor, stok kritis, persetujuan belanja, kampanye, dan pengaturan ruang usaha.',
    homePage: 'ringkasan',
    allowedPages: [
      'ringkasan',
      'stok',
      'saran-beli',
      'pembelian',
      'takaran',
      'mutasi',
      'pemasaran',
      'kasir',
      'riwayat',
      'aktivitas',
      'laporan',
      'pengaturan',
    ],
    features: ['Akses penuh 12 modul operasional', 'Persetujuan pembelian & kampanye', 'Analitik laba kotor & jurnal SAK EMKM'],
  },
  logistik: {
    id: 'logistik',
    title: 'Supply Chain Management',
    shortLabel: 'Logistik',
    subtitle: 'Manajer Bahan Baku & Pembelian',
    description: 'Kelola stok bahan, tinjau saran restok, catat faktur pembelian SAK EMKM, resep, dan mutasi.',
    homePage: 'stok',
    allowedPages: ['stok', 'saran-beli', 'pembelian', 'takaran', 'mutasi'],
    features: ['Kontrol stok & estimasi hari habis', 'Faktur & jurnal otomatis SAK EMKM', 'Studio grafis kartu menu & resep'],
  },
  marketing: {
    id: 'marketing',
    title: 'Marketing Executive',
    shortLabel: 'Pemasaran',
    subtitle: 'Strategi Promo & Konten Visual',
    description: 'Jalankan kampanye berbasis data penurunan penjualan atau tren medsos dan desain poster SVG.',
    homePage: 'pemasaran',
    allowedPages: ['pemasaran', 'laporan'],
    features: ['Rekomendasi promo berbasis sinyal nyata', 'Studio poster SVG ber-layer', 'Laporan performa menu & periode'],
  },
  kasir: {
    id: 'kasir',
    title: 'Cashier',
    shortLabel: 'Kasir',
    subtitle: 'Operasional Transaksi Depan',
    description: 'Layani pesanan makan di tempat & bawa pulang dengan validasi stok resep otomatis dan cetak struk.',
    homePage: 'kasir',
    allowedPages: ['kasir', 'riwayat'],
    features: ['Checkout cepat & nominal tunai pintar', 'Validasi stok gabungan real-time', 'Riwayat & cetak ulang struk thermal'],
  },
};

export const ROLE_ORDER: RoleId[] = ['owner', 'logistik', 'marketing', 'kasir'];

export const PAGE_ORDER: PageId[] = [
  'ringkasan',
  'kasir',
  'riwayat',
  'stok',
  'saran-beli',
  'pembelian',
  'takaran',
  'mutasi',
  'pemasaran',
  'laporan',
  'aktivitas',
  'pengaturan',
];

export const PAGE_LABELS: Record<PageId, string> = {
  ringkasan: 'Ringkasan',
  stok: 'Daftar stok',
  'saran-beli': 'Saran pembelian',
  pembelian: 'Catatan pembelian',
  takaran: 'Takaran menu',
  mutasi: 'Penerimaan & mutasi',
  pemasaran: 'Pemasaran',
  kasir: 'Kasir',
  riwayat: 'Riwayat pembayaran',
  aktivitas: 'Aktivitas usaha',
  laporan: 'Laporan',
  pengaturan: 'Pengaturan',
};

export interface PageGroup {
  id: string;
  label: string;
  pages: PageId[];
}

export const PAGE_GROUPS: PageGroup[] = [
  {
    id: 'utama',
    label: 'Utama',
    pages: ['ringkasan'],
  },
  {
    id: 'penjualan',
    label: 'Penjualan & Kasir',
    pages: ['kasir', 'riwayat'],
  },
  {
    id: 'inventaris',
    label: 'Stok & Pembelian',
    pages: ['stok', 'saran-beli', 'pembelian', 'mutasi'],
  },
  {
    id: 'menu-promo',
    label: 'Menu & Pemasaran',
    pages: ['takaran', 'pemasaran'],
  },
  {
    id: 'laporan-sistem',
    label: 'Laporan & Sistem',
    pages: ['laporan', 'aktivitas', 'pengaturan'],
  },
];

export const VALIDATION_LIMITS = {
  idPattern: /^[a-zA-Z0-9_\-]+$/,
  workspaceMin: 3,
  workspaceMax: 64,
  nameMax: 120,
  businessNameMax: 100,
  captionMax: 1200,
  noteMax: 300,
  svgMax: 120000,
};

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: RoleId;
  workspaceId: string;
  isDemoMode?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Workspace {
  id: string;
  businessName: string;
  ownerUid: string;
  largeTextDefault: boolean;
  demoSeeded: boolean;
  autoRestockBudget?: number;
  businessType?: string;
  establishedYear?: string;
  businessPhone?: string;
  businessEmail?: string;
  businessCity?: string;
  businessAddress?: string;
  nibOrLegal?: string;
  ownerName?: string;
  ownerTitle?: string;
  ownerPhone?: string;
  ownerEmail?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WorkspaceMember {
  uid: string;
  displayName: string;
  role: RoleId;
  joinedAt?: unknown;
}

export type StockUnit = 'kg' | 'liter' | 'kemasan' | 'pcs';
export type RecipeUnit = 'g' | 'ml' | 'pcs';

export interface SupplierQuote {
  supplierName: string;
  unitPrice: number;
  shippingCost: number;
  leadTimeDays: number;
  note?: string;
  totalCost: number;
}

export interface Ingredient {
  id: string;
  name: string;
  category: string;
  stock: number;
  unit: StockUnit;
  recipeUnit: RecipeUnit;
  conversionFactor: number;
  minStock: number;
  dailyUsage: number;
  costPerUnit: number;
  expiryDate?: string;
  supplierQuotes?: Array<Omit<SupplierQuote, 'totalCost'>>;
  updatedAt?: unknown;
}

export interface RecipeItem {
  ingredientId: string;
  qty: number; // in recipeUnit
}

export type MenuCategory = 'Kopi' | 'Non-kopi' | 'Makanan' | 'Paket';

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  price: number;
  image: string;
  recipe: RecipeItem[];
  updatedAt?: unknown;
}

export type SuggestionStatus = 'Menunggu' | 'Disetujui' | 'Ditolak' | 'Selesai';

export interface PurchaseSuggestion {
  id: string;
  ingredientId: string;
  ingredientName: string;
  supplierName?: string;
  suggestedQty: number;
  unit: string;
  unitPrice?: number;
  shippingCost?: number;
  leadTimeDays?: number;
  estimatedCost: number;
  autoBudgetCap?: number;
  withinBudget?: boolean;
  quotes?: SupplierQuote[];
  aiRationale?: string;
  source?: 'manual' | 'ai_restock';
  reason: string;
  note?: string;
  status: SuggestionStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type PaymentMethodPurchase = 'Tunai' | 'Kredit';
export type PurchasePaymentStatus = 'Lunas' | 'Belum lunas';

export interface Purchase {
  id: string;
  invoiceNo: string;
  date: string;
  supplier: string;
  ingredientId: string;
  ingredientName: string;
  qty: number;
  unit: string;
  unitPrice: number;
  discount: number;
  shippingCost: number;
  totalCost: number;
  method: PaymentMethodPurchase;
  dueDate?: string;
  paymentStatus: PurchasePaymentStatus;
  goodsReceived: boolean;
  createdBy: string;
  createdAt?: unknown;
  paidAt?: unknown;
}

export type JournalEntryType = 'pembelian_tunai' | 'pembelian_kredit' | 'pelunasan_utang';

export interface JournalEntry {
  id: string;
  purchaseId: string;
  invoiceNo: string;
  date: string;
  description: string;
  debitAccount: string;
  creditAccount: string;
  amount: number;
  entryType: JournalEntryType;
  createdAt?: unknown;
}

export type CampaignTrigger = 'penurunan_penjualan' | 'tren_medsos';
export type CampaignStatus = 'Menunggu' | 'Disetujui' | 'Ditolak';

export interface CampaignReference {
  platform: string;
  label: string;
  url: string;
}

export interface Campaign {
  id: string;
  title: string;
  triggerType: CampaignTrigger;
  channel: string;
  targetMenuId: string;
  targetMenuName: string;
  reason: string;
  signalSource: string;
  potentialImpact: string;
  scheduledDate: string;
  caption: string;
  status: CampaignStatus;
  references?: CampaignReference[];
  updatedAt?: unknown;
}

export interface TransactionItemSnapshot {
  menuId: string;
  name: string;
  qty: number;
  unitPrice: number;
  unitCogs: number;
  note?: string;
  recipeSnapshot: RecipeItem[];
}

export type OrderType = 'Makan di tempat' | 'Bawa pulang';
export type PosPaymentMethod = 'Tunai' | 'QRIS' | 'Debit';

export interface Transaction {
  id: string;
  receiptNo: string;
  date: string;
  createdAtIso: string;
  customerName: string;
  orderType: OrderType;
  tableNo?: string;
  paymentMethod: PosPaymentMethod;
  referenceNo?: string;
  subtotal: number;
  discount: number;
  total: number;
  cashReceived?: number;
  changeAmount?: number;
  totalCogs: number;
  cashierName: string;
  cashierUid: string;
  syncStatus?: 'synced' | 'pending';
  orderSource?: 'manual' | 'voice' | 'natural_ai' | 'natural_local';
  items: TransactionItemSnapshot[];
}

export interface StockMutation {
  id: string;
  ingredientId: string;
  ingredientName: string;
  delta: number;
  stockAfter: number;
  unit: string;
  reason: string;
  note?: string;
  actorName: string;
  actorUid: string;
  date: string;
  createdAtIso: string;
}

export type ActivityCategory = 'kasir' | 'stok' | 'pembelian' | 'pemasaran' | 'menu' | 'sistem';

export interface ActivityLog {
  id: string;
  category: ActivityCategory;
  title: string;
  detail: string;
  actorName: string;
  actorUid: string;
  date: string;
  createdAtIso: string;
}

export type GraphicTargetType = 'menu' | 'campaign';
export type GraphicAspectRatio = '1:1' | '4:3' | '4:5' | '9:16';

export interface GraphicAsset {
  id: string;
  title: string;
  targetType: GraphicTargetType;
  targetId: string;
  aspectRatio: GraphicAspectRatio;
  svgContent: string;
  createdBy: string;
  updatedAt?: unknown;
}

export interface CartItem {
  menuId: string;
  name: string;
  price: number;
  image: string;
  qty: number;
  note: string;
}

export interface WorkspaceData {
  workspace: Workspace | null;
  members: WorkspaceMember[];
  ingredients: Ingredient[];
  menus: MenuItem[];
  purchaseSuggestions: PurchaseSuggestion[];
  purchases: Purchase[];
  journalEntries: JournalEntry[];
  campaigns: Campaign[];
  transactions: Transaction[];
  stockMutations: StockMutation[];
  activities: ActivityLog[];
  graphicAssets: GraphicAsset[];
}

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export type ToastFn = (
  message: string,
  tone?: 'success' | 'error' | 'info',
  actions?: ToastAction[]
) => void;
