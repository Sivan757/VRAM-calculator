/**
 * Cloudflare Workers Edge Runtime Entry Point
 * Delivers static SPA assets via Cloudflare Workers Assets, executes
 * lightweight VRAM & catalog APIs directly at the edge, and rewrites
 * localized SEO metadata (<html lang>, <title>, <meta>, canonical) per request.
 */

import { HARDWARE_LIST, getHardwareById } from '../src/data/hardware';
import { IMAGE_MODELS, LLM_MODELS, VIDEO_MODELS, getLLMById } from '../src/data/models';
import {
  QUANT_OPTIONS,
  calculateTextVRAM,
  type CachePrecision,
  type InferenceEngine,
  type QuantKey,
  type RamType,
} from '../src/lib/vram-engine';
import {
  SUPPORTED_LOCALES,
  TRANSLATIONS,
  detectLocaleFromHeader,
  resolveLocale,
  type Locale,
} from '../src/i18n/translations';

export interface Env {
  ASSETS: {
    fetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  };
}

function jsonResponse(data: unknown, status = 200, cacheControl = 'public, max-age=3600'): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cacheControl,
      'X-Edge-Runtime': 'cloudflare-workers',
    },
  });
}

function detectRequestLocale(request: Request, url: URL): Locale {
  const queryLang = url.searchParams.get('lang');
  if (queryLang) return resolveLocale(queryLang);

  const pathMatch = url.pathname.match(/^\/(en|zh|ja|es|de|fr)(?:\/|$)/);
  if (pathMatch) return resolveLocale(pathMatch[1]);

  return detectLocaleFromHeader(request.headers.get('Accept-Language'));
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    // 1. Edge Health Check
    if (pathname === '/api/health') {
      return jsonResponse(
        {
          status: 'ok',
          runtime: 'cloudflare-workers',
          colo: (request as unknown as { cf?: { colo?: string } }).cf?.colo ?? 'EDGE',
          locales: SUPPORTED_LOCALES.map((l) => l.code),
          counts: {
            hardware: HARDWARE_LIST.length,
            llmModels: LLM_MODELS.length,
            imageModels: IMAGE_MODELS.length,
            videoModels: VIDEO_MODELS.length,
          },
        },
        200,
        'public, max-age=60'
      );
    }

    // 2. Edge-Cached Hardware & Model Catalog
    if (pathname === '/api/catalog') {
      return jsonResponse(
        {
          hardware: HARDWARE_LIST,
          llmModels: LLM_MODELS,
          imageModels: IMAGE_MODELS,
          videoModels: VIDEO_MODELS,
          quantOptions: QUANT_OPTIONS,
        },
        200,
        'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400'
      );
    }

    // 3. Edge Calculation Endpoint
    if (pathname === '/api/calculate' && request.method === 'POST') {
      try {
        const body = (await request.json()) as Record<string, unknown>;
        const hardware = getHardwareById(String(body.hardwareId ?? 'rtx-5090'));
        const model = getLLMById(String(body.modelId ?? 'qwen3.5-27b'));
        if (!hardware || !model) {
          return jsonResponse({ error: 'Unknown hardwareId or modelId' }, 400, 'no-store');
        }
        const result = calculateTextVRAM({
          hardware,
          gpuCount: Math.max(1, Math.min(8, Number(body.gpuCount) || 1)),
          engine: (body.engine === 'vllm' ? 'vllm' : 'ollama') as InferenceEngine,
          allowRamSpill: body.allowRamSpill !== false,
          systemRamGB: Math.max(8, Math.min(2048, Number(body.systemRamGB) || 64)),
          ramType: (['ddr4', 'ddr5', 'server'].includes(String(body.ramType)) ? body.ramType : 'ddr5') as RamType,
          drivesMonitor: Boolean(body.drivesMonitor),
          model,
          quant: (QUANT_OPTIONS.some((q) => q.key === body.quant) ? body.quant : 'q4') as QuantKey,
          autoContext: body.autoContext !== false,
          contextTokens: Math.max(2048, Math.min(model.maxContext, Number(body.contextTokens) || 32768)),
          cachePrecision: (['fp16', 'q8', 'q4'].includes(String(body.cachePrecision))
            ? body.cachePrecision
            : 'fp16') as CachePrecision,
          concurrentChats: Math.max(1, Math.min(64, Number(body.concurrentChats) || 1)),
        });
        return jsonResponse({ hardware: hardware.id, model: model.id, result }, 200, 'no-store');
      } catch {
        return jsonResponse({ error: 'Invalid JSON payload' }, 400, 'no-store');
      }
    }

    // 4. Edge Hugging Face config.json Lookup (cached at edge for 24h)
    if (pathname === '/api/hf-model') {
      const repo = (url.searchParams.get('repo') ?? '').trim();
      if (!/^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/.test(repo)) {
        return jsonResponse({ error: 'Invalid repo format' }, 400, 'no-store');
      }
      try {
        const res = await fetch(`https://huggingface.co/${repo}/raw/main/config.json`, {
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) {
          return jsonResponse({ error: 'Model config.json not found' }, 404, 'public, max-age=300');
        }
        const cfg = (await res.json()) as Record<string, unknown>;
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
        const attnPerLayer = 2 * hidden * hidden + 2 * hidden * (kvHeads * headDim);
        const ffnPerLayer = 3 * hidden * intermediate * numExperts;
        const activeFfnPerLayer = 3 * hidden * intermediate * Math.min(numExperts, activeExperts);
        const embedParams = vocab * hidden * 2;
        const totalParamsB = Math.max(
          0.5,
          Math.round(((layers * (attnPerLayer + ffnPerLayer) + embedParams) / 1e9) * 10) / 10
        );
        const activeParamsB = Math.max(
          0.5,
          Math.round(((layers * (attnPerLayer + activeFfnPerLayer) + embedParams) / 1e9) * 10) / 10
        );

        return jsonResponse(
          {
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
          },
          200,
          'public, max-age=86400, s-maxage=86400'
        );
      } catch {
        return jsonResponse({ error: 'Upstream Hugging Face unreachable' }, 502, 'no-store');
      }
    }

    // 5. Multilingual SEO Sitemap & Robots.txt
    if (pathname === '/sitemap.xml') {
      const origin = url.origin;
      const today = new Date().toISOString().split('T')[0];
      const entries = SUPPORTED_LOCALES.map((loc) => {
        const locUrl = loc.code === 'en' ? `${origin}/` : `${origin}/?lang=${loc.code}`;
        const alternates = SUPPORTED_LOCALES.map(
          (alt) =>
            `    <xhtml:link rel="alternate" hreflang="${alt.code}" href="${
              alt.code === 'en' ? `${origin}/` : `${origin}/?lang=${alt.code}`
            }" />`
        ).join('\n');
        return `  <url>\n    <loc>${locUrl}</loc>\n    <lastmod>${today}</lastmod>\n${alternates}\n    <xhtml:link rel="alternate" hreflang="x-default" href="${origin}/" />\n  </url>`;
      }).join('\n');

      return new Response(
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries}\n</urlset>`,
        {
          headers: {
            'Content-Type': 'application/xml; charset=utf-8',
            'Cache-Control': 'public, max-age=86400',
          },
        }
      );
    }

    if (pathname === '/robots.txt') {
      return new Response(`User-agent: *\nAllow: /\nSitemap: ${url.origin}/sitemap.xml\n`, {
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'public, max-age=86400',
        },
      });
    }

    // 6. Serve Static Assets + Edge Localized HTML Meta Rewriting
    const assetResponse = await env.ASSETS.fetch(request);
    const contentType = assetResponse.headers.get('content-type') ?? '';
    if (!contentType.includes('text/html')) {
      return assetResponse;
    }

    const locale = detectRequestLocale(request, url);
    const t = TRANSLATIONS[locale];
    const localeInfo = SUPPORTED_LOCALES.find((l) => l.code === locale) ?? SUPPORTED_LOCALES[0];

    // Rewrite HTML meta tags cleanly at the edge
    const rawHtml = await assetResponse.text();
    const canonical = locale === 'en' ? `${url.origin}/` : `${url.origin}/?lang=${locale}`;
    const hreflangTags = SUPPORTED_LOCALES.map(
      (l) =>
        `  <link rel="alternate" hreflang="${l.code}" href="${
          l.code === 'en' ? `${url.origin}/` : `${url.origin}/?lang=${l.code}`
        }" />`
    ).join('\n');
    const seoLinks = `  <link rel="canonical" href="${canonical}" />\n${hreflangTags}\n  <link rel="alternate" hreflang="x-default" href="${url.origin}/" />`;
    const rewritten = rawHtml
      .replace(/<html lang="[^"]*">/, `<html lang="${locale}">`)
      .replace(/<title>[\s\S]*?<\/title>/, `<title>${t.seoTitle}</title>`)
      .replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/>/, `<meta name="description" content="${t.seoDescription}" />`)
      .replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/, `<meta property="og:title" content="${t.seoTitle}" />`)
      .replace(
        /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
        `<meta property="og:description" content="${t.seoDescription}" />`
      )
      .replace(/<meta\s+property="og:locale"\s+content="[^"]*"\s*\/>/, `<meta property="og:locale" content="${localeInfo.ogLocale}" />`)
      .replace('</head>', `${seoLinks}\n  </head>`);

    const headers = new Headers(assetResponse.headers);
    headers.set('Cache-Control', 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400');
    headers.set('Vary', 'Accept-Language');
    headers.set('X-Content-Locale', locale);

    return new Response(rewritten, {
      status: assetResponse.status,
      headers,
    });
  },
};
