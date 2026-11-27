import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { HARDWARE_LIST, getHardwareById } from './src/data/hardware.ts';
import { IMAGE_MODELS, LLM_MODELS, VIDEO_MODELS, getLLMById } from './src/data/models.ts';
import {
  QUANT_OPTIONS,
  calculateTextVRAM,
  type CachePrecision,
  type InferenceEngine,
  type QuantKey,
  type RamType,
} from './src/lib/vram-engine.ts';
import {
  SUPPORTED_LOCALES,
  TRANSLATIONS,
  detectLocaleFromHeader,
  resolveLocale,
  type Locale,
} from './src/i18n/translations.ts';
import {
  fetchLiveHubModelSpec,
  fetchLiveOfficialReleases,
  searchLiveHubModels,
} from './src/lib/hub-parser.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function getCliArg(name: string): string | undefined {
  const idx = process.argv.indexOf(name);
  if (idx !== -1 && idx + 1 < process.argv.length) {
    return process.argv[idx + 1];
  }
  const prefix = `${name}=`;
  const eqArg = process.argv.find((a) => a.startsWith(prefix));
  return eqArg ? eqArg.slice(prefix.length) : undefined;
}

const PORT = Number(getCliArg('--port') ?? process.env.PORT) || 3000;
const HOST = getCliArg('--host') ?? '0.0.0.0';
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
    const model = getLLMById(String(body.modelId ?? 'qwen3.8-27b'));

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

  // Live Hugging Face & ModelScope exact safetensors + config.json lookup
  app.get('/api/hf-model', async (req, res) => {
    const rawRepo = String(req.query.repo ?? '').trim();
    const source = String(req.query.source ?? 'hf').toLowerCase() === 'modelscope' ? 'modelscope' : 'hf';
    const result = await fetchLiveHubModelSpec(rawRepo, source);
    if (!result.spec) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.json(result.spec);
  });

  // Real-time search across Hugging Face Hub (with exact safetensors sizes)
  app.get('/api/hub-search', async (req, res) => {
    const q = String(req.query.q ?? '').trim();
    const author = typeof req.query.author === 'string' ? req.query.author.trim() : undefined;
    const limit = Math.min(30, Math.max(4, Number(req.query.limit) || 14));
    if (!q && !author) {
      res.status(400).json({ error: 'Provide q or author' });
      return;
    }
    const items = await searchLiveHubModels(q, author, limit);
    res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=1800');
    res.json({ updatedAt: new Date().toISOString(), items });
  });

  // Live official latest releases across major open-weight labs (Qwen, DeepSeek, GLM, Kimi, Tencent, Google, Meta, etc.)
  app.get('/api/live-releases', async (req, res) => {
    const org = typeof req.query.org === 'string' && req.query.org.trim() ? req.query.org.trim() : 'all';
    const items = await fetchLiveOfficialReleases(org);
    res.setHeader('Cache-Control', 'public, max-age=1800, stale-while-revalidate=7200');
    res.json({ updatedAt: new Date().toISOString(), org, items });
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

  let viteServer: { close: () => Promise<void> } | null = null;

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'custom',
    });
    viteServer = vite;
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

  const server = app.listen(PORT, HOST, () => {
    console.log(`VRAM Calculator server listening on http://${HOST}:${PORT}`);
  });

  const shutdown = async () => {
    server.close();
    if (viteServer) {
      await viteServer.close().catch(() => {});
    }
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

createServer().catch((err) => {
  console.error('Failed to start VRAM Calculator server:', err);
  process.exit(1);
});
