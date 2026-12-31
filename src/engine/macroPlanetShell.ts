// High-Detail Baked Macro Planet Shell & 4-Mode Unified TSL Visual Style Pipeline
// Solves distant LOD ugliness & draw-call overhead by baking live VoxelPlanet surface
// relief, Sobel normals, material albedo, roughness/ocean mask, and thermal emissive glow
// into a single GPU-displaced spherical macro shell (1 Draw Call) with smooth cross-fading.

import * as THREE from 'three/webgpu';
import {
  Fn,
  cameraPosition,
  clamp as tslClamp,
  color,
  dot,
  float,
  floor,
  max,
  mix,
  normalize,
  normalWorld,
  positionLocal,
  positionWorld,
  pow,
  select,
  sin,
  smoothstep,
  texture,
  uniform,
  uv,
  vec3,
} from 'three/tsl';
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
  readonly desc: string;
  readonly accentHex: string;
}

export const VISUAL_STYLE_OPTIONS: ReadonlyArray<VisualStyleMeta> = [
  {
    id: 'original',
    label: '原版默认',
    shortLabel: '原版',
    desc: '完整保留现有体素 PBR 着色效果，零视觉改动',
    accentHex: '#94a3b8',
  },
  {
    id: 'cartoon',
    label: '卡通渲染版',
    shortLabel: '卡通',
    desc: '3阶色带明暗、鲜明生态饱和度、锐利边缘轮廓光',
    accentHex: '#38bdf8',
  },
  {
    id: 'cinematic',
    label: '电影史诗版',
    shortLabel: '电影',
    desc: '高对比暖日冷影调色、强化山脊浮雕与空气透视雾',
    accentHex: '#f59e0b',
  },
  {
    id: 'realistic',
    label: '物理真实版',
    shortLabel: '真实',
    desc: '能量守恒微法线细节、瑞利大气散射与海面菲涅尔反光',
    accentHex: '#10b981',
  },
];

export function resolveVisualStyleMode(raw: unknown): VisualStyleMode {
  if (raw === 'cartoon' || raw === 'cinematic' || raw === 'realistic' || raw === 'original') {
    return raw;
  }
  return 'original';
}

export function getVisualStyleMeta(mode: VisualStyleMode): VisualStyleMeta {
  return VISUAL_STYLE_OPTIONS.find((o) => o.id === mode) ?? VISUAL_STYLE_OPTIONS[0];
}

export interface MacroShellTextures {
  readonly width: number;
  readonly height: number;
  readonly albedoData: Uint8Array;
  readonly normalData: Uint8Array;
  readonly heightData: Uint8Array;
  readonly emissiveData: Uint8Array;
  readonly albedoTex: THREE.DataTexture;
  readonly normalTex: THREE.DataTexture;
  readonly heightTex: THREE.DataTexture;
  readonly emissiveTex: THREE.DataTexture;
  readonly minRadius: number;
  readonly maxRadius: number;
}

export interface MacroPlanetShellHandle {
  readonly mesh: THREE.Mesh;
  readonly material: THREE.MeshPhysicalNodeMaterial;
  readonly textures: MacroShellTextures;
  readonly opacityNode: { value: number };
  readonly radiusBaseNode: { value: number };
  readonly dispScaleNode: { value: number };
  readonly seaLevelNode: { value: number };
  dispose(): void;
}

/**
 * Pure TSL 4-mode visual style color grading & lighting stylizer.
 * Controlled at runtime via a single float uniform (0=original, 1=cartoon, 2=cinematic, 3=realistic)
 * with zero shader recompilation when switching styles.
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
  const n = normalize(worldNormal);
  const v = normalize(viewDir);
  const l = normalize(sunDir);
  const nDotL = tslClamp(dot(n, l), 0.0, 1.0);
  const nDotV = tslClamp(dot(n, v), 0.0, 1.0);
  const fresnel = pow(float(1.0).sub(nDotV), float(3.2));

  // Style masks (branchless GPU weights)
  const isCartoon = smoothstep(0.5, 1.0, styleModeNode).mul(
    float(1.0).sub(smoothstep(1.5, 2.0, styleModeNode)),
  );
  const isCinematic = smoothstep(1.5, 2.0, styleModeNode).mul(
    float(1.0).sub(smoothstep(2.5, 3.0, styleModeNode)),
  );
  const isRealistic = smoothstep(2.5, 3.0, styleModeNode);

  // 1. CARTOON / CEL: quantized 3-band ramp + saturation pop + crisp silhouette rim
  const luma = dot(baseRgb, vec3(0.299, 0.587, 0.114));
  const boosted = mix(vec3(luma), baseRgb, float(1.38)).saturate();
  const celBand = floor(nDotL.mul(3.0).add(0.35)).div(3.0);
  const celTint = mix(vec3(0.52, 0.60, 0.85), vec3(1.14, 1.12, 1.05), celBand);
  const inkRim = smoothstep(0.58, 0.78, fresnel);
  const cartoonRimHighlight = smoothstep(0.45, 0.82, fresnel).mul(smoothstep(0.05, 0.55, nDotL));
  const cartoonCol = mix(boosted.mul(celTint), vec3(0.06, 0.09, 0.16), inkRim.mul(0.55))
    .add(color(0xbae6fd).mul(cartoonRimHighlight.mul(0.28)))
    .saturate();

  // 2. CINEMATIC: high-contrast warm key / cool shadow grade + dramatic backlight rim
  const cinemaCurve = pow(max(baseRgb, vec3(0.0001)), vec3(1.18)).mul(1.08);
  const shadowGrade = mix(vec3(0.76, 0.86, 1.08), vec3(1.10, 1.03, 0.94), smoothstep(0.05, 0.75, nDotL));
  const backRim = pow(float(1.0).sub(nDotV), float(3.8)).mul(
    smoothstep(0.0, 0.6, float(1.0).sub(nDotL).add(0.25)),
  );
  const cinemaCol = cinemaCurve
    .mul(shadowGrade)
    .add(color(0xfde68a).mul(backRim.mul(0.26)))
    .saturate();

  // 3. PHYSICALLY REALISTIC: balanced albedo, Rayleigh horizon scatter & warm terminator
  const rayleighBlue = color(opts.atmosphereColorHex ?? 0x5aa8ff);
  const terminatorWarm = color(0xff9c5a);
  const terminatorBand = smoothstep(0.0, 0.22, nDotL).mul(float(1.0).sub(smoothstep(0.22, 0.52, nDotL)));
  const atmosScatter = fresnel.mul(mix(rayleighBlue.mul(0.32), terminatorWarm.mul(0.42), terminatorBand));
  const realCol = baseRgb
    .mul(mix(vec3(0.92, 0.95, 1.0), vec3(1.04, 1.01, 0.98), nDotL))
    .add(atmosScatter.mul(smoothstep(0.0, 0.4, nDotL.add(0.18))))
    .saturate();

  let out = baseRgb;
  out = mix(out, cartoonCol, isCartoon);
  out = mix(out, cinemaCol, isCinematic);
  out = mix(out, realCol, isRealistic);
  return out;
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

  /**
   * Advances baking by at most `maxRows` rows or `maxTimeMs` ms.
   * Returns finished: true on the exact frame the full texture set uploads to GPU.
   */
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

/**
 * Creates the single-draw-call high-detail spherical macro planet shell mesh
 * that seamlessly takes over at mid/far orbit & Cosmos distances.
 */
export function createMacroPlanetShell(opts: {
  textures: MacroShellTextures;
  baseRadius: number;
  visualStyleNode: any;
  sunDirNode: any;
  cutawayActiveNode: any;
}): MacroPlanetShellHandle {
  const geo = new THREE.SphereGeometry(1, 160, 80);
  const mat = new THREE.MeshPhysicalNodeMaterial();

  const opacityNode = uniform(0.0);
  const radiusBaseNode = uniform(opts.baseRadius);
  const dispScaleNode = uniform(opts.baseRadius * 0.08);
  const seaLevelNode = uniform(opts.baseRadius * 0.992);

  const hTex = texture(opts.textures.heightTex, uv());
  const aTex = texture(opts.textures.albedoTex, uv());
  const nTex = texture(opts.textures.normalTex, uv());
  const eTex = texture(opts.textures.emissiveTex, uv());

  // GPU Vertex radial terrain displacement with explicit level(float(0)) for WGSL vertex validity
  mat.positionNode = Fn(() => {
    const dir = normalize(positionLocal);
    const hVal = texture(opts.textures.heightTex, uv()).level(float(0)).r;
    const rad = radiusBaseNode.add(hVal.mul(dispScaleNode));
    return dir.mul(rad);
  })();

  mat.colorNode = Fn(() => {
    const baseRgb = aTex.rgb;
    const oceanMask = hTex.g;
    const viewDir = normalize(cameraPosition.sub(positionWorld));
    const n = normalize(normalWorld);
    const sunDir = normalize(opts.sunDirNode);
    const nDotV = tslClamp(dot(n, viewDir), 0.0, 1.0);
    const fresnel = pow(float(1.0).sub(nDotV), float(3.2));
    const refl = n.mul(nDotV.mul(2.0)).sub(viewDir);
    const oceanGlint = pow(max(0.0, dot(refl, sunDir)), float(72.0))
      .mul(oceanMask)
      .mul(0.75);

    const nPerturb = nTex.rgb.mul(2.0).sub(1.0);
    const reliefShade = tslClamp(float(0.88).add(nPerturb.x.mul(0.24)).add(nPerturb.y.mul(0.24)), 0.65, 1.25);

    const p = positionWorld;
    const macroWave = sin(p.x.mul(0.62)).mul(sin(p.y.mul(0.68))).mul(sin(p.z.mul(0.58))).mul(0.035);
    const enriched = baseRgb
      .mul(reliefShade.add(macroWave))
      .add(color(0xfff4d6).mul(oceanGlint))
      .add(color(0x6fb8ff).mul(fresnel.mul(0.28).mul(oceanMask.mul(0.6).add(0.4))));

    return applyVisualStyleTsl({
      baseRgb: enriched.saturate(),
      worldNormal: n,
      viewDir,
      sunDir,
      styleModeNode: opts.visualStyleNode,
    });
  })();

  mat.roughnessNode = hTex.b;
  mat.metalnessNode = hTex.a;
  mat.emissiveNode = Fn(() => {
    const n = normalize(normalWorld);
    const sunDir = normalize(opts.sunDirNode);
    const nightMask = smoothstep(0.18, -0.22, dot(n, sunDir));
    return eTex.rgb.mul(float(0.45).add(nightMask.mul(1.1)));
  })();

  mat.opacityNode = Fn(() => {
    const inCutaway = opts.cutawayActiveNode
      .greaterThan(0.5)
      .and(positionWorld.x.greaterThan(0.0))
      .and(positionWorld.y.greaterThan(0.0))
      .and(positionWorld.z.greaterThan(0.0));
    return select(inCutaway, float(0.0), opacityNode);
  })();

  mat.transparent = true;
  mat.depthWrite = true;
  mat.side = THREE.FrontSide;
  mat.alphaTest = 0.04;

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'macro_planet_shell';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = true;
  mesh.visible = false;
  mesh.renderOrder = -1;

  return {
    mesh,
    material: mat,
    textures: opts.textures,
    opacityNode,
    radiusBaseNode,
    dispScaleNode,
    seaLevelNode,
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}
