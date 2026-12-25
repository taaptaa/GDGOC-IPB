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
  formatDateId,
  formatRp,
  makeId,
  toDateStr,
} from '../lib/format';
import { LayeredSvgStudio } from './LayeredSvgStudio';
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

export function TakaranMenuPage({
  menus,
  ingredients,
  businessName,
  userUid,
  graphicAssets,
  onUpdateMenu,
  onSaveAsset,
  onDeleteAsset,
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
  onToast: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}) {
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
      onToast(`Takaran & harga ${editing.name} diperbarui.`, 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal memperbarui menu.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <MaskReveal trigger="mount" duration={0.6}>
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--ink)]">Takaran menu</h1>
          <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
            Atur komposisi resep, pantau HPP &amp; margin bersih per porsi, serta buka Studio Desain SVG untuk membuat kartu atau stiker menu.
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
                    <span>{menu.category}</span>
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
                    HPP <AnimatedNumber value={cogs} formatter={formatRp} duration={650} /> · Laba{' '}
                    <AnimatedNumber value={margin} formatter={formatRp} duration={650} /> / porsi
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

              <div className="flex gap-2 border-t border-white/10 p-3.5 bg-white/[0.03]">
                <SpringButton
                  onClick={() => openEdit(menu)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 btn-glass rounded-xl px-3 py-2 text-xs font-semibold text-white hover:bg-white/[0.12] cursor-pointer whitespace-nowrap"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Ubah takaran
                </SpringButton>
                <SpringButton
                  onClick={() => setStudioMenu(menu)}
                  className="btn-coral flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  <Layers className="h-3.5 w-3.5" />
                  Studio SVG{savedCount > 0 ? ` (${savedCount})` : ''}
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
        title="Ubah harga & takaran"
        subtitle={editing?.name}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
              Harga jual (Rp)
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
              Perubahan hanya berlaku untuk transaksi baru dan tidak mengubah struk lama.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--ink-secondary)]">Komposisi resep</span>
              <button
                type="button"
                onClick={() =>
                  setRecipe((prev) => [...prev, { ingredientId: ingredients[0]?.id || '', qty: 10 }])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#CBD5E7] hover:text-white hover:underline cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah bahan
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
                    className="text-[var(--ink-muted)] hover:text-[#FB7185] cursor-pointer p-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <SpringButton onClick={() => setEditing(null)} className="btn-glass rounded-xl px-4 py-2 text-sm font-semibold text-white hover:bg-white/[0.12] cursor-pointer">
              Batal
            </SpringButton>
            <SpringButton type="submit" disabled={saving} className="btn-coral rounded-xl px-5 py-2 text-sm font-bold cursor-pointer">
              {saving ? 'Menyimpan…' : 'Simpan resep'}
            </SpringButton>
          </div>
        </form>
      </SpringModal>

      {/* Studio SVG for Menu */}
      {studioMenu && (
        <LayeredSvgStudio
          open={Boolean(studioMenu)}
          onClose={() => setStudioMenu(null)}
          targetType="menu"
          targetId={studioMenu.id}
          targetTitle={studioMenu.name}
          defaultSubtitle={`${studioMenu.category} · Dibuat segar saat dipesan`}
          defaultPriceText={formatRp(studioMenu.price)}
          businessName={businessName}
          userUid={userUid}
          savedAssets={graphicAssets}
          onSaveAsset={onSaveAsset}
          onDeleteAsset={onDeleteAsset}
          onToast={onToast}
        />
      )}
    </div>
  );
}

export function PemasaranPage({
  campaigns,
  menus,
  transactions,
  businessName,
  userUid,
  graphicAssets,
  onUpdateCampaign,
  onCreateCampaign,
  onSaveAsset,
  onDeleteAsset,
  onToast,
}: {
  campaigns: Campaign[];
  menus: MenuItem[];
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
  onToast: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}) {
  const [editing, setEditing] = useState<Campaign | null>(null);
  const [scheduledDate, setScheduledDate] = useState('');
  const [caption, setCaption] = useState('');
  const [saving, setSaving] = useState(false);
  const [studioCampaign, setStudioCampaign] = useState<Campaign | null>(null);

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
      onToast('Kampanye disetujui dan dijadwalkan.', 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menyetujui kampanye.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateAutoCampaign = async (menu: MenuItem, soldQty: number) => {
    await onCreateCampaign({
      id: makeId('cmp'),
      title: `Dorong Penjualan ${menu.name}`,
      triggerType: 'penurunan_penjualan',
      channel: 'Instagram Story & Poster Kasir',
      targetMenuId: menu.id,
      targetMenuName: menu.name,
      reason: `Menu ${menu.name} hanya terjual ${soldQty} porsi pada catatan transaksi aktif.`,
      signalSource: 'Analisa otomatis riwayat transaksi kasir',
      potentialImpact: '+6–10 porsi dalam 7 hari',
      scheduledDate: toDateStr(),
      caption: `Sudah coba ${menu.name} hari ini? Rasakan racikan spesial dari ${businessName}. Pesan sekarang langsung di kasir!`,
      status: 'Menunggu',
      references: [
        {
          platform: 'Instagram',
          label: `Inspirasi konten ${menu.name}`,
          url: `https://www.instagram.com/explore/tags/${menu.name.toLowerCase().replace(/[^a-z0-9]/g, '')}/`,
        },
      ],
    });
    onToast(`Draft kampanye untuk ${menu.name} dibuat.`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <MaskReveal trigger="mount" duration={0.6}>
          <div>
            <h1 className="text-2xl font-extrabold text-[var(--ink)]">Pemasaran</h1>
            <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
              Setiap kampanye dipicu oleh data penjualan rendah atau tren media sosial, lengkap dengan Studio Poster SVG ber-layer.
            </p>
          </div>
        </MaskReveal>
      </div>

      {/* Live Signal Alert for Low-Selling Menus */}
      {lowSellingMenus.length > 0 && (
        <SpotlightCard className="rounded-2xl border border-[#FBBF24]/25 bg-[#FBBF24]/10 backdrop-blur-md p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#FBBF24]">Sinyal kondisi 1 · Perlu dorongan promo</p>
            <p className="mt-0.5 text-sm text-white">
              Menu dengan penjualan rendah: {lowSellingMenus.map((x) => `${x.menu.name} (${x.qty} porsi)`).join(' · ')}
            </p>
          </div>
          <SpringButton
            onClick={() => handleCreateAutoCampaign(lowSellingMenus[0].menu, lowSellingMenus[0].qty)}
            className="rounded-xl border border-white/20 bg-white/12 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20 cursor-pointer whitespace-nowrap"
          >
            Buat ide kampanye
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
                    {c.triggerType === 'tren_medsos' ? 'Tren media sosial' : 'Menu menurun / sepi'} · {c.channel}
                  </span>
                  <StatusText tone={tone} label={c.status} />
                </div>

                <h2 className="mt-2 text-lg font-bold text-[var(--ink)]">{c.title}</h2>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[var(--ink-muted)]">
                  <span>Target: <strong className="text-[var(--ink)]">{c.targetMenuName}</strong></span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDateId(c.scheduledDate)}
                  </span>
                </div>

                <div className="mt-3.5 rounded-xl border border-white/10 bg-white/[0.04] p-3.5 text-sm">
                  <p className="text-xs font-bold text-white">Mengapa disarankan?</p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">{c.reason}</p>
                  <p className="mt-2 text-[11px] text-[var(--ink-muted)]">
                    Sumber: {c.signalSource} · Potensi: {c.potentialImpact}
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
                        className="inline-flex items-center gap-1 rounded-lg border border-white/14 bg-white/[0.05] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)] hover:text-white hover:bg-white/[0.1]"
                      >
                        <span>{ref.platform}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ))}
                  </div>
                )}

                <div className="mt-3.5">
                  <p className="text-[11px] font-semibold text-[var(--ink-muted)] mb-1">Draf caption</p>
                  <p className="whitespace-pre-line rounded-xl border border-white/12 bg-[#0F111A]/75 p-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {c.caption}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 pt-3 border-t border-white/10">
                <SpringButton
                  onClick={() => setStudioCampaign(c)}
                  className="btn-coral inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  <Layers className="h-3.5 w-3.5" />
                  Studio Poster SVG{savedCount > 0 ? ` (${savedCount})` : ''}
                </SpringButton>
                <SpringButton
                  onClick={async () => {
                    const ok = await copyText(c.caption);
                    onToast(ok ? 'Caption disalin.' : 'Gagal menyalin caption.', ok ? 'success' : 'error');
                  }}
                  className="inline-flex items-center gap-1.5 btn-glass rounded-xl px-3 py-2 text-xs font-semibold text-white hover:bg-white/[0.12] cursor-pointer whitespace-nowrap"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Salin
                </SpringButton>
                {c.status === 'Menunggu' && (
                  <>
                    <SpringButton
                      onClick={() => openApprove(c)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#34D399]/30 bg-[#34D399]/15 px-3.5 py-2 text-xs font-bold text-[#34D399] hover:bg-[#34D399]/25 cursor-pointer whitespace-nowrap"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Atur &amp; setujui
                    </SpringButton>
                    <SpringButton
                      onClick={async () => {
                        await onUpdateCampaign({
                          campaign: c,
                          status: 'Ditolak',
                          scheduledDate: c.scheduledDate,
                          caption: c.caption,
                        });
                        onToast('Kampanye ditolak.', 'info');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/14 bg-white/[0.05] px-3 py-2 text-xs font-semibold text-[#FB7185] hover:bg-[var(--danger-soft)] cursor-pointer whitespace-nowrap"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Tolak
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
        title="Atur jadwal & caption"
        subtitle={editing?.title}
      >
        <form onSubmit={handleApprove} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
              Tanggal rencana tayang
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
              Caption promosi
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
            <SpringButton onClick={() => setEditing(null)} className="btn-glass rounded-xl px-4 py-2 text-sm font-semibold text-white hover:bg-white/[0.12] cursor-pointer">
              Batal
            </SpringButton>
            <SpringButton type="submit" disabled={saving} className="btn-coral rounded-xl px-5 py-2 text-sm font-bold cursor-pointer">
              {saving ? 'Menyimpan…' : 'Setujui kampanye'}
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
          businessName={businessName}
          userUid={userUid}
          savedAssets={graphicAssets}
          onSaveAsset={onSaveAsset}
          onDeleteAsset={onDeleteAsset}
          onToast={onToast}
        />
      )}
    </div>
  );
}
