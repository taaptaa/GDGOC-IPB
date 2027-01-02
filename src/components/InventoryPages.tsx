import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  FilePlus2,
  Loader2,
  PencilLine,
  Plus,
  ScanLine,
  Search,
  SlidersHorizontal,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type {
  Ingredient,
  JournalEntry,
  PaymentMethodPurchase,
  Purchase,
  PurchaseSuggestion,
  StockMutation,
  StockUnit,
} from '../types';
import {
  downloadCsv,
  estimateDaysLeft,
  formatNumber,
  formatRp,
  getIngredientStatus,
  makeId,
  slugifyId,
  toDateStr,
  unitConversionDefaults,
} from '../lib/format';
import {
  AnimatedNumber,
  MaskReveal,
  ScrollReveal,
  SegmentedTabs,
  SpotlightCard,
  SpringButton,
  SpringModal,
  StatusText,
  TiltCard,
} from './MotionPrimitives';
import { DEFAULT_AUTO_BUDGET_CAP, generateAiDraftSuggestions } from '../lib/restockEngine';
import { ReceiptOcrModal } from './ReceiptOcrModal';
import {
  formatDateByLang,
  formatTimeByLang,
  labelPaymentMethodPurchase,
  labelPurchasePaymentStatus,
  labelStockStatus,
  labelSuggestionStatus,
  labelUnit,
  useLanguage,
} from '../lib/i18n';

export function StokPage({
  ingredients,
  onAddIngredient,
  onJumpToMutasi,
  onToast,
}: {
  ingredients: Ingredient[];
  onAddIngredient: (ing: Ingredient) => Promise<void>;
  onJumpToMutasi: (ingredientId: string) => void;
  onToast: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}) {
  const { lang, t } = useLanguage();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | 'Aman' | 'Menipis' | 'Kritis'>('Semua');
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Kopi');
  const [unit, setUnit] = useState<StockUnit>('kg');
  const [stock, setStock] = useState('1');
  const [minStock, setMinStock] = useState('1');
  const [dailyUsage, setDailyUsage] = useState('0.5');
  const [costPerUnit, setCostPerUnit] = useState('50000');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ingredients.filter((ing) => {
      const st = getIngredientStatus(ing);
      if (statusFilter !== 'Semua' && st !== statusFilter) return false;
      if (!q) return true;
      return ing.name.toLowerCase().includes(q) || ing.category.toLowerCase().includes(q);
    });
  }, [ingredients, search, statusFilter]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const conv = unitConversionDefaults(unit);
      const id = `${slugifyId(name, 'bahan')}-${Date.now().toString(36).slice(-3)}`.slice(0, 56);
      await onAddIngredient({
        id,
        name: name.trim().slice(0, 120),
        category: category.trim().slice(0, 60) || 'Umum',
        stock: Math.max(0, Number(stock) || 0),
        unit,
        recipeUnit: conv.recipeUnit,
        conversionFactor: conv.conversionFactor,
        minStock: Math.max(0, Number(minStock) || 0),
        dailyUsage: Math.max(0, Number(dailyUsage) || 0),
        costPerUnit: Math.max(0, Number(costPerUnit) || 0),
      });
      setAddOpen(false);
      setName('');
      onToast(t('Bahan baru berhasil ditambahkan.', 'New ingredient added.'), 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : t('Gagal menambahkan bahan.', 'Failed to add ingredient.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <MaskReveal trigger="mount" duration={0.6}>
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--ink)]">{t('Daftar stok', 'Stock list')}</h1>
            <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
              {t(
                'Pantau sisa bahan baku, perkiraan hari habis, dan satuan resep otomatis.',
                'Track remaining ingredients, estimated days left, and automatic recipe units.'
              )}
            </p>
          </div>
        </MaskReveal>
        <SpringButton
          onClick={() => setAddOpen(true)}
          className="btn-coral inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold cursor-pointer whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          {t('Tambah bahan', 'Add ingredient')}
        </SpringButton>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('Cari nama atau kategori…', 'Search name or category…')}
            className="glass-input w-full rounded-xl pl-9 pr-3 py-2 text-sm outline-none"
          />
        </div>
        <SegmentedTabs
          layoutId="stok-status-filter"
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: 'Semua', label: t('Semua', 'All'), count: ingredients.length },
            { value: 'Aman', label: labelStockStatus('Aman', lang) },
            { value: 'Menipis', label: labelStockStatus('Menipis', lang) },
            { value: 'Kritis', label: labelStockStatus('Kritis', lang) },
          ]}
        />
      </div>

      <ScrollReveal>
      <SpotlightCard className="surface overflow-hidden">
        <div className="table-wrap">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-900/10 dark:border-white/10 bg-slate-900/[0.03] dark:bg-white/[0.04] text-left text-xs font-semibold text-[var(--ink-muted)]">
                <th className="px-4 py-3">{t('Bahan', 'Ingredient')}</th>
                <th className="px-4 py-3 text-right">{t('Sisa stok', 'In stock')}</th>
                <th className="px-4 py-3 text-right">{t('Batas aman', 'Min stock')}</th>
                <th className="px-4 py-3 text-right">{t('Perkiraan habis', 'Days left')}</th>
                <th className="px-4 py-3 text-right">{t('Harga / satuan', 'Unit cost')}</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">{t('Aksi', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/[0.07] dark:divide-white/[0.08]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-[var(--ink-muted)]">
                    {t('Belum ada bahan yang sesuai filter.', 'No ingredients match this filter.')}
                  </td>
                </tr>
              ) : (
                filtered.map((ing) => {
                  const st = getIngredientStatus(ing);
                  const days = estimateDaysLeft(ing);
                  const tone = st === 'Aman' ? 'success' : st === 'Menipis' ? 'warn' : 'danger';
                  return (
                    <tr key={ing.id} className="hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.04] transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900 dark:text-white">{ing.name}</p>
                        <p className="text-xs text-[var(--ink-muted)]">
                          {ing.category} · 1 {labelUnit(ing.unit, lang)} = {ing.conversionFactor} {ing.recipeUnit}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right font-mono-num font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        <AnimatedNumber value={ing.stock} formatter={(n) => formatNumber(n)} duration={600} /> {labelUnit(ing.unit, lang)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono-num text-[var(--ink-secondary)] whitespace-nowrap">
                        <AnimatedNumber value={ing.minStock} formatter={(n) => formatNumber(n)} duration={560} /> {labelUnit(ing.unit, lang)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono-num text-xs text-[var(--ink-secondary)] whitespace-nowrap">
                        {days >= 999 ? (
                          '-'
                        ) : (
                          <>
                            <AnimatedNumber value={days} formatter={(n) => formatNumber(n, 1)} duration={580} /> {t('hari', 'days')}
                          </>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono-num text-slate-900 dark:text-white whitespace-nowrap">
                        <AnimatedNumber value={ing.costPerUnit} formatter={formatRp} duration={650} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusText tone={tone} label={labelStockStatus(st, lang)} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onJumpToMutasi(ing.id)}
                          className="inline-flex items-center justify-center gap-1.5 btn-glass rounded-lg px-3 py-1.5 min-h-[44px] lg:min-h-0 text-xs font-semibold text-slate-900 dark:text-white hover:bg-slate-900/[0.08] dark:hover:bg-white/[0.12] cursor-pointer whitespace-nowrap"
                        >
                          <SlidersHorizontal className="h-3.5 w-3.5" />
                          {t('Sesuaikan', 'Adjust')}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </SpotlightCard>
      </ScrollReveal>

      <SpringModal open={addOpen} onClose={() => setAddOpen(false)} title={t('Tambah bahan baru', 'Add new ingredient')}>
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                {t('Nama bahan', 'Ingredient name')}
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={120}
                placeholder={t('Sirup Vanila', 'Vanilla Syrup')}
                className="glass-input w-full rounded-xl px-3 py-2 text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                {t('Kategori', 'Category')}
              </label>
              <input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                maxLength={60}
                className="glass-input w-full rounded-xl px-3 py-2 text-sm outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                {t('Satuan stok', 'Stock unit')}
              </label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as StockUnit)}
                className="glass-input w-full rounded-xl px-3 py-2 text-sm outline-none"
              >
                <option value="kg">kg → 1000 g</option>
                <option value="liter">liter → 1000 ml</option>
                <option value="kemasan">{t('kemasan', 'pack')} → 500 g</option>
                <option value="pcs">pcs → 1 pcs</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                {t('Harga beli / satuan (Rp)', 'Buy price / unit (Rp)')}
              </label>
              <input
                type="number"
                min={0}
                value={costPerUnit}
                onChange={(e) => setCostPerUnit(e.target.value)}
                className="glass-input w-full rounded-xl px-3 py-2 font-mono-num text-sm outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                {t('Stok awal', 'Starting stock')}
              </label>
              <input
                type="number"
                step="any"
                min={0}
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="glass-input w-full rounded-xl px-3 py-2 font-mono-num text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                {t('Batas aman', 'Min stock')}
              </label>
              <input
                type="number"
                step="any"
                min={0}
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className="glass-input w-full rounded-xl px-3 py-2 font-mono-num text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                {t('Pakai / hari', 'Use / day')}
              </label>
              <input
                type="number"
                step="any"
                min={0}
                value={dailyUsage}
                onChange={(e) => setDailyUsage(e.target.value)}
                className="glass-input w-full rounded-xl px-3 py-2 font-mono-num text-sm outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <SpringButton
              onClick={() => setAddOpen(false)}
              className="btn-glass rounded-xl px-4 py-2 text-sm font-semibold text-slate-900 dark:text-white hover:bg-slate-900/[0.08] dark:hover:bg-white/[0.12] cursor-pointer"
            >
              {t('Batal', 'Cancel')}
            </SpringButton>
            <SpringButton
              type="submit"
              disabled={saving}
              className="btn-coral rounded-xl px-5 py-2 text-sm font-bold disabled:opacity-60 cursor-pointer"
            >
              {saving ? t('Menyimpan…', 'Saving…') : t('Simpan bahan', 'Save ingredient')}
            </SpringButton>
          </div>
        </form>
      </SpringModal>
    </div>
  );
}

export function SaranBeliPage({
  suggestions,
  ingredients,
  autoBudgetCap = DEFAULT_AUTO_BUDGET_CAP,
  isOwner = true,
  isOffline = false,
  onUpdateBudgetCap,
  onAddSuggestions,
  onUpdateSuggestion,
  onCreateInvoiceFromSuggestion,
  onToast,
}: {
  suggestions: PurchaseSuggestion[];
  ingredients: Ingredient[];
  autoBudgetCap?: number;
  isOwner?: boolean;
  isOffline?: boolean;
  onUpdateBudgetCap: (cap: number) => Promise<void>;
  onAddSuggestions: (drafts: PurchaseSuggestion[]) => Promise<void>;
  onUpdateSuggestion: (params: {
    suggestion: PurchaseSuggestion;
    status: 'Disetujui' | 'Ditolak' | 'Selesai' | 'Menunggu';
    supplierName?: string;
    unitPrice?: number;
    shippingCost?: number;
    leadTimeDays?: number;
    withinBudget?: boolean;
    aiRationale?: string;
    suggestedQty?: number;
    estimatedCost?: number;
    note?: string;
  }) => Promise<void>;
  onCreateInvoiceFromSuggestion: (suggestion: PurchaseSuggestion) => void;
  onToast: import('../types').ToastFn;
}) {
  const { lang, t } = useLanguage();
  const [reviewing, setReviewing] = useState<PurchaseSuggestion | null>(null);
  const [qty, setQty] = useState('');
  const [cost, setCost] = useState('');
  const [selectedSupplier, setSelectedSupplier] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [budgetInput, setBudgetInput] = useState(String(autoBudgetCap));
  const [savingBudget, setSavingBudget] = useState(false);
  const [generatingDrafts, setGeneratingDrafts] = useState(false);
  const [aiSummary, setAiSummary] = useState('');

  React.useEffect(() => {
    setBudgetInput(String(autoBudgetCap));
  }, [autoBudgetCap]);

  const openReview = (s: PurchaseSuggestion) => {
    setReviewing(s);
    setQty(String(s.suggestedQty));
    setCost(String(s.estimatedCost));
    setSelectedSupplier(s.supplierName || s.quotes?.[0]?.supplierName || '');
    setNote(s.note || '');
  };

  const handleSelectSupplierQuote = (supplierName: string) => {
    setSelectedSupplier(supplierName);
    if (!reviewing?.quotes) return;
    const found = reviewing.quotes.find((q) => q.supplierName === supplierName);
    if (!found) return;
    const numQty = Math.max(0.1, Number(qty) || reviewing.suggestedQty);
    setCost(String(Math.round(numQty * found.unitPrice + found.shippingCost)));
  };

  const handleSaveBudget = async () => {
    const val = Math.max(0, Math.round(Number(budgetInput) || 0));
    setSavingBudget(true);
    try {
      await onUpdateBudgetCap(val);
      onToast(
        t(`Batas anggaran otomatis diperbarui ke ${formatRp(val)}.`, `Auto budget limit updated to ${formatRp(val)}.`),
        'success'
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : t('Gagal menyimpan batas anggaran.', 'Failed to save budget limit.'), 'error');
    } finally {
      setSavingBudget(false);
    }
  };

  const handleGenerateAiRestock = async () => {
    setGeneratingDrafts(true);
    setAiSummary('');
    try {
      const drafts = generateAiDraftSuggestions(ingredients, suggestions, autoBudgetCap);
      const targets =
        drafts.length > 0
          ? drafts
          : suggestions.filter((s) => s.status === 'Menunggu');

      if (targets.length === 0) {
        onToast(
          t('Semua stok bahan aman atau sudah punya draf PO aktif.', 'All stock levels are safe or already have active draft POs.'),
          'info'
        );
        return;
      }

      let aiEnriched = new Map<string, string>();
      let summaryText = '';

      if (!isOffline && typeof navigator !== 'undefined' && navigator.onLine) {
        try {
          const res = await fetch('/api/ai/restock', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              autoBudgetCap,
              candidates: targets.map((d) => {
                const ing = ingredients.find((i) => i.id === d.ingredientId);
                return {
                  ingredientId: d.ingredientId,
                  ingredientName: d.ingredientName,
                  stock: ing?.stock ?? 0,
                  minStock: ing?.minStock ?? 0,
                  daysLeft: ing ? Number(estimateDaysLeft(ing).toFixed(1)) : 0,
                  suggestedQty: d.suggestedQty,
                  unit: d.unit,
                  selectedSupplier: d.supplierName || '',
                  estimatedCost: d.estimatedCost,
                  quotes: d.quotes || [],
                };
              }),
            }),
          });
          const data = await res.json();
          if (res.ok && Array.isArray(data?.recommendations)) {
            for (const rec of data.recommendations) {
              if (rec?.ingredientId && rec?.rationale) {
                aiEnriched.set(String(rec.ingredientId), String(rec.rationale));
              }
            }
            if (typeof data?.executiveSummary === 'string') {
              summaryText = data.executiveSummary;
            }
          } else if (!res.ok) {
            onToast(
              t(
                'Saran pintar sedang tidak aktif — draf PO tetap dibuat dari perbandingan harga & ongkir pemasok.',
                'Smart suggestions unavailable — draft PO built from supplier price & shipping comparison.'
              ),
              'info'
            );
          }
        } catch {
          onToast(
            t(
              'Koneksi tidak tersedia — draf PO dibuat dari perbandingan pemasok lokal.',
              'Connection unavailable — draft PO built from local supplier quotes.'
            ),
            'info'
          );
        }
      } else {
        onToast(
          t(
            'Tanpa internet — draf PO dihitung dari perbandingan harga & ongkir pemasok lokal.',
            'Offline — draft PO calculated from local supplier price & shipping quotes.'
          ),
          'info'
        );
      }

      if (drafts.length > 0) {
        const finalDrafts = drafts.map((d) => ({
          ...d,
          aiRationale: aiEnriched.get(d.ingredientId) || d.aiRationale,
        }));
        await onAddSuggestions(finalDrafts);
        onToast(
          t(
            `${finalDrafts.length} draf PO baru dibuat. Menunggu persetujuan pemilik.`,
            `${finalDrafts.length} new draft PO(s) created. Awaiting owner approval.`
          ),
          'success'
        );
      } else if (aiEnriched.size > 0) {
        for (const s of targets) {
          const rat = aiEnriched.get(s.ingredientId);
          if (rat) {
            await onUpdateSuggestion({
              suggestion: s,
              status: 'Menunggu',
              aiRationale: rat,
            });
          }
        }
        onToast(
          t('Alasan saran diperbarui untuk draf PO yang sedang menunggu.', 'Suggestions refreshed for pending draft POs.'),
          'success'
        );
      }

      if (summaryText) setAiSummary(summaryText);
    } catch (err) {
      onToast(err instanceof Error ? err.message : t('Gagal membuat draf PO.', 'Failed to create draft PO.'), 'error');
    } finally {
      setGeneratingDrafts(false);
    }
  };

  const submitReview = async (nextStatus: 'Disetujui' | 'Menunggu') => {
    if (!reviewing) return;
    setSaving(true);
    try {
      const nextQty = Math.max(0.1, Number(qty) || reviewing.suggestedQty);
      const chosenQuote = reviewing.quotes?.find((q) => q.supplierName === selectedSupplier);
      const nextCost = Math.max(0, Number(cost) || reviewing.estimatedCost);
      await onUpdateSuggestion({
        suggestion: reviewing,
        status: nextStatus,
        supplierName: selectedSupplier || reviewing.supplierName,
        unitPrice: chosenQuote?.unitPrice ?? reviewing.unitPrice,
        shippingCost: chosenQuote?.shippingCost ?? reviewing.shippingCost,
        leadTimeDays: chosenQuote?.leadTimeDays ?? reviewing.leadTimeDays,
        withinBudget: autoBudgetCap <= 0 ? true : nextCost <= autoBudgetCap,
        suggestedQty: nextQty,
        estimatedCost: nextCost,
        note: note.trim(),
      });
      const approvedSuggestion: PurchaseSuggestion = {
        ...reviewing,
        status: nextStatus,
        supplierName: selectedSupplier || reviewing.supplierName,
        unitPrice: chosenQuote?.unitPrice ?? reviewing.unitPrice,
        shippingCost: chosenQuote?.shippingCost ?? reviewing.shippingCost,
        leadTimeDays: chosenQuote?.leadTimeDays ?? reviewing.leadTimeDays,
        withinBudget: autoBudgetCap <= 0 ? true : nextCost <= autoBudgetCap,
        suggestedQty: nextQty,
        estimatedCost: nextCost,
        note: note.trim(),
      };
      setReviewing(null);
      onToast(
        nextStatus === 'Disetujui'
          ? t(
              'Draf PO disetujui pemilik. Siap dicatat ke faktur pembelian SAK EMKM.',
              'Draft PO approved by owner. Ready to record in SAK EMKM purchases.'
            )
          : t(
              'Perubahan draf PO tersimpan (tetap menunggu persetujuan pemilik).',
              'Draft PO changes saved (still awaiting owner approval).'
            ),
        'success',
        nextStatus === 'Disetujui'
          ? [
              {
                label: t('Catat Pembelian', 'Record Purchase'),
                onClick: () => onCreateInvoiceFromSuggestion(approvedSuggestion),
              },
            ]
          : undefined
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : t('Gagal memperbarui draf PO.', 'Failed to update draft PO.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <MaskReveal trigger="mount" duration={0.6}>
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--ink)]">
              {t('Saran Isi Ulang & Draf PO', 'Restock Ideas & Draft PO')}
            </h1>
            <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
              {t(
                'Sistem mengecek stok menipis, membandingkan harga & ongkir pemasok, lalu menyiapkan draf PO. Pembelian baru berjalan setelah pemilik menyetujui.',
                'Automatically checks low stock, compares supplier prices & shipping, and prepares draft POs. Nothing executes until the owner approves.'
              )}
            </p>
          </div>
        </MaskReveal>
        <SpringButton
          disabled={generatingDrafts}
          onClick={handleGenerateAiRestock}
          className="btn-coral inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer whitespace-nowrap disabled:opacity-60"
        >
          {generatingDrafts ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {generatingDrafts
            ? t('Mengecek stok…', 'Checking stock…')
            : t('Cek Stok & Buat Draf PO', 'Check Stock & Draft PO')}
        </SpringButton>
      </div>

      {/* Auto Budget Cap Owner Control */}
      <SpotlightCard className="surface p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-bold text-slate-900 dark:text-white">
            {t('Batas Anggaran Otomatis per PO', 'Auto Budget Limit per PO')}
          </p>
          <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">
            {t(
              'Draf PO di atas batas ini ditandai kuning agar pemilik mengecek lebih teliti sebelum setuju.',
              'Draft POs over this limit are flagged amber so the owner reviews carefully before approving.'
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={0}
            step={50000}
            disabled={!isOwner}
            value={budgetInput}
            onChange={(e) => setBudgetInput(e.target.value)}
            aria-label={t('Batas anggaran otomatis per PO', 'Auto budget limit per PO')}
            className="glass-input w-40 rounded-xl px-3 py-2 text-right font-mono-num text-xs font-bold outline-none disabled:opacity-60"
          />
          {isOwner && (
            <SpringButton
              disabled={savingBudget}
              onClick={handleSaveBudget}
              className="btn-glass rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer whitespace-nowrap"
            >
              {savingBudget ? t('Menyimpan…', 'Saving…') : t('Simpan', 'Save')}
            </SpringButton>
          )}
        </div>
      </SpotlightCard>

      {aiSummary && (
        <div className="rounded-2xl border border-slate-900/12 dark:border-[#9AA6C0]/30 bg-slate-900/[0.03] dark:bg-white/[0.05] px-4 py-3 text-xs leading-relaxed text-slate-700 dark:text-[#E2E8F4]">
          <strong className="text-slate-900 dark:text-white">{t('Ringkasan saran:', 'Summary:')}</strong> {aiSummary}
        </div>
      )}

      {suggestions.length === 0 ? (
        <div className="surface p-10 text-center text-sm text-[var(--ink-muted)]">
          {lang === 'en' ? (
            <>No draft POs yet. Click <strong>Check Stock &amp; Draft PO</strong> to scan low stock.</>
          ) : (
            <>Belum ada draf PO saat ini. Klik <strong>Cek Stok &amp; Buat Draf PO</strong> untuk melihat bahan yang perlu dibeli.</>
          )}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {suggestions.map((s) => {
            const tone =
              s.status === 'Menunggu'
                ? 'warn'
                : s.status === 'Disetujui'
                  ? 'accent'
                  : s.status === 'Selesai'
                    ? 'success'
                    : 'danger';
            const withinBudget =
              s.withinBudget !== undefined
                ? s.withinBudget
                : autoBudgetCap <= 0 || s.estimatedCost <= autoBudgetCap;

            return (
              <ScrollReveal key={s.id}>
                <TiltCard
                  layout
                  maxTilt={3.5}
                  className="surface flex flex-col justify-between p-5 h-full"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-[var(--accent)] font-semibold">
                        {s.supplierName || t('Pemasok utama', 'Main supplier')}
                      </span>
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[10px] font-bold ${
                            withinBudget ? 'text-emerald-700 dark:text-[#34D399]' : 'text-amber-700 dark:text-[#FBBF24]'
                          }`}
                        >
                          {withinBudget ? t('Sesuai anggaran', 'Within budget') : t('Melebihi anggaran', 'Over budget')}
                        </span>
                        <StatusText tone={tone} label={labelSuggestionStatus(s.status, lang)} />
                      </div>
                    </div>
                    <h2 className="mt-2 text-base font-bold text-[var(--ink)]">{s.ingredientName}</h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">{s.reason}</p>

                    {s.aiRationale && (
                      <div className="mt-2.5 rounded-xl border border-slate-900/10 dark:border-white/10 bg-slate-100/90 dark:bg-[#0F111A]/60 p-2.5 text-[11px] leading-relaxed text-slate-700 dark:text-[#CBD5E7]">
                        <span className="font-bold text-slate-900 dark:text-[#EEF3FA]">{t('Alasan saran: ', 'Reason: ')}</span>
                        {s.aiRationale}
                      </div>
                    )}

                    {/* Supplier Comparison */}
                    {s.quotes && s.quotes.length > 0 && (
                      <div className="mt-3 space-y-1.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                          {t('Perbandingan Harga + Ongkir', 'Price + Shipping Comparison')}
                        </p>
                        {s.quotes.slice(0, 3).map((q) => {
                          const isSelected = q.supplierName === s.supplierName;
                          return (
                            <div
                              key={q.supplierName}
                              className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] ${
                                isSelected
                                  ? 'border-emerald-600/35 dark:border-[#34D399]/35 bg-emerald-500/10 text-slate-900 dark:text-white'
                                  : 'border-slate-900/10 dark:border-white/10 bg-slate-900/[0.025] dark:bg-white/[0.03] text-[var(--ink-secondary)]'
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="font-semibold truncate">{q.supplierName}</p>
                                <p className="text-[10px] text-[var(--ink-muted)]">
                                  {formatRp(q.unitPrice)}/{labelUnit(s.unit, lang)} · {t('Ongkir', 'Ship')} {formatRp(q.shippingCost)} · {t('Lama kirim', 'Delivery')} {q.leadTimeDays} {t('hari', 'days')}
                                </p>
                              </div>
                              <span className="font-mono-num font-bold whitespace-nowrap">
                                {formatRp(q.totalCost)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="mt-3.5 grid grid-cols-2 gap-3 rounded-xl border border-slate-900/10 dark:border-white/10 bg-slate-900/[0.03] dark:bg-white/[0.05] p-3">
                      <div>
                        <p className="text-[11px] text-[var(--ink-muted)]">{t('Jumlah draf PO', 'Draft PO qty')}</p>
                        <p className="font-mono-num text-sm font-bold text-slate-900 dark:text-white">
                          <AnimatedNumber value={s.suggestedQty} formatter={(n) => formatNumber(n)} duration={600} /> {labelUnit(s.unit, lang)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[var(--ink-muted)]">{t('Perkiraan total', 'Estimated total')}</p>
                        <p className="font-mono-num text-sm font-bold text-slate-900 dark:text-white">
                          <AnimatedNumber value={s.estimatedCost} formatter={formatRp} duration={700} />
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {s.status === 'Menunggu' && (
                      <>
                        {isOwner ? (
                          <SpringButton
                            onClick={() =>
                              onUpdateSuggestion({
                                suggestion: s,
                                status: 'Disetujui',
                                withinBudget,
                              }).then(() =>
                                onToast(
                                  t(
                                    'Draf PO disetujui pemilik. Siap dibuat faktur pembelian.',
                                    'Draft PO approved by owner. Ready to create purchase invoice.'
                                  ),
                                  'success',
                                  [
                                    {
                                      label: t('Catat Pembelian', 'Record Purchase'),
                                      onClick: () =>
                                        onCreateInvoiceFromSuggestion({
                                          ...s,
                                          status: 'Disetujui',
                                          withinBudget,
                                        }),
                                    },
                                  ]
                                )
                              )
                            }
                            className="btn-coral flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 min-h-[44px] lg:min-h-0 text-xs font-bold cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" />
                            {t('Setujui', 'Approve')}
                          </SpringButton>
                        ) : (
                          <span className="flex-1 inline-flex items-center justify-center rounded-xl border border-amber-600/25 dark:border-[#FBBF24]/25 bg-amber-500/10 px-3 py-2 text-[11px] font-semibold text-amber-800 dark:text-[#FDE68A]">
                            {t('Menunggu persetujuan pemilik', 'Awaiting owner approval')}
                          </span>
                        )}
                        <SpringButton
                          onClick={() => openReview(s)}
                          className="btn-glass inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 min-h-[44px] lg:min-h-0 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer"
                        >
                          <PencilLine className="h-3.5 w-3.5" />
                          {t('Ubah', 'Edit')}
                        </SpringButton>
                        {isOwner && (
                          <SpringButton
                            onClick={async () => {
                              const prevStatus = s.status;
                              await onUpdateSuggestion({ suggestion: s, status: 'Ditolak' });
                              onToast(
                                t(`Draf PO ${s.ingredientName} ditolak.`, `Draft PO for ${s.ingredientName} rejected.`),
                                'info',
                                [
                                  {
                                    label: t('Urungkan', 'Undo'),
                                    onClick: () => {
                                      void onUpdateSuggestion({ suggestion: { ...s, status: 'Ditolak' }, status: prevStatus });
                                    },
                                  },
                                ]
                              );
                            }}
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-900/12 dark:border-white/15 bg-slate-900/[0.04] dark:bg-white/[0.05] px-3 py-2 min-h-[44px] lg:min-h-0 text-xs font-semibold text-rose-700 dark:text-[#FB7185] hover:bg-[var(--danger-soft)] cursor-pointer"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            {t('Tolak', 'Reject')}
                          </SpringButton>
                        )}
                      </>
                    )}
                    {s.status === 'Disetujui' && (
                      <SpringButton
                        onClick={() => onCreateInvoiceFromSuggestion(s)}
                        className="btn-coral w-full inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer"
                      >
                        <FilePlus2 className="h-3.5 w-3.5" />
                        {t('Buat faktur pembelian', 'Create purchase invoice')}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </SpringButton>
                    )}
                  </div>
                </TiltCard>
              </ScrollReveal>
            );
          })}
        </div>
      )}

      <SpringModal
        open={Boolean(reviewing)}
        onClose={() => setReviewing(null)}
        title={t('Ubah & tinjau draf PO', 'Edit & review draft PO')}
        subtitle={reviewing?.ingredientName}
      >
        <div className="space-y-4">
          {reviewing?.quotes && reviewing.quotes.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                {t('Pilih Pemasok', 'Select Supplier')}
              </label>
              <div className="space-y-1.5">
                {reviewing.quotes.map((q) => (
                  <label
                    key={q.supplierName}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs cursor-pointer ${
                      selectedSupplier === q.supplierName
                        ? 'border-slate-900/35 dark:border-[#EEF3FA]/50 bg-slate-900/[0.08] dark:bg-white/12 text-slate-900 dark:text-white'
                        : 'border-slate-900/12 dark:border-white/12 bg-slate-900/[0.025] dark:bg-white/[0.03] text-[var(--ink-secondary)]'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <input
                        type="radio"
                        name="po-supplier"
                        checked={selectedSupplier === q.supplierName}
                        onChange={() => handleSelectSupplierQuote(q.supplierName)}
                        className="accent-slate-900 dark:accent-[#EEF3FA]"
                      />
                      <span className="truncate font-semibold">{q.supplierName}</span>
                    </span>
                    <span className="font-mono-num whitespace-nowrap">
                      {formatRp(q.unitPrice)} + {formatRp(q.shippingCost)}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                {t('Jumlah PO', 'PO qty')} ({reviewing ? labelUnit(reviewing.unit, lang) : ''})
              </label>
              <input
                type="number"
                step="any"
                min={0.1}
                required
                value={qty}
                onChange={(e) => {
                  const val = e.target.value;
                  setQty(val);
                  const found = reviewing?.quotes?.find((q) => q.supplierName === selectedSupplier);
                  if (found) {
                    setCost(String(Math.round((Number(val) || 0) * found.unitPrice + found.shippingCost)));
                  }
                }}
                className="glass-input w-full rounded-xl px-3 py-2 font-mono-num text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                {t('Perkiraan total (Rp)', 'Estimated total (Rp)')}
              </label>
              <input
                type="number"
                min={0}
                required
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                className="glass-input w-full rounded-xl px-3 py-2 font-mono-num text-sm outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
              {t('Catatan', 'Notes')}
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={300}
              className="glass-input w-full rounded-xl px-3 py-2 text-sm outline-none"
            />
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <SpringButton onClick={() => setReviewing(null)} className="btn-glass rounded-xl px-4 py-2 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer">
              {t('Batal', 'Cancel')}
            </SpringButton>
            <SpringButton
              disabled={saving}
              onClick={() => submitReview('Menunggu')}
              className="btn-glass rounded-xl px-4 py-2 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer"
            >
              {t('Simpan Perubahan', 'Save Changes')}
            </SpringButton>
            {isOwner && (
              <SpringButton
                disabled={saving}
                onClick={() => submitReview('Disetujui')}
                className="btn-coral rounded-xl px-5 py-2 text-xs font-bold cursor-pointer"
              >
                {saving ? t('Menyimpan…', 'Saving…') : t('Simpan & Setujui', 'Save & Approve')}
              </SpringButton>
            )}
          </div>
        </div>
      </SpringModal>
    </div>
  );
}

export function PembelianPage({
  ingredients,
  purchases,
  journalEntries,
  prefillSuggestion,
  onClearPrefill,
  actorUid,
  isOffline = false,
  onRecordPurchase,
  onSettleDebt,
  onToast,
}: {
  ingredients: Ingredient[];
  purchases: Purchase[];
  journalEntries: JournalEntry[];
  prefillSuggestion: PurchaseSuggestion | null;
  onClearPrefill: () => void;
  actorUid: string;
  isOffline?: boolean;
  onRecordPurchase: (
    purchase: Omit<Purchase, 'createdAt' | 'paidAt'>,
    ingredient: Ingredient,
    linkedSuggestionId?: string | null
  ) => Promise<void>;
  onSettleDebt: (purchase: Purchase) => Promise<void>;
  onToast: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}) {
  const { lang, t } = useLanguage();
  const [modalOpen, setModalOpen] = useState(Boolean(prefillSuggestion));
  const [ocrOpen, setOcrOpen] = useState(false);
  const [date, setDate] = useState(toDateStr());
  const [invoiceNo, setInvoiceNo] = useState(`INV-${new Date().getFullYear()}-${String(purchases.length + 43).padStart(3, '0')}`);
  const [supplier, setSupplier] = useState(prefillSuggestion?.supplierName || '');
  const [ingredientId, setIngredientId] = useState(prefillSuggestion?.ingredientId || ingredients[0]?.id || '');
  const [qty, setQty] = useState(String(prefillSuggestion?.suggestedQty || 1));
  const [unitPrice, setUnitPrice] = useState(() => {
    const ing = ingredients.find((i) => i.id === (prefillSuggestion?.ingredientId || ingredients[0]?.id));
    return String(ing?.costPerUnit || 0);
  });
  const [discount, setDiscount] = useState('0');
  const [shippingCost, setShippingCost] = useState('0');
  const [method, setMethod] = useState<PaymentMethodPurchase>('Tunai');
  const [dueDate, setDueDate] = useState(toDateStr());
  const [goodsReceived, setGoodsReceived] = useState(true);
  const [saving, setSaving] = useState(false);

  React.useEffect(() => {
    if (!prefillSuggestion) return;
    setModalOpen(true);
    setIngredientId(prefillSuggestion.ingredientId);
    setSupplier(prefillSuggestion.supplierName || '');
    setQty(String(prefillSuggestion.suggestedQty));
    const ing = ingredients.find((i) => i.id === prefillSuggestion.ingredientId);
    if (ing) setUnitPrice(String(ing.costPerUnit));
  }, [prefillSuggestion]);

  const selectedIng = ingredients.find((i) => i.id === ingredientId);
  const computedTotal = Math.max(
    0,
    (Number(qty) || 0) * (Number(unitPrice) || 0) - (Number(discount) || 0) + (Number(shippingCost) || 0)
  );

  const summary = useMemo(() => {
    const totalPerolehan = purchases.reduce((s, p) => s + p.totalCost, 0);
    const sudahDibayar = purchases.filter((p) => p.paymentStatus === 'Lunas').reduce((s, p) => s + p.totalCost, 0);
    const utangBelumLunas = purchases.filter((p) => p.paymentStatus === 'Belum lunas').reduce((s, p) => s + p.totalCost, 0);
    return { totalPerolehan, sudahDibayar, utangBelumLunas, count: purchases.length };
  }, [purchases]);

  const totalDebit = journalEntries.reduce((s, j) => s + j.amount, 0);
  const totalCredit = journalEntries.reduce((s, j) => s + j.amount, 0);
  const isBalanced = totalDebit === totalCredit;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIng) return;
    setSaving(true);
    try {
      await onRecordPurchase(
        {
          id: makeId('pur'),
          invoiceNo: invoiceNo.trim().slice(0, 64),
          date,
          supplier: supplier.trim().slice(0, 120) || 'Pemasok Umum',
          ingredientId: selectedIng.id,
          ingredientName: selectedIng.name,
          qty: Math.max(0.01, Number(qty) || 0),
          unit: selectedIng.unit,
          unitPrice: Math.max(0, Number(unitPrice) || 0),
          discount: Math.max(0, Number(discount) || 0),
          shippingCost: Math.max(0, Number(shippingCost) || 0),
          totalCost: Math.round(computedTotal),
          method,
          dueDate: method === 'Kredit' ? dueDate : '',
          paymentStatus: method === 'Tunai' ? 'Lunas' : 'Belum lunas',
          goodsReceived,
          createdBy: actorUid,
        },
        selectedIng,
        prefillSuggestion?.id || null
      );
      setModalOpen(false);
      onClearPrefill();
      onToast(t('Faktur pembelian & jurnal SAK EMKM tersimpan.', 'Purchase invoice & SAK EMKM journal saved.'), 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : t('Gagal mencatat pembelian.', 'Failed to record purchase.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    downloadCsv(
      `jurnal-pembelian-laris-${toDateStr()}.csv`,
      lang === 'en'
        ? ['Date', 'Invoice No.', 'Description', 'Debit Account', 'Credit Account', 'Amount (Rp)']
        : ['Tanggal', 'No. Faktur', 'Uraian', 'Akun Debit', 'Akun Kredit', 'Nominal (Rp)'],
      journalEntries.map((j) => [j.date, j.invoiceNo, j.description, j.debitAccount, j.creditAccount, j.amount])
    );
    onToast(t('Jurnal pembelian diunduh ke CSV.', 'Purchase journal exported to CSV.'), 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <MaskReveal trigger="mount" duration={0.6}>
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--ink)]">{t('Catatan pembelian', 'Purchases')}</h1>
            <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
              {t(
                'Catat harga perolehan persediaan & jurnal Debit–Kredit sesuai SAK EMKM.',
                'Record inventory acquisition costs & Debit–Credit journal per SAK EMKM.'
              )}
            </p>
          </div>
        </MaskReveal>
        <div className="flex flex-wrap gap-2">
          <SpringButton
            onClick={() => setOcrOpen(true)}
            className="inline-flex items-center gap-1.5 btn-glass rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-900 dark:text-white hover:bg-slate-900/[0.08] dark:hover:bg-white/[0.12] cursor-pointer whitespace-nowrap"
          >
            <ScanLine className="h-4 w-4" />
            {t('Foto Nota Belanja', 'Scan Receipt Photo')}
          </SpringButton>
          <SpringButton
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 btn-glass rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-900 dark:text-white hover:bg-slate-900/[0.08] dark:hover:bg-white/[0.12] cursor-pointer whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            {t('Unduh CSV', 'Export CSV')}
          </SpringButton>
          <SpringButton
            onClick={() => setModalOpen(true)}
            className="btn-coral inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            {t('Catat pembelian', 'Record purchase')}
          </SpringButton>
        </div>
      </div>

      {/* 4 KPI */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: t('Total perolehan persediaan', 'Total inventory purchases'), value: summary.totalPerolehan, fmt: formatRp },
          { label: t('Sudah dibayar (Kas)', 'Paid (Cash)'), value: summary.sudahDibayar, fmt: formatRp },
          {
            label: t('Utang usaha belum lunas', 'Unpaid accounts payable'),
            value: summary.utangBelumLunas,
            fmt: formatRp,
            tone: summary.utangBelumLunas > 0 ? 'text-[var(--warn)]' : '',
          },
          { label: t('Total faktur tercatat', 'Total invoices'), value: summary.count, fmt: (v: number) => `${Math.round(v)}` },
        ].map((k, idx) => (
          <MaskReveal key={k.label} trigger="mount" delay={idx * 0.055} duration={0.55}>
            <TiltCard maxTilt={4.5} className="surface p-5 h-full">
              <p className="text-xs font-medium text-[var(--ink-muted)]">{k.label}</p>
              <p className={`mt-2 font-mono-num text-xl font-extrabold text-[var(--ink)] ${k.tone || ''}`}>
                <AnimatedNumber value={k.value} formatter={k.fmt} />
              </p>
            </TiltCard>
          </MaskReveal>
        ))}
      </div>

      {/* Purchase Ledger */}
      <ScrollReveal>
      <SpotlightCard className="surface overflow-hidden">
        <div className="border-b border-slate-900/10 dark:border-white/10 px-5 py-3.5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">{t('Buku catatan pembelian', 'Purchase ledger')}</h2>
        </div>
        <div className="table-wrap">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-900/10 dark:border-white/10 bg-slate-900/[0.03] dark:bg-white/[0.04] text-left text-xs font-semibold text-[var(--ink-muted)]">
                <th className="px-4 py-3">{t('Faktur', 'Invoice')}</th>
                <th className="px-4 py-3">{t('Pemasok & Bahan', 'Supplier & Item')}</th>
                <th className="px-4 py-3 text-right">{t('Jumlah', 'Qty')}</th>
                <th className="px-4 py-3 text-right">{t('Total perolehan', 'Total cost')}</th>
                <th className="px-4 py-3">{t('Metode', 'Method')}</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">{t('Aksi', 'Action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/[0.07] dark:divide-white/[0.08]">
              {purchases.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-sm text-[var(--ink-muted)]">
                    {t('Belum ada faktur pembelian.', 'No purchase invoices yet.')}
                  </td>
                </tr>
              ) : (
                purchases.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.04] transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-mono-num text-xs font-bold text-slate-900 dark:text-white">{p.invoiceNo}</p>
                      <p className="text-xs text-[var(--ink-muted)]">{formatDateByLang(p.date, lang)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900 dark:text-white">{p.ingredientName}</p>
                      <p className="text-xs text-[var(--ink-muted)]">{p.supplier}</p>
                    </td>
                    <td className="px-4 py-3 text-right font-mono-num text-slate-900 dark:text-white whitespace-nowrap">
                      <AnimatedNumber value={p.qty} formatter={(n) => formatNumber(n)} duration={560} /> {labelUnit(p.unit, lang)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-num font-bold text-slate-900 dark:text-white whitespace-nowrap">
                      <AnimatedNumber value={p.totalCost} formatter={formatRp} duration={650} />
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--ink-secondary)] whitespace-nowrap">
                      {labelPaymentMethodPurchase(p.method, lang)}
                      {p.dueDate ? ` · ${t('Jatuh tempo', 'Due')} ${formatDateByLang(p.dueDate, lang)}` : ''}
                    </td>
                    <td className="px-4 py-3">
                      <StatusText tone={p.paymentStatus === 'Lunas' ? 'success' : 'warn'} label={labelPurchasePaymentStatus(p.paymentStatus, lang)} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {p.paymentStatus === 'Belum lunas' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await onSettleDebt(p);
                            onToast(
                              t(`Utang faktur ${p.invoiceNo} berhasil dilunasi.`, `Invoice ${p.invoiceNo} marked as paid.`),
                              'success'
                            );
                          }}
                          className="btn-coral inline-flex items-center justify-center rounded-lg px-3 py-1.5 min-h-[44px] lg:min-h-0 text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                          {t('Lunasi', 'Mark paid')}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </SpotlightCard>
      </ScrollReveal>

      {/* Double Entry Journal */}
      <ScrollReveal>
      <SpotlightCard className="surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-900/10 dark:border-white/10 px-5 py-3.5">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {t('Jurnal umum pembelian (Debit & Kredit)', 'Purchase journal (Debit & Credit)')}
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              {t(
                'Akun SAK EMKM: 1101 Kas · 1103 Persediaan · 2101 Utang Usaha',
                'SAK EMKM Accounts: 1101 Cash · 1103 Inventory · 2101 Accounts Payable'
              )}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-[#34D399]">
            <CheckCircle2 className="h-4 w-4" />
            {isBalanced ? t('Seimbang', 'Balanced') : t('Perlu cek', 'Needs check')}
          </span>
        </div>
        <div className="table-wrap">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-900/10 dark:border-white/10 bg-slate-900/[0.03] dark:bg-white/[0.04] text-left text-xs font-semibold text-[var(--ink-muted)]">
                <th className="px-4 py-3">{t('Tanggal', 'Date')}</th>
                <th className="px-4 py-3">{t('Uraian & Faktur', 'Description & Invoice')}</th>
                <th className="px-4 py-3">{t('Akun', 'Account')}</th>
                <th className="px-4 py-3 text-right">{t('Debit', 'Debit')}</th>
                <th className="px-4 py-3 text-right">{t('Kredit', 'Credit')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/[0.07] dark:divide-white/[0.08]">
              {journalEntries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-[var(--ink-muted)]">
                    {t('Belum ada baris jurnal.', 'No journal entries yet.')}
                  </td>
                </tr>
              ) : (
                journalEntries.map((j) => (
                  <React.Fragment key={j.id}>
                    <tr className="bg-transparent">
                      <td className="px-4 py-2.5 text-xs text-[var(--ink-muted)] whitespace-nowrap" rowSpan={2}>
                        {formatDateByLang(j.date, lang)}
                      </td>
                      <td className="px-4 py-2.5" rowSpan={2}>
                        <p className="font-medium text-slate-900 dark:text-white">{j.description}</p>
                        <p className="font-mono-num text-[11px] text-[var(--ink-muted)]">{j.invoiceNo}</p>
                      </td>
                      <td className="px-4 py-2 font-mono-num text-xs font-semibold text-slate-900 dark:text-white">{j.debitAccount}</td>
                      <td className="px-4 py-2 text-right font-mono-num text-xs font-bold text-emerald-700 dark:text-[#34D399]">
                        <AnimatedNumber value={j.amount} formatter={formatRp} duration={620} />
                      </td>
                      <td className="px-4 py-2 text-right font-mono-num text-xs text-[var(--ink-muted)]">-</td>
                    </tr>
                    <tr className="bg-slate-900/[0.02] dark:bg-white/[0.03]">
                      <td className="px-4 py-2 pl-8 font-mono-num text-xs text-[var(--ink-secondary)]">{j.creditAccount}</td>
                      <td className="px-4 py-2 text-right font-mono-num text-xs text-[var(--ink-muted)]">-</td>
                      <td className="px-4 py-2 text-right font-mono-num text-xs font-bold text-amber-700 dark:text-[#FBBF24]">
                        <AnimatedNumber value={j.amount} formatter={formatRp} duration={620} />
                      </td>
                    </tr>
                  </React.Fragment>
                ))
              )}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-900/12 dark:border-white/15 bg-slate-900/[0.04] dark:bg-white/[0.05] font-bold">
                <td colSpan={3} className="px-4 py-3 text-xs text-slate-900 dark:text-white">
                  {t('Total Debit vs Total Kredit', 'Total Debit vs Total Credit')}
                </td>
                <td className="px-4 py-3 text-right font-mono-num text-sm text-emerald-700 dark:text-[#34D399]">
                  <AnimatedNumber value={totalDebit} formatter={formatRp} />
                </td>
                <td className="px-4 py-3 text-right font-mono-num text-sm text-amber-700 dark:text-[#FBBF24]">
                  <AnimatedNumber value={totalCredit} formatter={formatRp} />
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </SpotlightCard>
      </ScrollReveal>

      {/* Purchase Modal */}
      <SpringModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          onClearPrefill();
        }}
        title={t('Catat pembelian', 'Record purchase')}
        subtitle={t('Total = (Qty × Harga Satuan) − Diskon + Ongkir', 'Total = (Qty × Unit Price) − Discount + Shipping')}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                {t('Tanggal transaksi', 'Transaction date')}
              </label>
              <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className="glass-input w-full rounded-xl px-3 py-2 text-sm outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                {t('No. Faktur pemasok', 'Supplier invoice no.')}
              </label>
              <input required value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} className="glass-input w-full rounded-xl px-3 py-2 font-mono-num text-sm outline-none" />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                {t('Nama pemasok', 'Supplier name')}
              </label>
              <input required value={supplier} onChange={(e) => setSupplier(e.target.value)} placeholder="PT Bahan Segar" className="glass-input w-full rounded-xl px-3 py-2 text-sm outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                {t('Bahan baku', 'Ingredient')}
              </label>
              <select
                value={ingredientId}
                onChange={(e) => {
                  const id = e.target.value;
                  setIngredientId(id);
                  const found = ingredients.find((i) => i.id === id);
                  if (found) setUnitPrice(String(found.costPerUnit));
                }}
                className="glass-input w-full rounded-xl px-3 py-2 text-sm outline-none"
              >
                {ingredients.map((i) => (
                  <option key={i.id} value={i.id}>{i.name} ({labelUnit(i.unit, lang)})</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">{t('Jumlah', 'Qty')}</label>
              <input type="number" step="any" min={0.01} required value={qty} onChange={(e) => setQty(e.target.value)} className="glass-input w-full rounded-xl px-3 py-2 font-mono-num text-sm outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">{t('Harga satuan', 'Unit price')}</label>
              <input type="number" min={0} required value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} className="glass-input w-full rounded-xl px-3 py-2 font-mono-num text-sm outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">{t('Diskon', 'Discount')}</label>
              <input type="number" min={0} value={discount} onChange={(e) => setDiscount(e.target.value)} className="glass-input w-full rounded-xl px-3 py-2 font-mono-num text-sm outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">{t('Ongkir', 'Shipping')}</label>
              <input type="number" min={0} value={shippingCost} onChange={(e) => setShippingCost(e.target.value)} className="glass-input w-full rounded-xl px-3 py-2 font-mono-num text-sm outline-none" />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                {t('Metode pembayaran', 'Payment method')}
              </label>
              <SegmentedTabs
                layoutId="purchase-method"
                fullWidth
                value={method}
                onChange={setMethod}
                options={[
                  { value: 'Tunai', label: labelPaymentMethodPurchase('Tunai', lang) },
                  { value: 'Kredit', label: labelPaymentMethodPurchase('Kredit', lang) },
                ]}
              />
            </div>
            {method === 'Kredit' && (
              <div>
                <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                  {t('Jatuh tempo', 'Due date')}
                </label>
                <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="glass-input w-full rounded-xl px-3 py-2 text-sm outline-none" />
              </div>
            )}
          </div>

          <label className="flex items-center gap-2.5 rounded-xl border border-slate-900/12 dark:border-white/12 bg-slate-900/[0.03] dark:bg-white/[0.05] p-3 cursor-pointer">
            <input type="checkbox" checked={goodsReceived} onChange={(e) => setGoodsReceived(e.target.checked)} className="h-4 w-4 accent-slate-800 dark:accent-[#9AA6C0]" />
            <span className="text-xs text-[var(--ink-secondary)]">
              {t(
                'Barang sudah diterima (otomatis menambah stok & mencatat perubahan stok).',
                'Goods received (automatically increases stock & logs stock change).'
              )}
            </span>
          </label>

          <div className="flex items-center justify-between rounded-xl border border-slate-900/12 dark:border-white/12 bg-slate-900/[0.04] dark:bg-white/[0.06] px-4 py-3">
            <span className="text-sm font-semibold text-[var(--ink-secondary)]">
              {t('Total harga perolehan', 'Total acquisition cost')}
            </span>
            <span className="font-mono-num text-lg font-extrabold text-slate-900 dark:text-white">
              <AnimatedNumber value={computedTotal} formatter={formatRp} duration={380} />
            </span>
          </div>

          <div className="flex justify-end gap-2">
            <SpringButton onClick={() => setModalOpen(false)} className="btn-glass rounded-xl px-4 py-2 text-sm font-semibold text-slate-900 dark:text-white hover:bg-slate-900/[0.08] dark:hover:bg-white/[0.12] cursor-pointer">
              {t('Batal', 'Cancel')}
            </SpringButton>
            <SpringButton type="submit" disabled={saving || !selectedIng} className="btn-coral rounded-xl px-5 py-2 text-sm font-bold cursor-pointer">
              {saving ? t('Menyimpan…', 'Saving…') : t('Simpan faktur', 'Save invoice')}
            </SpringButton>
          </div>
        </form>
      </SpringModal>

      <ReceiptOcrModal
        open={ocrOpen}
        onClose={() => setOcrOpen(false)}
        ingredients={ingredients}
        actorUid={actorUid}
        isOffline={isOffline}
        nextInvoiceNum={purchases.length + 43}
        onRecordPurchase={onRecordPurchase}
        onToast={onToast}
      />
    </div>
  );
}

export function MutasiPage({
  ingredients,
  mutations,
  initialIngredientId,
  onNavigate,
  onAdjustStock,
  onToast,
}: {
  ingredients: Ingredient[];
  mutations: StockMutation[];
  initialIngredientId?: string | null;
  onNavigate?: (page: import('../types').PageId) => void;
  onAdjustStock: (params: {
    ingredient: Ingredient;
    actualStock: number;
    reason: string;
    note: string;
  }) => Promise<void>;
  onToast: import('../types').ToastFn;
}) {
  const { lang, t } = useLanguage();
  const [selectedId, setSelectedId] = useState(initialIngredientId || ingredients[0]?.id || '');
  const [actualStock, setActualStock] = useState('');
  const [reason, setReason] = useState('Penerimaan pemasok');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  React.useEffect(() => {
    if (initialIngredientId) {
      setSelectedId(initialIngredientId);
      const found = ingredients.find((i) => i.id === initialIngredientId);
      if (found) setActualStock(String(found.stock));
    }
  }, [initialIngredientId, ingredients]);

  const currentIng = ingredients.find((i) => i.id === selectedId) || ingredients[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentIng) return;
    setSaving(true);
    try {
      await onAdjustStock({
        ingredient: currentIng,
        actualStock: Math.max(0, Number(actualStock) || 0),
        reason,
        note: note.trim(),
      });
      setNote('');
      onToast(
        t(`Stok ${currentIng.name} berhasil diperbarui.`, `${currentIng.name} stock updated.`),
        'success',
        onNavigate
          ? [
              {
                label: t('Lihat Daftar Stok', 'View Stock List'),
                onClick: () => onNavigate('stok'),
              },
            ]
          : undefined
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : t('Gagal memperbarui stok.', 'Failed to update stock.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const reasonOptions = [
    { value: 'Penerimaan pemasok', label: t('Barang datang dari pemasok', 'Supplier delivery') },
    { value: 'Stok opname', label: t('Hitung ulang stok fisik', 'Physical stock count') },
    { value: 'Rusak/terbuang', label: t('Rusak / terbuang', 'Damaged / wasted') },
    { value: 'Koreksi pencatatan', label: t('Perbaikan catatan', 'Record correction') },
  ];

  const displayReason = (val: string) => {
    const match = reasonOptions.find((o) => o.value === val);
    return match ? match.label : val;
  };

  return (
    <div className="space-y-5">
      <MaskReveal trigger="mount" duration={0.6}>
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--ink)]">{t('Perubahan stok', 'Stock changes')}</h1>
          <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
            {t(
              'Catat jumlah stok sebenarnya saat barang datang, hitung ulang, atau ada bahan rusak.',
              'Record actual stock counts from deliveries, audits, or damaged ingredients.'
            )}
          </p>
        </div>
      </MaskReveal>

      <div className="grid gap-5 lg:grid-cols-[360px_1fr] items-start">
        <SpotlightCard as="form" onSubmit={handleSubmit} className="surface p-5 space-y-4">
          <h2 className="text-base font-bold text-[var(--ink)]">
            {t('Perbarui stok fisik', 'Update actual stock')}
          </h2>
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
              {t('Pilih bahan', 'Choose ingredient')}
            </label>
            <select
              value={currentIng?.id || ''}
              onChange={(e) => {
                setSelectedId(e.target.value);
                const found = ingredients.find((i) => i.id === e.target.value);
                if (found) setActualStock(String(found.stock));
              }}
              className="glass-input w-full rounded-xl px-3 py-2 text-sm outline-none"
            >
              {ingredients.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name} ({t('sisa', 'left')} {formatNumber(i.stock)} {labelUnit(i.unit, lang)})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
              {t('Jumlah stok terbaru', 'Latest actual stock')} ({currentIng ? labelUnit(currentIng.unit, lang) : 'unit'})
            </label>
            <input
              type="number"
              step="any"
              min={0}
              required
              value={actualStock}
              onChange={(e) => setActualStock(e.target.value)}
              placeholder={currentIng ? String(currentIng.stock) : '0'}
              className="glass-input w-full rounded-xl px-3 py-2 font-mono-num text-sm outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
              {t('Alasan perubahan', 'Reason')}
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="glass-input w-full rounded-xl px-3 py-2 text-sm outline-none"
            >
              {reasonOptions.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
              {t('Catatan (opsional)', 'Note (optional)')}
            </label>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={260}
              placeholder={t('No. surat jalan / keterangan…', 'Delivery note / details…')}
              className="glass-input w-full rounded-xl px-3 py-2 text-sm outline-none"
            />
          </div>
          <SpringButton
            type="submit"
            disabled={saving || !currentIng}
            className="btn-coral w-full rounded-xl px-4 py-2.5 text-sm font-bold disabled:opacity-50 cursor-pointer"
          >
            {saving ? t('Menyimpan…', 'Saving…') : t('Simpan perubahan stok', 'Save stock change')}
          </SpringButton>
        </SpotlightCard>

        <ScrollReveal>
        <SpotlightCard className="surface overflow-hidden">
          <div className="border-b border-slate-900/10 dark:border-white/10 px-5 py-3.5">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">{t('Riwayat perubahan stok', 'Stock change history')}</h2>
          </div>
          <div className="table-wrap">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-900/10 dark:border-white/10 bg-slate-900/[0.03] dark:bg-white/[0.04] text-left text-xs font-semibold text-[var(--ink-muted)]">
                  <th className="px-4 py-3">{t('Waktu', 'Time')}</th>
                  <th className="px-4 py-3">{t('Bahan', 'Ingredient')}</th>
                  <th className="px-4 py-3">{t('Alasan', 'Reason')}</th>
                  <th className="px-4 py-3 text-right">{t('Perubahan', 'Change')}</th>
                  <th className="px-4 py-3 text-right">{t('Stok akhir', 'Ending stock')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/[0.07] dark:divide-white/[0.08]">
                {mutations.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-sm text-[var(--ink-muted)]">
                      {t('Belum ada riwayat perubahan stok.', 'No stock change history yet.')}
                    </td>
                  </tr>
                ) : (
                  mutations.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.04] transition-colors">
                      <td className="px-4 py-3 text-xs text-[var(--ink-muted)] whitespace-nowrap">
                        {formatDateByLang(m.date, lang)} · {formatTimeByLang(m.createdAtIso, lang)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[var(--ink)]">{m.ingredientName}</td>
                      <td className="px-4 py-3">
                        <p className="text-xs font-medium text-[var(--ink)]">{displayReason(m.reason)}</p>
                        {m.note && <p className="text-[11px] text-[var(--ink-muted)]">{m.note}</p>}
                      </td>
                      <td className={`px-4 py-3 text-right font-mono-num font-bold whitespace-nowrap ${m.delta >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
                        <AnimatedNumber
                          value={m.delta}
                          formatter={(n) => `${n >= 0 ? '+' : ''}${formatNumber(n)}`}
                          duration={580}
                        />{' '}
                        {labelUnit(m.unit, lang)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono-num text-xs text-[var(--ink-secondary)] whitespace-nowrap">
                        <AnimatedNumber value={m.stockAfter} formatter={(n) => formatNumber(n)} duration={580} /> {labelUnit(m.unit, lang)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </SpotlightCard>
        </ScrollReveal>
      </div>
    </div>
  );
}
