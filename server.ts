import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { HARDWARE_LIST, getHardwareById } from './src/data/hardware';
import { IMAGE_MODELS, LLM_MODELS, VIDEO_MODELS, getLLMById } from './src/data/models';
import {
  QUANT_OPTIONS,
  calculateTextVRAM,
  type CachePrecision,
  type InferenceEngine,
  type QuantKey,
  type RamType,
} from './src/lib/vram-engine';
import {
  SUPPORTED_LOCALES,
  TRANSLATIONS,
  detectLocaleFromHeader,
  resolveLocale,
  type Locale,
} from './src/i18n/translations';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function injectSeoMeta(html: string, locale: Locale, baseUrl: string): string {
  const t = TRANSLATIONS[locale];
  const localeInfo = SUPPORTED_LOCALES.find((l) => l.code === locale) ?? SUPPORTED_LOCALES[0];
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const canonicalUrl = locale === 'en' ? `${cleanBase}/` : `${cleanBase}/?lang=${locale}`;

  let result = html
    .replace(/<html lang="[^"]*">/, `<html lang="${locale}">`)
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(t.seoTitle)}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
      `<meta name="description" content="${escapeHtml(t.seoDescription)}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:title" content="${escapeHtml(t.seoTitle)}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:description" content="${escapeHtml(t.seoDescription)}" />`
    )
    .replace(
      /<meta\s+property="og:locale"\s+content="[^"]*"\s*\/>/,
      `<meta property="og:locale" content="${localeInfo.ogLocale}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/,
      `<meta name="twitter:title" content="${escapeHtml(t.seoTitle)}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/,
      `<meta name="twitter:description" content="${escapeHtml(t.seoDescription)}" />`
    );

  // Inject canonical + absolute hreflang alternate tags for search engines
  const hreflangTags = SUPPORTED_LOCALES.map(
    (l) =>
      `  <link rel="alternate" hreflang="${l.code}" href="${escapeHtml(
        l.code === 'en' ? `${cleanBase}/` : `${cleanBase}/?lang=${l.code}`
      )}" />`
  ).join('\n');
  const seoLinks = `  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />\n${hreflangTags}\n  <link rel="alternate" hreflang="x-default" href="${escapeHtml(cleanBase + '/')}" />`;

  if (!result.includes('rel="canonical"')) {
    result = result.replace('</head>', `${seoLinks}\n  </head>`);
  }
  return result;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  // Lightweight edge-compatible API routes
  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.json({
      status: 'ok',
      runtime: 'node-express',
      edgeReady: 'cloudflare-workers',
      locales: SUPPORTED_LOCALES.map((l) => l.code),
      counts: {
        hardware: HARDWARE_LIST.length,
        llmModels: LLM_MODELS.length,
        imageModels: IMAGE_MODELS.length,
        videoModels: VIDEO_MODELS.length,
      },
    });
  });

  app.get('/api/catalog', (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
    res.json({
      hardware: HARDWARE_LIST,
      llmModels: LLM_MODELS,
      imageModels: IMAGE_MODELS,
      videoModels: VIDEO_MODELS,
      quantOptions: QUANT_OPTIONS,
    });
  });

  app.post('/api/calculate', (req, res) => {
    const body = req.body ?? {};
    const hardware = getHardwareById(String(body.hardwareId ?? 'rtx-5090'));
    const model = getLLMById(String(body.modelId ?? 'qwen3.5-27b'));

    if (!hardware || !model) {
      res.status(400).json({ error: 'Unknown hardwareId or modelId' });
      return;
    }

    const result = calculateTextVRAM({
      hardware,
      gpuCount: Math.max(1, Math.min(8, Number(body.gpuCount) || 1)),
      engine: (body.engine === 'vllm' ? 'vllm' : 'ollama') as InferenceEngine,
      allowRamSpill: body.allowRamSpill !== false,
      systemRamGB: Math.max(8, Math.min(2048, Number(body.systemRamGB) || 64)),
      ramType: (['ddr4', 'ddr5', 'server'].includes(body.ramType) ? body.ramType : 'ddr5') as RamType,
      drivesMonitor: Boolean(body.drivesMonitor),
      model,
      quant: (QUANT_OPTIONS.some((q) => q.key === body.quant) ? body.quant : 'q4') as QuantKey,
      autoContext: body.autoContext !== false,
      contextTokens: Math.max(2048, Math.min(model.maxContext, Number(body.contextTokens) || 32768)),
      cachePrecision: (['fp16', 'q8', 'q4'].includes(body.cachePrecision) ? body.cachePrecision : 'fp16') as CachePrecision,
      concurrentChats: Math.max(1, Math.min(64, Number(body.concurrentChats) || 1)),
    });

    res.setHeader('Cache-Control', 'no-store');
    res.json({ hardware: hardware.id, model: model.id, result });
  });

  // Live Hugging Face config.json lookup (validated repo format)
  app.get('/api/hf-model', async (req, res) => {
    const repo = String(req.query.repo ?? '').trim();
    if (!/^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/.test(repo)) {
      res.status(400).json({ error: 'Invalid repo format. Expected owner/model-name.' });
      return;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const response = await fetch(`https://huggingface.co/${repo}/raw/main/config.json`, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      clearTimeout(timeout);

      if (!response.ok) {
        res.status(404).json({ error: 'Model config.json not found or gated on Hugging Face.' });
        return;
      }

      const cfg = (await response.json()) as Record<string, unknown>;
      const layers = Number(cfg.num_hidden_layers) || 32;
      const hidden = Number(cfg.hidden_size) || 4096;
      const intermediate = Number(cfg.intermediate_size) || hidden * 3;
      const heads = Number(cfg.num_attention_heads) || 32;
      const kvHeads = Number(cfg.num_key_value_heads) || Math.min(8, heads);
      const headDim = Number(cfg.head_dim) || Math.round(hidden / Math.max(1, heads));
      const vocab = Number(cfg.vocab_size) || 128000;
      const maxContext = Number(cfg.max_position_embeddings) || 131072;
      const numExperts = Number(cfg.num_local_experts || cfg.n_routed_experts) || 1;
      const activeExperts = Number(cfg.num_experts_per_tok) || 1;

      // Estimate total & active parameters from transformer config
      const attnPerLayer = 2 * hidden * hidden + 2 * hidden * (kvHeads * headDim);
      const ffnPerLayer = 3 * hidden * intermediate * numExperts;
      const activeFfnPerLayer = 3 * hidden * intermediate * Math.min(numExperts, activeExperts);
      const embedParams = vocab * hidden * 2;
      const totalParamsB = Math.max(0.5, Math.round(((layers * (attnPerLayer + ffnPerLayer) + embedParams) / 1e9) * 10) / 10);
      const activeParamsB = Math.max(
        0.5,
        Math.round(((layers * (attnPerLayer + activeFfnPerLayer) + embedParams) / 1e9) * 10) / 10
      );

      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.json({
        id: `hf-${repo.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        name: repo.split('/')[1].replace(/[-_]+/g, ' '),
        family: repo.split('/')[0],
        totalParamsB,
        activeParamsB,
        layers,
        kvHeads,
        headDim,
        maxContext: Math.min(262144, Math.max(4096, maxContext)),
        nativePrecision: 'BF16',
        license: 'Hugging Face',
        ollamaTag: repo.split('/')[1].toLowerCase(),
        hfRepo: repo,
        scores: { chat: 4, coding: 4, agents: 4, docs: 4 },
      });
    } catch {
      res.status(502).json({ error: 'Unable to reach Hugging Face right now.' });
    }
  });

  // Multilingual SEO Sitemap with hreflang alternates
  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    const cleanBase = baseUrl.replace(/\/+$/, '');
    const today = new Date().toISOString().split('T')[0];

    const urls = SUPPORTED_LOCALES.map((loc) => {
      const locUrl = loc.code === 'en' ? `${cleanBase}/` : `${cleanBase}/?lang=${loc.code}`;
      const alternates = SUPPORTED_LOCALES.map(
        (alt) =>
          `    <xhtml:link rel="alternate" hreflang="${alt.code}" href="${
            alt.code === 'en' ? `${cleanBase}/` : `${cleanBase}/?lang=${alt.code}`
          }" />`
      ).join('\n');

      return `  <url>
    <loc>${locUrl}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${loc.code === 'en' ? '1.0' : '0.9'}</priority>
${alternates}
    <xhtml:link rel="alternate" hreflang="x-default" href="${cleanBase}/" />
  </url>`;
    }).join('\n');

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls}
</urlset>`);
  });

  app.get('/robots.txt', (req, res) => {
    const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(`User-agent: *\nAllow: /\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use(async (req, res, next) => {
      if (req.originalUrl.startsWith('/api/')) {
        next();
        return;
      }
      try {
        const queryLang = typeof req.query.lang === 'string' ? req.query.lang : null;
        const pathMatch = req.path.match(/^\/(en|zh|ja|es|de|fr)(?:\/|$)/);
        const locale = queryLang
          ? resolveLocale(queryLang)
          : pathMatch
            ? resolveLocale(pathMatch[1])
            : detectLocaleFromHeader(req.headers['accept-language']);

        const rawHtml = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
        const finalHtml = injectSeoMeta(transformed, locale, baseUrl);
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(finalHtml);
      } catch (e) {
        next(e);
      }
    });
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath, { index: false, maxAge: '1y' }));
    const indexHtml = fs.readFileSync(path.join(distPath, 'index.html'), 'utf-8');

    app.use((req, res) => {
      const queryLang = typeof req.query.lang === 'string' ? req.query.lang : null;
      const pathMatch = req.path.match(/^\/(en|zh|ja|es|de|fr)(?:\/|$)/);
      const locale = queryLang
        ? resolveLocale(queryLang)
        : pathMatch
          ? resolveLocale(pathMatch[1])
          : detectLocaleFromHeader(req.headers['accept-language']);

      const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
      const finalHtml = injectSeoMeta(indexHtml, locale, baseUrl);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=3600');
      res.send(finalHtml);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VRAM Calculator server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer();
