export interface AppVersionInfo {
  version: string;
  buildId: string;
  buildTime: string;
}

export const DEFAULT_APP_VERSION = '0.2.2';

export const APP_VERSION: string =
  typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : DEFAULT_APP_VERSION;

export const APP_BUILD_ID: string =
  typeof __APP_BUILD_ID__ !== 'undefined'
    ? __APP_BUILD_ID__
    : `${DEFAULT_APP_VERSION}-local`;

export const APP_BUILD_TIME: string =
  typeof __APP_BUILD_TIME__ !== 'undefined'
    ? __APP_BUILD_TIME__
    : '2026-12-11T00:00:00.000Z';

export const CURRENT_VERSION_INFO: AppVersionInfo = {
  version: APP_VERSION,
  buildId: APP_BUILD_ID,
  buildTime: APP_BUILD_TIME,
};

/**
 * Computes the next sequential release version (e.g. "0.1.0" -> "0.1.1" -> "0.1.2" -> "0.1.3").
 */
export function getNextSequentialVersion(currentVersion: string): string {
  const parts = currentVersion
    .trim()
    .replace(/^v/i, '')
    .split('-')[0]
    .split('.')
    .map((n) => {
      const parsed = Number.parseInt(n, 10);
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    });
  const major = parts[0] ?? 0;
  const minor = parts[1] ?? 1;
  const patch = (parts[2] ?? 0) + 1;
  return `${major}.${minor}.${patch}`;
}

/**
 * Compares two semantic version strings (e.g. "2.12.1" vs "2.12.0").
 * Returns > 0 if a > b, < 0 if a < b, 0 if equal.
 */
export function compareSemver(a: string, b: string): number {
  const clean = (s: string) =>
    s
      .trim()
      .replace(/^v/i, '')
      .split('-')[0]
      .split('.')
      .map((n) => {
        const parsed = Number.parseInt(n, 10);
        return Number.isFinite(parsed) ? parsed : 0;
      });
  const pa = clean(a);
  const pb = clean(b);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const da = pa[i] ?? 0;
    const db = pb[i] ?? 0;
    if (da !== db) return da - db;
  }
  return 0;
}

export function parseRemoteVersionInfo(
  raw: unknown,
): AppVersionInfo | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<AppVersionInfo>;
  if (typeof obj.version !== 'string' || !obj.version.trim()) return null;
  if (typeof obj.buildId !== 'string' || !obj.buildId.trim()) return null;
  return {
    version: obj.version.trim(),
    buildId: obj.buildId.trim(),
    buildTime:
      typeof obj.buildTime === 'string' && obj.buildTime.trim()
        ? obj.buildTime.trim()
        : '',
  };
}

export function evaluateVersionComparison(
  local: AppVersionInfo,
  remote: AppVersionInfo | null,
  swWaitingOrNeedRefresh: boolean,
): {
  hasUpdate: boolean;
  reason: 'sw-waiting' | 'newer-semver' | 'newer-build' | 'up-to-date';
} {
  if (swWaitingOrNeedRefresh) {
    return { hasUpdate: true, reason: 'sw-waiting' };
  }
  if (!remote) {
    return { hasUpdate: false, reason: 'up-to-date' };
  }
  const cmp = compareSemver(remote.version, local.version);
  if (cmp > 0) {
    return { hasUpdate: true, reason: 'newer-semver' };
  }
  if (cmp === 0 && remote.buildId !== local.buildId) {
    return { hasUpdate: true, reason: 'newer-build' };
  }
  return { hasUpdate: false, reason: 'up-to-date' };
}

export function formatShortBuildStamp(iso: string): string {
  if (!iso) return 'local';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 16);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${mm}-${dd} ${hh}:${min}`;
}

export interface VersionReleaseEntry {
  version: string;
  title: string;
  date: string;
  summary: string;
  highlights: ReadonlyArray<string>;
}

/**
 * Built-in chronological release notes displayed directly inside Version Management.
 */
export const APP_RELEASE_NOTES: ReadonlyArray<VersionReleaseEntry> = [
  {
    version: '0.2.2',
    title: '16 项真实精密 LOD 参数开放与预设彻底移除',
    date: '2027-01-01',
    summary: '彻底移除旧版“极清 / 均匀 / 省电”黑盒预设按钮，开放 5 大类共 16 项真实底层 LOD 参数的连续数值与滑块控制——既有精确工程数值，也能直观掌握每一项对画质、闪烁与帧率的实际影响。',
    highlights: [
      '屏幕像素误差连续调节 (SSE 0.5–32.0 px)：数值越小画面越细腻（0.5 px 为亚像素级极细），数值越大越流畅省电；全屏按投影像素均匀分级，告别视野中心细、四周突然粗糙的“靶心圈”',
      '远景宏观壳层过渡与曲线 (起始 1.05–12.0×R / 结束 1.1–16.0×R / 曲线幂次 0.25–4.0)：可随时开关远景烘焙球壳，并精确调节拉远镜头时“体素块 ↔ 远景球面”的淡入范围与平滑曲线',
      '防抖滞回与视锥外扩容 (SSE 滞回 0.50–1.00 / 分块滞回 0–20 m / 视锥倍率 1.00–2.50× / 近景豁免 0.50–6.00×)：相当于给 LOD 切换加缓冲带，移动或缩放视角不闪烁不抖动，并预先留住屏幕边缘附近的地形',
      '八叉树深度与流式缓存预算 (最小深度 0–8 / 最大深度 0–20 / 单帧 1–256 块 / 预算 0.5–33.3 ms / 几何缓存 256–16384 项)：自主决定地形最多细到哪一层、每帧允许花几毫秒建块，以及缓存多少地形块让转回视角秒开',
      '分块距离与阴影投射裁剪 (Auto / LOD0 / LOD1 / LOD2 · 距离阈值 · 阴影距离 0.5–12.0×R · 最高阴影等级 0/1/2)：精准控制各档分块切换距离，并可只让近处精细地形投射阴影，兼顾观感与帧率',
      '全端同步与防误触：渲染风格、调试面板、底部状态弹窗、系统设置及手机/平板顶栏悬浮面板全部开放，支持实时热力着色查看分层、一键“重置 LOD 默认值”，参数自动持久化保存，移动端支持键盘锁防误触拖动',
    ],
  },
  {
    version: '0.2.1',
    title: '零损耗多级几何缓存与实时视距切换提速',
    date: '2027-01-01',
    summary: '根治切换视角后重新构建地形块、反复执行噪声判定与高频 GC 卡顿的核心瓶颈，在零画质损失前提下实现真正的 360° 实时缓存复用。',
    highlights: [
      '新增持久化多接缝 GPU BufferGeometry LRU 缓存：同一地形块不同 seamMask 接缝版本均驻留缓存，回看或旋转视角 0 毫秒直接命中，彻底告别“换视角白加载”',
      '新增八叉树表面包围盒缓存与已构建子节点滞回保护：消除每帧重复 9 次 3D 噪声求值与背向节点折叠导致的接缝抖动重建',
      '贪心网格 22 个临时类型化数组全部复用至类级缓冲，消除构建期堆内存分配与 GC 掉帧，并修复稀疏块淘汰与全量扫描瓶颈',
      '启用真实阴影投射分级（远景 globe/hemi 块关闭实时阴影投射）与 O(visible) 可见集合遍历，大幅降低帧耗',
    ],
  },
  {
    version: '0.2.0',
    title: '四套独立 WebGPU 渲染管线与高精宏观行星壳层',
    date: '2027-01-01',
    summary: '彻底拆分原版 PBR、卡通 NPR+外扩描边、电影 2.39:1 胶片体渲染与物理 Oren-Nayar 大气散射四套完全独立的 WebGPU 渲染管线，并升级远景单次绘制宏观壳层与分帧流式 LOD。',
    highlights: [
      '卡通 NPR 管线：切换独立无光照材质，集成 3 阶硬边赛璐璐、45° 漫画半色调网点、硬切动漫高光与背面外扩墨线描边几何体',
      '电影史诗管线：岩层微浮雕、青橙高反差戏剧布光、自动 2.39:1 宽银幕黑边遮幅、胶片颗粒、暗角与暖色泛光',
      '物理真实管线：Oren-Nayar 粗糙行星漫反射 BRDF、Beer-Lambert 大气透射衰减、晨昏散射带与菲涅尔物理海面反射',
      '新增分帧切片烘焙高精宏观行星壳层与毫秒预算流式 LOD，消除远景突变与缩放卡顿',
    ],
  },
  {
    version: '0.1.8',
    title: '跨尺度守恒内核、因果时间轴与物理耦合记账',
    date: '2026-12-31',
    summary: '落地守恒审计内核、高级因果时间轴与大气/海洋/撞击/火山严格闭环质量能量耦合记账。',
    highlights: [
      '新增双层事件表、严格因果有向无环图与熵增时间线可视化导出',
      '建立行星挥发物储库与蒸发/降水/撞击/火山跨尺度严格对账矩阵',
    ],
  },
  {
    version: '0.1.7',
    title: '版本日志弹窗交互稳固与新手教程优化',
    date: '2026-12-26',
    summary: '修复版本管理面板切换「每次更新内容」选项卡时受外层折叠菜单事件穿透导致窗口关闭的问题。',
    highlights: [
      '修复折叠菜单内打开版本管理面板并点击「每次更新内容」选项卡时触发外部失焦关闭的缺陷',
      '隔离版本管理弹窗与新手教程弹窗的穿透事件，确保跨菜单呼出后切换页签与翻页稳定不闪烁',
      '版本号递进升级至 v0.1.7 并同步记录本次更新内容',
    ],
  },
  {
    version: '0.1.6',
    title: '末磁贴进度校准、视口自适应与底部观测余白',
    date: '2026-12-25',
    summary: '新增底部观测余白与高缩放主磁贴简化，并将顶部进度条 100% 终点校准至最后一个真实磁贴。',
    highlights: [
      '版本管理面板内置完整历史更新日志与交互式新手引导教程入口',
      '顶部连续进度条与精密刻度条 100% 基准改为按最后一个磁贴计算，不再计入底部留白区',
      '磁贴吸附模式下最后一个磁贴到达屏幕顶部后转为常规滑动，避免整块划走',
      '新增底部「观测余白」画作延伸区，确保末尾内容也能稳定滚动至视口顶部',
      '高缩放倍率或矮视口下自动约束磁贴最大高度，并简化放大首张主磁贴字体',
    ],
  },
  {
    version: '0.1.5',
    title: '磁贴吸附修正、触控板与鼠标隔离及平滑缩放',
    date: '2026-12-24',
    summary: '修复磁贴边缘穿透与触控板误判外接鼠标的问题，恢复并增强与浏览器同步的平滑 UI 缩放。',
    highlights: [
      '修复「磁贴吸附」「连续像素」「固定分页」三种滚动策略，滚动到磁贴时准确停靠边缘',
      '隔离触控板与鼠标积分状态：关闭触控板加速度后，外接鼠标仍可正常平滑滚动',
      '重新开放平滑 UI 缩放模式，并与浏览器原生缩放倍率联动同步',
    ],
  },
  {
    version: '0.1.4',
    title: '四向精密刻度条与手势模式切换球',
    date: '2026-12-22',
    summary: '上线顶/底/左/右四向可停靠精密滚动条与 3 级标尺，支持纵拉呼出模式切换球。',
    highlights: [
      '支持顶、底、左、右四向停靠精密进度条与 25% / 10% / 2.5% 三级精密刻度线',
      '从进度轨道垂直外拉可呼出滚动模式切换球，双击轨道一键重置回磁贴吸附',
      '支持固定像素步长调节与鼠标惯性曲线响应标定',
    ],
  },
  {
    version: '0.1.3',
    title: '12 套开始界面风格与自举式架构蓝图',
    date: '2026-12-19',
    summary: '扩展 12 套视觉风格及日/夜双主题，上线引擎架构拓扑图与性能瓶颈诊断模态台。',
    highlights: [
      '内置极简高密度、经典三栏、星图宇宙、编辑部报刊、科幻指挥舱等 12 套 UI 皮肤',
      '新增「架构蓝图」可视化台，展示模拟子系统拓扑、内存 slab 与实时启停控制',
    ],
  },
  {
    version: '0.1.2',
    title: '分形行星光追、多相流体与全外设适配',
    date: '2026-12-16',
    summary: '实现万公里至厘米跨尺度行星潜入、水/岩浆/蒸汽相变及键鼠触控手柄全平台适配。',
    highlights: [
      '支持分形行星多尺度潜入、大气热力学、FVM 流体相变与实时软阴影渲染',
      '覆盖键盘、鼠标、触控、手写笔、遥控器及 10 套物理游戏手柄（S01–S10）标定',
      '集成 Edge / iOS / Android PWA 能力探测与防滑动误触发右键防护',
    ],
  },
  {
    version: '0.1.1',
    title: '零三维首屏启动、径向圆盘与亲子科普舱',
    date: '2026-12-13',
    summary: '开始桌面启动零显卡负载，引入流畅拖拽径向菜单与护眼锁亲子陪娃舱。',
    highlights: [
      '开始界面零 Three.js / WebGPU 初始化开销，支持 TS3 复合种子编码导入导出',
      '引入多功能径向圆盘与「流畅拖拽模式」，按住滑出扇区松手即执行',
      '内置护眼安全锁亲子陪娃探索舱、地球物理小测验与经纬寻宝雷达',
    ],
  },
  {
    version: '0.1.0',
    title: 'Metabolism 核心沙盒基线发布',
    date: '2026-12-11',
    summary: '确立牛顿径向重力、Marching Cubes 体素地形、SPH 流体与 PWA 离线运行基线。',
    highlights: [
      '基于 WebGPU / Three.js 的体素行星构建与开凿/隧道/熔岩/造水工具集',
      '内置撤销重做历史栈、IndexedDB 存档与离线 PWA 版本校验机制',
    ],
  },
];

export function getReleaseNoteForVersion(version: string): VersionReleaseEntry | undefined {
  const clean = version.trim().replace(/^v/i, '');
  return APP_RELEASE_NOTES.find((entry) => entry.version === clean);
}

export function getCurrentReleaseNote(version = APP_VERSION): VersionReleaseEntry {
  return getReleaseNoteForVersion(version) ?? APP_RELEASE_NOTES[0];
}

