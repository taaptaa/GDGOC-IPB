import type { Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';

export const config = { maxDuration: 60 };

export default async function handler(req: Request, res: Response) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Metode tidak didukung.' });
  }

  const { prompt, aspectRatio, targetType } = req.body ?? {};
  if (typeof prompt !== 'string' || !prompt.trim()) {
    return res.status(400).json({ error: 'Deskripsi visual wajib diisi.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return res.status(402).json({
      error: 'Pembuatan SVG otomatis dengan AI memerlukan GEMINI_API_KEY pada Environment Variables Vercel. Template Studio dan unggah SVG tetap bisa digunakan.',
    });
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { timeout: 300_000, headers: { 'User-Agent': 'laris-vercel' } },
    });
    const contextLabel = targetType === 'menu' ? 'menu cafe card/sticker' : 'F&B promotional poster';
    const fullPrompt = `Create a crisp, modern, clean editable layered vector graphic (${contextLabel}) for Indonesian specialty coffee & bakery UMKM brand: ${prompt.trim()}. Use structured named <g> groups for background, accent shapes, illustration, and editable <text> headlines.`;
    const interaction = await (ai.interactions as unknown as {
      create: (payload: Record<string, unknown>) => Promise<{
        status?: string;
        steps?: Array<{ type?: string; content?: Array<{ type?: string; mime_type?: string; data?: string }> }>;
      }>;
    }).create({
      model: 'gemini-nano-banana-3',
      input: fullPrompt,
      response_format: {
        type: 'image',
        aspect_ratio: typeof aspectRatio === 'string' ? aspectRatio : '1:1',
        image_size: '1K',
      },
      generation_config: { thinking_level: 'medium', image_config: { task: 'svg_layering' } },
      store: false,
    });

    let svg = '';
    let previewDataUrl = '';
    for (const step of interaction.steps ?? []) {
      if (step.type !== 'model_output') continue;
      for (const block of step.content ?? []) {
        if (block.type !== 'image' || !block.data) continue;
        if (block.mime_type === 'image/svg+xml') svg = Buffer.from(block.data, 'base64').toString('utf8');
        else if (!previewDataUrl) previewDataUrl = `data:${block.mime_type || 'image/png'};base64,${block.data}`;
      }
    }
    if (!svg) {
      return res.status(502).json({ error: `Model tidak mengembalikan layer SVG (status: ${interaction.status ?? 'unknown'}). Coba ubah deskripsi atau gunakan Template Studio.` });
    }
    return res.status(200).json({ svg, previewDataUrl });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal menghubungi layanan pembuat SVG.';
    return res.status(500).json({ error: message });
  }
}
