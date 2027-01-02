import type { MenuItem, OrderType } from '../types';

export interface ParsedOrderLine {
  menuId: string;
  menuName: string;
  qty: number;
  note: string;
}

export interface ParsedOrderResult {
  items: ParsedOrderLine[];
  orderType?: OrderType;
  customerName?: string;
  tableNo?: string;
  cashMentioned?: number;
  unmatched: string[];
  summary: string;
  source: 'ai' | 'local';
}

const SLANG_AMOUNTS: Array<{ regex: RegExp; amount: number }> = [
  { regex: /\bcepek\s*rb\b|\bcepek\b/i, amount: 100_000 },
  { regex: /\bgocap\b/i, amount: 50_000 },
  { regex: /\bnoban\b|\bdua\s*puluh\s*(?:rb|ribu)\b/i, amount: 20_000 },
  { regex: /\bceban\b|\bse(?:pulu|puluh)\s*(?:rb|ribu)\b/i, amount: 10_000 },
  { regex: /\bgoceng\b|\blima\s*(?:rb|ribu)\b/i, amount: 5_000 },
  { regex: /\bseceng\b|\bseribu\b/i, amount: 1_000 },
  { regex: /\bgopek\b/i, amount: 500 },
];

const NUMBER_WORDS: Record<string, number> = {
  se: 1,
  satu: 1,
  siji: 1, // Jawa
  hiji: 1, // Sunda
  besik: 1, // Bali
  sa: 1,
  dua: 2,
  loro: 2, // Jawa
  kalih: 2, // Jawa krama
  double: 2,
  dobel: 2,
  tiga: 3,
  telu: 3, // Jawa / Bali
  tilu: 3, // Sunda
  empat: 4,
  papat: 4, // Jawa
  opat: 4, // Sunda
  lima: 5,
  limo: 5, // Jawa
  gangsal: 5,
  enam: 6,
  enem: 6,
  genep: 6,
  tujuh: 7,
  pitu: 7,
  delapan: 8,
  wolu: 8,
  dalapan: 8,
  sembilan: 9,
  songo: 9,
  salapan: 9,
  sepuluh: 10,
  sedoso: 10,
};

const MENU_ALIASES: Array<{ keywords: string[]; matchNames: string[] }> = [
  { keywords: ['paket kopi roti', 'paket', 'kombo', 'combo'], matchNames: ['paket kopi & roti', 'paket'] },
  { keywords: ['kopi susu aren', 'es kopi susu', 'kopsus aren', 'es kopi aren', 'es kopi', 'kopsus', 'es kopsus', 'gula aren', 'aren'], matchNames: ['kopi susu aren'] },
  { keywords: ['caffe latte', 'cafe latte', 'kopi latte', 'latte'], matchNames: ['caffè latte', 'caffe latte', 'latte'] },
  { keywords: ['americano', 'amano', 'kopi item', 'kopi hitam'], matchNames: ['americano'] },
  { keywords: ['cokelat susu', 'coklat susu', 'es cokelat', 'es coklat', 'coklat', 'cokelat', 'choco'], matchNames: ['cokelat susu'] },
  { keywords: ['roti panggang', 'roti bakar', 'toast', 'roti'], matchNames: ['roti panggang'] },
];

function extractNote(clause: string): string {
  const notes: string[] = [];
  if (/\b(?:less ice|es dikit|sedikit es|kurang es)\b/i.test(clause)) notes.push('less ice');
  else if (/\b(?:no ice|tanpa es|ga pake es|gak pake es)\b/i.test(clause)) notes.push('tanpa es');
  else if (/\b(?:extra ice|es banyak)\b/i.test(clause)) notes.push('extra ice');

  if (/\b(?:less sugar|gula dikit|kurang manis|sedikit gula|manis dikit)\b/i.test(clause)) notes.push('less sugar');
  else if (/\b(?:no sugar|tanpa gula|tawar|pahit|no sweet)\b/i.test(clause)) notes.push('tanpa gula');

  if (/\b(?:panas|hangat|hot|anget)\b/i.test(clause)) notes.push('hangat');
  else if (/\b(?:dingin|es|iced|ice)\b/i.test(clause) && !notes.some((n) => n.includes('ice'))) notes.push('dingin');

  if (/\b(?:extra shot|dobel shot|double shot)\b/i.test(clause)) notes.push('extra shot');
  return notes.join(', ');
}

function extractQty(clause: string): number {
  const numMatch = clause.match(/\b(\d{1,2})\s*(?:x|cup|gelas|porsi|buah|pcs|bungkus)?\b/i);
  if (numMatch) {
    const n = Number(numMatch[1]);
    if (n >= 1 && n <= 99) return n;
  }
  const tokens = clause.toLowerCase().split(/[^a-z]+/).filter(Boolean);
  for (const tok of tokens) {
    if (NUMBER_WORDS[tok]) return NUMBER_WORDS[tok];
  }
  if (/\b(?:se(?:gelas|cup|porsi|bungkus|paket))\b/i.test(clause)) return 1;
  return 1;
}

export function parseNaturalOrderLocal(rawText: string, menus: MenuItem[]): ParsedOrderResult {
  const text = rawText.trim();
  const lower = text.toLowerCase();

  let orderType: OrderType | undefined;
  if (/\b(?:bungkus|dibungkus|bawa pulang|take\s*away|takeaway|pulang)\b/i.test(lower)) {
    orderType = 'Bawa pulang';
  } else if (/\b(?:makan sini|dine\s*in|minum sini|di tempat|meja)\b/i.test(lower)) {
    orderType = 'Makan di tempat';
  }

  let tableNo: string | undefined;
  const tableMatch = lower.match(/\bmeja\s*(\d{1,3}|[a-z]\d?)\b/i);
  if (tableMatch) tableNo = tableMatch[1].toUpperCase();

  let customerName: string | undefined;
  const nameMatch = text.match(/\b(?:atas nama|nama|buat|punya)\s+([A-Za-z]{2,18})\b/i);
  if (nameMatch && !['sini', 'pulang', 'bawa', 'meja', 'yang', 'yg'].includes(nameMatch[1].toLowerCase())) {
    customerName = nameMatch[1].charAt(0).toUpperCase() + nameMatch[1].slice(1);
  }

  let cashMentioned: number | undefined;
  const cashExplicit = lower.match(/\b(?:bayar|uang|duite|duit|cash)\s*(\d{1,3})\s*(?:rb|ribu|k)\b/i);
  if (cashExplicit) {
    cashMentioned = Number(cashExplicit[1]) * 1000;
  } else {
    for (const s of SLANG_AMOUNTS) {
      if (s.regex.test(lower)) {
        cashMentioned = s.amount;
        break;
      }
    }
  }

  const clauses = text
    .split(/\s*(?:,|&|\+|\bdan\b|\bsama\b|\bkaro\b|\bjeung\b|\bterus\b|\blalu\b)\s*/i)
    .map((c) => c.trim())
    .filter(Boolean);

  const itemsMap = new Map<string, ParsedOrderLine>();
  const unmatched: string[] = [];

  for (const clause of clauses) {
    const cLow = clause.toLowerCase();
    // Skip pure payment or metadata clauses
    if (
      /^(?:bayar|uang|duit|meja|atas nama|dibungkus|bungkus|bawa pulang|makan sini|takeaway)\b/i.test(cLow) &&
      !MENU_ALIASES.some((a) => a.keywords.some((kw) => cLow.includes(kw))) &&
      !menus.some((m) => cLow.includes(m.name.toLowerCase()))
    ) {
      continue;
    }

    let matchedMenu: MenuItem | undefined;

    // 1. Direct menu name match (longest name first so "Paket Kopi & Roti" wins over "Kopi")
    const sortedMenus = [...menus].sort((a, b) => b.name.length - a.name.length);
    for (const m of sortedMenus) {
      if (cLow.includes(m.name.toLowerCase())) {
        matchedMenu = m;
        break;
      }
    }

    // 2. Alias match
    if (!matchedMenu) {
      for (const alias of MENU_ALIASES) {
        if (alias.keywords.some((kw) => cLow.includes(kw))) {
          matchedMenu = menus.find((m) =>
            alias.matchNames.some((mn) => m.name.toLowerCase().includes(mn))
          );
          if (matchedMenu) break;
        }
      }
    }

    if (matchedMenu) {
      const qty = extractQty(clause);
      const note = extractNote(clause);
      const existing = itemsMap.get(matchedMenu.id);
      if (existing) {
        existing.qty += qty;
        if (note && !existing.note.includes(note)) {
          existing.note = existing.note ? `${existing.note}, ${note}` : note;
        }
      } else {
        itemsMap.set(matchedMenu.id, {
          menuId: matchedMenu.id,
          menuName: matchedMenu.name,
          qty,
          note,
        });
      }
    } else if (cLow.length >= 3 && !/^(?:ya|dong|bang|mas|mbak|kak|bro|min|tolong|pesan|beli|order)$/i.test(cLow)) {
      unmatched.push(clause);
    }
  }

  const items = Array.from(itemsMap.values());
  const summaryParts = items.map((it) => `${it.qty}× ${it.menuName}${it.note ? ` (${it.note})` : ''}`);
  if (orderType) summaryParts.push(orderType);
  if (cashMentioned) summaryParts.push(`Bayar Rp${cashMentioned.toLocaleString('id-ID')}`);

  return {
    items,
    orderType,
    customerName,
    tableNo,
    cashMentioned,
    unmatched,
    summary: summaryParts.length > 0 ? summaryParts.join(' · ') : 'Belum ada menu dikenali.',
    source: 'local',
  };
}

export async function parseNaturalOrderSmart(
  text: string,
  menus: MenuItem[],
  forceOffline: boolean
): Promise<{ result: ParsedOrderResult; fallbackReason?: string }> {
  if (forceOffline || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return {
      result: parseNaturalOrderLocal(text, menus),
      fallbackReason: 'Mode offline aktif — menggunakan parser lokal bahasa santai.',
    };
  }

  const TIMEOUT_MS = 1000;
  const controller = new AbortController();
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  try {
    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => {
        controller.abort();
        reject(new Error('TIMEOUT'));
      }, TIMEOUT_MS);
    });

    const fetchAndParse = (async () => {
      const res = await fetch('/api/ai/pos-parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          text,
          menus: menus.map((m) => ({
            id: m.id,
            name: m.name,
            price: m.price,
            category: m.category,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'AI tidak tersedia');
      }
      return data;
    })();

    const data = await Promise.race([fetchAndParse, timeoutPromise]);

    const menuById = new Map(menus.map((m) => [m.id, m]));
    const items: ParsedOrderLine[] = [];
    for (const raw of Array.isArray(data?.items) ? data.items : []) {
      const m = menuById.get(String(raw?.menuId || ''));
      if (!m) continue;
      const qty = Math.max(1, Math.min(99, Math.round(Number(raw?.qty) || 1)));
      items.push({
        menuId: m.id,
        menuName: m.name,
        qty,
        note: typeof raw?.note === 'string' ? raw.note.slice(0, 80) : '',
      });
    }

    const orderTypeRaw = String(data?.orderType || '').toLowerCase();
    const orderType: OrderType | undefined = orderTypeRaw.includes('bawa') || orderTypeRaw.includes('take')
      ? 'Bawa pulang'
      : orderTypeRaw.includes('makan') || orderTypeRaw.includes('dine')
        ? 'Makan di tempat'
        : undefined;

    return {
      result: {
        items,
        orderType,
        customerName: typeof data?.customerName === 'string' && data.customerName.trim() ? data.customerName.trim().slice(0, 80) : undefined,
        tableNo: typeof data?.tableNo === 'string' && data.tableNo.trim() ? data.tableNo.trim().slice(0, 16) : undefined,
        cashMentioned: Number(data?.cashMentioned) > 0 ? Math.round(Number(data.cashMentioned)) : undefined,
        unmatched: Array.isArray(data?.unmatched) ? data.unmatched.map(String) : [],
        summary:
          typeof data?.summary === 'string' && data.summary.trim()
            ? data.summary.trim()
            : items.map((i) => `${i.qty}× ${i.menuName}`).join(' · '),
        source: 'ai',
      },
    };
  } catch (err) {
    const isTimeout =
      err instanceof Error && (err.message === 'TIMEOUT' || err.name === 'AbortError');
    return {
      result: parseNaturalOrderLocal(text, menus),
      fallbackReason: isTimeout
        ? 'Pembaca online melewati batas 1 detik — dialihkan ke parser lokal.'
        : err instanceof Error
          ? `${err.message} — dialihkan ke parser lokal agar kasir tetap jalan.`
          : 'Koneksi AI terputus — dialihkan ke parser lokal.',
    };
  } finally {
    if (timeoutId !== undefined) clearTimeout(timeoutId);
  }
}
