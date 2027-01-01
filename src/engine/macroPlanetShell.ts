// High-Detail Baked Macro Planet Shell & 4 Distinct WebGPU Rendering Pipelines
// Each visual style uses a genuinely different shading architecture & render pass:
//   - original : Existing MeshPhysicalNodeMaterial PBR voxel/isosurface pipeline
//   - cartoon  : Unlit MeshBasicNodeMaterial NPR cel-shading + halftone dots + BackSide inverted-hull ink outlines
//   - cinematic: Dramatic strata/chiaroscuro MeshPhysicalNodeMaterial + 2.39:1 widescreen letterbox + film grain/bloom/split-tone
//   - realistic: Oren-Nayar rough diffuse + Beer-Lambert atmospheric transmittance + Schlick Fresnel ocean + blackbody emission

import * as THREE from 'three/webgpu';
import {
  Break,
  Fn,
  If,
  Loop,
  abs,
  atomicMax,
  atomicMin,
  atomicStore,
  cameraPosition,
  clamp as tslClamp,
  color,
  cos,
  dot,
  exp,
  float,
  floor,
  fract,
  instanceIndex,
  length,
  max,
  min,
  mix,
  normalize,
  normalLocal,
  normalWorld,
  positionLocal,
  positionWorld,
  pow,
  screenSize,
  screenUV,
  select,
  sin,
  smoothstep,
  storage,
  texture,
  textureStore,
  uint,
  uniform,
  uv,
  uvec2,
  vec2,
  vec3,
  vec4,
} from 'three/tsl';
import type ComputeNode from 'three/src/nodes/gpgpu/ComputeNode.js';
import { MaterialId, MATERIAL_PALETTE, VoxelPlanet } from './voxelPlanet';

export type VisualStyleMode = 'original' | 'cartoon' | 'cinematic' | 'realistic';

export const VISUAL_STYLE_ID: Record<VisualStyleMode, number> = {
  original: 0,
  cartoon: 1,
  cinematic: 2,
  realistic: 3,
};

export interface VisualStyleMeta {
  readonly id: VisualStyleMode;
  readonly label: string;
  readonly shortLabel: string;
  readonly pipelineTag: string;
  readonly desc: string;
  readonly accentHex: string;
}

export const VISUAL_STYLE_OPTIONS: ReadonlyArray<VisualStyleMeta> = [
  {
    id: 'original',
    label: '原版 PBR 管线',
    shortLabel: '原版',
    pipelineTag: 'PBR',
    desc: '保留原始物理材质着色、光影与后处理，零改动基线',
    accentHex: '#94a3b8',
  },
  {
    id: 'cartoon',
    label: '卡通 NPR 描边管线',
    shortLabel: '卡通',
    pipelineTag: 'NPR+描边',
    desc: '独立无光照材质 + 3阶硬边赛璐璐 + 45°漫画半色调网点 + 背面外扩墨线描边',
    accentHex: '#38bdf8',
  },
  {
    id: 'cinematic',
    label: '电影宽银幕体渲染',
    shortLabel: '电影',
    pipelineTag: '2.39:1胶片',
    desc: '岩层微浮雕 + 青橙强反差戏剧布光 + 2.39:1黑边遮幅 + 胶片颗粒与暖色泛光',
    accentHex: '#f59e0b',
  },
  {
    id: 'realistic',
    label: '物理光学散射管线',
    shortLabel: '真实',
    pipelineTag: 'Oren-Nayar',
    desc: 'Oren-Nayar粗糙岩体漫反射 + Beer-Lambert大气透射与晨昏散射 + 菲涅尔海面与黑体辉光',
    accentHex: '#10b981',
  },
];

export interface VisualStylePipelineProfile {
  readonly mode: VisualStyleMode;
  readonly usesUnlitNpr: boolean;
  readonly enableInvertedHullOutline: boolean;
  readonly outlineScaleRatio: number;
  readonly enablePostGrading: boolean;
  readonly exposureGain: number;
  readonly contrast: number;
  readonly saturation: number;
  readonly lutIntensity: number;
  readonly shadowTint: readonly [number, number, number];
  readonly highlightTint: readonly [number, number, number];
  readonly vignette: number;
  readonly filmGrain: number;
  readonly bloomStrength: number;
  /** Vertical letterbox bar fraction [0..0.15] on top and bottom (2.39:1 cinema frame ≈ 0.085). */
  readonly letterboxBarY: number;
  readonly backdropHex: number;
  readonly rayleighMult: number;
  readonly mieMult: number;
}

export function getVisualStylePipelineProfile(mode: VisualStyleMode): VisualStylePipelineProfile {
  switch (mode) {
    case 'cartoon':
      return {
        mode: 'cartoon',
        usesUnlitNpr: true,
        enableInvertedHullOutline: true,
        outlineScaleRatio: 0.016,
        enablePostGrading: true,
        exposureGain: 1.06,
        contrast: 1.08,
        saturation: 1.24,
        lutIntensity: 0.18,
        shadowTint: [0.92, 0.94, 1.08],
        highlightTint: [1.05, 1.03, 0.98],
        vignette: 0.0,
        filmGrain: 0.0,
        bloomStrength: 0.08,
        letterboxBarY: 0.0,
        backdropHex: 0x101936,
        rayleighMult: 0.35,
        mieMult: 0.15,
      };
    case 'cinematic':
      return {
        mode: 'cinematic',
        usesUnlitNpr: false,
        enableInvertedHullOutline: false,
        outlineScaleRatio: 0,
        enablePostGrading: true,
        exposureGain: 1.02,
        contrast: 1.26,
        saturation: 1.12,
        lutIntensity: 0.85,
        shadowTint: [0.76, 0.92, 1.12],
        highlightTint: [1.18, 0.98, 0.78],
        vignette: 0.44,
        filmGrain: 0.04,
        bloomStrength: 0.68,
        letterboxBarY: 0.085,
        backdropHex: 0x02050c,
        rayleighMult: 1.15,
        mieMult: 1.85,
      };
    case 'realistic':
      return {
        mode: 'realistic',
        usesUnlitNpr: false,
        enableInvertedHullOutline: false,
        outlineScaleRatio: 0,
        enablePostGrading: true,
        exposureGain: 0.98,
        contrast: 1.04,
        saturation: 0.93,
        lutIntensity: 0.25,
        shadowTint: [0.96, 0.98, 1.03],
        highlightTint: [1.01, 1.0, 0.98],
        vignette: 0.12,
        filmGrain: 0.0,
        bloomStrength: 0.2,
        letterboxBarY: 0.0,
        backdropHex: 0x010205,
        rayleighMult: 1.35,
        mieMult: 0.95,
      };
    case 'original':
    default:
      return {
        mode: 'original',
        usesUnlitNpr: false,
        enableInvertedHullOutline: false,
        outlineScaleRatio: 0,
        enablePostGrading: false,
        exposureGain: 1.0,
        contrast: 1.0,
        saturation: 1.0,
        lutIntensity: 0.0,
        shadowTint: [1.0, 1.0, 1.0],
        highlightTint: [1.0, 1.0, 1.0],
        vignette: 0.0,
        filmGrain: 0.0,
        bloomStrength: 0.34,
        letterboxBarY: 0.0,
        backdropHex: 0x02040a,
        rayleighMult: 1.0,
        mieMult: 1.0,
      };
  }
}

export function resolveVisualStyleMode(raw: unknown): VisualStyleMode {
  if (raw === 'cartoon' || raw === 'cinematic' || raw === 'realistic' || raw === 'original') {
    return raw;
  }
  return 'original';
}

export function getVisualStyleMeta(mode: VisualStyleMode): VisualStyleMeta {
  return VISUAL_STYLE_OPTIONS.find((o) => o.id === mode) ?? VISUAL_STYLE_OPTIONS[0];
}

/**
 * Pipeline 2: CARTOON NPR Cel-Shading + 45° Comic Halftone Dots + Hard Anime Specular + Quantized Palette
 * Intended for unlit MeshBasicNodeMaterial (bypasses PBR lighting completely!).
 */
export function buildCartoonNprColorNode(opts: {
  baseRgb: any;
  worldNormal: any;
  viewDir: any;
  sunDir: any;
  oceanMask?: any;
}): any {
  const n = normalize(opts.worldNormal);
  const v = normalize(opts.viewDir);
  const l = normalize(opts.sunDir);
  const halfVec = normalize(l.add(v));
  const nDotL = dot(n, l);
  const nDotV = tslClamp(dot(n, v), 0.0, 1.0);
  const nDotH = tslClamp(dot(n, halfVec), 0.0, 1.0);

  // Posterized vivid comic palette (quantized color levels + high chroma)
  const luma = dot(opts.baseRgb, vec3(0.299, 0.587, 0.114));
  const vivid = mix(vec3(luma), opts.baseRgb, float(1.62)).saturate();
  const quantized = floor(vivid.mul(5.0).add(0.5)).div(5.0);
  const comicBase = mix(vivid, quantized, float(0.65));

  // Hard 3-band Cel Shading (sharp comic step boundaries, zero Lambert falloff)
  const bandMid = smoothstep(0.06, 0.11, nDotL);
  const bandLit = smoothstep(0.48, 0.53, nDotL);
  const shadeDeep = vec3(0.26, 0.30, 0.56);
  const shadeMid = vec3(0.84, 0.88, 1.0);
  const shadeBright = vec3(1.26, 1.22, 1.08);
  const celRamp = mix(shadeDeep, mix(shadeMid, shadeBright, bandLit), bandMid);

  // 45-degree rotated Screen-Space Comic Halftone (Ben-Day dots) inside shadow & terminator bands
  const px = screenUV.mul(screenSize).mul(0.18);
  const rotU = px.x.mul(0.7071).sub(px.y.mul(0.7071));
  const rotV = px.x.mul(0.7071).add(px.y.mul(0.7071));
  const cell = fract(vec2(rotU, rotV)).sub(0.5);
  const dotRadius = mix(float(0.32), float(0.11), bandMid);
  const halftoneDot = float(1.0).sub(smoothstep(dotRadius.sub(0.06), dotRadius.add(0.04), length(cell)));
  const inShadowOrMid = float(1.0).sub(bandLit);
  const shadowInkDots = halftoneDot.mul(inShadowOrMid).mul(mix(float(0.42), float(0.18), bandMid));

  // Crisp hard-cut circular anime specular highlight
  const specThreshold = opts.oceanMask ? mix(float(0.92), float(0.82), opts.oceanMask) : float(0.91);
  const animeSpec = smoothstep(specThreshold, specThreshold.add(0.02), nDotH).mul(bandMid);

  // Bold cartoon rim light + inner comic ink contour ring
  const fresnel = float(1.0).sub(nDotV);
  const rimBand = smoothstep(0.60, 0.65, fresnel).mul(smoothstep(-0.1, 0.25, nDotL));
  const innerInk = smoothstep(0.78, 0.82, fresnel);

  let out = comicBase.mul(celRamp);
  out = mix(out, vec3(0.06, 0.08, 0.18), shadowInkDots);
  out = out.add(color(0xfef9c3).mul(animeSpec.mul(0.82)));
  out = out.add(color(0x67e8f9).mul(rimBand.mul(0.48)));
  out = mix(out, vec3(0.04, 0.05, 0.12), innerInk.mul(0.85));
  return out.saturate();
}

/**
 * Pipeline 3: CINEMATIC EPIC — Procedural Geological Strata + Chiaroscuro Teal/Amber + Golden Rim
 */
export function buildCinematicEpicColorNode(opts: {
  baseRgb: any;
  worldNormal: any;
  viewDir: any;
  sunDir: any;
  worldPos: any;
  oceanMask?: any;
}): any {
  const n = normalize(opts.worldNormal);
  const v = normalize(opts.viewDir);
  const l = normalize(opts.sunDir);
  const p = opts.worldPos;
  const nDotL = tslClamp(dot(n, l), -1.0, 1.0);
  const lit = tslClamp(nDotL, 0.0, 1.0);
  const nDotV = tslClamp(dot(n, v), 0.0, 1.0);
  const fresnel = pow(float(1.0).sub(nDotV), float(3.4));

  // Procedural multi-scale geological strata & ridge dramatic breakup
  const strataA = sin(length(p).mul(5.8).add(sin(p.x.mul(1.7)).mul(1.4)));
  const strataB = sin(p.x.mul(3.1).add(p.z.mul(2.9)).add(cos(p.y.mul(3.5)).mul(1.6)));
  const ridgeShade = tslClamp(float(0.92).add(strataA.mul(0.11)).add(strataB.mul(0.07)), 0.68, 1.24);
  const isOcean = opts.oceanMask ?? float(0.0);
  const landStrata = mix(ridgeShade, float(1.0), isOcean);

  // High-drama blockbuster S-curve albedo + crushed teal shadow vs blazing amber key light
  const deepAlbedo = pow(max(opts.baseRgb, vec3(0.0001)), vec3(1.28)).mul(landStrata);
  const shadowTeal = vec3(0.18, 0.34, 0.48);
  const keyAmber = vec3(1.36, 1.08, 0.78);
  const filmGrade = mix(shadowTeal, keyAmber, smoothstep(0.02, 0.68, lit));

  // Dramatic golden-hour backlight halo across horizon & mountain ridges
  const backLightMask = smoothstep(-0.35, 0.55, float(1.0).sub(lit));
  const goldenRim = fresnel.mul(backLightMask).mul(mix(float(0.95), float(0.55), isOcean));
  const anamorphicStreak = pow(max(0.0, dot(n.mul(nDotV.mul(2.0)).sub(v), l)), float(42.0))
    .mul(mix(float(0.28), float(1.45), isOcean));

  // Crisp subtle horizon aerial haze
  const tealHaze = color(0x38bdf8).mul(fresnel.mul(0.22).mul(smoothstep(-0.2, 0.5, lit)));

  return deepAlbedo
    .mul(filmGrade)
    .add(color(0xffb55a).mul(goldenRim.mul(0.62)))
    .add(color(0xfff0c4).mul(anamorphicStreak))
    .add(tealHaze)
    .saturate();
}

/**
 * Pipeline 4: PHYSICALLY REALISTIC — Oren-Nayar Rough Diffuse BRDF + Beer-Lambert Transmittance
 * + Rayleigh/Mie Terminator + Schlick Fresnel Ocean (F0 = 0.02)
 */
export function buildRealisticRadiativeColorNode(opts: {
  baseRgb: any;
  worldNormal: any;
  viewDir: any;
  sunDir: any;
  roughness?: any;
  oceanMask?: any;
}): any {
  const n = normalize(opts.worldNormal);
  const v = normalize(opts.viewDir);
  const l = normalize(opts.sunDir);
  const nDotL = tslClamp(dot(n, l), 0.0, 1.0);
  const nDotV = tslClamp(dot(n, v), 0.0, 1.0);
  const rough = opts.roughness ?? float(0.76);
  const isOcean = opts.oceanMask ?? float(0.0);

  // Oren-Nayar rough planetary regolith diffuse BRDF (authentic flat limb & opposition surge)
  const sigma2 = rough.mul(rough).mul(0.85);
  const A = float(1.0).sub(sigma2.mul(0.5).div(sigma2.add(0.33)));
  const B = sigma2.mul(0.45).div(sigma2.add(0.09));
  const vProj = normalize(v.sub(n.mul(nDotV)).add(vec3(0.0001)));
  const lProj = normalize(l.sub(n.mul(nDotL)).add(vec3(0.0001)));
  const gamma = max(0.0, dot(vProj, lProj));
  const sinAlpha = pow(max(0.0, float(1.0).sub(min(nDotL, nDotV).mul(min(nDotL, nDotV)))), float(0.5));
  const tanBeta = pow(max(0.0, float(1.0).sub(max(nDotL, nDotV).mul(max(nDotL, nDotV)))), float(0.5))
    .div(max(0.18, max(nDotL, nDotV)));
  const orenNayar = nDotL.mul(A.add(B.mul(gamma).mul(sinAlpha).mul(tanBeta)));

  // Physically muted true planetary albedo
  const luma = dot(opts.baseRgb, vec3(0.299, 0.587, 0.114));
  const naturalAlbedo = mix(vec3(luma), opts.baseRgb, float(0.82)).mul(0.94);

  // Beer-Lambert optical-depth atmospheric transmittance along sun & view ray paths
  const airMassSun = float(1.0).div(max(0.16, nDotL.add(0.06)));
  const airMassView = float(1.0).div(max(0.18, nDotV.add(0.04)));
  const tauRGB = vec3(0.08, 0.19, 0.42); // Rayleigh λ⁻⁴ extinction coefficients
  const transmittanceSun = vec3(
    exp(tauRGB.x.negate().mul(airMassSun).mul(0.45)),
    exp(tauRGB.y.negate().mul(airMassSun).mul(0.45)),
    exp(tauRGB.z.negate().mul(airMassSun).mul(0.45)),
  );
  const scatterDepth = float(1.0).sub(exp(float(-0.26).mul(airMassView)));

  // Rayleigh blue limb + authentic golden-crimson sunset terminator
  const terminatorWeight = smoothstep(0.0, 0.22, nDotL).mul(float(1.0).sub(smoothstep(0.22, 0.56, nDotL)));
  const rayleighSky = color(0x4b96ff).mul(scatterDepth.mul(0.42).mul(smoothstep(-0.08, 0.35, nDotL)));
  const sunsetBand = color(0xff7d42).mul(terminatorWeight.mul(scatterDepth).mul(0.58));

  // Physical Schlick Fresnel (F0 = 0.02 for water) + specular solar glint
  const fresnelWater = float(0.02).add(float(0.98).mul(pow(float(1.0).sub(nDotV), float(5.0))));
  const refl = n.mul(nDotV.mul(2.0)).sub(v);
  const oceanSpecWeight = pow(max(0.0, dot(refl, l)), float(140.0)).mul(float(isOcean)).mul(1.35);
  const skyMirrorWeight = float(fresnelWater).mul(float(isOcean)).mul(0.85);
  const skyMirror = vec3(0.62, 0.79, 1.0).mul(skyMirrorWeight);

  const litSurface = naturalAlbedo
    .mul(mix(vec3(0.03, 0.04, 0.06), transmittanceSun.mul(1.42), orenNayar))
    .add(skyMirror)
    .add(vec3(1.0, 0.98, 0.94).mul(oceanSpecWeight));

  return litSurface.add(rayleighSky).add(sunsetBand).saturate();
}

/**
 * Legacy helper kept for lightweight consumers; dispatches to distinct style kernels.
 */
export function applyVisualStyleTsl(opts: {
  baseRgb: any;
  worldNormal: any;
  viewDir: any;
  sunDir: any;
  styleModeNode: any;
  atmosphereColorHex?: number;
}): any {
  const { baseRgb, worldNormal, viewDir, sunDir, styleModeNode } = opts;
  const isCartoon = smoothstep(0.5, 1.0, styleModeNode).mul(
    float(1.0).sub(smoothstep(1.5, 2.0, styleModeNode)),
  );
  const isCinematic = smoothstep(1.5, 2.0, styleModeNode).mul(
    float(1.0).sub(smoothstep(2.5, 3.0, styleModeNode)),
  );
  const isRealistic = smoothstep(2.5, 3.0, styleModeNode);

  const cartoonCol = buildCartoonNprColorNode({ baseRgb, worldNormal, viewDir, sunDir });
  const cinemaCol = buildCinematicEpicColorNode({
    baseRgb,
    worldNormal,
    viewDir,
    sunDir,
    worldPos: positionWorld,
  });
  const realCol = buildRealisticRadiativeColorNode({ baseRgb, worldNormal, viewDir, sunDir });

  let out = baseRgb;
  out = mix(out, cartoonCol, isCartoon);
  out = mix(out, cinemaCol, isCinematic);
  out = mix(out, realCol, isRealistic);
  return out;
}

/**
 * Creates a real BackSide Inverted-Hull Ink Outline MeshBasicNodeMaterial
 * for Cartoon NPR mode — produces true geometric silhouette outlines!
 */
export function createCartoonOutlineMaterial(opts?: {
  thickness?: number;
  inkHex?: number;
  cutawayActiveNode?: any;
}): {
  material: THREE.MeshBasicNodeMaterial;
  thicknessNode: { value: number };
} {
  const mat = new THREE.MeshBasicNodeMaterial();
  const thicknessNode = uniform(opts?.thickness ?? 0.22);
  mat.side = THREE.BackSide;
  mat.depthWrite = true;
  mat.colorNode = color(opts?.inkHex ?? 0x090d1a);
  mat.positionNode = positionLocal.add(normalize(normalLocal).mul(thicknessNode));
  if (opts?.cutawayActiveNode) {
    mat.transparent = true;
    mat.alphaTest = 0.2;
    mat.opacityNode = Fn(() => {
      const inCutaway = opts.cutawayActiveNode
        .greaterThan(0.5)
        .and(positionWorld.x.greaterThan(0.0))
        .and(positionWorld.y.greaterThan(0.0))
        .and(positionWorld.z.greaterThan(0.0));
      return select(inCutaway, float(0.0), float(1.0));
    })();
  }
  return { material: mat, thicknessNode };
}

function createConfiguredDataTex(
  data: Uint8Array,
  width: number,
  height: number,
  isColor: boolean,
): THREE.DataTexture {
  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface MacroShellTextures {
  readonly width: number;
  readonly height: number;
  readonly albedoData: Uint8Array;
  readonly normalData: Uint8Array;
  readonly heightData: Uint8Array;
  readonly emissiveData: Uint8Array;
  readonly albedoTex: THREE.Texture;
  readonly normalTex: THREE.Texture;
  readonly heightTex: THREE.Texture;
  readonly emissiveTex: THREE.Texture;
  readonly minRadius: number;
  readonly maxRadius: number;
}

export interface MacroPlanetShellHandle {
  readonly mesh: THREE.Mesh;
  readonly outlineMesh: THREE.Mesh;
  readonly textures: MacroShellTextures;
  readonly opacityNode: { value: number };
  readonly radiusBaseNode: { value: number };
  readonly dispScaleNode: { value: number };
  readonly seaLevelNode: { value: number };
  setStyle(mode: VisualStyleMode): void;
  dispose(): void;
}

/**
 * Incremental row-sliced baker that projects the live VoxelPlanet SDF/material field
 * onto high-resolution equirectangular macro textures without stalling the main thread.
 */
export class MacroShellBaker {
  public readonly width: number;
  public readonly height: number;
  public readonly textures: MacroShellTextures;
  private readonly rawHeights: Float32Array;
  private nextRow = 0;
  private baking = false;
  private activePlanet: VoxelPlanet | null = null;
  private seaLevelR = 0;
  private minR = Number.POSITIVE_INFINITY;
  private maxR = 0;
  private bakedRevision = -1;
  private passId = 0;

  constructor(width = 256, height = 128) {
    this.width = Math.max(64, Math.min(1024, Math.floor(width)));
    this.height = Math.max(32, Math.min(512, Math.floor(height)));
    const count = this.width * this.height * 4;
    const albedoData = new Uint8Array(count);
    const normalData = new Uint8Array(count);
    const heightData = new Uint8Array(count);
    const emissiveData = new Uint8Array(count);

    for (let i = 0; i < count; i += 4) {
      albedoData[i] = 68;
      albedoData[i + 1] = 88;
      albedoData[i + 2] = 112;
      albedoData[i + 3] = 255;
      normalData[i] = 128;
      normalData[i + 1] = 128;
      normalData[i + 2] = 255;
      normalData[i + 3] = 255;
      heightData[i] = 128;
      heightData[i + 1] = 0;
      heightData[i + 2] = 200;
      heightData[i + 3] = 0;
      emissiveData[i + 3] = 255;
    }

    this.rawHeights = new Float32Array(this.width * this.height);
    this.textures = {
      width: this.width,
      height: this.height,
      albedoData,
      normalData,
      heightData,
      emissiveData,
      albedoTex: createConfiguredDataTex(albedoData, this.width, this.height, true),
      normalTex: createConfiguredDataTex(normalData, this.width, this.height, false),
      heightTex: createConfiguredDataTex(heightData, this.width, this.height, false),
      emissiveTex: createConfiguredDataTex(emissiveData, this.width, this.height, true),
      minRadius: 1,
      maxRadius: 1,
    };
  }

  public get isBaking(): boolean {
    return this.baking;
  }

  public get lastBakedRevision(): number {
    return this.bakedRevision;
  }

  public get currentPassId(): number {
    return this.passId;
  }

  public get progress01(): number {
    if (!this.baking) return this.bakedRevision >= 0 ? 1 : 0;
    return this.nextRow / this.height;
  }

  public scheduleBake(planet: VoxelPlanet, seaLevelR?: number): void {
    this.activePlanet = planet;
    this.seaLevelR = seaLevelR ?? planet.baseRadius * 0.992;
    this.nextRow = 0;
    this.minR = planet.baseRadius;
    this.maxR = planet.baseRadius;
    this.baking = true;
  }

  public stepBake(maxRows = 16, maxTimeMs = 2.4): {
    finished: boolean;
    minRadius: number;
    maxRadius: number;
  } {
    if (!this.baking || !this.activePlanet) {
      return {
        finished: false,
        minRadius: this.textures.minRadius,
        maxRadius: this.textures.maxRadius,
      };
    }

    const planet = this.activePlanet;
    const W = this.width;
    const H = this.height;
    const startMs = typeof performance !== 'undefined' ? performance.now() : 0;
    const outerR = Math.max(planet.worldHalf * 1.15, planet.baseRadius * 1.45);
    const baseR = planet.baseRadius;

    let rowsDone = 0;
    while (this.nextRow < H && rowsDone < maxRows) {
      const y = this.nextRow;
      const v = (y + 0.5) / H;
      const phi = (1.0 - v) * Math.PI;
      const sinPhi = Math.sin(phi);
      const cosPhi = Math.cos(phi);

      for (let x = 0; x < W; x++) {
        const u = (x + 0.5) / W;
        const theta = u * Math.PI * 2.0;
        const dirX = -sinPhi * Math.cos(theta);
        const dirY = cosPhi;
        const dirZ = sinPhi * Math.sin(theta);

        const hit = planet.raycastTerrain(
          dirX * outerR,
          dirY * outerR,
          dirZ * outerR,
          -dirX,
          -dirY,
          -dirZ,
          outerR * 1.2,
        );

        const idx = y * W + x;
        const p4 = idx * 4;
        if (hit.hit) {
          const r = Math.hypot(hit.x, hit.y, hit.z);
          this.rawHeights[idx] = r;
          if (r < this.minR) this.minR = r;
          if (r > this.maxR) this.maxR = r;

          const inward = Math.max(planet.voxelSize * 0.18, 0.05);
          const matId = planet.sampleNearestMaterial(
            hit.x - dirX * inward,
            hit.y - dirY * inward,
            hit.z - dirZ * inward,
          );
          const pal = MATERIAL_PALETTE[matId] ?? MATERIAL_PALETTE[MaterialId.Stone];
          const isOcean = r < this.seaLevelR;
          const depthFrac = isOcean ? Math.min(1, (this.seaLevelR - r) / Math.max(0.5, baseR * 0.12)) : 0;

          const latAbs = Math.abs(dirY);
          const relAlt = (r - baseR) / Math.max(0.5, baseR * 0.14);
          let rr = pal.rgb[0];
          let gg = pal.rgb[1];
          let bb = pal.rgb[2];
          let rough = pal.rough;

          if (isOcean) {
            rr = rr * 0.25 + (0.04 + (1 - depthFrac) * 0.08) * 0.75;
            gg = gg * 0.25 + (0.14 + (1 - depthFrac) * 0.26) * 0.75;
            bb = bb * 0.25 + (0.28 + (1 - depthFrac) * 0.34) * 0.75;
            rough = 0.08 + depthFrac * 0.08;
          } else {
            const slope = 1.0 - Math.max(0, hit.nx * dirX + hit.ny * dirY + hit.nz * dirZ);
            if (relAlt > 0.35 || latAbs > 0.84) {
              const snow = Math.min(
                1,
                Math.max((relAlt - 0.35) * 1.4, (latAbs - 0.84) * 5.0) * (1 - slope * 0.8),
              );
              rr = rr + (0.92 - rr) * snow;
              gg = gg + (0.95 - gg) * snow;
              bb = bb + (0.99 - bb) * snow;
              rough = rough + (0.32 - rough) * snow;
            } else if (slope > 0.32) {
              const rock = Math.min(1, (slope - 0.32) * 2.2);
              rr = rr + (0.36 - rr) * rock;
              gg = gg + (0.35 - gg) * rock;
              bb = bb + (0.38 - bb) * rock;
            }
          }

          this.textures.albedoData[p4] = Math.max(0, Math.min(255, Math.round(rr * 255)));
          this.textures.albedoData[p4 + 1] = Math.max(0, Math.min(255, Math.round(gg * 255)));
          this.textures.albedoData[p4 + 2] = Math.max(0, Math.min(255, Math.round(bb * 255)));
          this.textures.albedoData[p4 + 3] = 255;

          this.textures.heightData[p4 + 1] = isOcean ? 255 : 0;
          this.textures.heightData[p4 + 2] = Math.max(0, Math.min(255, Math.round(rough * 255)));
          this.textures.heightData[p4 + 3] = Math.max(0, Math.min(255, Math.round(pal.metal * 255)));

          const glow = pal.glow;
          this.textures.emissiveData[p4] = Math.max(0, Math.min(255, Math.round(pal.rgb[0] * glow * 255)));
          this.textures.emissiveData[p4 + 1] = Math.max(0, Math.min(255, Math.round(pal.rgb[1] * glow * 255)));
          this.textures.emissiveData[p4 + 2] = Math.max(0, Math.min(255, Math.round(pal.rgb[2] * glow * 255)));
          this.textures.emissiveData[p4 + 3] = 255;
        } else {
          this.rawHeights[idx] = this.seaLevelR;
          this.textures.albedoData[p4] = 16;
          this.textures.albedoData[p4 + 1] = 44;
          this.textures.albedoData[p4 + 2] = 84;
          this.textures.albedoData[p4 + 3] = 255;
          this.textures.heightData[p4 + 1] = 255;
          this.textures.heightData[p4 + 2] = 24;
          this.textures.heightData[p4 + 3] = 0;
          this.textures.emissiveData[p4] = 0;
          this.textures.emissiveData[p4 + 1] = 0;
          this.textures.emissiveData[p4 + 2] = 0;
          this.textures.emissiveData[p4 + 3] = 255;
        }
      }

      this.nextRow++;
      rowsDone++;
      if (typeof performance !== 'undefined' && performance.now() - startMs >= maxTimeMs) {
        break;
      }
    }

    if (this.nextRow >= H) {
      const minR = Number.isFinite(this.minR) ? this.minR : baseR * 0.9;
      const maxR = Math.max(minR + 0.05, this.maxR);
      const span = maxR - minR;

      for (let y = 0; y < H; y++) {
        const ym = Math.max(0, y - 1);
        const yp = Math.min(H - 1, y + 1);
        for (let x = 0; x < W; x++) {
          const xm = (x - 1 + W) % W;
          const xp = (x + 1) % W;
          const idx = y * W + x;
          const hNorm = Math.max(0, Math.min(1, (this.rawHeights[idx] - minR) / span));
          this.textures.heightData[idx * 4] = Math.round(hNorm * 255);

          const hL = this.rawHeights[y * W + xm];
          const hR = this.rawHeights[y * W + xp];
          const hD = this.rawHeights[ym * W + x];
          const hU = this.rawHeights[yp * W + x];
          const slopeScale = 1.6 / Math.max(0.08, (baseR * Math.PI * 2) / W);
          const dx = (hL - hR) * slopeScale;
          const dy = (hD - hU) * slopeScale;
          const dz = 1.0;
          const nLen = Math.hypot(dx, dy, dz) || 1;
          const p4 = idx * 4;
          this.textures.normalData[p4] = Math.max(0, Math.min(255, Math.round(((dx / nLen) * 0.5 + 0.5) * 255)));
          this.textures.normalData[p4 + 1] = Math.max(0, Math.min(255, Math.round(((dy / nLen) * 0.5 + 0.5) * 255)));
          this.textures.normalData[p4 + 2] = Math.max(0, Math.min(255, Math.round(((dz / nLen) * 0.5 + 0.5) * 255)));
          this.textures.normalData[p4 + 3] = 255;
        }
      }

      (this.textures as { minRadius: number }).minRadius = minR;
      (this.textures as { maxRadius: number }).maxRadius = maxR;
      this.textures.albedoTex.needsUpdate = true;
      this.textures.normalTex.needsUpdate = true;
      this.textures.heightTex.needsUpdate = true;
      this.textures.emissiveTex.needsUpdate = true;

      this.baking = false;
      this.bakedRevision = planet.voxelRevision;
      this.passId++;
      return { finished: true, minRadius: minR, maxRadius: maxR };
    }

    return {
      finished: false,
      minRadius: this.textures.minRadius,
      maxRadius: this.textures.maxRadius,
    };
  }

  public dispose(): void {
    this.textures.albedoTex.dispose();
    this.textures.normalTex.dispose();
    this.textures.heightTex.dispose();
    this.textures.emissiveTex.dispose();
  }
}

export interface GpuMacroShellVoxelSource {
  readonly axisSize: number;
  readonly worldHalf: number;
  readonly voxelSize: number;
  readonly baseRadius: number;
  readonly densityReadNode: any;
  readonly materialReadNode: any;
}

export const GPU_MACRO_SHELL_WIDTH = 384;
export const GPU_MACRO_SHELL_HEIGHT = 192;

function createMacroStorageTex(width: number, height: number): THREE.StorageTexture {
  const tex = new THREE.StorageTexture(width, height);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Full WebGPU Compute Macro Planet Shell Baker.
 * Raymarches all 384x192 equirectangular spherical texels in parallel directly on GPU
 * from GpuVoxelPipeline storage buffers into zero-readback StorageTextures.
 */
export class GpuMacroShellBaker {
  public readonly width: number;
  public readonly height: number;
  public readonly textures: MacroShellTextures;
  public readonly albedoTex: THREE.StorageTexture;
  public readonly normalTex: THREE.StorageTexture;
  public readonly heightTex: THREE.StorageTexture;
  public readonly emissiveTex: THREE.StorageTexture;

  private readonly rawHeightsAttr: THREE.StorageBufferAttribute;
  private readonly surfacePackAttr: THREE.StorageBufferAttribute;
  private readonly minmaxAtomicAttr: THREE.StorageBufferAttribute;

  private readonly uBaseRadius = uniform(13.0);
  private readonly uSeaLevelR = uniform(12.9);
  private readonly uOuterR = uniform(18.0);

  private readonly resetMinMaxNode: ComputeNode;
  private readonly bakeSurfaceNode: ComputeNode;
  private readonly bakeHeightNormalNode: ComputeNode;

  private bakedRevision = -1;
  private passId = 0;
  private readbackInFlight = false;
  public lastBakeMs = 0;
  public readonly source: GpuMacroShellVoxelSource;

  constructor(
    source: GpuMacroShellVoxelSource,
    width = GPU_MACRO_SHELL_WIDTH,
    height = GPU_MACRO_SHELL_HEIGHT,
  ) {
    this.source = source;
    this.width = Math.max(128, Math.min(1024, Math.floor(width)));
    this.height = Math.max(64, Math.min(512, Math.floor(height)));
    const pixelCount = this.width * this.height;

    this.uBaseRadius.value = source.baseRadius;
    this.uSeaLevelR.value = source.baseRadius * 0.992;
    this.uOuterR.value = Math.max(source.worldHalf * 1.15, source.baseRadius * 1.45);

    this.albedoTex = createMacroStorageTex(this.width, this.height);
    this.normalTex = createMacroStorageTex(this.width, this.height);
    this.heightTex = createMacroStorageTex(this.width, this.height);
    this.emissiveTex = createMacroStorageTex(this.width, this.height);

    const emptyBytes = new Uint8Array(0);
    this.textures = {
      width: this.width,
      height: this.height,
      albedoData: emptyBytes,
      normalData: emptyBytes,
      heightData: emptyBytes,
      emissiveData: emptyBytes,
      albedoTex: this.albedoTex,
      normalTex: this.normalTex,
      heightTex: this.heightTex,
      emissiveTex: this.emissiveTex,
      minRadius: source.baseRadius * 0.9,
      maxRadius: source.baseRadius * 1.1,
    };

    this.rawHeightsAttr = new THREE.StorageBufferAttribute(new Float32Array(pixelCount), 1);
    this.surfacePackAttr = new THREE.StorageBufferAttribute(new Float32Array(pixelCount * 4), 4);
    this.minmaxAtomicAttr = new THREE.StorageBufferAttribute(new Uint32Array([999999999, 0]), 1);

    const rawHeightsWrite = storage(this.rawHeightsAttr, 'float', pixelCount);
    const rawHeightsRead = storage(this.rawHeightsAttr, 'float', pixelCount).toReadOnly();
    const surfacePackWrite = storage(this.surfacePackAttr, 'vec4', pixelCount);
    const surfacePackRead = storage(this.surfacePackAttr, 'vec4', pixelCount).toReadOnly();
    const minmaxAtomic = storage(this.minmaxAtomicAttr, 'uint', 2).toAtomic();
    const minmaxRead = storage(this.minmaxAtomicAttr, 'uint', 2).toReadOnly();

    const wU = uint(this.width);
    const hU = uint(this.height);
    const wF = float(this.width);
    const hF = float(this.height);
    const axisU = uint(source.axisSize);
    const axisSqU = uint(source.axisSize * source.axisSize);
    const axisMaxU = uint(source.axisSize - 1);
    const axisMaxF = float(source.axisSize - 1);
    const halfF = float(source.worldHalf);
    const invStep = float(1.0 / source.voxelSize);
    const voxStepF = float(source.voxelSize);

    const sampleNearestDensity = (pos: any) => {
      const gx = uint(tslClamp(floor(pos.x.add(halfF).mul(invStep).add(0.5)), 0.0, axisMaxF));
      const gy = uint(tslClamp(floor(pos.y.add(halfF).mul(invStep).add(0.5)), 0.0, axisMaxF));
      const gz = uint(tslClamp(floor(pos.z.add(halfF).mul(invStep).add(0.5)), 0.0, axisMaxF));
      return source.densityReadNode.element(gx.add(gy.mul(axisU)).add(gz.mul(axisSqU)));
    };

    const sampleTrilinearDensity = (pos: any) => {
      const gxF = tslClamp(pos.x.add(halfF).mul(invStep), 0.0, axisMaxF);
      const gyF = tslClamp(pos.y.add(halfF).mul(invStep), 0.0, axisMaxF);
      const gzF = tslClamp(pos.z.add(halfF).mul(invStep), 0.0, axisMaxF);
      const x0 = uint(floor(gxF));
      const y0 = uint(floor(gyF));
      const z0 = uint(floor(gzF));
      const x1 = uint(min(floor(gxF).add(1.0), axisMaxF));
      const y1 = uint(min(floor(gyF).add(1.0), axisMaxF));
      const z1 = uint(min(floor(gzF).add(1.0), axisMaxF));
      const fx = gxF.sub(float(x0));
      const fy = gyF.sub(float(y0));
      const fz = gzF.sub(float(z0));

      const at = (ix: any, iy: any, iz: any) =>
        source.densityReadNode.element(ix.add(iy.mul(axisU)).add(iz.mul(axisSqU)));

      const c00 = mix(at(x0, y0, z0), at(x1, y0, z0), fx);
      const c10 = mix(at(x0, y1, z0), at(x1, y1, z0), fx);
      const c01 = mix(at(x0, y0, z1), at(x1, y0, z1), fx);
      const c11 = mix(at(x0, y1, z1), at(x1, y1, z1), fx);
      return mix(mix(c00, c10, fy), mix(c01, c11, fy), fz);
    };

    const sampleNearestMat = (pos: any) => {
      const gx = uint(tslClamp(floor(pos.x.add(halfF).mul(invStep).add(0.5)), 0.0, axisMaxF));
      const gy = uint(tslClamp(floor(pos.y.add(halfF).mul(invStep).add(0.5)), 0.0, axisMaxF));
      const gz = uint(tslClamp(floor(pos.z.add(halfF).mul(invStep).add(0.5)), 0.0, axisMaxF));
      return source.materialReadNode.element(gx.add(gy.mul(axisU)).add(gz.mul(axisSqU)));
    };

    // Pass 0: Reset min/max radial atomics
    this.resetMinMaxNode = Fn(() => {
      If(instanceIndex.equal(uint(0)), () => {
        atomicStore(minmaxAtomic.element(uint(0)), uint(999999999));
      });
      If(instanceIndex.equal(uint(1)), () => {
        atomicStore(minmaxAtomic.element(uint(1)), uint(0));
      });
    })().compute(2, [2]).setName('GpuMacroShellResetMinMax');

    // Pass 1: Parallel spherical raymarch & sRGB->linear PBR albedo/emissive bake
    this.bakeSurfaceNode = Fn(() => {
      const idx = instanceIndex;
      const py = idx.div(wU);
      const px = idx.sub(py.mul(wU));
      const uvCoord = uvec2(px, py);

      const u = float(px).add(0.5).div(wF);
      const v = float(py).add(0.5).div(hF);
      const phi = float(1.0).sub(v).mul(Math.PI);
      const theta = u.mul(Math.PI * 2.0);
      const sinPhi = sin(phi);
      const cosPhi = cos(phi);
      const dir = vec3(sinPhi.negate().mul(cos(theta)), cosPhi, sinPhi.mul(sin(theta)));

      // Intersect ray starting at outerR*dir walking inward (-dir) with voxel AABB
      const ro = dir.mul(this.uOuterR);
      const rd = dir.negate();
      const boxMax = vec3(halfF.sub(voxStepF.mul(0.2)));
      const boxMin = boxMax.negate();
      const invX = float(1.0).div(select(abs(rd.x).lessThan(1e-5), select(rd.x.greaterThanEqual(0.0), float(1e-5), float(-1e-5)), rd.x));
      const invY = float(1.0).div(select(abs(rd.y).lessThan(1e-5), select(rd.y.greaterThanEqual(0.0), float(1e-5), float(-1e-5)), rd.y));
      const invZ = float(1.0).div(select(abs(rd.z).lessThan(1e-5), select(rd.z.greaterThanEqual(0.0), float(1e-5), float(-1e-5)), rd.z));
      const invRd = vec3(invX, invY, invZ);
      const t0v = boxMin.sub(ro).mul(invRd);
      const t1v = boxMax.sub(ro).mul(invRd);
      const tSmall = min(t0v, t1v);
      const tBig = max(t0v, t1v);
      const tStart = max(max(tSmall.x, tSmall.y), max(tSmall.z, float(0.001)));
      const tEnd = min(min(tBig.x, tBig.y), min(tBig.z, this.uOuterR.mul(1.2)));

      const hitFound = float(0.0).toVar();
      const tHit = this.uOuterR.sub(this.uSeaLevelR).toVar();

      If(tEnd.greaterThan(tStart), () => {
        const steps = 48;
        const dtStep = tEnd.sub(tStart).div(float(steps));
        const prevT = tStart.toVar();
        const prevD = sampleNearestDensity(ro.add(rd.mul(tStart))).toVar();

        If(prevD.greaterThan(0.0), () => {
          hitFound.assign(1.0);
          tHit.assign(tStart);
        }).Else(() => {
          const s = uint(1).toVar();
          Loop(steps, () => {
            const curT = tStart.add(float(s).mul(dtStep));
            const curD = sampleNearestDensity(ro.add(rd.mul(curT)));
            If(curD.greaterThan(0.0), () => {
              // Binary bisection refinement using smooth trilinear density field
              const loT = prevT.toVar();
              const hiT = curT.toVar();
              Loop(5, () => {
                const midT = loT.add(hiT).mul(0.5);
                const midD = sampleTrilinearDensity(ro.add(rd.mul(midT)));
                If(midD.greaterThan(0.0), () => {
                  hiT.assign(midT);
                }).Else(() => {
                  loT.assign(midT);
                });
              });
              hitFound.assign(1.0);
              tHit.assign(loT.add(hiT).mul(0.5));
              Break();
            });
            prevT.assign(curT);
            s.addAssign(uint(1));
          });
        });
      });

      const outAlbedoLin = vec3(0.005, 0.025, 0.088).toVar();
      const outEmissiveLin = vec3(0.0, 0.0, 0.0).toVar();
      const outR = this.uSeaLevelR.toVar();
      const outIsOcean = float(1.0).toVar();
      const outRough = float(0.09).toVar();
      const outMetal = float(0.0).toVar();

      If(hitFound.greaterThan(0.5), () => {
        const hitPos = ro.add(rd.mul(tHit));
        const r = length(hitPos);
        outR.assign(r);

        const inward = max(voxStepF.mul(0.28), float(0.06));
        const matU = sampleNearestMat(hitPos.sub(dir.mul(inward)));
        const matF = float(matU);

        // Smooth surface normal from trilinear density gradient
        const eps = max(voxStepF.mul(0.45), float(0.06));
        const gx = sampleTrilinearDensity(hitPos.add(vec3(eps, 0.0, 0.0))).sub(
          sampleTrilinearDensity(hitPos.sub(vec3(eps, 0.0, 0.0))),
        );
        const gy = sampleTrilinearDensity(hitPos.add(vec3(0.0, eps, 0.0))).sub(
          sampleTrilinearDensity(hitPos.sub(vec3(0.0, eps, 0.0))),
        );
        const gz = sampleTrilinearDensity(hitPos.add(vec3(0.0, 0.0, eps))).sub(
          sampleTrilinearDensity(hitPos.sub(vec3(0.0, 0.0, eps))),
        );
        // Density > 0 inside, so outward normal is -grad(density)
        const surfNorm = normalize(vec3(gx, gy, gz).negate().add(dir.mul(0.001)));

        // Match MATERIAL_PALETTE linear/sRGB baseline colors
        const cSoil = vec3(0.188, 0.451, 0.212);
        const cStone = vec3(0.459, 0.490, 0.541);
        const cBasalt = vec3(0.212, 0.231, 0.278);
        const cCrystal = vec3(0.161, 0.820, 0.878);
        const cIce = vec3(0.910, 0.949, 0.988);
        const cSand = vec3(0.749, 0.561, 0.388);
        const cMagma = vec3(1.0, 0.333, 0.0);

        const palCol = mix(cStone, cSoil, smoothstep(0.5, 1.0, matF).mul(float(1.0).sub(smoothstep(1.5, 2.0, matF)))).toVar();
        palCol.assign(mix(palCol, cBasalt, smoothstep(2.5, 3.0, matF).mul(float(1.0).sub(smoothstep(3.5, 4.0, matF)))));
        palCol.assign(mix(palCol, cCrystal, smoothstep(3.5, 4.0, matF).mul(float(1.0).sub(smoothstep(4.5, 5.0, matF)))));
        palCol.assign(mix(palCol, cIce, smoothstep(4.5, 5.0, matF).mul(float(1.0).sub(smoothstep(5.5, 6.0, matF)))));
        palCol.assign(mix(palCol, cSand, smoothstep(5.5, 6.0, matF).mul(float(1.0).sub(smoothstep(6.5, 7.0, matF)))));
        const isMagma = smoothstep(6.5, 7.0, matF);
        palCol.assign(mix(palCol, cMagma, isMagma));

        const isCrystal = smoothstep(3.5, 4.0, matF).mul(float(1.0).sub(smoothstep(4.5, 5.0, matF)));
        const isIce = smoothstep(4.5, 5.0, matF).mul(float(1.0).sub(smoothstep(5.5, 6.0, matF)));
        const palRough = mix(float(0.84), float(0.24), max(isCrystal, isIce)).toVar();
        palRough.assign(mix(palRough, float(0.35), isMagma));
        const palMetal = isCrystal.mul(0.25);
        const palGlow = isCrystal.mul(0.65).add(isMagma.mul(1.55));

        const isOcean = r.lessThan(this.uSeaLevelR);
        outIsOcean.assign(select(isOcean, float(1.0), float(0.0)));

        const baseR = max(this.uBaseRadius, float(0.1));
        const rr = palCol.x.toVar();
        const gg = palCol.y.toVar();
        const bb = palCol.z.toVar();
        const roughV = palRough.toVar();

        If(isOcean, () => {
          const depthFrac = tslClamp(this.uSeaLevelR.sub(r).div(max(float(0.5), baseR.mul(0.12))), 0.0, 1.0);
          rr.assign(rr.mul(0.25).add(float(0.04).add(float(1.0).sub(depthFrac).mul(0.08)).mul(0.75)));
          gg.assign(gg.mul(0.25).add(float(0.14).add(float(1.0).sub(depthFrac).mul(0.26)).mul(0.75)));
          bb.assign(bb.mul(0.25).add(float(0.28).add(float(1.0).sub(depthFrac).mul(0.34)).mul(0.75)));
          roughV.assign(float(0.08).add(depthFrac.mul(0.08)));
        }).Else(() => {
          const latAbs = abs(dir.y);
          const relAlt = r.sub(baseR).div(max(float(0.5), baseR.mul(0.14)));
          const slope = float(1.0).sub(max(float(0.0), dot(surfNorm, dir)));
          If(relAlt.greaterThan(0.35).or(latAbs.greaterThan(0.84)), () => {
            const snow = tslClamp(
              max(relAlt.sub(0.35).mul(1.4), latAbs.sub(0.84).mul(5.0)).mul(float(1.0).sub(slope.mul(0.8))),
              0.0,
              1.0,
            );
            rr.assign(mix(rr, float(0.92), snow));
            gg.assign(mix(gg, float(0.95), snow));
            bb.assign(mix(bb, float(0.99), snow));
            roughV.assign(mix(roughV, float(0.32), snow));
          }).ElseIf(slope.greaterThan(0.32), () => {
            const rock = tslClamp(slope.sub(0.32).mul(2.2), 0.0, 1.0);
            rr.assign(mix(rr, float(0.36), rock));
            gg.assign(mix(gg, float(0.35), rock));
            bb.assign(mix(bb, float(0.38), rock));
          });
        });

        // StorageTexture uses NoColorSpace -> convert sRGB-authored material RGB to linear
        outAlbedoLin.assign(pow(tslClamp(vec3(rr, gg, bb), 0.0, 1.0), vec3(2.2)));
        outEmissiveLin.assign(pow(tslClamp(palCol.mul(palGlow), 0.0, 1.0), vec3(2.2)));
        outRough.assign(roughV);
        outMetal.assign(palMetal);
      });

      rawHeightsWrite.element(idx).assign(outR);
      surfacePackWrite.element(idx).assign(vec4(outIsOcean, outRough, outMetal, 0.0));
      const rMm = uint(tslClamp(outR.mul(1000.0), 1.0, 999999000.0));
      atomicMin(minmaxAtomic.element(uint(0)), rMm);
      atomicMax(minmaxAtomic.element(uint(1)), rMm);

      textureStore(this.albedoTex, uvCoord, vec4(outAlbedoLin, 1.0)).toWriteOnly();
      textureStore(this.emissiveTex, uvCoord, vec4(outEmissiveLin, 1.0)).toWriteOnly();
    })().compute(pixelCount, [64]).setName('GpuMacroShellSurfaceBake');

    // Pass 2: Normalized radial heightmap + tangent-space relief normal map bake
    this.bakeHeightNormalNode = Fn(() => {
      const idx = instanceIndex;
      const py = idx.div(wU);
      const px = idx.sub(py.mul(wU));
      const uvCoord = uvec2(px, py);

      const minR = float(minmaxRead.element(uint(0))).div(1000.0);
      const maxR = max(minR.add(0.05), float(minmaxRead.element(uint(1))).div(1000.0));
      const span = maxR.sub(minR);

      const xm = px.add(wU).sub(uint(1)).mod(wU);
      const xp = px.add(uint(1)).mod(wU);
      const ym = select(py.greaterThan(uint(0)), py.sub(uint(1)), uint(0));
      const yp = uint(min(float(py).add(1.0), hF.sub(1.0)));

      const hC = rawHeightsRead.element(idx);
      const hL = rawHeightsRead.element(py.mul(wU).add(xm));
      const hR = rawHeightsRead.element(py.mul(wU).add(xp));
      const hD = rawHeightsRead.element(ym.mul(wU).add(px));
      const hUVal = rawHeightsRead.element(yp.mul(wU).add(px));

      const hNorm = tslClamp(hC.sub(minR).div(span), 0.0, 1.0);
      const pack = surfacePackRead.element(idx);
      textureStore(this.heightTex, uvCoord, vec4(hNorm, pack.x, pack.y, pack.z)).toWriteOnly();

      const slopeScale = float(1.6).div(max(float(0.08), this.uBaseRadius.mul(Math.PI * 2.0).div(wF)));
      const nVec = normalize(vec3(hL.sub(hR).mul(slopeScale), hD.sub(hUVal).mul(slopeScale), float(1.0)));
      textureStore(
        this.normalTex,
        uvCoord,
        vec4(nVec.mul(0.5).add(0.5), 1.0),
      ).toWriteOnly();
    })().compute(pixelCount, [64]).setName('GpuMacroShellHeightNormalBake');
  }

  public get lastBakedRevision(): number {
    return this.bakedRevision;
  }

  public get currentPassId(): number {
    return this.passId;
  }

  public bake(
    renderer: THREE.WebGPURenderer,
    voxelRevision: number,
    seaLevelR?: number,
    onBoundsReady?: (minRadius: number, maxRadius: number) => void,
  ): boolean {
    const baseR = this.source.baseRadius;
    this.uBaseRadius.value = baseR;
    this.uSeaLevelR.value = seaLevelR ?? baseR * 0.992;
    this.uOuterR.value = Math.max(this.source.worldHalf * 1.15, baseR * 1.45);

    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    try {
      renderer.compute([
        this.resetMinMaxNode,
        this.bakeSurfaceNode,
        this.bakeHeightNormalNode,
      ]);
      this.bakedRevision = voxelRevision;
      this.passId++;
      this.lastBakeMs = typeof performance !== 'undefined' ? performance.now() - t0 : 0;

      if (!this.readbackInFlight) {
        this.readbackInFlight = true;
        void renderer
          .getArrayBufferAsync(this.minmaxAtomicAttr)
          .then((buf) => {
            const u = new Uint32Array(buf);
            const rawMin = (u[0] ?? 0) / 1000.0;
            const rawMax = (u[1] ?? 0) / 1000.0;
            const safeMin = rawMin > 0.1 && rawMin < 1e6 ? rawMin : baseR * 0.9;
            const safeMax = Math.max(safeMin + 0.05, rawMax > 0.1 && rawMax < 1e6 ? rawMax : baseR * 1.1);
            (this.textures as { minRadius: number }).minRadius = safeMin;
            (this.textures as { maxRadius: number }).maxRadius = safeMax;
            onBoundsReady?.(safeMin, safeMax);
          })
          .catch(() => {
            // Safe ignore on dispose
          })
          .finally(() => {
            this.readbackInFlight = false;
          });
      }
      return true;
    } catch {
      return false;
    }
  }

  public dispose(): void {
    this.albedoTex.dispose();
    this.normalTex.dispose();
    this.heightTex.dispose();
    this.emissiveTex.dispose();
  }
}

/**
 * Creates the single-draw-call high-detail spherical macro planet shell holding
 * 4 completely distinct materials + a BackSide inverted-hull cartoon ink outline mesh.
 */
export function createMacroPlanetShell(opts: {
  textures: MacroShellTextures;
  baseRadius: number;
  visualStyleNode: any;
  sunDirNode: any;
  cutawayActiveNode: any;
  initialStyle?: VisualStyleMode;
}): MacroPlanetShellHandle {
  const geo = new THREE.SphereGeometry(1, 160, 80);

  const opacityNode = uniform(0.0);
  const radiusBaseNode = uniform(opts.baseRadius);
  const dispScaleNode = uniform(opts.baseRadius * 0.08);
  const seaLevelNode = uniform(opts.baseRadius * 0.992);

  const hTex = texture(opts.textures.heightTex, uv());
  const aTex = texture(opts.textures.albedoTex, uv());
  const nTex = texture(opts.textures.normalTex, uv());
  const eTex = texture(opts.textures.emissiveTex, uv());

  const displacedPos = Fn(() => {
    const dir = normalize(positionLocal);
    const hVal = texture(opts.textures.heightTex, uv()).level(float(0)).r;
    const rad = radiusBaseNode.add(hVal.mul(dispScaleNode));
    return dir.mul(rad);
  });

  const makeCutawayOpacity = () =>
    Fn(() => {
      const inCutaway = opts.cutawayActiveNode
        .greaterThan(0.5)
        .and(positionWorld.x.greaterThan(0.0))
        .and(positionWorld.y.greaterThan(0.0))
        .and(positionWorld.z.greaterThan(0.0));
      return select(inCutaway, float(0.0), opacityNode);
    })();

  // 1. Original PBR macro shell
  const originalMat = new THREE.MeshPhysicalNodeMaterial();
  originalMat.positionNode = displacedPos();
  originalMat.colorNode = Fn(() => {
    const baseRgb = aTex.rgb;
    const oceanMask = hTex.g;
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const n = normalize(normalWorld);
    const sunDir = normalize(opts.sunDirNode);
    const nDotV = tslClamp(dot(n, viewDir), 0.0, 1.0);
    const fresnel = pow(float(1.0).sub(nDotV), float(3.2));
    const refl = n.mul(nDotV.mul(2.0)).sub(viewDir);
    const oceanGlint = pow(max(0.0, dot(refl, sunDir)), float(72.0)).mul(oceanMask).mul(0.75);
    const nPerturb = nTex.rgb.mul(2.0).sub(1.0);
    const reliefShade = tslClamp(float(0.88).add(nPerturb.x.mul(0.24)).add(nPerturb.y.mul(0.24)), 0.65, 1.25);
    return baseRgb
      .mul(reliefShade)
      .add(color(0xfff4d6).mul(oceanGlint))
      .add(color(0x6fb8ff).mul(fresnel.mul(0.28).mul(oceanMask.mul(0.6).add(0.4))))
      .saturate();
  })();
  originalMat.roughnessNode = hTex.b;
  originalMat.metalnessNode = hTex.a;
  originalMat.emissiveNode = eTex.rgb;
  originalMat.opacityNode = makeCutawayOpacity();
  originalMat.transparent = true;
  originalMat.depthWrite = true;
  originalMat.alphaTest = 0.04;

  // 2. Cartoon NPR unlit MeshBasicNodeMaterial (3-band cel + comic halftone dots + anime glint)
  const cartoonMat = new THREE.MeshBasicNodeMaterial();
  cartoonMat.positionNode = displacedPos();
  cartoonMat.colorNode = Fn(() => {
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const n = normalize(normalWorld);
    const sunDir = normalize(opts.sunDirNode);
    const cel = buildCartoonNprColorNode({
      baseRgb: aTex.rgb,
      worldNormal: n,
      viewDir,
      sunDir,
      oceanMask: hTex.g,
    });
    return cel.add(eTex.rgb.mul(1.25)).saturate();
  })();
  cartoonMat.opacityNode = makeCutawayOpacity();
  cartoonMat.transparent = true;
  cartoonMat.depthWrite = true;
  cartoonMat.alphaTest = 0.04;

  // 3. Cinematic Epic dramatic MeshPhysicalNodeMaterial (strata + chiaroscuro + golden rim + mirror ocean)
  const cinematicMat = new THREE.MeshPhysicalNodeMaterial();
  cinematicMat.positionNode = displacedPos();
  cinematicMat.colorNode = Fn(() => {
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const n = normalize(normalWorld);
    const sunDir = normalize(opts.sunDirNode);
    const nPerturb = nTex.rgb.mul(2.0).sub(1.0);
    const relief = tslClamp(float(0.84).add(nPerturb.x.mul(0.42)).add(nPerturb.y.mul(0.42)), 0.55, 1.38);
    return buildCinematicEpicColorNode({
      baseRgb: aTex.rgb.mul(relief),
      worldNormal: n,
      viewDir,
      sunDir,
      worldPos: positionWorld,
      oceanMask: hTex.g,
    });
  })();
  cinematicMat.roughnessNode = mix(hTex.b, float(0.05), hTex.g);
  cinematicMat.metalnessNode = mix(hTex.a, float(0.38), hTex.g);
  cinematicMat.clearcoatNode = hTex.g;
  cinematicMat.clearcoatRoughnessNode = float(0.04);
  cinematicMat.emissiveNode = Fn(() => {
    const n = normalize(normalWorld);
    const sunDir = normalize(opts.sunDirNode);
    const nightMask = smoothstep(0.18, -0.25, dot(n, sunDir));
    return eTex.rgb.mul(vec3(1.5, 0.85, 0.45)).mul(float(0.6).add(nightMask.mul(1.8)));
  })();
  cinematicMat.opacityNode = makeCutawayOpacity();
  cinematicMat.transparent = true;
  cinematicMat.depthWrite = true;
  cinematicMat.alphaTest = 0.04;

  // 4. Physically Realistic radiative transfer MeshPhysicalNodeMaterial (Oren-Nayar + Beer-Lambert + Fresnel ocean)
  const realisticMat = new THREE.MeshPhysicalNodeMaterial();
  realisticMat.positionNode = displacedPos();
  realisticMat.colorNode = Fn(() => {
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const n = normalize(normalWorld);
    const sunDir = normalize(opts.sunDirNode);
    const nPerturb = nTex.rgb.mul(2.0).sub(1.0);
    const relief = tslClamp(float(0.92).add(nPerturb.x.mul(0.18)).add(nPerturb.y.mul(0.18)), 0.72, 1.18);
    return buildRealisticRadiativeColorNode({
      baseRgb: aTex.rgb.mul(relief),
      worldNormal: n,
      viewDir,
      sunDir,
      roughness: hTex.b,
      oceanMask: hTex.g,
    });
  })();
  realisticMat.roughnessNode = mix(max(float(0.65), hTex.b), float(0.06), hTex.g);
  realisticMat.metalnessNode = float(0.02);
  realisticMat.clearcoatNode = hTex.g.mul(0.92);
  realisticMat.clearcoatRoughnessNode = float(0.05);
  realisticMat.emissiveNode = Fn(() => {
    const n = normalize(normalWorld);
    const sunDir = normalize(opts.sunDirNode);
    const nightMask = smoothstep(0.12, -0.18, dot(n, sunDir));
    return eTex.rgb.mul(nightMask.mul(1.35));
  })();
  realisticMat.opacityNode = makeCutawayOpacity();
  realisticMat.transparent = true;
  realisticMat.depthWrite = true;
  realisticMat.alphaTest = 0.04;

  // Dedicated Inverted-Hull BackSide Outline Shell (Cartoon NPR mode only!)
  const outlineMat = new THREE.MeshBasicNodeMaterial();
  outlineMat.side = THREE.BackSide;
  outlineMat.colorNode = color(0x090d1a);
  outlineMat.positionNode = Fn(() => {
    const dir = normalize(positionLocal);
    const hVal = texture(opts.textures.heightTex, uv()).level(float(0)).r;
    const rad = radiusBaseNode.add(hVal.mul(dispScaleNode)).add(radiusBaseNode.mul(0.018));
    return dir.mul(rad);
  })();
  outlineMat.opacityNode = makeCutawayOpacity();
  outlineMat.transparent = true;
  outlineMat.depthWrite = true;
  outlineMat.alphaTest = 0.04;

  const mats: Record<VisualStyleMode, THREE.Material> = {
    original: originalMat,
    cartoon: cartoonMat,
    cinematic: cinematicMat,
    realistic: realisticMat,
  };

  let activeStyle: VisualStyleMode = opts.initialStyle ?? 'original';
  const mesh = new THREE.Mesh(geo, mats[activeStyle]);
  mesh.name = 'macro_planet_shell';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = true;
  mesh.visible = false;
  mesh.renderOrder = -1;

  const outlineMesh = new THREE.Mesh(geo, outlineMat);
  outlineMesh.name = 'macro_planet_shell_cartoon_outline';
  outlineMesh.castShadow = false;
  outlineMesh.receiveShadow = false;
  outlineMesh.frustumCulled = true;
  outlineMesh.visible = false;
  outlineMesh.renderOrder = -2;

  return {
    mesh,
    outlineMesh,
    textures: opts.textures,
    opacityNode,
    radiusBaseNode,
    dispScaleNode,
    seaLevelNode,
    setStyle(mode: VisualStyleMode) {
      activeStyle = mode;
      mesh.material = mats[mode];
      mesh.receiveShadow = mode !== 'cartoon';
    },
    dispose() {
      geo.dispose();
      originalMat.dispose();
      cartoonMat.dispose();
      cinematicMat.dispose();
      realisticMat.dispose();
      outlineMat.dispose();
    },
  };
}
