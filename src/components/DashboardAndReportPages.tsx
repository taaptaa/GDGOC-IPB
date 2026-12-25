import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Copy,
  Database,
  Download,
  Lock,
  ShoppingBag,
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
  type Ingredient,
  type MenuItem,
  type PageId,
  type PurchaseSuggestion,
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
  StatusText,
  TiltCard,
} from './MotionPrimitives';

export function RingkasanPage({
  workspace,
  ingredients,
  transactions,
  suggestions,
  campaigns,
  activities,
  onNavigate,
  onSeedDemo,
  seeding,
}: {
  workspace: Workspace | null;
  ingredients: Ingredient[];
  transactions: Transaction[];
  suggestions: PurchaseSuggestion[];
  campaigns: Campaign[];
  activities: ActivityLog[];
  onNavigate: (page: PageId) => void;
  onSeedDemo: () => Promise<void>;
  seeding: boolean;
}) {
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
            <p className="text-xs font-semibold text-[var(--accent)]">Ringkasan Operasional</p>
            <h1 className="mt-0.5 text-2xl font-extrabold text-[var(--ink)] sm:text-3xl">
              {workspace?.businessName || 'Ruang Usaha'}
            </h1>
          </div>
        </MaskReveal>
        <div className="flex flex-wrap gap-2">
          {!workspace?.demoSeeded && ingredients.length === 0 && (
            <SpringButton
              disabled={seeding}
              onClick={onSeedDemo}
              className="inline-flex items-center gap-2 btn-glass rounded-xl px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/[0.12] cursor-pointer whitespace-nowrap"
            >
              <Database className="h-4 w-4 text-[#CBD5E7]" />
              {seeding ? 'Memuat data…' : 'Muat Data Contoh'}
            </SpringButton>
          )}
          <SpringButton
            onClick={() => onNavigate('kasir')}
            className="btn-coral inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold cursor-pointer whitespace-nowrap"
          >
            <ShoppingBag className="h-4 w-4" />
            Buka Kasir
          </SpringButton>
        </div>
      </div>

      {/* Onboarding prompt if brand new */}
      {!workspace?.demoSeeded && ingredients.length === 0 && (
        <div className="rounded-2xl border border-[#9AA6C0]/30 bg-gradient-to-r from-[#4F5F76]/28 to-[#1C1C28]/70 backdrop-blur-md p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-white">Ruang usaha baru siap diisi</h2>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Klik <strong className="text-white">Muat Data Contoh</strong> untuk langsung mencoba 6 menu berfoto, bahan baku, faktur SAK EMKM, kampanye, dan riwayat penjualan 14 hari.
            </p>
          </div>
          <SpringButton
            disabled={seeding}
            onClick={onSeedDemo}
            className="btn-coral rounded-xl px-5 py-2.5 text-sm font-bold cursor-pointer whitespace-nowrap"
          >
            {seeding ? 'Memuat…' : 'Muat sekarang'}
          </SpringButton>
        </div>
      )}

      {/* 4 KPI */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: 'Omzet hari ini',
            value: todayOmzet,
            fmt: formatRp,
            sub: (
              <>
                <AnimatedNumber value={todayPortions} formatter={(n) => `${Math.round(n)}`} duration={620} /> porsi · Laba kotor{' '}
                <AnimatedNumber value={todayGrossProfit} formatter={formatRp} duration={720} />
              </>
            ),
          },
          {
            label: 'Transaksi hari ini',
            value: todayTx.length,
            fmt: (n: number) => `${Math.round(n)}`,
            sub: (
              <>
                Rata-rata nota <AnimatedNumber value={avgBasket} formatter={formatRp} duration={700} />
              </>
            ),
          },
          {
            label: 'Stok perlu perhatian',
            value: urgentIngredients.length,
            fmt: (n: number) => `${Math.round(n)} bahan`,
            sub: (
              <>
                <AnimatedNumber value={pendingSuggestions.length} formatter={(n) => `${Math.round(n)}`} duration={600} /> saran beli menunggu
              </>
            ),
            highlight: urgentIngredients.length > 0 ? 'text-[var(--warn)]' : '',
          },
          {
            label: 'Kampanye menunggu',
            value: pendingCampaigns.length,
            fmt: (n: number) => `${Math.round(n)}`,
            sub: 'Siap ditinjau & dibuat poster SVG',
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

      {/* Lower Split */}
      <ScrollReveal className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
        <SpotlightCard className="surface p-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
            <h2 className="text-base font-bold text-[var(--ink)]">Prioritas stok &amp; pembelian</h2>
            <button
              type="button"
              onClick={() => onNavigate('saran-beli')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
            >
              Tinjau semua
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {urgentIngredients.length === 0 && pendingSuggestions.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--ink-muted)]">
              Seluruh stok bahan berada pada level aman.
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
                        Sisa <AnimatedNumber value={ing.stock} formatter={(n) => formatNumber(n)} duration={600} /> {ing.unit} · est. habis{' '}
                        <AnimatedNumber value={days} formatter={(n) => formatNumber(n, 1)} duration={600} /> hari
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <StatusText tone={st === 'Kritis' ? 'danger' : 'warn'} label={st} />
                      <button
                        type="button"
                        onClick={() => onNavigate('saran-beli')}
                        className="btn-glass rounded-lg px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/[0.12] cursor-pointer"
                      >
                        Tinjau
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
            <h2 className="text-base font-bold text-[var(--ink)]">Aktivitas terbaru</h2>
            <button
              type="button"
              onClick={() => onNavigate('aktivitas')}
              className="text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
            >
              Lihat semua
            </button>
          </div>
          {activities.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--ink-muted)]">Belum ada aktivitas tercatat.</p>
          ) : (
            <div className="mt-3 space-y-3">
              {activities.slice(0, 6).map((act) => (
                <div key={act.id} className="text-xs border-b border-[var(--border)] pb-2.5 last:border-b-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--ink)] truncate">{act.title}</span>
                    <span className="text-[11px] text-[var(--ink-muted)] shrink-0">
                      {formatTimeId(act.createdAtIso)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[var(--ink-secondary)] line-clamp-2">{act.detail}</p>
                </div>
              ))}
            </div>
          )}
        </SpotlightCard>
      </ScrollReveal>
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
      ['Menu', 'Porsi', 'Pembanding', 'Selisih', 'Omzet Bersih', 'HPP', 'Kontribusi (%)'],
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
    onToast('Laporan penjualan diekspor ke CSV.', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <MaskReveal trigger="mount" duration={0.6}>
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--ink)]">Laporan penjualan</h1>
            <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
              Pembanding otomatis periode sebelumnya ({formatDateId(analysis.prevStart)} – {formatDateId(analysis.prevEnd)}).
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
          <span className="text-xs text-[var(--ink-muted)]">s.d.</span>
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
            Ekspor CSV
          </SpringButton>
        </div>
      </div>

      {/* 4 KPI */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MaskReveal trigger="mount" delay={0.02} duration={0.55}>
          <TiltCard maxTilt={4.5} className="surface p-5 h-full">
            <p className="text-xs font-medium text-[var(--ink-muted)]">Omzet setelah diskon</p>
            <p className="mt-2 font-mono-num text-xl font-extrabold text-[var(--ink)]">
              <AnimatedNumber value={analysis.curRevenue} formatter={formatRp} />
            </p>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Pembanding: <AnimatedNumber value={analysis.prevRevenue} formatter={formatRp} duration={700} />
            </p>
          </TiltCard>
        </MaskReveal>
        <MaskReveal trigger="mount" delay={0.07} duration={0.55}>
          <TiltCard maxTilt={4.5} className="surface p-5 h-full">
            <p className="text-xs font-medium text-[var(--ink-muted)]">Laba kotor estimasi</p>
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
              dari omzet
            </p>
          </TiltCard>
        </MaskReveal>
        <MaskReveal trigger="mount" delay={0.12} duration={0.55}>
          <TiltCard maxTilt={4.5} className="surface p-5 h-full">
            <p className="text-xs font-medium text-[var(--ink-muted)]">Top Gainer</p>
            {analysis.gainer ? (
              <>
                <p className="mt-2 flex items-center gap-1.5 text-base font-extrabold text-[var(--ink)] truncate">
                  <TrendingUp className="h-4 w-4 text-[var(--success)] shrink-0" />
                  <span className="truncate">{analysis.gainer.name}</span>
                </p>
                <p className="mt-1 text-xs text-[var(--success)] font-semibold">
                  {analysis.gainer.prevQty === 0 ? (
                    <>
                      Baru terjual (
                      <AnimatedNumber value={analysis.gainer.curQty} formatter={(n) => `${Math.round(n)}`} duration={580} /> porsi)
                    </>
                  ) : (
                    <>
                      +<AnimatedNumber value={analysis.gainer.diff} formatter={(n) => `${Math.round(n)}`} duration={580} /> porsi
                    </>
                  )}
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm text-[var(--ink-muted)]">Belum ada kenaikan</p>
            )}
          </TiltCard>
        </MaskReveal>
        <MaskReveal trigger="mount" delay={0.17} duration={0.55}>
          <TiltCard maxTilt={4.5} className="surface p-5 h-full">
            <p className="text-xs font-medium text-[var(--ink-muted)]">Top Loser</p>
            {analysis.loser ? (
              <>
                <p className="mt-2 flex items-center gap-1.5 text-base font-extrabold text-[var(--ink)] truncate">
                  <TrendingDown className="h-4 w-4 text-[var(--danger)] shrink-0" />
                  <span className="truncate">{analysis.loser.name}</span>
                </p>
                <p className="mt-1 text-xs text-[var(--danger)] font-semibold">
                  <AnimatedNumber value={analysis.loser.diff} formatter={(n) => `${Math.round(n)}`} duration={580} /> porsi
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm text-[var(--ink-secondary)]">Tidak ada penurunan penjualan</p>
            )}
          </TiltCard>
        </MaskReveal>
      </div>

      {/* Dual Axis Chart */}
      <ScrollReveal>
      <SpotlightCard className="surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-bold text-white">Performa pendapatan &amp; jumlah customer</h2>
            <p className="text-xs text-[var(--ink-muted)]">Batang slate = Pendapatan (Rp) · Garis putih es = Jumlah customer</p>
          </div>
          <SegmentedTabs
            layoutId="laporan-preset-tab"
            value={rangePreset === 'custom' ? '14' : rangePreset}
            onChange={(v) => applyPreset(v as '7' | '14' | '30')}
            options={[
              { value: '7', label: '7 hari' },
              { value: '14', label: '14 hari' },
              { value: '30', label: '30 hari' },
            ]}
          />
        </div>
        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={analysis.daily} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#8290AC' }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="left" tickFormatter={(v) => formatCompactRp(Number(v)).replace('Rp', '')} tick={{ fontSize: 11, fill: '#8290AC' }} axisLine={false} tickLine={false} width={54} />
              <YAxis yAxisId="right" orientation="right" allowDecimals={false} tick={{ fontSize: 11, fill: '#8290AC' }} axisLine={false} tickLine={false} width={32} />
              <Tooltip
                formatter={(val, name) =>
                  name === 'revenue' ? [formatRp(Number(val)), 'Pendapatan'] : [`${val} transaksi`, 'Customer']
                }
                contentStyle={{
                  backgroundColor: '#141622',
                  border: '1px solid rgba(255,255,255,0.16)',
                  borderRadius: 12,
                  color: '#F1F5FA',
                  fontSize: 12,
                  boxShadow: '0 12px 32px rgba(0,0,0,0.6)',
                }}
                labelStyle={{ color: '#BAC4D8', fontWeight: 600 }}
                itemStyle={{ color: '#F1F5FA' }}
              />
              <Bar yAxisId="left" dataKey="revenue" fill="#9AA6C0" radius={[6, 6, 0, 0]} maxBarSize={36} />
              <Line yAxisId="right" type="monotone" dataKey="customers" stroke="#EEF3FA" strokeWidth={2.5} dot={{ r: 3.5, fill: '#EEF3FA', strokeWidth: 0 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </SpotlightCard>
      </ScrollReveal>

      {/* Menu Contribution Bar + Table */}
      <ScrollReveal className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
        <SpotlightCard className="surface p-5">
          <h2 className="text-base font-bold text-white mb-4">Kontribusi omzet per menu</h2>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analysis.rows} layout="vertical" margin={{ left: 8, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" horizontal={false} />
                <XAxis type="number" tickFormatter={(v) => formatCompactRp(Number(v)).replace('Rp', '')} tick={{ fontSize: 11, fill: '#8290AC' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" width={118} tick={{ fontSize: 11, fill: '#E2E8F4' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(val) => [formatRp(Number(val)), 'Omzet bersih']}
                  contentStyle={{
                    backgroundColor: '#141622',
                    border: '1px solid rgba(255,255,255,0.16)',
                    borderRadius: 12,
                    color: '#F1F5FA',
                    fontSize: 12,
                    boxShadow: '0 12px 32px rgba(0,0,0,0.6)',
                  }}
                  labelStyle={{ color: '#BAC4D8', fontWeight: 600 }}
                  itemStyle={{ color: '#F1F5FA' }}
                />
                <Bar dataKey="netRevenue" fill="#CBD5E7" radius={[0, 6, 6, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SpotlightCard>

        <SpotlightCard className="surface overflow-hidden">
          <div className="border-b border-white/10 px-5 py-3.5">
            <h2 className="text-base font-bold text-white">Rincian penjualan per menu</h2>
          </div>
          <div className="table-wrap">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.04] text-left text-xs font-semibold text-[var(--ink-muted)]">
                  <th className="px-4 py-3">Menu</th>
                  <th className="px-4 py-3 text-right">Porsi</th>
                  <th className="px-4 py-3 text-right">Selisih</th>
                  <th className="px-4 py-3 text-right">Omzet bersih</th>
                  <th className="px-4 py-3 text-right">Kontribusi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.08]">
                {analysis.rows.map((r) => (
                  <tr key={r.id} className="hover:bg-white/[0.04] transition-colors">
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
  return (
    <div className="space-y-5">
      <MaskReveal trigger="mount" duration={0.6}>
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--ink)]">Aktivitas usaha</h1>
          <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
            Log audit kronologis untuk transaksi, stok, resep, pembelian SAK EMKM, dan kampanye.
          </p>
        </div>
      </MaskReveal>
      <ScrollReveal>
      <SpotlightCard className="surface overflow-hidden">
        <div className="table-wrap">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-white/[0.04] text-left text-xs font-semibold text-[var(--ink-muted)]">
                <th className="px-4 py-3">Waktu</th>
                <th className="px-4 py-3">Modul</th>
                <th className="px-4 py-3">Aktivitas</th>
                <th className="px-4 py-3">Pelaku</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.08]">
              {activities.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-sm text-[var(--ink-muted)]">
                    Belum ada aktivitas.
                  </td>
                </tr>
              ) : (
                activities.map((a) => (
                  <tr key={a.id} className="hover:bg-white/[0.04] transition-colors">
                    <td className="px-4 py-3 text-xs text-[var(--ink-muted)] whitespace-nowrap">
                      {formatDateId(a.date)} · {formatTimeId(a.createdAtIso)}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold capitalize text-[var(--accent)]">{a.category}</td>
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
  onToast: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}) {
  const [bizName, setBizName] = useState(workspace?.businessName || '');
  const [saving, setSaving] = useState(false);

  React.useEffect(() => {
    if (workspace?.businessName) setBizName(workspace.businessName);
  }, [workspace?.businessName]);

  return (
    <div className="space-y-6 max-w-4xl">
      <MaskReveal trigger="mount" duration={0.6}>
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--ink)]">Pengaturan</h1>
          <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
            Identitas usaha, aksesibilitas teks, kode ruang usaha untuk tim, dan daftar anggota aktif.
          </p>
        </div>
      </MaskReveal>

      <SpotlightCard className="surface p-5 space-y-4">
        <h2 className="text-base font-bold text-[var(--ink)]">Profil usaha &amp; keterbacaan</h2>
        <div className="grid gap-4 sm:grid-cols-[1fr_auto] items-end">
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
              Nama usaha (tampil di sidebar &amp; kop struk)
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
                onToast('Nama usaha diperbarui.', 'success');
              } catch (err) {
                onToast(err instanceof Error ? err.message : 'Gagal memperbarui.', 'error');
              } finally {
                setSaving(false);
              }
            }}
            className="btn-coral rounded-xl px-5 py-2.5 text-sm font-bold cursor-pointer whitespace-nowrap"
          >
            {saving ? 'Menyimpan…' : 'Simpan nama'}
          </SpringButton>
        </div>

        <label className="flex items-center justify-between gap-4 border-t border-white/10 pt-4 cursor-pointer">
          <div>
            <p className="text-sm font-semibold text-white">Teks lebih besar</p>
            <p className="text-xs text-[var(--ink-muted)]">Meningkatkan skala tipografi seluruh halaman untuk keterbacaan lebih nyaman.</p>
          </div>
          <input
            type="checkbox"
            checked={largeText}
            onChange={(e) => onToggleLargeText(e.target.checked)}
            className="h-5 w-5 accent-[#9AA6C0]"
          />
        </label>
      </SpotlightCard>

      <ScrollReveal>
      <SpotlightCard className="surface p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white">Kode ruang usaha untuk tim</h2>
            <p className="text-xs text-[var(--ink-muted)]">
              Bagikan kode ini kepada staf Logistik, Pemasaran, atau Kasir saat mereka mendaftarkan akun baru.
            </p>
          </div>
          <SpringButton
            onClick={async () => {
              const ok = await copyText(profile.workspaceId);
              onToast(ok ? 'Kode ruang usaha disalin.' : 'Gagal menyalin.', ok ? 'success' : 'error');
            }}
            className="inline-flex items-center gap-1.5 btn-glass rounded-xl px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/[0.12] cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" />
            Salin kode
          </SpringButton>
        </div>
        <div className="rounded-xl bg-[#0F111A]/80 px-4 py-3 font-mono-num text-sm font-bold text-white border border-white/12">
          {profile.workspaceId}
        </div>
      </SpotlightCard>
      </ScrollReveal>

      <ScrollReveal>
      <SpotlightCard className="surface overflow-hidden">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <h2 className="text-base font-bold text-white">Anggota terdaftar (1 akun = 1 peran)</h2>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ink-muted)]">
            <Lock className="h-3.5 w-3.5" />
            Peran terkunci
          </span>
        </div>
        <div className="table-wrap">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-white/[0.04] text-left text-xs font-semibold text-[var(--ink-muted)]">
                <th className="px-4 py-3">Nama</th>
                <th className="px-4 py-3">Jabatan</th>
                <th className="px-4 py-3">Akses</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.08]">
              {members.map((m) => (
                <tr key={m.uid} className="hover:bg-white/[0.04] transition-colors">
                  <td className="px-4 py-3 font-semibold text-white">{m.displayName}</td>
                  <td className="px-4 py-3 text-xs font-semibold text-[#9AA6C0]">{ROLES[m.role]?.title || m.role}</td>
                  <td className="px-4 py-3 text-xs text-[var(--ink-muted)]">
                    <AnimatedNumber
                      value={ROLES[m.role]?.allowedPages.length || 0}
                      formatter={(n) => `${Math.round(n)} modul`}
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

      {!workspace?.demoSeeded && (
        <ScrollReveal>
        <SpotlightCard className="surface p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-white">Data contoh usaha</h2>
            <p className="text-xs text-[var(--ink-muted)]">Muat data awal menu, stok, pembelian, dan transaksi untuk mencoba seluruh fitur.</p>
          </div>
          <SpringButton
            disabled={seeding}
            onClick={onSeedDemo}
            className="btn-coral rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
          >
            {seeding ? 'Memuat…' : 'Muat Data Contoh'}
          </SpringButton>
        </SpotlightCard>
        </ScrollReveal>
      )}
    </div>
  );
}
