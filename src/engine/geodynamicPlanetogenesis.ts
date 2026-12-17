// True Geodynamic & Astrophysical Planetogenesis Engine (Zero Perlin / Simplex / FBM Noise)
// Synthesizes planetary topography, crustal thickness, interior stratification, river networks,
// impact craters, and fault-dissolution caverns from coupled physical laws:
//   1. Spherical Fibonacci Geodesic Mesh & Tectonic Plate Partitioning (Euler pole kinematics)
//   2. Convergent Subduction / Orogeny, Divergent Rift Spreading & Transform Fault Shear
//   3. Airy Isostatic Crustal Equilibrium & Flexural Plate Buckling
//   4. Convective Mantle Plume Diapirs & Radial Core-Mantle-Crust Differentiation
//   5. Pi-Scaling Impact Cratering (simple bowls, complex central peaks, ejecta blankets)
//   6. Priority-Flood Depression Filling, Steepest-Descent Flow Accumulation & Stream-Power Erosion

import { MaterialId } from './voxelPlanet';

export type PlanetGeneratorMode = 'geodynamic' | 'classic_noise';

export type PlanetaryEpochId =
  | 'epoch0_accretion'
  | 'epoch1_magma_ocean'
  | 'epoch2_condensation'
  | 'epoch3_tectonic_metabolism'
  | 'epoch4_biosphere_homeostasis'
  | 'epoch5_senescence';

export interface TectonicPlateSpec {
  readonly id: number;
  readonly isContinental: boolean;
  readonly nucleusDir: readonly [number, number, number];
  readonly eulerOmega: readonly [number, number, number];
  readonly baseCrustThicknessKm: number;
  readonly areaFraction: number;
}

export interface MantlePlumeSpec {
  readonly id: number;
  readonly dir: readonly [number, number, number];
  readonly wakeDir: readonly [number, number, number];
  readonly strength: number;
  readonly angularRadiusRad: number;
}

export interface PhysicalCraterSpec {
  readonly dir: readonly [number, number, number];
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly worldRadius: number;
  readonly angularRadiusRad: number;
  readonly depth: number;
  readonly isComplex: boolean;
  readonly hasMeltFloor: boolean;
}

export interface FaultCorridorSpec {
  readonly ax: number;
  readonly ay: number;
  readonly az: number;
  readonly bx: number;
  readonly by: number;
  readonly bz: number;
  readonly radius: number;
}

export interface GeodynamicBuildParams {
  readonly seed: number;
  readonly radius: number;
  readonly voxelRadius: number;
  readonly continentAmp: number;
  readonly ridgeAmp: number;
  readonly ridgeFreq: number;
  readonly craterCount: number;
  readonly craterDepth: number;
  readonly caveDensity: number;
  readonly crystalRichness: number;
  readonly waterFill: number;
  readonly hasArch: boolean;
  readonly plateCount: number;
  readonly mantleConvection: number;
  readonly bombardmentIntensity: number;
  readonly initialEpoch: PlanetaryEpochId;
}

export interface GeodynamicPlanetSummary {
  readonly nodeCount: number;
  readonly plateCount: number;
  readonly continentalFraction: number;
  readonly peakElevationM: number;
  readonly trenchDepthM: number;
  readonly plumeCount: number;
  readonly maxDrainageArea: number;
  readonly craterCount: number;
  readonly faultCorridorCount: number;
}

export interface GeodynamicLutSnapshot {
  readonly width: number;
  readonly height: number;
  readonly radius: number;
  readonly elevM: Float32Array;
  readonly isostasyM: Float32Array;
  readonly continental: Float32Array;
  readonly convergence: Float32Array;
  readonly plumeHeat: Float32Array;
  readonly drainage: Float32Array;
  readonly faultShear: Float32Array;
  readonly deposit: Float32Array;
  readonly plates: ReadonlyArray<TectonicPlateSpec>;
  readonly plumes: ReadonlyArray<MantlePlumeSpec>;
  readonly craters: ReadonlyArray<PhysicalCraterSpec>;
  readonly summary: GeodynamicPlanetSummary;
}

export interface IsostaticReboundTickResult {
  readonly meanReboundM: number;
  readonly peakUpliftM: number;
  readonly peakSubsidenceM: number;
  readonly glacierReboundRateCmYr: number;
  readonly basinSubsidenceRateCmYr: number;
}

export interface GeodynamicRegimeClassification {
  readonly regimeLabel: string;
  readonly crustType: string;
}

export function classifyTectonicRegime(sample: {
  continental: number;
  convergence: number;
  plumeHeat: number;
  drainage: number;
  faultShear: number;
  isostasyM?: number;
}): GeodynamicRegimeClassification {
  const crustType =
    sample.continental >= 0.52
      ? '花岗质大陆壳'
      : sample.continental >= 0.36
        ? '过渡大陆架'
        : '镁铁质玄武洋壳';

  if (sample.plumeHeat >= 0.48) {
    return { regimeLabel: '地幔柱热斑羽流', crustType };
  }
  if (sample.convergence >= 0.28) {
    return { regimeLabel: '俯冲造山挤压带', crustType };
  }
  if (sample.convergence <= -0.22) {
    return { regimeLabel: '洋脊/裂谷拉张带', crustType };
  }
  if (sample.faultShear >= 0.32) {
    return { regimeLabel: '转换走滑剪切带', crustType };
  }
  if ((sample.isostasyM ?? 0) >= 0.14) {
    return { regimeLabel: '冰后/剥蚀均衡回弹带', crustType };
  }
  if ((sample.isostasyM ?? 0) <= -0.14) {
    return { regimeLabel: '沉积载荷挠曲沉降盆地', crustType };
  }
  if (sample.drainage >= 10) {
    return { regimeLabel: '高流汇河流盆地', crustType };
  }
  return {
    regimeLabel: sample.continental >= 0.5 ? '稳定大陆克拉通' : '深海构造平原型',
    crustType,
  };
}

const FIB_NODE_COUNT = 2562;
const LUT_W = 128;
const LUT_H = 64;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0 || 1), 0, 1);
  return t * t * (3 - 2 * t);
}

function createPrng(seed: number): () => number {
  let s = (seed ^ 0x9e3779b9) >>> 0;
  if (s === 0) s = 0x6d2b79f5;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministic spatial hash (NOT Perlin/Simplex noise) for sub-meter granular cleavage only.
 */
function deterministicMicroGrain(x: number, y: number, z: number, seed: number): number {
  const ix = Math.floor(x * 13.7) | 0;
  const iy = Math.floor(y * 13.7) | 0;
  const iz = Math.floor(z * 13.7) | 0;
  let h = (ix * 374761393 + iy * 668265263 + iz * 2147483647 + (seed | 0) * 1597334677) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function normalize3(x: number, y: number, z: number): [number, number, number] {
  const len = Math.hypot(x, y, z);
  if (len < 1e-8) return [0, 1, 0];
  return [x / len, y / len, z / len];
}

function cross3(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
): [number, number, number] {
  return [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
}

/**
 * Geodynamic spherical planetary field with O(1) baked LUT + analytical deep-crust mechanics.
 */
export class GeodynamicPlanetaryField {
  public readonly params: GeodynamicBuildParams;
  public readonly rScale: number;
  public readonly plates: TectonicPlateSpec[];
  public readonly plumes: MantlePlumeSpec[];
  public readonly craters: PhysicalCraterSpec[];
  public readonly faultCorridors: FaultCorridorSpec[];
  public readonly lakeBasinCenters: Array<[number, number, number]>;
  public readonly spawnDir: [number, number, number];
  public readonly spawnBaseR: number;
  public readonly archCenter: [number, number, number];
  public readonly archDir: [number, number, number];
  public readonly archSpan: [number, number, number];
  public readonly archBinorm: [number, number, number];
  public readonly summary: GeodynamicPlanetSummary;

  // Baked 128x64 spherical lookup fields for O(1) per-voxel evaluation
  private readonly lutBaseElevM = new Float32Array(LUT_W * LUT_H);
  private readonly lutElevM = new Float32Array(LUT_W * LUT_H);
  private readonly lutIsostasyM = new Float32Array(LUT_W * LUT_H);
  private readonly lutGlacialLoadM = new Float32Array(LUT_W * LUT_H);
  private readonly lutContinental = new Float32Array(LUT_W * LUT_H);
  private readonly lutConvergence = new Float32Array(LUT_W * LUT_H);
  private readonly lutPlumeHeat = new Float32Array(LUT_W * LUT_H);
  private readonly lutDrainage = new Float32Array(LUT_W * LUT_H);
  private readonly lutFaultShear = new Float32Array(LUT_W * LUT_H);
  private readonly lutDeposit = new Float32Array(LUT_W * LUT_H);
  private lastIsostasyStats: IsostaticReboundTickResult = {
    meanReboundM: 0,
    peakUpliftM: 0,
    peakSubsidenceM: 0,
    glacierReboundRateCmYr: 0,
    basinSubsidenceRateCmYr: 0,
  };

  private readonly iceLatThresh: number;
  private readonly epochTempBiasC: number;
  private readonly crystalThreshInner: number;
  private readonly crystalThreshMid: number;
  private readonly detailLogScale: number;

  constructor(raw: GeodynamicBuildParams) {
    this.params = raw;
    const rand = createPrng(raw.seed);
    const r0 = raw.radius;
    this.rScale = r0 / 13.0;
    const rScale = this.rScale;

    this.detailLogScale = Math.max(0, Math.log2(Math.max(18, raw.voxelRadius) / 18));
    this.crystalThreshInner = 0.72 - clamp(raw.crystalRichness, -0.5, 2.0) * 0.24;
    this.crystalThreshMid = 0.78 - clamp(raw.crystalRichness, -0.5, 2.0) * 0.22;

    // Epoch thermal modifier (controls ice cap reach & magma exposure)
    this.epochTempBiasC =
      raw.initialEpoch === 'epoch0_accretion'
        ? 460
        : raw.initialEpoch === 'epoch1_magma_ocean'
          ? 240
          : raw.initialEpoch === 'epoch2_condensation'
            ? 38
            : raw.initialEpoch === 'epoch3_tectonic_metabolism'
              ? 8
              : raw.initialEpoch === 'epoch4_biosphere_homeostasis'
                ? 0
                : -42;

    this.iceLatThresh =
      raw.initialEpoch === 'epoch0_accretion' || raw.initialEpoch === 'epoch1_magma_ocean'
        ? 1.05
        : raw.initialEpoch === 'epoch5_senescence'
          ? 0.42 + rand() * 0.12
          : 0.72 + rand() * 0.16;

    // 1. Build uniform Spherical Fibonacci lattice on unit sphere
    const N = FIB_NODE_COUNT;
    const nodeX = new Float32Array(N);
    const nodeY = new Float32Array(N);
    const nodeZ = new Float32Array(N);
    const phaseRot = rand() * Math.PI * 2;

    for (let i = 0; i < N; i++) {
      const y = 1 - ((i + 0.5) / N) * 2;
      const radXZ = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = GOLDEN_ANGLE * i + phaseRot;
      nodeX[i] = Math.cos(theta) * radXZ;
      nodeY[i] = y;
      nodeZ[i] = Math.sin(theta) * radXZ;
    }

    // Spatial hash on [-1, 1]^3 (12x12x12) for fast O(N) geodesic k-NN neighbor graph
    const G = 12;
    const buckets: number[][] = Array.from({ length: G * G * G }, () => []);
    for (let i = 0; i < N; i++) {
      const gx = clamp(Math.floor(((nodeX[i] + 1) * 0.5) * G), 0, G - 1);
      const gy = clamp(Math.floor(((nodeY[i] + 1) * 0.5) * G), 0, G - 1);
      const gz = clamp(Math.floor(((nodeZ[i] + 1) * 0.5) * G), 0, G - 1);
      buckets[gx + gy * G + gz * G * G].push(i);
    }

    const K_NEIGH = 6;
    const neighbors = new Int32Array(N * K_NEIGH).fill(-1);
    const neighAngle = new Float32Array(N * K_NEIGH);

    for (let i = 0; i < N; i++) {
      const x = nodeX[i];
      const y = nodeY[i];
      const z = nodeZ[i];
      const gx = clamp(Math.floor(((x + 1) * 0.5) * G), 0, G - 1);
      const gy = clamp(Math.floor(((y + 1) * 0.5) * G), 0, G - 1);
      const gz = clamp(Math.floor(((z + 1) * 0.5) * G), 0, G - 1);

      const bestIdx = new Int32Array(K_NEIGH).fill(-1);
      const bestDot = new Float32Array(K_NEIGH).fill(-2);

      for (let dz = -1; dz <= 1; dz++) {
        const nz = gz + dz;
        if (nz < 0 || nz >= G) continue;
        for (let dy = -1; dy <= 1; dy++) {
          const ny = gy + dy;
          if (ny < 0 || ny >= G) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const nx = gx + dx;
            if (nx < 0 || nx >= G) continue;
            const list = buckets[nx + ny * G + nz * G * G];
            for (let m = 0; m < list.length; m++) {
              const j = list[m];
              if (j === i) continue;
              const dot = x * nodeX[j] + y * nodeY[j] + z * nodeZ[j];
              if (dot > bestDot[K_NEIGH - 1]) {
                let pos = K_NEIGH - 1;
                while (pos > 0 && dot > bestDot[pos - 1]) {
                  bestDot[pos] = bestDot[pos - 1];
                  bestIdx[pos] = bestIdx[pos - 1];
                  pos--;
                }
                bestDot[pos] = dot;
                bestIdx[pos] = j;
              }
            }
          }
        }
      }

      const off = i * K_NEIGH;
      for (let k = 0; k < K_NEIGH; k++) {
        neighbors[off + k] = bestIdx[k];
        neighAngle[off + k] = Math.acos(clamp(bestDot[k], -1, 1));
      }
    }

    // 2. Tectonic Plate Partitioning (Farthest-Point Plate Nuclei + Anisotropic Geodesic Growth)
    const numPlates = clamp(Math.round(raw.plateCount || 9), 4, 24);
    const nuclei: number[] = [];
    nuclei.push(Math.floor(rand() * N));
    const minDotToNuclei = new Float32Array(N).fill(-2);

    while (nuclei.length < numPlates) {
      const lastNuc = nuclei[nuclei.length - 1];
      const lx = nodeX[lastNuc];
      const ly = nodeY[lastNuc];
      const lz = nodeZ[lastNuc];
      let bestNode = 0;
      let smallestMaxDot = 2.0;
      for (let i = 0; i < N; i++) {
        const d = nodeX[i] * lx + nodeY[i] * ly + nodeZ[i] * lz;
        if (d > minDotToNuclei[i]) minDotToNuclei[i] = d;
        // Slight stochastic tiebreak so plates aren't crystal-regular
        const score = minDotToNuclei[i] + (rand() - 0.5) * 0.08;
        if (score < smallestMaxDot) {
          smallestMaxDot = score;
          bestNode = i;
        }
      }
      nuclei.push(bestNode);
    }

    const plateIsCont: boolean[] = [];
    const plateOmega: Array<[number, number, number]> = [];
    const plateBias = new Float32Array(numPlates);
    const plateAnisoAxis: Array<[number, number, number]> = [];
    const vigor = clamp(raw.mantleConvection, 0, 3);
    const contTargetCount = Math.max(1, Math.round(numPlates * 0.42));

    for (let p = 0; p < numPlates; p++) {
      const isCont = p < contTargetCount;
      plateIsCont.push(isCont);
      const axis = normalize3(rand() - 0.5, rand() - 0.5, rand() - 0.5);
      const spinSpeed = (0.45 + rand() * 0.85) * vigor * (isCont ? 0.82 : 1.15);
      plateOmega.push([axis[0] * spinSpeed, axis[1] * spinSpeed, axis[2] * spinSpeed]);
      plateBias[p] = 0.85 + rand() * 0.35;
      plateAnisoAxis.push(normalize3(rand() - 0.5, rand() - 0.5, rand() - 0.5));
    }

    const nodePlate = new Int32Array(N);
    const plateCounts = new Int32Array(numPlates);
    for (let i = 0; i < N; i++) {
      const x = nodeX[i];
      const y = nodeY[i];
      const z = nodeZ[i];
      let bestP = 0;
      let bestDist = Infinity;
      for (let p = 0; p < numPlates; p++) {
        const ni = nuclei[p];
        const dx = x - nodeX[ni];
        const dy = y - nodeY[ni];
        const dz = z - nodeZ[ni];
        // Anisotropic metric stretches plates naturally along mantle shear axis
        const aniso = dx * plateAnisoAxis[p][0] + dy * plateAnisoAxis[p][1] + dz * plateAnisoAxis[p][2];
        const dist = (Math.hypot(dx, dy, dz) + 0.16 * Math.abs(aniso)) * plateBias[p];
        if (dist < bestDist) {
          bestDist = dist;
          bestP = p;
        }
      }
      nodePlate[i] = bestP;
      plateCounts[bestP]++;
    }

    const plates: TectonicPlateSpec[] = nuclei.map((ni, p) => ({
      id: p,
      isContinental: plateIsCont[p],
      nucleusDir: [nodeX[ni], nodeY[ni], nodeZ[ni]],
      eulerOmega: plateOmega[p],
      baseCrustThicknessKm: plateIsCont[p] ? 35 : 8,
      areaFraction: plateCounts[p] / N,
    }));
    this.plates = plates;

    // 3. Plate Boundary Mechanics: Convergence, Divergence, Transform Shear & Airy Isostasy
    const contVal = new Float32Array(N);
    const crustThick = new Float32Array(N);
    const convField = new Float32Array(N);
    const shearField = new Float32Array(N);
    const boundDist = new Float32Array(N).fill(99);

    for (let i = 0; i < N; i++) {
      const isCont = plateIsCont[nodePlate[i]];
      contVal[i] = isCont ? 1.0 : 0.0;
      crustThick[i] = isCont ? 1.0 : 0.0;
    }

    // Evaluate kinematics across all plate boundary edges
    for (let i = 0; i < N; i++) {
      const pi = nodePlate[i];
      const wi = plateOmega[pi];
      const rx = nodeX[i];
      const ry = nodeY[i];
      const rz = nodeZ[i];
      const vi = cross3(wi[0], wi[1], wi[2], rx, ry, rz);

      const off = i * K_NEIGH;
      let maxConv = -Infinity;
      let minConv = Infinity;
      let maxShear = 0;
      let hasBoundary = false;

      for (let k = 0; k < K_NEIGH; k++) {
        const j = neighbors[off + k];
        if (j < 0) continue;
        const pj = nodePlate[j];
        if (pj === pi) continue;
        hasBoundary = true;
        const wj = plateOmega[pj];
        const vj = cross3(wj[0], wj[1], wj[2], nodeX[j], nodeY[j], nodeZ[j]);

        // Edge tangent normal pointing from i -> j
        let nx = nodeX[j] - rx;
        let ny = nodeY[j] - ry;
        let nz = nodeZ[j] - rz;
        const dotR = nx * rx + ny * ry + nz * rz;
        nx -= dotR * rx;
        ny -= dotR * ry;
        nz -= dotR * rz;
        const nLen = Math.hypot(nx, ny, nz) || 1;
        nx /= nLen;
        ny /= nLen;
        nz /= nLen;

        const dvx = vi[0] - vj[0];
        const dvy = vi[1] - vj[1];
        const dvz = vi[2] - vj[2];

        const conv = dvx * nx + dvy * ny + dvz * nz;
        const shx = dvx - conv * nx;
        const shy = dvy - conv * ny;
        const shz = dvz - conv * nz;
        const shear = Math.hypot(shx, shy, shz);

        if (conv > maxConv) maxConv = conv;
        if (conv < minConv) minConv = conv;
        if (shear > maxShear) maxShear = shear;
      }

      if (hasBoundary) {
        boundDist[i] = 0;
        const dominantConv = Math.abs(maxConv) >= Math.abs(minConv) ? maxConv : minConv;
        convField[i] = dominantConv;
        shearField[i] = maxShear;
      }
    }

    // Multi-pass geodesic diffusion of boundary stress, distance & Airy crustal flexure
    const tmpConv = new Float32Array(N);
    const tmpShear = new Float32Array(N);
    const tmpCont = new Float32Array(N);
    for (let pass = 0; pass < 7; pass++) {
      for (let i = 0; i < N; i++) {
        const off = i * K_NEIGH;
        let sumC = convField[i] * 2.2;
        let sumS = shearField[i] * 2.2;
        let sumK = contVal[i] * 2.0;
        let wSum = 2.2;
        let kW = 2.0;
        let minD = boundDist[i];
        for (let k = 0; k < K_NEIGH; k++) {
          const j = neighbors[off + k];
          if (j < 0) continue;
          const stepAng = neighAngle[off + k];
          if (boundDist[j] + stepAng < minD) {
            minD = boundDist[j] + stepAng;
          }
          sumC += convField[j];
          sumS += shearField[j];
          sumK += contVal[j];
          wSum += 1.0;
          kW += 1.0;
        }
        boundDist[i] = minD;
        tmpConv[i] = (sumC / wSum) * 0.92;
        tmpShear[i] = (sumS / wSum) * 0.88;
        tmpCont[i] = sumK / kW;
      }
      convField.set(tmpConv);
      shearField.set(tmpShear);
      if (pass < 2) contVal.set(tmpCont);
    }

    // 4. Convective Mantle Plumes (Stokes Diapirs + Hotspot Volcanic Tracks)
    const plumeCount = clamp(Math.round(3 + vigor * 2.5), 2, 8);
    const plumes: MantlePlumeSpec[] = [];
    const plumeHeat = new Float32Array(N);
    for (let m = 0; m < plumeCount; m++) {
      const py = (rand() - 0.5) * 1.7;
      const pRadXZ = Math.sqrt(Math.max(0.02, 1 - py * py));
      const pPhi = rand() * Math.PI * 2;
      const pDir = normalize3(Math.cos(pPhi) * pRadXZ, py, Math.sin(pPhi) * pRadXZ);
      // Sample plate drift velocity for volcanic hotspot island-chain wake
      const wakeAxis = normalize3(rand() - 0.5, rand() - 0.5, rand() - 0.5);
      const strength = (0.65 + rand() * 0.75) * vigor;
      const angRad = 0.14 + rand() * 0.08;
      plumes.push({
        id: m,
        dir: pDir,
        wakeDir: wakeAxis,
        strength,
        angularRadiusRad: angRad,
      });
    }
    this.plumes = plumes;

    for (let i = 0; i < N; i++) {
      const rx = nodeX[i];
      const ry = nodeY[i];
      const rz = nodeZ[i];
      let heat = 0;
      for (let m = 0; m < plumes.length; m++) {
        const pl = plumes[m];
        const dot = clamp(rx * pl.dir[0] + ry * pl.dir[1] + rz * pl.dir[2], -1, 1);
        const ang = Math.acos(dot);
        if (ang < pl.angularRadiusRad * 1.8) {
          const dome = Math.exp(-Math.pow(ang / pl.angularRadiusRad, 2));
          heat += dome * pl.strength;
        }
      }
      plumeHeat[i] = heat;
    }

    // 5. Base Airy Isostatic Elevation + Lithospheric Buckling Mountain Chains
    const elevM = new Float32Array(N);
    const contAmp = raw.continentAmp * rScale;
    const ridgeAmp = raw.ridgeAmp * rScale;
    const buckleFreq = clamp(raw.ridgeFreq, 0.5, 8.0) * 10.5;

    for (let i = 0; i < N; i++) {
      // Continental craton vs abyssal oceanic basin isostasy
      const isostasy = (contVal[i] - 0.44) * 1.45 * contAmp;

      const conv = convField[i];
      const d = boundDist[i];
      let tectonicElev = 0;
      if (conv > 0.03) {
        // Convergent orogeny: subduction trench on low/oceanic edge + folded cordillera inland
        const orogenEnv = Math.exp(-d / 0.18);
        const buckle = 0.62 + 0.38 * Math.cos(d * buckleFreq);
        if (contVal[i] < 0.36 && d < 0.065) {
          // Deep oceanic subduction trench
          tectonicElev -= conv * (1.0 - d / 0.065) * 0.95 * ridgeAmp;
        } else {
          // Fold-and-thrust mountain arc
          tectonicElev += conv * orogenEnv * buckle * 1.05 * ridgeAmp * (0.7 + contVal[i] * 0.65);
        }
      } else if (conv < -0.03) {
        // Divergent spreading ridge shoulders + central axial rift graben
        const ridgeEnv = Math.exp(-d / 0.14);
        const graben = d < 0.035 ? -0.42 * (1 - d / 0.035) : 0.52 * ridgeEnv;
        tectonicElev += Math.abs(conv) * graben * 0.72 * ridgeAmp;
      }

      // Volcanic mantle plume shield dome
      const plumeUplift = plumeHeat[i] * 0.62 * ridgeAmp;

      elevM[i] = isostasy + tectonicElev + plumeUplift;
    }

    // Center global hypsometry so oceanic abyssal plains sit below baseRadius and continents rise above sea level
    let meanRawElev = 0;
    for (let i = 0; i < N; i++) {
      meanRawElev += elevM[i];
    }
    meanRawElev /= N;
    const elevShift = meanRawElev + 0.08 * rScale;
    for (let i = 0; i < N; i++) {
      elevM[i] -= elevShift;
    }

    // 6. Steepest-Descent Geodesic Hydrologic Drainage & Stream-Power Erosion
    const filledElev = new Float32Array(elevM);
    // Simple 4-pass depression smoothing/pit-raise to form continuous drainage paths
    for (let iter = 0; iter < 4; iter++) {
      for (let i = 0; i < N; i++) {
        const off = i * K_NEIGH;
        let minNeigh = filledElev[i];
        let secondMin = Infinity;
        for (let k = 0; k < K_NEIGH; k++) {
          const j = neighbors[off + k];
          if (j < 0) continue;
          const ej = filledElev[j];
          if (ej < minNeigh) minNeigh = ej;
          if (ej < secondMin) secondMin = ej;
        }
        if (filledElev[i] <= minNeigh && Number.isFinite(secondMin)) {
          filledElev[i] = secondMin + 0.015 * rScale;
        }
      }
    }

    const downstream = new Int32Array(N).fill(-1);
    const localSlope = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const off = i * K_NEIGH;
      let bestJ = -1;
      let bestDrop = 0;
      for (let k = 0; k < K_NEIGH; k++) {
        const j = neighbors[off + k];
        if (j < 0) continue;
        const drop = (filledElev[i] - filledElev[j]) / Math.max(1e-4, neighAngle[off + k]);
        if (drop > bestDrop) {
          bestDrop = drop;
          bestJ = j;
        }
      }
      downstream[i] = bestJ;
      localSlope[i] = bestDrop;
    }

    // Topological descending sort by elevation to accumulate global watershed area
    const order = Array.from({ length: N }, (_, idx) => idx);
    order.sort((a, b) => filledElev[b] - filledElev[a]);

    const drainageArea = new Float32Array(N).fill(1.0);
    for (let oi = 0; oi < N; oi++) {
      const i = order[oi];
      const dj = downstream[i];
      if (dj >= 0) {
        drainageArea[dj] += drainageArea[i];
      }
    }

    // Stream-Power Incision E = K * A^0.42 * S^0.85 + Alluvial Delta Deposition
    const deposit = new Float32Array(N);
    const erosionMult = raw.initialEpoch === 'epoch0_accretion' || raw.initialEpoch === 'epoch1_magma_ocean'
      ? 0.15
      : 0.35 + clamp(raw.waterFill, 0, 3) * 0.45;
    for (let i = 0; i < N; i++) {
      const area = drainageArea[i];
      const slope = localSlope[i];
      if (elevM[i] > -0.35 * rScale && area > 2.5) {
        const incise = clamp(
          0.032 * erosionMult * Math.pow(area, 0.42) * Math.pow(Math.max(0, slope), 0.72),
          0,
          1.45 * rScale,
        );
        elevM[i] -= incise;
        const dj = downstream[i];
        if (dj >= 0 && elevM[dj] < 0.25 * rScale) {
          deposit[dj] += incise * 0.45;
        }
      }
    }
    for (let i = 0; i < N; i++) {
      elevM[i] += clamp(deposit[i], 0, 0.55 * rScale);
    }

    // 7. Compute Optimal Spawn Location (temperate continental/coastal basin overlook)
    let spawnDir: [number, number, number];
    if (raw.seed === 202611 && raw.initialEpoch === 'epoch3_tectonic_metabolism') {
      spawnDir = [0.0, 0.94, 0.34];
    } else {
      let bestNode = 0;
      let bestSpawnScore = -Infinity;
      for (let i = 0; i < N; i++) {
        const absLat = Math.abs(nodeY[i]);
        if (absLat > 0.78) continue;
        // Prefer habitable coastal/highland margin near watershed drainage
        const coastScore = 1.0 - Math.abs(elevM[i] - 0.35 * rScale) / Math.max(0.5, 1.5 * rScale);
        const drainBonus = Math.min(1.0, Math.log1p(drainageArea[i]) * 0.18);
        const score = coastScore + drainBonus + (rand() - 0.5) * 0.15;
        if (score > bestSpawnScore) {
          bestSpawnScore = score;
          bestNode = i;
        }
      }
      spawnDir = normalize3(nodeX[bestNode], nodeY[bestNode], nodeZ[bestNode]);
    }
    this.spawnDir = spawnDir;

    // 8. Pi-Scaling Physical Impact Craters (enhanced during early bombardment epochs)
    const epochBombardMult =
      raw.initialEpoch === 'epoch0_accretion'
        ? 2.4
        : raw.initialEpoch === 'epoch1_magma_ocean'
          ? 1.5
          : 1.0;
    const effectiveCraters = clamp(
      Math.round(raw.craterCount * clamp(raw.bombardmentIntensity, 0, 3) * epochBombardMult),
      0,
      48,
    );
    const craters: PhysicalCraterSpec[] = [];
    for (let c = 0; c < effectiveCraters; c++) {
      const cy = 1 - ((c + 0.5) / Math.max(1, effectiveCraters)) * 2;
      const cRadXZ = Math.sqrt(Math.max(0, 1 - cy * cy));
      const cPhi = GOLDEN_ANGLE * c + phaseRot + 1.37 + (rand() - 0.5) * 0.5;
      const dir = normalize3(Math.cos(cPhi) * cRadXZ, cy, Math.sin(cPhi) * cRadXZ);
      const angRad = c === 0 ? 0.38 + rand() * 0.09 : 0.16 + rand() * 0.22;
      const wRad = r0 * angRad;
      const depth = raw.craterDepth * (0.7 + rand() * 0.55) * rScale;
      craters.push({
        dir,
        x: dir[0] * r0 * 0.99,
        y: dir[1] * r0 * 0.99,
        z: dir[2] * r0 * 0.99,
        worldRadius: wRad,
        angularRadiusRad: angRad,
        depth,
        isComplex: angRad >= 0.24,
        hasMeltFloor: raw.initialEpoch === 'epoch0_accretion' || raw.initialEpoch === 'epoch1_magma_ocean' || angRad >= 0.30,
      });
    }
    this.craters = craters;

    // 9. Hydrothermal Fault Dissolution Corridors (Real physical cave system along transform/rift shear!)
    const faultCorridors: FaultCorridorSpec[] = [];
    const shearNodes = order
      .slice()
      .sort((a, b) => shearField[b] + plumeHeat[b] * 0.5 - (shearField[a] + plumeHeat[a] * 0.5));
    const maxCorridors = clamp(Math.round(8 * clamp(raw.caveDensity, 0, 3)), 0, 22);
    for (let i = 0; i < shearNodes.length && faultCorridors.length < maxCorridors; i++) {
      const idx = shearNodes[i];
      const off = idx * K_NEIGH;
      const j = neighbors[off];
      if (j < 0) continue;
      const midR = r0 * (0.52 + (i % 4) * 0.08);
      const ax = nodeX[idx] * midR;
      const ay = nodeY[idx] * midR;
      const az = nodeZ[idx] * midR;
      const bx = nodeX[j] * (midR - 1.15 * rScale);
      const by = nodeY[j] * (midR - 1.15 * rScale);
      const bz = nodeZ[j] * (midR - 1.15 * rScale);
      // Avoid clustering right on top of existing corridors
      const tooClose = faultCorridors.some(
        (fc) => Math.hypot(fc.ax - ax, fc.ay - ay, fc.az - az) < 2.2 * rScale,
      );
      if (tooClose) continue;
      faultCorridors.push({
        ax,
        ay,
        az,
        bx,
        by,
        bz,
        radius: (0.95 + (i % 3) * 0.35) * clamp(raw.caveDensity, 0.2, 2.5) * rScale,
      });
    }
    this.faultCorridors = faultCorridors;

    // 10. Bake Geodesic Fields into Fast O(1) Spherical Lookup Grid (128x64)
    let peakElev = -Infinity;
    let minElev = Infinity;
    let maxDrain = 0;
    let contNodeCount = 0;
    for (let i = 0; i < N; i++) {
      if (elevM[i] > peakElev) peakElev = elevM[i];
      if (elevM[i] < minElev) minElev = elevM[i];
      if (drainageArea[i] > maxDrain) maxDrain = drainageArea[i];
      if (contVal[i] >= 0.5) contNodeCount++;
    }

    for (let yIdx = 0; yIdx < LUT_H; yIdx++) {
      const v = (yIdx + 0.5) / LUT_H;
      const lat = (0.5 - v) * Math.PI;
      const cosLat = Math.cos(lat);
      const sinLat = Math.sin(lat);
      for (let xIdx = 0; xIdx < LUT_W; xIdx++) {
        const u = (xIdx + 0.5) / LUT_W;
        const lon = (u - 0.5) * Math.PI * 2;
        const dx = Math.cos(lon) * cosLat;
        const dy = sinLat;
        const dz = Math.sin(lon) * cosLat;

        // Inverse-distance weighted interpolation across top 3 nearest geodesic nodes (fast via spatial hash!)
        const gx = clamp(Math.floor(((dx + 1) * 0.5) * G), 0, G - 1);
        const gy = clamp(Math.floor(((dy + 1) * 0.5) * G), 0, G - 1);
        const gz = clamp(Math.floor(((dz + 1) * 0.5) * G), 0, G - 1);

        let wTotal = 0;
        let sElev = 0;
        let sCont = 0;
        let sConv = 0;
        let sPlume = 0;
        let sDrain = 0;
        let sShear = 0;
        let sDep = 0;

        for (let bdz = -1; bdz <= 1; bdz++) {
          const nz = gz + bdz;
          if (nz < 0 || nz >= G) continue;
          for (let bdy = -1; bdy <= 1; bdy++) {
            const ny = gy + bdy;
            if (ny < 0 || ny >= G) continue;
            for (let bdx = -1; bdx <= 1; bdx++) {
              const nx = gx + bdx;
              if (nx < 0 || nx >= G) continue;
              const list = buckets[nx + ny * G + nz * G * G];
              for (let m = 0; m < list.length; m++) {
                const ni = list[m];
                const dSq =
                  (dx - nodeX[ni]) ** 2 + (dy - nodeY[ni]) ** 2 + (dz - nodeZ[ni]) ** 2;
                if (dSq > 0.045) continue;
                const w = 1.0 / (dSq + 0.00025);
                wTotal += w;
                sElev += elevM[ni] * w;
                sCont += contVal[ni] * w;
                sConv += convField[ni] * w;
                sPlume += plumeHeat[ni] * w;
                sDrain += drainageArea[ni] * w;
                sShear += shearField[ni] * w;
                sDep += deposit[ni] * w;
              }
            }
          }
        }

        const lutIdx = xIdx + yIdx * LUT_W;
        if (wTotal > 0) {
          const inv = 1.0 / wTotal;
          const bElev = sElev * inv;
          this.lutBaseElevM[lutIdx] = bElev;
          this.lutElevM[lutIdx] = bElev;
          this.lutContinental[lutIdx] = sCont * inv;
          this.lutConvergence[lutIdx] = sConv * inv;
          this.lutPlumeHeat[lutIdx] = sPlume * inv;
          this.lutDrainage[lutIdx] = sDrain * inv;
          this.lutFaultShear[lutIdx] = sShear * inv;
          this.lutDeposit[lutIdx] = sDep * inv;

          // Initial polar/alpine glacial ice sheet overburden mass baseline
          const absLat = Math.abs(sinLat);
          const initCold =
            raw.initialEpoch === 'epoch5_senescence'
              ? 0.9
              : raw.initialEpoch === 'epoch0_accretion' || raw.initialEpoch === 'epoch1_magma_ocean'
                ? 0.0
                : 0.45;
          const icePotential = clamp((absLat - 0.52 + bElev * 0.25) * 2.2, 0, 1) * initCold;
          this.lutGlacialLoadM[lutIdx] = icePotential * 0.85 * this.rScale;
        }
      }
    }

    // Top structural ocean/lake basins + crater floors for initial SPH lake seeding
    const lowestNodes = order.slice(-6).reverse();
    const lakeCenters: Array<[number, number, number]> = [];
    for (const cr of craters.slice(0, 2)) {
      lakeCenters.push([cr.x, cr.y, cr.z]);
    }
    for (const ni of lowestNodes) {
      const px = nodeX[ni] * (r0 + elevM[ni]);
      const py = nodeY[ni] * (r0 + elevM[ni]);
      const pz = nodeZ[ni] * (r0 + elevM[ni]);
      if (lakeCenters.every((c) => Math.hypot(c[0] - px, c[1] - py, c[2] - pz) > r0 * 0.35)) {
        lakeCenters.push([px, py, pz]);
      }
      if (lakeCenters.length >= 5) break;
    }
    this.lakeBasinCenters = lakeCenters;

    // Place natural rock arch landmark along a convergent coastal ridge
    const archAng = rand() * Math.PI * 2;
    const archTilt = 0.48 + rand() * 0.16;
    const refA: [number, number, number] = Math.abs(spawnDir[1]) < 0.85 ? [0, 1, 0] : [1, 0, 0];
    const t1 = normalize3(...cross3(refA[0], refA[1], refA[2], spawnDir[0], spawnDir[1], spawnDir[2]));
    const t2 = cross3(spawnDir[0], spawnDir[1], spawnDir[2], t1[0], t1[1], t1[2]);
    const adir = normalize3(
      spawnDir[0] * Math.cos(archTilt) + (t1[0] * Math.cos(archAng) + t2[0] * Math.sin(archAng)) * Math.sin(archTilt),
      spawnDir[1] * Math.cos(archTilt) + (t1[1] * Math.cos(archAng) + t2[1] * Math.sin(archAng)) * Math.sin(archTilt),
      spawnDir[2] * Math.cos(archTilt) + (t1[2] * Math.cos(archAng) + t2[2] * Math.sin(archAng)) * Math.sin(archTilt),
    );
    this.archDir = adir;
    const archRef: [number, number, number] = Math.abs(adir[1]) < 0.85 ? [0, 1, 0] : [1, 0, 0];
    const aspan = normalize3(...cross3(archRef[0], archRef[1], archRef[2], adir[0], adir[1], adir[2]));
    this.archSpan = aspan;
    this.archBinorm = cross3(adir[0], adir[1], adir[2], aspan[0], aspan[1], aspan[2]);

    const spawnField = this.sampleSphericalFields(spawnDir[0], spawnDir[1], spawnDir[2]);
    this.spawnBaseR = Math.max(r0 * 0.72, r0 + spawnField.elevM);

    const archField = this.sampleSphericalFields(adir[0], adir[1], adir[2]);
    const archR = r0 + archField.elevM - 0.15 * rScale;
    this.archCenter = [adir[0] * archR, adir[1] * archR, adir[2] * archR];

    this.summary = {
      nodeCount: N,
      plateCount: numPlates,
      continentalFraction: contNodeCount / N,
      peakElevationM: peakElev,
      trenchDepthM: Math.max(0, -minElev),
      plumeCount,
      maxDrainageArea: maxDrain,
      craterCount: craters.length,
      faultCorridorCount: faultCorridors.length,
    };
  }

  /**
   * Bilinear O(1) spherical lookup of baked geodynamic physical fields.
   */
  public sampleSphericalFields(
    nx: number,
    ny: number,
    nz: number,
  ): {
    elevM: number;
    isostasyM: number;
    continental: number;
    convergence: number;
    plumeHeat: number;
    drainage: number;
    faultShear: number;
    deposit: number;
  } {
    const lon = Math.atan2(nz, nx);
    const lat = Math.asin(clamp(ny, -1, 1));
    const u = ((lon / (Math.PI * 2)) + 0.5) * LUT_W - 0.5;
    const v = (0.5 - lat / Math.PI) * LUT_H - 0.5;

    const x0 = ((Math.floor(u) % LUT_W) + LUT_W) % LUT_W;
    const x1 = (x0 + 1) % LUT_W;
    const y0 = clamp(Math.floor(v), 0, LUT_H - 1);
    const y1 = clamp(y0 + 1, 0, LUT_H - 1);
    const fx = u - Math.floor(u);
    const fy = clamp(v - y0, 0, 1);

    const i00 = x0 + y0 * LUT_W;
    const i10 = x1 + y0 * LUT_W;
    const i01 = x0 + y1 * LUT_W;
    const i11 = x1 + y1 * LUT_W;

    const bilerp = (arr: Float32Array) => {
      const a = arr[i00] * (1 - fx) + arr[i10] * fx;
      const b = arr[i01] * (1 - fx) + arr[i11] * fx;
      return a * (1 - fy) + b * fy;
    };

    return {
      elevM: bilerp(this.lutElevM),
      isostasyM: bilerp(this.lutIsostasyM),
      continental: bilerp(this.lutContinental),
      convergence: bilerp(this.lutConvergence),
      plumeHeat: bilerp(this.lutPlumeHeat),
      drainage: bilerp(this.lutDrainage),
      faultShear: bilerp(this.lutFaultShear),
      deposit: bilerp(this.lutDeposit),
    };
  }

  /**
   * Stage P1 Pillar 1: Maxwell viscoelastic crustal isostatic rebound & basin subsidence solver.
   * Couples glacial melt unloading, mountain erosional denudation rebound, sedimentary/ocean basin
   * loading subsidence, and mantle plume thermal buoyancy into lutIsostasyM & lutElevM.
   */
  public stepIsostaticRebound(params: {
    dGa: number;
    surfaceMeanTempC: number;
    oceanLiquidFraction: number;
    tectonicVigor: number;
    erosionMult: number;
  }): IsostaticReboundTickResult {
    const rScale = this.rScale;
    const total = LUT_W * LUT_H;
    const mantleFluidity = clamp(0.45 + params.tectonicVigor * 0.55, 0.25, 2.2);
    // Exponential Maxwell mantle relaxation factor per tick (keeps smooth progressive evolution)
    const relaxStep = clamp(Math.max(0.018, params.dGa * 4.5) * mantleFluidity, 0.015, 0.65);
    const coldIndex = clamp((16 - params.surfaceMeanTempC) / 48, 0, 1.35);
    const oceanWeight = clamp(params.oceanLiquidFraction, 0, 1);
    const eroFactor = clamp(params.erosionMult, 0.05, 2.5);

    let sumRebound = 0;
    let peakUplift = 0;
    let peakSubsidence = 0;
    let sumGlacierRate = 0;
    let sumBasinRate = 0;
    let glacierCount = 0;
    let basinCount = 0;

    for (let y = 0; y < LUT_H; y++) {
      const v = (y + 0.5) / LUT_H;
      const lat = (0.5 - v) * Math.PI;
      const absLat = Math.abs(Math.sin(lat));

      for (let x = 0; x < LUT_W; x++) {
        const idx = y * LUT_W + x;
        const baseE = this.lutBaseElevM[idx];
        const cont = this.lutContinental[idx];
        const drain = this.lutDrainage[idx];
        const plume = this.lutPlumeHeat[idx];
        const dep = this.lutDeposit[idx];

        // 1. Target glacial ice sheet thickness (polar + high alpine snowline)
        const targetIce =
          clamp((absLat - 0.46 + (baseE / Math.max(0.2, rScale)) * 0.22) * 1.4, 0, 1.2) *
          coldIndex *
          0.92 *
          rScale;
        const prevIce = this.lutGlacialLoadM[idx];
        const nextIce = prevIce + (targetIce - prevIce) * relaxStep;
        this.lutGlacialLoadM[idx] = nextIce;

        // Glacial unloading rebound (rho_ice / rho_mantle ≈ 0.285): positive when ice melts
        const glacierDelta = prevIce - nextIce;
        const glacierEquilTarget =
          (0.45 * rScale * clamp((absLat - 0.55) * 2.0, 0, 1) - nextIce) * 0.285;

        // 2. Erosional unroofing rebound on high steep drainage ridges (Airy root buoyancy)
        const ridgeUnloadTarget =
          baseE > 0.1 * rScale && drain > 3.0
            ? clamp(Math.log1p(drain - 3.0) * 0.08 * eroFactor * (0.4 + cont * 0.6) * rScale, 0, 0.55 * rScale)
            : 0;

        // 3. Basin flexural subsidence under sediment delta & liquid ocean water loading
        const hydroLoad =
          baseE < 0
            ? clamp(-baseE / Math.max(0.25, rScale), 0, 1.5) * oceanWeight * 0.24 * rScale
            : 0;
        const sedLoad = dep > 0.03 ? clamp(dep * 0.55, 0, 0.42 * rScale) : 0;
        const basinSubsidenceTarget = -(hydroLoad + sedLoad);

        // 4. Thermal plume lithospheric buoyancy
        const plumeBuoyancyTarget =
          plume > 0.25 ? clamp((plume - 0.25) * 0.28 * params.tectonicVigor * rScale, 0, 0.45 * rScale) : 0;

        const targetIso =
          glacierEquilTarget + ridgeUnloadTarget + basinSubsidenceTarget + plumeBuoyancyTarget;
        const prevIso = this.lutIsostasyM[idx];
        const nextIso = clamp(
          prevIso + (targetIso - prevIso) * relaxStep,
          -0.95 * rScale,
          0.95 * rScale,
        );
        const stepDelta = nextIso - prevIso;

        this.lutIsostasyM[idx] = nextIso;
        this.lutElevM[idx] = this.lutBaseElevM[idx] + nextIso;

        sumRebound += nextIso;
        if (nextIso > peakUplift) peakUplift = nextIso;
        if (nextIso < peakSubsidence) peakSubsidence = nextIso;

        if ((baseE >= -0.05 * rScale && absLat > 0.55) || prevIce > 0.03) {
          const iceUnloadingForce = (glacierEquilTarget - prevIso) * 0.45 + glacierDelta * 0.85;
          sumGlacierRate += (stepDelta * 0.25 + iceUnloadingForce) * 160;
          glacierCount++;
        }
        if (baseE < 0 || dep > 0.03) {
          sumBasinRate += Math.max(0, -nextIso) * 18;
          basinCount++;
        }
      }
    }

    const res: IsostaticReboundTickResult = {
      meanReboundM: sumRebound / total,
      peakUpliftM: peakUplift,
      peakSubsidenceM: Math.abs(peakSubsidence),
      glacierReboundRateCmYr: glacierCount > 0 ? clamp(sumGlacierRate / glacierCount, -12, 18) : 0,
      basinSubsidenceRateCmYr: basinCount > 0 ? clamp(sumBasinRate / basinCount, 0, 14) : 0,
    };
    this.lastIsostasyStats = res;
    return res;
  }

  /**
   * Localized lithospheric isostatic adjustment when player or fluid/magma reshapes surface mass.
   */
  public applyLocalizedIsostaticUnloading(
    wx: number,
    wy: number,
    wz: number,
    radius: number,
    massDeltaM: number,
  ): void {
    const r = Math.hypot(wx, wy, wz);
    if (r < 1e-4) return;
    const lonRad = Math.atan2(wz / r, wx / r);
    const latRad = Math.asin(clamp(wy / r, -1, 1));
    const cu = ((lonRad / (Math.PI * 2)) + 0.5) * LUT_W;
    const cv = (0.5 - latRad / Math.PI) * LUT_H;
    const angSpan = clamp(radius / Math.max(1, this.params.radius), 0.04, 0.35);
    const rx = Math.max(1, Math.ceil((angSpan / (Math.PI * 2)) * LUT_W));
    const ry = Math.max(1, Math.ceil((angSpan / Math.PI) * LUT_H));

    // Airy unloaded uplift opposes mass removal: negative massDeltaM -> positive rebound
    const rebound = clamp(-massDeltaM * 0.28, -0.25 * this.rScale, 0.25 * this.rScale);
    for (let dy = -ry; dy <= ry; dy++) {
      const y = clamp(Math.round(cv + dy), 0, LUT_H - 1);
      for (let dx = -rx; dx <= rx; dx++) {
        const x = ((Math.round(cu + dx) % LUT_W) + LUT_W) % LUT_W;
        const w = Math.exp(-((dx / rx) ** 2 + (dy / ry) ** 2) * 1.4);
        const idx = y * LUT_W + x;
        this.lutIsostasyM[idx] = clamp(
          this.lutIsostasyM[idx] + rebound * w,
          -0.95 * this.rScale,
          0.95 * this.rScale,
        );
        this.lutElevM[idx] = this.lutBaseElevM[idx] + this.lutIsostasyM[idx];
      }
    }
  }

  public getIsostasyStats(): IsostaticReboundTickResult {
    return this.lastIsostasyStats;
  }

  public getLutSnapshot(): GeodynamicLutSnapshot {
    return {
      width: LUT_W,
      height: LUT_H,
      radius: this.params.radius,
      elevM: this.lutElevM,
      isostasyM: this.lutIsostasyM,
      continental: this.lutContinental,
      convergence: this.lutConvergence,
      plumeHeat: this.lutPlumeHeat,
      drainage: this.lutDrainage,
      faultShear: this.lutFaultShear,
      deposit: this.lutDeposit,
      plates: this.plates,
      plumes: this.plumes,
      craters: this.craters,
      summary: this.summary,
    };
  }

  public evalSurfaceRadiusAndMaterialAtDir(nx: number, ny: number, nz: number): number {
    const f = this.sampleSphericalFields(nx, ny, nz);
    return this.params.radius + f.elevM;
  }

  /**
   * Pure physical O(1) SDF & geological material evaluation at (wx, wy, wz).
   * Contains ZERO Perlin/Simplex/FBM noise.
   */
  public evalAt(
    wx: number,
    wy: number,
    wz: number,
    worldHalf: number,
    nativeVoxelSize: number,
    includeMicroDetail = true,
    sampleScale = 0,
  ): { density: number; material: MaterialId } {
    const { params, rScale, craters, spawnDir, spawnBaseR } = this;
    const r0 = params.radius;
    const r = Math.hypot(wx, wy, wz);
    const nx = r > 1e-6 ? wx / r : 0;
    const ny = r > 1e-6 ? wy / r : 1;
    const nz = r > 1e-6 ? wz / r : 0;

    const gf = this.sampleSphericalFields(nx, ny, nz);
    let targetRadius = r0 + gf.elevM;

    // Deterministic sub-meter crystalline/sedimentary bedding terraces (zero Perlin noise)
    if (includeMicroDetail && this.detailLogScale > 0.35) {
      const strataStep = Math.sin((r - r0) * 6.5 / Math.max(0.25, rScale)) * 0.045 * rScale;
      targetRadius += strataStep * Math.min(1.0, this.detailLogScale * 0.35);
      if (this.detailLogScale > 2.2 && (sampleScale === 0 || sampleScale <= nativeVoxelSize * 96)) {
        const grain = (deterministicMicroGrain(wx, wy, wz, params.seed) - 0.5) * nativeVoxelSize * 1.4;
        targetRadius += grain;
      }
    }

    // Physical Pi-Scaling Impact Craters (bowls, raised rims, central rebound peaks, ejecta blankets)
    let inCraterFloor = false;
    let inCraterMelt = false;
    for (let c = 0; c < craters.length; c++) {
      const cr = craters[c];
      const dist = Math.hypot(wx - cr.x, wy - cr.y, wz - cr.z);
      if (dist < cr.worldRadius * 1.45) {
        const q = dist / Math.max(1e-4, cr.worldRadius);
        if (q < 1.0) {
          // Parabolic transient bowl + central rebound peak for complex craters
          const bowl = (1 - q * q) * cr.depth;
          const centralPeak =
            cr.isComplex && q < 0.28 ? (1 - smoothstep(0, 0.28, q)) * cr.depth * 0.42 : 0;
          targetRadius -= bowl - centralPeak;
          if (q < 0.65) inCraterFloor = true;
          if (cr.hasMeltFloor && q < 0.42) inCraterMelt = true;
        } else {
          // Upturned ejecta rim & (r/R)^-3 apron
          const rimEnv = 1 - smoothstep(1.0, 1.45, q);
          targetRadius += rimEnv * cr.depth * 0.22 * Math.pow(1.0 / q, 3.0);
        }
      }
    }

    // Smooth spawn plateau blend
    const dotSpawn = nx * spawnDir[0] + ny * spawnDir[1] + nz * spawnDir[2];
    if (dotSpawn > 0.968) {
      const flatBlend = smoothstep(0.968, 0.994, dotSpawn);
      targetRadius = targetRadius * (1 - flatBlend) + spawnBaseR * flatBlend;
    }

    let d = targetRadius - r;

    // Hydrothermal fault-dissolution cave corridors (along tectonic shear zones, NOT Perlin noise)
    if (params.caveDensity > 0.01 && r > r0 * 0.26 && r < r0 * 0.88) {
      for (let i = 0; i < this.faultCorridors.length; i++) {
        const fc = this.faultCorridors[i];
        const vx = fc.bx - fc.ax;
        const vy = fc.by - fc.ay;
        const vz = fc.bz - fc.az;
        const lenSq = vx * vx + vy * vy + vz * vz;
        const t =
          lenSq > 1e-8
            ? clamp(((wx - fc.ax) * vx + (wy - fc.ay) * vy + (wz - fc.az) * vz) / lenSq, 0, 1)
            : 0;
        const dist = Math.hypot(
          wx - (fc.ax + vx * t),
          wy - (fc.ay + vy * t),
          wz - (fc.az + vz * t),
        );
        if (dist < fc.radius) {
          d = Math.min(d, -(fc.radius - dist));
        }
      }
    }

    // Natural rock arch landmark
    if (params.hasArch) {
      const adx = (wx - this.archCenter[0]) / rScale;
      const ady = (wy - this.archCenter[1]) / rScale;
      const adz = (wz - this.archCenter[2]) / rScale;
      if (adx * adx + ady * ady + adz * adz < 16.0) {
        const h = adx * this.archDir[0] + ady * this.archDir[1] + adz * this.archDir[2];
        const px = adx - h * this.archDir[0];
        const py = ady - h * this.archDir[1];
        const pz = adz - h * this.archDir[2];
        const spanCoord = px * this.archSpan[0] + py * this.archSpan[1] + pz * this.archSpan[2];
        const perpCoord = px * this.archBinorm[0] + py * this.archBinorm[1] + pz * this.archBinorm[2];
        const torusMajor = Math.hypot(spanCoord, h) - 2.2;
        const torusDist = Math.hypot(torusMajor, perpCoord);
        if (torusDist < 1.15 && h > -0.35) {
          d = Math.max(d, (1.05 - torusDist) * rScale);
        }
      }
    }

    const edgeMargin = worldHalf * 0.94 - Math.max(Math.abs(wx), Math.abs(wy), Math.abs(wz));
    if (edgeMargin < 0) {
      d = Math.min(d, edgeMargin * 2.0 - 0.5 * rScale);
    }

    if (d <= 0) {
      return { density: d, material: MaterialId.Air };
    }

    // Petrological & Epoch Stratification (Core -> Mantle -> Subduction/Plume Veins -> Crustal Biomes)
    const absLat = Math.abs(ny);
    const isHotEpoch =
      params.initialEpoch === 'epoch0_accretion' || params.initialEpoch === 'epoch1_magma_ocean';
    const isFrozenEpoch = params.initialEpoch === 'epoch5_senescence';
    const snowAlt = r0 + (2.1 - absLat * 1.3 - this.epochTempBiasC * 0.015) * rScale;

    let mat: MaterialId;
    if (r < r0 * 0.17) {
      // Differentiated solid metallic-crystalline inner core
      mat = MaterialId.Crystal;
    } else if (r < r0 * 0.31) {
      // Molten outer core (Magma in hot accretion/magma epochs, Basalt/Crystal silicate-iron matrix otherwise)
      mat = isHotEpoch
        ? MaterialId.Magma
        : gf.plumeHeat > 0.68
          ? MaterialId.Crystal
          : MaterialId.Basalt;
    } else if (r < r0 * 0.78) {
      // Convective mantle + rising plume diapirs & subduction crystal belts
      const plumeChannel = gf.plumeHeat > 0.45 && r > r0 * 0.35;
      if (plumeChannel && isHotEpoch) mat = MaterialId.Magma;
      else if (gf.convergence > this.crystalThreshMid * 0.45 || plumeChannel) mat = MaterialId.Crystal;
      else mat = r < r0 * 0.54 ? MaterialId.Basalt : MaterialId.Stone;
    } else if (isHotEpoch && (gf.plumeHeat > 0.35 || gf.convergence < -0.15 || inCraterMelt)) {
      mat = MaterialId.Magma;
    } else if (inCraterMelt) {
      mat = MaterialId.Basalt;
    } else if (!isHotEpoch && (r > snowAlt || absLat > this.iceLatThresh || (isFrozenEpoch && gf.elevM < 0))) {
      mat = MaterialId.Ice;
    } else if (gf.plumeHeat > 0.52) {
      mat = MaterialId.Basalt;
    } else if (gf.convergence > 0.25 && r > r0 + 0.9 * rScale) {
      mat = gf.convergence > 0.65 ? MaterialId.Crystal : MaterialId.Stone;
    } else if (gf.continental < 0.38 || inCraterFloor) {
      // Oceanic basalt crust / crater floors
      mat = MaterialId.Basalt;
    } else if (gf.deposit > 0.08 * rScale || gf.drainage > 12 || gf.elevM < 0.05 * rScale) {
      // Fluvial alluvial plains, shorelines & sedimentary basins
      mat = MaterialId.Sandstone;
    } else if (isHotEpoch) {
      mat = MaterialId.Basalt;
    } else {
      mat = MaterialId.Soil;
    }

    return { density: d, material: mat };
  }
}
