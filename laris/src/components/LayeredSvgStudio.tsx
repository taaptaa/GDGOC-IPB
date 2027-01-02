import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  Eye,
  EyeOff,
  Layers,
  MessageSquareText,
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
import { copyText, makeId } from '../lib/format';
import { SPRING_SNAPPY, SpringButton } from './MotionPrimitives';
import { useLanguage } from '../lib/i18n';

const QUICK_SWATCHES = ['#111318', '#E85D2A', '#0E7A4D', '#B45F06', '#2563EB', '#FFFFFF', '#F7F8FA', '#FEF1EC'];

interface LayeredSvgStudioProps {
  open: boolean;
  onClose: () => void;
  targetType: GraphicTargetType;
  targetId: string;
  targetTitle: string;
  defaultSubtitle?: string;
  defaultPriceText?: string;
  defaultBadgeText?: string;
  defaultCaption?: string;
  businessName: string;
  userUid: string;
  savedAssets: GraphicAsset[];
  onSaveAsset: (asset: GraphicAsset) => Promise<void>;
  onDeleteAsset: (assetId: string) => Promise<void>;
  onNavigateToMarketing?: () => void;
  onToast: import('../types').ToastFn;
}

export function LayeredSvgStudio({
  open,
  onClose,
  targetType,
  targetId,
  targetTitle,
  defaultSubtitle = 'Racikan segar harian untuk menemani harimu',
  defaultPriceText = 'Rp24.000',
  defaultBadgeText,
  defaultCaption = '',
  businessName,
  userUid,
  savedAssets,
  onSaveAsset,
  onDeleteAsset,
  onNavigateToMarketing,
  onToast,
}: LayeredSvgStudioProps) {
  const { t } = useLanguage();
  const [aspectRatio, setAspectRatio] = useState<GraphicAspectRatio>(
    targetType === 'campaign' ? '4:5' : '4:3'
  );
  const [theme, setTheme] = useState<'studio-ember' | 'charcoal-gold' | 'matcha-clean' | 'daylight-minimal'>('studio-ember');
  const [activeAssetId, setActiveAssetId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  const [assetTitle, setAssetTitle] = useState(`${targetTitle} Poster`);
  const [svgCode, setSvgCode] = useState('');
  const [captionText, setCaptionText] = useState(defaultCaption);
  const [editorTab, setEditorTab] = useState<'layers' | 'text' | 'caption' | 'saved'>('layers');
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
    setAssetTitle(
      targetType === 'campaign'
        ? t(`Poster ${targetTitle}`, `${targetTitle} Poster`)
        : t(`Kartu ${targetTitle}`, `${targetTitle} Card`)
    );
    setCaptionText(defaultCaption || '');
    setAiError('');
    setAiPrompt(
      targetType === 'campaign'
        ? t(`Poster promo modern untuk ${targetTitle} dari ${businessName}`, `Modern promo poster for ${targetTitle} by ${businessName}`)
        : t(`Kartu menu dan stiker cup minimalis untuk ${targetTitle} (${defaultPriceText})`, `Minimal menu card and cup sticker for ${targetTitle} (${defaultPriceText})`)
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
            badgeText:
              defaultBadgeText ||
              (targetType === 'campaign' ? t('PROMO SPESIAL', 'SPECIAL PROMO') : t('MENU ANDALAN', 'BEST SELLER')),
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
          badgeText:
            defaultBadgeText ||
            (targetType === 'campaign' ? t('PROMO SPESIAL', 'SPECIAL PROMO') : t('MENU ANDALAN', 'BEST SELLER')),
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
      onToast(t('Silakan pilih file berakhiran .svg', 'Please choose a .svg file'), 'error');
      return;
    }
    const raw = await file.text();
    const cleaned = sanitizeSvg(raw);
    if (!cleaned.includes('<svg')) {
      onToast(t('File gambar tidak valid atau kosong.', 'Invalid or empty SVG file.'), 'error');
      return;
    }
    setActiveAssetId(null);
    setAssetTitle(file.name.replace(/\.svg$/i, '').slice(0, 80));
    setSvgCode(cleaned);
    setEditorTab('layers');
    onToast(t('Poster berhasil dibuka.', 'SVG file imported.'), 'success');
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
        setAiError(data?.error || t('Pembuatan otomatis belum tersedia saat ini.', 'Auto generation is unavailable right now.'));
        return;
      }
      if (data?.svg) {
        setActiveAssetId(null);
        setSvgCode(sanitizeSvg(data.svg));
        setEditorTab('layers');
        onToast(t('Poster baru berhasil dibuat.', 'New poster generated.'), 'success');
      }
    } catch {
      setAiError(t('Tidak dapat terhubung ke server pembuat poster.', 'Could not connect to the poster generator server.'));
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
        title: assetTitle.trim().slice(0, 120) || t(`Desain ${targetTitle}`, `${targetTitle} Design`),
        targetType,
        targetId,
        aspectRatio,
        svgContent: sanitizeSvg(svgCode),
        createdBy: userUid,
      });
      setActiveAssetId(id);
      onToast(
        t('Poster tersimpan di usaha Anda.', 'Poster saved to your business.'),
        'success',
        onNavigateToMarketing
          ? [
              {
                label: t('Lihat di Pemasaran', 'View in Marketing'),
                onClick: () => {
                  onClose();
                  onNavigateToMarketing();
                },
              },
            ]
          : undefined
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : t('Gagal menyimpan poster.', 'Failed to save poster.'), 'error');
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
          aria-label={t('Studio Poster Promo', 'Promo Poster Studio')}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/45 dark:bg-[#05060A]/80 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            transition={SPRING_SNAPPY}
            className="relative z-10 flex h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-slate-900/12 dark:border-white/14 bg-gradient-to-b from-white/97 to-[#F1F5FB]/98 dark:from-[#252838]/96 dark:to-[#141622]/98 backdrop-blur-2xl shadow-[0_32px_88px_rgba(15,23,42,0.22)] dark:shadow-[0_32px_88px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.1)]"
          >
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-900/10 dark:border-white/12 px-5 py-3.5">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
                  <span>{t('Studio Poster Promo', 'Promo Poster Studio')}</span>
                  <span aria-hidden="true">·</span>
                  <span>{targetType === 'campaign' ? t('Pemasaran', 'Marketing') : t('Takaran Menu', 'Menu Recipes')}</span>
                </div>
                <input
                  value={assetTitle}
                  onChange={(e) => setAssetTitle(e.target.value)}
                  maxLength={120}
                  aria-label={t('Judul poster', 'Poster title')}
                  className="mt-0.5 w-full max-w-md bg-transparent font-display text-lg font-bold text-slate-900 dark:text-white outline-none border-b border-transparent focus:border-slate-500 dark:focus:border-[#9AA6C0]"
                />
              </div>
              <div className="flex items-center gap-2">
                <input ref={fileRef} type="file" accept=".svg,image/svg+xml" className="hidden" onChange={handleUploadSvg} />
                <SpringButton
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 btn-glass rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white hover:bg-slate-900/[0.08] dark:hover:bg-white/[0.12] cursor-pointer whitespace-nowrap"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {t('Buka SVG', 'Import SVG')}
                </SpringButton>
                <SpringButton
                  onClick={() => downloadSvgFile(assetTitle || 'laris-poster', svgCode)}
                  className="inline-flex items-center gap-1.5 btn-glass rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white hover:bg-slate-900/[0.08] dark:hover:bg-white/[0.12] cursor-pointer whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  {t('Unduh Poster', 'Download Poster')}
                </SpringButton>
                <SpringButton
                  disabled={saving}
                  onClick={handleSave}
                  className="btn-coral inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  <Save className="h-3.5 w-3.5" />
                  {saving ? t('Menyimpan…', 'Saving…') : t('Simpan', 'Save')}
                </SpringButton>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t('Tutup studio poster', 'Close poster studio')}
                  className="flex h-11 w-11 lg:h-9 lg:w-9 items-center justify-center rounded-xl bg-slate-900/[0.06] dark:bg-white/[0.08] text-[var(--ink-secondary)] hover:bg-slate-900/[0.12] dark:hover:bg-white/[0.15] hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="grid flex-1 min-h-0 grid-cols-1 lg:grid-cols-[1fr_360px]">
              {/* Preview Canvas */}
              <div className="flex flex-col min-h-0 bg-slate-100/90 dark:bg-[#0B0C14]/65 p-5 overflow-auto">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {(['1:1', '4:3', '4:5', '9:16'] as GraphicAspectRatio[]).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => applyTemplate(theme, r)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-mono-num font-semibold cursor-pointer transition-colors ${
                          aspectRatio === r
                            ? 'bg-gradient-to-r from-slate-800 to-slate-900 text-white dark:from-[#F4F7FC] dark:to-[#CBD5E7] dark:text-[#141622] shadow-[0_4px_12px_rgba(15,23,42,0.18)] dark:shadow-[0_4px_12px_rgba(238,243,250,0.28)]'
                            : 'bg-white/80 dark:bg-white/[0.06] border border-slate-900/12 dark:border-white/12 text-[var(--ink-secondary)] hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-white/[0.12]'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        { id: 'studio-ember', label: t('Hangat', 'Warm') },
                        { id: 'charcoal-gold', label: t('Gelap', 'Dark') },
                        { id: 'matcha-clean', label: t('Hijau', 'Green') },
                        { id: 'daylight-minimal', label: t('Terang', 'Light') },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => applyTemplate(t.id)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                          theme === t.id
                            ? 'bg-slate-900/12 dark:bg-[#4F5F76]/45 border border-slate-900/25 dark:border-[#9AA6C0]/45 text-slate-900 dark:text-[#EEF3FA]'
                            : 'bg-white/80 dark:bg-white/[0.06] border border-slate-900/12 dark:border-white/12 text-[var(--ink-secondary)] hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-white/[0.12]'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-1 items-center justify-center rounded-2xl border border-slate-900/10 dark:border-white/10 bg-[radial-gradient(rgba(15,23,42,0.12)_1px,transparent_1px)] dark:bg-[radial-gradient(rgba(255,255,255,0.1)_1px,transparent_1px)] [background-size:18px_18px] bg-[#E6ECF5]/80 dark:bg-[#080910]/80 p-6 min-h-[340px]">
                  <motion.div
                    key={aspectRatio + theme}
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={SPRING_SNAPPY}
                    className="w-full max-w-[420px] overflow-hidden rounded-xl shadow-[0_20px_48px_rgba(15,23,42,0.22)] dark:shadow-[0_22px_56px_rgba(0,0,0,0.58)] [&_svg]:block [&_svg]:h-auto [&_svg]:w-full"
                    // Safe: sanitized by DOMPurify with { USE_PROFILES: { svg: true } }
                    dangerouslySetInnerHTML={{ __html: safePreview }}
                  />
                </div>

                {/* Optional AI Generator bar */}
                <div className="mt-4 surface-subtle p-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Sparkles className="h-4 w-4 text-slate-600 dark:text-[#CBD5E7] shrink-0" />
                    <input
                      value={aiPrompt}
                      onChange={(e) => setAiPrompt(e.target.value)}
                      placeholder={t('Tulis ide poster atau stiker yang ingin dibuat…', 'Describe the poster or sticker you want…')}
                      className="flex-1 min-w-[180px] text-sm bg-transparent outline-none text-slate-900 dark:text-white placeholder:text-[var(--ink-muted)]"
                    />
                    <SpringButton
                      disabled={generating}
                      onClick={handleAiGenerate}
                      className="rounded-lg border border-slate-900/14 dark:border-white/20 bg-white/85 dark:bg-white/12 px-3.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-white hover:bg-white dark:hover:bg-white/20 disabled:opacity-60 cursor-pointer whitespace-nowrap"
                    >
                      {generating ? t('Membuat…', 'Creating…') : t('Buat Otomatis', 'Auto Create')}
                    </SpringButton>
                  </div>
                  {!aiAvailable && !aiError && (
                    <p className="mt-1.5 text-xs text-[var(--ink-muted)]">
                      {t(
                        'Template siap pakai & unggah poster aktif. Pilih tema atau ubah tulisan di panel kanan.',
                        'Ready templates & SVG import are active. Pick a theme or edit text in the right panel.'
                      )}
                    </p>
                  )}
                  {aiError && <p className="mt-1.5 text-xs text-rose-700 dark:text-[#FB7185]">{aiError}</p>}
                </div>
              </div>

              {/* Inspector Panel */}
              <div className="flex flex-col min-h-0 border-t lg:border-t-0 lg:border-l border-slate-900/10 dark:border-white/10 bg-white/85 dark:bg-[#12141E]/85">
                <div className="flex border-b border-slate-900/10 dark:border-white/10 px-3 pt-2">
                  {[
                    { id: 'layers' as const, label: t('Bagian', 'Layers'), icon: Layers, count: layers.length },
                    { id: 'text' as const, label: t('Teks', 'Text'), icon: Type, count: texts.length },
                    { id: 'caption' as const, label: 'Caption', icon: MessageSquareText, count: captionText.trim() ? 1 : 0 },
                    { id: 'saved' as const, label: t('Tersimpan', 'Saved'), icon: Save, count: matchingAssets.length },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const active = editorTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setEditorTab(tab.id)}
                        className={`relative flex-1 flex items-center justify-center gap-1.5 pb-2.5 pt-1.5 text-xs font-semibold cursor-pointer ${
                          active ? 'text-slate-900 dark:text-white' : 'text-[var(--ink-muted)] hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{tab.label}</span>
                        <span className="font-mono-num text-[11px] opacity-70">{tab.count}</span>
                        {active && (
                          <motion.span
                            layoutId="svg-studio-tab"
                            transition={SPRING_SNAPPY}
                            className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-gradient-to-r from-slate-800 to-slate-500 dark:from-[#EEF3FA] dark:to-[#9AA6C0]"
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
                          {t(
                            'Belum ada bagian poster yang terdeteksi. Gunakan tema bawaan atau unggah file poster.',
                            'No layers found yet. Use a built-in theme or upload an SVG poster.'
                          )}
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
                                <p className={`text-sm font-semibold truncate ${layer.visible ? 'text-slate-900 dark:text-white' : 'text-[var(--ink-muted)] line-through'}`}>
                                  {layer.label}
                                </p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  title={t('Geser ke atas', 'Move up')}
                                  disabled={revIdx === 0}
                                  onClick={() => setSvgCode((prev) => moveSvgLayer(prev, layer.id, 'up'))}
                                  className="rounded-lg p-1.5 text-[var(--ink-secondary)] hover:bg-slate-900/[0.08] dark:hover:bg-white/12 hover:text-slate-900 dark:hover:text-white disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  title={t('Geser ke bawah', 'Move down')}
                                  disabled={revIdx === layers.length - 1}
                                  onClick={() => setSvgCode((prev) => moveSvgLayer(prev, layer.id, 'down'))}
                                  className="rounded-lg p-1.5 text-[var(--ink-secondary)] hover:bg-slate-900/[0.08] dark:hover:bg-white/12 hover:text-slate-900 dark:hover:text-white disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  title={layer.visible ? t('Sembunyikan', 'Hide') : t('Tampilkan', 'Show')}
                                  onClick={() => setSvgCode((prev) => toggleSvgLayerVisibility(prev, layer.id))}
                                  className="rounded-lg p-1.5 text-[var(--ink-secondary)] hover:bg-slate-900/[0.08] dark:hover:bg-white/12 hover:text-slate-900 dark:hover:text-white cursor-pointer"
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
                                aria-label={t(`Warna ${layer.label}`, `${layer.label} color`)}
                                className="h-6 w-6 rounded cursor-pointer border border-[var(--border)] bg-transparent p-0"
                              />
                              {QUICK_SWATCHES.map((sw) => (
                                <button
                                  key={sw}
                                  type="button"
                                  onClick={() => setSvgCode((prev) => updateSvgLayerColor(prev, layer.id, sw))}
                                  aria-label={t(`Ubah warna ke ${sw}`, `Set color to ${sw}`)}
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
                          {t('Tidak ada tulisan di dalam poster ini.', 'No text elements found in this poster.')}
                        </p>
                      ) : (
                        texts.map((item) => (
                          <div key={item.index}>
                            <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1">
                              {t(`Teks #${item.index + 1}`, `Text #${item.index + 1}`)}
                            </label>
                            <input
                              value={item.text}
                              onChange={(e) => setSvgCode((prev) => updateSvgText(prev, item.index, e.target.value))}
                              className="glass-input w-full rounded-xl px-3 py-2 text-sm outline-none"
                            />
                          </div>
                        ))
                      )}
                    </>
                  )}

                  {editorTab === 'caption' && (
                    <div className="space-y-3">
                      <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                        {t(
                          'Caption promo siap diubah dan langsung disalin ke Instagram, WhatsApp Story, atau TikTok.',
                          'Ready promo caption to edit and copy straight to Instagram, WhatsApp Story, or TikTok.'
                        )}
                      </p>
                      <textarea
                        rows={8}
                        maxLength={1200}
                        value={captionText}
                        onChange={(e) => setCaptionText(e.target.value)}
                        placeholder={t('Tulis caption promo untuk poster ini…', 'Write a promo caption for this poster…')}
                        className="glass-input w-full rounded-xl px-3 py-2.5 text-xs leading-relaxed outline-none"
                      />
                      <SpringButton
                        onClick={async () => {
                          if (!captionText.trim()) return;
                          const ok = await copyText(captionText.trim());
                          onToast(
                            ok ? t('Caption promo disalin!', 'Promo caption copied!') : t('Gagal menyalin caption.', 'Failed to copy caption.'),
                            ok ? 'success' : 'error'
                          );
                        }}
                        className="btn-coral w-full inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        {t('Salin Caption', 'Copy Caption')}
                      </SpringButton>
                    </div>
                  )}

                  {editorTab === 'saved' && (
                    <>
                      {matchingAssets.length === 0 ? (
                        <p className="text-sm text-[var(--ink-muted)]">
                          {t(
                            'Belum ada poster tersimpan untuk item ini. Klik Simpan untuk menyimpan versi saat ini.',
                            'No saved posters for this item yet. Click Save to store the current version.'
                          )}
                        </p>
                      ) : (
                        matchingAssets.map((asset) => (
                          <div
                            key={asset.id}
                            className={`rounded-xl border p-3 transition-colors ${
                              activeAssetId === asset.id
                                ? 'border-slate-900/25 dark:border-[#9AA6C0]/60 bg-slate-900/[0.06] dark:bg-[#4F5F76]/30'
                                : 'border-slate-900/10 dark:border-white/12 bg-slate-900/[0.025] dark:bg-white/[0.05]'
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
                                <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{asset.title}</p>
                                <p className="text-xs text-[var(--ink-muted)] font-mono-num">{asset.aspectRatio}</p>
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await onDeleteAsset(asset.id);
                                  if (activeAssetId === asset.id) setActiveAssetId(null);
                                  onToast(t('Poster dihapus.', 'Poster deleted.'), 'info');
                                }}
                                aria-label={t('Hapus poster', 'Delete poster')}
                                className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-slate-900/[0.08] dark:hover:bg-white/12 hover:text-rose-700 dark:hover:text-[#FB7185] cursor-pointer"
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
