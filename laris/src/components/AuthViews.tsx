import React, { Suspense, useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useScroll, useSpring, useTransform, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Lock,
  Megaphone,
  Package,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import { ROLES, ROLE_ORDER, type RoleId } from '../types';
import { slugifyId } from '../lib/format';
import {
  AnimatedNumber,
  AtmosphericBackdrop,
  MagneticButton,
  MaskReveal,
  ScrollReveal,
  SPRING_SNAPPY,
  SpotlightCard,
  SpringButton,
  TiltButton,
} from './MotionPrimitives';
import { VoicePosSandbox } from './VoicePosSandbox';

const CafeDiorama3D = React.lazy(() => import('./CafeDiorama3D'));

const HERO_PANORAMA = '/src/assets/images/hero_fnb_panorama_1798073929849.jpg';
const BOTTOM_SCENE = '/src/assets/images/scene_bottom_fnb_1798073931050.jpg';

const SHOWCASE_CARDS = [
  {
    id: 'pos',
    index: '01',
    title: 'Kasir POS Kilat',
    roleLabel: 'Cashier',
    image: '/src/assets/images/card_pos_stylized_1798073931678.jpg',
    description:
      'Catat pesanan makan di tempat atau bawa pulang dengan validasi stok resep gabungan real-time, nominal cepat uang tunai, dan cetak struk thermal instan.',
  },
  {
    id: 'inventory',
    index: '02',
    title: 'Stok & SAK EMKM',
    roleLabel: 'Supply Chain',
    image: '/src/assets/images/card_inventory_stylized_1798073931605.jpg',
    description:
      'Pantau sisa bahan baku, estimasi hari habis, saran beli, hingga faktur tunai/kredit yang otomatis membentuk jurnal double-entry seimbang.',
  },
  {
    id: 'studio',
    index: '03',
    title: 'Studio Grafis SVG',
    roleLabel: 'Marketing',
    image: '/src/assets/images/card_studio_stylized_1798073932525.jpg',
    description:
      'Ubah kampanye promosi dan kartu menu jadi desain vektor berlapis: sembunyikan layer, geser urutan, edit teks langsung, restyle warna, lalu ekspor .svg.',
  },
  {
    id: 'analytics',
    index: '04',
    title: 'Analitik & Laba',
    roleLabel: 'General Manager',
    image: '/src/assets/images/card_analytics_stylized_1798073931212.jpg',
    description:
      'Ukur omzet, HPP, laba kotor, menu Top Gainer & Top Loser dibanding periode sebelumnya dengan grafik dual-axis tajam siap ekspor CSV.',
  },
];

const ROLE_ICONS: Record<RoleId, React.ComponentType<{ className?: string }>> = {
  owner: TrendingUp,
  logistik: Package,
  marketing: Megaphone,
  kasir: ShoppingBag,
};

const ROLE_CARD_IMAGES: Record<RoleId, string> = {
  owner: '/src/assets/images/card_analytics_stylized_1798073931212.jpg',
  logistik: '/src/assets/images/card_inventory_stylized_1798073931605.jpg',
  marketing: '/src/assets/images/card_studio_stylized_1798073932525.jpg',
  kasir: '/src/assets/images/card_pos_stylized_1798073931678.jpg',
};

export function LarisLogo({ size = 'md' }: { size?: 'sm' | 'md' }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <span
        className={`flex items-center justify-center rounded-xl bg-gradient-to-br from-[#F4F7FC] to-[#9AA6C0] text-[#141622] font-display font-extrabold shadow-[0_6px_20px_rgba(238,243,250,0.28)] ${
          size === 'sm' ? 'h-8 w-8 text-sm' : 'h-9 w-9 text-base'
        }`}
      >
        L
      </span>
      <span
        className={`font-display font-extrabold tracking-tight text-white ${
          size === 'sm' ? 'text-lg' : 'text-xl'
        }`}
      >
        Laris
      </span>
    </span>
  );
}

function ShowcaseCarouselCard({
  card,
  offset,
  isActive,
  isSide,
  isVisible,
  onSelect,
  onTryNow,
}: {
  card: (typeof SHOWCASE_CARDS)[number];
  offset: number;
  isActive: boolean;
  isSide: boolean;
  isVisible: boolean;
  onSelect: () => void;
  onTryNow: () => void;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const rawRx = useMotionValue(0);
  const rawRy = useMotionValue(0);
  const tiltX = useSpring(rawRx, { stiffness: 250, damping: 24, mass: 0.7 });
  const tiltY = useSpring(rawRy, { stiffness: 250, damping: 24, mass: 0.7 });

  const targetX = offset * 340;
  const targetY = isActive ? -14 : 26;
  const targetScale = isActive ? 1 : 0.86;
  const targetOpacity = isActive ? 1 : isSide ? 0.86 : 0;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el || !isVisible) return;
    if (!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    el.style.setProperty('--mx', `${x.toFixed(1)}px`);
    el.style.setProperty('--my', `${y.toFixed(1)}px`);
    el.style.setProperty('--spot-opacity', '1');
    if (isActive && rect.width > 0 && rect.height > 0) {
      const px = x / rect.width;
      const py = y / rect.height;
      rawRx.set((0.5 - py) * 10);
      rawRy.set((px - 0.5) * 10);
    }
  };

  const handlePointerLeave = () => {
    cardRef.current?.style.setProperty('--spot-opacity', '0');
    rawRx.set(0);
    rawRy.set(0);
  };

  return (
    <motion.div
      ref={cardRef}
      onClick={() => !isActive && isSide && onSelect()}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      animate={{
        x: targetX,
        y: targetY,
        scale: targetScale,
        opacity: targetOpacity,
        zIndex: isActive ? 30 : isSide ? 20 : 10,
      }}
      transition={{ type: 'spring', stiffness: 280, damping: 26, mass: 0.9 }}
      style={{
        pointerEvents: isVisible ? 'auto' : 'none',
        transformPerspective: 1050,
        rotateX: tiltX,
        rotateY: tiltY,
      }}
      className={`spotlight-surface tilt-card-shell absolute w-[290px] sm:w-[320px] rounded-[28px] border p-6 pt-0 flex flex-col justify-between backdrop-blur-2xl transition-colors ${
        isActive
          ? 'border-white/28 bg-[linear-gradient(135deg,rgba(255,255,255,0.18)_0%,rgba(255,255,255,0.04)_34%,rgba(154,166,192,0.06)_68%,rgba(238,243,250,0.12)_100%),linear-gradient(180deg,rgba(46,52,74,0.56)_0%,rgba(20,22,34,0.72)_100%)] shadow-[0_34px_76px_rgba(0,0,0,0.68),inset_0_1.5px_0_rgba(255,255,255,0.38),inset_1px_0_0_rgba(255,255,255,0.16),inset_0_-1px_0_rgba(154,166,192,0.2)] min-h-[430px]'
          : 'border-white/14 bg-[linear-gradient(135deg,rgba(255,255,255,0.1)_0%,rgba(255,255,255,0.02)_45%,rgba(154,166,192,0.04)_100%),linear-gradient(180deg,rgba(33,37,54,0.48)_0%,rgba(18,20,30,0.62)_100%)] shadow-[0_20px_50px_rgba(0,0,0,0.52),inset_0_1px_0_rgba(255,255,255,0.22)] min-h-[380px] cursor-pointer hover:border-white/26'
      }`}
    >
      <div className="tilt-glare" aria-hidden="true" />
      <div className="relative -mt-20 flex flex-col items-center">
        <span className="self-end font-mono-num text-sm font-bold text-white/85 pt-2">
          <AnimatedNumber
            value={Number(card.index)}
            formatter={(n) => String(Math.round(n)).padStart(2, '0')}
            duration={650}
          />
        </span>
        <motion.div
          animate={isActive ? { y: [0, -10, 0] } : { y: 0 }}
          transition={
            isActive
              ? { repeat: Infinity, duration: 3.6, ease: 'easeInOut' }
              : { duration: 0.3 }
          }
          className="w-48 h-48 sm:w-52 sm:h-52 -mt-4 overflow-hidden img-blend-mask"
        >
          <img
            src={card.image}
            alt={card.title}
            referrerPolicy="no-referrer"
            className="h-full w-full object-contain"
          />
        </motion.div>
      </div>

      <div className="mt-2 flex-1 flex flex-col justify-end relative z-10">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-[#9AA6C0]">
          {card.roleLabel}
        </p>
        <h3 className="mt-1 font-display text-2xl font-extrabold text-white">
          {card.title}
        </h3>
        <AnimatePresence mode="wait">
          {isActive && (
            <motion.p
              key={card.id + '-desc'}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.28 }}
              className="mt-3 text-sm leading-relaxed text-[#BAC4D8]"
            >
              {card.description}
            </motion.p>
          )}
        </AnimatePresence>
        <div className="mt-5">
          <SpringButton
            onClick={(e) => {
              e.stopPropagation();
              if (isActive) onTryNow();
              else onSelect();
            }}
            magneticStrength={4}
            className="btn-glass inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer"
          >
            <span>{isActive ? 'Coba Sekarang' : 'Lihat Detail'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </SpringButton>
        </div>
      </div>
    </motion.div>
  );
}

const LANDING_NAV = [
  { id: 'cerita', label: 'Tentang' },
  { id: 'diorama', label: 'Kedai 3D' },
  { id: 'sandbox', label: 'Sandbox' },
  { id: 'modul', label: 'Modul Utama' },
  { id: 'ekosistem', label: 'Ekosistem' },
];

export function LandingView({
  onGoogleSignIn,
  loading,
  error,
}: {
  onGoogleSignIn: () => void;
  loading: boolean;
  error: string;
}) {
  const heroRef = useRef<HTMLDivElement>(null);
  const ceritaRef = useRef<HTMLElement>(null);
  const modulRef = useRef<HTMLElement>(null);
  const ekoRef = useRef<HTMLElement>(null);

  const { scrollY, scrollYProgress: pageProgress } = useScroll();
  const smoothPageProgress = useSpring(pageProgress, { stiffness: 160, damping: 28, mass: 0.4 });
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const { scrollYProgress: ceritaProgress } = useScroll({
    target: ceritaRef,
    offset: ['start end', 'end start'],
  });
  const { scrollYProgress: modulProgress } = useScroll({
    target: modulRef,
    offset: ['start end', 'end start'],
  });
  const { scrollYProgress: ekoProgress } = useScroll({
    target: ekoRef,
    offset: ['start end', 'end start'],
  });

  // 4-layer parallax depth choreography
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '24%']);
  const bgScale = useTransform(scrollYProgress, [0, 1], [1, 1.11]);
  const titleY = useTransform(scrollYProgress, [0, 1], ['0%', '76%']);
  const titleOpacity = useTransform(scrollYProgress, [0, 0.72], [1, 0]);
  const titleScale = useTransform(scrollYProgress, [0, 1], [1, 0.88]);

  const ceritaTextY = useTransform(ceritaProgress, [0, 1], [34, -28]);
  const ceritaGlowY = useTransform(ceritaProgress, [0, 1], [-30, 40]);

  const stageY = useTransform(modulProgress, [0, 1], [32, -28]);
  const ekoBgY = useTransform(ekoProgress, [0, 1], ['-9%', '12%']);
  const ekoBgScale = useTransform(ekoProgress, [0, 1], [1.09, 1.0]);
  const ekoTextY = useTransform(ekoProgress, [0, 1], [24, -18]);

  const [activeIdx, setActiveIdx] = useState(1);
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('cerita');
  const totalCards = SHOWCASE_CARDS.length;

  useEffect(() => {
    return scrollY.on('change', (latest) => {
      setIsScrolled(latest > 48);
    });
  }, [scrollY]);

  useEffect(() => {
    const ids = LANDING_NAV.map((n) => n.id);
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -45% 0px', threshold: [0.1, 0.25, 0.5] }
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const goPrev = () => setActiveIdx((i) => (i - 1 + totalCards) % totalCards);
  const goNext = () => setActiveIdx((i) => (i + 1) % totalCards);

  const getOffset = (idx: number) => {
    let diff = idx - activeIdx;
    if (diff > totalCards / 2) diff -= totalCards;
    if (diff < -totalCards / 2) diff += totalCards;
    return diff;
  };

  return (
    <div className="min-h-screen text-white overflow-x-clip">
      <AtmosphericBackdrop />

      {/* Centered Floating Pill Liquid Glass Navigation Bar with Scroll-Spy & Progress */}
      <header className="fixed top-4 inset-x-0 z-40 px-4 pointer-events-none">
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className={`pointer-events-auto relative mx-auto flex items-center justify-between gap-4 overflow-hidden rounded-full floating-pill ${
            isScrolled
              ? 'max-w-3xl floating-pill-scrolled px-3.5 py-1.5 sm:px-4'
              : 'max-w-4xl px-4 py-2 sm:px-5'
          }`}
        >
          <a href="#top" className="whitespace-nowrap shrink-0 pl-1">
            <LarisLogo size="sm" />
          </a>
          <nav
            onMouseLeave={() => setHoveredNav(null)}
            className="hidden md:flex items-center gap-0.5 rounded-full bg-white/[0.04] p-1 border border-white/10"
          >
            {LANDING_NAV.map((item) => {
              const isHov = hoveredNav === item.id;
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onMouseEnter={() => setHoveredNav(item.id)}
                  className={`relative px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    isActive ? 'text-[#141622]' : 'text-white/80 hover:text-white'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="landing-nav-active-pill"
                      transition={SPRING_SNAPPY}
                      className="absolute inset-0 -z-10 rounded-full bg-gradient-to-b from-white/95 to-[#CBD5E7]/90 shadow-[0_4px_14px_rgba(238,243,250,0.28)]"
                    />
                  )}
                  {!isActive && isHov && (
                    <motion.span
                      layoutId="landing-nav-hover-pill"
                      transition={SPRING_SNAPPY}
                      className="absolute inset-0 -z-10 rounded-full bg-white/[0.14] border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]"
                    />
                  )}
                  {item.label}
                </a>
              );
            })}
          </nav>
          <MagneticButton
            disabled={loading}
            magneticStrength={7}
            onClick={onGoogleSignIn}
            className="inline-flex items-center gap-2 rounded-full btn-coral px-5 py-2 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            {loading ? 'Menghubungkan…' : 'Masuk'}
          </MagneticButton>
          <motion.span
            style={{ scaleX: smoothPageProgress }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 bottom-0 h-[2px] origin-left rounded-full bg-gradient-to-r from-[#38BDF8] via-[#EEF3FA] to-[#34D399] opacity-80"
          />
        </motion.div>
      </header>

      {/* Scene 1: Full-Viewport Parallax Illustrated F&B Hero */}
      <section
        id="top"
        ref={heroRef}
        className="relative flex min-h-[100svh] w-full flex-col items-center justify-start overflow-hidden"
      >
        <motion.div
          style={{ y: bgY, scale: bgScale }}
          className="absolute inset-0 will-change-transform"
        >
          <img
            src={HERO_PANORAMA}
            alt="Panorama pusat kuliner UMKM F&B Laris"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-bottom saturate-[0.65] brightness-[0.82] contrast-[1.06]"
          />
          {/* Deep Navy atmospheric scrim & horizon blend for scroll dive */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#090B12]/68 via-[#141622]/22 to-[#0C0D16]" />
          <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#0B0C14] via-[#0B0C14]/88 to-transparent" />
        </motion.div>

        <motion.div
          style={{ y: titleY, opacity: titleOpacity, scale: titleScale }}
          className="relative z-10 mt-[15vh] sm:mt-[17vh] flex max-w-4xl flex-col items-center px-6 text-center will-change-transform"
        >
          <MaskReveal trigger="mount" duration={0.8} delay={0.05}>
            <h1 className="font-display text-6xl font-extrabold tracking-[0.06em] text-white drop-shadow-[0_12px_36px_rgba(0,0,0,0.65)] sm:text-8xl">
              LARIS
            </h1>
          </MaskReveal>
          <MaskReveal trigger="mount" duration={0.75} delay={0.18}>
            <p className="mt-3 max-w-xl text-balance text-lg font-medium text-[#E2E8F4] drop-shadow-[0_4px_16px_rgba(0,0,0,0.6)] sm:text-2xl">
              Platform Operasional UMKM F&amp;B Terpadu
            </p>
          </MaskReveal>
          <MaskReveal trigger="mount" duration={0.7} delay={0.3}>
            <div className="mt-7 flex flex-col items-center gap-3">
              <MagneticButton
                disabled={loading}
                magneticStrength={9}
                onClick={onGoogleSignIn}
                className="rounded-lg btn-coral px-8 py-3.5 text-sm font-extrabold uppercase tracking-wider cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {loading ? 'Membuka Google…' : 'Mulai Sekarang'}
              </MagneticButton>
              {error && (
                <p className="max-w-md rounded-xl border border-[#FB7185]/40 bg-[#141622]/90 px-4 py-2 text-xs text-[#FECDD3] backdrop-blur-md">
                  {error}
                </p>
              )}
            </div>
          </MaskReveal>
        </motion.div>

        <motion.a
          href="#cerita"
          animate={{ y: [0, 8, 0] }}
          transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
          className="absolute bottom-7 z-10 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-white/80 hover:text-white"
        >
          Jelajahi
          <ChevronDown className="h-4 w-4" />
        </motion.a>
      </section>

      {/* Scene 2: Bold Centered Story Manifesto in the Depths with Parallax */}
      <section
        id="cerita"
        ref={ceritaRef}
        className="relative overflow-hidden px-6 py-24 sm:py-32"
        style={{
          background: 'linear-gradient(180deg, #0B0C14 0%, #141622 100%)',
        }}
      >
        <motion.div
          style={{ y: ceritaGlowY }}
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -z-0 h-[320px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#38BDF8]/10 blur-[110px] will-change-transform"
        />
        <motion.div
          style={{ y: ceritaTextY }}
          className="relative z-10 mx-auto max-w-4xl text-center will-change-transform"
        >
          <MaskReveal duration={0.6}>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#8290AC]">
              Visi Laris
            </p>
          </MaskReveal>
          <MaskReveal duration={0.8} delay={0.1}>
            <h2 className="mt-5 text-balance font-display text-2xl font-bold leading-snug text-white sm:text-4xl lg:text-[2.6rem]">
              Membangun usaha kuliner bukan hanya soal resep lezat. Cerita kami menghubungkan{' '}
              <span className="text-[#9AA6C0]">kasir, stok, jurnal &amp; promosi</span> dalam satu ritme kerja yang presisi.
            </h2>
          </MaskReveal>
          <MaskReveal duration={0.65} delay={0.22}>
            <a
              href="#modul"
              className="mt-8 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#BAC4D8] hover:text-white transition-colors"
            >
              Lihat Modul
              <ChevronDown className="h-3.5 w-3.5" />
            </a>
          </MaskReveal>
        </motion.div>
      </section>

      {/* Interactive 3D Isometric Cafe Diorama (Three.js, lazy-loaded) */}
      <Suspense
        fallback={
          <section
            id="diorama"
            className="px-5 py-20 sm:px-8 sm:py-24"
            style={{ background: 'linear-gradient(180deg, #141622 0%, #0E101A 55%, #141622 100%)' }}
          >
            <div className="mx-auto max-w-6xl">
              <div className="flex h-[380px] sm:h-[460px] items-center justify-center rounded-[28px] border border-white/15 bg-white/[0.03] text-xs font-semibold text-[#9AA6C0]">
                Memuat kedai 3D interaktif…
              </div>
            </div>
          </section>
        }
      >
        <CafeDiorama3D onSignIn={onGoogleSignIn} />
      </Suspense>

      {/* Interactive Zero-Login Sandbox: Voice POS & Offline-First */}
      <VoicePosSandbox onSignIn={onGoogleSignIn} />

      {/* Scene 3: Signature 3D Floating Breakout Card Carousel with Parallax & Tilt */}
      <section
        id="modul"
        ref={modulRef}
        className="relative overflow-hidden py-20 sm:py-28"
        style={{
          background: 'linear-gradient(180deg, #141622 0%, #1C1C28 52%, #141622 100%)',
        }}
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <motion.div
            style={{ y: stageY }}
            className="relative h-[500px] sm:h-[520px] flex items-center justify-center will-change-transform"
          >
            {SHOWCASE_CARDS.map((card, idx) => {
              const offset = getOffset(idx);
              const isActive = offset === 0;
              const isSide = Math.abs(offset) === 1;
              const isVisible = Math.abs(offset) <= 1;
              return (
                <ShowcaseCarouselCard
                  key={card.id}
                  card={card}
                  offset={offset}
                  isActive={isActive}
                  isSide={isSide}
                  isVisible={isVisible}
                  onSelect={() => setActiveIdx(idx)}
                  onTryNow={onGoogleSignIn}
                />
              );
            })}
          </motion.div>

          <ScrollReveal delay={0.1} className="mt-6 flex flex-wrap items-center justify-between gap-4 max-w-4xl mx-auto">
            <SpringButton
              onClick={goPrev}
              className="inline-flex items-center gap-2 rounded-full btn-coral px-5 py-2.5 text-sm font-bold cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="h-4 w-4" />
              Sebelumnya
            </SpringButton>

            <div className="flex items-center gap-2">
              {SHOWCASE_CARDS.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  aria-label={`Tampilkan kartu ${c.index}`}
                  onClick={() => setActiveIdx(idx)}
                  className="relative h-2 w-10 rounded-full bg-white/20 overflow-hidden cursor-pointer"
                >
                  {idx === activeIdx && (
                    <motion.span
                      layoutId="carousel-progress-dot"
                      transition={SPRING_SNAPPY}
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-[#EEF3FA] to-[#9AA6C0] shadow-[0_0_12px_rgba(238,243,250,0.5)]"
                    />
                  )}
                </button>
              ))}
            </div>

            <SpringButton
              onClick={goNext}
              className="inline-flex items-center gap-2 rounded-full btn-coral px-5 py-2.5 text-sm font-bold cursor-pointer whitespace-nowrap"
            >
              Berikutnya
              <ArrowRight className="h-4 w-4" />
            </SpringButton>
          </ScrollReveal>
        </div>
      </section>

      {/* Scene 4: Full-Bleed Atmospheric Culinary Ecosystem Showcase with Parallax */}
      <section
        id="ekosistem"
        ref={ekoRef}
        className="relative min-h-[640px] flex flex-col justify-start overflow-hidden pt-20 pb-24 sm:pt-28"
      >
        <motion.div
          style={{ y: ekoBgY, scale: ekoBgScale }}
          className="absolute inset-0 -z-10 will-change-transform"
        >
          <img
            src={BOTTOM_SCENE}
            alt="Ekosistem operasional kuliner modern Laris"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-bottom saturate-[0.55] brightness-[0.7] contrast-[1.08]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#141622] via-[#1C1C28]/65 to-[#090B12]/55" />
        </motion.div>

        <motion.div
          style={{ y: ekoTextY }}
          className="relative z-10 mx-auto max-w-3xl px-6 text-center will-change-transform"
        >
          <MaskReveal duration={0.8}>
            <h2 className="text-balance font-display text-3xl font-extrabold text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.8)] sm:text-5xl">
              Ekosistem Kuliner Modern
            </h2>
          </MaskReveal>
          <MaskReveal duration={0.75} delay={0.12}>
            <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-[#CBD5E7] sm:text-base drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)]">
              Mulai dari restoran cepat saji, warung makan modern, bakery, minuman kekinian, hingga katering—setiap anggota tim masuk dengan 1 peran permanen dan langsung terhubung secara real-time di cloud.
            </p>
          </MaskReveal>
          <MaskReveal duration={0.68} delay={0.22}>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <MagneticButton
                disabled={loading}
                magneticStrength={9}
                onClick={onGoogleSignIn}
                className="inline-flex items-center gap-2 rounded-full btn-coral px-6 py-3 text-sm font-bold cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                Masuk dengan Google
                <ArrowRight className="h-4 w-4" />
              </MagneticButton>
              <a
                href="#modul"
                className="btn-glass inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-white whitespace-nowrap"
              >
                Lihat 4 Modul
              </a>
            </div>
          </MaskReveal>
        </motion.div>
      </section>
    </div>
  );
}

export function RoleRegistrationView({
  email,
  initialName,
  onSubmit,
  onSignOut,
  submitting,
  error,
}: {
  email: string;
  initialName: string;
  onSubmit: (data: {
    displayName: string;
    role: RoleId;
    mode: 'create' | 'join';
    workspaceName: string;
    workspaceCode: string;
  }) => Promise<void>;
  onSignOut: () => void;
  submitting: boolean;
  error: string;
}) {
  const [selectedRole, setSelectedRole] = useState<RoleId>('owner');
  const [displayName, setDisplayName] = useState(initialName || email.split('@')[0] || '');
  const [workspaceName, setWorkspaceName] = useState('Dapur Nusantara');
  const [workspaceCode, setWorkspaceCode] = useState('dapur-nusantara');

  const isOwner = selectedRole === 'owner';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit({
      displayName: displayName.trim(),
      role: selectedRole,
      mode: isOwner ? 'create' : 'join',
      workspaceName: workspaceName.trim(),
      workspaceCode: slugifyId(isOwner ? workspaceCode || workspaceName : workspaceCode, 'ruang-usaha'),
    });
  };

  return (
    <div className="min-h-screen px-5 py-8 sm:px-8 text-white">
      <AtmosphericBackdrop />
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-between gap-4">
          <LarisLogo />
          <button
            type="button"
            onClick={onSignOut}
            className="text-sm font-semibold text-[var(--ink-secondary)] hover:text-white cursor-pointer"
          >
            Keluar akun
          </button>
        </div>

        <MaskReveal trigger="mount" duration={0.62} className="mt-8">
          <SpotlightCard className="surface p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/12 pb-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#9AA6C0]">
                  Pendaftaran Akun Baru
                </p>
                <h1 className="mt-1 text-2xl font-extrabold text-white">
                  Pilih satu jabatan permanen Anda
                </h1>
                <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                  Terhubung sebagai <span className="font-semibold text-white">{email}</span>
                </p>
              </div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FBBF24]">
              <Lock className="h-3.5 w-3.5" />
              Dikunci permanen setelah disimpan
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {ROLE_ORDER.map((roleId) => {
                const role = ROLES[roleId];
                const Icon = ROLE_ICONS[roleId];
                const active = selectedRole === roleId;
                return (
                  <TiltButton
                    key={roleId}
                    type="button"
                    maxTilt={4.5}
                    onClick={() => setSelectedRole(roleId)}
                    className={`flex flex-col items-start rounded-2xl border p-4 text-left backdrop-blur-2xl transition-colors cursor-pointer overflow-hidden ${
                      active
                        ? 'border-white/50 bg-[linear-gradient(135deg,rgba(255,255,255,0.2)_0%,rgba(154,166,192,0.14)_45%,rgba(28,28,40,0.68)_100%)] shadow-[0_18px_42px_rgba(238,243,250,0.14),inset_0_1.5px_0_rgba(255,255,255,0.45)]'
                        : 'border-white/14 bg-[linear-gradient(135deg,rgba(255,255,255,0.1)_0%,rgba(255,255,255,0.02)_60%,rgba(20,22,34,0.45)_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] hover:border-white/28'
                    }`}
                  >
                    <div className="w-full flex items-center justify-between">
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                          active ? 'btn-coral' : 'bg-white/10 text-white'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      {active && (
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#EEF3FA] text-[#141622]">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </div>
                    <div className="mx-auto my-2 h-24 w-24 overflow-hidden img-blend-mask">
                      <img
                        src={ROLE_CARD_IMAGES[roleId]}
                        alt={role.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <span className="font-display text-sm font-bold text-white">{role.title}</span>
                    <p className="mt-0.5 text-[11px] text-[#9AA6C0]">{role.subtitle}</p>
                    <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                      {role.description}
                    </p>
                  </TiltButton>
                );
              })}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                  Nama tampilan
                </label>
                <input
                  required
                  minLength={2}
                  maxLength={120}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-xl glass-input px-3.5 py-2.5 text-sm outline-none"
                />
              </div>

              {isOwner ? (
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                    Nama usaha F&amp;B
                  </label>
                  <input
                    required
                    minLength={2}
                    maxLength={100}
                    value={workspaceName}
                    onChange={(e) => {
                      setWorkspaceName(e.target.value);
                      setWorkspaceCode(slugifyId(e.target.value, 'ruang-usaha'));
                    }}
                    className="w-full rounded-xl glass-input px-3.5 py-2.5 text-sm outline-none"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                    Kode ruang usaha (dari Owner)
                  </label>
                  <input
                    required
                    minLength={3}
                    maxLength={64}
                    value={workspaceCode}
                    onChange={(e) => setWorkspaceCode(e.target.value.toLowerCase().replace(/[^a-z0-9\-_]/g, ''))}
                    placeholder="contoh: dapur-nusantara"
                    className="w-full rounded-xl glass-input px-3.5 py-2.5 font-mono-num text-sm outline-none"
                  />
                </div>
              )}
            </div>

            {isOwner && (
              <div>
                <label className="block text-xs font-semibold text-[var(--ink-secondary)] mb-1.5">
                  Kode ruang usaha unik (untuk dibagikan ke tim Anda)
                </label>
                <input
                  required
                  minLength={3}
                  maxLength={64}
                  value={workspaceCode}
                  onChange={(e) => setWorkspaceCode(e.target.value.toLowerCase().replace(/[^a-z0-9\-_]/g, ''))}
                  className="w-full rounded-xl glass-input px-3.5 py-2.5 font-mono-num text-sm outline-none"
                />
              </div>
            )}

            {error && (
              <p className="rounded-xl border border-[#FB7185]/40 bg-[var(--danger-soft)] px-4 py-2.5 text-sm text-[#FECDD3]">
                {error}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <p className="text-xs text-[var(--ink-muted)]">
                Satu akun Google hanya dapat memiliki satu peran permanen.
              </p>
              <SpringButton
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl btn-coral px-6 py-3 text-sm font-bold cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                {submitting ? 'Menyimpan…' : `Daftar sebagai ${ROLES[selectedRole].shortLabel}`}
                <ArrowRight className="h-4 w-4" />
              </SpringButton>
            </div>
          </form>
          </SpotlightCard>
        </MaskReveal>
      </div>
    </div>
  );
}
