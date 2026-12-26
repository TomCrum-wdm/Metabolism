export type TutorialActionId =
  | 'open_worlds'
  | 'open_browser'
  | 'open_settings'
  | 'open_help';

export interface BeginnerTutorialBullet {
  label: string;
  detail: string;
}

export interface BeginnerTutorialStep {
  id: string;
  stepNum: string;
  category: string;
  title: string;
  summary: string;
  bullets: ReadonlyArray<BeginnerTutorialBullet>;
  keys?: ReadonlyArray<string>;
  tip: string;
  suggestedAction?: {
    id: TutorialActionId;
    label: string;
  };
}

export interface BeginnerTutorialState {
  completed: boolean;
  lastStepIndex: number;
  completedAt: number | null;
}

export const TUTORIAL_STORAGE_KEY = 'ts_beginner_tutorial_state_v1';

export const BEGINNER_TUTORIAL_STEPS: ReadonlyArray<BeginnerTutorialStep> = [
  {
    id: 'start-quick',
    stepNum: '01',
    category: '起步与创建世界',
    title: '零负载首屏与快速进入星球',
    summary:
      '开始界面不会预加载重型 3D 场景，确保零显卡占用即可流畅配置；选好参数后再按需生成进入立体星球。',
    bullets: [
      {
        label: '随机或输入种子',
        detail: '在 01 号主磁贴可点选预设星体（地球型、熔岩、冰卫等）或随机生成全新地貌编号。',
      },
      {
        label: '一键进入 3D 沙盒',
        detail: '点击主生成按钮后，系统会实时雕刻体素球壳、大气与流体并切换至三维视口。',
      },
      {
        label: 'TS3 复合编码分享',
        detail: '在「星球与存档」页可直接复制或导入 TS3 编码，随时还原同一颗星球的完整参数。',
      },
    ],
    tip: '本地世界变化会自动保存至浏览器 IndexedDB，随时可从「星球与存档」读取断点。',
    suggestedAction: {
      id: 'open_worlds',
      label: '打开星球与存档',
    },
  },
  {
    id: 'ui-navigation',
    stepNum: '02',
    category: '界面进度与缩放',
    title: '精密进度条、三模式滚动与平滑缩放',
    summary:
      '顶部与四向停靠进度条专门对应真实界面磁贴（100% 停在最后一个磁贴），支持拖拽定位与手势切模式。',
    bullets: [
      {
        label: '三种滚动模式',
        detail: '支持「磁贴吸附」「连续像素」「固定分页」；从进度轨道垂直外拉可呼出切换球，双击轨道重置。',
      },
      {
        label: '底部观测余白',
        detail: '页面底部预留观测画作留白，让最后一个磁贴也能滚到屏幕顶部；此时顶部进度条已停在 100%。',
      },
      {
        label: '平滑 UI 缩放',
        detail: '可在「浏览器适配」启用平滑缩放并同步浏览器缩放倍率，高倍率下主磁贴会自动简化放大字体。',
      },
    ],
    tip: '外接鼠标与触控板的滚动积分相互独立；若关闭触控板加速度，外接鼠标依旧可以流畅滚动。',
    suggestedAction: {
      id: 'open_browser',
      label: '打开浏览器适配',
    },
  },
  {
    id: 'camera-controls',
    stepNum: '03',
    category: '三维视角操控',
    title: '四视角相机、虚拟摇杆与微距精密',
    summary:
      '进入星球后，可用鼠标、触屏或手柄在轨道环绕、自由飞行、微距聚焦与地表漫游之间无缝切换。',
    bullets: [
      {
        label: '基础旋转与缩放',
        detail: '鼠标右键拖拽或触屏双指捏合旋转视角，滚轮或触屏缩放按钮平滑调整距离。',
      },
      {
        label: '极点解锁与地平归正',
        detail: '按 O 键可解锁 360° 无极点俯仰限制，按 \\ 键可一键让当前重力法线地平线归正。',
      },
      {
        label: '微距精密锁焦',
        detail: '切到微距精密模式后，拉近镜头不会发生画面偏移，并会在摇杆旁解锁微距灵敏度调节滑块。',
      },
    ],
    keys: ['Tab 切换相机', 'O 极点解锁', '\\ 地平归正', 'W A S D 移动'],
    tip: '切至触控或平板模式后，右侧缩放按钮与 XYZ 三轴按钮均支持按住拖动微调。',
  },
  {
    id: 'terrain-tools',
    stepNum: '04',
    category: '地质雕刻与物理',
    title: '开凿隧道、多相流体与撤回重做',
    summary:
      '从毫米级微观表面到千米级行星构造，所有修改均受牛顿径向重力与热力学流体引擎实时驱动。',
    bullets: [
      {
        label: '快速切选地质工具',
        detail: '按数字键 1–9 / 0 或在左侧工具栏选工具，可执行开凿、堆叠、隧道、激光、核爆、熔岩与造水。',
      },
      {
        label: '水 / 岩浆 / 蒸汽相变',
        detail: '熔岩与水体交汇会产生实时温差传导、汽化升腾与冷凝固化，可在 HUD 中切换热力与应力场图。',
      },
      {
        label: '随时撤回与系统暂停',
        detail: '误操作可用 Ctrl+Z / Ctrl+Y 回退；按 Esc / P 随时暂停并调节 10 项物理子系统或导出存档。',
      },
    ],
    keys: ['1-9 / 0 选工具', 'Ctrl+Z / Y 撤回重做', 'V / T / K 视图与启停', 'Esc / P 暂停控制'],
    tip: '拖住左侧工具栏右边缘可自由拉宽，面板会自动增加每行按钮数而不是把按钮拉变形。',
    suggestedAction: {
      id: 'open_settings',
      label: '打开系统与外设设置',
    },
  },
  {
    id: 'radial-and-version',
    stepNum: '05',
    category: '进阶效率与版本管理',
    title: '径向圆盘快捷操作与内置更新日志',
    summary:
      '掌握径向流畅拖拽与布局快捷键，并可随时从顶栏版本号进入版本管理中心查阅每次更新内容与本教程。',
    bullets: [
      {
        label: '多功能径向圆盘',
        detail: '右键或长按非工具区域展开圆环；启用「流畅拖拽模式」后按住直接滑向目标扇区松手即刻触发。',
      },
      {
        label: '双布局与无字视口',
        detail: '按 F4 切换工程工作台与 Spore 探索环，F8 切换纯图标无字极简模式，F11 一键沉浸全屏。',
      },
      {
        label: '版本管理与帮助随时重温',
        detail: '点击任意界面顶栏的版本号（如 v0.1.7）即可查看历次更新清单、检查 PWA 更新或重新打开本教程。',
      },
    ],
    keys: ['F4 布局切换', 'F8 无字图标', 'F11 全屏切换', '右键 / 长按 径向盘'],
    tip: '需要调用系统浏览器自带右键菜单时，直接在径向盘内点「单次显示原生浏览器菜单」即可。',
    suggestedAction: {
      id: 'open_help',
      label: '打开完整帮助手册',
    },
  },
];

export function clampBeginnerTutorialStepIndex(
  index: number,
  total: number = BEGINNER_TUTORIAL_STEPS.length,
): number {
  const safeTotal = Math.max(1, Math.floor(total));
  if (!Number.isFinite(index)) return 0;
  return Math.max(0, Math.min(safeTotal - 1, Math.round(index)));
}

export function loadBeginnerTutorialState(): BeginnerTutorialState {
  if (typeof window === 'undefined') {
    return { completed: false, lastStepIndex: 0, completedAt: null };
  }
  try {
    const raw = window.localStorage.getItem(TUTORIAL_STORAGE_KEY);
    if (!raw) return { completed: false, lastStepIndex: 0, completedAt: null };
    const parsed = JSON.parse(raw) as Partial<BeginnerTutorialState>;
    return {
      completed: Boolean(parsed.completed),
      lastStepIndex: clampBeginnerTutorialStepIndex(parsed.lastStepIndex ?? 0),
      completedAt:
        typeof parsed.completedAt === 'number' && Number.isFinite(parsed.completedAt)
          ? parsed.completedAt
          : null,
    };
  } catch {
    return { completed: false, lastStepIndex: 0, completedAt: null };
  }
}

export function saveBeginnerTutorialState(
  state: BeginnerTutorialState,
): BeginnerTutorialState {
  const normalized: BeginnerTutorialState = {
    completed: Boolean(state.completed),
    lastStepIndex: clampBeginnerTutorialStepIndex(state.lastStepIndex),
    completedAt: state.completedAt,
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(TUTORIAL_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore storage quota / private mode failures
    }
  }
  return normalized;
}

export function markBeginnerTutorialCompleted(
  lastStepIndex: number = BEGINNER_TUTORIAL_STEPS.length - 1,
): BeginnerTutorialState {
  return saveBeginnerTutorialState({
    completed: true,
    lastStepIndex: clampBeginnerTutorialStepIndex(lastStepIndex),
    completedAt: Date.now(),
  });
}

export function resetBeginnerTutorialState(): BeginnerTutorialState {
  return saveBeginnerTutorialState({
    completed: false,
    lastStepIndex: 0,
    completedAt: null,
  });
}
