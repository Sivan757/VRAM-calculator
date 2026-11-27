import type { LLMModelSpec, ModelKind } from '../data/models.ts';

export interface LiveHubSummary {
  repo: string;
  name: string;
  family: string;
  kind: ModelKind;
  totalParamsB: number | null;
  downloads: number;
  likes: number;
  createdAt: string;
  pipelineTag: string;
  modelscopeRepo: string;
}

export const OFFICIAL_HUB_ORGS = [
  { org: 'Qwen', label: 'Qwen' },
  { org: 'deepseek-ai', label: 'DeepSeek' },
  { org: 'zai-org', label: 'GLM' },
  { org: 'moonshotai', label: 'Kimi' },
  { org: 'tencent', label: 'Hunyuan' },
  { org: 'google', label: 'Google' },
  { org: 'meta-llama', label: 'Meta' },
  { org: 'mistralai', label: 'Mistral' },
  { org: 'openai', label: 'OpenAI' },
  { org: 'BAAI', label: 'BAAI' },
  { org: 'jinaai', label: 'Jina' },
] as const;

const ORG_TO_FAMILY: Record<string, string> = {
  qwen: 'Qwen',
  'deepseek-ai': 'DeepSeek',
  'zai-org': 'GLM',
  zhipuai: 'GLM',
  moonshotai: 'Kimi',
  tencent: 'Hunyuan',
  'tencent-hunyuan': 'Hunyuan',
  google: 'Google',
  'meta-llama': 'Meta',
  mistralai: 'Mistral',
  openai: 'OpenAI',
  nvidia: 'NVIDIA',
  microsoft: 'Microsoft',
  baai: 'BAAI',
  jinaai: 'Jina',
};

export function inferFamily(org: string): string {
  return ORG_TO_FAMILY[org.toLowerCase()] ?? org;
}

export function inferModelScopeRepo(hfRepo: string): string {
  const [owner, model] = hfRepo.split('/');
  if (!owner || !model) return hfRepo;
  const low = owner.toLowerCase();
  if (low === 'zai-org') return `ZhipuAI/${model}`;
  if (low === 'tencent' && /^(hy|hunyuan)/i.test(model)) return `Tencent-Hunyuan/${model}`;
  if (low === 'meta-llama' || low === 'google' || low === 'microsoft') return `LLM-Research/${model}`;
  if (low === 'openai') return `openai-mirror/${model}`;
  return hfRepo;
}

export function classifyModelKind(
  repo: string,
  pipelineTag?: string,
  architectures?: string[]
): ModelKind {
  const hay = `${repo} ${pipelineTag ?? ''} ${(architectures ?? []).join(' ')}`.toLowerCase();
  if (
    hay.includes('rerank') ||
    hay.includes('text-ranking') ||
    hay.includes('forsequenceclassification')
  ) {
    return 'reranker';
  }
  if (
    hay.includes('embedding') ||
    hay.includes('bge-m3') ||
    hay.includes('bge-large') ||
    hay.includes('feature-extraction') ||
    hay.includes('sentence-similarity')
  ) {
    return 'embedding';
  }
  return 'llm';
}

export function isSupportedVramPipeline(repo: string, pipelineTag?: string): boolean {
  const tag = (pipelineTag ?? '').toLowerCase();
  const name = repo.toLowerCase();
  // Skip robotics/RL/diffusion/audio-only/speculative-drafter repos when listing LLM/RAG releases
  if (
    tag.includes('image-to-image') ||
    tag.includes('text-to-image') ||
    tag.includes('video') ||
    tag.includes('robotics') ||
    tag.includes('reinforcement-learning') ||
    tag.includes('text-to-speech') ||
    tag.includes('automatic-speech') ||
    tag.includes('audio')
  ) {
    return false;
  }
  if (/(eagle3|dflash|forcedaligner|embodied|qwen-image|scail|ocr)/i.test(name)) {
    return false;
  }
  if (!tag) {
    return /(qwen|deepseek|glm|kimi|hy3|hy4|hunyuan|gemma|llama|mistral|gpt-oss|bge|jina|embed|rerank)/i.test(name);
  }
  return (
    tag === 'text-generation' ||
    tag === 'image-text-to-text' ||
    tag === 'feature-extraction' ||
    tag === 'sentence-similarity' ||
    tag === 'text-ranking'
  );
}

function isQuantMirrorName(repo: string): boolean {
  return /(-gguf|-gptq|-awq|-exl2|-mlx|-fp8|-bf16|-int4|-int8|-nvfp4|-bnb)$/i.test(repo);
}

interface HfMetaResponse {
  id?: string;
  safetensors?: { total?: number; parameters?: Record<string, number> };
  downloads?: number;
  likes?: number;
  createdAt?: string;
  lastModified?: string;
  pipeline_tag?: string;
  config?: { architectures?: string[]; model_type?: string };
}

export function parseHubModelSpec(
  repo: string,
  meta: HfMetaResponse | null,
  rawCfg: Record<string, unknown>,
  source: 'hf' | 'modelscope' = 'hf'
): LLMModelSpec {
  const textCfg =
    rawCfg.text_config && typeof rawCfg.text_config === 'object'
      ? (rawCfg.text_config as Record<string, unknown>)
      : rawCfg;

  const layers = Number(textCfg.num_hidden_layers ?? rawCfg.num_hidden_layers) || 32;
  const hidden = Number(textCfg.hidden_size ?? rawCfg.hidden_size) || 4096;
  const intermediate =
    Number(textCfg.moe_intermediate_size ?? textCfg.intermediate_size ?? rawCfg.intermediate_size) || hidden * 3;
  const heads = Number(textCfg.num_attention_heads ?? rawCfg.num_attention_heads) || 32;
  const kvHeads = Number(textCfg.num_key_value_heads ?? rawCfg.num_key_value_heads) || Math.min(8, heads);
  const rawHeadDim = Number(textCfg.head_dim ?? rawCfg.head_dim);
  const headDim = rawHeadDim > 0 ? rawHeadDim : Math.max(64, Math.round(hidden / Math.max(1, heads)));
  const vocab = Number(textCfg.vocab_size ?? rawCfg.vocab_size) || 128000;

  const rawMaxCtx = Number(
    textCfg.max_position_embeddings ?? rawCfg.max_position_embeddings ?? textCfg.seq_length ?? 131072
  );
  const maxContext = Math.min(1048576, Math.max(4096, rawMaxCtx || 131072));

  const numExperts =
    Number(
      textCfg.num_experts ??
        textCfg.n_routed_experts ??
        textCfg.num_local_experts ??
        rawCfg.num_experts ??
        rawCfg.n_routed_experts
    ) || 1;
  const activeExperts =
    Number(textCfg.num_experts_per_tok ?? rawCfg.num_experts_per_tok) || 1;
  const sharedExperts =
    Number(textCfg.n_shared_experts ?? rawCfg.n_shared_experts) || 0;

  // 1. Exact total parameter count from safetensors metadata when available
  const safetensorsTotal = meta?.safetensors?.total;
  let totalParamsB: number;
  if (typeof safetensorsTotal === 'number' && safetensorsTotal > 1e7) {
    totalParamsB = Math.round((safetensorsTotal / 1e9) * 100) / 100;
  } else {
    const attnPerLayer = 2 * hidden * hidden + 2 * hidden * (kvHeads * headDim);
    const ffnPerLayer = 3 * hidden * intermediate * (numExperts + sharedExperts);
    const embedParams = vocab * hidden * 2;
    totalParamsB = Math.max(
      0.5,
      Math.round(((layers * (attnPerLayer + ffnPerLayer) + embedParams) / 1e9) * 10) / 10
    );
  }

  // 2. Estimate active parameters accurately for MoE vs dense models
  let activeParamsB = totalParamsB;
  if (numExperts > 1) {
    // Check explicit "-A<N>B" naming convention first (e.g. Qwen3.8-2.4T-A95B, Qwen3.6-35B-A3B)
    const activeMatch = repo.match(/[-_]A(\d+(?:\.\d+)?)B\b/i);
    if (activeMatch) {
      activeParamsB = Math.min(totalParamsB, Number(activeMatch[1]));
    } else {
      const activeRatio = Math.min(0.45, Math.max(0.03, (activeExperts + sharedExperts + 1) / (numExperts + sharedExperts + 4)));
      activeParamsB = Math.max(1.0, Math.round(totalParamsB * activeRatio * 10) / 10);
    }
  }

  // 3. Detect native quantization precision from config.json
  const quantCfg = (rawCfg.quantization_config ?? textCfg.quantization_config) as
    | Record<string, unknown>
    | undefined;
  const quantStr = `${quantCfg?.quant_method ?? ''} ${quantCfg?.bits ?? ''} ${repo}`.toLowerCase();
  let nativePrecision: LLMModelSpec['nativePrecision'] = 'BF16';
  if (quantStr.includes('fp4') || quantStr.includes('mxfp4') || quantStr.includes('nvfp4')) {
    nativePrecision = 'FP4';
  } else if (quantStr.includes('int4') || quantStr.includes('compressed-tensors') || quantStr.includes('awq') || quantStr.includes('gptq')) {
    nativePrecision = 'INT4';
  } else if (quantStr.includes('fp8')) {
    nativePrecision = 'FP8';
  }

  // 4. Detect MLA / CSA2 / Hybrid Attention KV cache compression
  const kvLoraRank = Number(textCfg.kv_lora_rank ?? rawCfg.kv_lora_rank) || 0;
  let mlaCompression: number | undefined;
  let hybridKvFactor: number | undefined;

  if (kvLoraRank > 0) {
    const standardKvDim = Math.max(512, kvHeads * headDim * 2);
    mlaCompression = Math.max(0.025, Math.min(0.25, (kvLoraRank + 64) / standardKvDim));
  } else if (
    Array.isArray(textCfg.layer_types) &&
    textCfg.layer_types.some((lt) => typeof lt === 'string' && /linear|sliding|delta|mamba/i.test(lt))
  ) {
    const fullLayers = textCfg.layer_types.filter(
      (lt) => typeof lt === 'string' && /full_attention/i.test(lt)
    ).length;
    hybridKvFactor = Math.max(0.14, Math.min(0.6, (fullLayers + 2) / Math.max(1, textCfg.layer_types.length)));
  }

  const archList = Array.isArray(rawCfg.architectures)
    ? (rawCfg.architectures as string[])
    : meta?.config?.architectures;
  const kind = classifyModelKind(repo, meta?.pipeline_tag, archList);
  const [owner, modelName] = repo.split('/');
  const family = inferFamily(owner ?? 'Custom');

  return {
    id: `${source}-${repo.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    name: (modelName ?? repo).replace(/[-_]+/g, ' '),
    family,
    kind,
    totalParamsB,
    activeParamsB,
    layers,
    kvHeads,
    headDim,
    maxContext,
    nativePrecision,
    license: source === 'modelscope' ? 'ModelScope Live' : 'Hugging Face Live',
    ollamaTag: (modelName ?? repo).toLowerCase(),
    hfRepo: repo,
    modelscopeRepo: source === 'modelscope' ? repo : inferModelScopeRepo(repo),
    ...(mlaCompression ? { mlaCompression } : {}),
    ...(hybridKvFactor ? { hybridKvFactor } : {}),
    releasedAt: (meta?.createdAt ?? meta?.lastModified ?? '').slice(0, 10) || undefined,
    verifiedLive: true,
    scores: { chat: 4, coding: 4, agents: 4, docs: 4 },
  };
}

export function normalizeRepoInput(rawInput: string, sourceHint: 'hf' | 'modelscope' = 'hf'): {
  repo: string;
  source: 'hf' | 'modelscope';
} | null {
  let rawRepo = rawInput.trim();
  let source = sourceHint;

  if (rawRepo.includes('modelscope.cn/models/')) {
    source = 'modelscope';
    rawRepo = rawRepo.split('modelscope.cn/models/')[1].split(/[?#]/)[0].replace(/\/+$/, '');
  } else if (rawRepo.includes('huggingface.co/')) {
    source = 'hf';
    rawRepo = rawRepo.split('huggingface.co/')[1].split(/[?#]/)[0].replace(/\/+$/, '');
  }

  const parts = rawRepo.split('/').filter(Boolean);
  const repo = parts.length >= 2 ? `${parts[0]}/${parts[1]}` : rawRepo;

  if (!/^[a-zA-Z0-9._-]+\/[a-zA-Z0-9._-]+$/.test(repo)) {
    return null;
  }
  return { repo, source };
}

export async function fetchLiveHubModelSpec(
  rawRepo: string,
  sourceHint: 'hf' | 'modelscope' = 'hf'
): Promise<{ spec?: LLMModelSpec; status: number; error?: string }> {
  const normalized = normalizeRepoInput(rawRepo, sourceHint);
  if (!normalized) {
    return { status: 400, error: 'Invalid repo format. Expected owner/model-name.' };
  }
  const { repo, source } = normalized;

  const configUrl =
    source === 'modelscope'
      ? `https://modelscope.cn/models/${repo}/resolve/master/config.json`
      : `https://huggingface.co/${repo}/raw/main/config.json`;

  const hfMetaUrl = `https://huggingface.co/api/models/${encodeURIComponent(repo).replace('%2F', '/')}?expand[]=safetensors&expand[]=createdAt&expand[]=lastModified&expand[]=pipeline_tag&expand[]=config`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);
    const [cfgRes, metaRes] = await Promise.all([
      fetch(configUrl, { signal: controller.signal, headers: { Accept: 'application/json' } }),
      fetch(hfMetaUrl, { signal: controller.signal, headers: { Accept: 'application/json' } }).catch(() => null),
    ]);
    clearTimeout(timeout);

    if (!cfgRes.ok) {
      return {
        status: 404,
        error: `Model config.json not found or gated on ${source === 'modelscope' ? 'ModelScope' : 'Hugging Face'}.`,
      };
    }

    const rawCfg = (await cfgRes.json()) as Record<string, unknown>;
    const meta = metaRes && metaRes.ok ? ((await metaRes.json()) as HfMetaResponse) : null;
    const spec = parseHubModelSpec(repo, meta, rawCfg, source);
    return { status: 200, spec };
  } catch {
    return {
      status: 502,
      error: `Unable to reach ${source === 'modelscope' ? 'ModelScope' : 'Hugging Face'} right now.`,
    };
  }
}

export async function searchLiveHubModels(
  query: string,
  author?: string,
  limit = 16
): Promise<LiveHubSummary[]> {
  const cleanQ = query.trim();
  const params = new URLSearchParams();
  if (cleanQ) params.set('search', cleanQ);
  if (author && author !== 'all') params.set('author', author);
  params.set('sort', cleanQ ? 'downloads' : 'createdAt');
  params.set('direction', '-1');
  params.set('limit', String(Math.min(40, Math.max(8, limit * 2))));
  for (const field of ['safetensors', 'downloads', 'likes', 'createdAt', 'pipeline_tag']) {
    params.append('expand[]', field);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(`https://huggingface.co/api/models?${params.toString()}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    clearTimeout(timeout);
    if (!res.ok) return [];
    const items = (await res.json()) as HfMetaResponse[];
    const wantsQuant = /(gguf|gptq|awq|mlx|fp8|int4)/i.test(cleanQ);

    const results: LiveHubSummary[] = [];
    for (const item of items) {
      const repo = item.id;
      if (!repo || !repo.includes('/')) continue;
      if (!wantsQuant && isQuantMirrorName(repo)) continue;
      if (!isSupportedVramPipeline(repo, item.pipeline_tag)) continue;

      const total = item.safetensors?.total;
      const totalParamsB = typeof total === 'number' && total > 1e7 ? Math.round((total / 1e9) * 100) / 100 : null;
      if (!totalParamsB && !cleanQ) continue;

      const [owner, modelName] = repo.split('/');
      results.push({
        repo,
        name: modelName.replace(/[-_]+/g, ' '),
        family: inferFamily(owner),
        kind: classifyModelKind(repo, item.pipeline_tag),
        totalParamsB,
        downloads: item.downloads ?? 0,
        likes: item.likes ?? 0,
        createdAt: (item.createdAt ?? '').slice(0, 10),
        pipelineTag: item.pipeline_tag ?? '',
        modelscopeRepo: inferModelScopeRepo(repo),
      });
    }
    if (cleanQ) {
      results.sort((a, b) => {
        const aHasParams = a.totalParamsB !== null ? 1 : 0;
        const bHasParams = b.totalParamsB !== null ? 1 : 0;
        if (bHasParams !== aHasParams) return bHasParams - aHasParams;
        return b.downloads - a.downloads;
      });
    }
    return results.slice(0, limit);
  } catch {
    clearTimeout(timeout);
    return [];
  }
}

export async function fetchLiveOfficialReleases(orgFilter = 'all'): Promise<LiveHubSummary[]> {
  const targetOrgs =
    orgFilter === 'all'
      ? OFFICIAL_HUB_ORGS.map((o) => o.org)
      : OFFICIAL_HUB_ORGS.filter(
          (o) => o.org.toLowerCase() === orgFilter.toLowerCase() || o.label.toLowerCase() === orgFilter.toLowerCase()
        ).map((o) => o.org);

  const orgsToQuery = targetOrgs.length > 0 ? targetOrgs : [orgFilter];
  const perOrgLimit = orgsToQuery.length === 1 ? 24 : 8;

  const chunks = await Promise.all(
    orgsToQuery.map(async (org) => {
      try {
        return await searchLiveHubModels('', org, perOrgLimit);
      } catch {
        return [];
      }
    })
  );

  const dedup = new Map<string, LiveHubSummary>();
  for (const list of chunks) {
    for (const item of list) {
      if (!dedup.has(item.repo)) dedup.set(item.repo, item);
    }
  }

  return [...dedup.values()]
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '') || b.downloads - a.downloads)
    .slice(0, 60);
}
