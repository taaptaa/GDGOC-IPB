import React, { useMemo, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Cloud, CloudOff, RotateCcw, ShoppingBag, Sparkles, Wifi, WifiOff } from 'lucide-react';
import { buildSeedMenus } from '../lib/demoData';
import { formatRp } from '../lib/format';
import type { NaturalPosParseResult } from '../lib/posNaturalParser';
import type { PosPaymentMethod } from '../types';
import {
  MagneticButton,
  MaskReveal,
  ScrollReveal,
  SpotlightCard,
  TiltButton,
} from './MotionPrimitives';
import { speakIndonesian, VoicePosBar } from './VoicePosBar';

interface SandboxCartRow {
  menuId: string;
  name: string;
  price: number;
  qty: number;
}

interface SandboxReceipt {
  id: string;
  total: number;
  method: PosPaymentMethod;
  synced: boolean;
  time: string;
}

export function VoicePosSandbox({ onSignIn }: { onSignIn: () => void }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const demoMenus = useMemo(() => buildSeedMenus(), []);
  const menuById = useMemo(() => new Map(demoMenus.map((m) => [m.id, m])), [demoMenus]);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const leftY = useTransform(scrollYProgress, [0, 1], [22, -18]);
  const rightY = useTransform(scrollYProgress, [0, 1], [42, -26]);

  const [cart, setCart] = useState<SandboxCartRow[]>([]);
  const [cashReceived, setCashReceived] = useState<number>(0);
  const [payMethod, setPayMethod] = useState<PosPaymentMethod>('Tunai');
  const [simulatedOnline, setSimulatedOnline] = useState(true);
  const [receipts, setReceipts] = useState<SandboxReceipt[]>([]);

  const total = useMemo(() => cart.reduce((sum, item) => sum + item.price * item.qty, 0), [cart]);
  const isUnderpaid = payMethod === 'Tunai' && cashReceived > 0 && cashReceived < total;
  const changeAmount = payMethod === 'Tunai' && cashReceived >= total ? cashReceived - total : 0;

  const handleApplyParsed = (result: NaturalPosParseResult) => {
    setCart((prev) => {
      const next = [...prev];
      for (const action of result.actions) {
        const menu = menuById.get(action.menuId);
        if (!menu) continue;
        const idx = next.findIndex((r) => r.menuId === action.menuId);
        if (action.op === 'add') {
          if (idx >= 0) next[idx] = { ...next[idx], qty: next[idx].qty + action.qty };
          else next.push({ menuId: menu.id, name: menu.name, price: menu.price, qty: action.qty });
        } else if (action.op === 'remove') {
          if (idx >= 0) {
            const left = next[idx].qty - action.qty;
            if (left <= 0) next.splice(idx, 1);
            else next[idx] = { ...next[idx], qty: left };
          }
        } else if (action.op === 'clear_item' && idx >= 0) {
          next.splice(idx, 1);
        }
      }
      return next;
    });
    if (result.paymentMethod) setPayMethod(result.paymentMethod);
    if (result.cashReceived) setCashReceived(result.cashReceived);
  };

  const handleToggleNetwork = () => {
    setSimulatedOnline((prev) => {
      const next = !prev;
      if (next) {
        setReceipts((rows) => rows.map((r) => ({ ...r, synced: true })));
      }
      return next;
    });
  };

  const handleRecordDemoSale = () => {
    if (cart.length === 0 || isUnderpaid) return;
    const now = new Date();
    const row: SandboxReceipt = {
      id: `DEMO-${String(now.getTime()).slice(-4)}`,
      total,
      method: payMethod,
      synced: simulatedOnline,
      time: now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    };
    setReceipts((prev) => [row, ...prev].slice(0, 4));
    setCart([]);
    setCashReceived(0);
  };

  return (
    <section
      id="sandbox"
      ref={sectionRef}
      className="relative overflow-hidden px-5 py-20 sm:px-8 sm:py-24"
      style={{
        background: 'linear-gradient(180deg, #141622 0%, #0E101A 55%, #141622 100%)',
      }}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <MaskReveal duration={0.7}>
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#9AA6C0]">
                <Sparkles className="h-3.5 w-3.5" />
                Coba Langsung Tanpa Login
              </p>
              <h2 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
                Sandbox Kasir Suara &amp; Mode Offline-First
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm text-[#A9B5CC]">
                Uji pencatatan pesanan bahasa sehari-hari, koreksi pembatalan, validasi nominal kurang bayar, hingga antrean transaksi saat sinyal terputus.
              </p>
            </div>
          </MaskReveal>

          <MagneticButton
            magneticStrength={7}
            onClick={handleToggleNetwork}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold cursor-pointer transition-colors ${
              simulatedOnline
                ? 'border-[#34D399]/40 bg-[#34D399]/12 text-[#34D399]'
                : 'border-[#FBBF24]/45 bg-[#FBBF24]/15 text-[#FBBF24]'
            }`}
          >
            {simulatedOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            Simulasi Sinyal: {simulatedOnline ? 'Online (Cloud)' : 'Offline (Lokal HP)'}
          </MagneticButton>
        </div>

        <div className="grid gap-5 lg:grid-cols-[1.25fr_0.95fr] items-start">
          <motion.div style={{ y: leftY }} className="space-y-4 will-change-transform">
            <ScrollReveal delay={0.08} className="space-y-4">
            <VoicePosBar
              menus={demoMenus}
              preferLocalOnly={!simulatedOnline}
              onApplyParsed={handleApplyParsed}
              onSpeakTotal={() => {
                if (total <= 0) {
                  speakIndonesian('Keranjang masih kosong. Silakan ucapkan pesanan.');
                  return;
                }
                const msg = isUnderpaid
                  ? `Total ${total} rupiah, uang diterima ${cashReceived} rupiah, masih kurang ${total - cashReceived} rupiah.`
                  : `Total belanja ${total} rupiah.${changeAmount > 0 ? ` Kembalian ${changeAmount} rupiah.` : ''}`;
                speakIndonesian(msg);
              }}
              examples={[
                'Kopi susu aren loro karo roti panggang siji, bayar gocap',
                'Americano 2, cokelat susu 1, bayar ceban',
                'Roti panggangnya nggak jadi, ganti QRIS',
              ]}
            />

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {demoMenus.map((m) => (
                <TiltButton
                  key={m.id}
                  maxTilt={6.5}
                  onClick={() =>
                    handleApplyParsed({
                      source: 'RULE_FALLBACK',
                      rawUtterance: m.name,
                      actions: [{ op: 'add', menuId: m.id, menuName: m.name, qty: 1 }],
                      unrecognizedPhrases: [],
                      summary: `+1 ${m.name}`,
                    })
                  }
                  className="surface p-3 text-left hover:border-white/28 transition-colors cursor-pointer"
                >
                  <p className="truncate text-xs font-bold text-white">{m.name}</p>
                  <p className="mt-1 font-mono-num text-xs text-[#9AA6C0]">{formatRp(m.price)}</p>
                </TiltButton>
              ))}
            </div>
            </ScrollReveal>
          </motion.div>

          <motion.div style={{ y: rightY }} className="will-change-transform">
          <ScrollReveal delay={0.14}>
          <SpotlightCard className="surface p-5 space-y-4 border border-white/15">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-4 w-4 text-[#EEF3FA]" />
                <h3 className="text-sm font-bold text-white">Struk Real-Time</h3>
              </div>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCart([]);
                    setCashReceived(0);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] text-[#9AA6C0] hover:text-white cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              )}
            </div>

            {cart.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--ink-muted)]">
                Klik salah satu contoh kalimat di sebelah kiri atau ketik pesanan Anda.
              </p>
            ) : (
              <div className="space-y-2">
                {cart.map((row) => (
                  <div key={row.menuId} className="flex items-center justify-between text-xs">
                    <span className="text-white">
                      {row.qty}× {row.name}
                    </span>
                    <span className="font-mono-num font-semibold text-[#CBD5E7]">
                      {formatRp(row.price * row.qty)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="border-t border-white/10 pt-3 space-y-1.5 text-xs">
              <div className="flex justify-between font-bold text-white text-sm">
                <span>Total ({payMethod})</span>
                <span className="font-mono-num">{formatRp(total)}</span>
              </div>
              {payMethod === 'Tunai' && cashReceived > 0 && (
                <div className="flex justify-between text-[#CBD5E7]">
                  <span>Uang Diterima</span>
                  <span className="font-mono-num">{formatRp(cashReceived)}</span>
                </div>
              )}
              {isUnderpaid && (
                <p className="rounded-lg border border-[#FB7185]/40 bg-[#FB7185]/12 px-2.5 py-1.5 text-[11px] font-semibold text-[#FB7185]">
                  Pembayaran kurang {formatRp(total - cashReceived)} — transaksi ditahan otomatis (zero hallucination).
                </p>
              )}
              {!isUnderpaid && changeAmount > 0 && (
                <div className="flex justify-between font-semibold text-[#34D399]">
                  <span>Kembalian</span>
                  <span className="font-mono-num">{formatRp(changeAmount)}</span>
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <MagneticButton
                magneticStrength={7}
                disabled={cart.length === 0 || isUnderpaid}
                onClick={handleRecordDemoSale}
                className="btn-coral flex-1 rounded-xl py-2.5 text-xs font-bold cursor-pointer disabled:opacity-45"
              >
                Simpan Transaksi Demo
              </MagneticButton>
              <MagneticButton
                magneticStrength={6}
                onClick={onSignIn}
                className="btn-glass rounded-xl px-3.5 py-2.5 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
              >
                Masuk Penuh
              </MagneticButton>
            </div>

            {receipts.length > 0 && (
              <div className="border-t border-white/10 pt-3 space-y-1.5">
                <p className="text-[11px] font-semibold text-[#9AA6C0]">Antrean Struk Demo:</p>
                {receipts.map((r) => (
                  <div key={r.id} className="flex items-center justify-between rounded-lg bg-white/[0.04] px-2.5 py-1.5 text-[11px]">
                    <span className="font-mono-num text-white">
                      {r.id} · {formatRp(r.total)}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        r.synced ? 'text-[#34D399]' : 'text-[#FBBF24]'
                      }`}
                    >
                      {r.synced ? <Cloud className="h-3 w-3" /> : <CloudOff className="h-3 w-3" />}
                      {r.synced ? 'Di Cloud' : 'Antrean HP'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </SpotlightCard>
          </ScrollReveal>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
