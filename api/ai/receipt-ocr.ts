import type { Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';

export const config = { maxDuration: 45 };

interface IngredientInput {
  id: string;
  name: string;
  unit: string;
}

export default async function handler(req: Request, res: Response) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Metode tidak didukung.' });
  }

  const { imageBase64, mimeType, ingredients } = (req.body ?? {}) as {
    imageBase64?: unknown;
    mimeType?: unknown;
    ingredients?: IngredientInput[];
  };

  if (typeof imageBase64 !== 'string' || imageBase64.length < 50) {
    return res.status(400).json({ error: 'Foto nota belanja wajib diunggah.' });
  }

  const safeMime =
    typeof mimeType === 'string' && /^image\/(jpeg|jpg|png|webp)$/i.test(mimeType)
      ? mimeType
      : 'image/jpeg';

  const ingList = Array.isArray(ingredients)
    ? ingredients
        .filter((i) => i && typeof i.id === 'string' && typeof i.name === 'string')
        .slice(0, 100)
    : [];

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return res.status(402).json({
      error:
        'Scan OCR foto nota memerlukan GEMINI_API_KEY pada Environment Variables. Anda tetap dapat mengisi form pembelian secara manual.',
    });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const ingLines = ingList.map((i) => `- id: "${i.id}", nama: "${i.name}", satuan: "${i.unit}"`).join('\n');

    const prompt = [
      'Ekstrak data nota/faktur belanja bahan baku F&B dari gambar berikut untuk mengisi draf pembukuan pembelian (Human-in-the-Loop).',
      'Cocokkan item utama pada nota dengan daftar bahan baku gudang di bawah bila memungkinkan.',
      'Jika nota berisi beberapa item, pilih item bahan baku bernilai terbesar sebagai item utama dan rangkum sisanya di field "notes".',
      'Kembalikan HANYA JSON valid tanpa markdown:',
      '{"supplier":"string","invoiceNo":"string|null","date":"YYYY-MM-DD|null","matchedIngredientId":"string|null","rawItemName":"string","qty":number,"unitPrice":number,"discount":number,"shippingCost":number,"method":"Tunai"|"Kredit","confidence":number,"notes":"string"}',
      '',
      'Daftar Bahan Baku Gudang:',
      ingLines,
    ].join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt },
            { inlineData: { mimeType: safeMime, data: imageBase64 } },
          ],
        },
      ],
      config: {
        temperature: 0.1,
        responseMimeType: 'application/json',
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim()) as Record<string, unknown>;
    const validIds = new Set(ingList.map((i) => i.id));
    const matchedIngredientId =
      typeof parsed.matchedIngredientId === 'string' && validIds.has(parsed.matchedIngredientId)
        ? parsed.matchedIngredientId
        : null;

    return res.status(200).json({
      source: 'GEMINI',
      supplier: typeof parsed.supplier === 'string' ? parsed.supplier.trim().slice(0, 120) : '',
      invoiceNo: typeof parsed.invoiceNo === 'string' ? parsed.invoiceNo.trim().slice(0, 64) : '',
      date:
        typeof parsed.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date)
          ? parsed.date
          : '',
      matchedIngredientId,
      rawItemName: typeof parsed.rawItemName === 'string' ? parsed.rawItemName.trim().slice(0, 120) : '',
      qty: Math.max(0.01, Number(parsed.qty) || 1),
      unitPrice: Math.max(0, Math.round(Number(parsed.unitPrice) || 0)),
      discount: Math.max(0, Math.round(Number(parsed.discount) || 0)),
      shippingCost: Math.max(0, Math.round(Number(parsed.shippingCost) || 0)),
      method: parsed.method === 'Kredit' ? 'Kredit' : 'Tunai',
      confidence:
        typeof parsed.confidence === 'number' && Number.isFinite(parsed.confidence)
          ? Math.max(0, Math.min(1, parsed.confidence))
          : 0.75,
      notes: typeof parsed.notes === 'string' ? parsed.notes.trim().slice(0, 300) : '',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal membaca foto nota dengan AI.';
    return res.status(500).json({ error: message });
  }
}
