import type { Ingredient, MenuItem, StockUnit, RecipeUnit, Transaction } from '../types';

export function formatRp(value: number): string {
  const rounded = Math.round(Number.isFinite(value) ? value : 0);
  const abs = Math.abs(rounded).toLocaleString('id-ID');
  return rounded < 0 ? `-Rp${abs}` : `Rp${abs}`;
}

export function formatCompactRp(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `Rp${(value / 1_000_000).toFixed(1).replace('.', ',')} jt`;
  if (abs >= 1_000) return `Rp${Math.round(value / 1_000)} rb`;
  return formatRp(value);
}

export function formatNumber(value: number, maxDecimals = 2): string {
  if (!Number.isFinite(value)) return '0';
  return Number(value).toLocaleString('id-ID', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  });
}

export function toDateStr(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + days);
  return toDateStr(dt);
}

export function daysBetweenInclusive(start: string, end: string): number {
  const a = new Date(start + 'T00:00:00');
  const b = new Date(end + 'T00:00:00');
  return Math.max(1, Math.round((b.getTime() - a.getTime()) / 86_400_000) + 1);
}

export function formatDateId(dateStr: string): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return dt.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatTimeId(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

export function slugifyId(input: string, fallback = 'item'): string {
  const clean = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return clean || fallback;
}

export function makeId(prefix: string): string {
  const ts = Date.now().toString(36);
  const rnd = Math.random().toString(36).slice(2, 6);
  return `${prefix}-${ts}-${rnd}`.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 60);
}

export function unitConversionDefaults(unit: StockUnit): {
  recipeUnit: RecipeUnit;
  conversionFactor: number;
} {
  switch (unit) {
    case 'kg':
      return { recipeUnit: 'g', conversionFactor: 1000 };
    case 'liter':
      return { recipeUnit: 'ml', conversionFactor: 1000 };
    case 'kemasan':
      return { recipeUnit: 'g', conversionFactor: 500 };
    case 'pcs':
      return { recipeUnit: 'pcs', conversionFactor: 1 };
  }
}

export type StockStatus = 'Aman' | 'Menipis' | 'Kritis';

export function getIngredientStatus(ing: Ingredient): StockStatus {
  if (ing.stock <= 0 || ing.stock <= ing.minStock * 0.65) return 'Kritis';
  if (ing.stock <= ing.minStock) return 'Menipis';
  return 'Aman';
}

export function estimateDaysLeft(ing: Ingredient): number {
  if (ing.dailyUsage <= 0) return 999;
  return ing.stock / ing.dailyUsage;
}

export function computeMenuCogs(menu: MenuItem, ingredients: Ingredient[]): number {
  const byId = new Map(ingredients.map((i) => [i.id, i]));
  return menu.recipe.reduce((sum, item) => {
    const ing = byId.get(item.ingredientId);
    if (!ing || ing.conversionFactor <= 0) return sum;
    return sum + (item.qty / ing.conversionFactor) * ing.costPerUnit;
  }, 0);
}

export function computeMaxServings(menu: MenuItem, ingredients: Ingredient[]): number {
  if (menu.recipe.length === 0) return 999;
  const byId = new Map(ingredients.map((i) => [i.id, i]));
  let minServings = Infinity;
  for (const r of menu.recipe) {
    const ing = byId.get(r.ingredientId);
    if (!ing || r.qty <= 0) continue;
    const stockInRecipeUnits = ing.stock * ing.conversionFactor;
    const possible = Math.floor(stockInRecipeUnits / r.qty);
    minServings = Math.min(minServings, Math.max(0, possible));
  }
  return minServings === Infinity ? 999 : minServings;
}

/**
 * Proportional discount allocation across transaction line items.
 * Guarantees that the sum of allocated net revenues equals tx.total exactly.
 */
export function allocateDiscountProportionally(tx: Transaction): Array<{
  menuId: string;
  name: string;
  qty: number;
  grossRevenue: number;
  allocatedDiscount: number;
  netRevenue: number;
  cogs: number;
}> {
  const subtotal = tx.items.reduce((s, it) => s + it.unitPrice * it.qty, 0);
  const discount = Math.min(Math.max(0, tx.discount || 0), subtotal);
  let remainingDiscount = discount;

  return tx.items.map((it, idx) => {
    const gross = it.unitPrice * it.qty;
    const isLast = idx === tx.items.length - 1;
    const itemDiscount =
      subtotal <= 0
        ? 0
        : isLast
          ? Math.max(0, remainingDiscount)
          : Math.min(remainingDiscount, Math.round((gross / subtotal) * discount));
    remainingDiscount -= itemDiscount;
    return {
      menuId: it.menuId,
      name: it.name,
      qty: it.qty,
      grossRevenue: gross,
      allocatedDiscount: itemDiscount,
      netRevenue: gross - itemDiscount,
      cogs: (it.unitCogs || 0) * it.qty,
    };
  });
}

export function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number>>): void {
  const escapeCell = (cell: string | number) => {
    const str = String(cell ?? '');
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}
