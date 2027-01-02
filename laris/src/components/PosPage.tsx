import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Minus,
  Plus,
  Receipt,
  Search,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import type {
  CartItem,
  Ingredient,
  MenuCategory,
  MenuItem,
  OrderType,
  PosPaymentMethod,
  Transaction,
} from '../types';
import {
  computeMaxServings,
  computeMenuCogs,
  formatDateId,
  formatRp,
  formatTimeId,
  makeId,
  toDateStr,
} from '../lib/format';
import {
  AnimatedNumber,
  MaskReveal,
  ScrollReveal,
  SegmentedTabs,
  SPRING_SNAPPY,
  SpotlightCard,
  SpringButton,
  SpringModal,
  TiltButton,
} from './MotionPrimitives';
import { speakIndonesian, VoicePosBar } from './VoicePosBar';
import type { NaturalPosParseResult } from '../lib/posNaturalParser';

const CATEGORIES: Array<'Semua' | MenuCategory> = ['Semua', 'Kopi', 'Non-kopi', 'Makanan', 'Paket'];

export function PosPage({
  menus,
  ingredients,
  cart,
  setCart,
  cashierUid,
  cashierName,
  onCompleteTransaction,
  onShowReceipt,
  onToast,
}: {
  menus: MenuItem[];
  ingredients: Ingredient[];
  cart: CartItem[];
  setCart: React.Dispatch<React.SetStateAction<CartItem[]>>;
  cashierUid: string;
  cashierName: string;
  onCompleteTransaction: (
    tx: Transaction,
    deductions: Array<{ ingredient: Ingredient; usedStockUnits: number }>
  ) => Promise<void>;
  onShowReceipt: (tx: Transaction) => void;
  onToast: (message: string, tone?: 'success' | 'error' | 'info') => void;
}) {
  const [category, setCategory] = useState<'Semua' | MenuCategory>('Semua');
  const [orderType, setOrderType] = useState<OrderType>('Makan di tempat');
  const [tableNo, setTableNo] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [discountInput, setDiscountInput] = useState('0');
  const [payOpen, setPayOpen] = useState(false);
  const [payMethod, setPayMethod] = useState<PosPaymentMethod>('Tunai');
  const [cashReceivedInput, setCashReceivedInput] = useState('');
  const [refNo, setRefNo] = useState('');
  const [confirmPaid, setConfirmPaid] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const menuById = useMemo(() => new Map(menus.map((m) => [m.id, m])), [menus]);
  const ingById = useMemo(() => new Map(ingredients.map((i) => [i.id, i])), [ingredients]);

  const filteredMenus = useMemo(
    () => (category === 'Semua' ? menus : menus.filter((m) => m.category === category)),
    [menus, category]
  );

  // Combined ingredient usage across the entire cart
  const stockCheck = useMemo(() => {
    const needed = new Map<string, number>();
    for (const item of cart) {
      const menu = menuById.get(item.menuId);
      if (!menu) continue;
      for (const r of menu.recipe) {
        needed.set(r.ingredientId, (needed.get(r.ingredientId) || 0) + r.qty * item.qty);
      }
    }
    const shortages: Array<{ ingredient: Ingredient; neededRecipe: number; availableRecipe: number }> = [];
    const deductions: Array<{ ingredient: Ingredient; usedStockUnits: number }> = [];

    for (const [ingId, qtyRecipe] of needed.entries()) {
      const ing = ingById.get(ingId);
      if (!ing) continue;
      const availableRecipe = ing.stock * ing.conversionFactor;
      if (qtyRecipe > availableRecipe + 0.0001) {
        shortages.push({ ingredient: ing, neededRecipe: qtyRecipe, availableRecipe });
      }
      deductions.push({
        ingredient: ing,
        usedStockUnits: ing.conversionFactor > 0 ? qtyRecipe / ing.conversionFactor : 0,
      });
    }
    return { shortages, deductions, ok: shortages.length === 0 };
  }, [cart, menuById, ingById]);

  const subtotal = useMemo(() => cart.reduce((s, it) => s + it.price * it.qty, 0), [cart]);
  const discount = Math.max(0, Math.min(subtotal, Math.round(Number(discountInput) || 0)));
  const total = Math.max(0, subtotal - discount);
  const cashReceived = Math.max(0, Math.round(Number(cashReceivedInput) || 0));
  const changeAmount = cashReceived - total;

  const quickCashOptions = useMemo(() => {
    if (total <= 0) return [];
    const presets = [total, Math.ceil((total + 1) / 5000) * 5000, 20000, 50000, 100000, 150000];
    return Array.from(new Set(presets.filter((v) => v >= total))).slice(0, 5);
  }, [total]);

  const addToCart = (menu: MenuItem) => {
    const maxServ = computeMaxServings(menu, ingredients);
    if (maxServ <= 0) {
      onToast(`Stok bahan untuk ${menu.name} tidak cukup.`, 'error');
      return;
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.menuId === menu.id);
      if (existing) {
        return prev.map((i) => (i.menuId === menu.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { menuId: menu.id, name: menu.name, price: menu.price, image: menu.image, qty: 1, note: '' }];
    });
  };

  const updateQty = (menuId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.menuId === menuId ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  };

  const handleApplyNaturalOrder = (result: NaturalPosParseResult) => {
    if (result.actions.length > 0) {
      setCart((prev) => {
        const next = [...prev];
        for (const action of result.actions) {
          const menu = menuById.get(action.menuId);
          if (!menu) continue;
          const idx = next.findIndex((i) => i.menuId === menu.id);
          if (action.op === 'add') {
            const maxServ = computeMaxServings(menu, ingredients);
            if (maxServ <= 0) {
              onToast(`Stok bahan untuk ${menu.name} tidak cukup.`, 'error');
              continue;
            }
            if (idx >= 0) {
              next[idx] = { ...next[idx], qty: next[idx].qty + action.qty };
            } else {
              next.push({
                menuId: menu.id,
                name: menu.name,
                price: menu.price,
                image: menu.image,
                qty: action.qty,
                note: '',
              });
            }
          } else if (action.op === 'remove' && idx >= 0) {
            const left = next[idx].qty - action.qty;
            if (left <= 0) next.splice(idx, 1);
            else next[idx] = { ...next[idx], qty: left };
          } else if (action.op === 'clear_item' && idx >= 0) {
            next.splice(idx, 1);
          }
        }
        return next;
      });
    }
    if (result.orderType) setOrderType(result.orderType);
    if (result.paymentMethod) setPayMethod(result.paymentMethod);
    if (result.cashReceived) setCashReceivedInput(String(result.cashReceived));

    if (result.actions.length > 0 || result.paymentMethod || result.cashReceived) {
      onToast(result.summary, 'info');
    } else {
      onToast('Tidak ada item menu yang cocok dari ucapan tersebut.', 'error');
    }
  };

  const openPaymentModal = () => {
    if (cart.length === 0 || !stockCheck.ok) return;
    setPayMethod('Tunai');
    setCashReceivedInput(String(total));
    setRefNo('');
    setConfirmPaid(false);
    setPayOpen(true);
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || cart.length === 0 || !stockCheck.ok) return;
    if (payMethod === 'Tunai' && cashReceived < total) {
      onToast('Uang diterima masih kurang dari total pembayaran.', 'error');
      return;
    }
    if (payMethod !== 'Tunai' && !confirmPaid) {
      onToast('Centang konfirmasi dana sudah diterima terlebih dahulu.', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const now = new Date();
      const dateStr = toDateStr(now);
      const id = makeId('tx');
      const suffix = String(now.getTime()).slice(-4);
      const items = cart.map((c) => {
        const menu = menuById.get(c.menuId);
        return {
          menuId: c.menuId,
          name: c.name,
          qty: c.qty,
          unitPrice: c.price,
          unitCogs: menu ? Math.round(computeMenuCogs(menu, ingredients)) : 0,
          note: c.note.trim().slice(0, 120),
          recipeSnapshot: menu ? menu.recipe : [],
        };
      });
      const totalCogs = items.reduce((s, it) => s + it.unitCogs * it.qty, 0);

      const tx: Transaction = {
        id,
        receiptNo: `TRX-${dateStr.replace(/-/g, '').slice(2)}-${suffix}`,
        date: dateStr,
        createdAtIso: now.toISOString(),
        customerName: customerName.trim().slice(0, 100) || 'Pelanggan Umum',
        orderType,
        tableNo: orderType === 'Makan di tempat' ? tableNo.trim().slice(0, 20) : '',
        paymentMethod: payMethod,
        referenceNo: payMethod === 'Tunai' ? '' : refNo.trim().slice(0, 80),
        subtotal,
        discount,
        total,
        cashReceived: payMethod === 'Tunai' ? cashReceived : total,
        changeAmount: payMethod === 'Tunai' ? Math.max(0, changeAmount) : 0,
        totalCogs,
        cashierName,
        cashierUid,
        items,
      };

      await onCompleteTransaction(tx, stockCheck.deductions);
      setPayOpen(false);
      setCart([]);
      setCustomerName('');
      setTableNo('');
      setDiscountInput('0');
      onShowReceipt(tx);
      onToast(`Transaksi ${tx.receiptNo} berhasil disimpan.`, 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menyelesaikan pembayaran.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px] items-start">
      {/* Left Menu Catalog */}
      <div className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <MaskReveal trigger="mount" duration={0.6}>
            <div>
              <h1 className="text-2xl font-extrabold text-[var(--ink)]">Kasir</h1>
              <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
                Pilih menu dan stok bahan tervalidasi otomatis lintas keranjang.
              </p>
            </div>
          </MaskReveal>
          <SegmentedTabs
            layoutId="pos-cat-tab"
            value={category}
            onChange={setCategory}
            options={CATEGORIES.map((c) => ({ value: c, label: c }))}
          />
        </div>

        <div className="mt-4">
          <VoicePosBar
            menus={menus}
            onApplyParsed={handleApplyNaturalOrder}
            onSpeakTotal={() => {
              if (total <= 0) {
                speakIndonesian('Keranjang kasir masih kosong.');
                return;
              }
              const msg =
                payMethod === 'Tunai' && cashReceived > 0 && cashReceived < total
                  ? `Total ${total} rupiah, uang diterima kurang ${total - cashReceived} rupiah.`
                  : `Total belanja ${total} rupiah.${payMethod === 'Tunai' && changeAmount > 0 ? ` Kembalian ${changeAmount} rupiah.` : ''}`;
              speakIndonesian(msg);
            }}
          />
        </div>

        {filteredMenus.length === 0 ? (
          <div className="mt-6 surface p-10 text-center">
            <ShoppingBag className="mx-auto h-8 w-8 text-[var(--ink-muted)]" />
            <p className="mt-3 text-sm font-semibold text-[var(--ink)]">Belum ada menu pada kategori ini</p>
            <p className="mt-1 text-xs text-[var(--ink-muted)]">Owner dapat memuat data awal di Pengaturan atau Ringkasan.</p>
          </div>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredMenus.map((menu) => {
              const maxServings = computeMaxServings(menu, ingredients);
              const inCartQty = cart.find((i) => i.menuId === menu.id)?.qty || 0;
              const soldOut = maxServings <= 0;
              return (
                <TiltButton
                  key={menu.id}
                  layout
                  type="button"
                  maxTilt={4.5}
                  disabled={soldOut}
                  onClick={() => addToCart(menu)}
                  className={`group surface overflow-hidden text-left flex flex-col cursor-pointer transition-colors ${
                    inCartQty > 0
                      ? 'border-[#EEF3FA]/55 ring-1 ring-[#9AA6C0]/45 shadow-[0_12px_30px_rgba(238,243,250,0.12)]'
                      : 'hover:border-white/26'
                  } ${soldOut ? 'opacity-55 cursor-not-allowed' : ''}`}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0F111A]/75">
                    <img
                      src={menu.image}
                      alt={menu.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    {inCartQty > 0 && (
                      <motion.span
                        initial={{ scale: 0.6 }}
                        animate={{ scale: 1 }}
                        transition={SPRING_SNAPPY}
                        className="absolute top-2.5 right-2.5 flex h-7 min-w-7 items-center justify-center rounded-full bg-gradient-to-r from-[#F4F7FC] to-[#CBD5E7] px-2 font-mono-num text-xs font-bold text-[#141622] shadow-[0_4px_14px_rgba(238,243,250,0.4)]"
                      >
                        {inCartQty}
                      </motion.span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-3.5">
                    <div>
                      <p className="text-[11px] font-medium text-[var(--ink-muted)]">
                        {menu.category} · {soldOut ? 'Stok habis' : maxServings >= 99 ? 'Tersedia' : `Maks ${maxServings}`}
                      </p>
                      <h3 className="mt-1 font-display text-sm font-bold text-[var(--ink)] truncate">
                        {menu.name}
                      </h3>
                    </div>
                    <p className="mt-2 font-mono-num text-sm font-bold text-[var(--ink)]">
                      <AnimatedNumber value={menu.price} formatter={formatRp} duration={400} startFromZero={false} />
                    </p>
                  </div>
                </TiltButton>
              );
            })}
          </div>
        )}
      </div>

      {/* Right Sticky Active Order Panel */}
      <SpotlightCard as="aside" className="surface p-5 lg:sticky lg:top-6">
        <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-[var(--border)]">
          <h2 className="text-base font-bold text-[var(--ink)]">Pesanan aktif</h2>
          {cart.length > 0 && (
            <button
              type="button"
              onClick={() => setCart([])}
              className="text-xs font-semibold text-[var(--danger)] hover:underline cursor-pointer"
            >
              Kosongkan
            </button>
          )}
        </div>

        <div className="mt-4 space-y-3">
          <SegmentedTabs
            layoutId="pos-order-type"
            fullWidth
            value={orderType}
            onChange={setOrderType}
            options={[
              { value: 'Makan di tempat', label: 'Makan di tempat' },
              { value: 'Bawa pulang', label: 'Bawa pulang' },
            ]}
          />

          <div className={`grid gap-2.5 ${orderType === 'Makan di tempat' ? 'grid-cols-[1fr_92px]' : 'grid-cols-1'}`}>
            <input
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Nama pelanggan"
              maxLength={100}
              className="glass-input w-full rounded-xl px-3 py-2 text-sm outline-none"
            />
            {orderType === 'Makan di tempat' && (
              <input
                value={tableNo}
                onChange={(e) => setTableNo(e.target.value)}
                placeholder="Meja"
                maxLength={20}
                className="glass-input w-full rounded-xl px-3 py-2 text-sm outline-none"
              />
            )}
          </div>
        </div>

        {/* Cart items */}
        <div className="mt-4 max-h-[300px] overflow-y-auto space-y-2.5 pr-1">
          <AnimatePresence initial={false}>
            {cart.length === 0 ? (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="py-8 text-center text-sm text-[var(--ink-muted)]"
              >
                Belum ada menu dipilih. Ketuk kartu menu di samping untuk menambahkan.
              </motion.p>
            ) : (
              cart.map((item) => (
                <motion.div
                  key={item.menuId}
                  layout
                  initial={{ opacity: 0, x: 14, scale: 0.96 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: -16, scale: 0.94 }}
                  transition={SPRING_SNAPPY}
                  className="surface-subtle p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">{item.name}</p>
                      <p className="font-mono-num text-xs text-[var(--ink-muted)]">
                        {formatRp(item.price)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCart((prev) => prev.filter((i) => i.menuId !== item.menuId))}
                      aria-label={`Hapus ${item.name}`}
                      className="text-[var(--ink-muted)] hover:text-[#FB7185] cursor-pointer p-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-2.5 flex items-center gap-2">
                    <div className="inline-flex items-center rounded-lg border border-white/14 bg-[#0F111A]/80">
                      <button
                        type="button"
                        onClick={() => updateQty(item.menuId, -1)}
                        className="p-1.5 text-white hover:bg-white/10 rounded-l-lg cursor-pointer"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-7 text-center font-mono-num text-xs font-bold text-white">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.menuId, 1)}
                        className="p-1.5 text-white hover:bg-white/10 rounded-r-lg cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <input
                      value={item.note}
                      onChange={(e) =>
                        setCart((prev) =>
                          prev.map((i) => (i.menuId === item.menuId ? { ...i, note: e.target.value } : i))
                        )
                      }
                      placeholder="Catatan (less ice…)"
                      maxLength={80}
                      className="glass-input min-w-0 flex-1 rounded-lg px-2.5 py-1 text-xs outline-none"
                    />
                  </div>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>

        {/* Shortage warning */}
        {!stockCheck.ok && (
          <div className="mt-3 rounded-xl border border-[var(--danger)]/25 bg-[var(--danger-soft)] p-3 text-xs text-[var(--danger)]">
            <div className="flex items-center gap-1.5 font-bold">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>Stok bahan gabungan tidak cukup</span>
            </div>
            <ul className="mt-1 space-y-0.5 pl-5 list-disc">
              {stockCheck.shortages.map((s) => (
                <li key={s.ingredient.id}>
                  {s.ingredient.name}: butuh {Math.ceil(s.neededRecipe)} {s.ingredient.recipeUnit}, sisa{' '}
                  {Math.floor(s.availableRecipe)} {s.ingredient.recipeUnit}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Totals */}
        <div className="mt-4 space-y-2 border-t border-[var(--border)] pt-4 text-sm">
          <div className="flex items-center justify-between text-[var(--ink-secondary)]">
            <span>Subtotal</span>
            <span className="font-mono-num font-semibold text-[var(--ink)]">
              <AnimatedNumber value={subtotal} formatter={formatRp} duration={400} />
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="pos-discount" className="text-[var(--ink-secondary)]">
              Diskon (Rp)
            </label>
            <input
              id="pos-discount"
              type="number"
              min={0}
              max={subtotal}
              value={discountInput}
              onChange={(e) => setDiscountInput(e.target.value)}
              className="glass-input w-32 rounded-lg px-2.5 py-1 text-right font-mono-num text-sm outline-none"
            />
          </div>
          <div className="flex items-center justify-between border-t border-white/12 pt-2.5 text-base font-extrabold text-white">
            <span>Total</span>
            <span className="font-mono-num text-[#EEF3FA]">
              <AnimatedNumber value={total} formatter={formatRp} duration={420} />
            </span>
          </div>
        </div>

        <SpringButton
          disabled={cart.length === 0 || !stockCheck.ok}
          onClick={openPaymentModal}
          className="btn-coral mt-4 w-full rounded-xl px-4 py-3 text-sm font-bold disabled:opacity-40 cursor-pointer"
        >
          Lanjut pembayaran
        </SpringButton>
      </SpotlightCard>

      {/* Payment Modal */}
      <SpringModal
        open={payOpen}
        onClose={() => setPayOpen(false)}
        title="Konfirmasi Pembayaran"
        subtitle={`Total tagihan ${formatRp(total)}`}
      >
        <form onSubmit={handleCheckout} className="space-y-4">
          <SegmentedTabs
            layoutId="pos-pay-method"
            fullWidth
            value={payMethod}
            onChange={(v) => {
              setPayMethod(v);
              setConfirmPaid(false);
            }}
            options={[
              { value: 'Tunai', label: 'Tunai' },
              { value: 'QRIS', label: 'QRIS' },
              { value: 'Debit', label: 'Debit' },
            ]}
          />

          {payMethod === 'Tunai' ? (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                  Uang diterima (Rp)
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  value={cashReceivedInput}
                  onChange={(e) => setCashReceivedInput(e.target.value)}
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 font-mono-num text-base font-bold outline-none"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {quickCashOptions.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setCashReceivedInput(String(amt))}
                    className={`rounded-lg border px-3 py-1.5 font-mono-num text-xs font-semibold cursor-pointer transition-colors ${
                      cashReceived === amt
                        ? 'border-[#EEF3FA]/65 bg-[#9AA6C0]/25 text-white'
                        : 'border-white/12 bg-white/[0.05] text-[var(--ink-secondary)] hover:bg-white/[0.1] hover:text-white'
                    }`}
                  >
                    {amt === total ? 'Uang pas' : formatRp(amt)}
                  </button>
                ))}
              </div>
              <div
                className={`rounded-xl border px-4 py-3 flex items-center justify-between ${
                  changeAmount >= 0
                    ? 'border-[#34D399]/25 bg-[var(--success-soft)] text-[var(--success)]'
                    : 'border-[#FB7185]/25 bg-[var(--danger-soft)] text-[var(--danger)]'
                }`}
              >
                <span className="text-sm font-semibold">
                  {changeAmount >= 0 ? 'Kembalian' : 'Uang kurang'}
                </span>
                <span className="font-mono-num text-base font-extrabold">
                  <AnimatedNumber value={Math.abs(changeAmount)} formatter={formatRp} duration={380} />
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                  Nomor referensi {payMethod} (opsional)
                </label>
                <input
                  value={refNo}
                  onChange={(e) => setRefNo(e.target.value)}
                  placeholder="Contoh: QR-982341"
                  maxLength={80}
                  className="glass-input w-full rounded-xl px-3.5 py-2.5 font-mono-num text-sm outline-none"
                />
              </div>
              <label className="flex items-start gap-2.5 rounded-xl border border-white/12 bg-white/[0.05] p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmPaid}
                  onChange={(e) => setConfirmPaid(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#9AA6C0]"
                />
                <span className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                  Saya telah memverifikasi bahwa dana sebesar <strong className="text-white">{formatRp(total)}</strong> benar-benar masuk.
                </span>
              </label>
            </div>
          )}

          <div className="flex gap-2.5 pt-2">
            <SpringButton
              type="button"
              onClick={() => setPayOpen(false)}
              className="btn-glass rounded-xl px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/[0.12] cursor-pointer"
            >
              Batal
            </SpringButton>
            <SpringButton
              type="submit"
              disabled={isSubmitting || (payMethod === 'Tunai' ? changeAmount < 0 : !confirmPaid)}
              className="btn-coral flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold disabled:opacity-45 cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              {isSubmitting ? 'Menyimpan…' : 'Selesaikan transaksi'}
            </SpringButton>
          </div>
        </form>
      </SpringModal>
    </div>
  );
}

export function RiwayatPage({
  transactions,
  onShowReceipt,
}: {
  transactions: Transaction[];
  onShowReceipt: (tx: Transaction) => void;
}) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return transactions;
    return transactions.filter(
      (t) =>
        t.receiptNo.toLowerCase().includes(q) ||
        t.customerName.toLowerCase().includes(q) ||
        t.paymentMethod.toLowerCase().includes(q)
    );
  }, [transactions, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <MaskReveal trigger="mount" duration={0.6}>
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--ink)]">Riwayat pembayaran</h1>
            <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
              Cari nomor struk, nama pelanggan, atau metode pembayaran.
            </p>
          </div>
        </MaskReveal>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari struk / pelanggan…"
            className="glass-input w-full rounded-xl pl-9 pr-3 py-2 text-sm outline-none"
          />
        </div>
      </div>

      <ScrollReveal>
      <SpotlightCard className="surface overflow-hidden">
        <div className="table-wrap">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-white/[0.04] text-left text-xs font-semibold text-[var(--ink-muted)]">
                <th className="px-4 py-3">No. Struk</th>
                <th className="px-4 py-3">Waktu</th>
                <th className="px-4 py-3">Pelanggan</th>
                <th className="px-4 py-3">Layanan</th>
                <th className="px-4 py-3">Metode</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.08]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-[var(--ink-muted)]">
                    Tidak ada riwayat pembayaran yang sesuai.
                  </td>
                </tr>
              ) : (
                filtered.map((tx) => (
                  <tr key={tx.id} className="hover:bg-white/[0.04] transition-colors">
                    <td className="px-4 py-3 font-mono-num text-xs font-semibold text-white whitespace-nowrap">{tx.receiptNo}</td>
                    <td className="px-4 py-3 text-xs text-[var(--ink-secondary)] whitespace-nowrap">
                      {formatDateId(tx.date)} · {formatTimeId(tx.createdAtIso)}
                    </td>
                    <td className="px-4 py-3 font-medium text-white">{tx.customerName}</td>
                    <td className="px-4 py-3 text-xs text-[var(--ink-secondary)] whitespace-nowrap">
                      {tx.orderType}
                      {tx.tableNo ? ` · Meja ${tx.tableNo}` : ''}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-[var(--ink)]">{tx.paymentMethod}</td>
                    <td className="px-4 py-3 text-right font-mono-num font-bold text-white whitespace-nowrap">
                      <AnimatedNumber value={tx.total} formatter={formatRp} duration={600} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onShowReceipt(tx)}
                        className="inline-flex items-center gap-1.5 btn-glass rounded-lg px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/[0.12] cursor-pointer whitespace-nowrap"
                      >
                        <Receipt className="h-3.5 w-3.5" />
                        Struk
                      </button>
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
  );
}
