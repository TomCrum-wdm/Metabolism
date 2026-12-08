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
