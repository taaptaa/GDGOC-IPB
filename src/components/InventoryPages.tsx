import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  Download,
  FilePlus2,
  Loader2,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { scanPurchaseReceiptImage, type ReceiptOcrDraft } from '../lib/aiClients';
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
  formatDateId,
  formatNumber,
  formatRp,
  formatTimeId,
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
      onToast('Bahan baru berhasil ditambahkan.', 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menambahkan bahan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <MaskReveal trigger="mount" duration={0.6}>
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--ink)]">Daftar stok</h1>
            <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
              Pantau sisa bahan baku, estimasi hari habis, dan satuan resep otomatis.
            </p>
          </div>
        </MaskReveal>
        <SpringButton
          onClick={() => setAddOpen(true)}
          className="btn-coral inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold cursor-pointer whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          Tambah bahan
        </SpringButton>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau kategori…"
            className="glass-input w-full rounded-xl pl-9 pr-3 py-2 text-sm outline-none"
          />
        </div>
        <SegmentedTabs
          layoutId="stok-status-filter"
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: 'Semua', label: 'Semua', count: ingredients.length },
            { value: 'Aman', label: 'Aman' },
            { value: 'Menipis', label: 'Menipis' },
            { value: 'Kritis', label: 'Kritis' },
          ]}
        />
      </div>

      <ScrollReveal>
      <SpotlightCard className="surface overflow-hidden">
        <div className="table-wrap">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-white/[0.04] text-left text-xs font-semibold text-[var(--ink-muted)]">
                <th className="px-4 py-3">Bahan</th>
                <th className="px-4 py-3 text-right">Sisa stok</th>
                <th className="px-4 py-3 text-right">Batas aman</th>
                <th className="px-4 py-3 text-right">Estimasi habis</th>
                <th className="px-4 py-3 text-right">Harga / satuan</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.08]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-[var(--ink-muted)]">
                    Belum ada bahan yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filtered.map((ing) => {
                  const st = getIngredientStatus(ing);
                  const days = estimateDaysLeft(ing);
                  const tone = st === 'Aman' ? 'success' : st === 'Menipis' ? 'warn' : 'danger';
                  return (
                    <tr key={ing.id} className="hover:bg-white/[0.04] transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-white">{ing.name}</p>
                        <p className="text-xs text-[var(--ink-muted)]">
                          {ing.category} · 1 {ing.unit} = {ing.conversionFactor} {ing.recipeUnit}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right font-mono-num font-bold text-white whitespace-nowrap">
                        <AnimatedNumber value={ing.stock} formatter={(n) => formatNumber(n)} duration={600} /> {ing.unit}
                      </td>
                      <td className="px-4 py-3 text-right font-mono-num text-[var(--ink-secondary)] whitespace-nowrap">
                        <AnimatedNumber value={ing.minStock} formatter={(n) => formatNumber(n)} duration={560} /> {ing.unit}
                      </td>
                      <td className="px-4 py-3 text-right font-mono-num text-xs text-[var(--ink-secondary)] whitespace-nowrap">
                        {days >= 999 ? (
                          '-'
                        ) : (
                          <>
                            <AnimatedNumber value={days} formatter={(n) => formatNumber(n, 1)} duration={580} /> hari
                          </>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono-num text-white whitespace-nowrap">
                        <AnimatedNumber value={ing.costPerUnit} formatter={formatRp} duration={650} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusText tone={tone} label={st} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onJumpToMutasi(ing.id)}
                          className="inline-flex items-center gap-1.5 btn-glass rounded-lg px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/[0.12] cursor-pointer whitespace-nowrap"
                        >
                          <SlidersHorizontal className="h-3.5 w-3.5" />
                          Sesuaikan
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

      <SpringModal open={addOpen} onClose={() => setAddOpen(false)} title="Tambah bahan baru">
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">Nama bahan</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={120}
                placeholder="Sirup Vanila"
                className="glass-input w-full rounded-xl px-3 py-2 text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">Kategori</label>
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
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">Satuan stok</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as StockUnit)}
                className="glass-input w-full rounded-xl px-3 py-2 text-sm outline-none"
              >
                <option value="kg">kg → 1000 g</option>
                <option value="liter">liter → 1000 ml</option>
                <option value="kemasan">kemasan → 500 g</option>
                <option value="pcs">pcs → 1 pcs</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">Harga beli / satuan (Rp)</label>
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
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">Stok awal</label>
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
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">Batas aman</label>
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
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">Pakai / hari</label>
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
              className="btn-glass rounded-xl px-4 py-2 text-sm font-semibold text-white hover:bg-white/[0.12] cursor-pointer"
            >
              Batal
            </SpringButton>
            <SpringButton
              type="submit"
              disabled={saving}
              className="btn-coral rounded-xl px-5 py-2 text-sm font-bold disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Menyimpan…' : 'Simpan bahan'}
            </SpringButton>
          </div>
        </form>
      </SpringModal>
    </div>
  );
}

export function SaranBeliPage({
  suggestions,
  onUpdateSuggestion,
  onCreateInvoiceFromSuggestion,
  onToast,
}: {
  suggestions: PurchaseSuggestion[];
  onUpdateSuggestion: (params: {
    suggestion: PurchaseSuggestion;
    status: 'Disetujui' | 'Ditolak' | 'Selesai';
    suggestedQty?: number;
    estimatedCost?: number;
    note?: string;
  }) => Promise<void>;
  onCreateInvoiceFromSuggestion: (suggestion: PurchaseSuggestion) => void;
  onToast: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}) {
  const [reviewing, setReviewing] = useState<PurchaseSuggestion | null>(null);
  const [qty, setQty] = useState('');
  const [cost, setCost] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const openReview = (s: PurchaseSuggestion) => {
    setReviewing(s);
    setQty(String(s.suggestedQty));
    setCost(String(s.estimatedCost));
    setNote(s.note || '');
  };

  const submitApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewing) return;
    setSaving(true);
    try {
      await onUpdateSuggestion({
        suggestion: reviewing,
        status: 'Disetujui',
        suggestedQty: Math.max(0.1, Number(qty) || reviewing.suggestedQty),
        estimatedCost: Math.max(0, Number(cost) || reviewing.estimatedCost),
        note: note.trim(),
      });
      setReviewing(null);
      onToast('Saran disetujui. Stok belum bertambah hingga barang diterima.', 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal memperbarui saran.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <MaskReveal trigger="mount" duration={0.6}>
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--ink)]">Saran pembelian</h1>
          <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
            Menyetujui saran tidak langsung menambah stok. Klik Buat Faktur setelah disetujui agar pencatatan pembelian &amp; jurnal otomatis terisi.
          </p>
        </div>
      </MaskReveal>

      {suggestions.length === 0 ? (
        <div className="surface p-10 text-center text-sm text-[var(--ink-muted)]">
          Belum ada saran pembelian saat ini.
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
            return (
              <ScrollReveal key={s.id}>
                <TiltCard
                  layout
                  maxTilt={4}
                  className="surface flex flex-col justify-between p-5 h-full"
                >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[var(--ink-muted)]">{s.supplierName || 'Pemasok utama'}</span>
                    <StatusText tone={tone} label={s.status} />
                  </div>
                  <h2 className="mt-2 text-base font-bold text-[var(--ink)]">{s.ingredientName}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">{s.reason}</p>
                  {s.note && (
                    <p className="mt-2 text-xs text-[var(--ink-muted)]">Catatan: {s.note}</p>
                  )}
                  <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-white/10 bg-white/[0.05] p-3">
                    <div>
                      <p className="text-[11px] text-[var(--ink-muted)]">Jumlah saran</p>
                      <p className="font-mono-num text-sm font-bold text-white">
                        <AnimatedNumber value={s.suggestedQty} formatter={(n) => formatNumber(n)} duration={600} /> {s.unit}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[var(--ink-muted)]">Estimasi biaya</p>
                      <p className="font-mono-num text-sm font-bold text-white">
                        <AnimatedNumber value={s.estimatedCost} formatter={formatRp} duration={700} />
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {s.status === 'Menunggu' && (
                    <>
                      <SpringButton
                        onClick={() => openReview(s)}
                        className="btn-coral flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Tinjau &amp; setujui
                      </SpringButton>
                      <SpringButton
                        onClick={async () => {
                          await onUpdateSuggestion({ suggestion: s, status: 'Ditolak' });
                          onToast('Saran pembelian ditolak.', 'info');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-2 text-xs font-semibold text-[#FB7185] hover:bg-[var(--danger-soft)] cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Tolak
                      </SpringButton>
                    </>
                  )}
                  {s.status === 'Disetujui' && (
                    <SpringButton
                      onClick={() => onCreateInvoiceFromSuggestion(s)}
                      className="btn-coral w-full inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer"
                    >
                      <FilePlus2 className="h-3.5 w-3.5" />
                      Buat faktur pembelian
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
        title="Tinjau & setujui saran"
        subtitle={reviewing?.ingredientName}
      >
        <form onSubmit={submitApprove} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                Jumlah disetujui ({reviewing?.unit})
              </label>
              <input
                type="number"
                step="any"
                min={0.1}
                required
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                className="glass-input w-full rounded-xl px-3 py-2 font-mono-num text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                Estimasi biaya (Rp)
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
            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">Catatan</label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={300}
              className="glass-input w-full rounded-xl px-3 py-2 text-sm outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <SpringButton onClick={() => setReviewing(null)} className="btn-glass rounded-xl px-4 py-2 text-sm font-semibold text-white hover:bg-white/[0.12] cursor-pointer">
              Batal
            </SpringButton>
            <SpringButton type="submit" disabled={saving} className="btn-coral rounded-xl px-5 py-2 text-sm font-bold cursor-pointer">
              {saving ? 'Menyimpan…' : 'Setujui saran'}
            </SpringButton>
          </div>
        </form>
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
  onRecordPurchase: (
    purchase: Omit<Purchase, 'createdAt' | 'paidAt'>,
    ingredient: Ingredient,
    linkedSuggestionId?: string | null
  ) => Promise<void>;
  onSettleDebt: (purchase: Purchase) => Promise<void>;
  onToast: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}) {
  const [modalOpen, setModalOpen] = useState(Boolean(prefillSuggestion));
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
  const [scanningReceipt, setScanningReceipt] = useState(false);
  const [ocrDraft, setOcrDraft] = useState<ReceiptOcrDraft | null>(null);
  const receiptInputRef = React.useRef<HTMLInputElement | null>(null);

  const handleScanReceiptFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setScanningReceipt(true);
    try {
      const draft = await scanPurchaseReceiptImage(file, ingredients);
      setOcrDraft(draft);
      if (draft.supplier) setSupplier(draft.supplier);
      if (draft.invoiceNo) setInvoiceNo(draft.invoiceNo);
      if (draft.date) setDate(draft.date);
      if (draft.matchedIngredientId) setIngredientId(draft.matchedIngredientId);
      if (draft.qty > 0) setQty(String(draft.qty));
      if (draft.unitPrice > 0) setUnitPrice(String(draft.unitPrice));
      setDiscount(String(draft.discount || 0));
      setShippingCost(String(draft.shippingCost || 0));
      setMethod(draft.method);
      setModalOpen(true);
      onToast('Foto nota berhasil dibaca AI. Mohon verifikasi angka sebelum menyimpan.', 'info');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal membaca foto nota.', 'error');
    } finally {
      setScanningReceipt(false);
    }
  };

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
      onToast('Faktur pembelian & jurnal SAK EMKM tersimpan.', 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal mencatat pembelian.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    downloadCsv(
      `jurnal-pembelian-laris-${toDateStr()}.csv`,
      ['Tanggal', 'No. Faktur', 'Uraian', 'Akun Debit', 'Akun Kredit', 'Nominal (Rp)'],
      journalEntries.map((j) => [j.date, j.invoiceNo, j.description, j.debitAccount, j.creditAccount, j.amount])
    );
    onToast('Jurnal pembelian diekspor ke CSV.', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <MaskReveal trigger="mount" duration={0.6}>
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--ink)]">Catatan pembelian</h1>
            <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
              Pencatatan harga perolehan persediaan &amp; jurnal berpasangan standar SAK EMKM.
            </p>
          </div>
        </MaskReveal>
        <div className="flex flex-wrap gap-2">
          <input
            ref={receiptInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => void handleScanReceiptFile(e)}
            className="hidden"
          />
          <SpringButton
            disabled={scanningReceipt}
            onClick={() => receiptInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 btn-glass rounded-xl px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/[0.12] cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            {scanningReceipt ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
            {scanningReceipt ? 'Membaca nota…' : 'Scan foto nota (AI)'}
          </SpringButton>
          <SpringButton
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 btn-glass rounded-xl px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/[0.12] cursor-pointer whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            Ekspor CSV
          </SpringButton>
          <SpringButton
            onClick={() => {
              setOcrDraft(null);
              setModalOpen(true);
            }}
            className="btn-coral inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Catat pembelian
          </SpringButton>
        </div>
      </div>

      {/* 4 KPI */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Total perolehan persediaan', value: summary.totalPerolehan, fmt: formatRp },
          { label: 'Sudah dibayar (Kas)', value: summary.sudahDibayar, fmt: formatRp },
          { label: 'Utang usaha belum lunas', value: summary.utangBelumLunas, fmt: formatRp, tone: summary.utangBelumLunas > 0 ? 'text-[var(--warn)]' : '' },
          { label: 'Total faktur tercatat', value: summary.count, fmt: (v: number) => `${Math.round(v)}` },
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
        <div className="border-b border-white/10 px-5 py-3.5">
          <h2 className="text-base font-bold text-white">Buku catatan pembelian</h2>
        </div>
        <div className="table-wrap">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-white/[0.04] text-left text-xs font-semibold text-[var(--ink-muted)]">
                <th className="px-4 py-3">Faktur</th>
                <th className="px-4 py-3">Pemasok &amp; Bahan</th>
                <th className="px-4 py-3 text-right">Qty</th>
                <th className="px-4 py-3 text-right">Total perolehan</th>
                <th className="px-4 py-3">Metode</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.08]">
              {purchases.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-sm text-[var(--ink-muted)]">
                    Belum ada faktur pembelian.
                  </td>
                </tr>
              ) : (
                purchases.map((p) => (
                  <tr key={p.id} className="hover:bg-white/[0.04] transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-mono-num text-xs font-bold text-white">{p.invoiceNo}</p>
                      <p className="text-xs text-[var(--ink-muted)]">{formatDateId(p.date)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-white">{p.ingredientName}</p>
                      <p className="text-xs text-[var(--ink-muted)]">{p.supplier}</p>
                    </td>
                    <td className="px-4 py-3 text-right font-mono-num text-white whitespace-nowrap">
                      <AnimatedNumber value={p.qty} formatter={(n) => formatNumber(n)} duration={560} /> {p.unit}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-num font-bold text-white whitespace-nowrap">
                      <AnimatedNumber value={p.totalCost} formatter={formatRp} duration={650} />
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--ink-secondary)] whitespace-nowrap">
                      {p.method}
                      {p.dueDate ? ` · JT ${formatDateId(p.dueDate)}` : ''}
                    </td>
                    <td className="px-4 py-3">
                      <StatusText tone={p.paymentStatus === 'Lunas' ? 'success' : 'warn'} label={p.paymentStatus} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {p.paymentStatus === 'Belum lunas' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await onSettleDebt(p);
                            onToast(`Utang faktur ${p.invoiceNo} berhasil dilunasi.`, 'success');
                          }}
                          className="btn-coral rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                          Lunasi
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
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-3.5">
          <div>
            <h2 className="text-base font-bold text-white">Jurnal umum pembelian (Double-Entry)</h2>
            <p className="text-xs text-[var(--ink-muted)]">Akun SAK EMKM: 1101 Kas · 1103 Persediaan · 2101 Utang Usaha</p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#34D399]">
            <CheckCircle2 className="h-4 w-4" />
            {isBalanced ? 'Seimbang (Balance)' : 'Perlu cek'}
          </span>
        </div>
        <div className="table-wrap">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-white/[0.04] text-left text-xs font-semibold text-[var(--ink-muted)]">
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Uraian &amp; Faktur</th>
                <th className="px-4 py-3">Akun</th>
                <th className="px-4 py-3 text-right">Debit</th>
                <th className="px-4 py-3 text-right">Kredit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.08]">
              {journalEntries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-[var(--ink-muted)]">
                    Belum ada baris jurnal.
                  </td>
                </tr>
              ) : (
                journalEntries.map((j) => (
                  <React.Fragment key={j.id}>
                    <tr className="bg-transparent">
                      <td className="px-4 py-2.5 text-xs text-[var(--ink-muted)] whitespace-nowrap" rowSpan={2}>
                        {formatDateId(j.date)}
                      </td>
                      <td className="px-4 py-2.5" rowSpan={2}>
                        <p className="font-medium text-white">{j.description}</p>
                        <p className="font-mono-num text-[11px] text-[var(--ink-muted)]">{j.invoiceNo}</p>
                      </td>
                      <td className="px-4 py-2 font-mono-num text-xs font-semibold text-white">{j.debitAccount}</td>
                      <td className="px-4 py-2 text-right font-mono-num text-xs font-bold text-[#34D399]">
                        <AnimatedNumber value={j.amount} formatter={formatRp} duration={620} />
                      </td>
                      <td className="px-4 py-2 text-right font-mono-num text-xs text-[var(--ink-muted)]">-</td>
                    </tr>
                    <tr className="bg-white/[0.03]">
                      <td className="px-4 py-2 pl-8 font-mono-num text-xs text-[var(--ink-secondary)]">{j.creditAccount}</td>
                      <td className="px-4 py-2 text-right font-mono-num text-xs text-[var(--ink-muted)]">-</td>
                      <td className="px-4 py-2 text-right font-mono-num text-xs font-bold text-[#FBBF24]">
                        <AnimatedNumber value={j.amount} formatter={formatRp} duration={620} />
                      </td>
                    </tr>
                  </React.Fragment>
                ))
              )}
            </tbody>
            <tfoot>
              <tr className="border-t border-white/15 bg-white/[0.05] font-bold">
                <td colSpan={3} className="px-4 py-3 text-xs text-white">Total Debit vs Total Kredit</td>
                <td className="px-4 py-3 text-right font-mono-num text-sm text-[#34D399]">
                  <AnimatedNumber value={totalDebit} formatter={formatRp} />
                </td>
                <td className="px-4 py-3 text-right font-mono-num text-sm text-[#FBBF24]">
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
        title="Catat pembelian"
        subtitle="Total = (Qty × Harga Satuan) − Diskon + Biaya Angkut"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {ocrDraft && (
            <div className="rounded-xl border border-[#FBBF24]/35 bg-[#FBBF24]/10 p-3 text-xs space-y-1">
              <div className="flex items-center justify-between gap-2 font-bold text-[#FBBF24]">
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  Draf OCR Nota AI (Verifikasi Manusia Wajib)
                </span>
                <span>Akurasi: {Math.round(ocrDraft.confidence * 100)}%</span>
              </div>
              {ocrDraft.rawItemName && (
                <p className="text-[#E2E8F0]">Item terdeteksi di nota: <span className="font-semibold">{ocrDraft.rawItemName}</span></p>
              )}
              {ocrDraft.notes && (
                <p className="text-[var(--ink-secondary)]">{ocrDraft.notes}</p>
              )}
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">Tanggal transaksi</label>
              <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className="glass-input w-full rounded-xl px-3 py-2 text-sm outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">No. Faktur pemasok</label>
              <input required value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} className="glass-input w-full rounded-xl px-3 py-2 font-mono-num text-sm outline-none" />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">Nama pemasok</label>
              <input required value={supplier} onChange={(e) => setSupplier(e.target.value)} placeholder="PT Bahan Segar" className="glass-input w-full rounded-xl px-3 py-2 text-sm outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">Bahan baku</label>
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
                  <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">Qty</label>
              <input type="number" step="any" min={0.01} required value={qty} onChange={(e) => setQty(e.target.value)} className="glass-input w-full rounded-xl px-3 py-2 font-mono-num text-sm outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">Harga satuan</label>
              <input type="number" min={0} required value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} className="glass-input w-full rounded-xl px-3 py-2 font-mono-num text-sm outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">Diskon</label>
              <input type="number" min={0} value={discount} onChange={(e) => setDiscount(e.target.value)} className="glass-input w-full rounded-xl px-3 py-2 font-mono-num text-sm outline-none" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">Ongkir</label>
              <input type="number" min={0} value={shippingCost} onChange={(e) => setShippingCost(e.target.value)} className="glass-input w-full rounded-xl px-3 py-2 font-mono-num text-sm outline-none" />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">Metode pembayaran</label>
              <SegmentedTabs
                layoutId="purchase-method"
                fullWidth
                value={method}
                onChange={setMethod}
                options={[
                  { value: 'Tunai', label: 'Tunai' },
                  { value: 'Kredit', label: 'Kredit' },
                ]}
              />
            </div>
            {method === 'Kredit' && (
              <div>
                <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">Jatuh tempo</label>
                <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="glass-input w-full rounded-xl px-3 py-2 text-sm outline-none" />
              </div>
            )}
          </div>

          <label className="flex items-center gap-2.5 rounded-xl border border-white/12 bg-white/[0.05] p-3 cursor-pointer">
            <input type="checkbox" checked={goodsReceived} onChange={(e) => setGoodsReceived(e.target.checked)} className="h-4 w-4 accent-[#9AA6C0]" />
            <span className="text-xs text-[var(--ink-secondary)]">
              Barang sudah diterima (otomatis menambah stok &amp; mencatat mutasi).
            </span>
          </label>

          <div className="flex items-center justify-between rounded-xl border border-white/12 bg-white/[0.06] px-4 py-3">
            <span className="text-sm font-semibold text-[var(--ink-secondary)]">Total harga perolehan</span>
            <span className="font-mono-num text-lg font-extrabold text-white">
              <AnimatedNumber value={computedTotal} formatter={formatRp} duration={380} />
            </span>
          </div>

          <div className="flex justify-end gap-2">
            <SpringButton onClick={() => setModalOpen(false)} className="btn-glass rounded-xl px-4 py-2 text-sm font-semibold text-white hover:bg-white/[0.12] cursor-pointer">
              Batal
            </SpringButton>
            <SpringButton type="submit" disabled={saving || !selectedIng} className="btn-coral rounded-xl px-5 py-2 text-sm font-bold cursor-pointer">
              {saving ? 'Menyimpan…' : 'Simpan faktur'}
            </SpringButton>
          </div>
        </form>
      </SpringModal>
    </div>
  );
}

export function MutasiPage({
  ingredients,
  mutations,
  initialIngredientId,
  onAdjustStock,
  onToast,
}: {
  ingredients: Ingredient[];
  mutations: StockMutation[];
  initialIngredientId?: string | null;
  onAdjustStock: (params: {
    ingredient: Ingredient;
    actualStock: number;
    reason: string;
    note: string;
  }) => Promise<void>;
  onToast: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}) {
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
      onToast(`Stok ${currentIng.name} berhasil diperbarui.`, 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal memperbarui stok.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <MaskReveal trigger="mount" duration={0.6}>
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--ink)]">Penerimaan &amp; mutasi</h1>
          <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
            Catat stok fisik aktual dari penerimaan pemasok, opname, atau koreksi bahan rusak.
          </p>
        </div>
      </MaskReveal>

      <div className="grid gap-5 lg:grid-cols-[360px_1fr] items-start">
        <SpotlightCard as="form" onSubmit={handleSubmit} className="surface p-5 space-y-4">
          <h2 className="text-base font-bold text-[var(--ink)]">Stok aktual &amp; penerimaan</h2>
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">Pilih bahan</label>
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
                  {i.name} (sisa {formatNumber(i.stock)} {i.unit})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
              Stok aktual terbaru ({currentIng?.unit || 'unit'})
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
            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">Alasan mutasi</label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="glass-input w-full rounded-xl px-3 py-2 text-sm outline-none"
            >
              <option>Penerimaan pemasok</option>
              <option>Stok opname</option>
              <option>Rusak/terbuang</option>
              <option>Koreksi pencatatan</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">Catatan (opsional)</label>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={260}
              placeholder="No. surat jalan / keterangan…"
              className="glass-input w-full rounded-xl px-3 py-2 text-sm outline-none"
            />
          </div>
          <SpringButton
            type="submit"
            disabled={saving || !currentIng}
            className="btn-coral w-full rounded-xl px-4 py-2.5 text-sm font-bold disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'Menyimpan…' : 'Simpan mutasi stok'}
          </SpringButton>
        </SpotlightCard>

        <ScrollReveal>
        <SpotlightCard className="surface overflow-hidden">
          <div className="border-b border-white/10 px-5 py-3.5">
            <h2 className="text-base font-bold text-white">Riwayat mutasi stok</h2>
          </div>
          <div className="table-wrap">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.04] text-left text-xs font-semibold text-[var(--ink-muted)]">
                  <th className="px-4 py-3">Waktu</th>
                  <th className="px-4 py-3">Bahan</th>
                  <th className="px-4 py-3">Alasan</th>
                  <th className="px-4 py-3 text-right">Perubahan</th>
                  <th className="px-4 py-3 text-right">Stok akhir</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.08]">
                {mutations.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-sm text-[var(--ink-muted)]">
                      Belum ada riwayat mutasi stok.
                    </td>
                  </tr>
                ) : (
                  mutations.map((m) => (
                    <tr key={m.id} className="hover:bg-white/[0.04] transition-colors">
                      <td className="px-4 py-3 text-xs text-[var(--ink-muted)] whitespace-nowrap">
                        {formatDateId(m.date)} · {formatTimeId(m.createdAtIso)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[var(--ink)]">{m.ingredientName}</td>
                      <td className="px-4 py-3">
                        <p className="text-xs font-medium text-[var(--ink)]">{m.reason}</p>
                        {m.note && <p className="text-[11px] text-[var(--ink-muted)]">{m.note}</p>}
                      </td>
                      <td className={`px-4 py-3 text-right font-mono-num font-bold whitespace-nowrap ${m.delta >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
                        <AnimatedNumber
                          value={m.delta}
                          formatter={(n) => `${n >= 0 ? '+' : ''}${formatNumber(n)}`}
                          duration={580}
                        />{' '}
                        {m.unit}
                      </td>
                      <td className="px-4 py-3 text-right font-mono-num text-xs text-[var(--ink-secondary)] whitespace-nowrap">
                        <AnimatedNumber value={m.stockAfter} formatter={(n) => formatNumber(n)} duration={580} /> {m.unit}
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
