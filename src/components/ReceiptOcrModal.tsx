import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Loader2,
  Plus,
  ScanLine,
  Trash2,
  Upload,
} from 'lucide-react';
import type { Ingredient, PaymentMethodPurchase, Purchase } from '../types';
import { formatRp, makeId, toDateStr } from '../lib/format';
import { matchIngredientByName } from '../lib/restockEngine';
import { SegmentedTabs, SpringButton, SpringModal } from './MotionPrimitives';
import { labelPaymentMethodPurchase, useLanguage } from '../lib/i18n';

interface OcrRow {
  rowId: string;
  rawName: string;
  ingredientId: string;
  qty: string;
  unitPrice: string;
  confidence: number;
}

async function fileToCompressedJpegBase64(file: File): Promise<{ base64: string; dataUrl: string }> {
  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gambar tidak dapat dibaca.'));
      el.src = bitmapUrl;
    });
    const maxDim = 1280;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Kanvas gambar tidak tersedia.');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    const base64 = dataUrl.split(',')[1] || '';
    return { base64, dataUrl };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export function ReceiptOcrModal({
  open,
  onClose,
  ingredients,
  actorUid,
  isOffline,
  nextInvoiceNum,
  onRecordPurchase,
  onToast,
}: {
  open: boolean;
  onClose: () => void;
  ingredients: Ingredient[];
  actorUid: string;
  isOffline: boolean;
  nextInvoiceNum: number;
  onRecordPurchase: (
    purchase: Omit<Purchase, 'createdAt' | 'paidAt'>,
    ingredient: Ingredient,
    linkedSuggestionId?: string | null
  ) => Promise<void>;
  onToast: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}) {
  const { lang, t } = useLanguage();
  const fileRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const [scanNotes, setScanNotes] = useState('');
  const [supplier, setSupplier] = useState('');
  const [invoiceNo, setInvoiceNo] = useState(
    `INV-${new Date().getFullYear()}-${String(nextInvoiceNum).padStart(3, '0')}`
  );
  const [date, setDate] = useState(toDateStr());
  const [discount, setDiscount] = useState('0');
  const [shippingCost, setShippingCost] = useState('0');
  const [method, setMethod] = useState<PaymentMethodPurchase>('Tunai');
  const [rows, setRows] = useState<OcrRow[]>([]);
  const [verifiedByHuman, setVerifiedByHuman] = useState(false);
  const [saving, setSaving] = useState(false);

  const ingById = useMemo(() => new Map(ingredients.map((i) => [i.id, i])), [ingredients]);

  const subtotal = rows.reduce(
    (s, r) => s + (Number(r.qty) || 0) * (Number(r.unitPrice) || 0),
    0
  );
  const grandTotal = Math.max(0, subtotal - (Number(discount) || 0) + (Number(shippingCost) || 0));

  const addEmptyRow = () => {
    const first = ingredients[0];
    setRows((prev) => [
      ...prev,
      {
        rowId: makeId('ocr'),
        rawName: first?.name || 'Item nota',
        ingredientId: first?.id || '',
        qty: '1',
        unitPrice: String(first?.costPerUnit || 0),
        confidence: 1,
      },
    ]);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onToast(
        t('Silakan unggah foto nota berformat JPG, PNG, atau WebP.', 'Please upload a JPG, PNG, or WebP receipt photo.'),
        'error'
      );
      return;
    }

    setScanError('');
    setScanNotes('');
    setVerifiedByHuman(false);
    setScanning(true);
    try {
      const { base64, dataUrl } = await fileToCompressedJpegBase64(file);
      setPreviewUrl(dataUrl);

      if (isOffline || (typeof navigator !== 'undefined' && !navigator.onLine)) {
        setScanError(
          t(
            'Perangkat sedang tanpa internet. Foto tersimpan sementara — Anda dapat mengisi item nota di tabel bawah atau ulangi saat online.',
            'Device is offline. Photo is saved temporarily — you can fill in receipt items below or retry when online.'
          )
        );
        if (rows.length === 0) addEmptyRow();
        return;
      }

      const res = await fetch('/api/ai/ocr-receipt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64, mimeType: 'image/jpeg' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setScanError(
          data?.error ||
            t(
              'Foto nota belum terbaca otomatis. Periksa koneksi atau isi item secara manual.',
              'Could not read receipt photo automatically. Check your connection or enter items manually.'
            )
        );
        if (rows.length === 0) addEmptyRow();
        return;
      }

      if (typeof data?.supplier === 'string' && data.supplier.trim()) {
        setSupplier(data.supplier.trim().slice(0, 120));
      }
      if (typeof data?.invoiceNo === 'string' && data.invoiceNo.trim()) {
        setInvoiceNo(data.invoiceNo.trim().slice(0, 64));
      }
      if (typeof data?.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.date)) {
        setDate(data.date);
      }
      if (Number(data?.discount) >= 0) setDiscount(String(Math.round(Number(data.discount) || 0)));
      if (Number(data?.shippingCost) >= 0) {
        setShippingCost(String(Math.round(Number(data.shippingCost) || 0)));
      }
      if (typeof data?.notes === 'string') setScanNotes(data.notes);

      const extracted: OcrRow[] = (Array.isArray(data?.items) ? data.items : []).map(
        (it: Record<string, unknown>) => {
          const rawName = String(it?.rawName || 'Item nota').slice(0, 120);
          const matchedId = matchIngredientByName(rawName, ingredients);
          return {
            rowId: makeId('ocr'),
            rawName,
            ingredientId: matchedId,
            qty: String(Math.max(0.01, Number(it?.qty) || 1)),
            unitPrice: String(Math.max(0, Math.round(Number(it?.unitPrice) || 0))),
            confidence: Number.isFinite(Number(it?.confidence)) ? Number(it.confidence) : 0.85,
          };
        }
      );

      if (extracted.length > 0) {
        setRows(extracted);
        onToast(
          t(
            `${extracted.length} item berhasil dibaca. Cek ulang sebelum menyimpan.`,
            `${extracted.length} item(s) read. Please double-check before saving.`
          ),
          'success'
        );
      } else {
        setScanError(
          t(
            'Belum ada baris item yang terbaca dari foto. Tambahkan baris secara manual.',
            'No line items detected from the photo. Add rows manually.'
          )
        );
        addEmptyRow();
      }
    } catch (err) {
      setScanError(err instanceof Error ? err.message : t('Gagal memproses gambar nota.', 'Failed to process receipt image.'));
    } finally {
      setScanning(false);
    }
  };

  const handleSaveReviewed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifiedByHuman) {
      onToast(t('Centang konfirmasi cek ulang terlebih dahulu.', 'Please check the review confirmation box first.'), 'error');
      return;
    }
    const validRows = rows.filter((r) => ingById.has(r.ingredientId) && (Number(r.qty) || 0) > 0);
    if (validRows.length === 0) {
      onToast(t('Tambahkan minimal 1 bahan baku yang valid.', 'Add at least 1 valid ingredient.'), 'error');
      return;
    }

    setSaving(true);
    try {
      const totalDisc = Math.max(0, Number(discount) || 0);
      const totalShip = Math.max(0, Number(shippingCost) || 0);
      const baseSum = validRows.reduce(
        (s, r) => s + (Number(r.qty) || 0) * (Number(r.unitPrice) || 0),
        0
      );
      let remDisc = totalDisc;
      let remShip = totalShip;

      for (let idx = 0; idx < validRows.length; idx++) {
        const row = validRows[idx];
        const ing = ingById.get(row.ingredientId)!;
        const rowQty = Math.max(0.01, Number(row.qty) || 0);
        const rowPrice = Math.max(0, Number(row.unitPrice) || 0);
        const rowGross = rowQty * rowPrice;
        const isLast = idx === validRows.length - 1;
        const ratio = baseSum > 0 ? rowGross / baseSum : 1 / validRows.length;
        const rowDisc = isLast ? remDisc : Math.round(totalDisc * ratio);
        const rowShip = isLast ? remShip : Math.round(totalShip * ratio);
        remDisc -= rowDisc;
        remShip -= rowShip;
        const suffix = validRows.length > 1 ? `-${idx + 1}` : '';

        await onRecordPurchase(
          {
            id: makeId('pur'),
            invoiceNo: `${invoiceNo.trim().slice(0, 58)}${suffix}`,
            date,
            supplier: supplier.trim().slice(0, 120) || 'Pemasok Nota',
            ingredientId: ing.id,
            ingredientName: ing.name,
            qty: rowQty,
            unit: ing.unit,
            unitPrice: rowPrice,
            discount: Math.max(0, rowDisc),
            shippingCost: Math.max(0, rowShip),
            totalCost: Math.max(0, Math.round(rowGross - rowDisc + rowShip)),
            method,
            dueDate: method === 'Kredit' ? date : '',
            paymentStatus: method === 'Tunai' ? 'Lunas' : 'Belum lunas',
            goodsReceived: true,
            createdBy: actorUid,
          },
          ing,
          null
        );
      }

      onToast(
        t(
          `${validRows.length} item nota sudah dicek dan masuk stok & jurnal SAK EMKM.`,
          `${validRows.length} receipt item(s) checked and added to stock & SAK EMKM journal.`
        ),
        'success'
      );
      setRows([]);
      setPreviewUrl('');
      setVerifiedByHuman(false);
      setScanNotes('');
      onClose();
    } catch (err) {
      onToast(err instanceof Error ? err.message : t('Gagal menyimpan hasil foto nota.', 'Failed to save receipt items.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SpringModal
      open={open}
      onClose={onClose}
      title={t('Foto Nota Belanja & Cek Ulang', 'Scan Receipt Photo & Review')}
      subtitle={t(
        'Foto atau unggah nota belanja. Daftar barang, jumlah, dan harga dibaca otomatis — stok baru bertambah setelah Anda cek.',
        'Take or upload a receipt photo. Items, quantities, and prices are read automatically — stock updates only after you check.'
      )}
      maxWidth="max-w-4xl"
    >
      <form onSubmit={handleSaveReviewed} className="space-y-4">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={handleFileChange}
        />

        {/* Upload / Preview Strip */}
        <div className="grid gap-4 sm:grid-cols-[200px_1fr] items-start">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={scanning}
            className="group relative flex aspect-[4/3] w-full flex-col items-center justify-center overflow-hidden rounded-2xl border border-dashed border-slate-900/25 dark:border-white/25 bg-slate-900/[0.03] dark:bg-white/[0.04] hover:border-slate-900/45 dark:hover:border-white/50 hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            {previewUrl ? (
              <img
                src={previewUrl}
                alt={t('Pratinjau foto nota', 'Receipt photo preview')}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 px-3 text-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900/[0.08] dark:bg-white/10 text-slate-800 dark:text-[#EEF3FA]">
                  <Camera className="h-5 w-5" />
                </div>
                <span className="text-xs font-semibold text-slate-900 dark:text-white">{t('Foto / Pilih Nota', 'Take / Pick Photo')}</span>
                <span className="text-[11px] text-[var(--ink-muted)]">JPG, PNG, WebP</span>
              </div>
            )}
            {scanning && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/85 dark:bg-[#090B12]/80 backdrop-blur-sm">
                <Loader2 className="h-6 w-6 animate-spin text-slate-900 dark:text-[#EEF3FA]" />
                <span className="text-xs font-semibold text-slate-900 dark:text-white">{t('Membaca nota…', 'Reading receipt…')}</span>
              </div>
            )}
          </button>

          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <SpringButton
                type="button"
                disabled={scanning}
                onClick={() => fileRef.current?.click()}
                className="btn-coral inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                <ScanLine className="h-3.5 w-3.5" />
                {scanning
                  ? t('Membaca…', 'Reading…')
                  : previewUrl
                    ? t('Foto ulang nota', 'Scan photo again')
                    : t('Unggah / Ambil foto', 'Upload / Take photo')}
              </SpringButton>
              <SpringButton
                type="button"
                onClick={addEmptyRow}
                className="btn-glass inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                {t('Tambah baris manual', 'Add manual row')}
              </SpringButton>
            </div>

            {scanError && (
              <div className="rounded-xl border border-amber-600/35 dark:border-[#FBBF24]/35 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-800 dark:text-[#FDE68A] flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{scanError}</span>
              </div>
            )}
            {scanNotes && (
              <p className="text-xs text-[var(--ink-secondary)]">
                {t('Catatan pembacaan:', 'Scan notes:')} {scanNotes}
              </p>
            )}

            <div className="grid gap-2.5 sm:grid-cols-3">
              <div>
                <label className="block text-[11px] font-semibold text-[var(--ink-secondary)] mb-1">
                  {t('Pemasok', 'Supplier')}
                </label>
                <input
                  required
                  value={supplier}
                  onChange={(e) => setSupplier(e.target.value)}
                  placeholder={t('Nama toko / pemasok', 'Store / supplier name')}
                  className="glass-input w-full rounded-xl px-3 py-2 text-xs outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[var(--ink-secondary)] mb-1">
                  {t('No. Nota / Faktur', 'Receipt / Invoice No.')}
                </label>
                <input
                  required
                  value={invoiceNo}
                  onChange={(e) => setInvoiceNo(e.target.value)}
                  className="glass-input w-full rounded-xl px-3 py-2 font-mono-num text-xs outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[var(--ink-secondary)] mb-1">
                  {t('Tanggal', 'Date')}
                </label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="glass-input w-full rounded-xl px-3 py-2 text-xs outline-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Editable Human Review Table */}
        <div className="rounded-2xl border border-slate-900/12 dark:border-white/12 bg-slate-900/[0.02] dark:bg-white/[0.03] overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-900/10 dark:border-white/10 px-4 py-2.5">
            <span className="text-xs font-bold text-slate-900 dark:text-white">
              {t(`Daftar Barang Cek Ulang (${rows.length})`, `Items to Review (${rows.length})`)}
            </span>
            <span className="text-[11px] text-[var(--ink-muted)] inline-flex items-center gap-1">
              <Upload className="h-3 w-3" />
              {t('Cocokkan bahan & perbaiki angka jika perlu', 'Match ingredient & edit numbers if needed')}
            </span>
          </div>
          <div className="table-wrap max-h-[240px] overflow-y-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-900/10 dark:border-white/10 bg-slate-900/[0.035] dark:bg-white/[0.04] text-left text-[11px] font-semibold text-[var(--ink-muted)]">
                  <th className="px-3 py-2">{t('Nama di Nota', 'Text on Receipt')}</th>
                  <th className="px-3 py-2">{t('Cocokkan ke Bahan', 'Match to Ingredient')}</th>
                  <th className="px-3 py-2 w-24 text-right">{t('Jumlah', 'Qty')}</th>
                  <th className="px-3 py-2 w-32 text-right">{t('Harga Satuan', 'Unit Price')}</th>
                  <th className="px-3 py-2 text-right">Subtotal</th>
                  <th className="px-2 py-2 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/[0.07] dark:divide-white/[0.08]">
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[var(--ink-muted)]">
                      {lang === 'en' ? (
                        <>No items yet. Upload a receipt photo above or click <strong>Add manual row</strong>.</>
                      ) : (
                        <>Belum ada item. Unggah foto nota di atas atau klik <strong>Tambah baris manual</strong>.</>
                      )}
                    </td>
                  </tr>
                ) : (
                  rows.map((r) => {
                    const lineTotal = (Number(r.qty) || 0) * (Number(r.unitPrice) || 0);
                    const lowConf = r.confidence < 0.7;
                    return (
                      <tr key={r.rowId}>
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-1.5">
                            {lowConf && (
                              <span
                                title={t('Kurang jelas — cek ulang', 'Low clarity — please check')}
                                className="h-2 w-2 rounded-full bg-[#FBBF24] shrink-0"
                              />
                            )}
                            <input
                              value={r.rawName}
                              onChange={(e) =>
                                setRows((prev) =>
                                  prev.map((x) => (x.rowId === r.rowId ? { ...x, rawName: e.target.value } : x))
                                )
                              }
                              className="glass-input w-full rounded-lg px-2 py-1 text-xs outline-none"
                            />
                          </div>
                        </td>
                        <td className="px-3 py-2">
                          <select
                            value={r.ingredientId}
                            onChange={(e) =>
                              setRows((prev) =>
                                prev.map((x) =>
                                  x.rowId === r.rowId ? { ...x, ingredientId: e.target.value } : x
                                )
                              )
                            }
                            className="glass-input w-full rounded-lg px-2 py-1 text-xs outline-none"
                          >
                            {ingredients.map((i) => (
                              <option key={i.id} value={i.id}>
                                {i.name} ({i.unit})
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="number"
                            step="any"
                            min={0.01}
                            value={r.qty}
                            onChange={(e) =>
                              setRows((prev) =>
                                prev.map((x) => (x.rowId === r.rowId ? { ...x, qty: e.target.value } : x))
                              )
                            }
                            className="glass-input w-full rounded-lg px-2 py-1 text-right font-mono-num text-xs outline-none"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="number"
                            min={0}
                            value={r.unitPrice}
                            onChange={(e) =>
                              setRows((prev) =>
                                prev.map((x) =>
                                  x.rowId === r.rowId ? { ...x, unitPrice: e.target.value } : x
                                )
                              )
                            }
                            className="glass-input w-full rounded-lg px-2 py-1 text-right font-mono-num text-xs outline-none"
                          />
                        </td>
                        <td className="px-3 py-2 text-right font-mono-num font-bold text-slate-900 dark:text-white whitespace-nowrap">
                          {formatRp(lineTotal)}
                        </td>
                        <td className="px-2 py-2 text-right">
                          <button
                            type="button"
                            onClick={() => setRows((prev) => prev.filter((x) => x.rowId !== r.rowId))}
                            aria-label={t('Hapus baris', 'Remove row')}
                            className="p-1 text-[var(--ink-muted)] hover:text-rose-700 dark:hover:text-[#FB7185] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bottom Totals + Method */}
        <div className="grid gap-3 sm:grid-cols-[120px_120px_1fr_auto] items-end">
          <div>
            <label className="block text-[11px] font-semibold text-[var(--ink-secondary)] mb-1">
              {t('Diskon (Rp)', 'Discount (Rp)')}
            </label>
            <input
              type="number"
              min={0}
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              className="glass-input w-full rounded-xl px-3 py-2 font-mono-num text-xs outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[var(--ink-secondary)] mb-1">
              {t('Ongkir (Rp)', 'Shipping (Rp)')}
            </label>
            <input
              type="number"
              min={0}
              value={shippingCost}
              onChange={(e) => setShippingCost(e.target.value)}
              className="glass-input w-full rounded-xl px-3 py-2 font-mono-num text-xs outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[var(--ink-secondary)] mb-1">
              {t('Pembayaran', 'Payment')}
            </label>
            <SegmentedTabs
              layoutId="ocr-pay-method"
              fullWidth
              value={method}
              onChange={setMethod}
              options={[
                { value: 'Tunai', label: labelPaymentMethodPurchase('Tunai', lang) },
                { value: 'Kredit', label: labelPaymentMethodPurchase('Kredit', lang) },
              ]}
            />
          </div>
          <div className="rounded-xl border border-slate-900/12 dark:border-white/14 bg-slate-900/[0.04] dark:bg-white/[0.06] px-4 py-2 text-right">
            <p className="text-[10px] text-[var(--ink-muted)]">{t('Total Perolehan', 'Total Cost')}</p>
            <p className="font-mono-num text-base font-extrabold text-slate-900 dark:text-white">{formatRp(grandTotal)}</p>
          </div>
        </div>

        {/* Mandatory Human Review Gate */}
        <label className="flex items-start gap-2.5 rounded-xl border border-emerald-600/30 dark:border-[#34D399]/30 bg-emerald-500/10 p-3 cursor-pointer">
          <input
            type="checkbox"
            checked={verifiedByHuman}
            onChange={(e) => setVerifiedByHuman(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-emerald-600 dark:accent-[#34D399]"
          />
          <span className="text-xs leading-relaxed text-emerald-900 dark:text-[#D1FAE5]">
            {lang === 'en' ? (
              <><strong>Required Review:</strong> I have checked the ingredient names, quantities, unit prices, discount, and shipping against the paper receipt before adding to stock &amp; SAK EMKM journal.</>
            ) : (
              <><strong>Cek Ulang Wajib:</strong> Saya sudah memastikan nama bahan, jumlah, harga satuan, diskon, dan ongkir sesuai nota asli sebelum masuk ke stok &amp; jurnal SAK EMKM.</>
            )}
          </span>
        </label>

        <div className="flex justify-end gap-2 pt-1">
          <SpringButton
            type="button"
            onClick={onClose}
            className="btn-glass rounded-xl px-4 py-2 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer"
          >
            {t('Batal', 'Cancel')}
          </SpringButton>
          <SpringButton
            type="submit"
            disabled={saving || !verifiedByHuman || rows.length === 0}
            className="btn-coral inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold cursor-pointer disabled:opacity-45"
          >
            <CheckCircle2 className="h-4 w-4" />
            {saving ? t('Menyimpan…', 'Saving…') : t('Simpan ke Stok & Jurnal', 'Save to Stock & Journal')}
          </SpringButton>
        </div>
      </form>
    </SpringModal>
  );
}
