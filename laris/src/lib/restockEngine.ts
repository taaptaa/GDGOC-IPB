import type { Ingredient, PurchaseSuggestion, SupplierQuote } from '../types';
import { estimateDaysLeft, getIngredientStatus, makeId } from './format';

export const DEFAULT_AUTO_BUDGET_CAP = 750_000;

export function buildSupplierQuotes(ingredient: Ingredient, qty: number): SupplierQuote[] {
  const safeQty = Math.max(0.5, qty);
  const rawQuotes =
    ingredient.supplierQuotes && ingredient.supplierQuotes.length > 0
      ? ingredient.supplierQuotes
      : [
          {
            supplierName: `Distributor Utama ${ingredient.category}`,
            unitPrice: ingredient.costPerUnit,
            shippingCost: 18_000,
            leadTimeDays: 1,
            note: 'Pemasok langganan utama',
          },
          {
            supplierName: `Grosir Hemat ${ingredient.category}`,
            unitPrice: Math.round(ingredient.costPerUnit * 0.94),
            shippingCost: 28_000,
            leadTimeDays: 2,
            note: 'Harga satuan lebih hemat, kirim reguler',
          },
          {
            supplierName: `Express Fresh ${ingredient.category}`,
            unitPrice: Math.round(ingredient.costPerUnit * 1.03),
            shippingCost: 10_000,
            leadTimeDays: 1,
            note: 'Ongkir ringan & tiba pagi hari',
          },
        ];

  return rawQuotes
    .map((q) => ({
      ...q,
      totalCost: Math.round(safeQty * q.unitPrice + q.shippingCost),
    }))
    .sort((a, b) => a.totalCost - b.totalCost);
}

export function generateAiDraftSuggestions(
  ingredients: Ingredient[],
  existingSuggestions: PurchaseSuggestion[],
  autoBudgetCap: number = DEFAULT_AUTO_BUDGET_CAP
): PurchaseSuggestion[] {
  const activeIngIds = new Set(
    existingSuggestions
      .filter((s) => s.status === 'Menunggu' || s.status === 'Disetujui')
      .map((s) => s.ingredientId)
  );

  const candidates = ingredients.filter((ing) => {
    const status = getIngredientStatus(ing);
    const days = estimateDaysLeft(ing);
    return status !== 'Aman' || days <= 3;
  });

  const drafts: PurchaseSuggestion[] = [];
  for (const ing of candidates) {
    if (activeIngIds.has(ing.id)) continue;
    const days = estimateDaysLeft(ing);
    const targetStock = Math.max(ing.minStock * 2.2, ing.dailyUsage * 5);
    const rawQty = Math.max(1, Math.ceil(targetStock - ing.stock));
    const suggestedQty = ing.unit === 'pcs' ? Math.max(10, rawQty) : rawQty;
    const quotes = buildSupplierQuotes(ing, suggestedQty);
    const best = quotes[0];
    const withinBudget = autoBudgetCap <= 0 ? true : best.totalCost <= autoBudgetCap;

    const savings = quotes.length > 1 ? quotes[quotes.length - 1].totalCost - best.totalCost : 0;
    const reason = `Stok ${ing.stock} ${ing.unit} (batas aman ${ing.minStock} ${ing.unit}, perkiraan habis ${days >= 999 ? '-' : days.toFixed(1)} hari).`;
    const aiRationale =
      savings > 0
        ? `Rekomendasi ${best.supplierName}: total paling hemat setelah ongkir (hemat Rp${savings.toLocaleString('id-ID')} dari pilihan termahal, lama kirim ${best.leadTimeDays} hari).`
        : `Rekomendasi ${best.supplierName} karena total harga termasuk ongkir paling hemat dengan lama kirim ${best.leadTimeDays} hari.`;

    drafts.push({
      id: makeId('po-draft'),
      ingredientId: ing.id,
      ingredientName: ing.name,
      supplierName: best.supplierName,
      suggestedQty,
      unit: ing.unit,
      unitPrice: best.unitPrice,
      shippingCost: best.shippingCost,
      leadTimeDays: best.leadTimeDays,
      estimatedCost: best.totalCost,
      autoBudgetCap,
      withinBudget,
      quotes,
      aiRationale,
      source: 'ai_restock',
      reason,
      note: withinBudget
        ? 'Masih di dalam batas anggaran otomatis. Menunggu persetujuan pemilik.'
        : `Melebihi batas anggaran otomatis (Rp${Math.round(autoBudgetCap).toLocaleString('id-ID')}) — perlu dicek pemilik.`,
      status: 'Menunggu',
    });
  }
  return drafts;
}

export function matchIngredientByName(rawName: string, ingredients: Ingredient[]): string {
  const norm = rawName.toLowerCase().trim();
  if (!norm || ingredients.length === 0) return ingredients[0]?.id || '';
  const tokens = norm.split(/[^a-z0-9]+/).filter((t) => t.length >= 2);
  let bestId = ingredients[0].id;
  let bestScore = -1;

  for (const ing of ingredients) {
    const target = `${ing.name} ${ing.id} ${ing.category}`.toLowerCase();
    let score = 0;
    if (target.includes(norm) || norm.includes(ing.name.toLowerCase())) score += 10;
    for (const tok of tokens) {
      if (target.includes(tok)) score += 2;
    }
    if (score > bestScore) {
      bestScore = score;
      bestId = ing.id;
    }
  }
  return bestScore > 0 ? bestId : ingredients[0].id;
}
