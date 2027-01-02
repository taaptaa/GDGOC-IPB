import type { MenuItem, OrderType, PosPaymentMethod } from '../types';

export type NaturalPosActionOp = 'add' | 'remove' | 'clear_item';

export interface NaturalPosAction {
  op: NaturalPosActionOp;
  menuId: string;
  menuName: string;
  qty: number;
}

export interface NaturalPosParseResult {
  source: 'GEMINI' | 'RULE_FALLBACK';
  rawUtterance: string;
  actions: NaturalPosAction[];
  paymentMethod?: PosPaymentMethod;
  cashReceived?: number;
  orderType?: OrderType;
  unrecognizedPhrases: string[];
  summary: string;
}

const NUMBER_WORDS: Record<string, number> = {
  satu: 1,
  se: 1,
  siji: 1,
  hiji: 1,
  dua: 2,
  loro: 2,
  kalih: 2,
  tiga: 3,
  telu: 3,
  tilu: 3,
  empat: 4,
  papat: 4,
  opat: 4,
  lima: 5,
  limo: 5,
  enam: 6,
  enem: 6,
  genep: 6,
  tujuh: 7,
  pitu: 7,
  delapan: 8,
  wolu: 8,
  sembilan: 9,
  songo: 9,
  sepuluh: 10,
  sedoso: 10,
  sebelas: 11,
  selusin: 12,
};

const SLANG_MONEY: Record<string, number> = {
  goceng: 5000,
  ceban: 10000,
  seceng: 1000,
  noban: 20000,
  selawe: 25000,
  selawé: 25000,
  gocap: 50000,
  cepek: 100000,
  secap: 100000,
};

const CANCEL_KEYWORDS = [
  'batal',
  'batalin',
  'gak jadi',
  'ga jadi',
  'nggak jadi',
  'tidak jadi',
  'hapus',
  'cancel',
];

const REDUCE_KEYWORDS = ['kurangi', 'kurangin', 'dikurangi', 'minus'];

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s.,]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseIndonesianMoney(text: string): number | undefined {
  for (const [slang, value] of Object.entries(SLANG_MONEY)) {
    if (new RegExp(`\\b${slang}\\b`, 'i').test(text)) {
      return value;
    }
  }

  const bayarMatch = text.match(
    /(?:bayar|uang|tunai|cash|kasih|diterima)\s*(?:rp\.?\s*)?(\d+(?:[.,]\d+)?)\s*(rb|ribu|k)?/i
  );
  if (bayarMatch) {
    const rawNum = bayarMatch[1].replace(/\./g, '').replace(',', '.');
    const numeric = Number(rawNum);
    if (!Number.isNaN(numeric) && numeric > 0) {
      const unit = (bayarMatch[2] || '').toLowerCase();
      if (unit === 'rb' || unit === 'ribu' || unit === 'k') {
        return Math.round(numeric * 1000);
      }
      if (numeric < 1000) {
        return Math.round(numeric * 1000);
      }
      return Math.round(numeric);
    }
  }

  return undefined;
}

function extractQuantityFromClause(clause: string, menuWords: string[]): number {
  const withoutMenu = menuWords.reduce(
    (acc, w) => acc.replace(new RegExp(`\\b${w}\\b`, 'gi'), ' '),
    clause
  );

  const digitMatch = withoutMenu.match(/\b(\d{1,3})\b/);
  if (digitMatch) {
    const parsed = Number(digitMatch[1]);
    if (parsed > 0 && parsed <= 200) return parsed;
  }

  for (const [word, val] of Object.entries(NUMBER_WORDS)) {
    if (new RegExp(`\\b${word}\\b`, 'i').test(withoutMenu)) {
      return val;
    }
  }

  return 1;
}

function buildMenuAliases(menu: MenuItem): string[] {
  const norm = normalizeText(menu.name);
  const tokens = norm.split(' ').filter((t) => t.length >= 3);
  const aliases = new Set<string>([norm]);

  if (norm.includes('kopi susu')) {
    aliases.add('kopi susu');
    aliases.add('es kopi susu');
    aliases.add('es kopi');
    aliases.add('es kopsus');
    aliases.add('kopsus');
  }
  if (norm.includes('aren')) {
    aliases.add('kopi aren');
    aliases.add('kopsus aren');
    aliases.add('es kopi aren');
  }
  if (norm.includes('americano')) {
    aliases.add('americano');
    aliases.add('amano');
    aliases.add('kopi hitam');
    aliases.add('kopi item');
  }
  if (norm.includes('latte')) {
    aliases.add('latte');
    aliases.add('cafe latte');
    aliases.add('caffe latte');
    aliases.add('kopi latte');
  }
  if (norm.includes('cokelat') || norm.includes('coklat')) {
    aliases.add('cokelat');
    aliases.add('coklat');
    aliases.add('es cokelat');
    aliases.add('es coklat');
    aliases.add('choco');
  }
  if (norm.includes('roti') && !norm.includes('paket')) {
    aliases.add('roti panggang');
    aliases.add('roti bakar');
    aliases.add('roti');
    aliases.add('toast');
  }
  if (norm.includes('paket')) aliases.add('paket');

  if (tokens.length >= 2) {
    aliases.add(tokens.slice(0, 2).join(' '));
  }
  return Array.from(aliases).sort((a, b) => b.length - a.length);
}

function matchMenuInClause(clause: string, menus: MenuItem[]): { menu: MenuItem; matchedText: string } | null {
  let best: { menu: MenuItem; matchedText: string; score: number } | null = null;

  for (const menu of menus) {
    const aliases = buildMenuAliases(menu);
    for (const alias of aliases) {
      if (alias.length < 3) continue;
      if (clause.includes(alias)) {
        const score = alias.length * 10 + (alias === normalizeText(menu.name) ? 50 : 0);
        if (!best || score > best.score) {
          best = { menu, matchedText: alias, score };
        }
      }
    }
  }

  if (best) return { menu: best.menu, matchedText: best.matchedText };

  const clauseTokens = clause.split(' ').filter((t) => t.length >= 4);
  for (const menu of menus) {
    const menuTokens = normalizeText(menu.name).split(' ').filter((t) => t.length >= 4);
    const hits = menuTokens.filter((mt) => clauseTokens.includes(mt));
    if (hits.length >= 1) {
      const score = hits.join(' ').length;
      if (!best || score > best.score) {
        best = { menu, matchedText: hits.join(' '), score };
      }
    }
  }

  return best ? { menu: best.menu, matchedText: best.matchedText } : null;
}

/**
 * Deterministic local parser for Indonesian natural-language POS utterances.
 * Never invents prices or totals; only emits structured cart operations.
 */
export function parseNaturalPosFallback(
  utterance: string,
  menus: MenuItem[]
): NaturalPosParseResult {
  const cleaned = normalizeText(utterance);
  if (!cleaned) {
    return {
      source: 'RULE_FALLBACK',
      rawUtterance: utterance,
      actions: [],
      unrecognizedPhrases: [],
      summary: 'Masukkan atau ucapkan pesanan terlebih dahulu.',
    };
  }

  let orderType: OrderType | undefined;
  if (/\b(bawa pulang|bungkus|take\s*away|takeaway)\b/i.test(cleaned)) {
    orderType = 'Bawa pulang';
  } else if (/\b(makan di tempat|dine\s*in|di sini|disini)\b/i.test(cleaned)) {
    orderType = 'Makan di tempat';
  }

  let paymentMethod: PosPaymentMethod | undefined;
  if (/\b(qris|scan|barcode)\b/i.test(cleaned)) {
    paymentMethod = 'QRIS';
  } else if (/\b(debit|kartu|edc)\b/i.test(cleaned)) {
    paymentMethod = 'Debit';
  } else if (/\b(tunai|cash|bayar|uang|selawe|ceban|gocap|cepek|goceng|noban)\b/i.test(cleaned)) {
    paymentMethod = 'Tunai';
  }

  const cashReceived = parseIndonesianMoney(cleaned);

  const clauses = cleaned
    .split(/(?:,|\.|;|\bdan\b|\bsama\b|\bkaro\b|\btapi\b|\beh\b|\blalu\b|\bterus\b)/i)
    .map((c) => c.trim())
    .filter(Boolean);

  const actions: NaturalPosAction[] = [];
  const unrecognizedPhrases: string[] = [];

  for (const clause of clauses) {
    const isPaymentOnly =
      /^(?:bayar|uang|tunai|cash|qris|debit|bawa pulang|bungkus|makan di tempat)/.test(clause) &&
      !matchMenuInClause(clause, menus);
    if (isPaymentOnly) continue;

    const isCancel = CANCEL_KEYWORDS.some((kw) => clause.includes(kw));
    const isReduce = REDUCE_KEYWORDS.some((kw) => clause.includes(kw));

    const matched = matchMenuInClause(clause, menus);
    if (!matched) {
      if (clause.length >= 4 && !/^\d+$/.test(clause)) {
        unrecognizedPhrases.push(clause);
      }
      continue;
    }

    const menuWords = matched.matchedText.split(' ');
    const hasExplicitQty =
      /\b\d{1,3}\b/.test(
        menuWords.reduce((acc, w) => acc.replace(new RegExp(`\\b${w}\\b`, 'gi'), ' '), clause)
      ) ||
      Object.keys(NUMBER_WORDS).some((nw) =>
        new RegExp(`\\b${nw}\\b`, 'i').test(
          menuWords.reduce((acc, w) => acc.replace(new RegExp(`\\b${w}\\b`, 'gi'), ' '), clause)
        )
      );

    if (isCancel && !hasExplicitQty) {
      actions.push({
        op: 'clear_item',
        menuId: matched.menu.id,
        menuName: matched.menu.name,
        qty: 0,
      });
    } else if (isCancel || isReduce) {
      const qty = extractQuantityFromClause(clause, menuWords);
      actions.push({
        op: 'remove',
        menuId: matched.menu.id,
        menuName: matched.menu.name,
        qty,
      });
    } else {
      const qty = extractQuantityFromClause(clause, menuWords);
      actions.push({
        op: 'add',
        menuId: matched.menu.id,
        menuName: matched.menu.name,
        qty,
      });
    }
  }

  const parts: string[] = [];
  for (const a of actions) {
    if (a.op === 'add') parts.push(`+${a.qty} ${a.menuName}`);
    else if (a.op === 'remove') parts.push(`-${a.qty} ${a.menuName}`);
    else parts.push(`hapus ${a.menuName}`);
  }
  if (cashReceived) parts.push(`bayar Rp${cashReceived.toLocaleString('id-ID')}`);
  if (paymentMethod && !cashReceived) parts.push(paymentMethod);
  if (orderType) parts.push(orderType);

  const summary =
    parts.length > 0
      ? `Dikenali: ${parts.join(' · ')}`
      : 'Tidak ada item katalog yang cocok dengan ucapan tersebut.';

  return {
    source: 'RULE_FALLBACK',
    rawUtterance: utterance,
    actions,
    paymentMethod,
    cashReceived,
    orderType,
    unrecognizedPhrases,
    summary,
  };
}
