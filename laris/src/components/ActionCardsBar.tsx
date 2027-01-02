import React from 'react';
import { Clock, Layers, TrendingDown, Sparkles } from 'lucide-react';
import type { PromoActionCard } from '../lib/promoSignals';
import { SpringButton, TiltCard } from './MotionPrimitives';
import { useLanguage } from '../lib/i18n';

export function ActionCardsBar({
  cards,
  onOpenStudio,
  onCreateCampaign,
  compact = false,
}: {
  cards: PromoActionCard[];
  onOpenStudio: (card: PromoActionCard) => void;
  onCreateCampaign?: (card: PromoActionCard) => void;
  compact?: boolean;
}) {
  const { t } = useLanguage();
  if (cards.length === 0) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-slate-800 dark:text-[#EEF3FA]" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            {t(`Saran Promo Cepat (${cards.length})`, `Quick Promo Ideas (${cards.length})`)}
          </h2>
        </div>
        <span className="text-[11px] text-[var(--ink-muted)]">
          {t(
            '1 klik langsung buka Studio Poster Promo + caption siap pakai',
            '1 click opens the Poster Studio with a ready-to-use caption'
          )}
        </span>
      </div>

      <div className={`grid gap-4 ${compact ? 'md:grid-cols-2' : 'md:grid-cols-2 xl:grid-cols-3'}`}>
        {cards.map((card) => {
          const isExp = card.kind === 'expiring';
          const badgeTone =
            card.urgency === 'danger'
              ? 'text-rose-700 border-rose-500/35 bg-rose-500/10 dark:text-[#FB7185] dark:border-[#FB7185]/35 dark:bg-[#FB7185]/12'
              : 'text-amber-700 border-amber-500/35 bg-amber-500/10 dark:text-[#FBBF24] dark:border-[#FBBF24]/35 dark:bg-[#FBBF24]/12';

          return (
            <TiltCard
              key={card.id}
              maxTilt={3.5}
              className="surface flex flex-col justify-between p-4 h-full"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wider ${badgeTone}`}
                  >
                    {isExp ? <Clock className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                    {card.badge}
                  </span>
                  <span className="font-mono-num text-xs font-bold text-slate-900 dark:text-[#EEF3FA]">
                    {card.posterPriceText}
                  </span>
                </div>
                <h3 className="mt-2.5 text-sm font-bold text-slate-900 dark:text-white">{card.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {card.reason}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 pt-3 border-t border-slate-900/10 dark:border-white/10">
                <SpringButton
                  onClick={() => onOpenStudio(card)}
                  className="btn-coral flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 min-h-[44px] lg:min-h-0 text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  <Layers className="h-3.5 w-3.5" />
                  {t('Buat Poster', 'Create Poster')}
                </SpringButton>
                {onCreateCampaign && (
                  <SpringButton
                    onClick={() => onCreateCampaign(card)}
                    className="btn-glass inline-flex items-center justify-center rounded-xl px-3 py-2 min-h-[44px] lg:min-h-0 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer whitespace-nowrap"
                  >
                    {t('Simpan Draf', 'Save Draft')}
                  </SpringButton>
                )}
              </div>
            </TiltCard>
          );
        })}
      </div>
    </div>
  );
}
