import type {
  ActivityLog,
  Campaign,
  Ingredient,
  JournalEntry,
  MenuItem,
  Purchase,
  PurchaseSuggestion,
  StockMutation,
  Transaction,
} from '../types';
import { addDays, computeMenuCogs, toDateStr } from './format';

export const MENU_IMAGES = {
  americano: '/src/assets/images/menu_americano_1798021854359.jpg',
  kopiSusuAren: '/src/assets/images/menu_kopi_susu_aren_1798021853118.jpg',
  caffeLatte: '/src/assets/images/menu_caffe_latte_1798021855594.jpg',
  cokelatSusu: '/src/assets/images/menu_cokelat_susu_1798021854035.jpg',
  rotiPanggang: '/src/assets/images/menu_roti_panggang_1798021853920.jpg',
  paketKopiRoti: '/src/assets/images/menu_paket_kopi_roti_1798021855621.jpg',
};

export function buildSeedIngredients(): Ingredient[] {
  const today = toDateStr();
  return [
    {
      id: 'kopi',
      name: 'Biji Kopi House Blend',
      category: 'Kopi',
      stock: 4.2,
      unit: 'kg',
      recipeUnit: 'g',
      conversionFactor: 1000,
      minStock: 2.5,
      dailyUsage: 0.9,
      costPerUnit: 185000,
      expiryDate: addDays(today, 60),
      supplierQuotes: [
        { supplierName: 'Roastery Mandiri Bandung', unitPrice: 185000, shippingCost: 18000, leadTimeDays: 1, note: 'Langganan roast fresh' },
        { supplierName: 'Kopi Nusantara Grosir', unitPrice: 179000, shippingCost: 26000, leadTimeDays: 2, note: 'Diskon grosir >= 5 kg' },
        { supplierName: 'Biji Kopi Express', unitPrice: 192000, shippingCost: 10000, leadTimeDays: 1, note: 'Same-day delivery' },
      ],
    },
    {
      id: 'susu',
      name: 'Susu Fresh Milk Pasteurisasi',
      category: 'Susu & Krim',
      stock: 3.5,
      unit: 'liter',
      recipeUnit: 'ml',
      conversionFactor: 1000,
      minStock: 5,
      dailyUsage: 2.8,
      costPerUnit: 24000,
      expiryDate: addDays(today, 2),
      supplierQuotes: [
        { supplierName: 'PT Susu Segar Nusantara', unitPrice: 24000, shippingCost: 15000, leadTimeDays: 1, note: 'Kirim dingin subuh' },
        { supplierName: 'DairyMart Grosir', unitPrice: 22500, shippingCost: 24000, leadTimeDays: 1, note: 'Hemat per liter >= 10 L' },
        { supplierName: 'Agen Susu Pagi', unitPrice: 25200, shippingCost: 8000, leadTimeDays: 1, note: 'Ongkir lokal paling murah' },
      ],
    },
    {
      id: 'gula-aren',
      name: 'Gula Aren Organik (500 g)',
      category: 'Pemanis',
      stock: 2.0,
      unit: 'kemasan',
      recipeUnit: 'g',
      conversionFactor: 500,
      minStock: 3.0,
      dailyUsage: 0.9,
      costPerUnit: 28000,
      expiryDate: addDays(today, 45),
      supplierQuotes: [
        { supplierName: 'Koperasi Aren Priangan', unitPrice: 28000, shippingCost: 16000, leadTimeDays: 2, note: 'Kualitas organik bersertifikat' },
        { supplierName: 'Tani Manis Sentosa', unitPrice: 26500, shippingCost: 20000, leadTimeDays: 2, note: 'Total termurah untuk >= 6 pack' },
        { supplierName: 'Pemanis Express', unitPrice: 29500, shippingCost: 9000, leadTimeDays: 1, note: 'Siap kirim hari ini' },
      ],
    },
    {
      id: 'cokelat',
      name: 'Bubuk Cokelat Belgian',
      category: 'Non-kopi',
      stock: 1.8,
      unit: 'kg',
      recipeUnit: 'g',
      conversionFactor: 1000,
      minStock: 1.2,
      dailyUsage: 0.25,
      costPerUnit: 165000,
      expiryDate: addDays(today, 90),
    },
    {
      id: 'roti',
      name: 'Roti Tawar Tebal',
      category: 'Bakery',
      stock: 26,
      unit: 'pcs',
      recipeUnit: 'pcs',
      conversionFactor: 1,
      minStock: 16,
      dailyUsage: 9,
      costPerUnit: 3500,
      expiryDate: addDays(today, 3),
    },
    {
      id: 'mentega',
      name: 'Mentega Cultured (500 g)',
      category: 'Bakery',
      stock: 1.5,
      unit: 'kemasan',
      recipeUnit: 'g',
      conversionFactor: 500,
      minStock: 1.2,
      dailyUsage: 0.35,
      costPerUnit: 42000,
      expiryDate: addDays(today, 14),
    },
  ];
}

export function buildSeedMenus(): MenuItem[] {
  return [
    {
      id: 'kopi-susu-aren',
      name: 'Kopi Susu Aren',
      category: 'Kopi',
      price: 24000,
      image: MENU_IMAGES.kopiSusuAren,
      recipe: [
        { ingredientId: 'kopi', qty: 18 },
        { ingredientId: 'susu', qty: 140 },
        { ingredientId: 'gula-aren', qty: 22 },
      ],
    },
    {
      id: 'americano',
      name: 'Americano',
      category: 'Kopi',
      price: 19000,
      image: MENU_IMAGES.americano,
      recipe: [{ ingredientId: 'kopi', qty: 16 }],
    },
    {
      id: 'caffe-latte',
      name: 'Caffè Latte',
      category: 'Kopi',
      price: 26000,
      image: MENU_IMAGES.caffeLatte,
      recipe: [
        { ingredientId: 'kopi', qty: 18 },
        { ingredientId: 'susu', qty: 180 },
      ],
    },
    {
      id: 'cokelat-susu',
      name: 'Cokelat Susu',
      category: 'Non-kopi',
      price: 25000,
      image: MENU_IMAGES.cokelatSusu,
      recipe: [
        { ingredientId: 'cokelat', qty: 24 },
        { ingredientId: 'susu', qty: 160 },
      ],
    },
    {
      id: 'roti-panggang',
      name: 'Roti Panggang',
      category: 'Makanan',
      price: 18000,
      image: MENU_IMAGES.rotiPanggang,
      recipe: [
        { ingredientId: 'roti', qty: 1 },
        { ingredientId: 'mentega', qty: 18 },
      ],
    },
    {
      id: 'paket-kopi-roti',
      name: 'Paket Kopi & Roti',
      category: 'Paket',
      price: 38000,
      image: MENU_IMAGES.paketKopiRoti,
      recipe: [
        { ingredientId: 'kopi', qty: 18 },
        { ingredientId: 'susu', qty: 130 },
        { ingredientId: 'gula-aren', qty: 20 },
        { ingredientId: 'roti', qty: 1 },
        { ingredientId: 'mentega', qty: 15 },
      ],
    },
  ];
}

export function buildSeedSuggestions(): PurchaseSuggestion[] {
  return [
    {
      id: 'sug-susu-01',
      ingredientId: 'susu',
      ingredientName: 'Susu Fresh Milk Pasteurisasi',
      supplierName: 'DairyMart Grosir',
      suggestedQty: 12,
      unit: 'liter',
      unitPrice: 22500,
      shippingCost: 24000,
      leadTimeDays: 1,
      estimatedCost: 294000,
      autoBudgetCap: 750000,
      withinBudget: true,
      source: 'ai_restock',
      quotes: [
        { supplierName: 'DairyMart Grosir', unitPrice: 22500, shippingCost: 24000, leadTimeDays: 1, totalCost: 294000, note: 'Hemat per liter >= 10 L' },
        { supplierName: 'PT Susu Segar Nusantara', unitPrice: 24000, shippingCost: 15000, leadTimeDays: 1, totalCost: 303000, note: 'Kirim dingin subuh' },
        { supplierName: 'Agen Susu Pagi', unitPrice: 25200, shippingCost: 8000, leadTimeDays: 1, totalCost: 310400, note: 'Ongkir lokal paling murah' },
      ],
      aiRationale:
        'DairyMart Grosir memberikan total biaya termurah setelah ongkir (hemat Rp16.400 dibanding Agen Susu Pagi) dengan pengiriman 1 hari.',
      reason: 'Stok 3,5 liter berada di bawah batas aman 5 liter (estimasi habis 1,2 hari).',
      note: 'Prioritas pengiriman pagi sebelum jam buka. Menunggu approval owner.',
      status: 'Menunggu',
    },
    {
      id: 'sug-gula-01',
      ingredientId: 'gula-aren',
      ingredientName: 'Gula Aren Organik (500 g)',
      supplierName: 'Tani Manis Sentosa',
      suggestedQty: 8,
      unit: 'kemasan',
      unitPrice: 26500,
      shippingCost: 20000,
      leadTimeDays: 2,
      estimatedCost: 232000,
      autoBudgetCap: 750000,
      withinBudget: true,
      source: 'ai_restock',
      quotes: [
        { supplierName: 'Tani Manis Sentosa', unitPrice: 26500, shippingCost: 20000, leadTimeDays: 2, totalCost: 232000, note: 'Total termurah untuk >= 6 pack' },
        { supplierName: 'Koperasi Aren Priangan', unitPrice: 28000, shippingCost: 16000, leadTimeDays: 2, totalCost: 240000, note: 'Kualitas organik bersertifikat' },
        { supplierName: 'Pemanis Express', unitPrice: 29500, shippingCost: 9000, leadTimeDays: 1, totalCost: 245000, note: 'Siap kirim hari ini' },
      ],
      aiRationale:
        'Tani Manis Sentosa menghemat Rp13.000 dibanding Pemanis Express dan masih jauh di bawah batas budget otomatis owner.',
      reason: 'Sisa 2 kemasan dari batas aman 3 kemasan; permintaan Kopi Susu Aren meningkat.',
      note: 'Bisa digabung dengan promo pembelian >= 6 kemasan.',
      status: 'Menunggu',
    },
  ];
}

export function buildSeedPurchases(actorUid: string): {
  purchases: Purchase[];
  journalEntries: JournalEntry[];
} {
  const today = toDateStr();
  const d3 = addDays(today, -3);
  const d1 = addDays(today, -1);
  const due = addDays(today, 14);

  const purchases: Purchase[] = [
    {
      id: 'pur-seed-01',
      invoiceNo: 'INV-2026-041',
      date: d3,
      supplier: 'Roastery Mandiri Bandung',
      ingredientId: 'kopi',
      ingredientName: 'Biji Kopi House Blend',
      qty: 5,
      unit: 'kg',
      unitPrice: 185000,
      discount: 25000,
      shippingCost: 18000,
      totalCost: 918000,
      method: 'Tunai',
      paymentStatus: 'Lunas',
      goodsReceived: true,
      createdBy: actorUid,
    },
    {
      id: 'pur-seed-02',
      invoiceNo: 'INV-2026-042',
      date: d1,
      supplier: 'Toko Roti Artisanal Jaya',
      ingredientId: 'roti',
      ingredientName: 'Roti Tawar Tebal',
      qty: 30,
      unit: 'pcs',
      unitPrice: 3500,
      discount: 0,
      shippingCost: 15000,
      totalCost: 120000,
      method: 'Kredit',
      dueDate: due,
      paymentStatus: 'Belum lunas',
      goodsReceived: true,
      createdBy: actorUid,
    },
  ];

  const journalEntries: JournalEntry[] = [
    {
      id: 'jrn-seed-01',
      purchaseId: 'pur-seed-01',
      invoiceNo: 'INV-2026-041',
      date: d3,
      description: 'Pembelian tunai Biji Kopi House Blend (5 kg)',
      debitAccount: '1103 Persediaan Bahan Baku',
      creditAccount: '1101 Kas / Bank',
      amount: 918000,
      entryType: 'pembelian_tunai',
    },
    {
      id: 'jrn-seed-02',
      purchaseId: 'pur-seed-02',
      invoiceNo: 'INV-2026-042',
      date: d1,
      description: 'Pembelian kredit Roti Tawar Tebal (30 pcs)',
      debitAccount: '1103 Persediaan Bahan Baku',
      creditAccount: '2101 Utang Usaha',
      amount: 120000,
      entryType: 'pembelian_kredit',
    },
  ];

  return { purchases, journalEntries };
}

export function buildSeedCampaigns(): Campaign[] {
  const tomorrow = addDays(toDateStr(), 1);
  const next3 = addDays(toDateStr(), 3);
  return [
    {
      id: 'cmp-aren-trend',
      title: 'Kampanye Es Kopi Susu Aren Jam Produktif',
      triggerType: 'tren_medsos',
      channel: 'Instagram Reels & TikTok',
      targetMenuId: 'kopi-susu-aren',
      targetMenuName: 'Kopi Susu Aren',
      reason: 'Format konten "layered iced palm sugar coffee pour" sedang naik tinggi di kalangan pekerja kreatif & mahasiswa; seluruh bahan baku utama tersedia.',
      signalSource: 'Sinyal tren minuman kafe lokal (YouTube, Lemon8, TikTok, Instagram)',
      potentialImpact: '+20–30% porsi jam 13.00–16.00',
      scheduledDate: tomorrow,
      caption:
        'Lapisan gula aren organik, susu segar dingin, dan espresso pekat yang bikin sore langsung fokus lagi.\n\nCoba Kopi Susu Aren kami hari ini — pesan langsung di kasir atau bawa pulang sebelum jam 16.00!',
      status: 'Menunggu',
      references: [
        { platform: 'YouTube', label: 'Referensi video kopi susu aren', url: 'https://www.youtube.com/results?search_query=es+kopi+susu+aren+estetik' },
        { platform: 'Lemon8', label: 'Inspirasi foto kafe lokal', url: 'https://www.lemon8-app.com/discover/kopi+susu+aren' },
        { platform: 'TikTok', label: 'Tren layered iced coffee', url: 'https://www.tiktok.com/search?q=kopi+susu+aren+viral' },
        { platform: 'Instagram', label: 'Eksplorasi reel kopi susu', url: 'https://www.instagram.com/explore/tags/kopisusuaren/' },
      ],
    },
    {
      id: 'cmp-cokelat-boost',
      title: 'Bundling Sore Cokelat Susu Hangat/Dingin',
      triggerType: 'penurunan_penjualan',
      channel: 'Story WhatsApp & Poster Kasir',
      targetMenuId: 'cokelat-susu',
      targetMenuName: 'Cokelat Susu',
      reason: 'Penjualan Cokelat Susu masih rendah dibanding menu kopi dalam 7 hari terakhir (<= 2 porsi/hari); cocok ditawarkan untuk pelanggan non-kopi.',
      signalSource: 'Analisa otomatis riwayat transaksi kasir 7 hari terakhir',
      potentialImpact: '+8–12 porsi per minggu',
      scheduledDate: next3,
      caption:
        'Tidak minum kopi sore ini? Tenang, ada Cokelat Susu Belgian dengan susu segar dingin yang lembut & tidak terlalu manis.\n\nAjak teman kantor atau kuliah mampir sekarang!',
      status: 'Menunggu',
      references: [
        { platform: 'Instagram', label: 'Inspirasi konten non-kopi', url: 'https://www.instagram.com/explore/tags/eskopisusu/' },
      ],
    },
  ];
}

export function buildSeedTransactions(
  ingredients: Ingredient[],
  menus: MenuItem[],
  actorUid: string,
  actorName: string
): Transaction[] {
  const menuById = new Map(menus.map((m) => [m.id, m]));
  const cogsById = new Map(menus.map((m) => [m.id, Math.round(computeMenuCogs(m, ingredients))]));
  const today = toDateStr();

  const plan: Array<{
    offset: number;
    time: string;
    customer: string;
    orderType: 'Makan di tempat' | 'Bawa pulang';
    tableNo: string;
    method: 'Tunai' | 'QRIS' | 'Debit';
    discount: number;
    lines: Array<{ id: string; qty: number }>;
  }> = [
    { offset: 0, time: '08:25', customer: 'Nadia Putri', orderType: 'Bawa pulang', tableNo: '', method: 'QRIS', discount: 0, lines: [{ id: 'kopi-susu-aren', qty: 2 }, { id: 'roti-panggang', qty: 1 }] },
    { offset: 0, time: '10:12', customer: 'Bima Santoso', orderType: 'Makan di tempat', tableNo: '4', method: 'Tunai', discount: 4000, lines: [{ id: 'paket-kopi-roti', qty: 1 }, { id: 'americano', qty: 1 }] },
    { offset: -1, time: '09:40', customer: 'Rara Lestari', orderType: 'Makan di tempat', tableNo: '2', method: 'QRIS', discount: 0, lines: [{ id: 'caffe-latte', qty: 2 }, { id: 'roti-panggang', qty: 1 }] },
    { offset: -1, time: '15:05', customer: 'Dimas Pratama', orderType: 'Bawa pulang', tableNo: '', method: 'Tunai', discount: 0, lines: [{ id: 'kopi-susu-aren', qty: 3 }] },
    { offset: -2, time: '11:20', customer: 'Siti Rahma', orderType: 'Makan di tempat', tableNo: '7', method: 'Debit', discount: 5000, lines: [{ id: 'paket-kopi-roti', qty: 2 }] },
    { offset: -3, time: '14:15', customer: 'Arif Hidayat', orderType: 'Bawa pulang', tableNo: '', method: 'QRIS', discount: 0, lines: [{ id: 'americano', qty: 2 }, { id: 'cokelat-susu', qty: 1 }] },
    { offset: -5, time: '13:30', customer: 'Clara Wijaya', orderType: 'Makan di tempat', tableNo: '1', method: 'QRIS', discount: 0, lines: [{ id: 'kopi-susu-aren', qty: 2 }, { id: 'caffe-latte', qty: 1 }] },
    { offset: -8, time: '16:10', customer: 'Yoga Mahendra', orderType: 'Bawa pulang', tableNo: '', method: 'Tunai', discount: 0, lines: [{ id: 'cokelat-susu', qty: 2 }, { id: 'roti-panggang', qty: 1 }] },
    { offset: -10, time: '09:05', customer: 'Larasati Dewi', orderType: 'Makan di tempat', tableNo: '5', method: 'QRIS', discount: 0, lines: [{ id: 'caffe-latte', qty: 2 }, { id: 'americano', qty: 1 }] },
    { offset: -12, time: '15:40', customer: 'Fajar Nugroho', orderType: 'Bawa pulang', tableNo: '', method: 'Tunai', discount: 2000, lines: [{ id: 'kopi-susu-aren', qty: 2 }, { id: 'cokelat-susu', qty: 1 }] },
  ];

  return plan.map((p, idx) => {
    const date = addDays(today, p.offset);
    const items = p.lines
      .map((line) => {
        const m = menuById.get(line.id);
        if (!m) return null;
        return {
          menuId: m.id,
          name: m.name,
          qty: line.qty,
          unitPrice: m.price,
          unitCogs: cogsById.get(m.id) || 0,
          recipeSnapshot: m.recipe,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    const subtotal = items.reduce((s, it) => s + it.unitPrice * it.qty, 0);
    const total = Math.max(0, subtotal - p.discount);
    const totalCogs = items.reduce((s, it) => s + it.unitCogs * it.qty, 0);
    const num = String(idx + 1).padStart(3, '0');

    return {
      id: `tx-seed-${num}`,
      receiptNo: `TRX-${date.replace(/-/g, '').slice(2)}-${num}`,
      date,
      createdAtIso: `${date}T${p.time}:00.000Z`,
      customerName: p.customer,
      orderType: p.orderType,
      tableNo: p.tableNo,
      paymentMethod: p.method,
      referenceNo: p.method === 'Tunai' ? '' : `REF-${num}842`,
      subtotal,
      discount: p.discount,
      total,
      cashReceived: p.method === 'Tunai' ? Math.ceil(total / 50000) * 50000 : total,
      changeAmount: p.method === 'Tunai' ? Math.ceil(total / 50000) * 50000 - total : 0,
      totalCogs,
      cashierName: actorName,
      cashierUid: actorUid,
      items,
    };
  });
}

export function buildSeedMutationsAndActivities(
  actorUid: string,
  actorName: string
): { mutations: StockMutation[]; activities: ActivityLog[] } {
  const today = toDateStr();
  const d3 = addDays(today, -3);
  const d1 = addDays(today, -1);

  return {
    mutations: [
      {
        id: 'mut-seed-01',
        ingredientId: 'kopi',
        ingredientName: 'Biji Kopi House Blend',
        delta: 5,
        stockAfter: 5,
        unit: 'kg',
        reason: 'Penerimaan pemasok',
        note: 'INV-2026-041 Roastery Mandiri Bandung',
        actorName,
        actorUid,
        date: d3,
        createdAtIso: `${d3}T08:15:00.000Z`,
      },
      {
        id: 'mut-seed-02',
        ingredientId: 'roti',
        ingredientName: 'Roti Tawar Tebal',
        delta: 30,
        stockAfter: 30,
        unit: 'pcs',
        reason: 'Penerimaan pemasok',
        note: 'INV-2026-042 Toko Roti Artisanal Jaya',
        actorName,
        actorUid,
        date: d1,
        createdAtIso: `${d1}T07:50:00.000Z`,
      },
    ],
    activities: [
      {
        id: 'act-seed-01',
        category: 'sistem',
        title: 'Ruang usaha disiapkan',
        detail: 'Data awal menu, bahan baku, saran pembelian, dan transaksi contoh berhasil dimuat.',
        actorName,
        actorUid,
        date: today,
        createdAtIso: new Date().toISOString(),
      },
      {
        id: 'act-seed-02',
        category: 'pembelian',
        title: 'Faktur INV-2026-042 dicatat (Kredit)',
        detail: 'Roti Tawar Tebal 30 pcs senilai Rp120.000 tercatat di jurnal 1103 / 2101.',
        actorName,
        actorUid,
        date: d1,
        createdAtIso: `${d1}T07:55:00.000Z`,
      },
    ],
  };
}
