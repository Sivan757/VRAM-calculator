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
import {
  fetchLiveHubModelSpec,
  fetchLiveOfficialReleases,
  searchLiveHubModels,
} from '../src/lib/hub-parser';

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
        const model = getLLMById(String(body.modelId ?? 'qwen3.8-27b'));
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

    // 4. Edge Hugging Face & ModelScope exact safetensors + config.json lookup (cached at edge for 24h)
    if (pathname === '/api/hf-model') {
      const rawRepo = (url.searchParams.get('repo') ?? '').trim();
      const source = (url.searchParams.get('source') ?? 'hf').toLowerCase() === 'modelscope' ? 'modelscope' : 'hf';
      const result = await fetchLiveHubModelSpec(rawRepo, source);
      if (!result.spec) {
        return jsonResponse({ error: result.error }, result.status, 'no-store');
      }
      return jsonResponse(result.spec, 200, 'public, max-age=86400, s-maxage=86400');
    }

    // 4b. Edge real-time Hub search across Hugging Face models
    if (pathname === '/api/hub-search') {
      const q = (url.searchParams.get('q') ?? '').trim();
      const author = (url.searchParams.get('author') ?? '').trim() || undefined;
      const limit = Math.min(30, Math.max(4, Number(url.searchParams.get('limit')) || 14));
      if (!q && !author) {
        return jsonResponse({ error: 'Provide q or author' }, 400, 'no-store');
      }
      const items = await searchLiveHubModels(q, author, limit);
      return jsonResponse(
        { updatedAt: new Date().toISOString(), items },
        200,
        'public, max-age=300, s-maxage=900, stale-while-revalidate=3600'
      );
    }

    // 4c. Edge real-time official releases across open-weight labs (1h CDN cache)
    if (pathname === '/api/live-releases') {
      const org = (url.searchParams.get('org') ?? 'all').trim() || 'all';
      const items = await fetchLiveOfficialReleases(org);
      return jsonResponse(
        { updatedAt: new Date().toISOString(), org, items },
        200,
        'public, max-age=1800, s-maxage=3600, stale-while-revalidate=7200'
      );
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
