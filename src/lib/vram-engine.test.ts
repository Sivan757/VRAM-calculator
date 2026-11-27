import test from 'node:test';
import assert from 'node:assert/strict';
import { getHardwareById } from '../data/hardware';
import { getImageModelById, getLLMById, getVideoModelById } from '../data/models';
import {
  calculateFineTuneVRAM,
  calculateImageVRAM,
  calculateKvCacheGB,
  calculateModelWeightsGB,
  calculateRunningCost,
  calculateTextVRAM,
  calculateVideoVRAM,
  generateDeployCommand,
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

test('Apple Silicon Mac enforces 75% unified memory limit and OS reservation', () => {
  const mac128 = getHardwareById('mac-m4-max-128')!;
  const llama70b = getLLMById('llama-3.3-70b')!;

  const res = calculateTextVRAM({
    hardware: mac128,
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

  const cmd = generateDeployCommand(llama70b, mac128, 1, 'ollama', 'q4', 32768);
  assert.ok(cmd.startsWith('mlx_lm.generate'));
});

test('Image, Video, Fine-Tune, and Running Cost calculations produce valid outputs', () => {
  const rtx4090 = getHardwareById('rtx-4090')!;
  const flux = getImageModelById('flux-1-dev')!;
  const wan = getVideoModelById('wan-2.2-ti2v-5b')!;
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
