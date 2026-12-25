import DOMPurify from 'dompurify';
import type { GraphicAspectRatio, GraphicTargetType } from '../types';

export interface SvgLayerInfo {
  id: string;
  label: string;
  visible: boolean;
  fill: string;
  stroke: string;
}

export interface SvgTextInfo {
  index: number;
  text: string;
}

export function sanitizeSvg(rawSvg: string): string {
  return DOMPurify.sanitize(rawSvg, {
    USE_PROFILES: { svg: true, svgFilters: true },
    ADD_ATTR: ['data-layer-name', 'data-layer-id', 'letter-spacing', 'font-family', 'dominant-baseline', 'text-anchor'],
  });
}

export function getViewBox(aspectRatio: GraphicAspectRatio): { width: number; height: number } {
  switch (aspectRatio) {
    case '1:1':
      return { width: 600, height: 600 };
    case '4:3':
      return { width: 640, height: 480 };
    case '4:5':
      return { width: 540, height: 675 };
    case '9:16':
      return { width: 450, height: 800 };
  }
}

export function buildTemplateSvg(opts: {
  title: string;
  subtitle: string;
  badgeText: string;
  priceText: string;
  footerText: string;
  aspectRatio: GraphicAspectRatio;
  targetType: GraphicTargetType;
  theme: 'studio-ember' | 'charcoal-gold' | 'matcha-clean' | 'daylight-minimal';
}): string {
  const { width, height } = getViewBox(opts.aspectRatio);
  const palettes = {
    'studio-ember': { bg: '#FFFFFF', panel: '#111318', accent: '#E85D2A', accentSoft: '#FEF1EC', ink: '#111318', muted: '#5A6270', onDark: '#FFFFFF' },
    'charcoal-gold': { bg: '#111318', panel: '#1E2129', accent: '#F29F3D', accentSoft: '#2A251B', ink: '#FFFFFF', muted: '#A3AAB8', onDark: '#111318' },
    'matcha-clean': { bg: '#F4F7F5', panel: '#0E4D37', accent: '#0E7A4D', accentSoft: '#DCEFE6', ink: '#0E241B', muted: '#4A6358', onDark: '#FFFFFF' },
    'daylight-minimal': { bg: '#F7F8FA', panel: '#FFFFFF', accent: '#111318', accentSoft: '#E5E7EB', ink: '#111318', muted: '#6B7280', onDark: '#FFFFFF' },
  };
  const p = palettes[opts.theme];
  const pad = Math.round(width * 0.08);
  const titleSize = Math.round(Math.min(width, height) * 0.092);
  const subSize = Math.round(Math.min(width, height) * 0.036);
  const centerX = Math.round(width / 2);

  const cupY = opts.aspectRatio === '9:16' ? Math.round(height * 0.56) : Math.round(height * 0.62);
  const cupScale = Math.min(width, height) / 520;

  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const safeTitle = esc(opts.title.slice(0, 42));
  const safeSub = esc(opts.subtitle.slice(0, 72));
  const safeBadge = esc(opts.badgeText.slice(0, 26));
  const safePrice = esc(opts.priceText.slice(0, 22));
  const safeFooter = esc(opts.footerText.slice(0, 40));

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
  <g id="layer-bg" data-layer-name="Latar Belakang">
    <rect x="0" y="0" width="${width}" height="${height}" fill="${p.bg}" />
  </g>
  <g id="layer-shapes" data-layer-name="Aksen Geometris">
    <circle cx="${width - pad * 0.7}" cy="${Math.round(height * 0.2)}" r="${Math.round(width * 0.3)}" fill="${p.accentSoft}" />
    <rect x="${pad}" y="${pad}" width="${width - pad * 2}" height="${height - pad * 2}" rx="28" fill="none" stroke="${p.accent}" stroke-width="2" stroke-opacity="0.25" />
    <path d="M ${pad} ${Math.round(height * 0.76)} Q ${centerX} ${Math.round(height * 0.69)} ${width - pad} ${Math.round(height * 0.76)} L ${width - pad} ${height - pad} L ${pad} ${height - pad} Z" fill="${p.panel}" opacity="0.96" />
  </g>
  <g id="layer-icon" data-layer-name="Ilustrasi Cangkir">
    <g transform="translate(${centerX}, ${cupY}) scale(${cupScale.toFixed(2)})">
      <ellipse cx="0" cy="48" rx="74" ry="14" fill="${p.accent}" opacity="0.22" />
      <path d="M -52 -42 L 52 -42 L 40 42 C 39 50 -39 50 -40 42 Z" fill="${p.accent}" />
      <path d="M 48 -28 C 72 -28 74 14 44 16" fill="none" stroke="${p.accent}" stroke-width="10" stroke-linecap="round" />
      <rect x="-56" y="-52" width="112" height="14" rx="7" fill="${p.panel}" />
      <path d="M -20 -68 C -26 -82 -14 -88 -18 -100" fill="none" stroke="${p.accent}" stroke-width="5" stroke-linecap="round" opacity="0.7" />
      <path d="M 2 -72 C -4 -86 8 -92 4 -104" fill="none" stroke="${p.accent}" stroke-width="5" stroke-linecap="round" opacity="0.7" />
      <path d="M 24 -68 C 18 -82 30 -88 26 -100" fill="none" stroke="${p.accent}" stroke-width="5" stroke-linecap="round" opacity="0.7" />
    </g>
  </g>
  <g id="layer-badge" data-layer-name="Label Promo">
    <rect x="${pad + 18}" y="${pad + 20}" width="${Math.max(120, Math.min(260, safeBadge.length * 10 + 36))}" height="36" rx="18" fill="${p.accent}" />
    <text x="${pad + 36}" y="${pad + 43}" fill="#FFFFFF" font-family="Plus Jakarta Sans, sans-serif" font-size="14" font-weight="700">${safeBadge}</text>
  </g>
  <g id="layer-headline" data-layer-name="Judul Utama">
    <text x="${pad + 18}" y="${pad + 112}" fill="${p.ink}" font-family="Plus Jakarta Sans, sans-serif" font-size="${titleSize}" font-weight="800" letter-spacing="-1">${safeTitle}</text>
    <text x="${pad + 18}" y="${pad + 112 + Math.round(subSize * 1.9)}" fill="${p.muted}" font-family="Plus Jakarta Sans, sans-serif" font-size="${subSize}" font-weight="500">${safeSub}</text>
  </g>
  <g id="layer-footer" data-layer-name="Harga &amp; Footer">
    <text x="${pad + 26}" y="${height - pad - 38}" fill="${opts.theme === 'daylight-minimal' ? '#111318' : '#FFFFFF'}" font-family="Plus Jakarta Sans, sans-serif" font-size="${Math.round(titleSize * 0.65)}" font-weight="700">${safePrice}</text>
    <text x="${width - pad - 26}" y="${height - pad - 42}" text-anchor="end" fill="${opts.theme === 'daylight-minimal' ? '#6B7280' : '#D1D5DB'}" font-family="Plus Jakarta Sans, sans-serif" font-size="${Math.round(subSize * 0.85)}" font-weight="600">${safeFooter}</text>
  </g>
</svg>`;
}

function parseSvgDom(svgStr: string): Document {
  const parser = new DOMParser();
  const doc = parser.parseFromString(sanitizeSvg(svgStr), 'image/svg+xml');
  const svgEl = doc.querySelector('svg');
  if (svgEl) {
    // Ensure top-level <g> layers have IDs
    let idx = 1;
    for (const child of Array.from(svgEl.children)) {
      if (child.tagName.toLowerCase() === 'g' && !child.getAttribute('id')) {
        child.setAttribute('id', `layer-${idx++}`);
      }
    }
  }
  return doc;
}

function serializeSvgDom(doc: Document): string {
  const svgEl = doc.querySelector('svg');
  if (!svgEl) return '';
  return sanitizeSvg(new XMLSerializer().serializeToString(svgEl));
}

export function extractSvgLayers(svgStr: string): SvgLayerInfo[] {
  const doc = parseSvgDom(svgStr);
  const svgEl = doc.querySelector('svg');
  if (!svgEl) return [];
  const groups = Array.from(svgEl.children).filter((el) => el.tagName.toLowerCase() === 'g');
  return groups.map((g, i) => {
    const id = g.getAttribute('id') || `layer-${i + 1}`;
    const label = g.getAttribute('data-layer-name') || id.replace(/^layer-/, 'Layer ');
    const display = g.getAttribute('display');
    const style = g.getAttribute('style') || '';
    const hidden = display === 'none' || style.includes('display: none') || style.includes('display:none');
    const firstShape = g.querySelector('rect, circle, path, ellipse, polygon, text');
    const fill = firstShape?.getAttribute('fill') || '#111318';
    const stroke = firstShape?.getAttribute('stroke') || 'none';
    return {
      id,
      label,
      visible: !hidden,
      fill: /^#[0-9a-fA-F]{3,8}$/.test(fill) ? fill : '#111318',
      stroke: /^#[0-9a-fA-F]{3,8}$/.test(stroke) ? stroke : '#E85D2A',
    };
  });
}

export function extractSvgTexts(svgStr: string): SvgTextInfo[] {
  const doc = parseSvgDom(svgStr);
  const texts = Array.from(doc.querySelectorAll('text'));
  return texts.map((el, index) => ({
    index,
    text: el.textContent || '',
  }));
}

export function toggleSvgLayerVisibility(svgStr: string, layerId: string): string {
  const doc = parseSvgDom(svgStr);
  const target = doc.getElementById(layerId);
  if (!target) return svgStr;
  const hidden = target.getAttribute('display') === 'none';
  if (hidden) {
    target.removeAttribute('display');
  } else {
    target.setAttribute('display', 'none');
  }
  return serializeSvgDom(doc);
}

export function moveSvgLayer(svgStr: string, layerId: string, direction: 'up' | 'down'): string {
  const doc = parseSvgDom(svgStr);
  const svgEl = doc.querySelector('svg');
  if (!svgEl) return svgStr;
  const groups = Array.from(svgEl.children).filter((el) => el.tagName.toLowerCase() === 'g');
  const idx = groups.findIndex((g) => g.getAttribute('id') === layerId);
  if (idx < 0) return svgStr;
  if (direction === 'up' && idx < groups.length - 1) {
    // Move later in DOM = higher z-order
    svgEl.insertBefore(groups[idx + 1], groups[idx]);
  } else if (direction === 'down' && idx > 0) {
    svgEl.insertBefore(groups[idx], groups[idx - 1]);
  }
  return serializeSvgDom(doc);
}

export function updateSvgText(svgStr: string, textIndex: number, newValue: string): string {
  const doc = parseSvgDom(svgStr);
  const texts = Array.from(doc.querySelectorAll('text'));
  const el = texts[textIndex];
  if (!el) return svgStr;
  el.textContent = newValue;
  return serializeSvgDom(doc);
}

export function updateSvgLayerColor(svgStr: string, layerId: string, newFill: string): string {
  const doc = parseSvgDom(svgStr);
  const g = doc.getElementById(layerId);
  if (!g) return svgStr;
  const shapes = Array.from(g.querySelectorAll('rect, circle, path, ellipse, polygon, text'));
  let updated = false;
  for (const s of shapes) {
    const curFill = s.getAttribute('fill');
    if (curFill && curFill !== 'none' && !s.getAttribute('data-preserve-fill')) {
      s.setAttribute('fill', newFill);
      updated = true;
      break;
    }
  }
  if (!updated && shapes[0]) {
    shapes[0].setAttribute('stroke', newFill);
  }
  return serializeSvgDom(doc);
}

export function downloadSvgFile(filename: string, svgStr: string): void {
  const safe = sanitizeSvg(svgStr);
  const blob = new Blob([safe], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.svg') ? filename : `${filename}.svg`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
