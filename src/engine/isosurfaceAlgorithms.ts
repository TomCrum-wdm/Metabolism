import { CORNER_OFFSETS } from './marchingCubesTables';

export interface IsosurfaceTriangleSink {
  emitVertex(
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
  ): void;
}

export interface SmoothScalarSource {
  sampleDensity(lx: number, ly: number, lz: number): number;
  sampleNormal(wx: number, wy: number, wz: number, out: [number, number, number]): void;
}

/**
 * Standard Kuhn 6-tetrahedra decomposition sharing main cube diagonal (0 -> 6).
 * Every pair of opposite cube faces shares the exact (0,0)->(1,1) face diagonal,
 * guaranteeing seamless face-diagonal conformity across adjacent cubes and chunks.
 */
export const KUHN_CUBE_TETRAHEDRA: ReadonlyArray<readonly [number, number, number, number]> = [
  [0, 1, 2, 6],
  [0, 1, 5, 6],
  [0, 3, 2, 6],
  [0, 3, 7, 6],
  [0, 4, 5, 6],
  [0, 4, 7, 6],
];

const TET_EDGES: ReadonlyArray<readonly [number, number]> = [
  [0, 1], // 0
  [0, 2], // 1
  [0, 3], // 2
  [1, 2], // 3
  [1, 3], // 4
  [2, 3], // 5
];

// For each 4-bit inside mask (1..14), lists triangle triplets of local tet edge indices (0..5).
// Winding is dynamically oriented outward using solid->air vector so every triangle is guaranteed outward-facing.
const TET_EDGE_TRIS: ReadonlyArray<readonly number[]> = [
  [], // 0: 0000
  [0, 1, 2], // 1: v0
  [0, 3, 4], // 2: v1
  [1, 2, 4, 1, 4, 3], // 3: v0,v1
  [1, 3, 5], // 4: v2
  [0, 2, 5, 0, 5, 3], // 5: v0,v2
  [0, 1, 5, 0, 5, 4], // 6: v1,v2
  [2, 4, 5], // 7: v0,v1,v2 (v3 out)
  [2, 4, 5], // 8: v3
  [0, 1, 5, 0, 5, 4], // 9: v0,v3
  [0, 2, 5, 0, 5, 3], // 10: v1,v3
  [1, 3, 5], // 11: v0,v1,v3 (v2 out)
  [1, 2, 4, 1, 4, 3], // 12: v2,v3
  [0, 3, 4], // 13: v0,v2,v3 (v1 out)
  [0, 1, 2], // 14: v1,v2,v3 (v0 out)
  [], // 15: 1111
];

const CUBE_EDGE_TABLE_12: ReadonlyArray<readonly [number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 0],
  [4, 5], [5, 6], [6, 7], [7, 4],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

const tmpGrad: [number, number, number] = [0, 1, 0];

/**
 * Emits a triangle while verifying that geometric face normal aligns with `outRef` (solid -> air).
 * Eliminates any possibility of inverted winding across quad splits or tetrahedra cases.
 */
function emitOrientedTriangle(
  ax: number, ay: number, az: number, nax: number, nay: number, naz: number,
  bx: number, by: number, bz: number, nbx: number, nby: number, nbz: number,
  cx: number, cy: number, cz: number, ncx: number, ncy: number, ncz: number,
  outX: number, outY: number, outZ: number,
  emit: (
    px: number, py: number, pz: number,
    nx: number, ny: number, nz: number,
  ) => void,
): void {
  const abx = bx - ax;
  const aby = by - ay;
  const abz = bz - az;
  const acx = cx - ax;
  const acy = cy - ay;
  const acz = cz - az;
  const fnx = aby * acz - abz * acy;
  const fny = abz * acx - abx * acz;
  const fnz = abx * acy - aby * acx;
  const dot = fnx * outX + fny * outY + fnz * outZ;
  if (dot >= 0) {
    emit(ax, ay, az, nax, nay, naz);
    emit(bx, by, bz, nbx, nby, nbz);
    emit(cx, cy, cz, ncx, ncy, ncz);
  } else {
    emit(ax, ay, az, nax, nay, naz);
    emit(cx, cy, cz, ncx, ncy, ncz);
    emit(bx, by, bz, nbx, nby, nbz);
  }
}

export interface SurfaceNetsOptions {
  cellsX: number;
  cellsY: number;
  cellsZ: number;
  originX: number;
  originY: number;
  originZ: number;
  stepSize: number;
  sampleCornerDensity: (cx: number, cy: number, cz: number) => number;
  sampleWorldNormal: (wx: number, wy: number, wz: number, out: [number, number, number]) => void;
  emitVertex: (
    wx: number, wy: number, wz: number,
    nx: number, ny: number, nz: number,
  ) => void;
  maxVertices?: number;
  /** Pull factor towards cell center (0 = pure edge-crossing centroid, 0.35 = elastic regularization) */
  relaxation?: number;
  /** Scalar isosurface threshold (default 0) */
  isoLevel?: number;
}

/**
 * Dual Surface Nets extraction over a chunk grid [0..cellsX) x [0..cellsY) x [0..cellsZ).
 * Uses a 1-cell halo (-1..cells) for dual vertices and emits quads only for strictly owned edges,
 * ensuring airtight alignment across neighboring chunks with ~40% fewer triangles than Marching Cubes.
 */
export function extractSurfaceNetsRegion(opts: SurfaceNetsOptions): number {
  const {
    cellsX,
    cellsY,
    cellsZ,
    originX,
    originY,
    originZ,
    stepSize,
    sampleCornerDensity,
    sampleWorldNormal,
    emitVertex,
  } = opts;
  const maxVertices = opts.maxVertices ?? 220000;
  const relax = opts.relaxation ?? 0.12;
  const iso = opts.isoLevel ?? 0.0;

  // Dual cells span [-1 .. cells] => count = cells + 1 along each axis
  const dxN = cellsX + 1;
  const dyN = cellsY + 1;
  const dzN = cellsZ + 1;
  const totalDual = dxN * dyN * dzN;

  // Corner densities span [-1 .. cells + 1] => count = cells + 3
  const gxN = cellsX + 3;
  const gyN = cellsY + 3;
  const gzN = cellsZ + 3;
  const corners = new Float32Array(gxN * gyN * gzN);
  const gSY = gxN;
  const gSZ = gxN * gyN;

  for (let iz = 0; iz < gzN; iz++) {
    const cz = iz - 1;
    const bz = iz * gSZ;
    for (let iy = 0; iy < gyN; iy++) {
      const cy = iy - 1;
      const byz = bz + iy * gSY;
      for (let ix = 0; ix < gxN; ix++) {
        corners[byz + ix] = sampleCornerDensity(ix - 1, cy, cz);
      }
    }
  }

  const dualActive = new Uint8Array(totalDual);
  const dualPos = new Float32Array(totalDual * 3);
  const dualNorm = new Float32Array(totalDual * 3);
  const dSY = dxN;
  const dSZ = dxN * dyN;

  const cornerD = new Float32Array(8);
  for (let iz = 0; iz < dzN; iz++) {
    const cellZ = iz - 1;
    for (let iy = 0; iy < dyN; iy++) {
      const cellY = iy - 1;
      for (let ix = 0; ix < dxN; ix++) {
        const cellX = ix - 1;
        const cBase = ix + iy * gSY + iz * gSZ;

        let posCount = 0;
        for (let c = 0; c < 8; c++) {
          const off = CORNER_OFFSETS[c];
          const d = corners[cBase + off[0] + off[1] * gSY + off[2] * gSZ];
          cornerD[c] = d;
          if (d > iso) posCount++;
        }
        if (posCount === 0 || posCount === 8) continue;

        let sx = 0;
        let sy = 0;
        let sz = 0;
        let hits = 0;
        for (let e = 0; e < 12; e++) {
          const [a, b] = CUBE_EDGE_TABLE_12[e];
          const da = cornerD[a];
          const db = cornerD[b];
          if ((da > iso) === (db > iso)) continue;
          const denom = db - da;
          const t = Math.abs(denom) > 1e-6 ? Math.max(0, Math.min(1, (iso - da) / denom)) : 0.5;
          const oa = CORNER_OFFSETS[a];
          const ob = CORNER_OFFSETS[b];
          sx += oa[0] + (ob[0] - oa[0]) * t;
          sy += oa[1] + (ob[1] - oa[1]) * t;
          sz += oa[2] + (ob[2] - oa[2]) * t;
          hits++;
        }
        if (hits === 0) continue;

        const inv = 1 / hits;
        const lx = (sx * inv) * (1 - relax) + 0.5 * relax;
        const ly = (sy * inv) * (1 - relax) + 0.5 * relax;
        const lz = (sz * inv) * (1 - relax) + 0.5 * relax;

        const wx = originX + (cellX + lx) * stepSize;
        const wy = originY + (cellY + ly) * stepSize;
        const wz = originZ + (cellZ + lz) * stepSize;

        const dIdx = ix + iy * dSY + iz * dSZ;
        const d3 = dIdx * 3;
        dualActive[dIdx] = 1;
        dualPos[d3] = wx;
        dualPos[d3 + 1] = wy;
        dualPos[d3 + 2] = wz;

        sampleWorldNormal(wx, wy, wz, tmpGrad);
        dualNorm[d3] = tmpGrad[0];
        dualNorm[d3 + 1] = tmpGrad[1];
        dualNorm[d3 + 2] = tmpGrad[2];
      }
    }
  }

  let emitted = 0;
  const emitQuad = (
    i00: number,
    i10: number,
    i11: number,
    i01: number,
    outX: number,
    outY: number,
    outZ: number,
  ): void => {
    if (emitted + 6 > maxVertices) return;
    if (!dualActive[i00] || !dualActive[i10] || !dualActive[i11] || !dualActive[i01]) {
      return;
    }
    const p00 = i00 * 3;
    const p10 = i10 * 3;
    const p11 = i11 * 3;
    const p01 = i01 * 3;

    // Choose shorter diagonal split to maximize triangle regularity
    const d00_11 =
      (dualPos[p11] - dualPos[p00]) ** 2 +
      (dualPos[p11 + 1] - dualPos[p00 + 1]) ** 2 +
      (dualPos[p11 + 2] - dualPos[p00 + 2]) ** 2;
    const d10_01 =
      (dualPos[p01] - dualPos[p10]) ** 2 +
      (dualPos[p01 + 1] - dualPos[p10 + 1]) ** 2 +
      (dualPos[p01 + 2] - dualPos[p10 + 2]) ** 2;

    if (d00_11 <= d10_01) {
      emitOrientedTriangle(
        dualPos[p00], dualPos[p00 + 1], dualPos[p00 + 2],
        dualNorm[p00], dualNorm[p00 + 1], dualNorm[p00 + 2],
        dualPos[p10], dualPos[p10 + 1], dualPos[p10 + 2],
        dualNorm[p10], dualNorm[p10 + 1], dualNorm[p10 + 2],
        dualPos[p11], dualPos[p11 + 1], dualPos[p11 + 2],
        dualNorm[p11], dualNorm[p11 + 1], dualNorm[p11 + 2],
        outX, outY, outZ, emitVertex,
      );
      emitOrientedTriangle(
        dualPos[p00], dualPos[p00 + 1], dualPos[p00 + 2],
        dualNorm[p00], dualNorm[p00 + 1], dualNorm[p00 + 2],
        dualPos[p11], dualPos[p11 + 1], dualPos[p11 + 2],
        dualNorm[p11], dualNorm[p11 + 1], dualNorm[p11 + 2],
        dualPos[p01], dualPos[p01 + 1], dualPos[p01 + 2],
        dualNorm[p01], dualNorm[p01 + 1], dualNorm[p01 + 2],
        outX, outY, outZ, emitVertex,
      );
    } else {
      emitOrientedTriangle(
        dualPos[p10], dualPos[p10 + 1], dualPos[p10 + 2],
        dualNorm[p10], dualNorm[p10 + 1], dualNorm[p10 + 2],
        dualPos[p11], dualPos[p11 + 1], dualPos[p11 + 2],
        dualNorm[p11], dualNorm[p11 + 1], dualNorm[p11 + 2],
        dualPos[p01], dualPos[p01 + 1], dualPos[p01 + 2],
        dualNorm[p01], dualNorm[p01 + 1], dualNorm[p01 + 2],
        outX, outY, outZ, emitVertex,
      );
      emitOrientedTriangle(
        dualPos[p10], dualPos[p10 + 1], dualPos[p10 + 2],
        dualNorm[p10], dualNorm[p10 + 1], dualNorm[p10 + 2],
        dualPos[p01], dualPos[p01 + 1], dualPos[p01 + 2],
        dualNorm[p01], dualNorm[p01 + 1], dualNorm[p01 + 2],
        dualPos[p00], dualPos[p00 + 1], dualPos[p00 + 2],
        dualNorm[p00], dualNorm[p00 + 1], dualNorm[p00 + 2],
        outX, outY, outZ, emitVertex,
      );
    }
    emitted += 6;
  };

  // Emit quads for all strictly-owned grid edges (lx in 0..cellsX-1, ly in 0..cellsY-1, lz in 0..cellsZ-1)
  for (let lz = 0; lz < cellsZ; lz++) {
    const gz = lz + 1;
    const dz1 = lz + 1; // cell z = lz
    const dz0 = lz;     // cell z = lz - 1
    for (let ly = 0; ly < cellsY; ly++) {
      const gy = ly + 1;
      const dy1 = ly + 1; // cell y = ly
      const dy0 = ly;     // cell y = ly - 1
      for (let lx = 0; lx < cellsX; lx++) {
        const gx = lx + 1;
        const dx1 = lx + 1; // cell x = lx
        const dx0 = lx;     // cell x = lx - 1
        const cIdx = gx + gy * gSY + gz * gSZ;
        const d0 = corners[cIdx];
        const s0 = d0 > iso;

        // X-edge: (lx,ly,lz) -> (lx+1,ly,lz)
        const dX = corners[cIdx + 1];
        if (s0 !== (dX > iso)) {
          const outSign = s0 ? 1 : -1;
          emitQuad(
            dx1 + dy0 * dSY + dz0 * dSZ,
            dx1 + dy1 * dSY + dz0 * dSZ,
            dx1 + dy1 * dSY + dz1 * dSZ,
            dx1 + dy0 * dSY + dz1 * dSZ,
            outSign, 0, 0,
          );
        }

        // Y-edge: (lx,ly,lz) -> (lx,ly+1,lz)
        const dY = corners[cIdx + gSY];
        if (s0 !== (dY > iso)) {
          const outSign = s0 ? 1 : -1;
          emitQuad(
            dx0 + dy1 * dSY + dz0 * dSZ,
            dx0 + dy1 * dSY + dz1 * dSZ,
            dx1 + dy1 * dSY + dz1 * dSZ,
            dx1 + dy1 * dSY + dz0 * dSZ,
            0, outSign, 0,
          );
        }

        // Z-edge: (lx,ly,lz) -> (lx,ly,lz+1)
        const dZ = corners[cIdx + gSZ];
        if (s0 !== (dZ > iso)) {
          const outSign = s0 ? 1 : -1;
          emitQuad(
            dx0 + dy0 * dSY + dz1 * dSZ,
            dx1 + dy0 * dSY + dz1 * dSZ,
            dx1 + dy1 * dSY + dz1 * dSZ,
            dx0 + dy1 * dSY + dz1 * dSZ,
            0, 0, outSign,
          );
        }
      }
    }
  }

  return emitted;
}

export interface MarchingTetrahedraCellInput {
  cornerDensity: Float32Array;
  cornerPos: Float32Array;
  sampleWorldNormal: (wx: number, wy: number, wz: number, out: [number, number, number]) => void;
  emitVertex: (
    wx: number, wy: number, wz: number,
    nx: number, ny: number, nz: number,
  ) => void;
  isoLevel?: number;
}

const tetEdgePos = new Float32Array(18);
const tetEdgeNorm = new Float32Array(18);

/**
 * Extracts unambiguous, watertight triangles for a single voxel cube via 6-tetrahedra Kuhn decomposition.
 */
export function extractMarchingTetrahedraCube(input: MarchingTetrahedraCellInput): number {
  const { cornerDensity, cornerPos, sampleWorldNormal, emitVertex } = input;
  const iso = input.isoLevel ?? 0.0;
  let count = 0;

  for (let tIdx = 0; tIdx < 6; tIdx++) {
    const tet = KUHN_CUBE_TETRAHEDRA[tIdx];
    const c0 = tet[0];
    const c1 = tet[1];
    const c2 = tet[2];
    const c3 = tet[3];
    const d0 = cornerDensity[c0];
    const d1 = cornerDensity[c1];
    const d2 = cornerDensity[c2];
    const d3 = cornerDensity[c3];

    let mask = 0;
    if (d0 > iso) mask |= 1;
    if (d1 > iso) mask |= 2;
    if (d2 > iso) mask |= 4;
    if (d3 > iso) mask |= 8;
    if (mask === 0 || mask === 15) continue;

    // Outward reference vector from solid centroid to air centroid inside this tetrahedron
    let sx = 0; let sy = 0; let sz = 0; let sCnt = 0;
    let ax = 0; let ay = 0; let az = 0; let aCnt = 0;
    for (let k = 0; k < 4; k++) {
      const ci = tet[k];
      const ci3 = ci * 3;
      if (cornerDensity[ci] > iso) {
        sx += cornerPos[ci3]; sy += cornerPos[ci3 + 1]; sz += cornerPos[ci3 + 2];
        sCnt++;
      } else {
        ax += cornerPos[ci3]; ay += cornerPos[ci3 + 1]; az += cornerPos[ci3 + 2];
        aCnt++;
      }
    }
    const outX = ax / aCnt - sx / sCnt;
    const outY = ay / aCnt - sy / sCnt;
    const outZ = az / aCnt - sz / sCnt;

    const ds = [d0, d1, d2, d3];
    const tris = TET_EDGE_TRIS[mask];

    // Interpolate only active edges referenced by tris
    let activeEdgeMask = 0;
    for (let i = 0; i < tris.length; i++) {
      activeEdgeMask |= 1 << tris[i];
    }

    for (let e = 0; e < 6; e++) {
      if ((activeEdgeMask & (1 << e)) === 0) continue;
      const [la, lb] = TET_EDGES[e];
      const ca = tet[la];
      const cb = tet[lb];
      const da = ds[la];
      const db = ds[lb];
      const denom = db - da;
      const u = Math.abs(denom) > 1e-6 ? Math.max(0, Math.min(1, (iso - da) / denom)) : 0.5;
      const ca3 = ca * 3;
      const cb3 = cb * 3;
      const vx = cornerPos[ca3] + (cornerPos[cb3] - cornerPos[ca3]) * u;
      const vy = cornerPos[ca3 + 1] + (cornerPos[cb3 + 1] - cornerPos[ca3 + 1]) * u;
      const vz = cornerPos[ca3 + 2] + (cornerPos[cb3 + 2] - cornerPos[ca3 + 2]) * u;
      const e3 = e * 3;
      tetEdgePos[e3] = vx;
      tetEdgePos[e3 + 1] = vy;
      tetEdgePos[e3 + 2] = vz;
      sampleWorldNormal(vx, vy, vz, tmpGrad);
      tetEdgeNorm[e3] = tmpGrad[0];
      tetEdgeNorm[e3 + 1] = tmpGrad[1];
      tetEdgeNorm[e3 + 2] = tmpGrad[2];
    }

    for (let i = 0; i < tris.length; i += 3) {
      const eA = tris[i] * 3;
      const eB = tris[i + 1] * 3;
      const eC = tris[i + 2] * 3;
      emitOrientedTriangle(
        tetEdgePos[eA], tetEdgePos[eA + 1], tetEdgePos[eA + 2],
        tetEdgeNorm[eA], tetEdgeNorm[eA + 1], tetEdgeNorm[eA + 2],
        tetEdgePos[eB], tetEdgePos[eB + 1], tetEdgePos[eB + 2],
        tetEdgeNorm[eB], tetEdgeNorm[eB + 1], tetEdgeNorm[eB + 2],
        tetEdgePos[eC], tetEdgePos[eC + 1], tetEdgePos[eC + 2],
        tetEdgeNorm[eC], tetEdgeNorm[eC + 1], tetEdgeNorm[eC + 2],
        outX, outY, outZ,
        emitVertex,
      );
      count += 3;
    }
  }

  return count;
}
