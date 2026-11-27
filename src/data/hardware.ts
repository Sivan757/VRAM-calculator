export type HardwareCategory =
  | 'desktop'
  | 'laptop'
  | 'workstation'
  | 'datacenter'
  | 'mac'
  | 'aibox';

export type HardwareVendor = 'NVIDIA' | 'AMD' | 'Intel' | 'Apple' | 'Custom';

export interface HardwareSpec {
  id: string;
  name: string;
  vendor: HardwareVendor;
  category: HardwareCategory;
  vramGB: number;
  /** Selectable unified memory tiers (e.g. Apple Silicon / Strix Halo / Jetson) */
  memoryOptions?: number[];
  /** Optional memory-size-specific bandwidth overrides (e.g. M4 Max 36 GB = 410 GB/s) */
  bandwidthByMemory?: Record<number, number>;
  bandwidthGBs: number;
  fp16Tflops: number;
  tdpWatts: number;
  /** Architecture / generation tag shown in device details */
  arch?: string;
  unifiedMemory?: boolean;
  /** Default fraction of unified memory usable by GPU (e.g. 0.75 on macOS) */
  usableFraction?: number;
  /** Can scale to multi-GPU setups */
  multiGpuCapable: boolean;
  /** Max GPUs in typical multi-GPU rig */
  maxCount?: number;
  /** Indicative street/MSRP USD for break-even estimation */
  msrpUsd?: number;
  /** Equivalent cloud hourly rate USD for cost comparison */
  cloudHourlyUsd?: number;
  cloudLabel?: string;
  /** Extra search keywords */
  keywords?: string;
}

type GpuSeed = [
  id: string,
  name: string,
  vendor: HardwareVendor,
  category: HardwareCategory,
  vramGB: number,
  bandwidthGBs: number,
  fp16Tflops: number,
  tdpWatts: number,
  arch: string,
  msrpUsd?: number,
  cloudHourlyUsd?: number,
  cloudLabel?: string,
  keywords?: string,
];

function gpu(seed: GpuSeed): HardwareSpec {
  const [
    id,
    name,
    vendor,
    category,
    vramGB,
    bandwidthGBs,
    fp16Tflops,
    tdpWatts,
    arch,
    msrpUsd,
    cloudHourlyUsd,
    cloudLabel,
    keywords,
  ] = seed;
  const multiGpuCapable = category !== 'laptop';
  const maxCount = category === 'datacenter' ? 8 : category === 'workstation' || category === 'desktop' ? 4 : 1;
  return {
    id,
    name,
    vendor,
    category,
    vramGB,
    bandwidthGBs,
    fp16Tflops,
    tdpWatts,
    arch,
    multiGpuCapable,
    maxCount,
    msrpUsd,
    cloudHourlyUsd,
    cloudLabel,
    keywords,
  };
}

function appleMac(
  id: string,
  chipName: string,
  memoryOptions: number[],
  defaultMemoryGB: number,
  bandwidthGBs: number,
  fp16Tflops: number,
  tdpWatts: number,
  arch: string,
  msrpUsd: number,
  cloudHourlyUsd: number,
  cloudLabel: string,
  bandwidthByMemory?: Record<number, number>
): HardwareSpec {
  return {
    id,
    name: `Apple ${chipName}`,
    vendor: 'Apple',
    category: 'mac',
    vramGB: defaultMemoryGB,
    memoryOptions,
    bandwidthByMemory,
    bandwidthGBs,
    fp16Tflops,
    tdpWatts,
    arch,
    unifiedMemory: true,
    usableFraction: 0.75,
    multiGpuCapable: false,
    maxCount: 1,
    msrpUsd,
    cloudHourlyUsd,
    cloudLabel,
    keywords: 'mac macbook mac studio mac mini imac apple silicon unified',
  };
}

export const HARDWARE_LIST: HardwareSpec[] = [
  // =========================================================================
  // 1. DESKTOP GPUs — NVIDIA RTX 50 / 40 / 30 / 20 / GTX 10, AMD RX 9000 / 7000 / 6000, Intel Arc B / A
  // =========================================================================
  gpu(['rtx-5090', 'RTX 5090', 'NVIDIA', 'desktop', 32, 1792, 209.5, 575, 'Blackwell', 1999, 1.39, 'RTX 5090 cloud']),
  gpu(['rtx-5080', 'RTX 5080', 'NVIDIA', 'desktop', 16, 960, 112.5, 360, 'Blackwell', 999, 0.49, 'RTX 5080 / 4090 cloud']),
  gpu(['rtx-5070-ti', 'RTX 5070 Ti', 'NVIDIA', 'desktop', 16, 896, 88.0, 300, 'Blackwell', 749, 0.35, 'RTX 4000 Ada cloud']),
  gpu(['rtx-5070', 'RTX 5070', 'NVIDIA', 'desktop', 12, 672, 61.7, 250, 'Blackwell', 549, 0.25, 'RTX 2000 Ada cloud']),
  gpu(['rtx-5060-ti-16', 'RTX 5060 Ti 16 GB', 'NVIDIA', 'desktop', 16, 448, 47.4, 180, 'Blackwell', 429, 0.24, 'RTX 2000 Ada cloud']),
  gpu(['rtx-5060-ti-8', 'RTX 5060 Ti 8 GB', 'NVIDIA', 'desktop', 8, 448, 47.4, 180, 'Blackwell', 379, 0.16, 'Entry GPU cloud']),
  gpu(['rtx-5060', 'RTX 5060', 'NVIDIA', 'desktop', 8, 448, 38.4, 145, 'Blackwell', 299, 0.15, 'Entry GPU cloud']),
  gpu(['rtx-5050', 'RTX 5050', 'NVIDIA', 'desktop', 8, 320, 26.2, 130, 'Blackwell', 249, 0.14, 'Entry GPU cloud']),

  gpu(['rtx-4090', 'RTX 4090', 'NVIDIA', 'desktop', 24, 1008, 165.2, 450, 'Ada Lovelace', 1599, 0.89, 'RTX 4090 cloud']),
  gpu(['rtx-4090-d', 'RTX 4090 D', 'NVIDIA', 'desktop', 24, 1008, 147.0, 425, 'Ada Lovelace', 1599, 0.85, 'RTX 4090 cloud']),
  gpu(['rtx-4080-super', 'RTX 4080 Super', 'NVIDIA', 'desktop', 16, 736, 104.0, 320, 'Ada Lovelace', 999, 0.36, 'RTX 4000 Ada cloud']),
  gpu(['rtx-4080', 'RTX 4080', 'NVIDIA', 'desktop', 16, 717, 97.5, 320, 'Ada Lovelace', 1199, 0.34, 'RTX 4000 Ada cloud']),
  gpu(['rtx-4070-ti-super', 'RTX 4070 Ti Super', 'NVIDIA', 'desktop', 16, 672, 88.2, 285, 'Ada Lovelace', 799, 0.30, 'RTX 4000 Ada cloud']),
  gpu(['rtx-4070-ti', 'RTX 4070 Ti', 'NVIDIA', 'desktop', 12, 504, 80.2, 285, 'Ada Lovelace', 799, 0.25, 'RTX A4000 cloud']),
  gpu(['rtx-4070-super', 'RTX 4070 Super', 'NVIDIA', 'desktop', 12, 504, 71.0, 220, 'Ada Lovelace', 599, 0.24, 'RTX A4000 cloud']),
  gpu(['rtx-4070', 'RTX 4070', 'NVIDIA', 'desktop', 12, 504, 58.3, 200, 'Ada Lovelace', 549, 0.22, 'RTX A4000 cloud']),
  gpu(['rtx-4060-ti-16', 'RTX 4060 Ti 16 GB', 'NVIDIA', 'desktop', 16, 288, 44.1, 165, 'Ada Lovelace', 499, 0.24, 'RTX 2000 Ada cloud']),
  gpu(['rtx-4060-ti-8', 'RTX 4060 Ti 8 GB', 'NVIDIA', 'desktop', 8, 288, 44.1, 160, 'Ada Lovelace', 399, 0.16, 'Entry GPU cloud']),
  gpu(['rtx-4060', 'RTX 4060', 'NVIDIA', 'desktop', 8, 272, 30.2, 115, 'Ada Lovelace', 299, 0.14, 'T4 / Entry cloud']),

  gpu(['rtx-3090-ti', 'RTX 3090 Ti', 'NVIDIA', 'desktop', 24, 1008, 80.0, 450, 'Ampere', 950, 0.54, 'RTX 3090 cloud']),
  gpu(['rtx-3090', 'RTX 3090', 'NVIDIA', 'desktop', 24, 936, 71.0, 350, 'Ampere', 800, 0.50, 'RTX 3090 cloud']),
  gpu(['rtx-3080-ti', 'RTX 3080 Ti', 'NVIDIA', 'desktop', 12, 912, 68.2, 350, 'Ampere', 550, 0.25, 'RTX A4000 cloud']),
  gpu(['rtx-3080-12', 'RTX 3080 12 GB', 'NVIDIA', 'desktop', 12, 912, 61.0, 350, 'Ampere', 480, 0.24, 'RTX A4000 cloud']),
  gpu(['rtx-3080-10', 'RTX 3080 10 GB', 'NVIDIA', 'desktop', 10, 760, 59.5, 320, 'Ampere', 420, 0.22, 'RTX A4000 cloud']),
  gpu(['rtx-3070-ti', 'RTX 3070 Ti', 'NVIDIA', 'desktop', 8, 608, 43.5, 290, 'Ampere', 340, 0.16, 'Entry GPU cloud']),
  gpu(['rtx-3070', 'RTX 3070', 'NVIDIA', 'desktop', 8, 448, 40.6, 220, 'Ampere', 300, 0.15, 'Entry GPU cloud']),
  gpu(['rtx-3060-ti', 'RTX 3060 Ti', 'NVIDIA', 'desktop', 8, 448, 32.4, 200, 'Ampere', 260, 0.14, 'Entry GPU cloud']),
  gpu(['rtx-3060-12', 'RTX 3060 12 GB', 'NVIDIA', 'desktop', 12, 360, 25.4, 170, 'Ampere', 280, 0.15, 'T4 / Entry cloud']),
  gpu(['rtx-3060-8', 'RTX 3060 8 GB', 'NVIDIA', 'desktop', 8, 240, 25.4, 170, 'Ampere', 230, 0.14, 'Entry GPU cloud']),
  gpu(['rtx-3050-8', 'RTX 3050 8 GB', 'NVIDIA', 'desktop', 8, 224, 18.2, 130, 'Ampere', 199, 0.12, 'Entry GPU cloud']),

  gpu(['titan-rtx', 'Titan RTX', 'NVIDIA', 'desktop', 24, 672, 65.3, 280, 'Turing', 850, 0.42, '24 GB cloud GPU']),
  gpu(['rtx-2080-ti', 'RTX 2080 Ti', 'NVIDIA', 'desktop', 11, 616, 53.8, 250, 'Turing', 320, 0.18, 'Entry GPU cloud']),
  gpu(['rtx-2080-super', 'RTX 2080 Super', 'NVIDIA', 'desktop', 8, 496, 44.6, 250, 'Turing', 220, 0.15, 'Entry GPU cloud']),
  gpu(['rtx-2080', 'RTX 2080', 'NVIDIA', 'desktop', 8, 448, 40.3, 215, 'Turing', 200, 0.14, 'Entry GPU cloud']),
  gpu(['rtx-2070-super', 'RTX 2070 Super', 'NVIDIA', 'desktop', 8, 448, 36.2, 215, 'Turing', 180, 0.14, 'Entry GPU cloud']),
  gpu(['rtx-2070', 'RTX 2070', 'NVIDIA', 'desktop', 8, 448, 29.9, 175, 'Turing', 160, 0.13, 'Entry GPU cloud']),
  gpu(['rtx-2060-super', 'RTX 2060 Super', 'NVIDIA', 'desktop', 8, 448, 28.7, 175, 'Turing', 150, 0.13, 'Entry GPU cloud']),
  gpu(['rtx-2060-12', 'RTX 2060 12 GB', 'NVIDIA', 'desktop', 12, 336, 28.7, 185, 'Turing', 180, 0.14, 'Entry GPU cloud']),
  gpu(['rtx-2060-6', 'RTX 2060 6 GB', 'NVIDIA', 'desktop', 6, 336, 25.8, 160, 'Turing', 130, 0.12, 'Entry GPU cloud']),
  gpu(['gtx-1660-super', 'GTX 1660 Super', 'NVIDIA', 'desktop', 6, 336, 10.1, 125, 'Turing', 120, 0.10, 'Entry GPU cloud']),
  gpu(['gtx-1080-ti', 'GTX 1080 Ti', 'NVIDIA', 'desktop', 11, 484, 11.3, 250, 'Pascal', 180, 0.14, 'Entry GPU cloud']),
  gpu(['gtx-1080', 'GTX 1080', 'NVIDIA', 'desktop', 8, 320, 8.9, 180, 'Pascal', 120, 0.11, 'Entry GPU cloud']),
  gpu(['gtx-1070', 'GTX 1070', 'NVIDIA', 'desktop', 8, 256, 6.5, 150, 'Pascal', 95, 0.10, 'Entry GPU cloud']),
  gpu(['gtx-1060-6', 'GTX 1060 6 GB', 'NVIDIA', 'desktop', 6, 192, 4.4, 120, 'Pascal', 75, 0.10, 'Entry GPU cloud']),

  // AMD Radeon Desktop
  gpu(['rx-9070-xt', 'Radeon RX 9070 XT', 'AMD', 'desktop', 16, 640, 97.3, 304, 'RDNA 4', 599, 0.28, '16 GB cloud GPU']),
  gpu(['rx-9070', 'Radeon RX 9070', 'AMD', 'desktop', 16, 640, 72.3, 220, 'RDNA 4', 549, 0.26, '16 GB cloud GPU']),
  gpu(['rx-9060-xt-16', 'Radeon RX 9060 XT 16 GB', 'AMD', 'desktop', 16, 320, 51.2, 160, 'RDNA 4', 349, 0.22, '16 GB cloud GPU']),
  gpu(['rx-9060-xt-8', 'Radeon RX 9060 XT 8 GB', 'AMD', 'desktop', 8, 320, 51.2, 150, 'RDNA 4', 299, 0.15, 'Entry GPU cloud']),
  gpu(['rx-7900-xtx', 'Radeon RX 7900 XTX', 'AMD', 'desktop', 24, 960, 122.8, 355, 'RDNA 3', 949, 0.45, '24 GB cloud GPU']),
  gpu(['rx-7900-xt', 'Radeon RX 7900 XT', 'AMD', 'desktop', 20, 800, 103.0, 315, 'RDNA 3', 699, 0.34, '24 GB cloud GPU']),
  gpu(['rx-7900-gre', 'Radeon RX 7900 GRE', 'AMD', 'desktop', 16, 576, 92.0, 260, 'RDNA 3', 549, 0.26, '16 GB cloud GPU']),
  gpu(['rx-7800-xt', 'Radeon RX 7800 XT', 'AMD', 'desktop', 16, 624, 74.6, 263, 'RDNA 3', 499, 0.24, '16 GB cloud GPU']),
  gpu(['rx-7700-xt', 'Radeon RX 7700 XT', 'AMD', 'desktop', 12, 432, 70.3, 245, 'RDNA 3', 419, 0.20, '12 GB cloud GPU']),
  gpu(['rx-7600-xt', 'Radeon RX 7600 XT', 'AMD', 'desktop', 16, 288, 45.1, 190, 'RDNA 3', 329, 0.20, '16 GB cloud GPU']),
  gpu(['rx-7600', 'Radeon RX 7600', 'AMD', 'desktop', 8, 288, 43.5, 165, 'RDNA 3', 269, 0.14, 'Entry GPU cloud']),
  gpu(['rx-6950-xt', 'Radeon RX 6950 XT', 'AMD', 'desktop', 16, 576, 47.3, 335, 'RDNA 2', 520, 0.24, '16 GB cloud GPU']),
  gpu(['rx-6900-xt', 'Radeon RX 6900 XT', 'AMD', 'desktop', 16, 512, 46.1, 300, 'RDNA 2', 450, 0.22, '16 GB cloud GPU']),
  gpu(['rx-6800-xt', 'Radeon RX 6800 XT', 'AMD', 'desktop', 16, 512, 41.5, 300, 'RDNA 2', 390, 0.22, '16 GB cloud GPU']),
  gpu(['rx-6800', 'Radeon RX 6800', 'AMD', 'desktop', 16, 512, 32.3, 250, 'RDNA 2', 350, 0.20, '16 GB cloud GPU']),
  gpu(['rx-6750-xt', 'Radeon RX 6750 XT', 'AMD', 'desktop', 12, 432, 26.6, 250, 'RDNA 2', 310, 0.18, '12 GB cloud GPU']),
  gpu(['rx-6700-xt', 'Radeon RX 6700 XT', 'AMD', 'desktop', 12, 384, 26.4, 230, 'RDNA 2', 280, 0.17, '12 GB cloud GPU']),
  gpu(['rx-6600-xt', 'Radeon RX 6600 XT', 'AMD', 'desktop', 8, 256, 21.2, 160, 'RDNA 2', 210, 0.13, 'Entry GPU cloud']),
  gpu(['rx-6600', 'Radeon RX 6600', 'AMD', 'desktop', 8, 224, 17.9, 132, 'RDNA 2', 190, 0.12, 'Entry GPU cloud']),
  gpu(['radeon-vii', 'Radeon VII', 'AMD', 'desktop', 16, 1024, 26.9, 300, 'Vega HBM2', 350, 0.24, '16 GB cloud GPU']),

  // Intel Arc Desktop
  gpu(['arc-b580', 'Arc B580', 'Intel', 'desktop', 12, 456, 58.6, 190, 'Battlemage', 249, 0.18, '12 GB cloud GPU']),
  gpu(['arc-b570', 'Arc B570', 'Intel', 'desktop', 10, 380, 50.8, 150, 'Battlemage', 219, 0.16, 'Entry GPU cloud']),
  gpu(['arc-a770-16', 'Arc A770 16 GB', 'Intel', 'desktop', 16, 560, 65.5, 225, 'Alchemist', 289, 0.22, '16 GB cloud GPU']),
  gpu(['arc-a770-8', 'Arc A770 8 GB', 'Intel', 'desktop', 8, 512, 65.5, 225, 'Alchemist', 239, 0.15, 'Entry GPU cloud']),
  gpu(['arc-a750', 'Arc A750', 'Intel', 'desktop', 8, 512, 57.3, 225, 'Alchemist', 199, 0.14, 'Entry GPU cloud']),
  gpu(['arc-a580', 'Arc A580', 'Intel', 'desktop', 8, 512, 40.9, 185, 'Alchemist', 169, 0.13, 'Entry GPU cloud']),
  gpu(['arc-a380', 'Arc A380', 'Intel', 'desktop', 6, 186, 16.4, 75, 'Alchemist', 119, 0.10, 'Entry GPU cloud']),

  // =========================================================================
  // 2. LAPTOP GPUs — NVIDIA RTX 50 / 40 / 30 Mobile & Ada Mobile Workstation
  // =========================================================================
  gpu(['rtx-5090-laptop', 'RTX 5090 Laptop', 'NVIDIA', 'laptop', 24, 896, 118.0, 175, 'Blackwell Mobile', 3499, 0.55, 'RTX 4090 cloud']),
  gpu(['rtx-5080-laptop', 'RTX 5080 Laptop', 'NVIDIA', 'laptop', 16, 896, 91.0, 150, 'Blackwell Mobile', 2699, 0.35, 'RTX 4000 Ada cloud']),
  gpu(['rtx-5070-ti-laptop', 'RTX 5070 Ti Laptop', 'NVIDIA', 'laptop', 12, 672, 64.0, 140, 'Blackwell Mobile', 2199, 0.25, 'RTX A4000 cloud']),
  gpu(['rtx-5070-laptop', 'RTX 5070 Laptop', 'NVIDIA', 'laptop', 8, 384, 48.0, 115, 'Blackwell Mobile', 1799, 0.16, 'Entry GPU cloud']),
  gpu(['rtx-5060-laptop', 'RTX 5060 Laptop', 'NVIDIA', 'laptop', 8, 384, 36.0, 100, 'Blackwell Mobile', 1399, 0.14, 'Entry GPU cloud']),
  gpu(['rtx-4090-laptop', 'RTX 4090 Laptop', 'NVIDIA', 'laptop', 16, 576, 78.0, 175, 'Ada Mobile', 2899, 0.30, 'RTX 4000 Ada cloud']),
  gpu(['rtx-4080-laptop', 'RTX 4080 Laptop', 'NVIDIA', 'laptop', 12, 432, 58.0, 150, 'Ada Mobile', 2199, 0.24, 'RTX A4000 cloud']),
  gpu(['rtx-4070-laptop', 'RTX 4070 Laptop', 'NVIDIA', 'laptop', 8, 256, 36.0, 115, 'Ada Mobile', 1499, 0.15, 'Entry GPU cloud']),
  gpu(['rtx-4060-laptop', 'RTX 4060 Laptop', 'NVIDIA', 'laptop', 8, 256, 26.8, 115, 'Ada Mobile', 1199, 0.14, 'Entry GPU cloud']),
  gpu(['rtx-4050-laptop', 'RTX 4050 Laptop', 'NVIDIA', 'laptop', 6, 192, 19.6, 100, 'Ada Mobile', 899, 0.12, 'Entry GPU cloud']),
  gpu(['rtx-3080-ti-laptop', 'RTX 3080 Ti Laptop', 'NVIDIA', 'laptop', 16, 512, 46.2, 175, 'Ampere Mobile', 1899, 0.24, 'RTX 2000 Ada cloud']),
  gpu(['rtx-3080-laptop-16', 'RTX 3080 Laptop 16 GB', 'NVIDIA', 'laptop', 16, 448, 38.0, 150, 'Ampere Mobile', 1599, 0.22, 'RTX 2000 Ada cloud']),
  gpu(['rtx-3070-laptop', 'RTX 3070 Laptop', 'NVIDIA', 'laptop', 8, 448, 31.8, 125, 'Ampere Mobile', 1199, 0.14, 'Entry GPU cloud']),
  gpu(['rtx-3060-laptop', 'RTX 3060 Laptop', 'NVIDIA', 'laptop', 6, 336, 21.8, 115, 'Ampere Mobile', 899, 0.12, 'Entry GPU cloud']),
  gpu(['rtx-5000-ada-laptop', 'RTX 5000 Ada Laptop', 'NVIDIA', 'laptop', 16, 576, 85.2, 175, 'Ada Mobile Pro', 3999, 0.34, 'RTX 4000 Ada cloud']),

  // =========================================================================
  // 3. WORKSTATION GPUs — NVIDIA RTX PRO Blackwell / Ada / Ampere / Quadro, AMD Radeon PRO, Intel Arc Pro
  // =========================================================================
  {
    ...gpu(['rtx-pro-6000-blackwell', 'RTX PRO 6000 Blackwell', 'NVIDIA', 'workstation', 96, 1792, 250.0, 600, 'Blackwell Pro', 8499, 2.49, 'RTX PRO 6000 cloud', 'max-q server workstation']),
    maxCount: 8,
  },
  gpu(['rtx-pro-5000-72gb', 'RTX PRO 5000 Blackwell 72 GB', 'NVIDIA', 'workstation', 72, 1344, 176.0, 300, 'Blackwell Pro', 5499, 1.79, 'Workstation 72 GB cloud']),
  gpu(['rtx-pro-5000-48gb', 'RTX PRO 5000 Blackwell 48 GB', 'NVIDIA', 'workstation', 48, 1344, 176.0, 300, 'Blackwell Pro', 4499, 1.29, 'RTX 6000 Ada cloud']),
  gpu(['rtx-pro-4500', 'RTX PRO 4500 Blackwell', 'NVIDIA', 'workstation', 32, 896, 116.0, 200, 'Blackwell Pro', 2699, 0.79, 'RTX 5000 Ada cloud']),
  gpu(['rtx-pro-4000', 'RTX PRO 4000 Blackwell', 'NVIDIA', 'workstation', 24, 672, 84.0, 140, 'Blackwell Pro', 1599, 0.55, '24 GB Pro cloud']),
  gpu(['rtx-pro-4000-sff', 'RTX PRO 4000 Blackwell SFF', 'NVIDIA', 'workstation', 24, 432, 62.0, 70, 'Blackwell Pro SFF', 1549, 0.48, '24 GB SFF cloud']),
  gpu(['rtx-pro-2000', 'RTX PRO 2000 Blackwell', 'NVIDIA', 'workstation', 16, 288, 44.0, 70, 'Blackwell Pro', 799, 0.28, 'RTX 2000 Ada cloud']),

  gpu(['rtx-6000-ada', 'RTX 6000 Ada', 'NVIDIA', 'workstation', 48, 960, 182.0, 300, 'Ada Pro', 6800, 1.09, 'RTX 6000 Ada cloud']),
  gpu(['rtx-5000-ada', 'RTX 5000 Ada', 'NVIDIA', 'workstation', 32, 576, 130.0, 250, 'Ada Pro', 4000, 0.65, 'RTX 5000 Ada cloud']),
  gpu(['rtx-4500-ada', 'RTX 4500 Ada', 'NVIDIA', 'workstation', 24, 432, 79.2, 210, 'Ada Pro', 2250, 0.45, 'RTX 4000 Ada cloud']),
  gpu(['rtx-4000-ada', 'RTX 4000 Ada', 'NVIDIA', 'workstation', 20, 360, 53.4, 130, 'Ada Pro', 1250, 0.28, 'RTX 4000 Ada cloud']),
  gpu(['rtx-4000-sff-ada', 'RTX 4000 SFF Ada', 'NVIDIA', 'workstation', 20, 280, 38.4, 70, 'Ada Pro SFF', 1250, 0.26, 'RTX 4000 Ada cloud']),
  gpu(['rtx-2000-ada', 'RTX 2000 Ada', 'NVIDIA', 'workstation', 16, 224, 24.0, 70, 'Ada Pro', 625, 0.24, 'RTX 2000 Ada cloud']),

  gpu(['rtx-a6000', 'RTX A6000', 'NVIDIA', 'workstation', 48, 768, 77.4, 300, 'Ampere Pro', 4650, 0.69, 'RTX A6000 cloud']),
  gpu(['rtx-a5500', 'RTX A5500', 'NVIDIA', 'workstation', 24, 768, 68.2, 230, 'Ampere Pro', 3400, 0.38, 'RTX A5000 cloud']),
  gpu(['rtx-a5000', 'RTX A5000', 'NVIDIA', 'workstation', 24, 768, 55.6, 230, 'Ampere Pro', 2250, 0.27, 'RTX A5000 cloud']),
  gpu(['rtx-a4500', 'RTX A4500', 'NVIDIA', 'workstation', 20, 640, 47.4, 200, 'Ampere Pro', 1600, 0.25, 'RTX A4500 cloud']),
  gpu(['rtx-a4000', 'RTX A4000', 'NVIDIA', 'workstation', 16, 448, 38.4, 140, 'Ampere Pro', 1000, 0.25, 'RTX A4000 cloud']),
  gpu(['rtx-a2000-12', 'RTX A2000 12 GB', 'NVIDIA', 'workstation', 12, 288, 16.0, 70, 'Ampere Pro', 550, 0.18, 'Entry Pro cloud']),

  gpu(['quadro-rtx-8000', 'Quadro RTX 8000', 'NVIDIA', 'workstation', 48, 672, 65.3, 260, 'Turing Pro', 2200, 0.55, '48 GB Pro cloud']),
  gpu(['quadro-rtx-6000', 'Quadro RTX 6000', 'NVIDIA', 'workstation', 24, 672, 65.3, 260, 'Turing Pro', 1400, 0.36, '24 GB Pro cloud']),
  gpu(['quadro-rtx-5000', 'Quadro RTX 5000', 'NVIDIA', 'workstation', 16, 448, 44.6, 230, 'Turing Pro', 750, 0.24, '16 GB Pro cloud']),
  gpu(['quadro-gv100', 'Quadro GV100', 'NVIDIA', 'workstation', 32, 870, 118.5, 250, 'Volta HBM2', 1800, 0.45, '32 GB HBM cloud']),
  gpu(['quadro-p6000', 'Quadro P6000', 'NVIDIA', 'workstation', 24, 432, 12.0, 250, 'Pascal Pro', 450, 0.22, '24 GB Legacy cloud']),

  // AMD Radeon PRO Workstation
  gpu(['radeon-ai-pro-r9700', 'Radeon AI PRO R9700', 'AMD', 'workstation', 32, 640, 191.0, 300, 'RDNA 4 Pro', 1299, 0.55, '32 GB Workstation cloud']),
  gpu(['radeon-pro-w7900', 'Radeon PRO W7900', 'AMD', 'workstation', 48, 864, 123.0, 295, 'RDNA 3 Pro', 3999, 0.72, '48 GB Workstation cloud']),
  gpu(['radeon-pro-w7800-48', 'Radeon PRO W7800 48 GB', 'AMD', 'workstation', 48, 864, 90.4, 260, 'RDNA 3 Pro', 3199, 0.65, '48 GB Workstation cloud']),
  gpu(['radeon-pro-w7800', 'Radeon PRO W7800', 'AMD', 'workstation', 32, 576, 90.4, 260, 'RDNA 3 Pro', 2499, 0.52, '32 GB Workstation cloud']),
  gpu(['radeon-pro-w7700', 'Radeon PRO W7700', 'AMD', 'workstation', 16, 576, 56.6, 190, 'RDNA 3 Pro', 999, 0.28, '16 GB Workstation cloud']),
  gpu(['radeon-pro-w6800', 'Radeon PRO W6800', 'AMD', 'workstation', 32, 512, 35.6, 250, 'RDNA 2 Pro', 1499, 0.42, '32 GB Workstation cloud']),

  // Intel Arc Pro Workstation
  gpu(['arc-pro-b60', 'Arc Pro B60', 'Intel', 'workstation', 24, 456, 98.0, 200, 'Battlemage Pro', 599, 0.35, '24 GB Pro cloud']),
  gpu(['arc-pro-b50', 'Arc Pro B50', 'Intel', 'workstation', 16, 224, 68.0, 70, 'Battlemage Pro', 349, 0.22, '16 GB Pro cloud']),

  // =========================================================================
  // 4. DATA CENTER GPUs — NVIDIA Blackwell / Hopper / Ada / Ampere / Volta / Pascal & AMD Instinct
  // =========================================================================
  gpu(['nvidia-b300', 'NVIDIA B300', 'NVIDIA', 'datacenter', 288, 8000, 2500.0, 1400, 'Blackwell Ultra', 45000, 9.50, 'B300 SXM cloud', 'hgx blackwell ultra']),
  gpu(['nvidia-b200', 'NVIDIA B200 SXM', 'NVIDIA', 'datacenter', 180, 8000, 2250.0, 1000, 'Blackwell', 38000, 7.99, 'B200 SXM cloud', 'hgx dgx']),
  gpu(['nvidia-h200', 'NVIDIA H200 SXM', 'NVIDIA', 'datacenter', 141, 4800, 989.0, 700, 'Hopper HBM3e', 32000, 5.29, 'H200 SXM cloud', 'hgx']),
  gpu(['nvidia-h200-nvl', 'NVIDIA H200 NVL', 'NVIDIA', 'datacenter', 141, 4800, 835.0, 600, 'Hopper PCIe', 30000, 3.79, 'H200 NVL cloud']),
  {
    ...gpu(['nvidia-gh200', 'NVIDIA GH200 144 GB', 'NVIDIA', 'datacenter', 144, 4900, 989.0, 900, 'Grace Hopper', 36000, 4.99, 'GH200 cloud']),
    maxCount: 1,
    multiGpuCapable: false,
  },
  gpu(['nvidia-h100-nvl', 'NVIDIA H100 NVL', 'NVIDIA', 'datacenter', 94, 3900, 835.0, 400, 'Hopper PCIe', 28000, 3.19, 'H100 NVL cloud']),
  gpu(['nvidia-h100-sxm', 'NVIDIA H100 SXM', 'NVIDIA', 'datacenter', 80, 3350, 989.0, 700, 'Hopper HBM3', 28000, 4.39, 'H100 SXM cloud', 'hgx dgx']),
  gpu(['nvidia-h100-pcie', 'NVIDIA H100 PCIe', 'NVIDIA', 'datacenter', 80, 2000, 756.0, 350, 'Hopper PCIe', 24000, 2.89, 'H100 PCIe cloud']),
  gpu(['nvidia-h20', 'NVIDIA H20', 'NVIDIA', 'datacenter', 96, 4000, 148.0, 400, 'Hopper HBM3', 14000, 2.20, 'H20 cloud', 'china']),
  gpu(['nvidia-a100-80', 'NVIDIA A100 80 GB SXM', 'NVIDIA', 'datacenter', 80, 2039, 312.0, 400, 'Ampere HBM2e', 16000, 2.19, 'A100 80 GB cloud']),
  gpu(['nvidia-a100-80-pcie', 'NVIDIA A100 80 GB PCIe', 'NVIDIA', 'datacenter', 80, 1935, 312.0, 300, 'Ampere PCIe', 14500, 2.09, 'A100 80 GB PCIe cloud']),
  gpu(['nvidia-a100-40', 'NVIDIA A100 40 GB PCIe', 'NVIDIA', 'datacenter', 40, 1555, 312.0, 250, 'Ampere HBM2', 8500, 1.39, 'A100 40 GB cloud']),
  gpu(['nvidia-l40s', 'NVIDIA L40S', 'NVIDIA', 'datacenter', 48, 864, 362.0, 350, 'Ada DC', 8500, 1.09, 'L40S cloud']),
  gpu(['nvidia-l40', 'NVIDIA L40', 'NVIDIA', 'datacenter', 48, 864, 181.0, 300, 'Ada DC', 7000, 0.82, 'L40 cloud']),
  gpu(['nvidia-l4', 'NVIDIA L4', 'NVIDIA', 'datacenter', 24, 300, 121.0, 72, 'Ada DC', 2600, 0.69, 'L4 cloud']),
  gpu(['nvidia-a40', 'NVIDIA A40', 'NVIDIA', 'datacenter', 48, 696, 149.7, 300, 'Ampere DC', 5500, 0.59, 'A40 cloud']),
  gpu(['nvidia-a30', 'NVIDIA A30', 'NVIDIA', 'datacenter', 24, 933, 165.0, 165, 'Ampere HBM2', 4200, 0.55, 'A30 cloud']),
  gpu(['nvidia-a10', 'NVIDIA A10 / A10G', 'NVIDIA', 'datacenter', 24, 600, 125.0, 150, 'Ampere DC', 2800, 0.52, 'A10G / AWS G5 cloud', 'aws g5']),
  gpu(['nvidia-a2', 'NVIDIA A2', 'NVIDIA', 'datacenter', 16, 200, 36.0, 60, 'Ampere Edge', 1200, 0.22, 'A2 cloud']),
  gpu(['nvidia-t4', 'NVIDIA T4', 'NVIDIA', 'datacenter', 16, 320, 65.0, 70, 'Turing DC', 1200, 0.25, 'T4 / Colab cloud', 'colab']),
  gpu(['nvidia-v100-32', 'NVIDIA V100 32 GB', 'NVIDIA', 'datacenter', 32, 900, 125.0, 300, 'Volta HBM2', 2000, 0.45, 'V100 32 GB cloud']),
  gpu(['nvidia-v100-16', 'NVIDIA V100 16 GB', 'NVIDIA', 'datacenter', 16, 900, 125.0, 300, 'Volta HBM2', 900, 0.28, 'V100 16 GB cloud']),
  gpu(['nvidia-p100', 'NVIDIA P100 16 GB', 'NVIDIA', 'datacenter', 16, 732, 18.7, 250, 'Pascal HBM2', 300, 0.18, 'Tesla P100 cloud']),
  gpu(['nvidia-p40', 'NVIDIA P40 24 GB', 'NVIDIA', 'datacenter', 24, 347, 47.0, 250, 'Pascal DC', 280, 0.20, 'Tesla P40 cloud']),

  // AMD Instinct Data Center
  gpu(['amd-mi355x', 'AMD Instinct MI355X', 'AMD', 'datacenter', 288, 8000, 2516.6, 1400, 'CDNA 4 HBM3e', 38000, 6.49, 'MI355X cloud']),
  gpu(['amd-mi350x', 'AMD Instinct MI350X', 'AMD', 'datacenter', 288, 8000, 2307.0, 1000, 'CDNA 4 HBM3e', 34000, 5.49, 'MI350X cloud']),
  gpu(['amd-mi325x', 'AMD Instinct MI325X', 'AMD', 'datacenter', 256, 6000, 1307.4, 1000, 'CDNA 3 HBM3e', 28000, 3.89, 'MI325X cloud']),
  gpu(['amd-mi300x', 'AMD Instinct MI300X', 'AMD', 'datacenter', 192, 5300, 1307.4, 750, 'CDNA 3 HBM3', 22000, 2.39, 'MI300X cloud']),
  gpu(['amd-mi250x', 'AMD Instinct MI250X', 'AMD', 'datacenter', 128, 3277, 383.0, 560, 'CDNA 2 HBM2e', 14000, 1.85, 'MI250X cloud']),
  gpu(['amd-mi210', 'AMD Instinct MI210', 'AMD', 'datacenter', 64, 1638, 181.0, 300, 'CDNA 2 HBM2e', 7500, 1.15, 'MI210 cloud']),
  gpu(['amd-mi100', 'AMD Instinct MI100', 'AMD', 'datacenter', 32, 1229, 184.6, 300, 'CDNA HBM2', 1800, 0.55, 'MI100 cloud']),
  gpu(['amd-mi60', 'AMD Instinct MI60', 'AMD', 'datacenter', 32, 1024, 29.5, 300, 'Vega 20 HBM2', 550, 0.30, 'MI60 cloud']),
  gpu(['amd-mi50-32', 'AMD Instinct MI50 32 GB', 'AMD', 'datacenter', 32, 1024, 26.5, 300, 'Vega 20 HBM2', 350, 0.24, 'MI50 cloud']),
  gpu(['amd-mi50-16', 'AMD Instinct MI50 16 GB', 'AMD', 'datacenter', 16, 1024, 26.5, 300, 'Vega 20 HBM2', 200, 0.16, 'MI50 cloud']),

  // =========================================================================
  // 5. APPLE SILICON MACS — M6 / M5 / M4 / M3 / M2 / M1 (with selectable Unified Memory tiers)
  // =========================================================================
  appleMac('mac-m6', 'M6', [16, 24, 32], 32, 170, 18.7, 70, 'Apple M6', 1499, 0.28, '24 GB cloud GPU'),
  appleMac('mac-m5-ultra', 'M5 Ultra', [96, 256, 512], 512, 1200, 104.8, 385, 'Apple M5 Ultra', 9499, 4.20, 'Multi-GPU cloud'),
  appleMac('mac-m5-max', 'M5 Max', [36, 48, 64, 128], 128, 614, 63.6, 200, 'Apple M5 Max', 4699, 1.49, 'RTX PRO 6000 / 2x L40S cloud'),
  appleMac('mac-m5-pro', 'M5 Pro', [24, 48, 64], 48, 307, 31.9, 145, 'Apple M5 Pro', 2399, 0.65, 'RTX 5000 Ada cloud'),
  appleMac('mac-m5', 'M5', [16, 24, 32], 24, 153, 14.4, 45, 'Apple M5', 1199, 0.25, '16 GB cloud GPU'),
  appleMac('mac-m4-max', 'M4 Max', [36, 48, 64, 128], 128, 546, 18.4, 145, 'Apple M4 Max', 4699, 1.15, '2x L40S cloud', { 36: 410 }),
  appleMac('mac-m4-pro', 'M4 Pro', [24, 48, 64], 48, 273, 9.2, 140, 'Apple M4 Pro', 2199, 0.55, 'RTX 5000 Ada cloud'),
  appleMac('mac-m4', 'M4', [16, 24, 32], 24, 120, 4.6, 65, 'Apple M4', 999, 0.25, '16 GB cloud GPU'),
  appleMac('mac-m3-ultra', 'M3 Ultra', [96, 256, 512], 256, 819, 32.8, 270, 'Apple M3 Ultra', 5599, 2.39, '2x A100 / MI300X cloud'),
  appleMac('mac-m3-max', 'M3 Max', [36, 48, 64, 96, 128], 128, 400, 16.4, 100, 'Apple M3 Max', 4299, 1.09, 'RTX 6000 Ada cloud', { 36: 300, 96: 300 }),
  appleMac('mac-m3-pro', 'M3 Pro', [18, 36], 36, 150, 7.4, 65, 'Apple M3 Pro', 2399, 0.36, '24 GB cloud GPU'),
  appleMac('mac-m3', 'M3', [8, 16, 24], 24, 100, 4.1, 40, 'Apple M3', 1399, 0.22, '16 GB cloud GPU'),
  appleMac('mac-m2-ultra', 'M2 Ultra', [64, 128, 192], 192, 800, 27.2, 295, 'Apple M2 Ultra', 5599, 1.65, 'A100 / H200 cloud'),
  appleMac('mac-m2-max', 'M2 Max', [32, 64, 96], 96, 400, 13.6, 145, 'Apple M2 Max', 3499, 0.89, 'RTX 6000 Ada cloud'),
  appleMac('mac-m2-pro', 'M2 Pro', [16, 32], 32, 200, 6.8, 100, 'Apple M2 Pro', 1999, 0.30, '24 GB cloud GPU'),
  appleMac('mac-m2', 'M2', [8, 16, 24], 24, 100, 3.6, 50, 'Apple M2', 1199, 0.20, '16 GB cloud GPU'),
  appleMac('mac-m1-ultra', 'M1 Ultra', [64, 128], 128, 800, 21.0, 215, 'Apple M1 Ultra', 3999, 1.09, 'RTX 6000 Ada cloud'),
  appleMac('mac-m1-max', 'M1 Max', [32, 64], 64, 400, 10.4, 115, 'Apple M1 Max', 2499, 0.65, '48 GB cloud GPU'),
  appleMac('mac-m1-pro', 'M1 Pro', [16, 32], 32, 200, 5.2, 60, 'Apple M1 Pro', 1699, 0.28, '24 GB cloud GPU'),
  appleMac('mac-m1', 'M1', [8, 16], 16, 68, 2.6, 39, 'Apple M1', 799, 0.16, '16 GB cloud GPU'),

  // =========================================================================
  // 6. AI BOXES & EDGE UNIFIED COMPUTE
  // =========================================================================
  {
    id: 'dgx-station-gb300',
    name: 'NVIDIA DGX Station GB300',
    vendor: 'NVIDIA',
    category: 'aibox',
    vramGB: 252,
    bandwidthGBs: 7100,
    fp16Tflops: 2500.0,
    tdpWatts: 1600,
    arch: 'Grace Blackwell Ultra',
    unifiedMemory: false,
    multiGpuCapable: false,
    maxCount: 1,
    msrpUsd: 55000,
    cloudHourlyUsd: 7.99,
    cloudLabel: 'B200 / B300 cloud',
    keywords: 'msi xpertstation ws300 grace blackwell ultra',
  },
  {
    id: 'nvidia-dgx-spark',
    name: 'NVIDIA DGX Spark (GB10)',
    vendor: 'NVIDIA',
    category: 'aibox',
    vramGB: 128,
    bandwidthGBs: 273,
    fp16Tflops: 62.5,
    tdpWatts: 240,
    arch: 'Blackwell GB10',
    unifiedMemory: true,
    usableFraction: 0.94,
    multiGpuCapable: true,
    maxCount: 2,
    msrpUsd: 3999,
    cloudHourlyUsd: 1.15,
    cloudLabel: '2x L40S cloud',
    keywords: 'gb10 asus ascent gx10 dell pro max msi edgexpert lenovo pgx hp zgx nano',
  },
  {
    id: 'rtx-spark-n1x',
    name: 'NVIDIA RTX Spark (N1X)',
    vendor: 'NVIDIA',
    category: 'aibox',
    vramGB: 128,
    bandwidthGBs: 300,
    fp16Tflops: 62.5,
    tdpWatts: 140,
    arch: 'Blackwell N1X',
    unifiedMemory: true,
    usableFraction: 0.94,
    multiGpuCapable: false,
    maxCount: 1,
    msrpUsd: 2999,
    cloudHourlyUsd: 1.09,
    cloudLabel: 'RTX 6000 Ada cloud',
    keywords: 'n1x windows arm superchip',
  },
  {
    id: 'ryzen-ai-max-128',
    name: 'AMD Ryzen AI Max+ 395 (Strix Halo)',
    vendor: 'AMD',
    category: 'aibox',
    vramGB: 128,
    memoryOptions: [32, 64, 96, 128],
    bandwidthGBs: 256,
    fp16Tflops: 59.4,
    tdpWatts: 140,
    arch: 'Strix Halo RDNA 3.5',
    unifiedMemory: true,
    usableFraction: 0.75,
    multiGpuCapable: false,
    maxCount: 1,
    msrpUsd: 1999,
    cloudHourlyUsd: 0.99,
    cloudLabel: 'L40S / 2x 4090 cloud',
    keywords: 'strix halo framework desktop gmktec evo-x2 hp z2 mini rog flow z13',
  },
  {
    id: 'jetson-agx-thor',
    name: 'NVIDIA Jetson AGX Thor',
    vendor: 'NVIDIA',
    category: 'aibox',
    vramGB: 128,
    bandwidthGBs: 273,
    fp16Tflops: 40.0,
    tdpWatts: 130,
    arch: 'Blackwell Robotics',
    unifiedMemory: true,
    usableFraction: 0.94,
    multiGpuCapable: false,
    maxCount: 1,
    msrpUsd: 3499,
    cloudHourlyUsd: 1.09,
    cloudLabel: 'L40S cloud',
  },
  {
    id: 'jetson-agx-orin-64',
    name: 'NVIDIA Jetson AGX Orin',
    vendor: 'NVIDIA',
    category: 'aibox',
    vramGB: 64,
    memoryOptions: [32, 64],
    bandwidthGBs: 205,
    fp16Tflops: 42.5,
    tdpWatts: 60,
    arch: 'Ampere Edge',
    unifiedMemory: true,
    usableFraction: 0.9,
    multiGpuCapable: false,
    maxCount: 1,
    msrpUsd: 1999,
    cloudHourlyUsd: 0.59,
    cloudLabel: 'A40 / A6000 cloud',
  },
  {
    id: 'jetson-orin-nano',
    name: 'NVIDIA Jetson Orin Nano Super',
    vendor: 'NVIDIA',
    category: 'aibox',
    vramGB: 8,
    bandwidthGBs: 102,
    fp16Tflops: 16.7,
    tdpWatts: 25,
    arch: 'Ampere Edge',
    unifiedMemory: true,
    usableFraction: 0.8,
    multiGpuCapable: false,
    maxCount: 1,
    msrpUsd: 249,
    cloudHourlyUsd: 0.14,
    cloudLabel: 'Entry Edge cloud',
  },
];

// Legacy share-link & unit-test ID aliases
const LEGACY_HW_ALIASES: Record<string, { id: string; vramGB?: number }> = {
  'mac-m3-ultra-512': { id: 'mac-m3-ultra', vramGB: 512 },
  'mac-m3-ultra-256': { id: 'mac-m3-ultra', vramGB: 256 },
  'mac-m4-max-128': { id: 'mac-m4-max', vramGB: 128 },
  'mac-m4-max-64': { id: 'mac-m4-max', vramGB: 64 },
  'mac-m4-pro-48': { id: 'mac-m4-pro', vramGB: 48 },
  'mac-m4-24': { id: 'mac-m4', vramGB: 24 },
  'mac-m2-ultra-192': { id: 'mac-m2-ultra', vramGB: 192 },
};

export function applyMemoryOption(hw: HardwareSpec, memoryGB: number): HardwareSpec {
  const bw = hw.bandwidthByMemory?.[memoryGB] ?? hw.bandwidthGBs;
  return { ...hw, vramGB: memoryGB, bandwidthGBs: bw };
}

export function getHardwareById(id: string): HardwareSpec | undefined {
  const direct = HARDWARE_LIST.find((h) => h.id === id);
  if (direct) return direct;
  const alias = LEGACY_HW_ALIASES[id];
  if (alias) {
    const base = HARDWARE_LIST.find((h) => h.id === alias.id);
    if (base && alias.vramGB) return applyMemoryOption(base, alias.vramGB);
    return base;
  }
  return undefined;
}
