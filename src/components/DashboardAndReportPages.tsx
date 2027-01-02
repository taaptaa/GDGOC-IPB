import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Compass,
  Copy,
  Database,
  Download,
  Globe,
  Lock,
  Monitor,
  Moon,
  RotateCcw,
  ShoppingBag,
  Sun,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ROLES,
  type ActivityLog,
  type Campaign,
  type GraphicAsset,
  type Ingredient,
  type MenuItem,
  type PageId,
  type PurchaseSuggestion,
  type ToastFn,
  type Transaction,
  type UserProfile,
  type Workspace,
  type WorkspaceMember,
} from '../types';
import {
  addDays,
  allocateDiscountProportionally,
  copyText,
  daysBetweenInclusive,
  downloadCsv,
  estimateDaysLeft,
  formatCompactRp,
  formatDateId,
  formatNumber,
  formatRp,
  formatTimeId,
  getIngredientStatus,
  toDateStr,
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
import { ActionCardsBar } from './ActionCardsBar';
import { buildPromoActionCards, type PromoActionCard } from '../lib/promoSignals';
import { LayeredSvgStudio } from './LayeredSvgStudio';
import {
  formatCompactRpByLang,
  formatDateByLang,
  formatTimeByLang,
  labelActivityCategory,
  labelStockStatus,
  labelUnit,
  useLanguage,
  type Language,
} from '../lib/i18n';
import { useTheme, type ThemeMode } from '../lib/theme';

export function RingkasanPage({
  workspace,
  ingredients,
  menus,
  transactions,
  suggestions,
  campaigns,
  activities,
  graphicAssets,
  userUid,
  onSaveAsset,
  onDeleteAsset,
  onNavigate,
  onOpenDemoGuide,
  onSeedDemo,
  seeding,
  onToast,
}: {
  workspace: Workspace | null;
  ingredients: Ingredient[];
  menus: MenuItem[];
  transactions: Transaction[];
  suggestions: PurchaseSuggestion[];
  campaigns: Campaign[];
  activities: ActivityLog[];
  graphicAssets: GraphicAsset[];
  userUid: string;
  onSaveAsset: (asset: GraphicAsset) => Promise<void>;
  onDeleteAsset: (assetId: string) => Promise<void>;
  onNavigate: (page: PageId) => void;
  onOpenDemoGuide?: () => void;
  onSeedDemo: () => Promise<void>;
  seeding: boolean;
  onToast: ToastFn;
}) {
  const { lang, t } = useLanguage();
  const [studioActionCard, setStudioActionCard] = useState<PromoActionCard | null>(null);
  const businessName = workspace?.businessName || 'Dapur Nusantara';
  const promoCards = useMemo(
    () => buildPromoActionCards(ingredients, menus, transactions, businessName, lang),
    [ingredients, menus, transactions, businessName, lang]
  );
  const today = toDateStr();
  const todayTx = useMemo(() => transactions.filter((t) => t.date === today), [transactions, today]);
  const todayOmzet = todayTx.reduce((s, t) => s + t.total, 0);
  const todayCogs = todayTx.reduce((s, t) => s + (t.totalCogs || 0), 0);
  const todayGrossProfit = todayOmzet - todayCogs;
  const todayPortions = todayTx.reduce((s, t) => s + t.items.reduce((a, it) => a + it.qty, 0), 0);
  const avgBasket = todayTx.length > 0 ? todayOmzet / todayTx.length : 0;

  const urgentIngredients = useMemo(
    () => ingredients.filter((i) => getIngredientStatus(i) !== 'Aman'),
    [ingredients]
  );
  const pendingSuggestions = suggestions.filter((s) => s.status === 'Menunggu');
  const pendingCampaigns = campaigns.filter((c) => c.status === 'Menunggu');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <MaskReveal trigger="mount" duration={0.6}>
          <div>
            <p className="text-xs font-semibold text-[var(--accent)]">
              {t('Ringkasan Hari Ini', 'Today at a Glance')}
            </p>
            <h1 className="mt-0.5 text-2xl font-extrabold text-[var(--ink)] sm:text-3xl">
              {workspace?.businessName || t('Ruang Usaha', 'Business Space')}
            </h1>
          </div>
        </MaskReveal>
        <div className="flex flex-wrap gap-2">
          {onOpenDemoGuide && (
            <SpringButton
              onClick={onOpenDemoGuide}
              className="inline-flex items-center gap-1.5 btn-glass rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 dark:text-[#EEF3FA] hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.12] cursor-pointer whitespace-nowrap"
            >
              <Compass className="h-4 w-4 text-amber-600 dark:text-[#FBBF24]" />
              {t('Alur Demo 1 Menit', '1-Min Demo Flow')}
            </SpringButton>
          )}
          {!workspace?.demoSeeded && ingredients.length === 0 && (
            <SpringButton
              disabled={seeding}
              onClick={onSeedDemo}
              className="inline-flex items-center gap-2 btn-glass rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-900 dark:text-white hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.12] cursor-pointer whitespace-nowrap"
            >
              <Database className="h-4 w-4 text-slate-600 dark:text-[#CBD5E7]" />
              {seeding ? t('Memuat data…', 'Loading data…') : t('Muat Data Contoh', 'Load Sample Data')}
            </SpringButton>
          )}
          <SpringButton
            onClick={() => onNavigate('kasir')}
            className="btn-coral inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold cursor-pointer whitespace-nowrap"
          >
            <ShoppingBag className="h-4 w-4" />
            {t('Buka Kasir', 'Open Cashier')}
          </SpringButton>
        </div>
      </div>

      {/* Onboarding prompt if brand new */}
      {!workspace?.demoSeeded && ingredients.length === 0 && (
        <div className="rounded-2xl border border-slate-900/12 dark:border-[#9AA6C0]/30 bg-gradient-to-r from-slate-100/90 to-white/90 dark:from-[#4F5F76]/28 dark:to-[#1C1C28]/70 backdrop-blur-md p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {t('Ruang usaha siap diisi', 'Your business space is ready')}
            </h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              {t('Klik ', 'Click ')}
              <strong className="text-slate-900 dark:text-white">{t('Muat Data Contoh', 'Load Sample Data')}</strong>
              {t(
                ' untuk langsung mencoba 6 menu berfoto, bahan baku, faktur SAK EMKM, kampanye promo, dan riwayat penjualan 14 hari.',
                ' to try 6 photo menus, ingredients, SAK EMKM invoices, promo campaigns, and 14 days of sales right away.'
              )}
            </p>
          </div>
          <SpringButton
            disabled={seeding}
            onClick={onSeedDemo}
            className="btn-coral rounded-xl px-5 py-2.5 text-sm font-bold cursor-pointer whitespace-nowrap"
          >
            {seeding ? t('Memuat…', 'Loading…') : t('Muat sekarang', 'Load now')}
          </SpringButton>
        </div>
      )}

      {/* 4 KPI */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: t('Omzet hari ini', "Today's revenue"),
            value: todayOmzet,
            fmt: formatRp,
            sub: (
              <>
                <AnimatedNumber value={todayPortions} formatter={(n) => `${Math.round(n)}`} duration={620} />{' '}
                {t('porsi · Laba kotor', 'items · Gross profit')}{' '}
                <AnimatedNumber value={todayGrossProfit} formatter={formatRp} duration={720} />
              </>
            ),
          },
          {
            label: t('Transaksi hari ini', "Today's orders"),
            value: todayTx.length,
            fmt: (n: number) => `${Math.round(n)}`,
            sub: (
              <>
                {t('Rata-rata belanja', 'Avg. order')}{' '}
                <AnimatedNumber value={avgBasket} formatter={formatRp} duration={700} />
              </>
            ),
          },
          {
            label: t('Stok perlu dicek', 'Stock to check'),
            value: urgentIngredients.length,
            fmt: (n: number) => `${Math.round(n)} ${t('bahan', 'items')}`,
            sub: (
              <>
                <AnimatedNumber value={pendingSuggestions.length} formatter={(n) => `${Math.round(n)}`} duration={600} />{' '}
                {t('saran beli menunggu', 'restock drafts waiting')}
              </>
            ),
            highlight: urgentIngredients.length > 0 ? 'text-[var(--warn)]' : '',
          },
          {
            label: t('Promo menunggu', 'Pending promos'),
            value: pendingCampaigns.length,
            fmt: (n: number) => `${Math.round(n)}`,
            sub: t('Siap dicek & dibuat poster', 'Ready to review & design'),
          },
        ].map((k, idx) => (
          <MaskReveal key={k.label} trigger="mount" delay={idx * 0.06} duration={0.58}>
            <TiltCard maxTilt={4.5} className="surface p-5 h-full">
              <p className="text-xs font-medium text-[var(--ink-muted)]">{k.label}</p>
              <p className={`mt-2 font-mono-num text-2xl font-extrabold text-[var(--ink)] ${k.highlight || ''}`}>
                <AnimatedNumber value={k.value} formatter={k.fmt} />
              </p>
              <p className="mt-1.5 text-xs text-[var(--ink-secondary)]">{k.sub}</p>
            </TiltCard>
          </MaskReveal>
        ))}
      </div>

      {/* ActionCards -> 1-click Poster Studio */}
      <ActionCardsBar
        cards={promoCards}
        onOpenStudio={(card) => setStudioActionCard(card)}
      />

      {/* Lower Split */}
      <ScrollReveal className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
        <SpotlightCard className="surface p-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
            <h2 className="text-base font-bold text-[var(--ink)]">
              {t('Stok & belanja prioritas', 'Priority stock & purchasing')}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('saran-beli')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
            >
              {t('Lihat semua', 'View all')}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {urgentIngredients.length === 0 && pendingSuggestions.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--ink-muted)]">
              {t('Semua stok bahan masih aman.', 'All ingredients are at safe stock levels.')}
            </p>
          ) : (
            <div className="mt-3 divide-y divide-[var(--border)]">
              {urgentIngredients.map((ing) => {
                const st = getIngredientStatus(ing);
                const days = estimateDaysLeft(ing);
                return (
                  <div key={ing.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-[var(--ink)] truncate">{ing.name}</p>
                      <p className="text-xs text-[var(--ink-muted)]">
                        {t('Sisa', 'Left')}{' '}
                        <AnimatedNumber value={ing.stock} formatter={(n) => formatNumber(n)} duration={600} />{' '}
                        {labelUnit(ing.unit, lang)} · {t('perkiraan habis', 'est. out in')}{' '}
                        <AnimatedNumber value={days} formatter={(n) => formatNumber(n, 1)} duration={600} />{' '}
                        {t('hari', 'days')}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <StatusText tone={st === 'Kritis' ? 'danger' : 'warn'} label={labelStockStatus(st, lang)} />
                      <button
                        type="button"
                        onClick={() => onNavigate('saran-beli')}
                        className="btn-glass inline-flex items-center justify-center rounded-lg px-3 py-1.5 min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 text-xs font-semibold text-slate-900 dark:text-white hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.12] cursor-pointer"
                      >
                        {t('Cek', 'Check')}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </SpotlightCard>

        <SpotlightCard className="surface p-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
            <h2 className="text-base font-bold text-[var(--ink)]">
              {t('Aktivitas terbaru', 'Recent activity')}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('aktivitas')}
              className="text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
            >
              {t('Lihat semua', 'View all')}
            </button>
          </div>
          {activities.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--ink-muted)]">
              {t('Belum ada aktivitas tercatat.', 'No activity recorded yet.')}
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {activities.slice(0, 6).map((act) => (
                <div key={act.id} className="text-xs border-b border-[var(--border)] pb-2.5 last:border-b-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--ink)] truncate">{act.title}</span>
                    <span className="text-[11px] text-[var(--ink-muted)] shrink-0">
                      {formatTimeByLang(act.createdAtIso, lang)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[var(--ink-secondary)] line-clamp-2">{act.detail}</p>
                </div>
              ))}
            </div>
          )}
        </SpotlightCard>
      </ScrollReveal>

      {studioActionCard && (
        <LayeredSvgStudio
          open={Boolean(studioActionCard)}
          onClose={() => setStudioActionCard(null)}
          targetType="campaign"
          targetId={studioActionCard.id}
          targetTitle={studioActionCard.targetMenuName}
          defaultSubtitle={studioActionCard.posterSubtitle}
          defaultPriceText={studioActionCard.posterPriceText}
          defaultBadgeText={studioActionCard.badge}
          defaultCaption={studioActionCard.caption}
          businessName={businessName}
          userUid={userUid}
          savedAssets={graphicAssets}
          onSaveAsset={onSaveAsset}
          onDeleteAsset={onDeleteAsset}
          onNavigateToMarketing={() => onNavigate('pemasaran')}
          onToast={onToast}
        />
      )}
    </div>
  );
}

export function LaporanPage({
  transactions,
  menus,
  onToast,
}: {
  transactions: Transaction[];
  menus: MenuItem[];
  onToast: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}) {
  const { lang, t } = useLanguage();
  const { isDark } = useTheme();
  const today = toDateStr();
  const [rangePreset, setRangePreset] = useState<'7' | '14' | '30' | 'custom'>('14');
  const [startDate, setStartDate] = useState(addDays(today, -13));
  const [endDate, setEndDate] = useState(today);

  const applyPreset = (p: '7' | '14' | '30') => {
    setRangePreset(p);
    setEndDate(today);
    setStartDate(addDays(today, -(Number(p) - 1)));
  };

  const analysis = useMemo(() => {
    const len = daysBetweenInclusive(startDate, endDate);
    const prevEnd = addDays(startDate, -1);
    const prevStart = addDays(prevEnd, -(len - 1));

    const curTx = transactions.filter((t) => t.date >= startDate && t.date <= endDate);
    const prevTx = transactions.filter((t) => t.date >= prevStart && t.date <= prevEnd);

    const curRevenue = curTx.reduce((s, t) => s + t.total, 0);
    const curCogs = curTx.reduce((s, t) => s + (t.totalCogs || 0), 0);
    const curGrossProfit = curRevenue - curCogs;
    const prevRevenue = prevTx.reduce((s, t) => s + t.total, 0);

    // Daily chart series
    const dailyMap = new Map<string, { date: string; label: string; revenue: number; customers: number }>();
    for (let i = 0; i < len; i++) {
      const d = addDays(startDate, i);
      dailyMap.set(d, {
        date: d,
        label: d.slice(8, 10) + '/' + d.slice(5, 7),
        revenue: 0,
        customers: 0,
      });
    }
    for (const tx of curTx) {
      const slot = dailyMap.get(tx.date);
      if (slot) {
        slot.revenue += tx.total;
        slot.customers += 1;
      }
    }

    // Proportional discount allocation per menu
    const menuStats = new Map<
      string,
      { id: string; name: string; curQty: number; prevQty: number; netRevenue: number; cogs: number }
    >();
    for (const m of menus) {
      menuStats.set(m.id, { id: m.id, name: m.name, curQty: 0, prevQty: 0, netRevenue: 0, cogs: 0 });
    }
    for (const tx of curTx) {
      for (const line of allocateDiscountProportionally(tx)) {
        const cur = menuStats.get(line.menuId) || {
          id: line.menuId,
          name: line.name,
          curQty: 0,
          prevQty: 0,
          netRevenue: 0,
          cogs: 0,
        };
        cur.curQty += line.qty;
        cur.netRevenue += line.netRevenue;
        cur.cogs += line.cogs;
        menuStats.set(line.menuId, cur);
      }
    }
    for (const tx of prevTx) {
      for (const it of tx.items) {
        const cur = menuStats.get(it.menuId) || {
          id: it.menuId,
          name: it.name,
          curQty: 0,
          prevQty: 0,
          netRevenue: 0,
          cogs: 0,
        };
        cur.prevQty += it.qty;
        menuStats.set(it.menuId, cur);
      }
    }

    const rows = Array.from(menuStats.values())
      .map((r) => ({
        ...r,
        diff: r.curQty - r.prevQty,
        sharePct: curRevenue > 0 ? (r.netRevenue / curRevenue) * 100 : 0,
      }))
      .sort((a, b) => b.netRevenue - a.netRevenue);

    const gainer = [...rows].filter((r) => r.diff > 0).sort((a, b) => b.diff - a.diff)[0] || null;
    const loser = [...rows].filter((r) => r.diff < 0).sort((a, b) => a.diff - b.diff)[0] || null;

    return {
      len,
      prevStart,
      prevEnd,
      curTxCount: curTx.length,
      prevTxCount: prevTx.length,
      curRevenue,
      prevRevenue,
      curGrossProfit,
      daily: Array.from(dailyMap.values()),
      rows,
      gainer,
      loser,
    };
  }, [transactions, menus, startDate, endDate]);

  const handleExport = () => {
    downloadCsv(
      `laporan-laris-${startDate}-sd-${endDate}.csv`,
      lang === 'en'
        ? ['Menu', 'Sold', 'Previous', 'Change', 'Net Revenue', 'COGS (HPP)', 'Share (%)']
        : ['Menu', 'Porsi', 'Pembanding', 'Selisih', 'Omzet Bersih', 'HPP', 'Kontribusi (%)'],
      analysis.rows.map((r) => [
        r.name,
        r.curQty,
        r.prevQty,
        r.diff,
        Math.round(r.netRevenue),
        Math.round(r.cogs),
        r.sharePct.toFixed(1),
      ])
    );
    onToast(t('Laporan penjualan diekspor ke CSV.', 'Sales report exported to CSV.'), 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <MaskReveal trigger="mount" duration={0.6}>
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--ink)]">
              {t('Laporan penjualan', 'Sales report')}
            </h1>
            <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
              {t('Dibandingkan dengan periode sebelumnya', 'Compared to previous period')} ({formatDateByLang(analysis.prevStart, lang)} – {formatDateByLang(analysis.prevEnd, lang)}).
            </p>
          </div>
        </MaskReveal>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              setRangePreset('custom');
              setStartDate(e.target.value);
            }}
            className="glass-input rounded-xl px-3 py-2 text-xs font-medium outline-none"
          />
          <span className="text-xs text-[var(--ink-muted)]">{t('s.d.', 'to')}</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => {
              setRangePreset('custom');
              setEndDate(e.target.value);
            }}
            className="glass-input rounded-xl px-3 py-2 text-xs font-medium outline-none"
          />
          <SpringButton
            onClick={handleExport}
            className="btn-coral inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            {t('Unduh CSV', 'Export CSV')}
          </SpringButton>
        </div>
      </div>

      {/* 4 KPI */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MaskReveal trigger="mount" delay={0.02} duration={0.55}>
          <TiltCard maxTilt={4.5} className="surface p-5 h-full">
            <p className="text-xs font-medium text-[var(--ink-muted)]">
              {t('Omzet setelah diskon', 'Net revenue')}
            </p>
            <p className="mt-2 font-mono-num text-xl font-extrabold text-[var(--ink)]">
              <AnimatedNumber value={analysis.curRevenue} formatter={formatRp} />
            </p>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              {t('Periode lalu:', 'Previous:')} <AnimatedNumber value={analysis.prevRevenue} formatter={formatRp} duration={700} />
            </p>
          </TiltCard>
        </MaskReveal>
        <MaskReveal trigger="mount" delay={0.07} duration={0.55}>
          <TiltCard maxTilt={4.5} className="surface p-5 h-full">
            <p className="text-xs font-medium text-[var(--ink-muted)]">
              {t('Perkiraan laba kotor', 'Est. gross profit')}
            </p>
            <p className="mt-2 font-mono-num text-xl font-extrabold text-[var(--success)]">
              <AnimatedNumber value={analysis.curGrossProfit} formatter={formatRp} />
            </p>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Margin{' '}
              <AnimatedNumber
                value={analysis.curRevenue > 0 ? Math.round((analysis.curGrossProfit / analysis.curRevenue) * 100) : 0}
                formatter={(n) => `${Math.round(n)}%`}
                duration={650}
              />{' '}
              {t('dari omzet', 'of revenue')}
            </p>
          </TiltCard>
        </MaskReveal>
        <MaskReveal trigger="mount" delay={0.12} duration={0.55}>
          <TiltCard maxTilt={4.5} className="surface p-5 h-full">
            <p className="text-xs font-medium text-[var(--ink-muted)]">
              {t('Paling naik', 'Top growing')}
            </p>
            {analysis.gainer ? (
              <>
                <p className="mt-2 flex items-center gap-1.5 text-base font-extrabold text-[var(--ink)] truncate">
                  <TrendingUp className="h-4 w-4 text-[var(--success)] shrink-0" />
                  <span className="truncate">{analysis.gainer.name}</span>
                </p>
                <p className="mt-1 text-xs text-[var(--success)] font-semibold">
                  {analysis.gainer.prevQty === 0 ? (
                    <>
                      {t('Baru terjual', 'New sales')} (
                      <AnimatedNumber value={analysis.gainer.curQty} formatter={(n) => `${Math.round(n)}`} duration={580} /> {t('porsi', 'sold')})
                    </>
                  ) : (
                    <>
                      +<AnimatedNumber value={analysis.gainer.diff} formatter={(n) => `${Math.round(n)}`} duration={580} /> {t('porsi', 'sold')}
                    </>
                  )}
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm text-[var(--ink-muted)]">{t('Belum ada kenaikan', 'No increase yet')}</p>
            )}
          </TiltCard>
        </MaskReveal>
        <MaskReveal trigger="mount" delay={0.17} duration={0.55}>
          <TiltCard maxTilt={4.5} className="surface p-5 h-full">
            <p className="text-xs font-medium text-[var(--ink-muted)]">
              {t('Paling turun', 'Biggest drop')}
            </p>
            {analysis.loser ? (
              <>
                <p className="mt-2 flex items-center gap-1.5 text-base font-extrabold text-[var(--ink)] truncate">
                  <TrendingDown className="h-4 w-4 text-[var(--danger)] shrink-0" />
                  <span className="truncate">{analysis.loser.name}</span>
                </p>
                <p className="mt-1 text-xs text-[var(--danger)] font-semibold">
                  <AnimatedNumber value={analysis.loser.diff} formatter={(n) => `${Math.round(n)}`} duration={580} /> {t('porsi', 'sold')}
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                {t('Tidak ada penurunan penjualan', 'No sales drop')}
              </p>
            )}
          </TiltCard>
        </MaskReveal>
      </div>

      {/* Dual Axis Chart */}
      <ScrollReveal>
        <SpotlightCard className="surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t('Grafik pendapatan & jumlah pelanggan', 'Revenue & customer trend')}
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                {t(
                  'Batang = Pendapatan (Rp) · Garis = Jumlah pelanggan',
                  'Bars = Revenue (Rp) · Line = Orders'
                )}
              </p>
            </div>
            <SegmentedTabs
              layoutId="laporan-preset-tab"
              value={rangePreset === 'custom' ? '14' : rangePreset}
              onChange={(v) => applyPreset(v as '7' | '14' | '30')}
              options={[
                { value: '7', label: t('7 hari', '7 days') },
                { value: '14', label: t('14 hari', '14 days') },
                { value: '30', label: t('30 hari', '30 days') },
              ]}
            />
          </div>
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={analysis.daily} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.09)'}
                  vertical={false}
                />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: isDark ? '#8290AC' : '#475569' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tickFormatter={(v) => formatCompactRpByLang(Number(v), lang).replace('Rp', '')} tick={{ fontSize: 11, fill: isDark ? '#8290AC' : '#475569' }} axisLine={false} tickLine={false} width={54} />
                <YAxis yAxisId="right" orientation="right" allowDecimals={false} tick={{ fontSize: 11, fill: isDark ? '#8290AC' : '#475569' }} axisLine={false} tickLine={false} width={32} />
                <Tooltip
                  formatter={(val, name) =>
                    name === 'revenue'
                      ? [formatRp(Number(val)), t('Pendapatan', 'Revenue')]
                      : [`${val} ${t('transaksi', 'orders')}`, t('Pelanggan', 'Customers')]
                  }
                  contentStyle={{
                    backgroundColor: isDark ? '#141622' : '#FFFFFF',
                    border: isDark ? '1px solid rgba(255,255,255,0.16)' : '1px solid rgba(15,23,42,0.14)',
                    borderRadius: 12,
                    color: isDark ? '#F1F5FA' : '#0F172A',
                    fontSize: 12,
                    boxShadow: isDark ? '0 12px 32px rgba(0,0,0,0.6)' : '0 12px 28px rgba(15,23,42,0.14)',
                  }}
                  labelStyle={{ color: isDark ? '#BAC4D8' : '#334155', fontWeight: 600 }}
                  itemStyle={{ color: isDark ? '#F1F5FA' : '#0F172A' }}
                />
                <Bar yAxisId="left" dataKey="revenue" fill={isDark ? '#9AA6C0' : '#64748B'} radius={[6, 6, 0, 0]} maxBarSize={36} />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="customers"
                  stroke={isDark ? '#EEF3FA' : '#0F172A'}
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: isDark ? '#EEF3FA' : '#0F172A', strokeWidth: 0 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </SpotlightCard>
      </ScrollReveal>

      {/* Menu Contribution Bar + Table */}
      <ScrollReveal className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
        <SpotlightCard className="surface p-5">
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
            {t('Porsi omzet per menu', 'Revenue share by menu')}
          </h2>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analysis.rows} layout="vertical" margin={{ left: 8, right: 16 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.09)'}
                  horizontal={false}
                />
                <XAxis type="number" tickFormatter={(v) => formatCompactRpByLang(Number(v), lang).replace('Rp', '')} tick={{ fontSize: 11, fill: isDark ? '#8290AC' : '#475569' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={118} tick={{ fontSize: 11, fill: isDark ? '#E2E8F4' : '#1E293B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(val) => [formatRp(Number(val)), t('Omzet bersih', 'Net revenue')]}
                  contentStyle={{
                    backgroundColor: isDark ? '#141622' : '#FFFFFF',
                    border: isDark ? '1px solid rgba(255,255,255,0.16)' : '1px solid rgba(15,23,42,0.14)',
                    borderRadius: 12,
                    color: isDark ? '#F1F5FA' : '#0F172A',
                    fontSize: 12,
                    boxShadow: isDark ? '0 12px 32px rgba(0,0,0,0.6)' : '0 12px 28px rgba(15,23,42,0.14)',
                  }}
                  labelStyle={{ color: isDark ? '#BAC4D8' : '#334155', fontWeight: 600 }}
                  itemStyle={{ color: isDark ? '#F1F5FA' : '#0F172A' }}
                />
                <Bar dataKey="netRevenue" fill={isDark ? '#CBD5E7' : '#334155'} radius={[0, 6, 6, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SpotlightCard>

        <SpotlightCard className="surface overflow-hidden">
          <div className="border-b border-slate-900/10 dark:border-white/10 px-5 py-3.5">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {t('Rincian penjualan per menu', 'Sales breakdown by menu')}
            </h2>
          </div>
          <div className="table-wrap">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-900/10 dark:border-white/10 bg-slate-900/[0.03] dark:bg-white/[0.04] text-left text-xs font-semibold text-[var(--ink-muted)]">
                  <th className="px-4 py-3">Menu</th>
                  <th className="px-4 py-3 text-right">{t('Porsi', 'Sold')}</th>
                  <th className="px-4 py-3 text-right">{t('Selisih', 'Change')}</th>
                  <th className="px-4 py-3 text-right">{t('Omzet bersih', 'Net revenue')}</th>
                  <th className="px-4 py-3 text-right">{t('Porsi %', 'Share')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/[0.08] dark:divide-white/[0.08]">
                {analysis.rows.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.04] transition-colors">
                    <td className="px-4 py-3 font-semibold text-[var(--ink)]">{r.name}</td>
                    <td className="px-4 py-3 text-right font-mono-num">
                      <AnimatedNumber value={r.curQty} formatter={(n) => `${Math.round(n)}`} duration={550} />
                    </td>
                    <td className={`px-4 py-3 text-right font-mono-num font-bold ${r.diff > 0 ? 'text-[var(--success)]' : r.diff < 0 ? 'text-[var(--danger)]' : 'text-[var(--ink-muted)]'}`}>
                      <AnimatedNumber
                        value={r.diff}
                        formatter={(n) => {
                          const v = Math.round(n);
                          return v > 0 ? `+${v}` : `${v}`;
                        }}
                        duration={550}
                      />
                    </td>
                    <td className="px-4 py-3 text-right font-mono-num font-bold whitespace-nowrap">
                      <AnimatedNumber value={r.netRevenue} formatter={formatRp} duration={650} />
                    </td>
                    <td className="px-4 py-3 text-right font-mono-num text-xs text-[var(--ink-secondary)]">
                      <AnimatedNumber value={r.sharePct} formatter={(n) => `${formatNumber(n, 1)}%`} duration={620} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SpotlightCard>
      </ScrollReveal>
    </div>
  );
}

export function AktivitasPage({ activities }: { activities: ActivityLog[] }) {
  const { lang, t } = useLanguage();
  return (
    <div className="space-y-5">
      <MaskReveal trigger="mount" duration={0.6}>
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--ink)]">
            {t('Aktivitas usaha', 'Activity log')}
          </h1>
          <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
            {t(
              'Catatan berurutan untuk transaksi, stok, resep, pembelian SAK EMKM, dan promo.',
              'Chronological history of orders, stock, recipes, SAK EMKM purchases, and promos.'
            )}
          </p>
        </div>
      </MaskReveal>
      <ScrollReveal>
        <SpotlightCard className="surface overflow-hidden">
          <div className="table-wrap">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-900/10 dark:border-white/10 bg-slate-900/[0.03] dark:bg-white/[0.04] text-left text-xs font-semibold text-[var(--ink-muted)]">
                  <th className="px-4 py-3">{t('Waktu', 'Time')}</th>
                  <th className="px-4 py-3">{t('Bagian', 'Section')}</th>
                  <th className="px-4 py-3">{t('Aktivitas', 'Activity')}</th>
                  <th className="px-4 py-3">{t('Oleh', 'By')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/[0.08] dark:divide-white/[0.08]">
                {activities.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-10 text-center text-sm text-[var(--ink-muted)]">
                      {t('Belum ada aktivitas.', 'No activity yet.')}
                    </td>
                  </tr>
                ) : (
                  activities.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.04] transition-colors">
                      <td className="px-4 py-3 text-xs text-[var(--ink-muted)] whitespace-nowrap">
                        {formatDateByLang(a.date, lang)} · {formatTimeByLang(a.createdAtIso, lang)}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold capitalize text-[var(--accent)]">
                        {labelActivityCategory(a.category, lang)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[var(--ink)]">{a.title}</p>
                        <p className="text-xs text-[var(--ink-secondary)]">{a.detail}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--ink-secondary)] whitespace-nowrap">{a.actorName}</td>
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

export function PengaturanPage({
  profile,
  workspace,
  members,
  largeText,
  onToggleLargeText,
  onSaveBusinessName,
  onSeedDemo,
  seeding,
  onResetData,
  resetting,
  onToast,
}: {
  profile: UserProfile;
  workspace: Workspace | null;
  members: WorkspaceMember[];
  largeText: boolean;
  onToggleLargeText: (val: boolean) => void;
  onSaveBusinessName: (name: string) => Promise<void>;
  onSeedDemo: () => Promise<void>;
  seeding: boolean;
  onResetData: () => Promise<void>;
  resetting: boolean;
  onToast: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}) {
  const { lang, setLang, t, roleText } = useLanguage();
  const { themeMode, setThemeMode, isDark } = useTheme();
  const [bizName, setBizName] = useState(workspace?.businessName || '');
  const [saving, setSaving] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  React.useEffect(() => {
    if (workspace?.businessName) setBizName(workspace.businessName);
  }, [workspace?.businessName]);

  const handleLanguageChange = (next: Language) => {
    if (next === lang) return;
    setLang(next);
    onToast(
      next === 'en'
        ? 'Language switched to English.'
        : 'Bahasa berhasil diubah ke Bahasa Indonesia.',
      'success'
    );
  };

  const handleThemeChange = (next: ThemeMode) => {
    if (next === themeMode) return;
    setThemeMode(next);
    const label =
      next === 'light'
        ? t('Mode Terang (Light)', 'Light Mode')
        : next === 'dark'
          ? t('Mode Gelap (Dark)', 'Dark Mode')
          : t('Ikuti Sistem', 'Follow System');
    onToast(
      t(`Tema tampilan diubah ke ${label}.`, `Display theme changed to ${label}.`),
      'success'
    );
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <MaskReveal trigger="mount" duration={0.6}>
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--ink)]">
            {t('Pengaturan', 'Settings')}
          </h1>
          <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
            {t(
              'Atur nama usaha, tema tampilan, bahasa, ukuran teks, dan data simulasi di browser.',
              'Manage business name, display theme, language, text size, and local browser simulation data.'
            )}
          </p>
        </div>
      </MaskReveal>

      {/* Theme Switcher — Settings ONLY */}
      <SpotlightCard className="surface p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900/[0.06] dark:bg-white/10 text-slate-900 dark:text-[#EEF3FA] shrink-0">
              {themeMode === 'light' ? (
                <Sun className="h-5 w-5" />
              ) : themeMode === 'dark' ? (
                <Moon className="h-5 w-5" />
              ) : (
                <Monitor className="h-5 w-5" />
              )}
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t('Tema Tampilan', 'Display Theme')}
              </h2>
              <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                {t(
                  `Pilih Dark Mode, Light Mode, atau Ikuti Sistem. Saat ini tampil: ${isDark ? 'Dark' : 'Light'}.`,
                  `Choose Dark Mode, Light Mode, or Follow System. Active now: ${isDark ? 'Dark' : 'Light'}.`
                )}
              </p>
            </div>
          </div>

          <div
            role="group"
            aria-label={t('Pilih tema tampilan', 'Select display theme')}
            className="inline-flex items-center gap-1 rounded-full floating-pill p-1"
          >
            {(
              [
                { id: 'dark' as const, label: 'Dark', icon: Moon },
                { id: 'light' as const, label: 'Light', icon: Sun },
                { id: 'system' as const, label: t('Ikuti Sistem', 'System'), icon: Monitor },
              ]
            ).map((opt) => {
              const active = themeMode === opt.id;
              const Icon = opt.icon;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleThemeChange(opt.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'btn-coral'
                      : 'text-slate-600 hover:text-slate-900 dark:text-[#BAC4D8] dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </SpotlightCard>

      {/* Language Switcher — Settings ONLY */}
      <SpotlightCard className="surface p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900/[0.06] dark:bg-white/10 text-slate-900 dark:text-[#EEF3FA] shrink-0">
              <Globe className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t('Bahasa Tampilan', 'Display Language')}
              </h2>
              <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                {t(
                  'Pilih Bahasa Indonesia atau English. Perubahan langsung berlaku dan tersimpan otomatis.',
                  'Choose Bahasa Indonesia or English. Changes apply instantly and save automatically.'
                )}
              </p>
            </div>
          </div>

          <div
            role="group"
            aria-label={t('Pilih bahasa', 'Select language')}
            className="inline-flex items-center gap-1 rounded-full floating-pill p-1"
          >
            {(
              [
                { id: 'id' as const, label: 'Bahasa Indonesia' },
                { id: 'en' as const, label: 'English' },
              ]
            ).map((opt) => {
              const active = lang === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleLanguageChange(opt.id)}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'btn-coral'
                      : 'text-slate-600 hover:text-slate-900 dark:text-[#BAC4D8] dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </SpotlightCard>

      <SpotlightCard className="surface p-5 space-y-4">
        <h2 className="text-base font-bold text-[var(--ink)]">
          {t('Profil usaha & ukuran teks', 'Business profile & text size')}
        </h2>
        <div className="grid gap-4 sm:grid-cols-[1fr_auto] items-end">
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
              {t('Nama usaha (tampil di menu & struk)', 'Business name (shown in sidebar & receipts)')}
            </label>
            <input
              value={bizName}
              onChange={(e) => setBizName(e.target.value)}
              maxLength={100}
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm outline-none"
            />
          </div>
          <SpringButton
            disabled={saving}
            onClick={async () => {
              if (!bizName.trim()) return;
              setSaving(true);
              try {
                await onSaveBusinessName(bizName.trim());
                onToast(t('Nama usaha diperbarui.', 'Business name updated.'), 'success');
              } catch (err) {
                onToast(err instanceof Error ? err.message : t('Gagal memperbarui.', 'Failed to update.'), 'error');
              } finally {
                setSaving(false);
              }
            }}
            className="btn-coral rounded-xl px-5 py-2.5 text-sm font-bold cursor-pointer whitespace-nowrap"
          >
            {saving ? t('Menyimpan…', 'Saving…') : t('Simpan nama', 'Save name')}
          </SpringButton>
        </div>

        <label className="flex items-center justify-between gap-4 border-t border-slate-900/10 dark:border-white/10 pt-4 cursor-pointer">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">{t('Teks lebih besar', 'Larger text')}</p>
            <p className="text-xs text-[var(--ink-muted)]">
              {t(
                'Memperbesar ukuran tulisan di seluruh halaman agar lebih nyaman dibaca.',
                'Increases text size across the app for easier reading.'
              )}
            </p>
          </div>
          <input
            type="checkbox"
            checked={largeText}
            onChange={(e) => onToggleLargeText(e.target.checked)}
            className="h-5 w-5 accent-slate-800 dark:accent-[#9AA6C0]"
          />
        </label>

        {(workspace?.businessType || workspace?.ownerName || workspace?.businessAddress) && (
          <div className="border-t border-slate-900/10 dark:border-white/10 pt-4 grid gap-5 sm:grid-cols-2 text-xs">
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#9AA6C0]">
                {t('Informasi Perusahaan', 'Company Information')}
              </p>
              {workspace.businessType && (
                <p className="text-[var(--ink-secondary)]">
                  {t('Jenis usaha', 'Business type')}: <strong className="text-slate-900 dark:text-white">{workspace.businessType}</strong>
                  {workspace.establishedYear ? ` · ${t('Sejak', 'Est.')} ${workspace.establishedYear}` : ''}
                </p>
              )}
              {workspace.businessPhone && (
                <p className="text-[var(--ink-secondary)] tabular-nums">
                  {t('Telepon / WA', 'Phone / WA')}: <strong className="text-slate-900 dark:text-white">{workspace.businessPhone}</strong>
                </p>
              )}
              {workspace.businessEmail && (
                <p className="text-[var(--ink-secondary)]">
                  {t('Email usaha', 'Business email')}: <strong className="text-slate-900 dark:text-white">{workspace.businessEmail}</strong>
                </p>
              )}
              {(workspace.businessAddress || workspace.businessCity) && (
                <p className="text-[var(--ink-secondary)] leading-relaxed">
                  {t('Alamat', 'Address')}:{' '}
                  <strong className="text-slate-900 dark:text-white">
                    {[workspace.businessAddress, workspace.businessCity].filter(Boolean).join(', ')}
                  </strong>
                </p>
              )}
              {workspace.nibOrLegal && (
                <p className="text-[var(--ink-secondary)] tabular-nums">
                  {t('NIB / Izin Usaha', 'Permit / NIB')}: <strong className="text-slate-900 dark:text-white">{workspace.nibOrLegal}</strong>
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#9AA6C0]">
                {t('Informasi Pemilik', 'Owner Information')}
              </p>
              {workspace.ownerName && (
                <p className="text-[var(--ink-secondary)]">
                  {t('Nama pemilik', 'Owner name')}: <strong className="text-slate-900 dark:text-white">{workspace.ownerName}</strong>
                  {workspace.ownerTitle ? ` · ${workspace.ownerTitle}` : ''}
                </p>
              )}
              {workspace.ownerPhone && (
                <p className="text-[var(--ink-secondary)] tabular-nums">
                  {t('HP / WA pemilik', 'Owner phone / WA')}: <strong className="text-slate-900 dark:text-white">{workspace.ownerPhone}</strong>
                </p>
              )}
              {workspace.ownerEmail && (
                <p className="text-[var(--ink-secondary)]">
                  {t('Email pemilik', 'Owner email')}: <strong className="text-slate-900 dark:text-white">{workspace.ownerEmail}</strong>
                </p>
              )}
            </div>
          </div>
        )}
      </SpotlightCard>

      <ScrollReveal>
        <SpotlightCard className="surface p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t('Data simulasi di browser', 'Local browser simulation data')}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)] leading-relaxed">
                {t(
                  'Semua transaksi, stok, faktur SAK EMKM, promo, dan poster tersimpan di browser ini tanpa database luar. Muat contoh data 14 hari atau kosongkan kapan saja.',
                  'All transactions, stock, SAK EMKM invoices, promos, and posters are saved in this browser. Load 14 days of sample data or clear anytime.'
                )}
              </p>
            </div>
            <span className={`text-xs font-semibold whitespace-nowrap ${workspace?.demoSeeded ? 'text-emerald-700 dark:text-[#34D399]' : 'text-slate-600 dark:text-[#BAC4D8]'}`}>
              {workspace?.demoSeeded
                ? t('Data contoh aktif', 'Sample data active')
                : t('Kosong / buatan sendiri', 'Empty / custom')}
            </span>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <SpringButton
              disabled={seeding || resetting}
              onClick={onSeedDemo}
              className="btn-coral inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <Database className="h-4 w-4" />
              {seeding
                ? t('Memuat data…', 'Loading data…')
                : workspace?.demoSeeded
                  ? t('Muat Ulang Data Contoh', 'Reload Sample Data')
                  : t('Muat Data Contoh', 'Load Sample Data')}
            </SpringButton>
            <SpringButton
              disabled={resetting || seeding}
              onClick={() => setConfirmResetOpen(true)}
              className="btn-glass inline-flex items-center gap-2 rounded-xl border-rose-500/35 dark:border-[#FB7185]/35 px-4 py-2.5 text-xs font-bold text-rose-700 dark:text-[#FB7185] hover:bg-[var(--danger-soft)] cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <RotateCcw className="h-4 w-4" />
              {t('Kosongkan Data', 'Clear Simulation Data')}
            </SpringButton>
            <a
              href="/api/export/zip?includeMedia=1"
              download="laris-ui-ux-ipb.zip"
              className="btn-glass inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-900 dark:text-white hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.12] whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              {t('Unduh ZIP Proyek', 'Download Project ZIP')}
            </a>
          </div>
        </SpotlightCard>
      </ScrollReveal>

      <ScrollReveal>
        <SpotlightCard className="surface p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t('Kode ruang usaha', 'Business space code')}
              </h2>
              <p className="text-xs text-[var(--ink-muted)]">
                {t('Penanda lokal usaha aktif di browser ini.', 'Local identifier for this business in your browser.')}
              </p>
            </div>
            <SpringButton
              onClick={async () => {
                const ok = await copyText(profile.workspaceId);
                onToast(
                  ok ? t('Kode disalin.', 'Code copied.') : t('Gagal menyalin.', 'Failed to copy.'),
                  ok ? 'success' : 'error'
                );
              }}
              className="inline-flex items-center gap-1.5 btn-glass rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-900 dark:text-white hover:bg-slate-900/[0.06] dark:hover:bg-white/[0.12] cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
              {t('Salin kode', 'Copy code')}
            </SpringButton>
          </div>
          <div className="rounded-xl bg-slate-900/[0.05] dark:bg-[#0F111A]/80 px-4 py-3 font-mono-num text-sm font-bold text-slate-900 dark:text-white border border-slate-900/12 dark:border-white/12">
            {profile.workspaceId}
          </div>
        </SpotlightCard>
      </ScrollReveal>

      <ScrollReveal>
        <SpotlightCard className="surface overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-900/10 dark:border-white/10 px-5 py-3.5">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {t('Riwayat peran simulasi', 'Simulation role history')}
            </h2>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ink-muted)]">
              <Lock className="h-3.5 w-3.5" />
              {t('Keluar untuk ganti peran', 'Sign out to change role')}
            </span>
          </div>
          <div className="table-wrap">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-900/10 dark:border-white/10 bg-slate-900/[0.03] dark:bg-white/[0.04] text-left text-xs font-semibold text-[var(--ink-muted)]">
                  <th className="px-4 py-3">{t('Nama', 'Name')}</th>
                  <th className="px-4 py-3">{t('Peran', 'Role')}</th>
                  <th className="px-4 py-3">{t('Akses', 'Access')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/[0.08] dark:divide-white/[0.08]">
                {members.map((m) => (
                  <tr key={m.uid} className="hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.04] transition-colors">
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">{m.displayName}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-600 dark:text-[#9AA6C0]">
                      {roleText(m.role)?.title || m.role}
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--ink-muted)]">
                      <AnimatedNumber
                        value={ROLES[m.role]?.allowedPages.length || 0}
                        formatter={(n) => `${Math.round(n)} ${t('menu', 'modules')}`}
                        duration={520}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SpotlightCard>
      </ScrollReveal>

      <SpringModal
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title={t('Kosongkan seluruh data simulasi?', 'Clear all simulation data?')}
        subtitle={t(
          'Nama usaha, pilihan tema, bahasa, & peran aktif Anda tetap disimpan.',
          'Your business name, theme, language preference, and active role will remain.'
        )}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm font-semibold leading-relaxed text-slate-900 dark:text-white">
            {t(
              'Yakin ingin mengosongkan seluruh data simulasi? Tindakan ini tidak bisa dibatalkan.',
              'Are you sure you want to clear all simulation data? This action cannot be undone.'
            )}
          </p>
          <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
            {t('Seluruh ', 'All ')}
            <strong className="text-slate-900 dark:text-white">
              {t(
                'transaksi kasir, stok bahan, menu, saran beli PO, faktur & jurnal SAK EMKM, promo, dan poster',
                'cashier orders, stock, menus, PO drafts, SAK EMKM invoices & journal, promos, and posters'
              )}
            </strong>
            {t(
              ' yang tersimpan di browser ini akan dihapus. Anda dapat memuat ulang data contoh kapan saja.',
              ' stored in this browser will be removed. You can reload sample data anytime.'
            )}
          </p>
          <div className="flex justify-end gap-2.5 pt-1">
            <SpringButton
              onClick={() => setConfirmResetOpen(false)}
              className="btn-glass rounded-xl px-4 py-2 min-h-[44px] lg:min-h-0 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer"
            >
              {t('Batal', 'Cancel')}
            </SpringButton>
            <SpringButton
              disabled={resetting}
              onClick={async () => {
                await onResetData();
                setConfirmResetOpen(false);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/40 dark:border-[#FB7185]/45 bg-rose-500/12 dark:bg-[#FB7185]/20 px-4 py-2 min-h-[44px] lg:min-h-0 text-xs font-bold text-rose-700 dark:text-[#FECDD3] hover:bg-rose-500/20 dark:hover:bg-[#FB7185]/30 cursor-pointer disabled:opacity-60"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {resetting ? t('Mengosongkan…', 'Clearing…') : t('Ya, kosongkan', 'Yes, clear data')}
            </SpringButton>
          </div>
        </div>
      </SpringModal>
    </div>
  );
}
