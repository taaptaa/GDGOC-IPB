import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Eye,
  EyeOff,
  Layers,
  Palette,
  Save,
  Sparkles,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import type { GraphicAspectRatio, GraphicAsset, GraphicTargetType } from '../types';
import {
  buildTemplateSvg,
  downloadSvgFile,
  extractSvgLayers,
  extractSvgTexts,
  moveSvgLayer,
  sanitizeSvg,
  toggleSvgLayerVisibility,
  updateSvgLayerColor,
  updateSvgText,
} from '../lib/svgStudio';
import { makeId } from '../lib/format';
import { SPRING_SNAPPY, SpringButton } from './MotionPrimitives';

const QUICK_SWATCHES = ['#111318', '#E85D2A', '#0E7A4D', '#B45F06', '#2563EB', '#FFFFFF', '#F7F8FA', '#FEF1EC'];

interface LayeredSvgStudioProps {
  open: boolean;
  onClose: () => void;
  targetType: GraphicTargetType;
  targetId: string;
  targetTitle: string;
  defaultSubtitle?: string;
  defaultPriceText?: string;
  businessName: string;
  userUid: string;
  savedAssets: GraphicAsset[];
  onSaveAsset: (asset: GraphicAsset) => Promise<void>;
  onDeleteAsset: (assetId: string) => Promise<void>;
  onToast: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

export function LayeredSvgStudio({
  open,
  onClose,
  targetType,
  targetId,
  targetTitle,
  defaultSubtitle = 'Racikan segar harian untuk menemani harimu',
  defaultPriceText = 'Rp24.000',
  businessName,
  userUid,
  savedAssets,
  onSaveAsset,
  onDeleteAsset,
  onToast,
}: LayeredSvgStudioProps) {
  const [aspectRatio, setAspectRatio] = useState<GraphicAspectRatio>(
    targetType === 'campaign' ? '4:5' : '4:3'
  );
  const [theme, setTheme] = useState<'studio-ember' | 'charcoal-gold' | 'matcha-clean' | 'daylight-minimal'>('studio-ember');
  const [activeAssetId, setActiveAssetId] = useState<string | null>(null);
  const [assetTitle, setAssetTitle] = useState(`${targetTitle} Poster`);
  const [svgCode, setSvgCode] = useState('');
  const [editorTab, setEditorTab] = useState<'layers' | 'text' | 'saved'>('layers');
  const [saving, setSaving] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiAvailable, setAiAvailable] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [aiError, setAiError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const matchingAssets = useMemo(
    () => savedAssets.filter((a) => a.targetType === targetType && a.targetId === targetId),
    [savedAssets, targetType, targetId]
  );

  useEffect(() => {
    if (!open) return;
    setAssetTitle(targetType === 'campaign' ? `Poster ${targetTitle}` : `Kartu ${targetTitle}`);
    setAiError('');
    setAiPrompt(
      targetType === 'campaign'
        ? `Poster promo modern untuk ${targetTitle} dari ${businessName}`
        : `Kartu menu dan stiker cup minimalis untuk ${targetTitle} (${defaultPriceText})`
    );
    const existing = matchingAssets[0];
    if (existing) {
      setActiveAssetId(existing.id);
      setAssetTitle(existing.title);
      setAspectRatio(existing.aspectRatio);
      setSvgCode(sanitizeSvg(existing.svgContent));
    } else {
      setActiveAssetId(null);
      setSvgCode(
        sanitizeSvg(
          buildTemplateSvg({
            title: targetTitle,
            subtitle: defaultSubtitle,
            badgeText: targetType === 'campaign' ? 'PROMO SPESIAL' : 'MENU ANDALAN',
            priceText: defaultPriceText,
            footerText: businessName,
            aspectRatio: targetType === 'campaign' ? '4:5' : '4:3',
            targetType,
            theme: 'studio-ember',
          })
        )
      );
    }

    fetch('/api/studio/capabilities')
      .then((r) => r.json())
      .then((data) => setAiAvailable(Boolean(data?.aiSvgLayeringAvailable)))
      .catch(() => setAiAvailable(false));
  }, [open, targetId, targetType]);

  const layers = useMemo(() => (svgCode ? extractSvgLayers(svgCode) : []), [svgCode]);
  const texts = useMemo(() => (svgCode ? extractSvgTexts(svgCode) : []), [svgCode]);
  const safePreview = useMemo(() => (svgCode ? sanitizeSvg(svgCode) : ''), [svgCode]);

  const applyTemplate = (
    nextTheme: typeof theme,
    nextRatio: GraphicAspectRatio = aspectRatio
  ) => {
    setTheme(nextTheme);
    setAspectRatio(nextRatio);
    setActiveAssetId(null);
    setSvgCode(
      sanitizeSvg(
        buildTemplateSvg({
          title: targetTitle,
          subtitle: defaultSubtitle,
          badgeText: targetType === 'campaign' ? 'PROMO SPESIAL' : 'MENU ANDALAN',
          priceText: defaultPriceText,
          footerText: businessName,
          aspectRatio: nextRatio,
          targetType,
          theme: nextTheme,
        })
      )
    );
  };

  const handleUploadSvg = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.svg')) {
      onToast('Silakan pilih file berekstensi .svg', 'error');
      return;
    }
    const raw = await file.text();
    const cleaned = sanitizeSvg(raw);
    if (!cleaned.includes('<svg')) {
      onToast('File SVG tidak valid atau kosong.', 'error');
      return;
    }
    setActiveAssetId(null);
    setAssetTitle(file.name.replace(/\.svg$/i, '').slice(0, 80));
    setSvgCode(cleaned);
    setEditorTab('layers');
    onToast('File SVG berhasil diimpor dan disanitasi.', 'success');
    e.target.value = '';
  };

  const handleAiGenerate = async () => {
    if (!aiPrompt.trim()) return;
    setGenerating(true);
    setAiError('');
    try {
      const res = await fetch('/api/svg/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: aiPrompt.trim(), aspectRatio, targetType }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data?.error || 'Pembuatan AI tidak tersedia saat ini.');
        return;
      }
      if (data?.svg) {
        setActiveAssetId(null);
        setSvgCode(sanitizeSvg(data.svg));
        setEditorTab('layers');
        onToast('Grafis SVG ber-layer berhasil dibuat.', 'success');
      }
    } catch {
      setAiError('Tidak dapat terhubung ke server pembuat SVG.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!svgCode) return;
    setSaving(true);
    try {
      const id = activeAssetId || makeId('svg');
      await onSaveAsset({
        id,
        title: assetTitle.trim().slice(0, 120) || `Desain ${targetTitle}`,
        targetType,
        targetId,
        aspectRatio,
        svgContent: sanitizeSvg(svgCode),
        createdBy: userUid,
      });
      setActiveAssetId(id);
      onToast('Desain SVG tersimpan ke ruang usaha.', 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menyimpan desain.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Studio Grafis SVG Ber-layer"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#05060A]/80 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            transition={SPRING_SNAPPY}
            className="relative z-10 flex h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-white/14 bg-gradient-to-b from-[#252838]/96 to-[#141622]/98 backdrop-blur-2xl shadow-[0_32px_88px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.1)]"
          >
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/12 px-5 py-3.5">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
                  <span>Studio Grafis SVG</span>
                  <span aria-hidden="true">·</span>
                  <span>{targetType === 'campaign' ? 'Pemasaran' : 'Takaran Menu'}</span>
                </div>
                <input
                  value={assetTitle}
                  onChange={(e) => setAssetTitle(e.target.value)}
                  maxLength={120}
                  aria-label="Judul desain SVG"
                  className="mt-0.5 w-full max-w-md bg-transparent font-display text-lg font-bold text-white outline-none border-b border-transparent focus:border-[#9AA6C0]"
                />
              </div>
              <div className="flex items-center gap-2">
                <input ref={fileRef} type="file" accept=".svg,image/svg+xml" className="hidden" onChange={handleUploadSvg} />
                <SpringButton
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 btn-glass rounded-xl px-3 py-2 text-xs font-semibold text-white hover:bg-white/[0.12] cursor-pointer whitespace-nowrap"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Impor SVG
                </SpringButton>
                <SpringButton
                  onClick={() => downloadSvgFile(assetTitle || 'laris-desain', svgCode)}
                  className="inline-flex items-center gap-1.5 btn-glass rounded-xl px-3 py-2 text-xs font-semibold text-white hover:bg-white/[0.12] cursor-pointer whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  Ekspor .svg
                </SpringButton>
                <SpringButton
                  disabled={saving}
                  onClick={handleSave}
                  className="btn-coral inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  <Save className="h-3.5 w-3.5" />
                  {saving ? 'Menyimpan…' : 'Simpan'}
                </SpringButton>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup studio"
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.08] text-[var(--ink-secondary)] hover:bg-white/[0.15] hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="grid flex-1 min-h-0 grid-cols-1 lg:grid-cols-[1fr_360px]">
              {/* Preview Canvas */}
              <div className="flex flex-col min-h-0 bg-[#0B0C14]/65 p-5 overflow-auto">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {(['1:1', '4:3', '4:5', '9:16'] as GraphicAspectRatio[]).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => applyTemplate(theme, r)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-mono-num font-semibold cursor-pointer transition-colors ${
                          aspectRatio === r
                            ? 'bg-gradient-to-r from-[#F4F7FC] to-[#CBD5E7] text-[#141622] shadow-[0_4px_12px_rgba(238,243,250,0.28)]'
                            : 'bg-white/[0.06] border border-white/12 text-[var(--ink-secondary)] hover:text-white hover:bg-white/[0.12]'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        { id: 'studio-ember', label: 'Ember' },
                        { id: 'charcoal-gold', label: 'Gelap' },
                        { id: 'matcha-clean', label: 'Jade' },
                        { id: 'daylight-minimal', label: 'Minimal' },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => applyTemplate(t.id)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                          theme === t.id
                            ? 'bg-[#4F5F76]/45 border border-[#9AA6C0]/45 text-[#EEF3FA]'
                            : 'bg-white/[0.06] border border-white/12 text-[var(--ink-secondary)] hover:text-white hover:bg-white/[0.12]'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-1 items-center justify-center rounded-2xl border border-white/10 bg-[radial-gradient(rgba(255,255,255,0.1)_1px,transparent_1px)] [background-size:18px_18px] bg-[#080910]/80 p-6 min-h-[340px]">
                  <motion.div
                    key={aspectRatio + theme}
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={SPRING_SNAPPY}
                    className="w-full max-w-[420px] overflow-hidden rounded-xl shadow-[0_22px_56px_rgba(0,0,0,0.58)] [&_svg]:block [&_svg]:h-auto [&_svg]:w-full"
                    // Safe: sanitized by DOMPurify with { USE_PROFILES: { svg: true } }
                    dangerouslySetInnerHTML={{ __html: safePreview }}
                  />
                </div>

                {/* Optional AI Generator bar */}
                <div className="mt-4 surface-subtle p-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#CBD5E7] shrink-0" />
                    <input
                      value={aiPrompt}
                      onChange={(e) => setAiPrompt(e.target.value)}
                      placeholder="Deskripsikan poster atau stiker SVG yang ingin dibuat…"
                      className="flex-1 min-w-[180px] text-sm bg-transparent outline-none text-white placeholder:text-[var(--ink-muted)]"
                    />
                    <SpringButton
                      disabled={generating}
                      onClick={handleAiGenerate}
                      className="rounded-lg border border-white/20 bg-white/12 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-white/20 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                    >
                      {generating ? 'Membuat…' : 'Buat dengan AI'}
                    </SpringButton>
                  </div>
                  {!aiAvailable && !aiError && (
                    <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
                      Mode Template &amp; Impor SVG aktif. Untuk pembuatan otomatis dari teks dengan AI, tambahkan API key berbayar di panel Settings &gt; Secrets.
                    </p>
                  )}
                  {aiError && <p className="mt-1.5 text-xs text-[#FB7185]">{aiError}</p>}
                </div>
              </div>

              {/* Inspector Panel */}
              <div className="flex flex-col min-h-0 border-t lg:border-t-0 lg:border-l border-white/10 bg-[#12141E]/85">
                <div className="flex border-b border-white/10 px-3 pt-2">
                  {[
                    { id: 'layers' as const, label: 'Layer', icon: Layers, count: layers.length },
                    { id: 'text' as const, label: 'Teks', icon: Type, count: texts.length },
                    { id: 'saved' as const, label: 'Tersimpan', icon: Save, count: matchingAssets.length },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const active = editorTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setEditorTab(tab.id)}
                        className={`relative flex-1 flex items-center justify-center gap-1.5 pb-2.5 pt-1.5 text-xs font-semibold cursor-pointer ${
                          active ? 'text-white' : 'text-[var(--ink-muted)] hover:text-white'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{tab.label}</span>
                        <span className="font-mono-num text-[11px] opacity-70">{tab.count}</span>
                        {active && (
                          <motion.span
                            layoutId="svg-studio-tab"
                            transition={SPRING_SNAPPY}
                            className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-gradient-to-r from-[#EEF3FA] to-[#9AA6C0]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {editorTab === 'layers' && (
                    <>
                      {layers.length === 0 ? (
                        <p className="text-sm text-[var(--ink-muted)]">
                          Belum ada grup &lt;g&gt; yang terdeteksi. Gunakan template atau unggah SVG berlapis.
                        </p>
                      ) : (
                        [...layers].reverse().map((layer, revIdx) => (
                          <motion.div
                            key={layer.id}
                            layout
                            transition={SPRING_SNAPPY}
                            className="surface-subtle p-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <p className={`text-sm font-semibold truncate ${layer.visible ? 'text-white' : 'text-[var(--ink-muted)] line-through'}`}>
                                  {layer.label}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  title="Geser ke atas"
                                  disabled={revIdx === 0}
                                  onClick={() => setSvgCode((prev) => moveSvgLayer(prev, layer.id, 'up'))}
                                  className="rounded-lg p-1.5 text-[var(--ink-secondary)] hover:bg-white/12 hover:text-white disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  title="Geser ke bawah"
                                  disabled={revIdx === layers.length - 1}
                                  onClick={() => setSvgCode((prev) => moveSvgLayer(prev, layer.id, 'down'))}
                                  className="rounded-lg p-1.5 text-[var(--ink-secondary)] hover:bg-white/12 hover:text-white disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  title={layer.visible ? 'Sembunyikan layer' : 'Tampilkan layer'}
                                  onClick={() => setSvgCode((prev) => toggleSvgLayerVisibility(prev, layer.id))}
                                  className="rounded-lg p-1.5 text-[var(--ink-secondary)] hover:bg-white/12 hover:text-white cursor-pointer"
                                >
                                  {layer.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                                </button>
                              </div>
                            </div>
                            <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
                              <Palette className="h-3.5 w-3.5 text-[var(--ink-muted)] mr-0.5" />
                              <input
                                type="color"
                                value={layer.fill}
                                onChange={(e) => setSvgCode((prev) => updateSvgLayerColor(prev, layer.id, e.target.value))}
                                aria-label={`Warna ${layer.label}`}
                                className="h-6 w-6 rounded cursor-pointer border border-[var(--border)] bg-transparent p-0"
                              />
                              {QUICK_SWATCHES.map((sw) => (
                                <button
                                  key={sw}
                                  type="button"
                                  onClick={() => setSvgCode((prev) => updateSvgLayerColor(prev, layer.id, sw))}
                                  aria-label={`Ubah warna ke ${sw}`}
                                  style={{ backgroundColor: sw }}
                                  className="h-5 w-5 rounded-full border border-[var(--border-strong)] cursor-pointer hover:scale-110 transition-transform"
                                />
                              ))}
                            </div>
                          </motion.div>
                        ))
                      )}
                    </>
                  )}

                  {editorTab === 'text' && (
                    <>
                      {texts.length === 0 ? (
                        <p className="text-sm text-[var(--ink-muted)]">
                          Tidak ada elemen &lt;text&gt; di dalam desain ini.
                        </p>
                      ) : (
                        texts.map((t) => (
                          <div key={t.index}>
                            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                              Teks #{t.index + 1}
                            </label>
                            <input
                              value={t.text}
                              onChange={(e) => setSvgCode((prev) => updateSvgText(prev, t.index, e.target.value))}
                              className="glass-input w-full rounded-xl px-3 py-2 text-sm outline-none"
                            />
                          </div>
                        ))
                      )}
                    </>
                  )}

                  {editorTab === 'saved' && (
                    <>
                      {matchingAssets.length === 0 ? (
                        <p className="text-sm text-[var(--ink-muted)]">
                          Belum ada desain tersimpan untuk item ini. Klik <strong className="text-white">Simpan</strong> untuk menyimpan versi saat ini.
                        </p>
                      ) : (
                        matchingAssets.map((asset) => (
                          <div
                            key={asset.id}
                            className={`rounded-xl border p-3 transition-colors ${
                              activeAssetId === asset.id
                                ? 'border-[#9AA6C0]/60 bg-[#4F5F76]/30'
                                : 'border-white/12 bg-white/[0.05]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveAssetId(asset.id);
                                  setAssetTitle(asset.title);
                                  setAspectRatio(asset.aspectRatio);
                                  setSvgCode(sanitizeSvg(asset.svgContent));
                                }}
                                className="min-w-0 flex-1 text-left cursor-pointer"
                              >
                                <p className="text-sm font-semibold text-white truncate">{asset.title}</p>
                                <p className="text-xs text-[var(--ink-muted)] font-mono-num">{asset.aspectRatio}</p>
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await onDeleteAsset(asset.id);
                                  if (activeAssetId === asset.id) setActiveAssetId(null);
                                  onToast('Desain SVG dihapus.', 'info');
                                }}
                                aria-label="Hapus desain"
                                className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-white/12 hover:text-[#FB7185] cursor-pointer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
