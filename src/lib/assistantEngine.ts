import type { CartItem, RoleId, WorkspaceData } from '../types';
import {
  computeMaxServings,
  computeMenuCogs,
  estimateDaysLeft,
  formatNumber,
  formatRp,
  getIngredientStatus,
  toDateStr,
} from './format';
import {
  formatCompactRpByLang,
  formatDateByLang,
  labelUnit,
  ROLE_TEXT,
  type Language,
} from './i18n';
import { buildPromoActionCards, daysUntilExpiry } from './promoSignals';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface AssistantContext {
  role: RoleId;
  businessName: string;
  lang: Language;
  data: WorkspaceData;
  cart: CartItem[];
  isOffline: boolean;
  pendingSyncCount: number;
}

const CHAT_STORAGE_PREFIX = 'laris_assistant_chat_v1_';
const MAX_STORED_MESSAGES = 40;

export function loadRoleChatHistory(role: RoleId): ChatMessage[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(`${CHAT_STORAGE_PREFIX}${role}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (m): m is ChatMessage =>
          Boolean(
            m &&
              typeof m.id === 'string' &&
              (m.sender === 'user' || m.sender === 'assistant') &&
              typeof m.text === 'string' &&
              typeof m.timestamp === 'string'
          )
      )
      .slice(-MAX_STORED_MESSAGES);
  } catch {
    return [];
  }
}

export function saveRoleChatHistory(role: RoleId, messages: ChatMessage[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      `${CHAT_STORAGE_PREFIX}${role}`,
      JSON.stringify(messages.slice(-MAX_STORED_MESSAGES))
    );
  } catch {
    // ignore storage quota errors
  }
}

export function clearRoleChatHistory(role: RoleId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`${CHAT_STORAGE_PREFIX}${role}`);
  } catch {
    // ignore
  }
}

export function clearAllRoleChatHistories(): void {
  const roles: RoleId[] = ['owner', 'logistik', 'marketing', 'kasir'];
  for (const r of roles) clearRoleChatHistory(r);
}

function nowTimeStr(lang: Language): string {
  return new Date().toLocaleTimeString(lang === 'en' ? 'en-US' : 'id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function makeChatMessage(
  sender: 'user' | 'assistant',
  text: string,
  lang: Language,
  idPrefix = 'msg'
): ChatMessage {
  return {
    id: `${idPrefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    sender,
    text,
    timestamp: nowTimeStr(lang),
  };
}

function computeSnapshot(ctx: AssistantContext) {
  const { data, businessName, lang } = ctx;
  const today = toDateStr();
  const todayTxs = data.transactions.filter((tx) => tx.date === today);
  const todayRevenue = todayTxs.reduce((s, tx) => s + tx.total, 0);
  const todayCogs = todayTxs.reduce((s, tx) => s + (tx.totalCogs || 0), 0);
  const todayGrossProfit = todayRevenue - todayCogs;

  const totalRevenue = data.transactions.reduce((s, tx) => s + tx.total, 0);
  const totalCogs = data.transactions.reduce((s, tx) => s + (tx.totalCogs || 0), 0);
  const totalGrossProfit = totalRevenue - totalCogs;
  const grossMarginPct = totalRevenue > 0 ? (totalGrossProfit / totalRevenue) * 100 : 0;
  const avgBasket = data.transactions.length > 0 ? totalRevenue / data.transactions.length : 0;

  // Menu sales count
  const qtyByMenu = new Map<string, { name: string; qty: number; rev: number }>();
  for (const m of data.menus) {
    qtyByMenu.set(m.id, { name: m.name, qty: 0, rev: 0 });
  }
  for (const tx of data.transactions) {
    for (const it of tx.items) {
      const cur = qtyByMenu.get(it.menuId) || { name: it.name, qty: 0, rev: 0 };
      cur.qty += it.qty;
      cur.rev += it.qty * it.unitPrice;
      qtyByMenu.set(it.menuId, cur);
    }
  }
  const menuStats = Array.from(qtyByMenu.values()).sort((a, b) => b.qty - a.qty);
  const topMenus = menuStats.slice(0, 3);
  const slowMenus = [...menuStats].sort((a, b) => a.qty - b.qty).slice(0, 3);

  // Stock analysis
  const criticalIngs = data.ingredients.filter((i) => getIngredientStatus(i) === 'Kritis');
  const lowIngs = data.ingredients.filter((i) => getIngredientStatus(i) === 'Menipis');
  const expiringIngs = data.ingredients
    .map((ing) => ({ ing, days: daysUntilExpiry(ing.expiryDate) }))
    .filter((x): x is { ing: typeof x.ing; days: number } => x.days !== null && x.days <= 5 && x.ing.stock > 0)
    .sort((a, b) => a.days - b.days);

  // Purchasing & SAK EMKM
  const pendingSuggestions = data.purchaseSuggestions.filter((s) => s.status === 'Menunggu');
  const approvedSuggestions = data.purchaseSuggestions.filter((s) => s.status === 'Disetujui');
  const unpaidPurchases = data.purchases.filter((p) => p.paymentStatus === 'Belum lunas');
  const totalPayable = unpaidPurchases.reduce((s, p) => s + p.totalCost, 0);
  const autoBudgetCap = data.workspace?.autoRestockBudget ?? 750_000;

  // Marketing
  const pendingCampaigns = data.campaigns.filter((c) => c.status === 'Menunggu');
  const approvedCampaigns = data.campaigns.filter((c) => c.status === 'Disetujui');
  const promoCards = buildPromoActionCards(
    data.ingredients,
    data.menus,
    data.transactions,
    businessName,
    lang
  );

  // Cashier & payment methods
  const payBreakdown = new Map<string, number>();
  for (const tx of data.transactions) {
    payBreakdown.set(tx.paymentMethod, (payBreakdown.get(tx.paymentMethod) || 0) + tx.total);
  }
  const cartItemsCount = ctx.cart.reduce((s, it) => s + it.qty, 0);
  const cartTotal = ctx.cart.reduce((s, it) => s + it.qty * it.price, 0);
  const limitedMenus = data.menus
    .map((m) => ({ menu: m, max: computeMaxServings(m, data.ingredients) }))
    .filter((x) => x.max <= 10)
    .sort((a, b) => a.max - b.max);

  return {
    today,
    todayTxs,
    todayRevenue,
    todayCogs,
    todayGrossProfit,
    totalRevenue,
    totalCogs,
    totalGrossProfit,
    grossMarginPct,
    avgBasket,
    topMenus,
    slowMenus,
    criticalIngs,
    lowIngs,
    expiringIngs,
    pendingSuggestions,
    approvedSuggestions,
    unpaidPurchases,
    totalPayable,
    autoBudgetCap,
    pendingCampaigns,
    approvedCampaigns,
    promoCards,
    payBreakdown,
    cartItemsCount,
    cartTotal,
    limitedMenus,
  };
}

export function getRoleAttentionCount(ctx: AssistantContext): number {
  const s = computeSnapshot(ctx);
  switch (ctx.role) {
    case 'owner':
      return s.criticalIngs.length + s.pendingSuggestions.length + s.pendingCampaigns.length;
    case 'logistik':
      return s.criticalIngs.length + s.lowIngs.length + s.expiringIngs.length + s.unpaidPurchases.length;
    case 'marketing':
      return s.promoCards.length + s.pendingCampaigns.length;
    case 'kasir':
      return s.cartItemsCount + ctx.pendingSyncCount;
  }
}

export function getRoleQuickPrompts(role: RoleId, lang: Language): string[] {
  if (lang === 'en') {
    switch (role) {
      case 'owner':
        return [
          'Business summary today',
          'Which stock is critical?',
          'Pending PO & budget status',
          'Unpaid supplier invoices',
          'Top & slowest menu',
        ];
      case 'logistik':
        return [
          'Ingredients to restock',
          'Items expiring soon',
          'Pending PO drafts',
          'Unpaid invoices & due dates',
          'Latest stock changes',
        ];
      case 'marketing':
        return [
          'Quick promo ideas today',
          'Slowest selling menus',
          'Active & pending campaigns',
          'Menus with best Margin',
          'Sample promo caption',
        ];
      case 'kasir':
        return [
          'Check active cart',
          'Menus low on servings',
          'Today sales summary',
          'Payment method breakdown',
          'Offline & voice order tips',
        ];
    }
  }
  switch (role) {
    case 'owner':
      return [
        'Ringkasan usaha hari ini',
        'Stok apa yang kritis?',
        'Draf PO & batas anggaran',
        'Utang usaha belum lunas',
        'Menu terlaris & tersepi',
      ];
    case 'logistik':
      return [
        'Bahan yang perlu restok',
        'Bahan hampir kedaluwarsa',
        'Status saran beli & PO',
        'Faktur belum lunas',
        'Perubahan stok terbaru',
      ];
    case 'marketing':
      return [
        'Saran promo cepat hari ini',
        'Menu apa yang kurang laris?',
        'Status kampanye promo',
        'Menu dengan Margin terbaik',
        'Contoh caption promo',
      ];
    case 'kasir':
      return [
        'Cek keranjang sekarang',
        'Menu yang porsinya terbatas',
        'Omzet kasir hari ini',
        'Pembagian Tunai / QRIS / Debit',
        'Status offline & tips suara',
      ];
  }
}

export function buildWelcomeMessage(ctx: AssistantContext): ChatMessage {
  const { role, businessName, lang } = ctx;
  const s = computeSnapshot(ctx);
  const roleLabel = ROLE_TEXT[lang][role].title;

  if (lang === 'en') {
    let briefing = '';
    if (role === 'owner') {
      briefing = `Today's Omzet: ${formatRp(s.todayRevenue)} (${s.todayTxs.length} orders) · ${s.criticalIngs.length} critical stock · ${s.pendingSuggestions.length} pending PO · ${s.pendingCampaigns.length} pending promos.`;
    } else if (role === 'logistik') {
      briefing = `${s.criticalIngs.length} critical & ${s.lowIngs.length} low stock items · ${s.expiringIngs.length} expiring soon · ${s.unpaidPurchases.length} unpaid invoices (${formatCompactRpByLang(s.totalPayable, lang)}).`;
    } else if (role === 'marketing') {
      briefing = `${s.promoCards.length} quick promo signals ready · ${s.pendingCampaigns.length} campaigns waiting approval · ${s.expiringIngs.length} near-expiry ingredients to highlight.`;
    } else {
      briefing = `${ctx.data.menus.length} menu items ready · ${s.cartItemsCount} items in cart (${formatRp(s.cartTotal)}) · ${ctx.isOffline ? `Offline mode (${ctx.pendingSyncCount} waiting sync)` : 'Online'}.`;
    }
    return makeChatMessage(
      'assistant',
      `Hi! I am your ${roleLabel} assistant for ${businessName} (local simulation, zero external API).\n\nLive snapshot: ${briefing}\n\nTap a quick question below or type anything about your role.`,
      lang,
      'welcome'
    );
  }

  let briefing = '';
  if (role === 'owner') {
    briefing = `Omzet hari ini ${formatRp(s.todayRevenue)} (${s.todayTxs.length} transaksi) · ${s.criticalIngs.length} stok kritis · ${s.pendingSuggestions.length} draf PO menunggu · ${s.pendingCampaigns.length} promo menunggu.`;
  } else if (role === 'logistik') {
    briefing = `${s.criticalIngs.length} bahan kritis & ${s.lowIngs.length} menipis · ${s.expiringIngs.length} hampir kedaluwarsa · ${s.unpaidPurchases.length} faktur belum lunas (${formatCompactRpByLang(s.totalPayable, lang)}).`;
  } else if (role === 'marketing') {
    briefing = `${s.promoCards.length} sinyal promo cepat siap dipakai · ${s.pendingCampaigns.length} kampanye menunggu persetujuan · ${s.expiringIngs.length} bahan hampir kedaluwarsa.`;
  } else {
    briefing = `${ctx.data.menus.length} menu tersedia · ${s.cartItemsCount} item di keranjang (${formatRp(s.cartTotal)}) · ${ctx.isOffline ? `Mode Offline (${ctx.pendingSyncCount} transaksi menunggu kirim)` : 'Online'}.`;
  }
  return makeChatMessage(
    'assistant',
    `Halo! Saya asisten lokal untuk peran ${roleLabel} di ${businessName} (100% simulasi tanpa koneksi luar).\n\nKondisi saat ini: ${briefing}\n\nPilih pertanyaan cepat di bawah atau ketik bebas sesuai kebutuhan Anda.`,
    lang,
    'welcome'
  );
}

function hasAny(text: string, keywords: string[]): boolean {
  return keywords.some((k) => text.includes(k));
}

export function generateAssistantReply(rawInput: string, ctx: AssistantContext): string {
  const q = rawInput.toLowerCase().trim();
  const { lang, role, businessName, data } = ctx;
  const s = computeSnapshot(ctx);
  const en = lang === 'en';

  if (data.ingredients.length === 0 && data.menus.length === 0 && data.transactions.length === 0) {
    return en
      ? `The simulation data for ${businessName} is still empty. Open Settings and click "Load Sample Data" so I can read live Omzet, stock, PO drafts, and menu signals for you.`
      : `Data simulasi di ${businessName} masih kosong. Buka menu Pengaturan lalu klik "Muat Data Contoh" supaya saya bisa membaca Omzet, stok, draf PO, dan sinyal promo secara langsung.`;
  }

  // Thanks / greeting
  if (hasAny(q, ['terima kasih', 'makasih', 'thanks', 'thank you', 'mantap', 'sip', 'oke'])) {
    return en
      ? 'Glad to help! Let me know anytime you want to check store conditions.'
      : 'Sama-sama! Silakan tanya lagi kapan saja kalau ingin mengecek kondisi usaha.';
  }

  // Cart / active order
  if (hasAny(q, ['keranjang', 'cart', 'pesanan aktif', 'cek order', 'active order'])) {
    if (ctx.cart.length === 0) {
      return en
        ? `Your cashier cart is currently empty (0 items). You can add menus directly on the Cashier page or try typing casual orders like "kopsus 2 gocap".`
        : `Keranjang kasir saat ini masih kosong (0 item). Tambahkan menu di halaman Kasir atau coba ketik pesanan santai seperti "kopsus loro bayar gocap".`;
    }
    const lines = ctx.cart.map(
      (it) => `- ${it.name} x${it.qty} = ${formatRp(it.qty * it.price)}`
    );
    return en
      ? `Active cart (${s.cartItemsCount} items):\n${lines.join('\n')}\nSubtotal: ${formatRp(s.cartTotal)}.`
      : `Isi keranjang sekarang (${s.cartItemsCount} item):\n${lines.join('\n')}\nSubtotal: ${formatRp(s.cartTotal)}.`;
  }

  // Offline / sync
  if (hasAny(q, ['offline', 'wifi', 'internet', 'sinkron', 'sync', 'antre', 'queue', 'sinyal'])) {
    const modeLine = ctx.isOffline
      ? en
        ? 'Status: Offline mode active. Cashier still saves orders locally.'
        : 'Status: Mode Offline aktif. Kasir tetap bisa melayani dan menyimpan pesanan secara lokal.'
      : en
        ? 'Status: Online and ready.'
        : 'Status: Online dan terhubung.';
    const queueLine =
      ctx.pendingSyncCount > 0
        ? en
          ? `There are ${ctx.pendingSyncCount} offline order(s) waiting to sync.`
          : `Ada ${ctx.pendingSyncCount} transaksi offline yang menunggu dikirim.`
        : en
          ? 'No pending offline orders.'
          : 'Tidak ada antrean transaksi offline.';
    return `${modeLine}\n${queueLine}\n${
      en
        ? 'Tip: For voice/casual orders, type slang like "kopsus 2" or "amano 1 gocap" — the offline parser works without internet.'
        : 'Tips: Pesanan suara/bahasa santai seperti "kopsus loro" atau "amano 1 bayar gocap" tetap jalan lewat Pembaca Offline tanpa internet.'
    }`;
  }

  // Payment breakdown
  if (hasAny(q, ['pembagian', 'metode bayar', 'tunai', 'qris', 'debit', 'payment', 'breakdown'])) {
    const entries = Array.from(s.payBreakdown.entries()).sort((a, b) => b[1] - a[1]);
    if (entries.length === 0) {
      return en ? 'No payment transactions recorded yet.' : 'Belum ada transaksi pembayaran yang tercatat.';
    }
    const lines = entries.map(([m, amt]) => {
      const pct = s.totalRevenue > 0 ? Math.round((amt / s.totalRevenue) * 100) : 0;
      const label = en && m === 'Tunai' ? 'Cash' : m;
      return `- ${label}: ${formatRp(amt)} (${pct}%)`;
    });
    return en
      ? `Payment method breakdown (${data.transactions.length} orders):\n${lines.join('\n')}`
      : `Pembagian metode pembayaran (${data.transactions.length} transaksi):\n${lines.join('\n')}`;
  }

  // Limited servings (Cashier)
  if (hasAny(q, ['porsi', 'terbatas', 'servings', 'availability', 'siap jual'])) {
    if (s.limitedMenus.length === 0) {
      return en
        ? 'All menus currently have more than 10 servings available from recipe stock.'
        : 'Semua menu saat ini punya stok resep cukup untuk lebih dari 10 porsi.';
    }
    const lines = s.limitedMenus.slice(0, 5).map(
      (x) => `- ${x.menu.name}: ${x.max} ${en ? 'servings left' : 'porsi tersisa'}`
    );
    return en
      ? `Menus with limited recipe stock (<= 10 servings):\n${lines.join('\n')}`
      : `Menu dengan sisa stok resep terbatas (<= 10 porsi):\n${lines.join('\n')}`;
  }

  // Expiry alerts
  if (hasAny(q, ['kedaluwarsa', 'kadaluarsa', 'expired', 'expiring', 'expiry', 'basi', 'segera habis'])) {
    if (s.expiringIngs.length === 0) {
      return en
        ? 'No ingredients are expiring within the next 5 days.'
        : 'Tidak ada bahan yang mendekati kedaluwarsa dalam 5 hari ke depan.';
    }
    const lines = s.expiringIngs.slice(0, 5).map(({ ing, days }) => {
      const dayText = en
        ? days <= 0
          ? 'today'
          : `${days} day(s)`
        : days <= 0
          ? 'hari ini'
          : `${days} hari lagi`;
      return `- ${ing.name}: ${formatNumber(ing.stock)} ${labelUnit(ing.unit, lang)} (${dayText}, ${formatDateByLang(ing.expiryDate || '', lang)})`;
    });
    return en
      ? `Ingredients expiring soon (${s.expiringIngs.length}):\n${lines.join('\n')}\nSuggestion: Turn these into a 20% Flash Promo on the Marketing page.`
      : `Bahan hampir kedaluwarsa (${s.expiringIngs.length}):\n${lines.join('\n')}\nSaran: Manfaatkan jadi Promo Kilat di halaman Pemasaran agar stok cepat terserap.`;
  }

  // Stock & restock
  if (
    hasAny(q, ['stok', 'stock', 'bahan', 'ingredient', 'restok', 'restock', 'kritis', 'menipis', 'tipis', 'critical'])
  ) {
    const urgent = [...s.criticalIngs, ...s.lowIngs];
    if (urgent.length === 0) {
      return en
        ? `All ${data.ingredients.length} ingredients are currently in Safe stock status.`
        : `Seluruh ${data.ingredients.length} bahan baku saat ini dalam kondisi Aman.`;
    }
    const lines = urgent.slice(0, 6).map((ing) => {
      const st = getIngredientStatus(ing);
      const stLabel = en ? (st === 'Kritis' ? 'Critical' : 'Low') : st;
      const d = estimateDaysLeft(ing);
      const dText = d >= 999 ? '-' : `${d.toFixed(1)} ${en ? 'days' : 'hari'}`;
      return `- ${ing.name} (${stLabel}): ${formatNumber(ing.stock)}/${formatNumber(ing.minStock)} ${labelUnit(ing.unit, lang)} · ~${dText}`;
    });
    return en
      ? `Stock needing attention (${s.criticalIngs.length} critical, ${s.lowIngs.length} low):\n${lines.join('\n')}\nOpen Restock Ideas to generate or review PO drafts.`
      : `Bahan yang perlu perhatian (${s.criticalIngs.length} kritis, ${s.lowIngs.length} menipis):\n${lines.join('\n')}\nBuka halaman Saran pembelian untuk cek perbandingan supplier dan draf PO.`;
  }

  // Invoices / Utang Usaha / SAK EMKM journal
  if (hasAny(q, ['utang', 'hutang', 'faktur', 'invoice', 'jatuh tempo', 'lunas', 'jurnal', 'sak emkm', 'debit', 'kredit', 'payable', 'unpaid', 'debt'])) {
    if (s.unpaidPurchases.length === 0) {
      return en
        ? `No unpaid supplier invoices right now (Utang Usaha: Rp0). Total SAK EMKM journal entries recorded: ${data.journalEntries.length}.`
        : `Tidak ada faktur pembelian yang belum lunas saat ini (Utang Usaha: Rp0). Total catatan jurnal SAK EMKM: ${data.journalEntries.length} baris.`;
    }
    const lines = s.unpaidPurchases.slice(0, 4).map(
      (p) =>
        `- ${p.invoiceNo} · ${p.supplier}: ${formatRp(p.totalCost)} (${en ? 'due' : 'jatuh tempo'} ${formatDateByLang(p.dueDate || p.date, lang)})`
    );
    return en
      ? `Unpaid supplier invoices (${s.unpaidPurchases.length} · Total Utang Usaha ${formatRp(s.totalPayable)}):\n${lines.join('\n')}\nSAK EMKM journal entries: ${data.journalEntries.length}.`
      : `Faktur belum lunas (${s.unpaidPurchases.length} · Total Utang Usaha ${formatRp(s.totalPayable)}):\n${lines.join('\n')}\nTotal catatan jurnal SAK EMKM (Debit & Kredit): ${data.journalEntries.length} baris.`;
  }

  // PO / suggestions / budget
  if (hasAny(q, ['po', 'saran beli', 'anggaran', 'budget', 'supplier', 'pemasok', 'draft', 'draf'])) {
    if (s.pendingSuggestions.length === 0 && s.approvedSuggestions.length === 0) {
      return en
        ? `There are no pending or approved PO drafts right now. Current automatic PO budget cap: ${formatRp(s.autoBudgetCap)}.`
        : `Belum ada draf PO yang menunggu atau disetujui saat ini. Batas anggaran otomatis per PO: ${formatRp(s.autoBudgetCap)}.`;
    }
    const lines = s.pendingSuggestions.slice(0, 4).map((sug) => {
      const capFlag =
        sug.withinBudget === false
          ? en
            ? 'Over budget'
            : 'Melebihi anggaran'
          : en
            ? 'Within budget'
            : 'Sesuai anggaran';
      return `- ${sug.ingredientName} (${sug.suggestedQty} ${labelUnit(sug.unit, lang)}) · ${sug.supplierName || '-'} · ${formatRp(sug.estimatedCost)} · ${capFlag}`;
    });
    return en
      ? `PO status: ${s.pendingSuggestions.length} pending, ${s.approvedSuggestions.length} approved · Auto budget cap: ${formatRp(s.autoBudgetCap)}.${
          lines.length ? `\n${lines.join('\n')}` : ''
        }`
      : `Status PO: ${s.pendingSuggestions.length} menunggu, ${s.approvedSuggestions.length} disetujui · Batas anggaran otomatis: ${formatRp(s.autoBudgetCap)}.${
          lines.length ? `\n${lines.join('\n')}` : ''
        }`;
  }

  // Margin / HPP / recipes
  if (hasAny(q, ['hpp', 'margin', 'resep', 'takaran', 'cogs', 'recipe', 'untung'])) {
    const withMargin = data.menus
      .map((m) => {
        const cogs = computeMenuCogs(m, data.ingredients);
        const pct = m.price > 0 ? ((m.price - cogs) / m.price) * 100 : 0;
        return { m, cogs, pct };
      })
      .sort((a, b) => b.pct - a.pct);
    const lines = withMargin.slice(0, 5).map(
      (x) => `- ${x.m.name}: ${formatRp(x.m.price)} · HPP ${formatRp(x.cogs)} · Margin ${x.pct.toFixed(1)}%`
    );
    return en
      ? `Top menus by Margin & HPP:\n${lines.join('\n')}`
      : `Menu dengan Margin & HPP terbaik:\n${lines.join('\n')}`;
  }

  // Sample caption
  if (hasAny(q, ['caption', 'contoh tulisan', 'teks promo', 'copywriting', 'ig', 'instagram', 'tiktok'])) {
    const card = s.promoCards[0];
    if (!card) {
      return en
        ? `Quick caption idea for ${businessName}:\n"Fresh favorites ready today at ${businessName}! Drop by with friends and enjoy special bundles at the counter."`
        : `Contoh caption untuk ${businessName}:\n"Menu favorit siap menemani harimu di ${businessName}! Mampir bareng teman dan nikmati harga hemat langsung di kasir hari ini."`;
    }
    return en
      ? `Ready-to-use caption for "${card.title}":\n\n${card.caption}`
      : `Contoh caption siap pakai untuk "${card.title}":\n\n${card.caption}`;
  }

  // Promo & campaigns
  if (hasAny(q, ['promo', 'kampanye', 'campaign', 'marketing', 'pemasaran', 'poster', 'diskon', 'ide'])) {
    const signalLines = s.promoCards
      .slice(0, 3)
      .map((c) => `- ${c.title}: ${c.reason}`);
    const campLine = en
      ? `Campaigns: ${s.pendingCampaigns.length} pending, ${s.approvedCampaigns.length} approved.`
      : `Kampanye: ${s.pendingCampaigns.length} menunggu persetujuan, ${s.approvedCampaigns.length} disetujui.`;
    return en
      ? `${campLine}\n${
          signalLines.length
            ? `Quick promo ideas:\n${signalLines.join('\n')}`
            : 'No urgent promo signals detected right now.'
        }`
      : `${campLine}\n${
          signalLines.length
            ? `Saran promo cepat:\n${signalLines.join('\n')}`
            : 'Belum ada sinyal promo mendesak saat ini.'
        }`;
  }

  // Top & slowest menus
  if (hasAny(q, ['terlaris', 'favorit', 'laku', 'sepi', 'kurang laris', 'top', 'best', 'slow', 'menu'])) {
    const topStr = s.topMenus.map((m) => `- ${m.name}: ${m.qty} ${en ? 'sold' : 'porsi'} (${formatRp(m.rev)})`).join('\n');
    const slowStr = s.slowMenus.map((m) => `- ${m.name}: ${m.qty} ${en ? 'sold' : 'porsi'}`).join('\n');
    if (hasAny(q, ['sepi', 'kurang', 'slow'])) {
      return en
        ? `Slowest selling menus:\n${slowStr}\nTip: Pair one with a bestseller in a bundle promo.`
        : `Menu yang paling sepi / kurang laris:\n${slowStr}\nSaran: Gabungkan dengan menu favorit dalam paket hemat.`;
    }
    return en
      ? `Top selling menus:\n${topStr}\n\nSlowest menus:\n${slowStr}`
      : `Menu terlaris:\n${topStr}\n\nMenu kurang laris:\n${slowStr}`;
  }

  // Revenue / gross profit / sales
  if (hasAny(q, ['omzet', 'penjualan', 'pendapatan', 'laba', 'profit', 'revenue', 'sales', 'laporan', 'report'])) {
    return en
      ? `Sales snapshot (${businessName}):\n- Today: ${formatRp(s.todayRevenue)} (${s.todayTxs.length} orders · Gross Profit ${formatRp(s.todayGrossProfit)})\n- All recorded (${data.transactions.length} orders): Omzet ${formatRp(s.totalRevenue)} · Laba Kotor ${formatRp(s.totalGrossProfit)} · Margin ${s.grossMarginPct.toFixed(1)}%\n- Average order: ${formatRp(s.avgBasket)}`
      : `Ringkasan Omzet & Laba Kotor (${businessName}):\n- Hari ini: ${formatRp(s.todayRevenue)} (${s.todayTxs.length} transaksi · Laba Kotor ${formatRp(s.todayGrossProfit)})\n- Total tercatat (${data.transactions.length} transaksi): Omzet ${formatRp(s.totalRevenue)} · Laba Kotor ${formatRp(s.totalGrossProfit)} · Margin ${s.grossMarginPct.toFixed(1)}%\n- Rata-rata per struk: ${formatRp(s.avgBasket)}`;
  }

  // Stock changes / activity logs
  if (hasAny(q, ['mutasi', 'perubahan', 'aktivitas', 'activity', 'log', 'riwayat', 'history', 'terbaru'])) {
    if (role === 'logistik' && data.stockMutations.length > 0) {
      const lines = data.stockMutations.slice(0, 4).map(
        (m) => `- ${m.ingredientName}: ${m.delta >= 0 ? '+' : ''}${formatNumber(m.delta)} ${labelUnit(m.unit, lang)} (${m.reason})`
      );
      return en
        ? `Latest stock changes:\n${lines.join('\n')}`
        : `Perubahan stok terbaru:\n${lines.join('\n')}`;
    }
    const lines = data.activities.slice(0, 4).map((a) => `- ${a.title} (${a.actorName})`);
    return lines.length > 0
      ? en
        ? `Latest store activity:\n${lines.join('\n')}`
        : `Aktivitas usaha terbaru:\n${lines.join('\n')}`
      : en
        ? 'No activity recorded yet.'
        : 'Belum ada aktivitas yang tercatat.';
  }

  // Role-specific full summary / default help
  if (hasAny(q, ['ringkasan', 'summary', 'hari ini', 'today', 'kondisi', 'status', 'halo', 'hai', 'hello', 'hi', 'bantu', 'help'])) {
    if (role === 'owner') {
      return en
        ? `Owner Summary — ${businessName}:\n- Today's Omzet: ${formatRp(s.todayRevenue)} (${s.todayTxs.length} orders · Laba Kotor ${formatRp(s.todayGrossProfit)})\n- Total Margin: ${s.grossMarginPct.toFixed(1)}% · Utang Usaha: ${formatRp(s.totalPayable)}\n- Stock alerts: ${s.criticalIngs.length} critical, ${s.lowIngs.length} low\n- Approvals waiting: ${s.pendingSuggestions.length} PO drafts, ${s.pendingCampaigns.length} promo campaigns`
        : `Ringkasan Pemilik — ${businessName}:\n- Omzet hari ini: ${formatRp(s.todayRevenue)} (${s.todayTxs.length} transaksi · Laba Kotor ${formatRp(s.todayGrossProfit)})\n- Margin total: ${s.grossMarginPct.toFixed(1)}% · Utang Usaha: ${formatRp(s.totalPayable)}\n- Perhatian stok: ${s.criticalIngs.length} kritis, ${s.lowIngs.length} menipis\n- Menunggu persetujuan: ${s.pendingSuggestions.length} draf PO, ${s.pendingCampaigns.length} promo`;
    }
    if (role === 'logistik') {
      return en
        ? `Inventory Summary — ${businessName}:\n- ${s.criticalIngs.length} critical & ${s.lowIngs.length} low ingredients\n- ${s.expiringIngs.length} expiring within 5 days\n- PO drafts: ${s.pendingSuggestions.length} pending, ${s.approvedSuggestions.length} approved\n- Unpaid invoices: ${s.unpaidPurchases.length} (${formatRp(s.totalPayable)})`
        : `Ringkasan Stok & Pembelian — ${businessName}:\n- ${s.criticalIngs.length} bahan kritis & ${s.lowIngs.length} menipis\n- ${s.expiringIngs.length} bahan hampir kedaluwarsa (<= 5 hari)\n- Draf PO: ${s.pendingSuggestions.length} menunggu, ${s.approvedSuggestions.length} disetujui\n- Faktur belum lunas: ${s.unpaidPurchases.length} (${formatRp(s.totalPayable)})`;
    }
    if (role === 'marketing') {
      return en
        ? `Marketing Summary — ${businessName}:\n- ${s.promoCards.length} quick promo signals ready\n- Campaigns: ${s.pendingCampaigns.length} pending, ${s.approvedCampaigns.length} approved\n- Top menu: ${s.topMenus[0]?.name || '-'} (${s.topMenus[0]?.qty || 0} sold)\n- Slowest menu: ${s.slowMenus[0]?.name || '-'} (${s.slowMenus[0]?.qty || 0} sold)`
        : `Ringkasan Pemasaran — ${businessName}:\n- ${s.promoCards.length} sinyal promo cepat siap dipakai\n- Kampanye: ${s.pendingCampaigns.length} menunggu, ${s.approvedCampaigns.length} disetujui\n- Menu terlaris: ${s.topMenus[0]?.name || '-'} (${s.topMenus[0]?.qty || 0} porsi)\n- Menu kurang laris: ${s.slowMenus[0]?.name || '-'} (${s.slowMenus[0]?.qty || 0} porsi)`;
    }
    return en
      ? `Cashier Summary — ${businessName}:\n- Today: ${s.todayTxs.length} orders (${formatRp(s.todayRevenue)})\n- Active cart: ${s.cartItemsCount} items (${formatRp(s.cartTotal)})\n- Limited menus (<=10 servings): ${s.limitedMenus.length}\n- Network: ${ctx.isOffline ? `Offline (${ctx.pendingSyncCount} waiting)` : 'Online'}`
      : `Ringkasan Kasir — ${businessName}:\n- Hari ini: ${s.todayTxs.length} transaksi (${formatRp(s.todayRevenue)})\n- Keranjang aktif: ${s.cartItemsCount} item (${formatRp(s.cartTotal)})\n- Menu porsi terbatas (<=10): ${s.limitedMenus.length}\n- Koneksi: ${ctx.isOffline ? `Offline (${ctx.pendingSyncCount} menunggu)` : 'Online'}`;
  }

  // Fallback guiding user to topics supported for their role
  const prompts = getRoleQuickPrompts(role, lang).slice(0, 3).join(', ');
  return en
    ? `I am a local simulation assistant reading your live ${ROLE_TEXT.en[role].title} data. I did not catch that exact question yet—try asking about: ${prompts}.`
    : `Saya asisten simulasi lokal yang membaca data aktif peran ${ROLE_TEXT.id[role].title}. Pertanyaan itu belum saya kenali—coba tanyakan seputar: ${prompts}.`;
}
