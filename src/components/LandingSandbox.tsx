import React, { useMemo, useState } from 'react';
import { ArrowRight, Minus, Plus, RotateCcw, Sparkles } from 'lucide-react';
import { ROLE_ORDER, type RoleId } from '../types';
import { buildSeedIngredients, buildSeedMenus } from '../lib/demoData';
import { formatNumber, formatRp } from '../lib/format';
import { parseNaturalOrderLocal } from '../lib/naturalOrderParser';
import { useLanguage } from '../lib/i18n';
import { MaskReveal, ScrollReveal, SpotlightCard, SpringButton, TiltButton } from './MotionPrimitives';

export function LandingSandbox({ onEnterDemo }: { onEnterDemo: (role?: RoleId) => void }) {
  const { t, roleText } = useLanguage();
  const baseIngredients = useMemo(() => buildSeedIngredients(), []);
  const menus = useMemo(() => buildSeedMenus().slice(0, 4), []);
  const [cart, setCart] = useState<Record<string, number>>({ 'kopi-susu-aren': 1 });
  const [slangText, setSlangText] = useState('');
  const [feedback, setFeedback] = useState('');

  const addMenu = (id: string, delta = 1) => {
    setCart((prev) => {
      const nextQty = Math.max(0, (prev[id] || 0) + delta);
      if (nextQty === 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: nextQty };
    });
  };

  const total = useMemo(
    () => menus.reduce((sum, m) => sum + (cart[m.id] || 0) * m.price, 0),
    [menus, cart]
  );

  const milkUsedMl = useMemo(() => {
    let ml = 0;
    for (const m of menus) {
      const qty = cart[m.id] || 0;
      const milk = m.recipe.find((r) => r.ingredientId === 'susu');
      if (milk && qty > 0) ml += milk.qty * qty;
    }
    return ml;
  }, [menus, cart]);

  const baseMilk = baseIngredients.find((i) => i.id === 'susu');
  const remainingMilkL = Math.max(0, (baseMilk?.stock ?? 3.5) - milkUsedMl / 1000);

  const runSlangParse = (raw?: string) => {
    const query = (raw ?? slangText).trim();
    if (!query) return;
    const parsed = parseNaturalOrderLocal(query, menus);
    if (parsed.items.length === 0) {
      setFeedback(
        t(
          'Menu belum dikenali. Coba ketik "kopsus aren loro" atau "coklat siji".',
          'Item not recognized yet. Try "kopsus aren 2" or "coklat 1".'
        )
      );
      return;
    }
    setCart((prev) => {
      const next = { ...prev };
      for (const it of parsed.items) {
        next[it.menuId] = (next[it.menuId] || 0) + it.qty;
      }
      return next;
    });
    setFeedback(t(`Ditambahkan otomatis: ${parsed.summary}`, `Added automatically: ${parsed.summary}`));
    setSlangText('');
  };

  return (
    <section
      id="sandbox"
      className="relative px-5 py-20 sm:px-8 sm:py-24 bg-gradient-to-b from-[#E8EEF7] to-[#F3F6FB] dark:from-[#141622] dark:to-[#191B28]"
    >
      <div className="mx-auto max-w-6xl space-y-8">
        <div className="text-center max-w-2xl mx-auto">
          <MaskReveal duration={0.6}>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-600 dark:text-[#CBD5E1]">
              {t('Coba Langsung Tanpa Masuk', 'Try Live Without Login')}
            </p>
          </MaskReveal>
          <MaskReveal duration={0.75} delay={0.08}>
            <h2 className="mt-3 font-display text-2xl font-extrabold text-slate-900 dark:text-white sm:text-4xl">
              {t('Uji cara kerja Laris sekarang', 'See how Laris works right now')}
            </h2>
          </MaskReveal>
          <MaskReveal duration={0.65} delay={0.16}>
            <p className="mt-2 text-sm text-slate-600 dark:text-[#BAC4D8]">
              {t(
                'Pilih menu atau ketik pesanan dengan bahasa santai — lihat sisa bahan & total belanja langsung berubah tanpa daftar akun.',
                'Tap menu items or type a casual order — watch recipe stock and order total update live with no sign-up.'
              )}
            </p>
          </MaskReveal>
        </div>

        <ScrollReveal>
          <SpotlightCard className="surface p-5 sm:p-7 grid gap-6 lg:grid-cols-[1.25fr_0.75fr] items-start">
            <div className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runSlangParse();
                }}
                className="flex flex-wrap sm:flex-nowrap gap-2"
              >
                <div className="relative flex-1 min-w-[200px]">
                  <Sparkles className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500 dark:text-[#CBD5E7]" />
                  <input
                    value={slangText}
                    onChange={(e) => setSlangText(e.target.value)}
                    placeholder={t(
                      'Ketik santai: "kopsus aren loro" atau "coklat siji"',
                      'Type casually: "kopsus aren 2" or "coklat 1"'
                    )}
                    className="glass-input w-full rounded-xl pl-9 pr-3 py-2.5 text-xs outline-none"
                  />
                </div>
                <SpringButton
                  type="submit"
                  className="btn-coral rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  {t('Coba Baca Pesanan', 'Read Order')}
                </SpringButton>
                <button
                  type="button"
                  onClick={() => {
                    setCart({});
                    setFeedback('');
                  }}
                  title={t('Kosongkan simulasi', 'Reset preview')}
                  className="btn-glass rounded-xl p-2.5 text-slate-900 dark:text-white cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </form>

              <div className="flex flex-wrap gap-1.5">
                {['kopsus aren loro less ice', 'amano 1 + coklat siji', 'latte 2'].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => runSlangParse(chip)}
                    className="rounded-lg border border-slate-900/12 bg-slate-900/[0.04] px-2.5 py-1 text-[11px] text-slate-700 hover:bg-slate-900/[0.09] hover:text-slate-900 dark:border-white/12 dark:bg-white/[0.04] dark:text-[#BAC4D8] dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
                  >
                    + “{chip}”
                  </button>
                ))}
              </div>

              {feedback && (
                <p className="rounded-xl border border-emerald-600/30 bg-emerald-500/10 text-emerald-800 dark:border-[#34D399]/30 dark:bg-[#34D399]/10 px-3 py-2 text-xs dark:text-[#D1FAE5]">
                  {feedback}
                </p>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                {menus.map((m) => {
                  const qty = cart[m.id] || 0;
                  return (
                    <TiltButton
                      key={m.id}
                      type="button"
                      maxTilt={3.5}
                      onClick={() => addMenu(m.id, 1)}
                      className={`flex items-center justify-between gap-3 rounded-2xl border p-3 text-left transition-colors cursor-pointer ${
                        qty > 0
                          ? 'border-slate-900/35 bg-slate-900/[0.06] dark:border-[#EEF3FA]/45 dark:bg-white/12'
                          : 'border-slate-900/10 bg-white/75 hover:border-slate-900/24 dark:border-white/12 dark:bg-white/[0.04] dark:hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={m.image}
                          alt={m.name}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="h-12 w-12 rounded-xl object-cover shrink-0 border border-slate-900/10 dark:border-white/10"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-900 dark:text-white">{m.name}</p>
                          <p className="font-mono-num text-[11px] text-slate-600 dark:text-[#BAC4D8]">{formatRp(m.price)}</p>
                        </div>
                      </div>
                      {qty > 0 && (
                        <span className="rounded-full bg-slate-900 text-white dark:bg-[#EEF3FA] px-2 py-0.5 font-mono-num text-[11px] font-extrabold dark:text-[#141622] shrink-0">
                          {qty}×
                        </span>
                      )}
                    </TiltButton>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-900/12 bg-white/85 dark:border-white/12 dark:bg-[#0F111A]/75 p-4 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-900/10 dark:border-white/10 pb-2.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {t('Simulasi Kasir & Stok', 'Live Cashier & Stock')}
                </h3>
                <span className="font-mono-num text-xs text-emerald-700 dark:text-[#34D399]">
                  {t('Langsung', 'Live')}
                </span>
              </div>

              <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                {menus.filter((m) => (cart[m.id] || 0) > 0).length === 0 ? (
                  <p className="py-4 text-center text-xs text-[var(--ink-muted)]">
                    {t('Belum ada menu dipilih.', 'No items selected yet.')}
                  </p>
                ) : (
                  menus
                    .filter((m) => (cart[m.id] || 0) > 0)
                    .map((m) => (
                      <div key={m.id} className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate text-slate-800 dark:text-[#E2E8F4]">{m.name}</span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => addMenu(m.id, -1)}
                            className="rounded-md bg-slate-900/10 p-1 text-slate-900 hover:bg-slate-900/20 dark:bg-white/10 dark:text-white dark:hover:bg-white/20 cursor-pointer"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-5 text-center font-mono-num font-bold text-slate-900 dark:text-white">
                            {cart[m.id]}
                          </span>
                          <button
                            type="button"
                            onClick={() => addMenu(m.id, 1)}
                            className="rounded-md bg-slate-900/10 p-1 text-slate-900 hover:bg-slate-900/20 dark:bg-white/10 dark:text-white dark:hover:bg-white/20 cursor-pointer"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))
                )}
              </div>

              <div className="rounded-xl border border-slate-900/10 bg-slate-900/[0.04] dark:border-white/10 dark:bg-white/[0.04] p-3 text-xs space-y-1">
                <div className="flex justify-between text-[var(--ink-secondary)]">
                  <span>{t('Susu Terpakai', 'Fresh Milk Used')}</span>
                  <span className="font-mono-num font-semibold text-amber-700 dark:text-[#FBBF24]">−{milkUsedMl} ml</span>
                </div>
                <div className="flex justify-between text-[var(--ink-secondary)]">
                  <span>{t('Perkiraan Sisa Susu', 'Estimated Milk Left')}</span>
                  <span className={`font-mono-num font-bold ${remainingMilkL < 2 ? 'text-rose-700 dark:text-[#FB7185]' : 'text-emerald-700 dark:text-[#34D399]'}`}>
                    {formatNumber(remainingMilkL, 2)} L
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-900/10 dark:border-white/10 pt-3">
                <span className="text-xs font-semibold text-[var(--ink-secondary)]">
                  {t('Total Pesanan', 'Order Total')}
                </span>
                <span className="font-mono-num text-lg font-extrabold text-slate-900 dark:text-white">{formatRp(total)}</span>
              </div>

              <div className="space-y-2 pt-1">
                <SpringButton
                  onClick={() => onEnterDemo('owner')}
                  className="btn-coral w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer"
                >
                  {t('Buka Mode Demo Lengkap', 'Open Full Demo Mode')}
                  <ArrowRight className="h-3.5 w-3.5" />
                </SpringButton>
                <div className="grid grid-cols-4 gap-1.5">
                  {ROLE_ORDER.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => onEnterDemo(r)}
                      className="btn-glass rounded-lg px-2 py-1.5 text-[10px] font-bold text-slate-700 hover:text-slate-900 dark:text-[#CBD5E7] dark:hover:text-white cursor-pointer truncate"
                    >
                      {roleText(r).shortLabel}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </SpotlightCard>
        </ScrollReveal>
      </div>
    </section>
  );
}
