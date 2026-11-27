import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyMemoryOption,
  getHardwareById,
  HARDWARE_LIST,
  type HardwareCategory,
} from '../data/hardware';
import { getImageModelById, getLLMById, getVideoModelById } from '../data/models';
import { parseHubModelSpec } from './hub-parser';
import {
  calculateFineTuneVRAM,
  calculateImageVRAM,
  calculateKvCacheGB,
  calculateModelWeightsGB,
  calculateRunningCost,
  calculateTextVRAM,
  calculateVideoVRAM,
  generateDeployCommand,
  MAX_USER_CONTEXT_TOKENS,
} from './vram-engine';

test('model weights scale accurately by quantization level', () => {
  const w4 = calculateModelWeightsGB(27.8, 'q4');
  const w8 = calculateModelWeightsGB(27.8, 'q8');
  const w16 = calculateModelWeightsGB(27.8, 'bf16');

  assert.ok(w4 > 15 && w4 < 18, `Expected ~16 GB at 4-bit, got ${w4}`);
  assert.ok(w8 > 27 && w8 < 31, `Expected ~28.5 GB at 8-bit, got ${w8}`);
  assert.ok(w16 > 52 && w16 < 56, `Expected ~53.3 GB at BF16, got ${w16}`);
});

test('RTX 5090 runs Qwen3.5 27B at 4-bit comfortably with large auto-context and high speed', () => {
  const rtx5090 = getHardwareById('rtx-5090')!;
  const qwen27b = getLLMById('qwen3.5-27b')!;

  const res = calculateTextVRAM({
    hardware: rtx5090,
    gpuCount: 1,
    engine: 'ollama',
    allowRamSpill: true,
    systemRamGB: 64,
    ramType: 'ddr5',
    drivesMonitor: false,
    model: qwen27b,
    quant: 'q4',
    autoContext: true,
    contextTokens: 32768,
    cachePrecision: 'fp16',
    concurrentChats: 1,
  });

  assert.equal(res.verdict, 'comfortable');
  assert.equal(res.breakdown.inRamGB, 0);
  assert.ok(res.effectiveContext >= 65536, `Expected large context >=64K, got ${res.effectiveContext}`);
  assert.ok(res.tokensPerSec >= 40, `Expected fast speed >=40 tok/s, got ${res.tokensPerSec}`);
  assert.ok(res.suggestions.some((s) => s.patch.quant === 'q6'), 'Should suggest upgrading to 6-bit when headroom allows');
});

test('1M context window (1,048,576 tokens) calculates accurately without clipping', () => {
  const b200 = getHardwareById('nvidia-b200')!;
  const qwen35 = getLLMById('qwen3.5-27b')!;

  assert.equal(MAX_USER_CONTEXT_TOKENS, 1048576);

  const res1M = calculateTextVRAM({
    hardware: b200,
    gpuCount: 1,
    engine: 'vllm',
    allowRamSpill: false,
    systemRamGB: 256,
    ramType: 'ddr5',
    drivesMonitor: false,
    model: qwen35,
    quant: 'q8',
    autoContext: false,
    contextTokens: 1048576,
    cachePrecision: 'q8',
    concurrentChats: 1,
  });

  const res128K = calculateTextVRAM({
    hardware: b200,
    gpuCount: 1,
    engine: 'vllm',
    allowRamSpill: false,
    systemRamGB: 256,
    ramType: 'ddr5',
    drivesMonitor: false,
    model: qwen35,
    quant: 'q8',
    autoContext: false,
    contextTokens: 131072,
    cachePrecision: 'q8',
    concurrentChats: 1,
  });

  assert.equal(res1M.effectiveContext, 1048576);
  assert.ok(
    res1M.breakdown.contextGB > res128K.breakdown.contextGB * 7.5,
    `1M KV cache (${res1M.breakdown.contextGB} GB) should scale ~8x over 128K (${res128K.breakdown.contextGB} GB)`
  );
  assert.equal(res1M.verdict, 'comfortable');
});

test('DeepSeek R1 671B MLA compression keeps KV cache compact and spills/fails on single 24GB card', () => {
  const rtx4090 = getHardwareById('rtx-4090')!;
  const deepseek = getLLMById('deepseek-r1-671b')!;

  const kv32k = calculateKvCacheGB(deepseek, 32768, 'fp16', 1);
  assert.ok(kv32k < 4.5, `Expected compressed MLA KV cache <4.5 GB at 32K, got ${kv32k}`);

  const res = calculateTextVRAM({
    hardware: rtx4090,
    gpuCount: 1,
    engine: 'ollama',
    allowRamSpill: true,
    systemRamGB: 64,
    ramType: 'ddr5',
    drivesMonitor: false,
    model: deepseek,
    quant: 'q4',
    autoContext: false,
    contextTokens: 16384,
    cachePrecision: 'fp16',
    concurrentChats: 1,
  });

  assert.equal(res.verdict, 'wont_fit');
  assert.equal(res.tokensPerSec, 0);
});

test('MoE model runs dramatically faster than equal-size dense model on same GPU', () => {
  const rtx5090 = getHardwareById('rtx-5090')!;
  const dense32b = getLLMById('qwen3-32b')!;
  const moe30b = getLLMById('qwen3-30b-a3b')!;

  const base = {
    hardware: rtx5090,
    gpuCount: 1,
    engine: 'ollama' as const,
    allowRamSpill: false,
    systemRamGB: 64,
    ramType: 'ddr5' as const,
    drivesMonitor: false,
    quant: 'q4' as const,
    autoContext: false,
    contextTokens: 16384,
    cachePrecision: 'fp16' as const,
    concurrentChats: 1,
  };

  const denseRes = calculateTextVRAM({ ...base, model: dense32b });
  const moeRes = calculateTextVRAM({ ...base, model: moe30b });

  assert.ok(
    moeRes.tokensPerSec > denseRes.tokensPerSec * 2.5,
    `MoE (${moeRes.tokensPerSec} tok/s) should be >2.5x faster than dense (${denseRes.tokensPerSec} tok/s)`
  );
});

test('Comprehensive hardware catalog covers all 6 categories, 4 vendors, and Apple Silicon unified memory tiers', () => {
  assert.ok(HARDWARE_LIST.length >= 100, `Expected >=100 hardware specs, got ${HARDWARE_LIST.length}`);

  const categories: HardwareCategory[] = [
    'desktop',
    'laptop',
    'workstation',
    'datacenter',
    'mac',
    'aibox',
  ];
  for (const cat of categories) {
    const count = HARDWARE_LIST.filter((h) => h.category === cat).length;
    assert.ok(count >= 6, `Category ${cat} should have at least 6 devices, got ${count}`);
  }

  const vendors = new Set(HARDWARE_LIST.map((h) => h.vendor));
  assert.ok(vendors.has('NVIDIA') && vendors.has('AMD') && vendors.has('Intel') && vendors.has('Apple'));

  const macM4Max = getHardwareById('mac-m4-max')!;
  assert.ok(macM4Max.memoryOptions && macM4Max.memoryOptions.includes(36) && macM4Max.memoryOptions.includes(128));
  const mac36 = applyMemoryOption(macM4Max, 36);
  const mac128 = applyMemoryOption(macM4Max, 128);
  assert.equal(mac36.vramGB, 36);
  assert.equal(mac36.bandwidthGBs, 410);
  assert.equal(mac128.vramGB, 128);
  assert.equal(mac128.bandwidthGBs, 546);

  // Legacy alias resolves seamlessly
  const legacyMac128 = getHardwareById('mac-m4-max-128')!;
  assert.equal(legacyMac128.vramGB, 128);

  const llama70b = getLLMById('llama3.3-70b')!;
  const res = calculateTextVRAM({
    hardware: legacyMac128,
    gpuCount: 1,
    engine: 'ollama',
    allowRamSpill: true,
    systemRamGB: 128,
    ramType: 'ddr5',
    drivesMonitor: false,
    model: llama70b,
    quant: 'q4',
    autoContext: true,
    contextTokens: 32768,
    cachePrecision: 'fp16',
    concurrentChats: 1,
  });

  assert.equal(res.breakdown.gpuUsableGB, 96);
  assert.equal(res.breakdown.osGB, 32);
  assert.equal(res.verdict, 'comfortable');

  const cmd = generateDeployCommand(llama70b, legacyMac128, 1, 'ollama', 'q4', 32768);
  assert.ok(cmd.startsWith('mlx_lm.generate'));
});

test('Image, Video, Fine-Tune, and Running Cost calculations produce valid outputs', () => {
  const rtx4090 = getHardwareById('rtx-4090')!;
  const flux = getImageModelById('flux-1-dev')!;
  const wan = getVideoModelById('wan2.2-5b')!;
  const qwen14b = getLLMById('qwen3-14b')!;

  const imgRes = calculateImageVRAM({
    hardware: rtx4090,
    gpuCount: 1,
    drivesMonitor: false,
    systemRamGB: 64,
    model: flux,
    precision: 'fp8',
    resolution: 1024,
    steps: 28,
    batchSize: 1,
  });
  assert.equal(imgRes.verdict, 'comfortable');
  assert.ok(imgRes.secondsPerImage > 0);

  const vidRes = calculateVideoVRAM({
    hardware: rtx4090,
    gpuCount: 1,
    drivesMonitor: false,
    systemRamGB: 64,
    model: wan,
    precision: 'fp8',
    resolution: '720p',
    durationSec: 5,
    offloadTextEncoder: true,
  });
  assert.equal(vidRes.verdict, 'comfortable');
  assert.ok(vidRes.renderTimeSec > 0);

  const ftRes = calculateFineTuneVRAM({
    hardware: rtx4090,
    gpuCount: 1,
    drivesMonitor: false,
    systemRamGB: 64,
    model: qwen14b,
    method: 'qlora',
    optimizer: 'adamw_8bit',
    loraRank: 16,
    seqLength: 2048,
    batchSize: 2,
    gradientCheckpointing: true,
  });
  assert.equal(ftRes.verdict, 'comfortable');
  assert.ok(ftRes.tokensPerSec > 0);

  const cost = calculateRunningCost({
    hardware: rtx4090,
    gpuCount: 1,
    hoursPerDay: 4,
    electricityPerKwh: 0.18,
    customMsrpUsd: 1600,
  });
  assert.ok(cost.powerMonthlyUsd > 0 && cost.cloudMonthlyUsd > cost.powerMonthlyUsd);
  assert.ok(cost.breakEvenMonths !== null && cost.breakEvenMonths > 0);
});

test('Full-size Nov 2026 catalog models have exact safetensors-verified sizes, HF+MS repos, and hints', async () => {
  const { IMAGE_MODELS, LLM_MODELS, VIDEO_MODELS } = await import('../data/models');
  const { getModelHint } = await import('../data/model-hints');

  for (const m of [...LLM_MODELS, ...IMAGE_MODELS, ...VIDEO_MODELS]) {
    assert.ok(m.hfRepo.includes('/'), `Missing valid hfRepo for ${m.id}`);
    assert.ok(m.modelscopeRepo.includes('/'), `Missing valid modelscopeRepo for ${m.id}`);
    assert.ok(getModelHint(m.id, 'en').length > 10, `Missing EN hint for ${m.id}`);
    assert.ok(getModelHint(m.id, 'zh').length > 8, `Missing ZH hint for ${m.id}`);
  }

  const rtx4090 = getHardwareById('rtx-4090')!;
  const qwen08b = getLLMById('qwen3.5-0.8b')!;
  const qwen2b = getLLMById('qwen3.5-2b')!;
  const qwen38 = getLLMById('qwen3.8-27b')!;
  const qwen38Max = getLLMById('qwen3.8-2.4t-a95b')!;
  const deepseekV41Flash = getLLMById('deepseek-v4.1-flash')!;
  const glm53Flash = getLLMById('glm-5.3-flash')!;
  const glm53 = getLLMById('glm-5.3-753b')!;
  const kimiK31 = getLLMById('kimi-k3.1-pro-2.8t')!;
  const hy4Flash = getLLMById('tencent-hy4-flash')!;
  const gemma4 = getLLMById('gemma4-26b-a4b-it')!;
  const qwenEmbed8b = getLLMById('qwen3-embedding-8b')!;
  const jinaNano = getLLMById('jina-embeddings-v5-nano')!;
  const qwenRerank4b = getLLMById('qwen3-reranker-4b')!;

  assert.ok(
    qwen08b &&
      qwen2b &&
      qwen38 &&
      qwen38Max &&
      deepseekV41Flash &&
      glm53Flash &&
      glm53 &&
      kimiK31 &&
      hy4Flash &&
      gemma4 &&
      qwenEmbed8b &&
      jinaNano &&
      qwenRerank4b
  );
  assert.equal(deepseekV41Flash.totalParamsB, 763.2);
  assert.equal(qwen38Max.totalParamsB, 2446.2);
  assert.equal(glm53Flash.totalParamsB, 321.3);
  assert.equal(glm53.totalParamsB, 753.3);
  assert.equal(kimiK31.totalParamsB, 2780.1);
  assert.equal(hy4Flash.totalParamsB, 220.3);

  const gRes = calculateTextVRAM({
    hardware: rtx4090,
    gpuCount: 1,
    engine: 'ollama',
    allowRamSpill: false,
    systemRamGB: 64,
    ramType: 'ddr5',
    drivesMonitor: false,
    model: gemma4,
    quant: 'q4',
    autoContext: false,
    contextTokens: 32768,
    cachePrecision: 'fp16',
    concurrentChats: 1,
  });
  assert.equal(gRes.verdict, 'comfortable');
  assert.ok(gRes.tokensPerSec > 80, `Gemma 4 26B A4B MoE should be very fast, got ${gRes.tokensPerSec}`);

  // Embedding & Reranker models fit comfortably at full BF16 on consumer GPUs
  const embedRes = calculateTextVRAM({
    hardware: rtx4090,
    gpuCount: 1,
    engine: 'ollama',
    allowRamSpill: false,
    systemRamGB: 64,
    ramType: 'ddr5',
    drivesMonitor: false,
    model: qwenEmbed8b,
    quant: 'bf16',
    autoContext: false,
    contextTokens: 8192,
    cachePrecision: 'fp16',
    concurrentChats: 1,
  });
  assert.equal(embedRes.verdict, 'comfortable');
  assert.ok(embedRes.breakdown.gpuUsedGB < 20, `Expected <20GB for 8B BF16 embedder, got ${embedRes.breakdown.gpuUsedGB}`);

  const rtx5070 = getHardwareById('rtx-5070')!;
  const rerankRes = calculateTextVRAM({
    hardware: rtx5070,
    gpuCount: 1,
    engine: 'ollama',
    allowRamSpill: false,
    systemRamGB: 64,
    ramType: 'ddr5',
    drivesMonitor: false,
    model: qwenRerank4b,
    quant: 'bf16',
    autoContext: false,
    contextTokens: 8192,
    cachePrecision: 'fp16',
    concurrentChats: 1,
  });
  assert.equal(rerankRes.verdict, 'comfortable');
});

test('parseHubModelSpec extracts exact safetensors total, nested text_config, MLA, hybrid KV, and FP8', () => {
  const mlaSpec = parseHubModelSpec(
    'zai-org/GLM-5.3-Flash',
    {
      safetensors: { total: 321_300_000_000 },
      createdAt: '2026-10-18T00:00:00Z',
      pipeline_tag: 'text-generation',
    },
    {
      num_hidden_layers: 64,
      hidden_size: 5120,
      num_attention_heads: 64,
      num_key_value_heads: 64,
      head_dim: 128,
      kv_lora_rank: 512,
      n_routed_experts: 160,
      num_experts_per_tok: 8,
      max_position_embeddings: 262144,
      quantization_config: { quant_method: 'fp8' },
    }
  );

  assert.equal(mlaSpec.totalParamsB, 321.3);
  assert.equal(mlaSpec.family, 'GLM');
  assert.equal(mlaSpec.modelscopeRepo, 'ZhipuAI/GLM-5.3-Flash');
  assert.equal(mlaSpec.nativePrecision, 'FP8');
  assert.equal(mlaSpec.releasedAt, '2026-10-18');
  assert.ok(mlaSpec.mlaCompression && mlaSpec.mlaCompression < 0.1);

  const hybridSpec = parseHubModelSpec(
    'Qwen/Qwen3.8-2.4T-A95B',
    {
      safetensors: { total: 2_446_200_000_000 },
      createdAt: '2026-11-12T00:00:00Z',
      pipeline_tag: 'image-text-to-text',
    },
    {
      text_config: {
        num_hidden_layers: 80,
        hidden_size: 8192,
        num_attention_heads: 64,
        num_key_value_heads: 8,
        head_dim: 128,
        num_experts: 256,
        num_experts_per_tok: 8,
        max_position_embeddings: 1048576,
        layer_types: [
          'linear_attention',
          'linear_attention',
          'linear_attention',
          'full_attention',
        ],
      },
    }
  );

  assert.equal(hybridSpec.totalParamsB, 2446.2);
  assert.equal(hybridSpec.activeParamsB, 95);
  assert.equal(hybridSpec.maxContext, 1048576);
  assert.ok(hybridSpec.hybridKvFactor && hybridSpec.hybridKvFactor < 0.8);
});


