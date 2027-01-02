import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import posParseHandler from './api/ai/pos-parse.ts';
import receiptOcrHandler from './api/ai/receipt-ocr.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '6mb' }));

app.post('/api/ai/pos-parse', (req, res) => {
  void posParseHandler(req, res);
});

app.post('/api/ai/receipt-ocr', (req, res) => {
  void receiptOcrHandler(req, res);
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'laris-app' });
});

app.get('/api/studio/capabilities', (_req, res) => {
  res.json({
    templateStudio: true,
    svgUpload: true,
    aiSvgLayeringAvailable: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
  });
});

app.post('/api/svg/generate', async (req, res) => {
  const { prompt, aspectRatio, targetType } = req.body ?? {};
  if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
    res.status(400).json({ error: 'Deskripsi visual wajib diisi.' });
    return;
  }

  const hasKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
  if (!hasKey) {
    res.status(402).json({
      error:
        'Pembuatan SVG otomatis dengan AI memerlukan API key berbayar di panel Settings > Secrets. Sementara itu, Anda tetap dapat membuat desain dari Template Studio atau mengunggah file .svg untuk diedit per layer.',
    });
    return;
  }

  try {
    const { GoogleGenAI } = await import('@google/genai');
    const imageBetaAi = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: {
        timeout: 300_000,
        headers: { 'User-Agent': 'aistudio-build' },
      },
    });

    const contextLabel = targetType === 'menu' ? 'menu cafe card/sticker' : 'F&B promotional poster';
    const fullPrompt = `Create a crisp, modern, clean editable layered vector graphic (${contextLabel}) for Indonesian specialty coffee & bakery UMKM brand: ${prompt.trim()}. Use structured named <g> groups for background, accent shapes, illustration, and editable <text> headlines.`;

    const interaction = await (imageBetaAi.interactions as unknown as {
      create: (payload: Record<string, unknown>) => Promise<{
        status?: string;
        steps?: Array<{
          type?: string;
          content?: Array<{ type?: string; mime_type?: string; data?: string; text?: string }>;
        }>;
      }>;
    }).create({
      model: 'gemini-nano-banana-3',
      input: fullPrompt,
      response_format: {
        type: 'image',
        aspect_ratio: typeof aspectRatio === 'string' ? aspectRatio : '1:1',
        image_size: '1K',
      },
      generation_config: {
        thinking_level: 'medium',
        image_config: { task: 'svg_layering' },
      },
      store: false,
    });

    let svgText = '';
    let previewDataUrl = '';
    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'image' && block.data) {
            if (block.mime_type === 'image/svg+xml') {
              svgText = Buffer.from(block.data, 'base64').toString('utf-8');
            } else if (!previewDataUrl) {
              previewDataUrl = `data:${block.mime_type || 'image/png'};base64,${block.data}`;
            }
          }
        }
      }
    }

    if (!svgText) {
      res.status(502).json({
        error: `Model tidak mengembalikan layer SVG (status: ${interaction.status ?? 'unknown'}). Coba ubah deskripsi atau gunakan Template Studio.`,
      });
      return;
    }

    res.json({ svg: svgText, previewDataUrl });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal menghubungi layanan pembuat SVG.';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true' },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Laris server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
