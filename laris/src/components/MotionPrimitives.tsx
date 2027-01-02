import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  AnimatePresence,
  useInView,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { X } from 'lucide-react';

export const SPRING_SNAPPY = {
  type: 'spring' as const,
  stiffness: 400,
  damping: 29,
  mass: 0.85,
};

export const SPRING_SMOOTH = {
  type: 'spring' as const,
  stiffness: 300,
  damping: 27,
  mass: 0.92,
};

export const SPRING_BOUNCY = {
  type: 'spring' as const,
  stiffness: 340,
  damping: 22,
  mass: 0.82,
};

export const MASK_EASE = [0.22, 1, 0.36, 1] as const;

function canUseFinePointer(): boolean {
  if (typeof window === 'undefined') return false;
  const fine = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  return Boolean(fine && !reduced);
}

function updateSpotlightVars(el: HTMLElement | null, clientX: number, clientY: number) {
  if (!el) return;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  el.style.setProperty('--mx', `${x.toFixed(1)}px`);
  el.style.setProperty('--my', `${y.toFixed(1)}px`);
  el.style.setProperty('--spot-opacity', '1');
}

function clearSpotlightVars(el: HTMLElement | null) {
  if (!el) return;
  el.style.setProperty('--spot-opacity', '0');
}

export function AtmosphericBackdrop() {
  const { scrollY } = useScroll();
  const smoothScroll = useSpring(scrollY, { stiffness: 120, damping: 28, mass: 0.5 });

  // Multi-layer deep scroll parallax depth across the entire landing page
  const orb1Y = useTransform(smoothScroll, [0, 3600], [0, -180]);
  const orb2Y = useTransform(smoothScroll, [0, 3600], [0, 220]);
  const orb3Y = useTransform(smoothScroll, [0, 3600], [0, -240]);

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none no-print" aria-hidden="true">
      <motion.div
        style={{
          y: orb1Y,
          background:
            'radial-gradient(circle, rgba(148, 163, 184, 0.28) 0%, rgba(79, 95, 118, 0.14) 38%, transparent 70%)',
        }}
        className="absolute -top-32 -left-32 h-[640px] w-[640px] rounded-full will-change-transform"
      />
      <motion.div
        style={{
          y: orb2Y,
          background:
            'radial-gradient(circle, rgba(154, 166, 192, 0.2) 0%, rgba(56, 189, 248, 0.08) 40%, transparent 70%)',
        }}
        className="absolute top-1/4 -right-32 h-[600px] w-[600px] rounded-full will-change-transform"
      />
      <motion.div
        style={{
          y: orb3Y,
          background:
            'radial-gradient(circle, rgba(238, 243, 250, 0.14) 0%, rgba(129, 140, 248, 0.06) 40%, transparent 70%)',
        }}
        className="absolute -bottom-36 left-1/4 h-[620px] w-[620px] rounded-full will-change-transform"
      />
    </div>
  );
}

export function MaskReveal({
  children,
  className = '',
  delay = 0,
  duration = 0.65,
  direction = 'up',
  trigger = 'inView',
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  direction?: 'up' | 'down' | 'left' | 'right';
  trigger?: 'mount' | 'inView';
}) {
  const hiddenClip: Record<typeof direction, string> = {
    up: 'inset(100% 0% 0% 0%)',
    down: 'inset(0% 0% 100% 0%)',
    left: 'inset(0% 0% 0% 100%)',
    right: 'inset(0% 100% 0% 0%)',
  };
  const hiddenOffset: Record<typeof direction, { x: number; y: number }> = {
    up: { x: 0, y: 18 },
    down: { x: 0, y: -18 },
    left: { x: 20, y: 0 },
    right: { x: -20, y: 0 },
  };

  const initial =
    trigger === 'mount'
      ? {
          clipPath: hiddenClip[direction],
          opacity: 0.2,
          x: hiddenOffset[direction].x,
          y: hiddenOffset[direction].y,
        }
      : {
          opacity: 0.88,
          x: 0,
          y: Math.min(8, Math.abs(hiddenOffset[direction].y)),
        };
  const visible = {
    clipPath: 'inset(0% 0% 0% 0%)',
    opacity: 1,
    x: 0,
    y: 0,
  };

  if (trigger === 'mount') {
    return (
      <motion.div
        initial={initial}
        animate={visible}
        transition={{ duration, delay, ease: MASK_EASE }}
        className={`will-change-[clip-path,transform,opacity] ${className}`}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={initial}
      whileInView={visible}
      viewport={{ once: true, amount: 0.02 }}
      transition={{ duration: Math.min(duration, 0.2), delay: 0, ease: MASK_EASE }}
      className={`will-change-[transform,opacity] ${className}`}
    >
      {children}
    </motion.div>
  );
}

export function ScrollReveal({
  children,
  className = '',
  delay = 0,
  duration = 0.18,
  y = 10,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  y?: number;
}) {
  return (
    <motion.div
      initial={{
        opacity: 0.86,
        y: Math.min(y, 12),
      }}
      whileInView={{
        opacity: 1,
        y: 0,
      }}
      viewport={{ once: true, amount: 0.02 }}
      transition={{ duration: Math.min(duration, 0.2), delay: Math.min(delay, 0), ease: MASK_EASE }}
      className={`will-change-[transform,opacity] ${className}`}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedNumber({
  value,
  formatter,
  className = '',
  duration,
  startFromZero = true,
}: {
  value: number;
  formatter: (n: number) => string;
  className?: string;
  duration?: number;
  startFromZero?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.05 });
  const prevRef = useRef<number>(startFromZero ? 0 : value);
  const hasAnimatedRef = useRef(false);
  const [display, setDisplay] = useState<number>(startFromZero ? 0 : value);

  useEffect(() => {
    if (!isInView && !hasAnimatedRef.current) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      prevRef.current = value;
      hasAnimatedRef.current = true;
      setDisplay(value);
      return;
    }

    const start = hasAnimatedRef.current ? prevRef.current : startFromZero ? 0 : value;
    const diff = value - start;
    if (Math.abs(diff) < 0.001) {
      prevRef.current = value;
      hasAnimatedRef.current = true;
      setDisplay(value);
      return;
    }

    const isInitial = !hasAnimatedRef.current;
    const animMs = duration ?? (isInitial ? 780 : 460);
    const startTime = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / animMs);
      const eased = isInitial
        ? t === 1
          ? 1
          : 1 - Math.pow(2, -10 * t)
        : 1 - Math.pow(1 - t, 3);
      const next = start + diff * eased;
      prevRef.current = next;
      setDisplay(next);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        prevRef.current = value;
        hasAnimatedRef.current = true;
        setDisplay(value);
      }
    };

    hasAnimatedRef.current = true;
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, isInView, duration, startFromZero]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {formatter(display)}
    </span>
  );
}

/**
 * SpringButton with refined Magnetic pull (±5px max on fine pointers).
 * Automatically upgrades every primary/secondary Liquid Glass button in the app.
 */
export function SpringButton({
  children,
  className = '',
  disabled,
  type = 'button',
  onClick,
  ariaLabel,
  magneticStrength = 7,
}: {
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  ariaLabel?: string;
  magneticStrength?: number;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 240, damping: 18, mass: 0.5 });
  const y = useSpring(rawY, { stiffness: 240, damping: 18, mass: 0.5 });

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled || magneticStrength <= 0 || !canUseFinePointer()) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const relX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2 || 1);
    const relY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2 || 1);
    const clamp = (v: number) => Math.max(-1, Math.min(1, v));
    rawX.set(clamp(relX) * magneticStrength);
    rawY.set(clamp(relY) * (magneticStrength * 0.8));
  };

  const handlePointerLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-label={ariaLabel}
      style={{ x, y }}
      whileHover={disabled ? undefined : { scale: 1.015 }}
      whileTap={disabled ? undefined : { scale: 0.96 }}
      transition={SPRING_SNAPPY}
      className={className}
    >
      {children}
    </motion.button>
  );
}

export const MagneticButton = SpringButton;

/**
 * SpotlightCard — subtle radial silver-ice light & specular rim following cursor.
 * Intended for tables, charts, modals, forms, and sticky panels (no 3D tilt).
 */
export function SpotlightCard({
  children,
  className = '',
  as = 'div',
  onSubmit,
  ariaLabel,
}: {
  children: React.ReactNode;
  className?: string;
  as?: 'div' | 'aside' | 'form' | 'section';
  onSubmit?: React.FormEventHandler<HTMLFormElement>;
  ariaLabel?: string;
}) {
  const ref = useRef<HTMLElement | null>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!canUseFinePointer()) return;
    updateSpotlightVars(ref.current, e.clientX, e.clientY);
  };

  const handlePointerLeave = () => {
    clearSpotlightVars(ref.current);
  };

  const commonProps = {
    onPointerMove: handlePointerMove,
    onPointerLeave: handlePointerLeave,
    className: `spotlight-surface ${className}`,
    'aria-label': ariaLabel,
  };

  if (as === 'aside') {
    return (
      <aside ref={(el) => { ref.current = el; }} {...commonProps}>
        {children}
      </aside>
    );
  }
  if (as === 'form') {
    return (
      <form ref={(el) => { ref.current = el; }} onSubmit={onSubmit} {...commonProps}>
        {children}
      </form>
    );
  }
  if (as === 'section') {
    return (
      <section ref={(el) => { ref.current = el; }} {...commonProps}>
        {children}
      </section>
    );
  }
  return (
    <div ref={(el) => { ref.current = el; }} {...commonProps}>
      {children}
    </div>
  );
}

/**
 * TiltCard — combines cursor-reactive Spotlight + subtle 3D perspective tilt (±4.5° default).
 * Uses GPU motion values (zero React re-renders per mousemove).
 */
export function TiltCard({
  children,
  className = '',
  maxTilt = 4.5,
  layout = false,
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  layout?: boolean;
  onClick?: React.MouseEventHandler<HTMLDivElement>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const rawRx = useMotionValue(0);
  const rawRy = useMotionValue(0);
  const rotateX = useSpring(rawRx, { stiffness: 260, damping: 24, mass: 0.7 });
  const rotateY = useSpring(rawRy, { stiffness: 260, damping: 24, mass: 0.7 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canUseFinePointer()) return;
    const el = ref.current;
    if (!el) return;
    updateSpotlightVars(el, e.clientX, e.clientY);
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    rawRx.set((0.5 - py) * maxTilt * 2);
    rawRy.set((px - 0.5) * maxTilt * 2);
  };

  const handlePointerLeave = () => {
    clearSpotlightVars(ref.current);
    rawRx.set(0);
    rawRy.set(0);
  };

  return (
    <motion.div
      ref={ref}
      layout={layout}
      onClick={onClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      transition={SPRING_SNAPPY}
      style={{
        transformPerspective: 980,
        rotateX,
        rotateY,
      }}
      className={`spotlight-surface tilt-card-shell ${className}`}
    >
      <div className="tilt-glare" aria-hidden="true" />
      {children}
    </motion.div>
  );
}

/**
 * TiltButton — interactive button with Spotlight + subtle 3D Tilt (POS menu cards & Role cards).
 */
export function TiltButton({
  children,
  className = '',
  disabled = false,
  type = 'button',
  onClick,
  maxTilt = 4.5,
  layout = false,
}: {
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
  maxTilt?: number;
  layout?: boolean;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const rawRx = useMotionValue(0);
  const rawRy = useMotionValue(0);
  const rotateX = useSpring(rawRx, { stiffness: 260, damping: 24, mass: 0.7 });
  const rotateY = useSpring(rawRy, { stiffness: 260, damping: 24, mass: 0.7 });

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled || !canUseFinePointer()) return;
    const el = ref.current;
    if (!el) return;
    updateSpotlightVars(el, e.clientX, e.clientY);
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    rawRx.set((0.5 - py) * maxTilt * 2);
    rawRy.set((px - 0.5) * maxTilt * 2);
  };

  const handlePointerLeave = () => {
    clearSpotlightVars(ref.current);
    rawRx.set(0);
    rawRy.set(0);
  };

  return (
    <motion.button
      ref={ref}
      layout={layout}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      whileTap={disabled ? undefined : { scale: 0.975 }}
      transition={SPRING_SNAPPY}
      style={{
        transformPerspective: 980,
        rotateX,
        rotateY,
      }}
      className={`spotlight-surface tilt-card-shell ${className}`}
    >
      <div className="tilt-glare" aria-hidden="true" />
      {children}
    </motion.button>
  );
}

export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  fullWidth = false,
}: {
  options: Array<{ value: T; label: string; count?: number }>;
  value: T;
  onChange: (v: T) => void;
  layoutId: string;
  fullWidth?: boolean;
}) {
  return (
    <div
      role="tablist"
      className={`inline-flex items-center gap-1 rounded-2xl border border-slate-900/12 dark:border-white/16 bg-slate-900/[0.06] dark:bg-[#0B0D16]/48 p-1 backdrop-blur-2xl shadow-[inset_0_1px_2px_rgba(15,23,42,0.08)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.18),inset_0_2px_8px_rgba(0,0,0,0.38)] ${
        fullWidth ? 'w-full' : ''
      }`}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`relative z-10 flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 min-h-[44px] lg:min-h-0 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              fullWidth ? 'flex-1' : ''
            } ${
              active
                ? 'text-white dark:text-[#141622]'
                : 'text-slate-700 hover:text-slate-900 dark:text-[var(--ink-secondary)] dark:hover:text-white'
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={SPRING_SNAPPY}
                className="absolute inset-0 -z-10 rounded-xl border border-slate-900/90 dark:border-white/70 bg-gradient-to-b from-slate-800 to-slate-900 dark:from-white/95 dark:via-[#E4EBF6]/90 dark:to-[#C4CFE3]/85 shadow-[0_4px_12px_rgba(15,23,42,0.2)] dark:shadow-[0_6px_18px_rgba(238,243,250,0.28),inset_0_1px_0_rgba(255,255,255,1),inset_0_-2px_5px_rgba(79,95,118,0.24)]"
              />
            )}
            <span>{opt.label}</span>
            {typeof opt.count === 'number' && opt.count > 0 && (
              <span className={`font-mono-num text-[11px] ${active ? 'text-white/80 dark:text-[#141622]/75' : 'text-[var(--ink-muted)]'}`}>
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function SpringModal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 'max-w-lg',
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/45 dark:bg-[#05060A]/78 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 26 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 14 }}
            transition={SPRING_BOUNCY}
            className={`relative z-10 w-full ${maxWidth} max-h-[90vh] overflow-hidden rounded-3xl surface flex flex-col`}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-900/10 dark:border-white/14 bg-slate-900/[0.02] dark:bg-white/[0.03] px-6 py-4">
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white truncate">{title}</h2>
                {subtitle && (
                  <p className="mt-0.5 text-sm text-[var(--ink-secondary)] truncate">{subtitle}</p>
                )}
              </div>
              <motion.button
                type="button"
                onClick={onClose}
                whileTap={{ scale: 0.9 }}
                aria-label="Tutup dialog"
                className="btn-glass flex h-11 w-11 lg:h-9 lg:w-9 shrink-0 items-center justify-center rounded-xl text-[var(--ink-secondary)] hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </motion.button>
            </div>
            <div className="overflow-y-auto px-6 py-5 text-[var(--ink)]">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function StatusText({
  tone,
  label,
}: {
  tone: 'success' | 'warn' | 'danger' | 'neutral' | 'accent';
  label: string;
}) {
  const styles = {
    success: 'text-emerald-700 dark:text-[#34D399]',
    warn: 'text-amber-700 dark:text-[#FBBF24]',
    danger: 'text-rose-700 dark:text-[#FB7185]',
    neutral: 'text-slate-600 dark:text-[#BAC4D8]',
    accent: 'text-slate-700 dark:text-[#CBD5E7]',
  };
  return <span className={`font-semibold text-xs whitespace-nowrap ${styles[tone]}`}>{label}</span>;
}
