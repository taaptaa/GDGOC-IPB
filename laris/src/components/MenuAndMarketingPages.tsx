import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Layers,
  Plus,
  Trash2,
  XCircle,
} from 'lucide-react';
import type {
  Campaign,
  GraphicAsset,
  Ingredient,
  MenuItem,
  RecipeItem,
  Transaction,
} from '../types';
import {
  computeMenuCogs,
  copyText,
  formatRp,
  makeId,
  toDateStr,
} from '../lib/format';
import { LayeredSvgStudio } from './LayeredSvgStudio';
import { ActionCardsBar } from './ActionCardsBar';
import { buildPromoActionCards, type PromoActionCard } from '../lib/promoSignals';
import {
  AnimatedNumber,
  MaskReveal,
  ScrollReveal,
  SpotlightCard,
  SpringButton,
  SpringModal,
  StatusText,
  TiltCard,
} from './MotionPrimitives';
import {
  formatDateByLang,
  labelCampaignStatus,
  labelMenuCategory,
  useLanguage,
} from '../lib/i18n';

export function TakaranMenuPage({
  menus,
  ingredients,
  businessName,
  userUid,
  graphicAssets,
  onUpdateMenu,
  onSaveAsset,
  onDeleteAsset,
  onNavigate,
  onToast,
}: {
  menus: MenuItem[];
  ingredients: Ingredient[];
  businessName: string;
  userUid: string;
  graphicAssets: GraphicAsset[];
  onUpdateMenu: (menu: MenuItem, price: number, recipe: RecipeItem[]) => Promise<void>;
  onSaveAsset: (asset: GraphicAsset) => Promise<void>;
  onDeleteAsset: (assetId: string) => Promise<void>;
  onNavigate?: (page: import('../types').PageId) => void;
  onToast: import('../types').ToastFn;
}) {
  const { lang, t } = useLanguage();
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [price, setPrice] = useState('');
  const [recipe, setRecipe] = useState<RecipeItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [studioMenu, setStudioMenu] = useState<MenuItem | null>(null);

  const ingById = useMemo(() => new Map(ingredients.map((i) => [i.id, i])), [ingredients]);

  const openEdit = (m: MenuItem) => {
    setEditing(m);
    setPrice(String(m.price));
    setRecipe(m.recipe.map((r) => ({ ...r })));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const cleaned = recipe.filter((r) => r.ingredientId && r.qty > 0);
      await onUpdateMenu(editing, Math.max(1000, Number(price) || editing.price), cleaned);
      setEditing(null);
      onToast(t(`Takaran & harga ${editing.name} diperbarui.`, `${editing.name} recipe & price updated.`), 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : t('Gagal memperbarui menu.', 'Failed to update menu.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <MaskReveal trigger="mount" duration={0.6}>
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--ink)]">{t('Takaran menu', 'Menu recipes')}</h1>
          <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
            {t(
              'Atur bahan tiap menu, pantau HPP & margin bersih per porsi, lalu buka Studio Poster Promo untuk membuat kartu atau stiker menu.',
              'Manage ingredients per dish, track COGS & profit margin per serving, and open the Poster Studio to create menu cards or stickers.'
            )}
          </p>
        </div>
      </MaskReveal>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {menus.map((menu) => {
          const cogs = computeMenuCogs(menu, ingredients);
          const margin = menu.price - cogs;
          const marginPct = menu.price > 0 ? Math.round((margin / menu.price) * 100) : 0;
          const savedCount = graphicAssets.filter((a) => a.targetType === 'menu' && a.targetId === menu.id).length;

          return (
            <ScrollReveal key={menu.id}>
              <TiltCard
                layout
                maxTilt={4}
                className="surface overflow-hidden flex flex-col justify-between h-full"
              >
              <div>
                <div className="aspect-[4/3] w-full overflow-hidden bg-[var(--bg-subtle)]">
                  <img
                    src={menu.image}
                    alt={menu.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                    <span>{labelMenuCategory(menu.category, lang)}</span>
                    <span className="font-mono-num font-semibold text-[var(--success)]">
                      Margin <AnimatedNumber value={marginPct} formatter={(n) => `${Math.round(n)}%`} duration={620} />
                    </span>
                  </div>
                  <div className="mt-1 flex items-baseline justify-between gap-2">
                    <h2 className="text-base font-bold text-[var(--ink)] truncate">{menu.name}</h2>
                    <span className="font-mono-num text-sm font-extrabold text-[var(--ink)] shrink-0">
                      <AnimatedNumber value={menu.price} formatter={formatRp} duration={650} />
                    </span>
                  </div>
                  <p className="mt-1 font-mono-num text-xs text-[var(--ink-muted)]">
                    {t('HPP', 'COGS')} <AnimatedNumber value={cogs} formatter={formatRp} duration={650} /> ·{' '}
                    {t('Laba', 'Profit')} <AnimatedNumber value={margin} formatter={formatRp} duration={650} /> /{' '}
                    {t('porsi', 'serving')}
                  </p>

                  <ul className="mt-3 space-y-1 border-t border-[var(--border)] pt-3 text-xs text-[var(--ink-secondary)]">
                    {menu.recipe.map((r, i) => {
                      const ing = ingById.get(r.ingredientId);
                      return (
                        <li key={`${r.ingredientId}-${i}`} className="flex justify-between gap-2">
                          <span className="truncate">{ing?.name || r.ingredientId}</span>
                          <span className="font-mono-num whitespace-nowrap font-semibold text-[var(--ink)]">
                            <AnimatedNumber value={r.qty} formatter={(n) => `${Math.round(n * 10) / 10}`} duration={520} />{' '}
                            {ing?.recipeUnit || 'unit'}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>

              <div className="flex gap-2 border-t border-slate-900/10 dark:border-white/10 p-3.5 bg-slate-900/[0.025] dark:bg-white/[0.03]">
                <SpringButton
                  onClick={() => openEdit(menu)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 btn-glass rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white hover:bg-slate-900/[0.08] dark:hover:bg-white/[0.12] cursor-pointer whitespace-nowrap"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  {t('Ubah takaran', 'Edit recipe')}
                </SpringButton>
                <SpringButton
                  onClick={() => setStudioMenu(menu)}
                  className="btn-coral flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 min-h-[44px] lg:min-h-0 text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  <Layers className="h-3.5 w-3.5" />
                  {t('Buat Poster', 'Create Poster')}{savedCount > 0 ? ` (${savedCount})` : ''}
                </SpringButton>
              </div>
              </TiltCard>
            </ScrollReveal>
          );
        })}
      </div>

      {/* Edit Recipe Modal */}
      <SpringModal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={t('Ubah harga & takaran', 'Edit price & recipe')}
        subtitle={editing?.name}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
              {t('Harga jual (Rp)', 'Selling price (Rp)')}
            </label>
            <input
              type="number"
              min={1000}
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="glass-input w-full rounded-xl px-3 py-2 font-mono-num text-sm font-bold outline-none"
            />
            <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
              {t(
                'Perubahan hanya berlaku untuk transaksi baru dan tidak mengubah struk lama.',
                'Changes apply only to new orders and do not affect past receipts.'
              )}
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--ink-secondary)]">
                {t('Bahan resep', 'Recipe ingredients')}
              </span>
              <button
                type="button"
                onClick={() =>
                  setRecipe((prev) => [...prev, { ingredientId: ingredients[0]?.id || '', qty: 10 }])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-[#CBD5E7] hover:text-slate-900 dark:hover:text-white hover:underline cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                {t('Tambah bahan', 'Add ingredient')}
              </button>
            </div>
            {recipe.map((r, idx) => {
              const ing = ingById.get(r.ingredientId);
              return (
                <div key={idx} className="flex items-center gap-2">
                  <select
                    value={r.ingredientId}
                    onChange={(e) =>
                      setRecipe((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, ingredientId: e.target.value } : item))
                      )
                    }
                    className="glass-input flex-1 rounded-xl px-2.5 py-2 text-xs outline-none"
                  >
                    {ingredients.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name} ({i.recipeUnit})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    step="any"
                    min={0.1}
                    value={r.qty}
                    onChange={(e) =>
                      setRecipe((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, qty: Number(e.target.value) } : item))
                      )
                    }
                    className="glass-input w-20 rounded-xl px-2.5 py-2 font-mono-num text-xs outline-none"
                  />
                  <span className="w-8 text-xs text-[var(--ink-muted)]">{ing?.recipeUnit || ''}</span>
                  <button
                    type="button"
                    onClick={() => setRecipe((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-[var(--ink-muted)] hover:text-rose-700 dark:hover:text-[#FB7185] cursor-pointer p-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <SpringButton onClick={() => setEditing(null)} className="btn-glass rounded-xl px-4 py-2 text-sm font-semibold text-slate-900 dark:text-white hover:bg-slate-900/[0.08] dark:hover:bg-white/[0.12] cursor-pointer">
              {t('Batal', 'Cancel')}
            </SpringButton>
            <SpringButton type="submit" disabled={saving} className="btn-coral rounded-xl px-5 py-2 text-sm font-bold cursor-pointer">
              {saving ? t('Menyimpan…', 'Saving…') : t('Simpan resep', 'Save recipe')}
            </SpringButton>
          </div>
        </form>
      </SpringModal>

      {/* Poster Studio for Menu */}
      {studioMenu && (
        <LayeredSvgStudio
          open={Boolean(studioMenu)}
          onClose={() => setStudioMenu(null)}
          targetType="menu"
          targetId={studioMenu.id}
          targetTitle={studioMenu.name}
          defaultSubtitle={`${labelMenuCategory(studioMenu.category, lang)} · ${t('Dibuat segar saat dipesan', 'Made fresh to order')}`}
          defaultPriceText={formatRp(studioMenu.price)}
          businessName={businessName}
          userUid={userUid}
          savedAssets={graphicAssets}
          onSaveAsset={onSaveAsset}
          onDeleteAsset={onDeleteAsset}
          onNavigateToMarketing={onNavigate ? () => onNavigate('pemasaran') : undefined}
          onToast={onToast}
        />
      )}
    </div>
  );
}

export function PemasaranPage({
  campaigns,
  menus,
  ingredients,
  transactions,
  businessName,
  userUid,
  graphicAssets,
  onUpdateCampaign,
  onCreateCampaign,
  onSaveAsset,
  onDeleteAsset,
  onNavigate,
  onToast,
}: {
  campaigns: Campaign[];
  menus: MenuItem[];
  ingredients: Ingredient[];
  transactions: Transaction[];
  businessName: string;
  userUid: string;
  graphicAssets: GraphicAsset[];
  onUpdateCampaign: (params: {
    campaign: Campaign;
    status: Campaign['status'];
    scheduledDate: string;
    caption: string;
  }) => Promise<void>;
  onCreateCampaign: (campaign: Campaign) => Promise<void>;
  onSaveAsset: (asset: GraphicAsset) => Promise<void>;
  onDeleteAsset: (assetId: string) => Promise<void>;
  onNavigate?: (page: import('../types').PageId) => void;
  onToast: import('../types').ToastFn;
}) {
  const { lang, t } = useLanguage();
  const [editing, setEditing] = useState<Campaign | null>(null);
  const [scheduledDate, setScheduledDate] = useState('');
  const [caption, setCaption] = useState('');
  const [saving, setSaving] = useState(false);
  const [studioCampaign, setStudioCampaign] = useState<Campaign | null>(null);
  const [studioActionCard, setStudioActionCard] = useState<PromoActionCard | null>(null);

  const actionCards = useMemo(
    () => buildPromoActionCards(ingredients, menus, transactions, businessName, lang),
    [ingredients, menus, transactions, businessName, lang]
  );

  // Live detection of low-performing menus from transactions
  const lowSellingMenus = useMemo(() => {
    const qtyMap = new Map<string, number>();
    for (const m of menus) qtyMap.set(m.id, 0);
    for (const tx of transactions) {
      for (const it of tx.items) {
        qtyMap.set(it.menuId, (qtyMap.get(it.menuId) || 0) + it.qty);
      }
    }
    return menus
      .map((m) => ({ menu: m, qty: qtyMap.get(m.id) || 0 }))
      .filter((x) => x.qty <= 3)
      .sort((a, b) => a.qty - b.qty);
  }, [menus, transactions]);

  const openApprove = (c: Campaign) => {
    setEditing(c);
    setScheduledDate(c.scheduledDate);
    setCaption(c.caption);
  };

  const handleApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await onUpdateCampaign({
        campaign: editing,
        status: 'Disetujui',
        scheduledDate,
        caption: caption.trim(),
      });
      setEditing(null);
      onToast(
        t('Promo disetujui dan dijadwalkan.', 'Promo approved and scheduled.'),
        'success',
        onNavigate
          ? [
              {
                label: t('Lihat di Pemasaran', 'View in Marketing'),
                onClick: () => onNavigate('pemasaran'),
              },
            ]
          : undefined
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : t('Gagal menyetujui promo.', 'Failed to approve promo.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateAutoCampaign = async (menu: MenuItem, soldQty: number) => {
    await onCreateCampaign({
      id: makeId('cmp'),
      title: t(`Dorong Penjualan ${menu.name}`, `Boost ${menu.name} Sales`),
      triggerType: 'penurunan_penjualan',
      channel: t('Instagram Story & Poster Kasir', 'Instagram Story & Counter Poster'),
      targetMenuId: menu.id,
      targetMenuName: menu.name,
      reason: t(
        `Menu ${menu.name} hanya terjual ${soldQty} porsi pada catatan transaksi aktif.`,
        `${menu.name} only sold ${soldQty} serving(s) in current sales records.`
      ),
      signalSource: t('Cek otomatis riwayat kasir', 'Automatic sales history check'),
      potentialImpact: t('+6–10 porsi dalam 7 hari', '+6–10 servings in 7 days'),
      scheduledDate: toDateStr(),
      caption: t(
        `Sudah coba ${menu.name} hari ini? Rasakan racikan spesial dari ${businessName}. Pesan sekarang langsung di kasir!`,
        `Tried ${menu.name} today? Enjoy a fresh pick from ${businessName}. Order right at the counter!`
      ),
      status: 'Menunggu',
      references: [
        {
          platform: 'Instagram',
          label: t(`Inspirasi konten ${menu.name}`, `${menu.name} content ideas`),
          url: `https://www.instagram.com/explore/tags/${menu.name.toLowerCase().replace(/[^a-z0-9]/g, '')}/`,
        },
      ],
    });
    onToast(t(`Draf promo untuk ${menu.name} dibuat.`, `Promo draft created for ${menu.name}.`), 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <MaskReveal trigger="mount" duration={0.6}>
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--ink)]">{t('Pemasaran', 'Marketing')}</h1>
            <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
              {t(
                'Saran promo dibuat dari data menu yang sepi atau bahan hampir kedaluwarsa, lengkap dengan Studio Poster Promo.',
                'Promo ideas come from slow-selling menus or near-expiry stock, ready to open in the Poster Studio.'
              )}
            </p>
          </div>
        </MaskReveal>
      </div>

      {/* Quick Promo Cards -> 1-click Poster Studio */}
      <ActionCardsBar
        cards={actionCards}
        onOpenStudio={(card) => setStudioActionCard(card)}
        onCreateCampaign={async (card) => {
          await onCreateCampaign({
            id: makeId('cmp'),
            title: card.title,
            triggerType: 'penurunan_penjualan',
            channel: t('Instagram Story & Poster Kasir', 'Instagram Story & Counter Poster'),
            targetMenuId: card.targetMenuId,
            targetMenuName: card.targetMenuName,
            reason: card.reason,
            signalSource:
              card.kind === 'expiring'
                ? t('Cek otomatis bahan hampir kedaluwarsa', 'Automatic near-expiry stock check')
                : t('Cek otomatis riwayat kasir', 'Automatic sales history check'),
            potentialImpact:
              card.kind === 'expiring'
                ? t('Kurangi bahan terbuang', 'Reduce wasted stock')
                : t('+6–10 porsi dalam 7 hari', '+6–10 servings in 7 days'),
            scheduledDate: toDateStr(),
            caption: card.caption,
            status: 'Menunggu',
          });
          onToast(t(`Draf promo "${card.title}" ditambahkan.`, `Promo draft "${card.title}" added.`), 'success');
        }}
      />

      {/* Live Signal Alert for Low-Selling Menus */}
      {lowSellingMenus.length > 0 && (
        <SpotlightCard className="rounded-2xl border border-amber-600/25 dark:border-[#FBBF24]/25 bg-amber-500/10 backdrop-blur-md p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-amber-700 dark:text-[#FBBF24]">
              {t('Perlu didorong promo', 'Needs a promo push')}
            </p>
            <p className="mt-0.5 text-sm text-slate-900 dark:text-white">
              {t('Menu kurang laris: ', 'Slow-selling items: ')}
              {lowSellingMenus.map((x) => `${x.menu.name} (${x.qty} ${t('porsi', 'sold')})`).join(' · ')}
            </p>
          </div>
          <SpringButton
            onClick={() => handleCreateAutoCampaign(lowSellingMenus[0].menu, lowSellingMenus[0].qty)}
            className="rounded-xl border border-slate-900/15 dark:border-white/20 bg-white/75 dark:bg-white/12 px-3.5 py-2 text-xs font-bold text-slate-900 dark:text-white hover:bg-white dark:hover:bg-white/20 cursor-pointer whitespace-nowrap"
          >
            {t('Buat ide promo', 'Create promo idea')}
          </SpringButton>
        </SpotlightCard>
      )}

      {/* Campaign Cards */}
      <div className="grid gap-5 lg:grid-cols-2">
        {campaigns.map((c) => {
          const savedCount = graphicAssets.filter((a) => a.targetType === 'campaign' && a.targetId === c.id).length;
          const tone = c.status === 'Disetujui' ? 'success' : c.status === 'Ditolak' ? 'danger' : 'warn';
          return (
            <ScrollReveal key={c.id}>
              <TiltCard
                layout
                maxTilt={3.5}
                className="surface flex flex-col justify-between p-5 h-full"
              >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-[var(--accent)] font-semibold">
                    {c.triggerType === 'tren_medsos'
                      ? t('Tren media sosial', 'Social media trend')
                      : t('Menu kurang laris', 'Slow-selling menu')}{' '}
                    · {c.channel}
                  </span>
                  <StatusText tone={tone} label={labelCampaignStatus(c.status, lang)} />
                </div>

                <h2 className="mt-2 text-lg font-bold text-[var(--ink)]">{c.title}</h2>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[var(--ink-muted)]">
                  <span>
                    {t('Target:', 'Target:')} <strong className="text-[var(--ink)]">{c.targetMenuName}</strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDateByLang(c.scheduledDate, lang)}
                  </span>
                </div>

                <div className="mt-3.5 rounded-xl border border-slate-900/10 dark:border-white/10 bg-slate-900/[0.03] dark:bg-white/[0.04] p-3.5 text-sm">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">{t('Mengapa disarankan?', 'Why this idea?')}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">{c.reason}</p>
                  <p className="mt-2 text-[11px] text-[var(--ink-muted)]">
                    {t('Sumber:', 'Source:')} {c.signalSource} · {t('Perkiraan hasil:', 'Expected impact:')} {c.potentialImpact}
                  </p>
                </div>

                {c.references && c.references.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {c.references.map((ref, i) => (
                      <a
                        key={i}
                        href={ref.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-900/12 dark:border-white/14 bg-slate-900/[0.04] dark:bg-white/[0.05] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/[0.08] dark:hover:bg-white/[0.1]"
                      >
                        <span>{ref.platform}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ))}
                  </div>
                )}

                <div className="mt-3.5">
                  <p className="text-[11px] font-semibold text-[var(--ink-muted)] mb-1">
                    {t('Draf caption', 'Caption draft')}
                  </p>
                  <p className="whitespace-pre-line rounded-xl border border-slate-900/10 dark:border-white/12 bg-slate-100/90 dark:bg-[#0F111A]/75 p-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {c.caption}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 pt-3 border-t border-slate-900/10 dark:border-white/10">
                <SpringButton
                  onClick={() => setStudioCampaign(c)}
                  className="btn-coral inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 min-h-[44px] lg:min-h-0 text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  <Layers className="h-3.5 w-3.5" />
                  {t('Buat Poster', 'Create Poster')}{savedCount > 0 ? ` (${savedCount})` : ''}
                </SpringButton>
                <SpringButton
                  onClick={async () => {
                    const ok = await copyText(c.caption);
                    onToast(
                      ok ? t('Caption disalin.', 'Caption copied.') : t('Gagal menyalin caption.', 'Failed to copy caption.'),
                      ok ? 'success' : 'error'
                    );
                  }}
                  className="inline-flex items-center justify-center gap-1.5 btn-glass rounded-xl px-3 py-2 min-h-[44px] lg:min-h-0 text-xs font-semibold text-slate-900 dark:text-white hover:bg-slate-900/[0.08] dark:hover:bg-white/[0.12] cursor-pointer whitespace-nowrap"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {t('Salin', 'Copy')}
                </SpringButton>
                {c.status === 'Menunggu' && (
                  <>
                    <SpringButton
                      onClick={() => openApprove(c)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-600/30 dark:border-[#34D399]/30 bg-emerald-500/12 dark:bg-[#34D399]/15 px-3.5 py-2 min-h-[44px] lg:min-h-0 text-xs font-bold text-emerald-700 dark:text-[#34D399] hover:bg-emerald-500/20 dark:hover:bg-[#34D399]/25 cursor-pointer whitespace-nowrap"
                    >
                      <Check className="h-3.5 w-3.5" />
                      {t('Atur & setujui', 'Schedule & approve')}
                    </SpringButton>
                    <SpringButton
                      onClick={async () => {
                        const prevStatus = c.status;
                        await onUpdateCampaign({
                          campaign: c,
                          status: 'Ditolak',
                          scheduledDate: c.scheduledDate,
                          caption: c.caption,
                        });
                        onToast(
                          t(`Ide promo "${c.title}" ditolak.`, `Promo idea "${c.title}" rejected.`),
                          'info',
                          [
                            {
                              label: t('Urungkan', 'Undo'),
                              onClick: () => {
                                void onUpdateCampaign({
                                  campaign: { ...c, status: 'Ditolak' },
                                  status: prevStatus,
                                  scheduledDate: c.scheduledDate,
                                  caption: c.caption,
                                });
                              },
                            },
                          ]
                        );
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-900/12 dark:border-white/14 bg-slate-900/[0.04] dark:bg-white/[0.05] px-3 py-2 min-h-[44px] lg:min-h-0 text-xs font-semibold text-rose-700 dark:text-[#FB7185] hover:bg-[var(--danger-soft)] cursor-pointer whitespace-nowrap"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      {t('Tolak', 'Reject')}
                    </SpringButton>
                  </>
                )}
              </div>
              </TiltCard>
            </ScrollReveal>
          );
        })}
      </div>

      <SpringModal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={t('Atur jadwal & caption', 'Set schedule & caption')}
        subtitle={editing?.title}
      >
        <form onSubmit={handleApprove} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
              {t('Tanggal rencana tayang', 'Scheduled date')}
            </label>
            <input
              type="date"
              required
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
              className="glass-input w-full rounded-xl px-3 py-2 text-sm outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
              {t('Caption promo', 'Promo caption')}
            </label>
            <textarea
              rows={5}
              required
              maxLength={1200}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="glass-input w-full rounded-xl px-3 py-2 text-sm outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <SpringButton onClick={() => setEditing(null)} className="btn-glass rounded-xl px-4 py-2 text-sm font-semibold text-slate-900 dark:text-white hover:bg-slate-900/[0.08] dark:hover:bg-white/[0.12] cursor-pointer">
              {t('Batal', 'Cancel')}
            </SpringButton>
            <SpringButton type="submit" disabled={saving} className="btn-coral rounded-xl px-5 py-2 text-sm font-bold cursor-pointer">
              {saving ? t('Menyimpan…', 'Saving…') : t('Setujui promo', 'Approve promo')}
            </SpringButton>
          </div>
        </form>
      </SpringModal>

      {studioCampaign && (
        <LayeredSvgStudio
          open={Boolean(studioCampaign)}
          onClose={() => setStudioCampaign(null)}
          targetType="campaign"
          targetId={studioCampaign.id}
          targetTitle={studioCampaign.targetMenuName}
          defaultSubtitle={studioCampaign.title}
          defaultPriceText={studioCampaign.potentialImpact.split(' ')[0] || 'PROMO'}
          defaultCaption={studioCampaign.caption}
          businessName={businessName}
          userUid={userUid}
          savedAssets={graphicAssets}
          onSaveAsset={onSaveAsset}
          onDeleteAsset={onDeleteAsset}
          onNavigateToMarketing={onNavigate ? () => onNavigate('pemasaran') : undefined}
          onToast={onToast}
        />
      )}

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
          onNavigateToMarketing={onNavigate ? () => onNavigate('pemasaran') : undefined}
          onToast={onToast}
        />
      )}
    </div>
  );
}
