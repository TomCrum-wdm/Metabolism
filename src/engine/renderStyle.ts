export type SmoothMeshAlgorithm =
  | 'marching_cubes'
  | 'surface_nets'
  | 'marching_tetrahedra';

export type BlockyRenderAlgorithm =
  | 'triangles'
  | 'gpu_instanced'
  | 'gpu_dda';

export type FluidRenderStyle =
  | 'hybrid_surface'
  | 'eulerian_mesh'
  | 'ssfr'
  | 'metaball'
  | 'spheres'
  | 'polyhedra';

export const DEFAULT_SMOOTH_MESH_ALGORITHM: SmoothMeshAlgorithm = 'marching_cubes';
export const DEFAULT_BLOCKY_RENDER_ALGORITHM: BlockyRenderAlgorithm = 'triangles';
export const DEFAULT_FLUID_RENDER_STYLE: FluidRenderStyle = 'hybrid_surface';
export const DEFAULT_FLUID_SMOOTH_SCALE = 1.0;

export const DEFAULT_RENDER_RESOLUTION_SCALE = 1.0;
export const MIN_RENDER_RESOLUTION_SCALE = 1e-6; // 0.0001% (supports 0.001% down to 0.0001% ultra-downsampling)
export const MAX_RENDER_RESOLUTION_SCALE = 2.0;  // 200%
export const RENDER_RESOLUTION_PRESETS: ReadonlyArray<{
  readonly scale: number;
  readonly label: string;
}> = [
  { scale: 1e-5, label: '0.001%' },
  { scale: 1e-4, label: '0.01%' },
  { scale: 1e-3, label: '0.1%' },
  { scale: 0.01, label: '1%' },
  { scale: 0.1, label: '10%' },
  { scale: 0.5, label: '50%' },
  { scale: 1.0, label: '100%' },
  { scale: 2.0, label: '200%' },
];

export const DEFAULT_DDA_MAX_STEPS = 160;
export const DEFAULT_DDA_DENSITY_THRESHOLD = 0.0;
export const DEFAULT_VOXEL_EDGE_WIDTH = 0.068;
export const DEFAULT_SURFACE_NETS_RELAXATION = 0.12;
export const DEFAULT_ISO_SURFACE_LEVEL = 0.0;
export const DEFAULT_SSFR_BLUR_RADIUS = 3;
export const DEFAULT_METABALL_ISO_LEVEL = 0.0;

export interface RenderStyleOptionMeta<T extends string> {
  readonly id: T;
  readonly label: string;
  readonly shortLabel: string;
  readonly desc: string;
  readonly accentHex: string;
}

export const SMOOTH_MESH_ALGORITHM_OPTIONS: ReadonlyArray<RenderStyleOptionMeta<SmoothMeshAlgorithm>> = [
  {
    id: 'marching_cubes',
    label: 'Marching Cubes',
    shortLabel: 'MC等值面',
    desc: '经典8角点查表平滑等值面，局部重建速度最快',
    accentHex: '#34d399',
  },
  {
    id: 'surface_nets',
    label: 'Surface Nets',
    shortLabel: 'Surface Nets',
    desc: '对偶单元质心自适应四边形网格，曲面圆润且面数降约40%',
    accentHex: '#22d3ee',
  },
  {
    id: 'marching_tetrahedra',
    label: 'Marching Tetrahedra',
    shortLabel: '移动四面体',
    desc: '6四面体无歧义剖分，彻底消除鞍点二义性与破洞裂缝',
    accentHex: '#a78bfa',
  },
];

export const BLOCKY_RENDER_ALGORITHM_OPTIONS: ReadonlyArray<RenderStyleOptionMeta<BlockyRenderAlgorithm>> = [
  {
    id: 'triangles',
    label: '三角面网格',
    shortLabel: '三角面',
    desc: 'CPU 6邻域遮挡剔除网格，兼容全设备与全部LOD层级',
    accentHex: '#38bdf8',
  },
  {
    id: 'gpu_instanced',
    label: 'GPU 实例化立方体',
    shortLabel: 'GPU实例化',
    desc: 'WebGPU 零回读表面紧凑化实例化立方体管线',
    accentHex: '#818cf8',
  },
  {
    id: 'gpu_dda',
    label: 'GPU DDA 光线步进',
    shortLabel: 'DDA步进',
    desc: 'WebGPU 片元 3D DDA 数字微分步进渲染，锐利体素边界',
    accentHex: '#f472b6',
  },
];

export const FLUID_RENDER_STYLE_OPTIONS: ReadonlyArray<RenderStyleOptionMeta<FluidRenderStyle>> = [
  {
    id: 'hybrid_surface',
    label: '平滑液态表面混合模式',
    shortLabel: '平滑混合',
    desc: '默认连续反光液面 + 高动能水花/岩浆/蒸汽微粒协同呈现',
    accentHex: '#0ea5e9',
  },
  {
    id: 'eulerian_mesh',
    label: '欧拉液面网格与水花',
    shortLabel: '欧拉液面',
    desc: '规则化体积分数场等值面波峰 + 动态浪花飞沫粒子',
    accentHex: '#06b6d4',
  },
  {
    id: 'ssfr',
    label: '屏幕空间平滑液态 (SSFR)',
    shortLabel: 'SSFR液态',
    desc: '粒子深度/厚度双边保边滤波，重建连续法线与菲涅尔折射',
    accentHex: '#2dd4bf',
  },
  {
    id: 'metaball',
    label: '流体密度场等值面 (Metaball)',
    shortLabel: 'Metaball',
    desc: '三维高斯核密度累加等值面，实时粘滞融合水滴与岩浆团块',
    accentHex: '#f97316',
  },
  {
    id: 'spheres',
    label: '光滑球体粒子',
    shortLabel: '光滑球体',
    desc: '高分段光滑球体液滴，清晰观测流体力学轨迹与堆积状态',
    accentHex: '#38bdf8',
  },
  {
    id: 'polyhedra',
    label: '多面体晶体粒子',
    shortLabel: '多面体',
    desc: '低面数二十面体硬边颗粒，极致移动端填充率优化',
    accentHex: '#fbbf24',
  },
];

export function resolveSmoothMeshAlgorithm(v: unknown): SmoothMeshAlgorithm {
  if (v === 'surface_nets' || v === 'marching_tetrahedra' || v === 'marching_cubes') {
    return v;
  }
  return DEFAULT_SMOOTH_MESH_ALGORITHM;
}

export function resolveBlockyRenderAlgorithm(v: unknown): BlockyRenderAlgorithm {
  if (v === 'triangles' || v === 'gpu_instanced' || v === 'gpu_dda') {
    return v;
  }
  return DEFAULT_BLOCKY_RENDER_ALGORITHM;
}

export function resolveFluidRenderStyle(v: unknown): FluidRenderStyle {
  if (
    v === 'hybrid_surface' ||
    v === 'eulerian_mesh' ||
    v === 'ssfr' ||
    v === 'metaball' ||
    v === 'spheres' ||
    v === 'polyhedra'
  ) {
    return v;
  }
  return DEFAULT_FLUID_RENDER_STYLE;
}

export function clampFluidSmoothScale(v?: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    return DEFAULT_FLUID_SMOOTH_SCALE;
  }
  return Math.max(0.5, Math.min(2.0, Number(v.toFixed(2))));
}

export function clampRenderResolutionScale(v?: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    return DEFAULT_RENDER_RESOLUTION_SCALE;
  }
  return Math.max(
    MIN_RENDER_RESOLUTION_SCALE,
    Math.min(MAX_RENDER_RESOLUTION_SCALE, Number(v.toPrecision(6))),
  );
}

export function formatResolutionScalePct(scale?: number): string {
  const s = clampRenderResolutionScale(scale);
  const pct = s * 100;
  if (pct >= 10) return `${Math.round(pct)}%`;
  if (pct >= 1) return `${Number(pct.toFixed(1))}%`;
  if (pct >= 0.01) return `${Number(pct.toFixed(2))}%`;
  if (pct >= 0.001) return `${Number(pct.toFixed(3))}%`;
  return `${Number(pct.toFixed(4))}%`;
}

export function formatPixelRatioLabel(dpr?: number): string {
  if (typeof dpr !== 'number' || !Number.isFinite(dpr) || dpr <= 0) return '1.00×';
  if (dpr >= 0.1) return `${dpr.toFixed(2)}×`;
  if (dpr >= 0.001) return `${dpr.toFixed(4)}×`;
  return `${dpr.toExponential(1).replace('+', '')}×`;
}

export function clampDdaMaxSteps(v?: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    return DEFAULT_DDA_MAX_STEPS;
  }
  return Math.max(16, Math.min(256, Math.round(v)));
}

export function clampDdaDensityThreshold(v?: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    return DEFAULT_DDA_DENSITY_THRESHOLD;
  }
  return Math.max(-0.25, Math.min(0.25, Number(v.toFixed(3))));
}

export function clampVoxelEdgeWidth(v?: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    return DEFAULT_VOXEL_EDGE_WIDTH;
  }
  return Math.max(0.0, Math.min(0.18, Number(v.toFixed(3))));
}

export function clampSurfaceNetsRelaxation(v?: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    return DEFAULT_SURFACE_NETS_RELAXATION;
  }
  return Math.max(0.0, Math.min(0.5, Number(v.toFixed(2))));
}

export function clampIsoSurfaceLevel(v?: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    return DEFAULT_ISO_SURFACE_LEVEL;
  }
  return Math.max(-0.2, Math.min(0.2, Number(v.toFixed(3))));
}

export function clampSsfrBlurRadius(v?: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    return DEFAULT_SSFR_BLUR_RADIUS;
  }
  return Math.max(1, Math.min(8, Math.round(v)));
}

export function clampMetaballIsoLevel(v?: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    return DEFAULT_METABALL_ISO_LEVEL;
  }
  return Math.max(-0.18, Math.min(0.25, Number(v.toFixed(3))));
}

export function computeEffectiveDprWithScale(params: {
  rawDevicePixelRatio: number;
  isMobile: boolean;
  isSoftware: boolean;
  adaptiveScale?: number;
  adaptiveEnabled?: boolean;
  resolutionScale?: number;
}): number {
  const resScale = clampRenderResolutionScale(params.resolutionScale);
  if (params.isSoftware) {
    return Math.max(
      MIN_RENDER_RESOLUTION_SCALE,
      Math.min(2.0, Number((1.0 * resScale).toPrecision(6))),
    );
  }
  const safeDpr = Math.max(
    1.0,
    Number.isFinite(params.rawDevicePixelRatio) ? params.rawDevicePixelRatio : 1.0,
  );
  const cappedDpr = params.isMobile ? Math.min(safeDpr, 1.5) : Math.min(safeDpr, 2.0);
  const adaptiveMult =
    params.adaptiveEnabled === false
      ? 1.0
      : Math.max(0.65, Math.min(1.0, params.adaptiveScale ?? 1.0));
  const rawResult = cappedDpr * adaptiveMult * resScale;
  const maxDpr = params.isMobile ? 2.5 : 3.0;
  return Math.max(
    MIN_RENDER_RESOLUTION_SCALE,
    Math.min(maxDpr, Number(rawResult.toPrecision(6))),
  );
}

/**
 * Guarantees GPU drawing buffer dimensions remain >= minPixelsPerAxis (>= 1) even when
 * renderResolutionScale drops to 0.001% (1e-5) so WebGPU swapchains never see 0x0 textures.
 */
export function computeSafeDrawingBufferDpr(params: {
  containerWidth: number;
  containerHeight: number;
  desiredDpr: number;
  minPixelsPerAxis?: number;
}): { dpr: number; bufferWidth: number; bufferHeight: number } {
  const w = Math.max(1, Math.floor(params.containerWidth));
  const h = Math.max(1, Math.floor(params.containerHeight));
  const minPx = Math.max(1, Math.floor(params.minPixelsPerAxis ?? 1));
  const minDim = Math.min(w, h);
  const minSafeDpr = (minPx + 0.02) / minDim;
  const dpr = Math.max(params.desiredDpr, minSafeDpr);
  return {
    dpr,
    bufferWidth: Math.max(1, Math.floor(w * dpr)),
    bufferHeight: Math.max(1, Math.floor(h * dpr)),
  };
}

export function getNextSmoothMeshAlgorithm(cur: SmoothMeshAlgorithm): SmoothMeshAlgorithm {
  const order: SmoothMeshAlgorithm[] = ['marching_cubes', 'surface_nets', 'marching_tetrahedra'];
  const idx = order.indexOf(cur);
  return order[(idx + 1) % order.length];
}

export function getNextBlockyRenderAlgorithm(cur: BlockyRenderAlgorithm): BlockyRenderAlgorithm {
  const order: BlockyRenderAlgorithm[] = ['triangles', 'gpu_instanced', 'gpu_dda'];
  const idx = order.indexOf(cur);
  return order[(idx + 1) % order.length];
}

export function getNextFluidRenderStyle(cur: FluidRenderStyle): FluidRenderStyle {
  const order: FluidRenderStyle[] = [
    'hybrid_surface',
    'eulerian_mesh',
    'ssfr',
    'metaball',
    'spheres',
    'polyhedra',
  ];
  const idx = order.indexOf(cur);
  return order[(idx + 1) % order.length];
}

export function getSmoothMeshMeta(id: SmoothMeshAlgorithm): RenderStyleOptionMeta<SmoothMeshAlgorithm> {
  return SMOOTH_MESH_ALGORITHM_OPTIONS.find((o) => o.id === id) ?? SMOOTH_MESH_ALGORITHM_OPTIONS[0];
}

export function getBlockyRenderMeta(id: BlockyRenderAlgorithm): RenderStyleOptionMeta<BlockyRenderAlgorithm> {
  return BLOCKY_RENDER_ALGORITHM_OPTIONS.find((o) => o.id === id) ?? BLOCKY_RENDER_ALGORITHM_OPTIONS[0];
}

export function getFluidRenderMeta(id: FluidRenderStyle): RenderStyleOptionMeta<FluidRenderStyle> {
  return FLUID_RENDER_STYLE_OPTIONS.find((o) => o.id === id) ?? FLUID_RENDER_STYLE_OPTIONS[0];
}

export function formatRenderStyleSummary(params: {
  terrainRenderMode: 'smooth' | 'blocky';
  smoothMeshAlgorithm?: SmoothMeshAlgorithm;
  blockyRenderAlgorithm?: BlockyRenderAlgorithm;
  fluidRenderStyle?: FluidRenderStyle;
}): string {
  const terrainText =
    params.terrainRenderMode === 'blocky'
      ? `方块(${getBlockyRenderMeta(resolveBlockyRenderAlgorithm(params.blockyRenderAlgorithm)).shortLabel})`
      : getSmoothMeshMeta(resolveSmoothMeshAlgorithm(params.smoothMeshAlgorithm)).shortLabel;
  const fluidText = getFluidRenderMeta(resolveFluidRenderStyle(params.fluidRenderStyle)).shortLabel;
  return `${terrainText} · ${fluidText}`;
}
