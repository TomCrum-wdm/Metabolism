export interface GalaxyPreset {
  id: string;
  name: string;
  armCount: number;
  armTwist: number;
  armSpread: number;
  coreRadius: number;
  galaxyTiltDeg: number;
  tiltAspect: number;
  desc: string;
}

export const GALAXY_PRESETS: ReadonlyArray<GalaxyPreset> = [
  {
    id: 'barred_double',
    name: '双棒星系 (参考图)',
    armCount: 2,
    armTwist: 3.2,
    armSpread: 0.11,
    coreRadius: 0.35,
    galaxyTiltDeg: -22,
    tiltAspect: 0.58,
    desc: '经典棒旋对称双臂，明亮琥珀核心与青蓝外臂',
  },
  {
    id: 'spore_five',
    name: 'Spore 仿生五臂',
    armCount: 5,
    armTwist: 2.8,
    armSpread: 0.13,
    coreRadius: 0.30,
    galaxyTiltDeg: -18,
    tiltAspect: 0.62,
    desc: 'Spore 经典五大旋臂体系，均匀分布的宜居恒星环',
  },
  {
    id: 'grand_m51',
    name: '宏伟旋涡 M51',
    armCount: 2,
    armTwist: 4.2,
    armSpread: 0.08,
    coreRadius: 0.24,
    galaxyTiltDeg: 0,
    tiltAspect: 0.95,
    desc: '正俯视高致密对数双旋臂，纤细星尘激波带',
  },
  {
    id: 'pinwheel_m101',
    name: '风车轮盘 M101',
    armCount: 4,
    armTwist: 3.6,
    armSpread: 0.12,
    coreRadius: 0.28,
    galaxyTiltDeg: -12,
    tiltAspect: 0.72,
    desc: '四旋臂风车结构，宽阔弥散恒星托儿所',
  },
  {
    id: 'edge_needle',
    name: '侧切针状 NGC4565',
    armCount: 2,
    armTwist: 3.4,
    armSpread: 0.07,
    coreRadius: 0.38,
    galaxyTiltDeg: -68,
    tiltAspect: 0.32,
    desc: '大倾角侧向切面，凸显隆起核球与扁平尘埃带',
  },
  {
    id: 'trifid_three',
    name: '三叶旋臂星系',
    armCount: 3,
    armTwist: 2.5,
    armSpread: 0.14,
    coreRadius: 0.32,
    galaxyTiltDeg: -15,
    tiltAspect: 0.66,
    desc: '三旋臂不对称螺旋，宽厚星际气体尘埃云',
  },
];

export interface Galaxy3DOrientation {
  pitchDeg: number;       // -90 to +90 degrees (tilt around X axis, e.g. edge-on vs face-on)
  yawDeg: number;         // 0 to 360 degrees (azimuth around Y axis)
  rollDeg: number;        // -180 to +180 degrees (in-plane tilt)
  diskThickness: number;  // 0.02 to 0.40 vertical scale height
  coreHeight: number;     // 0.10 to 0.60 core bulge vertical radius
  fov: number;            // 0.3 to 1.8 perspective depth factor
}

export const DEFAULT_3D_ORIENTATION: Galaxy3DOrientation = {
  pitchDeg: -22,
  yawDeg: 0,
  rollDeg: 0,
  diskThickness: 0.10,
  coreHeight: 0.32,
  fov: 0.85,
};

export interface Galaxy3DViewPreset {
  id: string;
  name: string;
  pitchDeg: number;
  yawDeg: number;
  rollDeg: number;
  desc: string;
}

export const GALAXY_3D_VIEW_PRESETS: ReadonlyArray<Galaxy3DViewPreset> = [
  {
    id: 'classic_oblique',
    name: '经典斜视透视 (-22°)',
    pitchDeg: -22,
    yawDeg: 0,
    rollDeg: 0,
    desc: '最适观赏视角，立体展示旋臂舒展与核心深度',
  },
  {
    id: 'face_on',
    name: '正俯视星盘 (0°)',
    pitchDeg: 0,
    yawDeg: 0,
    rollDeg: 0,
    desc: '全景平面天顶俯视，完整展现旋臂对数拓扑',
  },
  {
    id: 'edge_on',
    name: '侧切极窄刃面 (-86°)',
    pitchDeg: -86,
    yawDeg: 0,
    rollDeg: 0,
    desc: '侧面边缘切面，凸显星盘薄片结构与隆起核球',
  },
  {
    id: 'yaw_isometric',
    name: '三维等角航向 (45°/35°)',
    pitchDeg: -35,
    yawDeg: 45,
    rollDeg: 0,
    desc: '轴测立体航向，立体空间景深层次丰富',
  },
  {
    id: 'underside',
    name: '南天极仰视 (40°)',
    pitchDeg: 40,
    yawDeg: 135,
    rollDeg: 0,
    desc: '银河背面南天极仰视观测，展现背光立体流尘',
  },
];

// Wide-range zoom limits: 0.1x (deep cosmic void) to 20.0x (individual stellar core close-up)
export const GALAXY_ZOOM_MIN = 0.1;
export const GALAXY_ZOOM_MAX = 20.0;
export const GALAXY_ZOOM_DEFAULT = 1.0;

export const GALAXY_ZOOM_PRESETS: ReadonlyArray<{ label: string; zoom: number }> = [
  { label: '0.2x 深空', zoom: 0.2 },
  { label: '0.5x 广角', zoom: 0.5 },
  { label: '1.0x 标准', zoom: 1.0 },
  { label: '2.5x 旋臂', zoom: 2.5 },
  { label: '6.0x 星团', zoom: 6.0 },
  { label: '15.0x 核心', zoom: 15.0 },
];

export function clampGalaxyZoom(zoom: number): number {
  return Math.min(GALAXY_ZOOM_MAX, Math.max(GALAXY_ZOOM_MIN, Number(zoom.toFixed(2))));
}

export function computeZoomToCursorPan(
  prevZoom: number,
  nextZoom: number,
  prevPan: { x: number; y: number },
  cursor: { x: number; y: number },
  viewport: { width: number; height: number },
): { x: number; y: number } {
  const currentCx = viewport.width / 2 + prevPan.x;
  const currentCy = viewport.height / 2 + prevPan.y;
  const ratio = nextZoom / prevZoom;
  const newPanX = cursor.x - (cursor.x - currentCx) * ratio - viewport.width / 2;
  const newPanY = cursor.y - (cursor.y - currentCy) * ratio - viewport.height / 2;
  return {
    x: Math.round(newPanX),
    y: Math.round(newPanY),
  };
}

export function computeFocusSystemPan(
  systemScreenPos: { x: number; y: number },
  currentPan: { x: number; y: number },
  viewport: { width: number; height: number },
): { x: number; y: number } {
  return {
    x: Math.round(currentPan.x - (systemScreenPos.x - viewport.width / 2)),
    y: Math.round(currentPan.y - (systemScreenPos.y - viewport.height / 2)),
  };
}

export function clampArmParameters(params: {
  armCount: number;
  armTwist: number;
  armSpread: number;
  coreRadius: number;
  galaxyTiltDeg: number;
  tiltAspect: number;
}) {
  return {
    armCount: Math.min(6, Math.max(1, Math.round(params.armCount))),
    armTwist: Math.min(5.5, Math.max(1.0, Number(params.armTwist.toFixed(1)))),
    armSpread: Math.min(0.22, Math.max(0.04, Number(params.armSpread.toFixed(2)))),
    coreRadius: Math.min(0.50, Math.max(0.18, Number(params.coreRadius.toFixed(2)))),
    galaxyTiltDeg: Math.min(15, Math.max(-75, Math.round(params.galaxyTiltDeg))),
    tiltAspect: Math.min(0.95, Math.max(0.28, Number(params.tiltAspect.toFixed(2)))),
  };
}

export function clamp3DOrientation(params: Galaxy3DOrientation): Galaxy3DOrientation {
  return {
    pitchDeg: Math.min(90, Math.max(-90, Math.round(params.pitchDeg))),
    yawDeg: ((Math.round(params.yawDeg) % 360) + 360) % 360,
    rollDeg: Math.min(180, Math.max(-180, Math.round(params.rollDeg))),
    diskThickness: Math.min(0.40, Math.max(0.01, Number(params.diskThickness.toFixed(2)))),
    coreHeight: Math.min(0.60, Math.max(0.10, Number(params.coreHeight.toFixed(2)))),
    fov: Math.min(1.80, Math.max(0.20, Number(params.fov.toFixed(2)))),
  };
}

/**
 * Transforms a 3D coordinate (x, y, z) into 2D screen coordinates with 3D perspective.
 */
export function project3DPointToScreen(
  x: number,
  y: number,
  z: number,
  pitchRad: number,
  yawRad: number,
  rollRad: number,
  fovFactor: number,
  cx: number,
  cy: number,
  scale: number,
): { screenX: number; screenY: number; depth: number; visible: boolean; persp: number } {
  // 1. Yaw rotation around Y axis
  const cosY = Math.cos(yawRad);
  const sinY = Math.sin(yawRad);
  const x1 = x * cosY + z * sinY;
  const y1 = y;
  const z1 = -x * sinY + z * cosY;

  // 2. Pitch rotation around X axis
  const cosP = Math.cos(pitchRad);
  const sinP = Math.sin(pitchRad);
  const x2 = x1;
  const y2 = y1 * cosP - z1 * sinP;
  const z2 = y1 * sinP + z1 * cosP;

  // 3. Roll rotation around Z axis
  let x3 = x2;
  let y3 = y2;
  const z3 = z2;
  if (rollRad !== 0) {
    const cosR = Math.cos(rollRad);
    const sinR = Math.sin(rollRad);
    x3 = x2 * cosR - y2 * sinR;
    y3 = x2 * sinR + y2 * cosR;
  }

  // 4. Perspective projection
  const camDist = 2.4;
  const denom = camDist + z3 * fovFactor;
  if (denom <= 0.05) {
    return { screenX: cx, screenY: cy, depth: z3, visible: false, persp: 1.0 };
  }
  const persp = camDist / denom;

  return {
    screenX: cx + x3 * scale * persp,
    screenY: cy + y3 * scale * persp,
    depth: z3,
    visible: true,
    persp,
  };
}
