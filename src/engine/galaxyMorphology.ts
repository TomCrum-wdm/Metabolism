export type GalaxyMorphologyMode =
  | 'spiral_sc'           // Hubble Sc: Open loose spiral arms, prominent H II star-forming blue knots
  | 'barred_ngc1300'      // Barred Spiral NGC 1300: Elongated glowing central bar with symmetrical trailing arms
  | 'elliptical_giant'    // Elliptical E0-E7: Smooth ellipsoidal De Vaucouleurs stellar distribution
  | 'ring_collisional'    // Ring & Collisional Cartwheel: Bright core surrounded by expanding starburst ring
  | 'irregular_starburst'; // Irregular Starburst: Chaotic asymmetric multi-cluster stellar nurseries

export interface GalaxyMorphologySpec {
  id: GalaxyMorphologyMode;
  name: string;
  astrophysicalCode: string;
  defaultArmCount: number;
  defaultTwist: number;
  defaultSpread: number;
  defaultCoreRadius: number;
  desc: string;
}

export const GALAXY_MORPHOLOGY_SPECS: ReadonlyArray<GalaxyMorphologySpec> = [
  {
    id: 'spiral_sc',
    name: '哈勃 Sc 晚期旋涡',
    astrophysicalCode: 'Hubble Sc / Scd',
    defaultArmCount: 2,
    defaultTwist: 3.8,
    defaultSpread: 0.14,
    defaultCoreRadius: 0.22,
    desc: '开敞松散的对数旋臂，富含大量年轻高温的蓝白 H II 电离星团与尘埃激波带',
  },
  {
    id: 'barred_ngc1300',
    name: '棒旋星系 (NGC 1300)',
    astrophysicalCode: 'Hubble SBbc Barred',
    defaultArmCount: 2,
    defaultTwist: 3.2,
    defaultSpread: 0.10,
    defaultCoreRadius: 0.35,
    desc: '拥有贯穿银心的明亮金琥珀超长恒星棒，旋臂自棒端两侧对称对称延伸',
  },
  {
    id: 'elliptical_giant',
    name: '巨型椭圆星系 (E0-E7)',
    astrophysicalCode: 'Hubble Elliptical E3',
    defaultArmCount: 0,
    defaultTwist: 1.0,
    defaultSpread: 0.20,
    defaultCoreRadius: 0.55,
    desc: '无明显旋臂的平滑三维椭球体，以年老红巨星与金黄星族为主，遵循德沃古勒光度定律',
  },
  {
    id: 'ring_collisional',
    name: '环状碰撞星系 (车轮星系)',
    astrophysicalCode: 'Ring Collisional / Cartwheel',
    defaultArmCount: 1,
    defaultTwist: 1.5,
    defaultSpread: 0.18,
    defaultCoreRadius: 0.28,
    desc: '由星系高速碰撞产生的超高密度核心与向外高速扩张的极亮蓝色星暴环',
  },
  {
    id: 'irregular_starburst',
    name: '不规则星暴星系',
    astrophysicalCode: 'Irr / Starburst Complex',
    defaultArmCount: 3,
    defaultTwist: 2.2,
    defaultSpread: 0.22,
    defaultCoreRadius: 0.20,
    desc: '混沌无序的星际云团交织体，多处并发剧烈超新星爆发与紫外星团孵化',
  },
];

export function getMorphologySpec(id: GalaxyMorphologyMode): GalaxyMorphologySpec {
  return GALAXY_MORPHOLOGY_SPECS.find((s) => s.id === id) ?? GALAXY_MORPHOLOGY_SPECS[0];
}

export function clampMorphologyMode(raw: string): GalaxyMorphologyMode {
  const found = GALAXY_MORPHOLOGY_SPECS.find((s) => s.id === raw);
  return found ? found.id : 'spiral_sc';
}
