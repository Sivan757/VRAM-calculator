export type Locale = 'en' | 'zh' | 'ja' | 'es' | 'de' | 'fr';

export interface LocaleInfo {
  code: Locale;
  nativeName: string;
  ogLocale: string;
  shortLabel: string;
}

export const SUPPORTED_LOCALES: LocaleInfo[] = [
  { code: 'en', nativeName: 'English', ogLocale: 'en_US', shortLabel: 'EN' },
  { code: 'zh', nativeName: '简体中文', ogLocale: 'zh_CN', shortLabel: '中文' },
  { code: 'ja', nativeName: '日本語', ogLocale: 'ja_JP', shortLabel: '日本語' },
  { code: 'es', nativeName: 'Español', ogLocale: 'es_ES', shortLabel: 'ES' },
  { code: 'de', nativeName: 'Deutsch', ogLocale: 'de_DE', shortLabel: 'DE' },
  { code: 'fr', nativeName: 'Français', ogLocale: 'fr_FR', shortLabel: 'FR' },
];

export interface FaqItem {
  q: string;
  a: string;
}

export interface TranslationDict {
  seoTitle: string;
  seoDescription: string;
  brandName: string;
  navCalculator: string;
  navModels: string;
  navMath: string;
  navFaq: string;
  breadcrumbHome: string;
  breadcrumbTool: string;
  heroTitle: string;
  heroSubtitle: string;
  // Hardware panel
  hardwareTitle: string;
  searchHardware: string;
  catAll: string;
  catDesktop: string;
  catLaptop: string;
  catWorkstation: string;
  catDatacenter: string;
  catMac: string;
  catAibox: string;
  catCustom: string;
  colHardware: string;
  colMemory: string;
  colBandwidth: string;
  usable: string;
  systemRam: string;
  runsIn: string;
  spillRam: string;
  spillRamHint: string;
  ramType: string;
  ramServer: string;
  drivesMonitor: string;
  drivesMonitorHint: string;
  customName: string;
  customVram: string;
  customBandwidth: string;
  customTflops: string;
  customTdp: string;
  customUnified: string;
  // Model panel
  modelTitle: string;
  searchModels: string;
  modelsFitSummary: string;
  useChat: string;
  useCoding: string;
  useAgents: string;
  useDocs: string;
  filterAll: string;
  filterFits: string;
  colModel: string;
  colSize: string;
  colBestFit: string;
  colContext: string;
  colSpeed: string;
  topPick: string;
  recommended: string;
  legendFits: string;
  legendTight: string;
  legendSpills: string;
  legendTooBig: string;
  copyBtn: string;
  copiedBtn: string;
  hfLookupToggle: string;
  hfLookupPlaceholder: string;
  hfLookupBtn: string;
  hfLookupLoading: string;
  hfLookupError: string;
  hfCustomParams: string;
  hfCustomApply: string;
  // Quality & Context
  qualityTitle: string;
  contextTitle: string;
  autoContext: string;
  contextLength: string;
  cachePrecision: string;
  chatsAtOnce: string;
  upToAt16k: string;
  // Modes
  modeText: string;
  modeImages: string;
  modeVideo: string;
  modeFinetune: string;
  // Image / Video / Fine-tune controls
  precisionLabel: string;
  resolutionLabel: string;
  stepsLabel: string;
  batchSizeLabel: string;
  durationLabel: string;
  offloadEncoderLabel: string;
  ftMethodLabel: string;
  ftOptimizerLabel: string;
  ftLoraRankLabel: string;
  ftSeqLenLabel: string;
  ftGradCkptLabel: string;
  // Running cost
  runningCostTitle: string;
  hoursPerDay: string;
  electricityLabel: string;
  perKwh: string;
  hardwareMsrp: string;
  listPricePlaceholder: string;
  powerAtHome: string;
  cloudLabel: string;
  perMonth: string;
  breakEvenLabel: string;
  monthsUnit: string;
  // Result sidebar
  gpuMemory: string;
  contextLabel: string;
  speedLabel: string;
  watchSpeed: string;
  firstReply: string;
  renderTime: string;
  trainableParams: string;
  legendModel: string;
  legendContext: string;
  legendActivations: string;
  legendOverhead: string;
  legendOs: string;
  legendFree: string;
  legendInRam: string;
  suggestedChanges: string;
  sug_6bit_title: string;
  sug_4bit_title: string;
  sug_drop_4bit_title: string;
  sug_kv8_title: string;
  sug_multi_gpu_title: string;
  sug_use_6bit: string;
  sug_use_4bit: string;
  sug_use_kv8: string;
  sug_add_gpu: string;
  verdictComfortable: string;
  verdictTight: string;
  verdictSpills: string;
  verdictWontFit: string;
  copyLink: string;
  linkCopied: string;
  generateReport: string;
  howMathWorksLink: string;
  // Modals
  speedSimTitle: string;
  speedSimSubtitle: string;
  speedSimRestart: string;
  speedSimClose: string;
  speedSimPrompt: string;
  speedSimWaiting: string;
  speedSimSampleText: string;
  reportTitle: string;
  reportSubtitle: string;
  reportCopyMd: string;
  reportDownloadJson: string;
  // Editorial sections
  mathTitle: string;
  mathIntro: string;
  mathCard1Title: string;
  mathCard1Formula: string;
  mathCard1Desc: string;
  mathCard2Title: string;
  mathCard2Formula: string;
  mathCard2Desc: string;
  mathCard3Title: string;
  mathCard3Formula: string;
  mathCard3Desc: string;
  mathCard4Title: string;
  mathCard4Formula: string;
  mathCard4Desc: string;
  tableTitle: string;
  tableSubtitle: string;
  tableColParams: string;
  tableCol4bit: string;
  tableCol8bit: string;
  tableColNative: string;
  tableColKv32k: string;
  tableClickHint: string;
  vramTierHeading: string;
  vramTierAll: string;
  faqTitle: string;
  faqs: FaqItem[];
  footerTagline: string;
  footerCloudflareNote: string;
  // Quick vs Advanced & Model Hub keys
  configQuick: string;
  configAdvanced: string;
  quickSubtitle: string;
  quickStepGpu: string;
  quickStepModel: string;
  quickStepQuant: string;
  quickStepContext: string;
  deployVerdictTitle: string;
  modelHubLookupToggle: string;
  modelHubPlaceholder: string;
  modelScopeLabel: string;
  huggingFaceLabel: string;
  modelCapabilityLabel: string;
  openAdvancedHint: string;
  navGuide: string;
  kindAll: string;
  kindLlm: string;
  kindEmbedding: string;
  kindReranker: string;
  advancedSettings: string;
  browseCatalog: string;
  testInCalculator: string;
  exportCatalogJson: string;
  tabWorkload: string;
  tabImport: string;
  tabCost: string;
  copiedToast: string;
}

export const TRANSLATIONS: Record<Locale, TranslationDict> = {
  en: {
    seoTitle: 'VRAM Calculator: Will This LLM Run on My GPU or Mac?',
    seoDescription:
      'Choose your GPU or Mac and an open AI model to calculate exact VRAM usage, KV cache, tokens/sec speed, RAM spill, and local vs. cloud running costs.',
    brandName: 'VRAM Studio',
    navCalculator: 'Calculator',
    navModels: 'Model Table',
    navMath: 'How It Works',
    navFaq: 'FAQ',
    breadcrumbHome: 'Home',
    breadcrumbTool: 'VRAM Calculator',
    heroTitle: 'VRAM calculator',
    heroSubtitle:
      'Choose your hardware and an open model to see the memory it needs, how fast it runs, and what to change if it doesn’t fit.',
    hardwareTitle: 'Hardware',
    searchHardware: 'Search GPUs, Macs, or AI boxes...',
    catAll: 'All',
    catDesktop: 'Desktop',
    catLaptop: 'Laptop',
    catWorkstation: 'Workstation',
    catDatacenter: 'Data center',
    catMac: 'Mac',
    catAibox: 'AI boxes',
    catCustom: 'Custom',
    colHardware: 'Hardware',
    colMemory: 'Memory',
    colBandwidth: 'Bandwidth',
    usable: 'usable',
    systemRam: 'System RAM',
    runsIn: 'Runs in',
    spillRam: 'Spill into system RAM',
    spillRamHint: 'Offload overflow layers to host RAM (Ollama / llama.cpp only)',
    ramType: 'RAM type',
    ramServer: 'Server, 8+ channels',
    drivesMonitor: 'Card also drives my monitors',
    drivesMonitorHint: 'Reserves ~1.0 GB of GPU VRAM for desktop compositing',
    customName: 'Device name',
    customVram: 'VRAM / Memory (GB)',
    customBandwidth: 'Bandwidth (GB/s)',
    customTflops: 'FP16 Compute (TFLOPS)',
    customTdp: 'Power TDP (W)',
    customUnified: 'Unified memory (75% GPU limit)',
    modelTitle: 'Model',
    searchModels: 'Search open models...',
    modelsFitSummary: '{fit} of {total} fit · {spill} more with RAM spill',
    useChat: 'Chat',
    useCoding: 'Coding',
    useAgents: 'Agents',
    useDocs: 'Docs',
    filterAll: 'All',
    filterFits: 'Fits',
    colModel: 'Model',
    colSize: 'Size',
    colBestFit: 'Best fit',
    colContext: 'Context',
    colSpeed: 'Speed',
    topPick: 'Top pick',
    recommended: 'Recommended',
    legendFits: 'Fits',
    legendTight: 'Tight',
    legendSpills: 'Spills',
    legendTooBig: 'Too big',
    copyBtn: 'Copy',
    copiedBtn: 'Copied',
    hfLookupToggle: 'Look up any Hugging Face model',
    hfLookupPlaceholder: 'e.g. Qwen/Qwen3-32B or meta-llama/Llama-3.3-70B-Instruct',
    hfLookupBtn: 'Fetch config',
    hfLookupLoading: 'Fetching...',
    hfLookupError: 'Could not fetch remote config. You can enter custom parameters below.',
    hfCustomParams: 'Or estimate custom parameters (Billions)',
    hfCustomApply: 'Use custom model',
    qualityTitle: 'Quality',
    contextTitle: 'Context',
    autoContext: 'Auto: as much as fits',
    contextLength: 'Context length',
    cachePrecision: 'Cache precision',
    chatsAtOnce: 'Chats at once',
    upToAt16k: 'Up to {n} at 16K',
    modeText: 'Text',
    modeImages: 'Images',
    modeVideo: 'Video',
    modeFinetune: 'Fine-tune',
    precisionLabel: 'Weights precision',
    resolutionLabel: 'Resolution',
    stepsLabel: 'Diffusion steps',
    batchSizeLabel: 'Batch size',
    durationLabel: 'Clip duration',
    offloadEncoderLabel: 'Offload text encoder to CPU RAM',
    ftMethodLabel: 'Training method',
    ftOptimizerLabel: 'Optimizer',
    ftLoraRankLabel: 'LoRA rank (r)',
    ftSeqLenLabel: 'Sequence length',
    ftGradCkptLabel: 'Gradient checkpointing (saves ~75% activations)',
    runningCostTitle: 'Running cost',
    hoursPerDay: 'Hours a day',
    electricityLabel: 'Electricity',
    perKwh: 'per kWh',
    hardwareMsrp: 'Hardware MSRP',
    listPricePlaceholder: 'list price',
    powerAtHome: 'Power at home',
    cloudLabel: 'Cloud',
    perMonth: '/mo',
    breakEvenLabel: 'Est. break-even vs. cloud',
    monthsUnit: 'mo',
    gpuMemory: 'GPU memory',
    contextLabel: 'Context',
    speedLabel: 'Speed',
    watchSpeed: 'Watch',
    firstReply: 'First reply',
    renderTime: 'Render time',
    trainableParams: 'Trainable params',
    legendModel: 'Model',
    legendContext: 'Context',
    legendActivations: 'Activations',
    legendOverhead: 'Overhead',
    legendOs: 'OS',
    legendFree: 'Free',
    legendInRam: 'In RAM',
    suggestedChanges: 'Suggested changes',
    sug_6bit_title: '6-bit weights',
    sug_4bit_title: '4-bit weights',
    sug_drop_4bit_title: 'Switch to 4-bit (Q4_K_M)',
    sug_kv8_title: '8-bit KV cache',
    sug_multi_gpu_title: 'Scale to multi-GPU',
    sug_use_6bit: 'Use 6-bit',
    sug_use_4bit: 'Use 4-bit',
    sug_use_kv8: 'Use 8-bit KV',
    sug_add_gpu: 'Scale GPUs',
    verdictComfortable: 'Runs comfortably',
    verdictTight: 'Tight fit — watch long chats',
    verdictSpills: 'Runs with RAM spill (slower)',
    verdictWontFit: 'Does not fit in memory',
    copyLink: 'Copy link',
    linkCopied: 'Link copied',
    generateReport: 'Generate report',
    howMathWorksLink: 'How the math works',
    speedSimTitle: 'Live Token Speed Preview',
    speedSimSubtitle: 'Real-time simulation of {speed} tok/s with {ttft}s first-token delay',
    speedSimRestart: 'Replay',
    speedSimClose: 'Close',
    speedSimPrompt: 'Prompt: Explain how KV cache quantization saves GPU memory during long-context inference.',
    speedSimWaiting: 'Prefilling prompt...',
    speedSimSampleText:
      'During autoregressive generation, every transformer layer caches previous Key and Value attention tensors so earlier tokens do not need to be recomputed. At 16-bit precision, a 128K context window can consume over 10 GB of VRAM on its own. Quantizing the KV cache to 8-bit cuts that footprint nearly in half with negligible perplexity impact, letting you fit longer coding sessions or serve more concurrent users on the exact same GPU.',
    reportTitle: 'Hardware Validation Report',
    reportSubtitle: 'Copy Markdown for documentation or download structured JSON for deployment.',
    reportCopyMd: 'Copy Markdown',
    reportDownloadJson: 'Download JSON',
    mathTitle: 'How the math works',
    mathIntro:
      'Every estimate is calculated deterministically from model architecture configs (layers, KV heads, active parameters) and real hardware memory bandwidth.',
    mathCard1Title: '1. Model Weights',
    mathCard1Formula: 'VRAM_weights = TotalParams × (BPW / 8) × 1.03',
    mathCard1Desc:
      '4-bit Q4_K_M averages ~4.85 bits/weight including quantization scales, working out to ~0.6 GB per billion parameters.',
    mathCard2Title: '2. Context KV Cache',
    mathCard2Formula: 'VRAM_kv = 2 × Layers × KV_Heads × HeadDim × Tokens × Bytes × Users',
    mathCard2Desc:
      'Grouped-Query Attention (GQA) and DeepSeek Multi-head Latent Attention (MLA) dramatically reduce KV memory per token.',
    mathCard3Title: '3. Generation Speed (tok/s)',
    mathCard3Formula: 'Speed ≈ (Bandwidth × Efficiency) / ActiveWeightBytes',
    mathCard3Desc:
      'Token decode is memory-bandwidth bound. Mixture-of-Experts (MoE) models only read active parameters per token, making them much faster.',
    mathCard4Title: '4. First Reply (TTFT)',
    mathCard4Formula: 'TTFT ≈ (2 × ActiveParams × PromptTokens) / Effective_TFLOPS',
    mathCard4Desc:
      'Prompt processing is compute bound. Discrete NVIDIA GPUs have higher FP16 TFLOPS than unified-memory Macs, giving shorter wait times on long prompts.',
    tableTitle: 'How much memory each model needs',
    tableSubtitle: 'Weights at each quantization level plus 32K tokens of 16-bit KV context. Click any model to load it into the calculator.',
    tableColParams: 'Parameters',
    tableCol4bit: '4-bit (Q4_K_M)',
    tableCol8bit: '8-bit (Q8_0)',
    tableColNative: 'Native Release',
    tableColKv32k: '32K KV Cache',
    tableClickHint: 'Click row to load',
    vramTierHeading: 'Filter by VRAM budget:',
    vramTierAll: 'All tiers',
    faqTitle: 'Questions people ask',
    faqs: [
      {
        q: 'How much VRAM do I need to run an LLM?',
        a: 'Plan roughly 0.6 GB per billion parameters at 4-bit quantization, plus KV cache for your context window. An 8B model fits an 8 GB card, 27B–32B models want 24–32 GB, and a dense 70B model needs ~48 GB.',
      },
      {
        q: 'Which quantization should I use?',
        a: '4-bit (Q4_K_M) is the sweet spot for almost everyone unless you have spare VRAM for 6-bit or 8-bit. Smaller models (<14B) lose quality quickly below 4-bit, while 100B+ models tolerate lower bits better.',
      },
      {
        q: 'How much context do I need?',
        a: '8K handles standard chat, 32K covers long documents, and 64K–128K is ideal for repository-wide coding agents and multi-file RAG workflows.',
      },
      {
        q: 'Why can my Mac only use part of its memory?',
        a: 'macOS caps GPU wired memory at roughly 75% of unified RAM by default so the OS stays responsive. You can temporarily raise it via sudo sysctl iogpu.wired_limit_mb=<MB>; it resets on reboot.',
      },
      {
        q: 'Can I run a model bigger than my GPU?',
        a: 'Yes, runtimes like Ollama and llama.cpp spill overflow layers into system RAM. Dense models slow down sharply across DDR/PCIe, whereas sparse MoE models hold up much better.',
      },
      {
        q: 'Do two GPUs double my memory and speed?',
        a: 'Yes for total VRAM capacity. For speed, default layer-split (Ollama) barely improves throughput because cards take turns, while Tensor Parallelism in vLLM scales speed significantly.',
      },
      {
        q: 'Why does a Mac take longer to start answering?',
        a: 'Generating tokens relies on memory bandwidth (where Apple Silicon excels), while reading your prompt relies on raw FP16 TFLOPS compute (where discrete NVIDIA GPUs are several times faster).',
      },
      {
        q: 'Ollama, LM Studio, or vLLM?',
        a: 'Use Ollama or LM Studio for single-user local setups and easy RAM offloading. Choose vLLM for teams serving concurrent chats with PagedAttention and multi-GPU tensor parallelism.',
      },
      {
        q: 'How much VRAM do image and video models need?',
        a: 'FLUX.1 dev needs ~14–16 GB at FP8 and fits 12 GB at 4-bit/6-bit GGUF. 14B video models require ~21–24 GB at FP8, while distilled models like LTX-2.5 render clips dramatically faster.',
      },
      {
        q: 'How accurate are these estimates?',
        a: 'Memory sizing typically lands within ±1 GB of real llama.cpp and vLLM measurements. Token generation speeds are realistic guides within ±20% depending on driver and backend kernels.',
      },
      {
        q: 'How does Cloudflare Workers delivery improve global speed?',
        a: 'Static assets and the lightweight catalog/calculation API run across Cloudflare’s global edge network with localized HTML metadata rewriting, minimizing TTFB for users worldwide.',
      },
    ],
    footerTagline: 'Open AI hardware sizing & VRAM reference for global developers.',
    footerCloudflareNote: 'Cloudflare Workers Edge-Ready · Multilingual SEO · Deterministic Math',
    configQuick: 'Quick Check',
    configAdvanced: 'Advanced',
    quickSubtitle: 'Pick GPU, model, quantization, and context window to check instantly if it can deploy.',
    quickStepGpu: '1. Graphics card / Device',
    quickStepModel: '2. Open-source model',
    quickStepQuant: '3. Quantization',
    quickStepContext: '4. Context window',
    deployVerdictTitle: 'Deployment Check',
    modelHubLookupToggle: 'Import from Hugging Face or ModelScope',
    modelHubPlaceholder: 'owner/model or paste Hugging Face / ModelScope URL',
    modelScopeLabel: 'ModelScope',
    huggingFaceLabel: 'Hugging Face',
    modelCapabilityLabel: 'Best for',
    openAdvancedHint: 'Need multi-chat concurrency, RAM spill, image/video, or cost math? Switch to Advanced.',
    navGuide: 'Math & FAQ',
    kindAll: 'All',
    kindLlm: 'LLM',
    kindEmbedding: 'Embedding',
    kindReranker: 'Reranker',
    advancedSettings: 'Advanced',
    browseCatalog: 'Browse full catalog',
    testInCalculator: 'Check deploy',
    exportCatalogJson: 'Export JSON',
    tabWorkload: 'Engine & Mode',
    tabImport: 'Import Model',
    tabCost: 'Cost',
    copiedToast: 'Copied to clipboard',
  },

  zh: {
    seoTitle: 'VRAM 显存计算器：我的 GPU 或 Mac 能运行这款大模型吗？',
    seoDescription:
      '选择您的显卡或 Mac 与开源 AI 模型，精准计算显存占用、KV 缓存、生成速度（tok/s）、内存溢出及本地与云端运行成本。',
    brandName: 'VRAM Studio',
    navCalculator: '显存计算器',
    navModels: '模型显存表',
    navMath: '计算原理',
    navFaq: '常见问题',
    breadcrumbHome: '首页',
    breadcrumbTool: 'VRAM 显存计算器',
    heroTitle: 'VRAM 显存计算器',
    heroSubtitle: '选择您的硬件和开源大模型，即刻查看所需显存、推理速度，以及显存不足时的最佳优化方案。',
    hardwareTitle: '硬件配置',
    searchHardware: '搜索显卡、Mac 或 AI 主机...',
    catAll: '全部',
    catDesktop: '桌面显卡',
    catLaptop: '笔记本',
    catWorkstation: '工作站',
    catDatacenter: '数据中心',
    catMac: 'Mac',
    catAibox: 'AI 盒子',
    catCustom: '自定义',
    colHardware: '硬件型号',
    colMemory: '显存 / 内存',
    colBandwidth: '显存带宽',
    usable: '可用',
    systemRam: '系统内存',
    runsIn: '推理框架',
    spillRam: '允许溢出到系统内存',
    spillRamHint: '当显存不足时，将部分模型层卸载至主机内存（仅限 Ollama / llama.cpp）',
    ramType: '内存规格',
    ramServer: '服务器多通道 (8+)',
    drivesMonitor: '该显卡同时连接显示器',
    drivesMonitorHint: '为桌面图形界面预留约 1.0 GB 显存',
    customName: '设备名称',
    customVram: '显存 / 统一内存 (GB)',
    customBandwidth: '显存带宽 (GB/s)',
    customTflops: 'FP16 算力 (TFLOPS)',
    customTdp: '功耗 TDP (W)',
    customUnified: '统一内存架构（默认 75% 可用）',
    modelTitle: '选择模型',
    searchModels: '搜索开源模型...',
    modelsFitSummary: '{fit} / {total} 个可直接装下 · 另有 {spill} 个可内存溢出运行',
    useChat: '对话',
    useCoding: '编程',
    useAgents: '智能体',
    useDocs: '长文档',
    filterAll: '全部',
    filterFits: '可运行',
    colModel: '模型名称',
    colSize: '参数量',
    colBestFit: '最佳精度',
    colContext: '上下文',
    colSpeed: '速度',
    topPick: '热门推荐',
    recommended: '推荐',
    legendFits: '流畅运行',
    legendTight: '显存偏紧',
    legendSpills: '内存溢出',
    legendTooBig: '超出容量',
    copyBtn: '复制',
    copiedBtn: '已复制',
    hfLookupToggle: '查询任意 Hugging Face 模型',
    hfLookupPlaceholder: '例如：Qwen/Qwen3-32B 或 deepseek-ai/DeepSeek-R1',
    hfLookupBtn: '获取配置',
    hfLookupLoading: '查询中...',
    hfLookupError: '无法读取远程 config.json，您可以在下方直接输入参数量估算。',
    hfCustomParams: '或手动输入自定义参数量（十亿 B）',
    hfCustomApply: '应用自定义模型',
    qualityTitle: '量化精度',
    contextTitle: '上下文窗口',
    autoContext: '自动：按剩余显存最大化',
    contextLength: '上下文长度',
    cachePrecision: 'KV 缓存精度',
    chatsAtOnce: '并发对话数',
    upToAt16k: '16K 下最多 {n} 并发',
    modeText: '文本大模型',
    modeImages: '图像生成',
    modeVideo: '视频生成',
    modeFinetune: '模型微调',
    precisionLabel: '权重精度',
    resolutionLabel: '输出分辨率',
    stepsLabel: '采样步数',
    batchSizeLabel: '批大小 (Batch)',
    durationLabel: '视频时长',
    offloadEncoderLabel: '将文本编码器卸载至系统内存',
    ftMethodLabel: '微调方式',
    ftOptimizerLabel: '优化器',
    ftLoraRankLabel: 'LoRA 秩 (r)',
    ftSeqLenLabel: '训练序列长度',
    ftGradCkptLabel: '梯度检查点（可节省约 75% 激活显存）',
    runningCostTitle: '运行成本估算',
    hoursPerDay: '每天使用时长',
    electricityLabel: '电价',
    perKwh: '每度电 (kWh)',
    hardwareMsrp: '硬件采购价',
    listPricePlaceholder: '输入价格 (USD)',
    powerAtHome: '本地电费',
    cloudLabel: '同级云端租赁',
    perMonth: '/月',
    breakEvenLabel: '对比云端预计回本周期',
    monthsUnit: '个月',
    gpuMemory: 'GPU 显存占用',
    contextLabel: '上下文',
    speedLabel: '生成速度',
    watchSpeed: '实测预览',
    firstReply: '首字延迟',
    renderTime: '预计耗时',
    trainableParams: '可训练参数',
    legendModel: '模型权重',
    legendContext: '上下文缓存',
    legendActivations: '激活显存',
    legendOverhead: '框架开销',
    legendOs: '系统预留',
    legendFree: '剩余显存',
    legendInRam: '内存溢出',
    suggestedChanges: '优化建议',
    sug_6bit_title: '升级至 6-bit 权重',
    sug_4bit_title: '升级至 4-bit 权重',
    sug_drop_4bit_title: '切换为 4-bit (Q4_K_M)',
    sug_kv8_title: '启用 8-bit KV 缓存',
    sug_multi_gpu_title: '扩展多卡并行',
    sug_use_6bit: '使用 6-bit',
    sug_use_4bit: '使用 4-bit',
    sug_use_kv8: '启用 8-bit KV',
    sug_add_gpu: '增加显卡',
    verdictComfortable: '流畅运行',
    verdictTight: '显存偏紧，注意长对话',
    verdictSpills: '需溢出至系统内存（较慢）',
    verdictWontFit: '显存与内存不足以加载',
    copyLink: '复制分享链接',
    linkCopied: '链接已复制',
    generateReport: '生成评估报告',
    howMathWorksLink: '查看显存计算公式',
    speedSimTitle: '实时 Token 输出速度模拟',
    speedSimSubtitle: '按 {speed} tok/s 真实节奏模拟，首字延迟 {ttft} 秒',
    speedSimRestart: '重新播放',
    speedSimClose: '关闭',
    speedSimPrompt: '提示词：简要说明 KV 缓存量化如何在长上下文推理中节省显存。',
    speedSimWaiting: '正在处理提示词 (Prefill)...',
    speedSimSampleText:
      '在自回归文本生成阶段，Transformer 每一层都会缓存历史 Token 的 Key 和 Value 张量，以避免重复计算。在 16-bit 精度下，128K 长上下文仅 KV 缓存就可能消耗超过 10 GB 显存。将 KV 缓存量化为 8-bit 几乎可将缓存占用减半，且对输出质量几乎无损，让同一张显卡能够支持更长的代码库分析或更高的并发数。',
    reportTitle: '硬件配置验证报告',
    reportSubtitle: '可复制 Markdown 文档用于团队评审，或导出结构化 JSON 用于部署配置。',
    reportCopyMd: '复制 Markdown',
    reportDownloadJson: '下载 JSON',
    mathTitle: '显存与速度是如何计算的',
    mathIntro: '所有估算均基于模型的真实架构参数（层数、KV 注意力头、激活参数）与硬件显存带宽及 FP16 算力确定性计算。',
    mathCard1Title: '1. 模型权重显存',
    mathCard1Formula: '权重显存 = 总参数量 × (平均位宽 / 8) × 1.03',
    mathCard1Desc: '4-bit (Q4_K_M) 含缩放因子平均约 4.85 bit/参数，换算约每 10 亿参数需要 0.6 GB 显存。',
    mathCard2Title: '2. 上下文 KV 缓存',
    mathCard2Formula: 'KV 显存 = 2 × 层数 × KV头数 × 头维度 × Token数 × 字节数 × 并发',
    mathCard2Desc: '分组查询注意力 (GQA) 与 DeepSeek 的多头潜在注意力 (MLA) 可大幅压缩长上下文显存占用。',
    mathCard3Title: '3. 文本生成速度 (tok/s)',
    mathCard3Formula: '生成速度 ≈ (显存带宽 × 效率) / 激活权重字节数',
    mathCard3Desc: '解码阶段受显存带宽限制。MoE 混合专家模型每个 Token 仅读取激活参数，因此同等体积下速度快数倍。',
    mathCard4Title: '4. 首字响应时间 (TTFT)',
    mathCard4Formula: '首字延迟 ≈ (2 × 激活参数 × 提示词长度) / 有效 FP16 算力',
    mathCard4Desc: '提示词预填充受算力限制。独立 NVIDIA 显卡的 FP16 算力远高于 Mac，处理长文档时响应更快。',
    tableTitle: '各主流开源模型显存需求一览',
    tableSubtitle: '包含 4-bit、8-bit、原版权重及 32K 上下文 KV 缓存大小。点击任意一行可直接载入计算器。',
    tableColParams: '参数规模',
    tableCol4bit: '4-bit (Q4_K_M)',
    tableCol8bit: '8-bit (Q8_0)',
    tableColNative: '原版发布精度',
    tableColKv32k: '32K KV 缓存',
    tableClickHint: '点击载入',
    vramTierHeading: '按显存预算筛选：',
    vramTierAll: '全部档位',
    faqTitle: '常见问题解答',
    faqs: [
      {
        q: '运行本地大模型大概需要多少显存？',
        a: '按 4-bit 量化粗略估算，每 10 亿参数约需 0.6 GB 显存，再加上上下文 KV 缓存。8B 模型适合 8 GB 显卡，27B–32B 推荐 24–32 GB，稠密 70B 约需 48 GB。',
      },
      {
        q: '应该选择哪种量化精度？',
        a: '4-bit (Q4_K_M) 是最实用的默认选择；若显存充裕可升级至 6-bit 或 8-bit。14B 以下小模型低于 4-bit 容易掉智，而 100B 以上大模型抗压缩能力更强。',
      },
      {
        q: '上下文窗口需要开多大？',
        a: '日常对话 8K 足够，长文档总结建议 32K，而代码库级编程助手和智能体通常需要 64K 到 128K。',
      },
      {
        q: '为什么 Mac 不能把全部统一内存都分配给 GPU？',
        a: 'macOS 默认仅允许 GPU 使用约 75% 的统一内存以保障系统稳定。可通过 sudo sysctl iogpu.wired_limit_mb=<MB> 临时调高上限（重启后恢复）。',
      },
      {
        q: '模型比显存大还能运行吗？',
        a: '可以，Ollama 和 llama.cpp 支持将多余层卸载到系统内存。稠密模型受限于内存带宽会明显变慢，而 MoE 稀疏模型依然保持不错的速度。',
      },
      {
        q: '双显卡能让显存和速度都翻倍吗？',
        a: '显存容量可以累加翻倍。但速度方面，默认按层切分（Ollama）因为显卡轮流计算几乎不提速；使用 vLLM 张量并行（TP）才能显著提升吞吐。',
      },
      {
        q: '为什么 Mac 开始回答前的等待时间比 NVIDIA 显卡长？',
        a: '吐字速度取决于内存带宽（Mac 很强），但读取长提示词（Prefill）取决于 FP16 绝对算力，独立显卡在此项上领先数倍。',
      },
      {
        q: 'Ollama、LM Studio 还是 vLLM？',
        a: '个人单机部署首选 Ollama 或 LM Studio，开箱即用且支持内存卸载；团队多人高并发服务则推荐 vLLM，支持 PagedAttention 与多卡并行。',
      },
      {
        q: '文生图与文生视频模型需要多少显存？',
        a: 'FLUX.1 dev 在 FP8 下约需 14–16 GB，使用 4/6-bit GGUF 可塞进 12 GB 显卡。14B 视频模型 FP8 约需 21–24 GB，蒸馏版如 LTX-2.5 生成速度大幅提升。',
      },
      {
        q: '计算器的结果准确度如何？',
        a: '显存占用通常与真实 llama.cpp / vLLM 实测误差在 1 GB 以内；速度预估受驱动与算子版本影响，误差约在 ±20% 范围，具有很高的硬件选型参考价值。',
      },
      {
        q: '如何通过 Cloudflare Workers 实现全球高速访问？',
        a: '项目内置完整的 wrangler.toml 与 Cloudflare Workers 边缘脚本，静态前端资源与轻量 API 直接运行在全球 300+ 边缘节点，并动态重写多语言 SEO 元数据。',
      },
    ],
    footerTagline: '面向全球开发者的开源 AI 硬件选型与显存计算平台。',
    footerCloudflareNote: '支持 Cloudflare Workers 边缘交付 · 多语言 SEO 优化 · 确定性算法',
    configQuick: '简洁配置',
    configAdvanced: '完整配置',
    quickSubtitle: '只需选择显卡、模型、量化精度与上下文窗口，立即判断是否可稳定部署。',
    quickStepGpu: '1. 选择显卡 / 设备',
    quickStepModel: '2. 选择开源模型',
    quickStepQuant: '3. 量化精度',
    quickStepContext: '4. 上下文窗口',
    deployVerdictTitle: '部署可行性评估',
    modelHubLookupToggle: '从 Hugging Face 或 ModelScope 魔搭导入模型',
    modelHubPlaceholder: '输入 owner/model，或直接粘贴 Hugging Face / ModelScope 链接',
    modelScopeLabel: 'ModelScope 魔搭',
    huggingFaceLabel: 'Hugging Face',
    modelCapabilityLabel: '适用场景',
    openAdvancedHint: '需要设置推理框架、内存溢出、多并发、生图/视频或电费对比？切换至完整配置。',
    navGuide: '原理与问答',
    kindAll: '全部',
    kindLlm: '对话大模型',
    kindEmbedding: '嵌入模型',
    kindReranker: '重排模型',
    advancedSettings: '高级设置',
    browseCatalog: '浏览完整模型库',
    testInCalculator: '测试部署',
    exportCatalogJson: '导出 JSON 目录',
    tabWorkload: '引擎与模式',
    tabImport: '导入模型',
    tabCost: '成本估算',
    copiedToast: '已复制到剪贴板',
  },

  ja: {
    seoTitle: 'VRAM計算機：このLLMは自分のGPUやMacで動く？',
    seoDescription:
      'GPUやApple Silicon MacとオープンソースAIモデルを選び、必要なVRAM、KVキャッシュ、生成速度（tok/s）、クラウドとのコスト比較を即座に計算します。',
    brandName: 'VRAM Studio',
    navCalculator: '計算機',
    navModels: 'モデル一覧',
    navMath: '計算方法',
    navFaq: 'よくある質問',
    breadcrumbHome: 'ホーム',
    breadcrumbTool: 'VRAM計算機',
    heroTitle: 'VRAM 計算機',
    heroSubtitle: 'ハードウェアとオープンモデルを選ぶだけで、必要メモリ・推論速度・容量不足時の最適な調整案を確認できます。',
    hardwareTitle: 'ハードウェア',
    searchHardware: 'GPU・Mac・AIボックスを検索...',
    catAll: 'すべて',
    catDesktop: 'デスクトップ',
    catLaptop: 'ノートPC',
    catWorkstation: 'ワークステーション',
    catDatacenter: 'データセンター',
    catMac: 'Mac',
    catAibox: 'AIボックス',
    catCustom: 'カスタム',
    colHardware: 'ハードウェア',
    colMemory: 'メモリ',
    colBandwidth: '帯域幅',
    usable: '利用可能',
    systemRam: 'システムRAM',
    runsIn: '推論エンジン',
    spillRam: 'システムRAMへオフロード',
    spillRamHint: 'VRAM不足時に一部レイヤーをRAMへ退避（Ollama / llama.cppのみ）',
    ramType: 'RAM規格',
    ramServer: 'サーバー (8ch以上)',
    drivesMonitor: 'モニター出力にも使用',
    drivesMonitorHint: 'デスクトップ描画用に約1.0 GBのVRAMを確保',
    customName: 'デバイス名',
    customVram: 'VRAM / メモリ (GB)',
    customBandwidth: '帯域幅 (GB/s)',
    customTflops: 'FP16演算性能 (TFLOPS)',
    customTdp: '消費電力 TDP (W)',
    customUnified: 'ユニファイドメモリ（75%上限）',
    modelTitle: 'モデル選択',
    searchModels: 'オープンモデルを検索...',
    modelsFitSummary: '{total}中{fit}モデルが動作可能 · さらに{spill}件はRAM併用で動作',
    useChat: 'チャット',
    useCoding: 'コーディング',
    useAgents: 'エージェント',
    useDocs: '長文読解',
    filterAll: 'すべて',
    filterFits: '動作可能',
    colModel: 'モデル',
    colSize: 'サイズ',
    colBestFit: '推奨量子化',
    colContext: 'コンテキスト',
    colSpeed: '速度',
    topPick: 'おすすめ',
    recommended: '推奨',
    legendFits: '快適',
    legendTight: 'ギリギリ',
    legendSpills: 'RAM併用',
    legendTooBig: '容量不足',
    copyBtn: 'コピー',
    copiedBtn: 'コピー済',
    hfLookupToggle: 'Hugging Faceモデルを直接検索',
    hfLookupPlaceholder: '例: Qwen/Qwen3-32B または google/gemma-3-27b-it',
    hfLookupBtn: '設定を取得',
    hfLookupLoading: '取得中...',
    hfLookupError: 'リモート設定を取得できませんでした。下でパラメータ数を入力できます。',
    hfCustomParams: 'またはカスタムパラメータ数（B）を入力',
    hfCustomApply: 'カスタムモデルを適用',
    qualityTitle: '量子化精度',
    contextTitle: 'コンテキスト長',
    autoContext: '自動：空きVRAMに最大化',
    contextLength: 'コンテキスト長',
    cachePrecision: 'KVキャッシュ精度',
    chatsAtOnce: '同時チャット数',
    upToAt16k: '16Kで最大 {n} 並列',
    modeText: 'テキスト',
    modeImages: '画像生成',
    modeVideo: '動画生成',
    modeFinetune: 'ファインチューニング',
    precisionLabel: '重み精度',
    resolutionLabel: '解像度',
    stepsLabel: 'ステップ数',
    batchSizeLabel: 'バッチサイズ',
    durationLabel: '動画長さ',
    offloadEncoderLabel: 'テキストエンコーダをCPU RAMへ退避',
    ftMethodLabel: '学習手法',
    ftOptimizerLabel: 'オプティマイザ',
    ftLoraRankLabel: 'LoRAランク (r)',
    ftSeqLenLabel: 'シーケンス長',
    ftGradCkptLabel: 'Gradient Checkpointing（アクティベーション約75%削減）',
    runningCostTitle: '運用コスト',
    hoursPerDay: '1日の稼働時間',
    electricityLabel: '電気料金',
    perKwh: 'kWhあたり',
    hardwareMsrp: 'ハードウェア価格',
    listPricePlaceholder: '参考価格 (USD)',
    powerAtHome: '自宅の電気代',
    cloudLabel: '同等のクラウドGPU',
    perMonth: '/月',
    breakEvenLabel: 'クラウド比の回収目安',
    monthsUnit: 'ヶ月',
    gpuMemory: 'GPUメモリ',
    contextLabel: 'コンテキスト',
    speedLabel: '生成速度',
    watchSpeed: '速度を見る',
    firstReply: '初回応答',
    renderTime: '生成時間',
    trainableParams: '学習パラメータ',
    legendModel: 'モデル',
    legendContext: 'コンテキスト',
    legendActivations: 'アクティベーション',
    legendOverhead: 'オーバーヘッド',
    legendOs: 'OS予約',
    legendFree: '空き',
    legendInRam: 'RAM退避',
    suggestedChanges: 'おすすめの調整',
    sug_6bit_title: '6-bit重みへアップグレード',
    sug_4bit_title: '4-bit重みへアップグレード',
    sug_drop_4bit_title: '4-bit (Q4_K_M) に変更',
    sug_kv8_title: '8-bit KVキャッシュを使用',
    sug_multi_gpu_title: 'マルチGPUへ拡張',
    sug_use_6bit: '6-bitを使う',
    sug_use_4bit: '4-bitを使う',
    sug_use_kv8: '8-bit KVを使う',
    sug_add_gpu: 'GPUを追加',
    verdictComfortable: '快適に動作します',
    verdictTight: 'ギリギリ収まります',
    verdictSpills: 'RAMへ溢れます（低速）',
    verdictWontFit: 'メモリに収まりません',
    copyLink: 'リンクをコピー',
    linkCopied: 'コピーしました',
    generateReport: 'レポート作成',
    howMathWorksLink: '計算ロジックを見る',
    speedSimTitle: 'トークン生成速度プレビュー',
    speedSimSubtitle: '{speed} tok/s・初回応答 {ttft}秒 のリアルタイム再現',
    speedSimRestart: '再生',
    speedSimClose: '閉じる',
    speedSimPrompt: 'プロンプト：KVキャッシュの量子化が長文推論のVRAMをどう節約するか説明してください。',
    speedSimWaiting: 'プロンプトを処理中...',
    speedSimSampleText:
      '自己回帰生成では、各Transformer層が過去のKeyとValueテンソルをキャッシュし再計算を防ぎます。16-bit精度では128Kコンテキストだけで10GB以上のVRAMを消費しますが、KVキャッシュを8-bitに量子化することで品質劣化をほぼゼロに抑えつつ容量を半減できます。',
    reportTitle: 'ハードウェア検証レポート',
    reportSubtitle: 'MarkdownコピーやJSONエクスポートですぐに共有・構成できます。',
    reportCopyMd: 'Markdownをコピー',
    reportDownloadJson: 'JSONをダウンロード',
    mathTitle: '計算の仕組み',
    mathIntro: '各モデルの公式構成（層数・KVヘッド・アクティブパラメータ）とハードウェア帯域幅から決定論的に算出します。',
    mathCard1Title: '1. モデル重み',
    mathCard1Formula: 'VRAM_weights = 総パラメータ × (BPW / 8) × 1.03',
    mathCard1Desc: '4-bit (Q4_K_M) は量子化スケールを含め平均約4.85 bit/重みとなり、1Bあたり約0.6 GBが目安です。',
    mathCard2Title: '2. KVキャッシュ',
    mathCard2Formula: 'VRAM_kv = 2 × 層数 × KVヘッド × ヘッド次元 × トークン × バイト × 並列',
    mathCard2Desc: 'GQAやDeepSeekのMLA圧縮により、トークンあたりのKVキャッシュ消費量が大きく抑えられます。',
    mathCard3Title: '3. 生成速度 (tok/s)',
    mathCard3Formula: '速度 ≈ (メモリ帯域 × 効率) / アクティブ重みバイト',
    mathCard3Desc: 'デコードは帯域律速です。MoEモデルはトークンごとに一部パラメータしか読まないため高速に動作します。',
    mathCard4Title: '4. 初回応答時間 (TTFT)',
    mathCard4Formula: 'TTFT ≈ (2 × アクティブパラメータ × 入力トークン) / 実効TFLOPS',
    mathCard4Desc: 'プロンプト読み込みは演算性能に依存するため、FP16 TFLOPSの高いNVIDIA GPUが有利です。',
    tableTitle: '主要オープンモデルの必要メモリ一覧',
    tableSubtitle: '各量子化レベルの重みと32KコンテキストのKVサイズ。行をクリックすると計算機に読み込みます。',
    tableColParams: 'パラメータ',
    tableCol4bit: '4-bit (Q4_K_M)',
    tableCol8bit: '8-bit (Q8_0)',
    tableColNative: '公式リリース',
    tableColKv32k: '32K KVキャッシュ',
    tableClickHint: 'クリックで読込',
    vramTierHeading: 'VRAM容量で絞り込み：',
    vramTierAll: 'すべて',
    faqTitle: 'よくある質問',
    faqs: [
      {
        q: 'LLMをローカルで動かすには何GBのVRAMが必要ですか？',
        a: '4-bit量子化で1Bパラメータあたり約0.6 GB＋コンテキスト分が目安です。8Bは8 GB、27B〜32Bは24〜32 GB、70Bは約48 GBが推奨されます。',
      },
      {
        q: 'どの量子化レベルを選ぶべきですか？',
        a: '基本は4-bit (Q4_K_M) が最適です。VRAMに余裕があれば6-bitや8-bitにすると回答品質が向上します。',
      },
      {
        q: 'コンテキスト長はどれくらい必要ですか？',
        a: '通常のチャットは8K、長文要約は32K、コーディングエージェントには64K〜128K以上が快適です。',
      },
      {
        q: 'なぜMacはユニファイドメモリの一部しかGPUに使えないのですか？',
        a: 'macOSは標準で約75%をGPU上限としています。sudo sysctl iogpu.wired_limit_mb=<MB> で一時的に引き上げ可能です。',
      },
      {
        q: 'GPUより大きいモデルも動かせますか？',
        a: 'Ollamaやllama.cppならシステムRAMに溢れさせて実行できます。密モデルは遅くなりますがMoEモデルは比較的実用的です。',
      },
      {
        q: 'GPUを2枚にするとメモリと速度は2倍になりますか？',
        a: 'メモリ容量は2倍になります。速度はvLLMのテンソル並列を使うと大きく伸びますが、Ollamaの層分割では限定的です。',
      },
      {
        q: 'Macは回答開始まで時間がかかるのはなぜ？',
        a: '生成速度はメモリ帯域（Macが得意）ですが、長文プロンプト処理はFP16計算力（NVIDIA GPUが得意）に左右されるためです。',
      },
      {
        q: 'Ollama、LM Studio、vLLMの使い分けは？',
        a: '個人のローカル利用にはOllamaやLM Studio、チームでの同時アクセスや本番運用にはvLLMが適しています。',
      },
      {
        q: '画像・動画生成モデルのVRAM目安は？',
        a: 'FLUX.1 devはFP8で約14〜16 GB、14B動画モデルはFP8で約21〜24 GBが必要です。',
      },
      {
        q: 'この計算機の精度はどの程度ですか？',
        a: 'VRAM使用量は実測と±1 GB程度、生成速度は±20%程度の実用的な目安になります。',
      },
      {
        q: 'Cloudflare Workersでの高速配信とは？',
        a: '静的アセットと軽量APIをCloudflareのエッジネットワーク上で実行し、多言語SEOメタデータをエッジ側で動的に最適化します。',
      },
    ],
    footerTagline: '世界中の開発者のためのオープンAIハードウェア＆VRAM計算ツール。',
    footerCloudflareNote: 'Cloudflare Workers エッジ対応 · 多言語SEO · 決定論的計算',
    configQuick: 'シンプル設定',
    configAdvanced: '詳細設定',
    quickSubtitle: 'GPU・モデル・量子化・コンテキスト長を選ぶだけで、デプロイ可否を即座に判定します。',
    quickStepGpu: '1. GPU / デバイス',
    quickStepModel: '2. オープンモデル',
    quickStepQuant: '3. 量子化精度',
    quickStepContext: '4. コンテキスト長',
    deployVerdictTitle: 'デプロイ可否判定',
    modelHubLookupToggle: 'Hugging Face または ModelScope からインポート',
    modelHubPlaceholder: 'owner/model または Hugging Face / ModelScope のURLを入力',
    modelScopeLabel: 'ModelScope',
    huggingFaceLabel: 'Hugging Face',
    modelCapabilityLabel: '得意な用途',
    openAdvancedHint: 'RAMオフロード・同時実行・画像/動画・電気代比較を使う場合は詳細設定へ。',
    navGuide: '計算式とFAQ',
    kindAll: 'すべて',
    kindLlm: 'LLM',
    kindEmbedding: '埋め込み',
    kindReranker: 'リランカー',
    advancedSettings: '詳細設定',
    browseCatalog: 'モデル一覧を見る',
    testInCalculator: '検証する',
    exportCatalogJson: 'JSON書き出し',
    tabWorkload: 'エンジン・モード',
    tabImport: 'モデル読込',
    tabCost: 'コスト',
    copiedToast: 'コピーしました',
  },

  es: {
    seoTitle: 'Calculadora de VRAM: ¿Cabe este LLM en mi GPU o Mac?',
    seoDescription:
      'Elige tu GPU o Mac y cualquier modelo abierto de IA para calcular memoria VRAM, caché KV, velocidad en tok/s, uso de RAM y costos locales frente a la nube.',
    brandName: 'VRAM Studio',
    navCalculator: 'Calculadora',
    navModels: 'Tabla de Modelos',
    navMath: 'Fórmulas',
    navFaq: 'Preguntas',
    breadcrumbHome: 'Inicio',
    breadcrumbTool: 'Calculadora de VRAM',
    heroTitle: 'Calculadora de VRAM',
    heroSubtitle:
      'Elige tu hardware y un modelo abierto para ver cuánta memoria necesita, a qué velocidad corre y qué ajustar si no cabe.',
    hardwareTitle: 'Hardware',
    searchHardware: 'Buscar GPUs, Macs o cajas IA...',
    catAll: 'Todo',
    catDesktop: 'Escritorio',
    catLaptop: 'Portátil',
    catWorkstation: 'Estación',
    catDatacenter: 'Centro datos',
    catMac: 'Mac',
    catAibox: 'Cajas IA',
    catCustom: 'Personalizado',
    colHardware: 'Hardware',
    colMemory: 'Memoria',
    colBandwidth: 'Ancho banda',
    usable: 'utilizable',
    systemRam: 'RAM del sistema',
    runsIn: 'Motor',
    spillRam: 'Desbordar a RAM del sistema',
    spillRamHint: 'Descarga capas sobrantes a la RAM (solo Ollama / llama.cpp)',
    ramType: 'Tipo de RAM',
    ramServer: 'Servidor, 8+ canales',
    drivesMonitor: 'La tarjeta también maneja monitores',
    drivesMonitorHint: 'Reserva ~1.0 GB de VRAM para el escritorio',
    customName: 'Nombre del equipo',
    customVram: 'VRAM / Memoria (GB)',
    customBandwidth: 'Ancho de banda (GB/s)',
    customTflops: 'Cómputo FP16 (TFLOPS)',
    customTdp: 'Consumo TDP (W)',
    customUnified: 'Memoria unificada (límite 75%)',
    modelTitle: 'Modelo',
    searchModels: 'Buscar modelos abiertos...',
    modelsFitSummary: '{fit} de {total} caben · {spill} más con RAM',
    useChat: 'Chat',
    useCoding: 'Código',
    useAgents: 'Agentes',
    useDocs: 'Documentos',
    filterAll: 'Todos',
    filterFits: 'Caben',
    colModel: 'Modelo',
    colSize: 'Tamaño',
    colBestFit: 'Mejor ajuste',
    colContext: 'Contexto',
    colSpeed: 'Velocidad',
    topPick: 'Destacado',
    recommended: 'Recomendado',
    legendFits: 'Cabe',
    legendTight: 'Justo',
    legendSpills: 'Usa RAM',
    legendTooBig: 'Muy grande',
    copyBtn: 'Copiar',
    copiedBtn: 'Copiado',
    hfLookupToggle: 'Buscar cualquier modelo de Hugging Face',
    hfLookupPlaceholder: 'ej. Qwen/Qwen3-32B o meta-llama/Llama-3.3-70B-Instruct',
    hfLookupBtn: 'Obtener config',
    hfLookupLoading: 'Buscando...',
    hfLookupError: 'No se pudo obtener la configuración remota. Ingresa parámetros abajo.',
    hfCustomParams: 'O estimar parámetros personalizados (Miles de millones)',
    hfCustomApply: 'Aplicar modelo',
    qualityTitle: 'Calidad (Cuantización)',
    contextTitle: 'Contexto',
    autoContext: 'Auto: máximo que quepa',
    contextLength: 'Longitud de contexto',
    cachePrecision: 'Precisión caché KV',
    chatsAtOnce: 'Chats simultáneos',
    upToAt16k: 'Hasta {n} en 16K',
    modeText: 'Texto',
    modeImages: 'Imágenes',
    modeVideo: 'Video',
    modeFinetune: 'Fine-tune',
    precisionLabel: 'Precisión de pesos',
    resolutionLabel: 'Resolución',
    stepsLabel: 'Pasos de difusión',
    batchSizeLabel: 'Tamaño de lote',
    durationLabel: 'Duración',
    offloadEncoderLabel: 'Descargar codificador de texto a RAM',
    ftMethodLabel: 'Método de entrenamiento',
    ftOptimizerLabel: 'Optimizador',
    ftLoraRankLabel: 'Rango LoRA (r)',
    ftSeqLenLabel: 'Longitud de secuencia',
    ftGradCkptLabel: 'Gradient checkpointing (ahorra ~75% activaciones)',
    runningCostTitle: 'Costo operativo',
    hoursPerDay: 'Horas al día',
    electricityLabel: 'Electricidad',
    perKwh: 'por kWh',
    hardwareMsrp: 'Precio hardware',
    listPricePlaceholder: 'precio lista',
    powerAtHome: 'Electricidad local',
    cloudLabel: 'En la nube',
    perMonth: '/mes',
    breakEvenLabel: 'Amortización vs. nube',
    monthsUnit: 'meses',
    gpuMemory: 'Memoria GPU',
    contextLabel: 'Contexto',
    speedLabel: 'Velocidad',
    watchSpeed: 'Ver',
    firstReply: 'Primera respuesta',
    renderTime: 'Tiempo estimado',
    trainableParams: 'Parám. entrenables',
    legendModel: 'Modelo',
    legendContext: 'Contexto',
    legendActivations: 'Activaciones',
    legendOverhead: 'Overhead',
    legendOs: 'SO',
    legendFree: 'Libre',
    legendInRam: 'En RAM',
    suggestedChanges: 'Cambios sugeridos',
    sug_6bit_title: 'Pesos en 6-bit',
    sug_4bit_title: 'Pesos en 4-bit',
    sug_drop_4bit_title: 'Cambiar a 4-bit (Q4_K_M)',
    sug_kv8_title: 'Caché KV de 8-bit',
    sug_multi_gpu_title: 'Escalar a multi-GPU',
    sug_use_6bit: 'Usar 6-bit',
    sug_use_4bit: 'Usar 4-bit',
    sug_use_kv8: 'Usar KV 8-bit',
    sug_add_gpu: 'Añadir GPU',
    verdictComfortable: 'Corre con holgura',
    verdictTight: 'Ajustado — vigila chats largos',
    verdictSpills: 'Corre usando RAM (más lento)',
    verdictWontFit: 'No cabe en memoria',
    copyLink: 'Copiar enlace',
    linkCopied: 'Enlace copiado',
    generateReport: 'Generar informe',
    howMathWorksLink: 'Cómo funciona el cálculo',
    speedSimTitle: 'Vista previa de velocidad',
    speedSimSubtitle: 'Simulación real a {speed} tok/s con {ttft}s de latencia inicial',
    speedSimRestart: 'Repetir',
    speedSimClose: 'Cerrar',
    speedSimPrompt: 'Prompt: Explica cómo la cuantización de caché KV ahorra memoria GPU.',
    speedSimWaiting: 'Procesando prompt...',
    speedSimSampleText:
      'Durante la generación autorregresiva, cada capa guarda tensores Key y Value para no recalcular tokens anteriores. En 16-bit, un contexto de 128K puede superar 10 GB de VRAM; cuantizar la caché KV a 8-bit reduce casi a la mitad el consumo manteniendo la precisión.',
    reportTitle: 'Informe de validación de hardware',
    reportSubtitle: 'Copia Markdown o descarga JSON estructurado para tu despliegue.',
    reportCopyMd: 'Copiar Markdown',
    reportDownloadJson: 'Descargar JSON',
    mathTitle: 'Cómo funciona el cálculo',
    mathIntro: 'Cada estimación se calcula de forma determinista con la arquitectura del modelo y el ancho de banda real.',
    mathCard1Title: '1. Pesos del modelo',
    mathCard1Formula: 'VRAM_pesos = Parámetros × (BPW / 8) × 1.03',
    mathCard1Desc: '4-bit Q4_K_M promedia ~4.85 bits por peso, unos 0.6 GB por cada mil millones de parámetros.',
    mathCard2Title: '2. Caché KV de contexto',
    mathCard2Formula: 'VRAM_kv = 2 × Capas × CabezasKV × Dim × Tokens × Bytes × Usuarios',
    mathCard2Desc: 'GQA y la compresión MLA de DeepSeek reducen drásticamente la memoria KV en ventanas largas.',
    mathCard3Title: '3. Velocidad (tok/s)',
    mathCard3Formula: 'Velocidad ≈ (AnchoBanda × Eficiencia) / BytesActivos',
    mathCard3Desc: 'Los modelos MoE solo leen parámetros activos por token, logrando velocidades mucho mayores.',
    mathCard4Title: '4. Primera respuesta (TTFT)',
    mathCard4Formula: 'TTFT ≈ (2 × ParámActivos × TokensPrompt) / TFLOPS_Efectivos',
    mathCard4Desc: 'El procesamiento de prompts depende del cómputo FP16, donde las GPUs dedicadas destacan.',
    tableTitle: 'Cuánta memoria necesita cada modelo',
    tableSubtitle: 'Pesos en cada precisión más 32K tokens de caché KV. Haz clic en una fila para cargarla.',
    tableColParams: 'Parámetros',
    tableCol4bit: '4-bit (Q4_K_M)',
    tableCol8bit: '8-bit (Q8_0)',
    tableColNative: 'Lanzamiento nativo',
    tableColKv32k: 'Caché KV 32K',
    tableClickHint: 'Cargar',
    vramTierHeading: 'Filtrar por VRAM:',
    vramTierAll: 'Todos',
    faqTitle: 'Preguntas frecuentes',
    faqs: [
      {
        q: '¿Cuánta VRAM necesito para ejecutar un LLM?',
        a: 'Calcula ~0.6 GB por cada mil millones de parámetros en 4-bit más contexto. Un 8B cabe en 8 GB, 27B–32B piden 24–32 GB y un 70B denso necesita ~48 GB.',
      },
      {
        q: '¿Qué cuantización conviene usar?',
        a: '4-bit (Q4_K_M) ofrece el mejor equilibrio entre calidad y memoria; sube a 6-bit u 8-bit si tienes VRAM libre.',
      },
      {
        q: '¿Cuánto contexto necesito?',
        a: '8K basta para chat normal, 32K para documentos extensos y 64K–128K para agentes de programación.',
      },
      {
        q: '¿Por qué mi Mac solo usa parte de su memoria?',
        a: 'macOS limita la memoria GPU a ~75% por defecto. Puedes elevarlo temporalmente con sudo sysctl iogpu.wired_limit_mb=<MB>.',
      },
      {
        q: '¿Puedo ejecutar un modelo mayor que mi GPU?',
        a: 'Sí, descargando capas a RAM en Ollama/llama.cpp. Los modelos densos se ralentizan mucho; los MoE aguantan mejor.',
      },
      {
        q: '¿Dos GPUs duplican memoria y velocidad?',
        a: 'Duplican la memoria total. En velocidad, vLLM con paralelismo de tensor escala muy bien, mientras la división por capas apenas acelera.',
      },
      {
        q: '¿Por qué un Mac tarda más en empezar a responder?',
        a: 'Generar tokens depende del ancho de banda, pero leer el prompt depende de TFLOPS FP16, donde las GPUs NVIDIA son varias veces más rápidas.',
      },
      {
        q: '¿Ollama, LM Studio o vLLM?',
        a: 'Ollama o LM Studio para uso personal local; vLLM para equipos con múltiples solicitudes concurrentes.',
      },
      {
        q: '¿Cuánta VRAM requieren modelos de imagen y video?',
        a: 'FLUX.1 dev pide ~14–16 GB en FP8; los modelos de video 14B requieren ~21–24 GB en FP8.',
      },
      {
        q: '¿Qué tan precisos son los cálculos?',
        a: 'La memoria suele acertar dentro de ±1 GB y la velocidad es una guía realista con ±20% de margen.',
      },
      {
        q: '¿Cómo acelera Cloudflare Workers el sitio?',
        a: 'Entrega estáticos y la API ligera desde el borde global de Cloudflare reescribiendo metadatos SEO por idioma.',
      },
    ],
    footerTagline: 'Calculadora abierta de VRAM y dimensionamiento de hardware IA.',
    footerCloudflareNote: 'Listo para Cloudflare Workers · SEO Multilingüe · Cálculo Determinista',
    configQuick: 'Modo Rápido',
    configAdvanced: 'Avanzado',
    quickSubtitle: 'Elige GPU, modelo, cuantización y contexto para saber al instante si puedes desplegarlo.',
    quickStepGpu: '1. GPU / Dispositivo',
    quickStepModel: '2. Modelo abierto',
    quickStepQuant: '3. Cuantización',
    quickStepContext: '4. Ventana de contexto',
    deployVerdictTitle: 'Evaluación de despliegue',
    modelHubLookupToggle: 'Importar desde Hugging Face o ModelScope',
    modelHubPlaceholder: 'owner/model o pega una URL de Hugging Face / ModelScope',
    modelScopeLabel: 'ModelScope',
    huggingFaceLabel: 'Hugging Face',
    modelCapabilityLabel: 'Ideal para',
    openAdvancedHint: '¿Necesitas desbordamiento a RAM, concurrencia, imagen/video o costos? Usa el modo Avanzado.',
    navGuide: 'Guía y FAQ',
    kindAll: 'Todos',
    kindLlm: 'LLM',
    kindEmbedding: 'Embedding',
    kindReranker: 'Reranker',
    advancedSettings: 'Avanzado',
    browseCatalog: 'Ver catálogo completo',
    testInCalculator: 'Probar',
    exportCatalogJson: 'Exportar JSON',
    tabWorkload: 'Motor y Modo',
    tabImport: 'Importar',
    tabCost: 'Costo',
    copiedToast: 'Copiado al portapapeles',
  },

  de: {
    seoTitle: 'VRAM-Rechner: Läuft dieses LLM auf meiner GPU oder meinem Mac?',
    seoDescription:
      'Wähle deine GPU oder deinen Mac und ein Open-Source-KI-Modell für genaue VRAM-Berechnung, KV-Cache, Token/s-Geschwindigkeit und Cloud-Kostenvergleich.',
    brandName: 'VRAM Studio',
    navCalculator: 'Rechner',
    navModels: 'Modelltabelle',
    navMath: 'Berechnung',
    navFaq: 'FAQ',
    breadcrumbHome: 'Start',
    breadcrumbTool: 'VRAM-Rechner',
    heroTitle: 'VRAM-Rechner',
    heroSubtitle:
      'Wähle Hardware und ein offenes KI-Modell, um Speicherbedarf, Geschwindigkeit und passende Optimierungen sofort zu prüfen.',
    hardwareTitle: 'Hardware',
    searchHardware: 'GPUs, Macs oder AI-Boxen suchen...',
    catAll: 'Alle',
    catDesktop: 'Desktop',
    catLaptop: 'Laptop',
    catWorkstation: 'Workstation',
    catDatacenter: 'Rechenzentrum',
    catMac: 'Mac',
    catAibox: 'AI-Boxen',
    catCustom: 'Eigene',
    colHardware: 'Hardware',
    colMemory: 'Speicher',
    colBandwidth: 'Bandbreite',
    usable: 'nutzbar',
    systemRam: 'System-RAM',
    runsIn: 'Laufzeit',
    spillRam: 'In System-RAM auslagern',
    spillRamHint: 'Lagert überschüssige Layer in den RAM aus (nur Ollama / llama.cpp)',
    ramType: 'RAM-Typ',
    ramServer: 'Server, 8+ Kanäle',
    drivesMonitor: 'GPU betreibt auch Monitore',
    drivesMonitorHint: 'Reserviert ~1,0 GB VRAM für die Desktop-Ausgabe',
    customName: 'Gerätename',
    customVram: 'VRAM / Speicher (GB)',
    customBandwidth: 'Bandbreite (GB/s)',
    customTflops: 'FP16-Leistung (TFLOPS)',
    customTdp: 'Leistungsaufnahme TDP (W)',
    customUnified: 'Unified Memory (75 % GPU-Limit)',
    modelTitle: 'Modell',
    searchModels: 'Offene Modelle durchsuchen...',
    modelsFitSummary: '{fit} von {total} passen · {spill} weitere mit RAM-Offload',
    useChat: 'Chat',
    useCoding: 'Coding',
    useAgents: 'Agenten',
    useDocs: 'Dokumente',
    filterAll: 'Alle',
    filterFits: 'Passt',
    colModel: 'Modell',
    colSize: 'Größe',
    colBestFit: 'Beste Stufe',
    colContext: 'Kontext',
    colSpeed: 'Tempo',
    topPick: 'Top-Tipp',
    recommended: 'Empfohlen',
    legendFits: 'Passt',
    legendTight: 'Knapp',
    legendSpills: 'RAM-Spill',
    legendTooBig: 'Zu groß',
    copyBtn: 'Kopieren',
    copiedBtn: 'Kopiert',
    hfLookupToggle: 'Beliebiges Hugging-Face-Modell abrufen',
    hfLookupPlaceholder: 'z. B. Qwen/Qwen3-32B oder meta-llama/Llama-3.3-70B-Instruct',
    hfLookupBtn: 'Config laden',
    hfLookupLoading: 'Lade...',
    hfLookupError: 'Remote-Config nicht erreichbar. Du kannst unten eigene Parameter angeben.',
    hfCustomParams: 'Oder eigene Parameterzahl (Milliarden B)',
    hfCustomApply: 'Modell übernehmen',
    qualityTitle: 'Qualität (Quantisierung)',
    contextTitle: 'Kontext',
    autoContext: 'Auto: maximal passend',
    contextLength: 'Kontextlänge',
    cachePrecision: 'KV-Cache-Präzision',
    chatsAtOnce: 'Gleichzeitige Chats',
    upToAt16k: 'Bis zu {n} bei 16K',
    modeText: 'Text',
    modeImages: 'Bilder',
    modeVideo: 'Video',
    modeFinetune: 'Fine-Tuning',
    precisionLabel: 'Gewichts-Präzision',
    resolutionLabel: 'Auflösung',
    stepsLabel: 'Diffusionsschritte',
    batchSizeLabel: 'Batch-Größe',
    durationLabel: 'Clip-Dauer',
    offloadEncoderLabel: 'Text-Encoder in System-RAM auslagern',
    ftMethodLabel: 'Trainingsmethode',
    ftOptimizerLabel: 'Optimizer',
    ftLoraRankLabel: 'LoRA-Rang (r)',
    ftSeqLenLabel: 'Sequenzlänge',
    ftGradCkptLabel: 'Gradient Checkpointing (spart ~75 % Aktivierungen)',
    runningCostTitle: 'Betriebskosten',
    hoursPerDay: 'Stunden pro Tag',
    electricityLabel: 'Strompreis',
    perKwh: 'pro kWh',
    hardwareMsrp: 'Hardware-Preis',
    listPricePlaceholder: 'Listenpreis',
    powerAtHome: 'Stromkosten lokal',
    cloudLabel: 'Cloud-Vergleich',
    perMonth: '/Mon.',
    breakEvenLabel: 'Amortisation ggü. Cloud',
    monthsUnit: 'Mon.',
    gpuMemory: 'GPU-Speicher',
    contextLabel: 'Kontext',
    speedLabel: 'Tempo',
    watchSpeed: 'Ansehen',
    firstReply: 'Erste Antwort',
    renderTime: 'Renderzeit',
    trainableParams: 'Trainierbare Param.',
    legendModel: 'Modell',
    legendContext: 'Kontext',
    legendActivations: 'Aktivierungen',
    legendOverhead: 'Overhead',
    legendOs: 'OS',
    legendFree: 'Frei',
    legendInRam: 'Im RAM',
    suggestedChanges: 'Vorschläge',
    sug_6bit_title: '6-Bit-Gewichte',
    sug_4bit_title: '4-Bit-Gewichte',
    sug_drop_4bit_title: 'Auf 4-Bit (Q4_K_M) wechseln',
    sug_kv8_title: '8-Bit KV-Cache',
    sug_multi_gpu_title: 'Auf Multi-GPU skalieren',
    sug_use_6bit: '6-Bit nutzen',
    sug_use_4bit: '4-Bit nutzen',
    sug_use_kv8: '8-Bit KV nutzen',
    sug_add_gpu: 'GPU hinzufügen',
    verdictComfortable: 'Läuft flüssig',
    verdictTight: 'Knapp — lange Chats beachten',
    verdictSpills: 'Läuft mit RAM-Auslagerung',
    verdictWontFit: 'Passt nicht in den Speicher',
    copyLink: 'Link kopieren',
    linkCopied: 'Link kopiert',
    generateReport: 'Bericht erstellen',
    howMathWorksLink: 'Wie die Berechnung funktioniert',
    speedSimTitle: 'Live-Geschwindigkeitsvorschau',
    speedSimSubtitle: 'Echtzeitsimulation mit {speed} tok/s und {ttft}s Startverzögerung',
    speedSimRestart: 'Neu starten',
    speedSimClose: 'Schließen',
    speedSimPrompt: 'Prompt: Erkläre, wie KV-Cache-Quantisierung bei langem Kontext VRAM spart.',
    speedSimWaiting: 'Verarbeite Prompt...',
    speedSimSampleText:
      'Bei der autoregressiven Generierung speichert jede Transformer-Schicht frühere Key- und Value-Tensoren. Bei 16-Bit verbraucht ein 128K-Kontext schnell über 10 GB VRAM; 8-Bit KV-Quantisierung halbiert diesen Bedarf bei nahezu identischer Qualität.',
    reportTitle: 'Hardware-Validierungsbericht',
    reportSubtitle: 'Als Markdown kopieren oder als JSON für Deployments exportieren.',
    reportCopyMd: 'Markdown kopieren',
    reportDownloadJson: 'JSON herunterladen',
    mathTitle: 'Wie die Berechnung funktioniert',
    mathIntro: 'Alle Werte basieren deterministisch auf Modellarchitektur-Konfigurationen und realen Speicherbandbreiten.',
    mathCard1Title: '1. Modellgewichte',
    mathCard1Formula: 'VRAM_Gewichte = Parameter × (BPW / 8) × 1,03',
    mathCard1Desc: '4-Bit Q4_K_M benötigt im Schnitt ~4,85 Bit pro Gewicht (~0,6 GB pro Milliarde Parameter).',
    mathCard2Title: '2. Kontext KV-Cache',
    mathCard2Formula: 'VRAM_KV = 2 × Layer × KV_Heads × Dim × Tokens × Bytes × Nutzer',
    mathCard2Desc: 'GQA und DeepSeek MLA reduzieren den KV-Speicher pro Token erheblich.',
    mathCard3Title: '3. Generierungsgeschwindigkeit',
    mathCard3Formula: 'Tempo ≈ (Bandbreite × Effizienz) / AktiveGewichtsBytes',
    mathCard3Desc: 'MoE-Modelle lesen nur aktive Parameter pro Token und laufen daher deutlich schneller.',
    mathCard4Title: '4. Erste Antwort (TTFT)',
    mathCard4Formula: 'TTFT ≈ (2 × AktiveParam × PromptTokens) / Effektive_TFLOPS',
    mathCard4Desc: 'Prompt-Prefill ist rechenlimitiert — dedizierte NVIDIA-GPUs sind hier klar im Vorteil.',
    tableTitle: 'Speicherbedarf offener Modelle',
    tableSubtitle: 'Gewichte je Quantisierung plus 32K KV-Kontext. Zeile anklicken zum Laden.',
    tableColParams: 'Parameter',
    tableCol4bit: '4-Bit (Q4_K_M)',
    tableCol8bit: '8-Bit (Q8_0)',
    tableColNative: 'Natives Release',
    tableColKv32k: '32K KV-Cache',
    tableClickHint: 'Laden',
    vramTierHeading: 'Nach VRAM filtern:',
    vramTierAll: 'Alle',
    faqTitle: 'Häufige Fragen',
    faqs: [
      {
        q: 'Wie viel VRAM brauche ich für ein LLM?',
        a: 'Rechne mit ~0,6 GB pro Milliarde Parameter in 4-Bit plus Kontext. 8B passt auf 8 GB, 27B–32B brauchen 24–32 GB, 70B rund 48 GB.',
      },
      {
        q: 'Welche Quantisierung soll ich wählen?',
        a: '4-Bit (Q4_K_M) ist der Standard-Sweetspot. Bei freiem VRAM lohnen sich 6-Bit oder 8-Bit.',
      },
      {
        q: 'Wie viel Kontext brauche ich?',
        a: '8K für normalen Chat, 32K für lange Texte und 64K–128K für Coding-Agenten.',
      },
      {
        q: 'Warum nutzt mein Mac nicht den gesamten RAM?',
        a: 'macOS begrenzt GPU-Speicher standardmäßig auf ~75 %. Mit sudo sysctl iogpu.wired_limit_mb=<MB> lässt sich das Limit temporär erhöhen.',
      },
      {
        q: 'Kann ein Modell größer als meine GPU sein?',
        a: 'Ja, über RAM-Offloading in Ollama/llama.cpp. Dichte Modelle werden deutlich langsamer, MoE-Modelle bleiben brauchbar.',
      },
      {
        q: 'Verdoppeln zwei GPUs Speicher und Geschwindigkeit?',
        a: 'Speicher ja. Bei der Geschwindigkeit skaliert vLLM Tensor Parallel deutlich besser als Layer-Split.',
      },
      {
        q: 'Warum wartet ein Mac bei langen Prompts länger?',
        a: 'Token-Ausgabe nutzt Bandbreite, Prompt-Verarbeitung hingegen FP16-Rechenleistung, bei der NVIDIA-GPUs deutlich schneller sind.',
      },
      {
        q: 'Ollama, LM Studio oder vLLM?',
        a: 'Ollama/LM Studio für Einzelpersonen lokal; vLLM für Teams mit parallelen Chats.',
      },
      {
        q: 'Wie viel VRAM brauchen Bild- und Videomodelle?',
        a: 'FLUX.1 dev braucht ~14–16 GB in FP8, 14B-Videomodelle rund 21–24 GB.',
      },
      {
        q: 'Wie genau sind die Werte?',
        a: 'Der Speicher liegt meist innerhalb von ±1 GB, die Geschwindigkeit dient als Richtwert (±20 %).',
      },
      {
        q: 'Wie hilft Cloudflare Workers bei der globalen Auslieferung?',
        a: 'Statische Assets und API-Endpunkte laufen weltweit am Edge inklusive lokalisiertem SEO-Metadata-Rewriting.',
      },
    ],
    footerTagline: 'Offener VRAM- & KI-Hardware-Rechner für Entwickler weltweit.',
    footerCloudflareNote: 'Cloudflare Workers Edge-Ready · Mehrsprachiges SEO · Deterministische Berechnung',
    configQuick: 'Schnellcheck',
    configAdvanced: 'Erweitert',
    quickSubtitle: 'GPU, Modell, Quantisierung und Kontext wählen, um sofort die Deploybarkeit zu prüfen.',
    quickStepGpu: '1. Grafikkarte / Gerät',
    quickStepModel: '2. Open-Source-Modell',
    quickStepQuant: '3. Quantisierung',
    quickStepContext: '4. Kontextfenster',
    deployVerdictTitle: 'Deployment-Prüfung',
    modelHubLookupToggle: 'Von Hugging Face oder ModelScope importieren',
    modelHubPlaceholder: 'owner/model oder Hugging Face / ModelScope URL einfügen',
    modelScopeLabel: 'ModelScope',
    huggingFaceLabel: 'Hugging Face',
    modelCapabilityLabel: 'Ideal für',
    openAdvancedHint: 'RAM-Offloading, parallele Chats, Bild/Video oder Stromkosten? Auf Erweitert wechseln.',
    navGuide: 'Formeln & FAQ',
    kindAll: 'Alle',
    kindLlm: 'LLM',
    kindEmbedding: 'Embedding',
    kindReranker: 'Reranker',
    advancedSettings: 'Erweitert',
    browseCatalog: 'Alle Modelle ansehen',
    testInCalculator: 'Prüfen',
    exportCatalogJson: 'JSON exportieren',
    tabWorkload: 'Engine & Modus',
    tabImport: 'Importieren',
    tabCost: 'Kosten',
    copiedToast: 'In die Zwischenablage kopiert',
  },

  fr: {
    seoTitle: 'Calculateur VRAM : Ce LLM tourne-t-il sur mon GPU ou Mac ?',
    seoDescription:
      'Choisissez votre GPU ou Mac et un modèle IA ouvert pour estimer la VRAM, le cache KV, la vitesse (tok/s), le débordement RAM et le coût local vs cloud.',
    brandName: 'VRAM Studio',
    navCalculator: 'Calculateur',
    navModels: 'Tableau Modèles',
    navMath: 'Formules',
    navFaq: 'FAQ',
    breadcrumbHome: 'Accueil',
    breadcrumbTool: 'Calculateur VRAM',
    heroTitle: 'Calculateur VRAM',
    heroSubtitle:
      'Choisissez votre matériel et un modèle ouvert pour voir la mémoire requise, la vitesse estimée et les réglages à ajuster.',
    hardwareTitle: 'Matériel',
    searchHardware: 'Rechercher GPU, Mac ou boîtier IA...',
    catAll: 'Tout',
    catDesktop: 'Bureau',
    catLaptop: 'Portable',
    catWorkstation: 'Station',
    catDatacenter: 'Datacenter',
    catMac: 'Mac',
    catAibox: 'Boîtiers IA',
    catCustom: 'Personnalisé',
    colHardware: 'Matériel',
    colMemory: 'Mémoire',
    colBandwidth: 'Bande passante',
    usable: 'utilisable',
    systemRam: 'RAM système',
    runsIn: 'Moteur',
    spillRam: 'Déborder vers la RAM système',
    spillRamHint: 'Décharge les couches excédentaires en RAM (Ollama / llama.cpp)',
    ramType: 'Type de RAM',
    ramServer: 'Serveur, 8+ canaux',
    drivesMonitor: 'La carte pilote aussi mes écrans',
    drivesMonitorHint: 'Réserve ~1,0 Go de VRAM pour l’affichage système',
    customName: 'Nom de l’appareil',
    customVram: 'VRAM / Mémoire (Go)',
    customBandwidth: 'Bande passante (Go/s)',
    customTflops: 'Calcul FP16 (TFLOPS)',
    customTdp: 'Consommation TDP (W)',
    customUnified: 'Mémoire unifiée (limite 75 %)',
    modelTitle: 'Modèle',
    searchModels: 'Rechercher un modèle ouvert...',
    modelsFitSummary: '{fit} sur {total} tiennent · {spill} de plus avec RAM',
    useChat: 'Chat',
    useCoding: 'Code',
    useAgents: 'Agents',
    useDocs: 'Docs',
    filterAll: 'Tous',
    filterFits: 'Compatible',
    colModel: 'Modèle',
    colSize: 'Taille',
    colBestFit: 'Meilleur choix',
    colContext: 'Contexte',
    colSpeed: 'Vitesse',
    topPick: 'Recommandé',
    recommended: 'Recommandé',
    legendFits: 'OK',
    legendTight: 'Juste',
    legendSpills: 'RAM',
    legendTooBig: 'Trop grand',
    copyBtn: 'Copier',
    copiedBtn: 'Copié',
    hfLookupToggle: 'Rechercher un modèle Hugging Face',
    hfLookupPlaceholder: 'ex. Qwen/Qwen3-32B ou meta-llama/Llama-3.3-70B-Instruct',
    hfLookupBtn: 'Charger config',
    hfLookupLoading: 'Chargement...',
    hfLookupError: 'Impossible de charger la config distante. Saisissez les paramètres ci-dessous.',
    hfCustomParams: 'Ou saisir les paramètres personnalisés (Milliards)',
    hfCustomApply: 'Appliquer ce modèle',
    qualityTitle: 'Qualité (Quantification)',
    contextTitle: 'Contexte',
    autoContext: 'Auto : maximum disponible',
    contextLength: 'Longueur de contexte',
    cachePrecision: 'Précision cache KV',
    chatsAtOnce: 'Chats simultanés',
    upToAt16k: 'Jusqu’à {n} en 16K',
    modeText: 'Texte',
    modeImages: 'Images',
    modeVideo: 'Vidéo',
    modeFinetune: 'Fine-tuning',
    precisionLabel: 'Précision des poids',
    resolutionLabel: 'Résolution',
    stepsLabel: 'Étapes de diffusion',
    batchSizeLabel: 'Taille de lot',
    durationLabel: 'Durée du clip',
    offloadEncoderLabel: 'Décharger l’encodeur texte en RAM',
    ftMethodLabel: 'Méthode d’entraînement',
    ftOptimizerLabel: 'Optimiseur',
    ftLoraRankLabel: 'Rang LoRA (r)',
    ftSeqLenLabel: 'Longueur de séquence',
    ftGradCkptLabel: 'Gradient checkpointing (~75 % d’activations économisées)',
    runningCostTitle: 'Coût d’utilisation',
    hoursPerDay: 'Heures par jour',
    electricityLabel: 'Électricité',
    perKwh: 'par kWh',
    hardwareMsrp: 'Prix matériel',
    listPricePlaceholder: 'prix public',
    powerAtHome: 'Électricité locale',
    cloudLabel: 'Cloud équivalent',
    perMonth: '/mois',
    breakEvenLabel: 'Rentabilité vs cloud',
    monthsUnit: 'mois',
    gpuMemory: 'Mémoire GPU',
    contextLabel: 'Contexte',
    speedLabel: 'Vitesse',
    watchSpeed: 'Voir',
    firstReply: 'Première réponse',
    renderTime: 'Temps estimé',
    trainableParams: 'Param. entraînables',
    legendModel: 'Modèle',
    legendContext: 'Contexte',
    legendActivations: 'Activations',
    legendOverhead: 'Overhead',
    legendOs: 'OS',
    legendFree: 'Libre',
    legendInRam: 'En RAM',
    suggestedChanges: 'Ajustements suggérés',
    sug_6bit_title: 'Poids en 6-bit',
    sug_4bit_title: 'Poids en 4-bit',
    sug_drop_4bit_title: 'Passer en 4-bit (Q4_K_M)',
    sug_kv8_title: 'Cache KV 8-bit',
    sug_multi_gpu_title: 'Passer en multi-GPU',
    sug_use_6bit: 'Utiliser 6-bit',
    sug_use_4bit: 'Utiliser 4-bit',
    sug_use_kv8: 'Utiliser KV 8-bit',
    sug_add_gpu: 'Ajouter GPU',
    verdictComfortable: 'Tourne confortablement',
    verdictTight: 'Juste — surveillez le contexte',
    verdictSpills: 'Déborde en RAM (plus lent)',
    verdictWontFit: 'Ne tient pas en mémoire',
    copyLink: 'Copier le lien',
    linkCopied: 'Lien copié',
    generateReport: 'Générer rapport',
    howMathWorksLink: 'Comprendre le calcul',
    speedSimTitle: 'Aperçu de la vitesse en direct',
    speedSimSubtitle: 'Simulation temps réel à {speed} tok/s (délai initial {ttft}s)',
    speedSimRestart: 'Rejouer',
    speedSimClose: 'Fermer',
    speedSimPrompt: 'Prompt : Expliquez comment la quantification du cache KV économise la VRAM.',
    speedSimWaiting: 'Traitement du prompt...',
    speedSimSampleText:
      'Pendant la génération autorégressive, chaque couche met en cache les tenseurs Key et Value. En 16-bit, un contexte 128K dépasse 10 Go de VRAM ; passer le cache KV en 8-bit divise presque cet espace par deux sans perte notable de qualité.',
    reportTitle: 'Rapport de validation matériel',
    reportSubtitle: 'Copiez en Markdown ou téléchargez le JSON structuré.',
    reportCopyMd: 'Copier Markdown',
    reportDownloadJson: 'Télécharger JSON',
    mathTitle: 'Comment fonctionne le calcul',
    mathIntro: 'Chaque estimation repose de façon déterministe sur l’architecture du modèle et la bande passante réelle.',
    mathCard1Title: '1. Poids du modèle',
    mathCard1Formula: 'VRAM_poids = Paramètres × (BPW / 8) × 1,03',
    mathCard1Desc: 'Le 4-bit Q4_K_M consomme en moyenne ~4,85 bits/poids (~0,6 Go par milliard de paramètres).',
    mathCard2Title: '2. Cache KV de contexte',
    mathCard2Formula: 'VRAM_kv = 2 × Couches × TêtesKV × Dim × Tokens × Octets × Users',
    mathCard2Desc: 'GQA et la compression MLA de DeepSeek réduisent fortement la mémoire KV.',
    mathCard3Title: '3. Vitesse de génération',
    mathCard3Formula: 'Vitesse ≈ (BandePassante × Efficacité) / OctetsActifs',
    mathCard3Desc: 'Les modèles MoE ne lisent que les paramètres actifs par token, offrant un débit bien supérieur.',
    mathCard4Title: '4. Première réponse (TTFT)',
    mathCard4Formula: 'TTFT ≈ (2 × ParamActifs × TokensPrompt) / TFLOPS_Effectifs',
    mathCard4Desc: 'Le pré-remplissage dépend de la puissance FP16, avantageant les GPU NVIDIA dédiés.',
    tableTitle: 'Mémoire requise par modèle ouvert',
    tableSubtitle: 'Poids par niveau de quantification plus 32K de cache KV. Cliquez sur une ligne pour la charger.',
    tableColParams: 'Paramètres',
    tableCol4bit: '4-bit (Q4_K_M)',
    tableCol8bit: '8-bit (Q8_0)',
    tableColNative: 'Version native',
    tableColKv32k: 'Cache KV 32K',
    tableClickHint: 'Charger',
    vramTierHeading: 'Filtrer par VRAM :',
    vramTierAll: 'Tous',
    faqTitle: 'Questions fréquentes',
    faqs: [
      {
        q: 'Combien de VRAM faut-il pour un LLM ?',
        a: 'Comptez ~0,6 Go par milliard de paramètres en 4-bit plus le contexte. 8B tient sur 8 Go, 27B–32B demandent 24–32 Go, 70B environ 48 Go.',
      },
      {
        q: 'Quelle quantification choisir ?',
        a: '4-bit (Q4_K_M) reste le meilleur compromis ; passez en 6-bit ou 8-bit si vous disposez de VRAM libre.',
      },
      {
        q: 'Quelle taille de contexte choisir ?',
        a: '8K pour un chat classique, 32K pour de longs documents, 64K–128K pour des agents de code.',
      },
      {
        q: 'Pourquoi mon Mac n’utilise-t-il qu’une partie de sa mémoire ?',
        a: 'macOS limite par défaut la mémoire GPU à ~75 %. Vous pouvez l’augmenter temporairement via sudo sysctl iogpu.wired_limit_mb=<MB>.',
      },
      {
        q: 'Peut-on exécuter un modèle plus grand que son GPU ?',
        a: 'Oui, via le débordement RAM d’Ollama/llama.cpp. Les modèles denses ralentissent fortement, contrairement aux MoE.',
      },
      {
        q: 'Deux GPU doublent-ils mémoire et vitesse ?',
        a: 'La mémoire oui. Pour la vitesse, vLLM en parallélisme tenseur accélère nettement plus que la découpe par couches.',
      },
      {
        q: 'Pourquoi un Mac met-il plus de temps à commencer ?',
        a: 'La génération dépend de la bande passante, mais la lecture du prompt dépend des TFLOPS FP16 où les GPU NVIDIA excellent.',
      },
      {
        q: 'Ollama, LM Studio ou vLLM ?',
        a: 'Ollama/LM Studio pour un poste personnel ; vLLM pour un déploiement multi-utilisateurs en équipe.',
      },
      {
        q: 'Combien de VRAM pour l’image et la vidéo ?',
        a: 'FLUX.1 dev demande ~14–16 Go en FP8 ; les modèles vidéo 14B requièrent ~21–24 Go en FP8.',
      },
      {
        q: 'Quelle est la précision des estimations ?',
        a: 'La VRAM est généralement précise à ±1 Go près, et la vitesse offre un ordre de grandeur fiable (±20 %).',
      },
      {
        q: 'Quel avantage apporte Cloudflare Workers ?',
        a: 'Les fichiers statiques et l’API légère sont servis à la périphérie mondiale avec réécriture SEO multilingue instantanée.',
      },
    ],
    footerTagline: 'Dimensionnement matériel IA et calculateur VRAM pour développeurs.',
    footerCloudflareNote: 'Prêt pour Cloudflare Workers · SEO Multilingue · Calcul Déterministe',
    configQuick: 'Mode Rapide',
    configAdvanced: 'Avancé',
    quickSubtitle: 'Choisissez GPU, modèle, quantification et contexte pour vérifier immédiatement le déploiement.',
    quickStepGpu: '1. Carte graphique / Appareil',
    quickStepModel: '2. Modèle open-source',
    quickStepQuant: '3. Quantification',
    quickStepContext: '4. Fenêtre de contexte',
    deployVerdictTitle: 'Vérification du déploiement',
    modelHubLookupToggle: 'Importer depuis Hugging Face ou ModelScope',
    modelHubPlaceholder: 'owner/model ou collez une URL Hugging Face / ModelScope',
    modelScopeLabel: 'ModelScope',
    huggingFaceLabel: 'Hugging Face',
    modelCapabilityLabel: 'Idéal pour',
    openAdvancedHint: 'Besoin de RAM spill, chats simultanés, image/vidéo ou coûts ? Passez en mode Avancé.',
    navGuide: 'Formules & FAQ',
    kindAll: 'Tous',
    kindLlm: 'LLM',
    kindEmbedding: 'Embedding',
    kindReranker: 'Reranker',
    advancedSettings: 'Avancé',
    browseCatalog: 'Voir le catalogue',
    testInCalculator: 'Tester',
    exportCatalogJson: 'Exporter JSON',
    tabWorkload: 'Moteur & Mode',
    tabImport: 'Importer',
    tabCost: 'Coût',
    copiedToast: 'Copié dans le presse-papiers',
  },
};

export function resolveLocale(raw?: string | null): Locale {
  if (!raw) return 'en';
  const normalized = raw.toLowerCase().trim();
  if (normalized.startsWith('zh')) return 'zh';
  if (normalized.startsWith('ja')) return 'ja';
  if (normalized.startsWith('es')) return 'es';
  if (normalized.startsWith('de')) return 'de';
  if (normalized.startsWith('fr')) return 'fr';
  return 'en';
}

export function detectLocaleFromHeader(acceptLanguage?: string | null): Locale {
  if (!acceptLanguage) return 'en';
  const parts = acceptLanguage.split(',').map((s) => s.split(';')[0].trim());
  for (const part of parts) {
    const candidate = resolveLocale(part);
    if (part.toLowerCase().startsWith(candidate)) {
      return candidate;
    }
  }
  return 'en';
}
