import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import JSZip from 'jszip';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '2mb' }));

function hasGeminiKey(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key !== 'MY_GEMINI_API_KEY' && key.trim().length > 10);
}

async function createTextGeminiClient() {
  const { GoogleGenAI } = await import('@google/genai');
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      timeout: 60_000,
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

function safeParseJson(text: string | undefined): unknown {
  if (!text) return null;
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  return JSON.parse(candidate);
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'laris-app' });
});

app.get('/api/studio/capabilities', (_req, res) => {
  res.json({
    templateStudio: true,
    svgUpload: true,
    aiTextAvailable: hasGeminiKey(),
    aiSvgLayeringAvailable: hasGeminiKey(),
  });
});

app.post('/api/sync/transactions', (req, res) => {
  const { ids } = req.body ?? {};
  if (!Array.isArray(ids) || ids.length > 200) {
    res.status(400).json({ error: 'Daftar ID transaksi tidak valid.' });
    return;
  }
  const cleanIds = ids
    .filter((id): id is string => typeof id === 'string' && /^[a-zA-Z0-9_\-]{1,64}$/.test(id));
  res.json({
    ok: true,
    syncedIds: cleanIds,
    syncedAt: new Date().toISOString(),
  });
});

app.post('/api/ai/pos-parse', async (req, res) => {
  const { text, menus } = req.body ?? {};
  if (typeof text !== 'string' || !text.trim() || text.length > 600) {
    res.status(400).json({ error: 'Teks pesanan tidak valid (maks 600 karakter).' });
    return;
  }
  if (!Array.isArray(menus) || menus.length === 0 || menus.length > 80) {
    res.status(400).json({ error: 'Daftar menu tidak valid.' });
    return;
  }
  if (!hasGeminiKey()) {
    res.status(503).json({
      code: 'GEMINI_KEY_MISSING',
      error: 'Layanan AI parsing belum aktif di server.',
    });
    return;
  }

  try {
    const cleanMenus = menus.map((m: Record<string, unknown>) => ({
      id: String(m?.id || '').slice(0, 64),
      name: String(m?.name || '').slice(0, 120),
      price: Number(m?.price) || 0,
      category: String(m?.category || '').slice(0, 40),
    }));
    const ai = await createTextGeminiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'Kamu adalah asisten kasir F&B Indonesia yang memahami bahasa santai, slang harga (seceng=1000, ceban=10000, gocap=50000, gopek=500, cepek=100000, noban=20000), singkatan menu (kopsus=Kopi Susu Aren, amano=Americano, coklat=Cokelat Susu), serta angka bahasa daerah (Jawa: siji=1, loro=2, telu=3, papat=4, limo=5; Sunda: hiji=1, dua=2, tilu=3, opat=4, lima=5; Bali: besik=1, dua=2, telu=3). Cocokkan pesanan hanya dengan menu yang tersedia. Kembalikan JSON sesuai skema.',
      input: `Daftar menu tersedia:\n${JSON.stringify(cleanMenus)}\n\nPesanan pelanggan:\n"${text.trim()}"`,
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  menuId: { type: 'string' },
                  qty: { type: 'integer' },
                  note: { type: 'string' },
                },
                required: ['menuId', 'qty'],
              },
            },
            orderType: { type: 'string' },
            customerName: { type: 'string' },
            tableNo: { type: 'string' },
            cashMentioned: { type: 'number' },
            unmatched: { type: 'array', items: { type: 'string' } },
            summary: { type: 'string' },
          },
          required: ['items'],
        },
      },
    });
    const parsed = safeParseJson(interaction.output_text);
    if (!parsed || typeof parsed !== 'object') {
      res.status(502).json({ error: 'Respons AI tidak dapat dibaca sebagai JSON.' });
      return;
    }
    res.json(parsed);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal menghubungi layanan AI kasir.';
    res.status(502).json({ error: message, code: 'AI_UPSTREAM_ERROR' });
  }
});

app.post('/api/ai/restock', async (req, res) => {
  const { candidates, autoBudgetCap } = req.body ?? {};
  if (!Array.isArray(candidates) || candidates.length === 0 || candidates.length > 30) {
    res.status(400).json({ error: 'Daftar bahan kandidat restok tidak valid.' });
    return;
  }
  const budgetCap = Math.max(0, Number(autoBudgetCap) || 0);
  if (!hasGeminiKey()) {
    res.status(503).json({
      code: 'GEMINI_KEY_MISSING',
      error: 'Layanan AI analisis restok belum aktif di server.',
    });
    return;
  }

  try {
    const sanitized = candidates.map((c: Record<string, unknown>) => ({
      ingredientId: String(c?.ingredientId || '').slice(0, 64),
      ingredientName: String(c?.ingredientName || '').slice(0, 120),
      stock: Number(c?.stock) || 0,
      minStock: Number(c?.minStock) || 0,
      daysLeft: Number(c?.daysLeft) || 0,
      suggestedQty: Number(c?.suggestedQty) || 1,
      unit: String(c?.unit || '').slice(0, 20),
      selectedSupplier: String(c?.selectedSupplier || '').slice(0, 120),
      estimatedCost: Number(c?.estimatedCost) || 0,
      quotes: Array.isArray(c?.quotes) ? c.quotes.slice(0, 5) : [],
    }));
    const ai = await createTextGeminiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'Kamu adalah analis rantai pasok UMKM F&B Indonesia. Berikan alasan singkat, tajam, dan praktis (maks 2 kalimat per bahan) mengapa supplier tersebut dipilih dibanding kompetitor (membandingkan harga satuan, ongkir, estimasi kirim, serta batas budget otomatis pemilik). Gunakan Bahasa Indonesia yang ringkas dan profesional.',
      input: `Batas budget otomatis per PO: Rp${Math.round(budgetCap).toLocaleString('id-ID')}\n\nData kandidat restok:\n${JSON.stringify(sanitized)}`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            recommendations: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  ingredientId: { type: 'string' },
                  rationale: { type: 'string' },
                  priority: { type: 'string' },
                },
                required: ['ingredientId', 'rationale'],
              },
            },
            executiveSummary: { type: 'string' },
          },
          required: ['recommendations'],
        },
      },
    });
    const parsed = safeParseJson(interaction.output_text);
    if (!parsed || typeof parsed !== 'object') {
      res.status(502).json({ error: 'Respons AI restok tidak dapat dibaca.' });
      return;
    }
    res.json(parsed);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal menghubungi layanan AI restok.';
    res.status(502).json({ error: message, code: 'AI_UPSTREAM_ERROR' });
  }
});

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

app.post('/api/ai/ocr-receipt', express.json({ limit: '8mb' }), async (req, res) => {
  const { imageBase64, mimeType } = req.body ?? {};
  if (typeof mimeType !== 'string' || !ALLOWED_IMAGE_MIMES.has(mimeType)) {
    res.status(400).json({ error: 'Format gambar harus JPG, PNG, atau WebP.' });
    return;
  }
  if (typeof imageBase64 !== 'string' || imageBase64.length < 100 || imageBase64.length > 6_500_000) {
    res.status(400).json({ error: 'Ukuran gambar tidak valid (maks ~4,5 MB).' });
    return;
  }
  if (!/^[A-Za-z0-9+/=\s]+$/.test(imageBase64)) {
    res.status(400).json({ error: 'Encoding gambar base64 tidak valid.' });
    return;
  }
  if (!hasGeminiKey()) {
    res.status(503).json({
      code: 'GEMINI_KEY_MISSING',
      error: 'Layanan AI OCR nota belum aktif di server. Anda tetap dapat mengisi baris nota secara manual pada tabel review.',
    });
    return;
  }

  try {
    const cleanBase64 = imageBase64.replace(/\s+/g, '');
    const ai = await createTextGeminiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'Kamu adalah mesin OCR nota kulakan UMKM F&B Indonesia. Ekstrak nama toko/supplier, nomor nota/faktur (jika ada), tanggal (YYYY-MM-DD jika terbaca), diskon total, ongkir (jika ada), dan seluruh item barang (rawName, qty angka, unit, unitPrice per satuan dalam Rupiah tanpa titik, lineTotal, confidence 0-1). Jika suatu angka buram, beri confidence < 0.7 agar staf memeriksa ulang.',
      input: [
        {
          type: 'image',
          mime_type: mimeType,
          data: cleanBase64,
        },
        {
          type: 'text',
          text: 'Baca seluruh isi nota/faktur pembelian ini dan kembalikan JSON terstruktur sesuai skema.',
        },
      ],
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            supplier: { type: 'string' },
            invoiceNo: { type: 'string' },
            date: { type: 'string' },
            discount: { type: 'number' },
            shippingCost: { type: 'number' },
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  rawName: { type: 'string' },
                  qty: { type: 'number' },
                  unit: { type: 'string' },
                  unitPrice: { type: 'number' },
                  lineTotal: { type: 'number' },
                  confidence: { type: 'number' },
                },
                required: ['rawName', 'qty', 'unitPrice'],
              },
            },
            notes: { type: 'string' },
          },
          required: ['items'],
        },
      },
    });
    const parsed = safeParseJson(interaction.output_text);
    if (!parsed || typeof parsed !== 'object') {
      res.status(502).json({ error: 'Respons OCR tidak dapat dibaca.' });
      return;
    }
    res.json(parsed);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal memindai foto nota.';
    res.status(502).json({ error: message, code: 'AI_UPSTREAM_ERROR' });
  }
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

// --- Project File Export API (read-only allowlisted workspace files) ---
const EXPORT_EXCLUDED_DIRS = new Set(['node_modules', 'dist', '.git', '.aistudio', '.cache']);
const EXPORT_MEDIA_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.mp4', '.webm', '.mov']);

const EXPORT_MIME_MAP: Record<string, string> = {
  '.ts': 'text/plain; charset=utf-8',
  '.tsx': 'text/plain; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.jsx': 'text/plain; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.lock': 'text/plain; charset=utf-8',
  '.example': 'text/plain; charset=utf-8',
};

interface ExportFileEntry {
  path: string;
  absPath: string;
  size: number;
  mimeType: string;
  isMedia: boolean;
}

function isExcludedExportFile(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  if (lower === '.env') return true;
  if (lower.startsWith('.env.') && lower !== '.env.example') return true;
  if (lower.endsWith('.log') || lower.endsWith('.pem') || lower.endsWith('.key') || lower.endsWith('.zip')) return true;
  if (lower === 'firebase-applet-config.json') return true;
  if (lower.startsWith('service-account') && lower.endsWith('.json')) return true;
  if (lower === '.ds_store') return true;
  return false;
}

function collectExportFiles(rootDir: string, includeMedia: boolean): ExportFileEntry[] {
  const entries: ExportFileEntry[] = [];
  const resolvedRoot = path.resolve(rootDir);

  function walk(currentDir: string) {
    let dirItems: fs.Dirent[];
    try {
      dirItems = fs.readdirSync(currentDir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const item of dirItems) {
      if (item.isSymbolicLink()) continue;
      const fullPath = path.join(currentDir, item.name);
      if (item.isDirectory()) {
        if (EXPORT_EXCLUDED_DIRS.has(item.name)) continue;
        walk(fullPath);
      } else if (item.isFile()) {
        if (isExcludedExportFile(item.name)) continue;
        const resolvedFull = path.resolve(fullPath);
        if (!resolvedFull.startsWith(resolvedRoot + path.sep)) continue;
        let stat: fs.Stats;
        try {
          stat = fs.statSync(resolvedFull);
        } catch {
          continue;
        }
        const relPosix = path.relative(resolvedRoot, resolvedFull).split(path.sep).join('/');
        const ext = path.extname(item.name).toLowerCase();
        const isMedia = EXPORT_MEDIA_EXTS.has(ext);
        if (!includeMedia && isMedia) continue;
        entries.push({
          path: relPosix,
          absPath: resolvedFull,
          size: stat.size,
          mimeType: EXPORT_MIME_MAP[ext] || 'application/octet-stream',
          isMedia,
        });
      }
    }
  }

  walk(resolvedRoot);
  entries.sort((a, b) => a.path.localeCompare(b.path));
  return entries;
}

app.get('/api/export/manifest', (req, res) => {
  const includeMedia = req.query.includeMedia !== '0';
  const files = collectExportFiles(__dirname, includeMedia);
  const totalBytes = files.reduce((sum, f) => sum + f.size, 0);
  res.json({
    totalFiles: files.length,
    totalBytes,
    includeMedia,
    files: files.map((f) => ({
      path: f.path,
      size: f.size,
      mimeType: f.mimeType,
      isMedia: f.isMedia,
    })),
  });
});

app.get('/api/export/zip', async (req, res) => {
  try {
    const includeMedia = req.query.includeMedia !== '0';
    const files = collectExportFiles(__dirname, includeMedia);
    const zip = new JSZip();
    for (const file of files) {
      const content = fs.readFileSync(file.absPath);
      zip.file(file.path, content, {
        compression: file.isMedia ? 'STORE' : 'DEFLATE',
        compressionOptions: file.isMedia ? undefined : { level: 5 },
      });
    }
    const buffer = await zip.generateAsync({ type: 'nodebuffer' });
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="laris-ui-ux-ipb.zip"');
    res.setHeader('Cache-Control', 'no-store');
    res.send(buffer);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal membuat arsip ZIP.';
    res.status(500).json({ error: message });
  }
});

app.get('/api/export/design-md', (_req, res) => {
  const filePath = path.join(__dirname, 'DESIGN.md');
  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: 'File DESIGN.md tidak ditemukan.' });
    return;
  }
  res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="DESIGN.md"');
  res.setHeader('Cache-Control', 'no-store');
  res.sendFile(filePath);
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
