import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Compass, X } from 'lucide-react';
import type { PageId } from '../types';
import { useLanguage } from '../lib/i18n';
import { SPRING_SNAPPY } from './MotionPrimitives';

export interface DemoGuideStep {
  step: number;
  page: PageId;
  titleId: string;
  titleEn: string;
  descId: string;
  descEn: string;
  ctaId: string;
  ctaEn: string;
}

export const DEMO_GUIDE_STEPS: DemoGuideStep[] = [
  {
    step: 1,
    page: 'kasir',
    titleId: 'Catat 1 pesanan bahasa santai',
    titleEn: 'Record 1 casual-language order',
    descId: 'Buka halaman Kasir lalu ketik contoh: "kopsus aren loro less ice".',
    descEn: 'Open Cashier and type an example: "kopsus aren loro less ice".',
    ctaId: 'Lanjut ke Kasir',
    ctaEn: 'Go to Cashier',
  },
  {
    step: 2,
    page: 'saran-beli',
    titleId: 'Cek stok & bandingkan pemasok',
    titleEn: 'Check stock & compare suppliers',
    descId: 'Lihat sisa stok bahan berkurang dan tinjau perbandingan harga pemasok di Saran pembelian.',
    descEn: 'Check reduced ingredient stock and compare supplier quotes in Purchase suggestions.',
    ctaId: 'Lanjut ke Saran pembelian',
    ctaEn: 'Go to Purchase suggestions',
  },
  {
    step: 3,
    page: 'pemasaran',
    titleId: 'Buat poster promo cepat',
    titleEn: 'Create a quick promo poster',
    descId: 'Klik "Buat Poster" pada salah satu kartu Saran Promo Cepat di Pemasaran atau Ringkasan.',
    descEn: 'Click "Create Poster" on any Quick Promo Suggestion card in Marketing or Overview.',
    ctaId: 'Lanjut ke Pemasaran',
    ctaEn: 'Go to Marketing',
  },
];

export function DemoGuideCard({
  open,
  stepIndex,
  onStepChange,
  onNavigate,
  onDismiss,
}: {
  open: boolean;
  stepIndex: number;
  onStepChange: (nextIdx: number) => void;
  onNavigate: (page: PageId) => void;
  onDismiss: () => void;
}) {
  const { t } = useLanguage();
  const safeIdx = Math.max(0, Math.min(DEMO_GUIDE_STEPS.length - 1, stepIndex));
  const current = DEMO_GUIDE_STEPS[safeIdx];
  const isLast = safeIdx === DEMO_GUIDE_STEPS.length - 1;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onDismiss]);

  const stopEvt = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  const handleNext = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    onNavigate(current.page);
    if (isLast) {
      onDismiss();
    } else {
      onStepChange(safeIdx + 1);
    }
  };

  const handleBack = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    onStepChange(safeIdx - 1);
  };

  const handleDismiss = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    onDismiss();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          initial={{ opacity: 0, y: 12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.96 }}
          transition={SPRING_SNAPPY}
          onClick={stopEvt}
          onMouseDown={stopEvt}
          onPointerDown={stopEvt}
          aria-label={t('Panduan Alur Demo 1 Menit', '1-Minute Demo Guide')}
          className="fixed bottom-20 left-3 right-3 sm:right-auto sm:w-[348px] lg:bottom-5 lg:left-[288px] z-50 rounded-2xl border border-slate-900/15 bg-white/95 dark:border-white/20 dark:bg-[#111521]/95 backdrop-blur-md p-4 shadow-[0_20px_48px_rgba(15,23,42,0.18)] dark:shadow-[0_24px_56px_rgba(0,0,0,0.68)] no-print"
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-900/12 dark:border-white/18 bg-slate-900/[0.06] dark:bg-white/[0.08] text-slate-900 dark:text-[#EEF3FA]">
                <Compass className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-600 dark:text-[#CBD5E1]">
                  {t('Alur Demo 1 Menit', '1-Minute Demo Flow')}
                </p>
                <p className="text-[11px] font-semibold text-amber-700 dark:text-[#FBBF24] tabular-nums">
                  {t(`Langkah ${current.step}/3`, `Step ${current.step}/3`)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label={t('Tutup panduan', 'Close guide')}
              className="flex h-11 w-11 -mr-2 -mt-1.5 lg:h-8 lg:w-8 lg:mr-0 lg:mt-0 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-slate-900/[0.07] dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white cursor-pointer transition-colors shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Step progress bar */}
          <div className="mt-3 flex gap-1.5" aria-hidden="true">
            {DEMO_GUIDE_STEPS.map((s, idx) => (
              <span
                key={s.step}
                className={`h-1 flex-1 rounded-full transition-colors ${
                  idx <= safeIdx ? 'bg-slate-900 dark:bg-[#EEF3FA]' : 'bg-slate-900/15 dark:bg-white/15'
                }`}
              />
            ))}
          </div>

          <div className="mt-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
              {t(current.titleId, current.titleEn)}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
              {t(current.descId, current.descEn)}
            </p>
          </div>

          <div className="mt-3.5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleDismiss}
              className="btn-glass rounded-xl px-3 py-2 min-h-[44px] lg:min-h-0 text-xs font-semibold text-[var(--ink-secondary)] hover:text-slate-900 dark:hover:text-white cursor-pointer whitespace-nowrap"
            >
              {t('Lewati', 'Skip')}
            </button>
            <div className="flex items-center gap-2">
              {safeIdx > 0 && (
                <button
                  type="button"
                  onClick={handleBack}
                  className="btn-glass rounded-xl px-3 py-2 min-h-[44px] lg:min-h-0 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer whitespace-nowrap"
                >
                  {t('Kembali', 'Back')}
                </button>
              )}
              <button
                type="button"
                onClick={handleNext}
                className="btn-coral inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 min-h-[44px] lg:min-h-0 text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                {isLast ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <ArrowRight className="h-3.5 w-3.5" />
                )}
                <span>{isLast ? t('Selesai', 'Finish') : t('Lanjut', 'Next')}</span>
              </button>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
