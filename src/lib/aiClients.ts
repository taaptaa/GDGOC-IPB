import type { Ingredient, MenuItem, PaymentMethodPurchase } from '../types';
import {
  parseNaturalPosFallback,
  type NaturalPosParseResult,
} from './posNaturalParser';

export interface ReceiptOcrDraft {
  source: 'GEMINI';
  supplier: string;
  invoiceNo: string;
  date: string;
  matchedIngredientId: string | null;
  rawItemName: string;
  qty: number;
  unitPrice: number;
  discount: number;
  shippingCost: number;
  method: PaymentMethodPurchase;
  confidence: number;
  notes: string;
}

export async function parsePosUtteranceSmart(
  utterance: string,
  menus: MenuItem[],
  options?: { preferLocalOnly?: boolean }
): Promise<NaturalPosParseResult> {
  if (
    options?.preferLocalOnly ||
    (typeof navigator !== 'undefined' && !navigator.onLine)
  ) {
    return parseNaturalPosFallback(utterance, menus);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5500);

  try {
    const res = await fetch('/api/ai/pos-parse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        utterance,
        menuCatalog: menus.map((m) => ({ id: m.id, name: m.name, category: m.category })),
      }),
    });

    if (!res.ok) {
      return parseNaturalPosFallback(utterance, menus);
    }

    const data = (await res.json()) as {
      fallback?: boolean;
      source?: 'GEMINI';
      actions?: NaturalPosParseResult['actions'];
      paymentMethod?: NaturalPosParseResult['paymentMethod'];
      cashReceived?: number;
      orderType?: NaturalPosParseResult['orderType'];
      unrecognizedPhrases?: string[];
    };

    if (data.fallback || !Array.isArray(data.actions)) {
      return parseNaturalPosFallback(utterance, menus);
    }

    const parts: string[] = [];
    for (const a of data.actions) {
      if (a.op === 'add') parts.push(`+${a.qty} ${a.menuName}`);
      else if (a.op === 'remove') parts.push(`-${a.qty} ${a.menuName}`);
      else parts.push(`hapus ${a.menuName}`);
    }
    if (data.cashReceived) parts.push(`bayar Rp${data.cashReceived.toLocaleString('id-ID')}`);
    if (data.paymentMethod && !data.cashReceived) parts.push(data.paymentMethod);
    if (data.orderType) parts.push(data.orderType);

    return {
      source: 'GEMINI',
      rawUtterance: utterance,
      actions: data.actions,
      paymentMethod: data.paymentMethod,
      cashReceived: data.cashReceived,
      orderType: data.orderType,
      unrecognizedPhrases: data.unrecognizedPhrases || [],
      summary:
        parts.length > 0
          ? `AI mengenali: ${parts.join(' · ')}`
          : 'Tidak ada item katalog yang cocok dengan ucapan tersebut.',
    };
  } catch {
    return parseNaturalPosFallback(utterance, menus);
  } finally {
    clearTimeout(timeout);
  }
}

async function compressImageToBase64(file: File): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file foto nota.'));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => {
        const [, raw] = dataUrl.split(',');
        resolve({ base64: raw || '', mimeType: file.type || 'image/jpeg' });
      };
      img.onload = () => {
        const maxDim = 1280;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          const [, raw] = dataUrl.split(',');
          resolve({ base64: raw || '', mimeType: file.type || 'image/jpeg' });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', 0.82);
        const [, base64] = compressed.split(',');
        resolve({ base64: base64 || '', mimeType: 'image/jpeg' });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export async function scanPurchaseReceiptImage(
  file: File,
  ingredients: Ingredient[]
): Promise<ReceiptOcrDraft> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('Scan OCR nota memerlukan koneksi internet. Anda tetap bisa input manual secara offline.');
  }

  const { base64, mimeType } = await compressImageToBase64(file);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);

  try {
    const res = await fetch('/api/ai/receipt-ocr', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        imageBase64: base64,
        mimeType,
        ingredients: ingredients.map((i) => ({ id: i.id, name: i.name, unit: i.unit })),
      }),
    });

    const data = (await res.json()) as ReceiptOcrDraft & { error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'Gagal membaca foto nota belanja.');
    }
    return data;
  } finally {
    clearTimeout(timeout);
  }
}
