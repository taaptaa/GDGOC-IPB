import type { Ingredient, MenuItem, Transaction } from '../types';
import { formatRp, toDateStr } from './format';
import { formatDateByLang, labelUnit, type Language } from './i18n';

export interface PromoActionCard {
  id: string;
  kind: 'expiring' | 'low_selling';
  badge: string;
  title: string;
  reason: string;
  targetMenuId: string;
  targetMenuName: string;
  posterSubtitle: string;
  posterPriceText: string;
  caption: string;
  urgency: 'danger' | 'warn';
}

export function daysUntilExpiry(expiryDate?: string): number | null {
  if (!expiryDate) return null;
  const today = new Date(toDateStr() + 'T00:00:00');
  const exp = new Date(expiryDate + 'T00:00:00');
  if (Number.isNaN(exp.getTime())) return null;
  return Math.round((exp.getTime() - today.getTime()) / 86_400_000);
}

export function buildPromoActionCards(
  ingredients: Ingredient[],
  menus: MenuItem[],
  transactions: Transaction[],
  businessName: string,
  lang: Language = 'id'
): PromoActionCard[] {
  const isEn = lang === 'en';
  const cards: PromoActionCard[] = [];

  // 1. Detect near-expiry ingredients (<= 5 days) and map them to a menu using that ingredient
  for (const ing of ingredients) {
    const daysLeft = daysUntilExpiry(ing.expiryDate);
    if (daysLeft === null || daysLeft > 5 || ing.stock <= 0) continue;

    const linkedMenu =
      menus.find((m) => m.recipe.some((r) => r.ingredientId === ing.id)) || menus[0];
    if (!linkedMenu) continue;

    const promoPrice = Math.max(5000, Math.round((linkedMenu.price * 0.8) / 1000) * 1000);
    const dayLabel = isEn
      ? daysLeft <= 0
        ? 'today'
        : `in ${daysLeft} days`
      : daysLeft <= 0
        ? 'hari ini'
        : `${daysLeft} hari lagi`;
    const dateLabel = formatDateByLang(ing.expiryDate!, lang);

    cards.push({
      id: `act-exp-${ing.id}`,
      kind: 'expiring',
      badge: isEn
        ? daysLeft <= 2
          ? 'SELL FAST'
          : 'EXPIRING SOON'
        : daysLeft <= 2
          ? 'SEGERA HABISKAN'
          : 'HAMPIR KEDALUWARSA',
      title: isEn ? `Flash Promo ${linkedMenu.name}` : `Promo Kilat ${linkedMenu.name}`,
      reason: isEn
        ? `${ing.name} has ${ing.stock} ${labelUnit(ing.unit, lang)} left and expires soon (${dayLabel}, ${dateLabel}).`
        : `${ing.name} tersisa ${ing.stock} ${ing.unit} dan hampir kedaluwarsa (${dayLabel}, ${dateLabel}).`,
      targetMenuId: linkedMenu.id,
      targetMenuName: linkedMenu.name,
      posterSubtitle: isEn
        ? `Flash Sale 20% · Enjoy fresh stock before ${dateLabel}`
        : `Diskon 20% · Pakai bahan segar sebelum ${dateLabel}`,
      posterPriceText: formatRp(promoPrice),
      caption: isEn
        ? `TODAY'S FLASH SALE at ${businessName}! ⚡\n\nEnjoy fresh ${linkedMenu.name} for only ${formatRp(promoPrice)} (was ${formatRp(linkedMenu.price)}). Freshly made with quality ingredients before the batch rotates.\n\nLimited stock — drop by or order at the counter now!`
        : `DISKON KILAT HARI INI di ${businessName}! ⚡\n\nNikmati ${linkedMenu.name} segar spesial hanya ${formatRp(promoPrice)} (dari ${formatRp(linkedMenu.price)}). Dibuat segar pakai bahan pilihan sebelum berganti stok baru.\n\nJumlah terbatas — mampir sekarang atau pesan langsung di kasir!`,
      urgency: daysLeft <= 2 ? 'danger' : 'warn',
    });
  }

  // 2. Detect low-selling menus from real transactions
  const qtyMap = new Map<string, number>();
  for (const m of menus) qtyMap.set(m.id, 0);
  for (const tx of transactions) {
    for (const it of tx.items) {
      qtyMap.set(it.menuId, (qtyMap.get(it.menuId) || 0) + it.qty);
    }
  }

  const slowMenus = menus
    .map((m) => ({ menu: m, qty: qtyMap.get(m.id) || 0 }))
    .filter((x) => x.qty <= 3)
    .sort((a, b) => a.qty - b.qty)
    .slice(0, 2);

  for (const { menu, qty } of slowMenus) {
    cards.push({
      id: `act-slow-${menu.id}`,
      kind: 'low_selling',
      badge: isEn ? 'LOW SALES' : 'KURANG LARIS',
      title: isEn ? `Boost ${menu.name} Sales` : `Dorong Penjualan ${menu.name}`,
      reason: isEn
        ? `${menu.name} only sold ${qty} portions in current transactions. Great candidate for a bundle promo.`
        : `${menu.name} baru terjual ${qty} porsi dari transaksi yang tercatat. Cocok didorong dengan promo paket hemat.`,
      targetMenuId: menu.id,
      targetMenuName: menu.name,
      posterSubtitle: isEn
        ? 'Special Pick · Save more when paired with favorites'
        : 'Pilihan Spesial · Lebih hemat beli bareng menu favorit',
      posterPriceText: formatRp(menu.price),
      caption: isEn
        ? `Have you tried ${menu.name} at ${businessName}? ✨\n\nA perfect companion for work or relaxing afternoons at ${formatRp(menu.price)}.\n\nTag a friend and order today!`
        : `Sudah coba ${menu.name} di ${businessName}? ✨\n\nPas banget buat menemani jam kerja atau santai sore dengan harga ${formatRp(menu.price)}.\n\nAjak temanmu dan pesan hari ini!`,
      urgency: 'warn',
    });
  }

  return cards.slice(0, 4);
}
