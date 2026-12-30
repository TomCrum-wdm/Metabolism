import { stepSphericalTrackballBasis } from './cameraMath';
import {
  clampRenderResolutionScale,
  FluidRenderStyle,
  resolveFluidRenderStyle,
} from './renderStyle';
import { TerrainOverlayMode } from './voxelPlanet';
import { CameraMode } from './webgpuScene';

export type StudioWorkspaceId =
  | 'game'
  | 'modeling'
  | 'rendering'
  | 'video'
  | 'geology'
  | 'metabolism'
  | 'cosmos';

export type StudioPropertyTabId =
  | 'render_style'
  | 'observatory'
  | 'gravity'
  | 'studio'
  | 'system'
  | 'atmos'
  | 'survey'
  | 'metabolism'
  | 'debug'
  | 'companion';

export type StudioCommandCategory =
  | 'start'
  | 'edit'
  | 'view'
  | 'modeling'
  | 'render'
  | 'geology'
  | 'window'
  | 'help';

export interface StudioWorkspacePreset {
  readonly id: StudioWorkspaceId;
  readonly label: string;
  readonly shortLabel: string;
  readonly desc: string;
  readonly accentHex: string;
  readonly defaultPropertyTab: StudioPropertyTabId;
  readonly recommendedCamera?: CameraMode;
  readonly recommendedOverlay?: TerrainOverlayMode;
  readonly recommendedToolId?: string;
  readonly ribbonOpen: boolean;
  readonly leftRailOpen: boolean;
  readonly outlinerOpen: boolean;
  readonly propertiesOpen: boolean;
  readonly timelineOpen: boolean;
}

export const STUDIO_WORKSPACE_PRESETS: ReadonlyArray<StudioWorkspacePreset> = [
  {
    id: 'game',
    label: '游戏探索',
    shortLabel: '游戏',
    desc: '聚焦行星漫游、喷气飞行、天灾工具与亲子陪娃互动，释放最大 3D 探索视野',
    accentHex: '#38bdf8',
    defaultPropertyTab: 'companion',
    recommendedCamera: 'explorer',
    recommendedOverlay: 'material',
    ribbonOpen: true,
    leftRailOpen: true,
    outlinerOpen: true,
    propertiesOpen: false,
    timelineOpen: true,
  },
  {
    id: 'modeling',
    label: '体素建模',
    shortLabel: '建模',
    desc: '强化地形雕刻/堆叠/平滑工具、材料面板、笔刷工坊与体素边界可视化',
    accentHex: '#34d399',
    defaultPropertyTab: 'studio',
    recommendedCamera: 'orbit',
    recommendedOverlay: 'material',
    recommendedToolId: 'carve',
    ribbonOpen: true,
    leftRailOpen: true,
    outlinerOpen: true,
    propertiesOpen: true,
    timelineOpen: true,
  },
  {
    id: 'rendering',
    label: '渲染着色',
    shortLabel: '渲染',
    desc: '集中调度地形等值面算法、6种平滑流体表面模态、光影大气与后处理滤镜',
    accentHex: '#0ea5e9',
    defaultPropertyTab: 'render_style',
    recommendedOverlay: 'material',
    ribbonOpen: true,
    leftRailOpen: true,
    outlinerOpen: true,
    propertiesOpen: true,
    timelineOpen: true,
  },
  {
    id: 'video',
    label: '视频导演',
    shortLabel: '视频',
    desc: '电影感广角透视视角 + 时间轴运输控制 + 一键进入多轨导演工作室与高帧抓拍',
    accentHex: '#f472b6',
    defaultPropertyTab: 'atmos',
    recommendedCamera: 'perspective',
    recommendedOverlay: 'material',
    ribbonOpen: true,
    leftRailOpen: true,
    outlinerOpen: true,
    propertiesOpen: true,
    timelineOpen: true,
  },
  {
    id: 'geology',
    label: '地质测绘',
    shortLabel: '地质',
    desc: '自动挂载球面坐标网格、产状罗盘、测绘控制点、地形剖面与深部钻孔测井',
    accentHex: '#2dd4bf',
    defaultPropertyTab: 'survey',
    recommendedOverlay: 'pressure',
    recommendedToolId: 'hammer',
    ribbonOpen: true,
    leftRailOpen: true,
    outlinerOpen: true,
    propertiesOpen: true,
    timelineOpen: true,
  },
  {
    id: 'metabolism',
    label: '代谢热力',
    shortLabel: '代谢',
    desc: '开启欧拉 FVM 化学反应流、深时地质演化步进、星球剖面切开与热力温度场',
    accentHex: '#fbbf24',
    defaultPropertyTab: 'metabolism',
    recommendedOverlay: 'metabolism',
    ribbonOpen: true,
    leftRailOpen: true,
    outlinerOpen: true,
    propertiesOpen: true,
    timelineOpen: true,
  },
  {
    id: 'cosmos',
    label: '宇宙沙盘',
    shortLabel: '宇宙',
    desc: '星系生成、天体体素化发射、轨道力学操控与任意星球坐标系锁定工作区',
    accentHex: '#06b6d4',
    defaultPropertyTab: 'gravity',
    recommendedCamera: 'orbit',
    recommendedOverlay: 'material',
    recommendedToolId: 'manipulateBody',
    ribbonOpen: true,
    leftRailOpen: true,
    outlinerOpen: true,
    propertiesOpen: true,
    timelineOpen: true,
  },
];

export interface StudioCustomWorkspaceSlot {
  readonly id: string;
  readonly name: string;
  readonly basePreset: StudioWorkspaceId;
  readonly propertyTab: StudioPropertyTabId;
  readonly ribbonOpen: boolean;
  readonly leftRailOpen: boolean;
  readonly outlinerOpen: boolean;
  readonly propertiesOpen: boolean;
  readonly timelineOpen: boolean;
  readonly quickBarOpen: boolean;
}

export interface StudioCommandDescriptor {
  readonly id: string;
  readonly label: string;
  readonly shortLabel: string;
  readonly category: StudioCommandCategory;
  readonly shortcut?: string;
  readonly desc: string;
  readonly accentHex: string;
}

export const STUDIO_COMMAND_CATEGORIES: ReadonlyArray<{
  readonly id: StudioCommandCategory;
  readonly label: string;
}> = [
  { id: 'start', label: '开始与文件' },
  { id: 'edit', label: '编辑与历史' },
  { id: 'view', label: '视图与相机' },
  { id: 'modeling', label: '建模与工具' },
  { id: 'render', label: '渲染与流体' },
  { id: 'geology', label: '地质与代谢' },
  { id: 'window', label: '窗口与布局' },
  { id: 'help', label: '帮助与诊断' },
];

export const STUDIO_COMMAND_CATALOG: ReadonlyArray<StudioCommandDescriptor> = [
  // 开始与文件
  {
    id: 'file:quick_save',
    label: '快速保存星球快照',
    shortLabel: '保存快照',
    category: 'start',
    shortcut: 'Ctrl+S',
    desc: '将当前体素地形、流体粒子与视角保存至本地快速存档槽',
    accentHex: '#34d399',
  },
  {
    id: 'file:seed_modal',
    label: '打开世界种子工坊',
    shortLabel: '种子工坊',
    category: 'start',
    shortcut: 'B',
    desc: '创建新行星种子、调整半径/海洋比例或管理多存档槽位',
    accentHex: '#38bdf8',
  },
  {
    id: 'file:reset_planet',
    label: '随机重构新行星',
    shortLabel: '新随机球',
    category: 'start',
    desc: '基于新随机种子立即重建地貌与湖泊水文系统',
    accentHex: '#f59e0b',
  },
  {
    id: 'file:share_modal',
    label: '智能分享与直达链接',
    shortLabel: '分享链接',
    category: 'start',
    desc: '生成含种子参数的直达分享链接并支持系统分享面板',
    accentHex: '#22d3ee',
  },
  {
    id: 'file:return_title',
    label: '暂停并返回主菜单',
    shortLabel: '主菜单',
    category: 'start',
    shortcut: 'Esc',
    desc: '暂停实时物理模拟并打开暂停/主菜单控制台',
    accentHex: '#94a3b8',
  },

  // 编辑与历史
  {
    id: 'edit:undo',
    label: '撤销地形/流体修改',
    shortLabel: '撤销',
    category: 'edit',
    shortcut: 'Ctrl+Z',
    desc: '回退上一步体素雕刻或构造编辑操作',
    accentHex: '#38bdf8',
  },
  {
    id: 'edit:redo',
    label: '重做地形/流体修改',
    shortLabel: '重做',
    category: 'edit',
    shortcut: 'Ctrl+Y',
    desc: '恢复已撤销的地形编辑操作',
    accentHex: '#38bdf8',
  },
  {
    id: 'edit:clear_water',
    label: '排空全球水体流体',
    shortLabel: '清除水体',
    category: 'edit',
    desc: '立即清空行星表面及盆地中的全部液态水与蒸汽粒子',
    accentHex: '#0ea5e9',
  },
  {
    id: 'edit:open_tool_studio',
    label: '工具参数与工坊调校',
    shortLabel: '工具工坊',
    category: 'edit',
    desc: '在右侧属性栏展开画笔参数微调与自定义工具创建器',
    accentHex: '#fbbf24',
  },
  {
    id: 'edit:open_settings',
    label: '系统设置与浏览器适配',
    shortLabel: '系统设置',
    category: 'edit',
    shortcut: 'F2',
    desc: '打开性能、控制、右键菜单阈值与坐标系设置',
    accentHex: '#60a5fa',
  },

  // 视图与相机
  {
    id: 'view:next_camera',
    label: '轮换相机观察模式',
    shortLabel: '切换相机',
    category: 'view',
    shortcut: 'Tab',
    desc: '在探索、第一人称、轨道、微距、FPS、降落、透视与生物复眼相机间轮换',
    accentHex: '#38bdf8',
  },
  {
    id: 'view:camera_compound_eye',
    label: '切换至真实生物复眼视角',
    shortLabel: '生物复眼',
    category: 'view',
    desc: '启用多视点低分辨率小眼拼合、微视差与透镜畸变的生物复眼相机',
    accentHex: '#f59e0b',
  },
  {
    id: 'view:camera_orbit',
    label: '切换至高空轨道视角',
    shortLabel: '轨道视角',
    category: 'view',
    desc: '切至宏观全球轨道俯瞰摄像机',
    accentHex: '#818cf8',
  },
  {
    id: 'view:camera_first_person',
    label: '切换至第一人称地表视角',
    shortLabel: '第一人称',
    category: 'view',
    desc: '切至行星表面步行与大气散射第一人称视角',
    accentHex: '#34d399',
  },
  {
    id: 'view:focus_cursor',
    label: '对焦当前光标/靶点',
    shortLabel: '对焦目标',
    category: 'view',
    shortcut: 'F',
    desc: '将细节/透视相机枢轴精确对齐到指针所在表面点',
    accentHex: '#22d3ee',
  },
  {
    id: 'view:level_horizon',
    label: '一键平视归正地平线',
    shortLabel: '平视归正',
    category: 'view',
    shortcut: '\\',
    desc: '消除相机滚转倾斜并使视线平行于当地切平面',
    accentHex: '#2dd4bf',
  },
  {
    id: 'view:toggle_orbit_unlock',
    label: '切换极点 360° 解锁',
    shortLabel: '极点解锁',
    category: 'view',
    shortcut: 'O',
    desc: '允许或限制环绕轨道跨越南北极点连续翻转',
    accentHex: '#fbbf24',
  },
  {
    id: 'view:toggle_wireframe',
    label: '显示/隐藏网格线框',
    shortLabel: '线框模式',
    category: 'view',
    desc: '在 3D 视口叠加显示三角形/四边形拓扑线框',
    accentHex: '#a78bfa',
  },
  {
    id: 'view:toggle_voxel_edges',
    label: '开关体素棱边轮廓线',
    shortLabel: '体素边线',
    category: 'view',
    desc: '在地形材质表面叠加清晰体素晶格棱边',
    accentHex: '#38bdf8',
  },
  {
    id: 'view:toggle_coord_grid',
    label: '开关球面经纬坐标网格',
    shortLabel: '坐标网格',
    category: 'view',
    desc: '在行星表面显示经纬度参考网格与方向标线',
    accentHex: '#2dd4bf',
  },
  {
    id: 'view:toggle_gravity_vectors',
    label: '显示重力场矢量箭头',
    shortLabel: '重力矢量',
    category: 'view',
    shortcut: 'G',
    desc: '在三维空间绘制向心重力加速度矢量分布',
    accentHex: '#f59e0b',
  },
  {
    id: 'view:toggle_gyro',
    label: '显示/隐藏三维陀螺仪',
    shortLabel: '陀螺仪',
    category: 'view',
    shortcut: 'F7',
    desc: '控制视口右上角航空姿态仪与航向罗盘显隐',
    accentHex: '#38bdf8',
  },
  {
    id: 'view:cycle_gyro_style',
    label: '轮换 XYZ 三维陀螺仪样式',
    shortLabel: '陀螺仪样式',
    category: 'view',
    desc: '在人工地平线、XYZ三轴坐标球、机械万向节、3D导航球、HUD准星与XYZ矢量间轮换',
    accentHex: '#a78bfa',
  },
  {
    id: 'view:toggle_triview_quad',
    label: '一键切换三视图四分块 (透视/顶/前/右)',
    shortLabel: '三视图[4]',
    category: 'view',
    desc: '在单视口与四分块三视图工程布局（主透视 + 顶视 + 前视 + 右视）间一键切换',
    accentHex: '#22d3ee',
  },
  {
    id: 'view:add_viewport_pane',
    label: '添加一个新视口分块',
    shortLabel: '+ 添加视口',
    category: 'view',
    desc: '在当前多视口网格中新增独立三维观察视口（最多 9 分块）',
    accentHex: '#34d399',
  },

  // 建模与工具
  {
    id: 'tool:carve',
    label: '选用精密雕刻工具',
    shortLabel: '雕刻工具',
    category: 'modeling',
    shortcut: '1',
    desc: '实时削切并精雕地表体素地形轮廓',
    accentHex: '#38bdf8',
  },
  {
    id: 'tool:build',
    label: '选用堆叠造陆工具',
    shortLabel: '堆叠造陆',
    category: 'modeling',
    shortcut: '2',
    desc: '按选定岩石/冰晶/土壤材质堆积隆起山脉',
    accentHex: '#34d399',
  },
  {
    id: 'tool:smooth',
    label: '选用地形平滑工具',
    shortLabel: '平滑笔刷',
    category: 'modeling',
    shortcut: '3',
    desc: '柔化陡峭体素棱角并抚平侵蚀坑洼',
    accentHex: '#2dd4bf',
  },
  {
    id: 'tool:water',
    label: '选用注水造湖工具',
    shortLabel: '注入水体',
    category: 'modeling',
    shortcut: '4',
    desc: '发射多相液态水粒子汇聚成江河湖海',
    accentHex: '#0ea5e9',
  },
  {
    id: 'tool:magma',
    label: '选用火山岩浆喷涌工具',
    shortLabel: '火山岩浆',
    category: 'modeling',
    shortcut: '5',
    desc: '喷射高温玄武岩浆并与水发生沸腾冷却凝固反应',
    accentHex: '#f97316',
  },
  {
    id: 'tool:megaLaser',
    label: '选用轨道聚能激光工具',
    shortLabel: '聚能激光',
    category: 'modeling',
    desc: '高能光束穿凿行星岩层并产生高温融毁通道',
    accentHex: '#f43f5e',
  },
  {
    id: 'tool:tractorBeam',
    label: '选用引力牵引光束',
    shortLabel: '引力牵引',
    category: 'modeling',
    desc: '抓取拖拽岩石碎块与水体粒子至指定空域',
    accentHex: '#a78bfa',
  },

  // 渲染与流体
  {
    id: 'render:cycle_terrain_mode',
    label: '切换平滑曲面 / 方块体素',
    shortLabel: '平滑/方块',
    category: 'render',
    shortcut: 'V',
    desc: '在等值面光滑地形与方块体素网格之间一键切换',
    accentHex: '#34d399',
  },
  {
    id: 'render:cycle_smooth_algo',
    label: '轮换平滑等值面算法',
    shortLabel: '等值面算法',
    category: 'render',
    desc: '依次轮换 Marching Cubes、Surface Nets 与 Marching Tetrahedra',
    accentHex: '#10b981',
  },
  {
    id: 'render:cycle_blocky_algo',
    label: '轮换方块体素渲染算法',
    shortLabel: '方块算法',
    category: 'render',
    desc: '依次轮换 三角面网格、GPU 实例化立方体 与 GPU DDA 光线步进',
    accentHex: '#818cf8',
  },
  {
    id: 'render:cycle_fluid_style',
    label: '轮换流体液态渲染方式',
    shortLabel: '流体风格',
    category: 'render',
    desc: '在平滑混合、欧拉液面、SSFR、Metaball、光滑球体与多面体间切换',
    accentHex: '#0ea5e9',
  },
  {
    id: 'render:fluid_hybrid',
    label: '流体设为平滑液态表面混合',
    shortLabel: '平滑混合液',
    category: 'render',
    desc: '启用连续反光液面与飞沫粒子协同的默认平滑液态效果',
    accentHex: '#0ea5e9',
  },
  {
    id: 'render:fluid_ssfr',
    label: '流体设为 SSFR 屏幕空间平滑',
    shortLabel: 'SSFR 液态',
    category: 'render',
    desc: '以粒子深度双边滤波呈现连续折射液面',
    accentHex: '#2dd4bf',
  },
  {
    id: 'render:fluid_metaball',
    label: '流体设为 Metaball 密度场等值面',
    shortLabel: 'Metaball',
    category: 'render',
    desc: '实时高斯核融合成粘滞水滴与岩浆团块等值面',
    accentHex: '#f97316',
  },
  {
    id: 'render:screenshot',
    label: '导出高清 PNG 渲染截图',
    shortLabel: '高清截图',
    category: 'render',
    shortcut: 'F10',
    desc: '隐藏辅助线立即抓取当前 3D 视口高分辨率 PNG',
    accentHex: '#22d3ee',
  },
  {
    id: 'render:open_director',
    label: '打开多轨视频导演工作室',
    shortLabel: '导演剪辑',
    category: 'render',
    shortcut: 'F9',
    desc: '配置关键帧相机运镜、滤镜序列并导出高清视频',
    accentHex: '#f472b6',
  },
  {
    id: 'render:open_atmos',
    label: '大气散射与积云参数面板',
    shortLabel: '大气光影',
    category: 'render',
    shortcut: 'C',
    desc: '调节瑞利散射、云层厚薄、恒星方位与热力学温度场',
    accentHex: '#38bdf8',
  },

  // 地质与代谢
  {
    id: 'geo:cycle_overlay',
    label: '轮换物理场着色图层',
    shortLabel: '着色场',
    category: 'geology',
    shortcut: 'T',
    desc: '切换真实材质、温度场、静岩压力、体素层析、LOD 与代谢场',
    accentHex: '#f97316',
  },
  {
    id: 'geo:open_maps',
    label: '打开地理全景经纬图',
    shortLabel: '全景地图',
    category: 'geology',
    shortcut: 'N',
    desc: '查看球面投影地形图、等高线与控制点并点击瞬移',
    accentHex: '#38bdf8',
  },
  {
    id: 'geo:open_survey',
    label: '地质测绘控制网与钻孔',
    shortLabel: '地质测绘',
    category: 'geology',
    shortcut: 'U',
    desc: '管理控制点 BM、地形剖面线、倾角倾向与深部钻孔测井',
    accentHex: '#2dd4bf',
  },
  {
    id: 'geo:drop_benchmark',
    label: '在脚下打入测绘控制点',
    shortLabel: '打控制点',
    category: 'geology',
    desc: '记录当前地表位置的坐标、高程、坡度、岩性与重力数据',
    accentHex: '#14b8a6',
  },
  {
    id: 'geo:drill_borehole',
    label: '在脚下实施深部钻孔测井',
    shortLabel: '垂直钻井',
    category: 'geology',
    desc: '向地核方向钻探采样各深度岩层密度、温度与压力剖面',
    accentHex: '#06b6d4',
  },
  {
    id: 'geo:open_metabolism',
    label: '化学代谢与深时演化',
    shortLabel: '代谢演化',
    category: 'geology',
    shortcut: 'J',
    desc: '配置 FVM 反应超图、原胞活性监测与地质纪元加速演化',
    accentHex: '#34d399',
  },
  {
    id: 'geo:toggle_cutaway',
    label: '切换行星四象限剖面切开',
    shortLabel: '剖面切开',
    category: 'geology',
    desc: '实时切开行星地壳直视地幔岩浆对流与核心结构',
    accentHex: '#f59e0b',
  },
  {
    id: 'sim:toggle_pause',
    label: '冻结 / 恢复物理模拟',
    shortLabel: '暂停物理',
    category: 'geology',
    desc: '暂停或恢复流体、大气、热力与生物代谢的实时演进',
    accentHex: '#fbbf24',
  },
  {
    id: 'sim:step_once',
    label: '物理仿真单步推进',
    shortLabel: '单步推进',
    category: 'geology',
    desc: '在冻结状态下精确向前步进一帧物理模拟',
    accentHex: '#38bdf8',
  },
  {
    id: 'geo:deep_time_step',
    label: '推进深时地质演化 +10 Myr',
    shortLabel: '+10 Myr',
    category: 'geology',
    desc: '模拟一千万年尺度的构造抬升、风化剥蚀与板块热冷却',
    accentHex: '#a78bfa',
  },

  // 窗口与布局
  {
    id: 'win:toggle_ribbon',
    label: '展开 / 折叠办公功能区 (Ribbon)',
    shortLabel: '折叠功能区',
    category: 'window',
    shortcut: 'Ctrl+F1',
    desc: '切换顶部上下文工程功能区面板以释放更多三维画布高度',
    accentHex: '#38bdf8',
  },
  {
    id: 'win:toggle_quick_bar',
    label: '显示 / 隐藏快速操作停靠栏',
    shortLabel: '快速操作栏',
    category: 'window',
    desc: '切换固定在视口上方的自定义快捷功能条',
    accentHex: '#fbbf24',
  },
  {
    id: 'win:open_quick_popup',
    label: '弹出快速操作菜单 [Q]',
    shortLabel: '快速菜单',
    category: 'window',
    shortcut: 'Q',
    desc: '随时唤出自定义常用操作浮窗并支持手动增删排序',
    accentHex: '#fbbf24',
  },
  {
    id: 'win:toggle_outliner',
    label: '展开 / 收起场景大纲树',
    shortLabel: '场景大纲',
    category: 'window',
    desc: '控制右侧上方工程对象集合大纲面板的显隐',
    accentHex: '#818cf8',
  },
  {
    id: 'win:toggle_timeline',
    label: '展开 / 收起底部时间轴栏',
    shortLabel: '底部时间轴',
    category: 'window',
    desc: '控制底部模拟播放控制与状态栏显隐',
    accentHex: '#94a3b8',
  },
  {
    id: 'win:layout_workstation',
    label: '切换至原有工程工作台 UI',
    shortLabel: '经典工作台',
    category: 'window',
    shortcut: 'F4',
    desc: '保留并切回经典三栏工程工作台界面',
    accentHex: '#38bdf8',
  },
  {
    id: 'win:layout_spore',
    label: '切换至 Spore 探索 HUD 界面',
    shortLabel: 'Spore HUD',
    category: 'window',
    shortcut: 'F4',
    desc: '切至轻量级游戏胶囊探索界面',
    accentHex: '#34d399',
  },
  {
    id: 'win:toggle_fullscreen',
    label: '切换沉浸全屏模式',
    shortLabel: '沉浸全屏',
    category: 'window',
    shortcut: 'F11',
    desc: '进入或退出浏览器全屏/强制全屏工作状态',
    accentHex: '#10b981',
  },
  {
    id: 'win:toggle_zen',
    label: '纯享全屏（隐藏全部 UI）',
    shortLabel: '纯享视野',
    category: 'window',
    desc: '仅保留纯净三维行星画布进行无干扰观赏与录屏',
    accentHex: '#22d3ee',
  },

  // 帮助与诊断
  {
    id: 'help:shortcuts',
    label: '查看快捷键与工作流指南',
    shortLabel: '快捷键表',
    category: 'help',
    shortcut: '?',
    desc: '查阅全部键盘快捷键、鼠标手势与混合界面使用提示',
    accentHex: '#38bdf8',
  },
  {
    id: 'help:open_debug',
    label: '性能监测与体素探针面板',
    shortLabel: '性能探针',
    category: 'help',
    shortcut: 'F3',
    desc: '查看 WebGPU 管线耗时、显存、LOD 分布及体素采样探针',
    accentHex: '#34d399',
  },
  {
    id: 'help:open_companion',
    label: '亲子陪娃探索与绘本模式',
    shortLabel: '亲子探索',
    category: 'help',
    shortcut: 'F6',
    desc: '开启儿童安全护栏、科学问答徽章与协同角色预设',
    accentHex: '#f59e0b',
  },
  {
    id: 'cosmos:workspace',
    label: '切换至宇宙沙盘工作区',
    shortLabel: '宇宙沙盘',
    category: 'window',
    desc: '打开左侧轨道操控栏与右侧星系生成器、坐标系锁定控制台',
    accentHex: '#06b6d4',
  },
  {
    id: 'cosmos:galaxy_gen',
    label: '一键生成多体宇宙星系',
    shortLabel: '生成星系',
    category: 'geology',
    desc: '在星际尺度下随机创生恒星、行星带、环带巨行星与卫星系统',
    accentHex: '#22d3ee',
  },
  {
    id: 'cosmos:unlock_frame',
    label: '解除天体坐标系锁定',
    shortLabel: '解锁坐标系',
    category: 'view',
    desc: '将 3D 坐标系、相机跟踪与星图中心恢复为 TerraSphere 原点基准',
    accentHex: '#f59e0b',
  },

  // ── 扩展开始/编辑命令 ──
  {
    id: 'file:toggle_touch',
    label: '显示/隐藏触控虚拟摇杆',
    shortLabel: '触控手柄',
    category: 'start',
    desc: '在桌面或平板上手动开启/关闭屏幕触控方向键与动作按钮',
    accentHex: '#38bdf8',
  },
  {
    id: 'edit:open_pointer_picker',
    label: '打开鼠标指针样式选择器',
    shortLabel: '指针样式',
    category: 'edit',
    desc: '切换智能指针、精密工程准星、天体星盘或浏览器原生指针',
    accentHex: '#a78bfa',
  },
  {
    id: 'edit:cycle_button_display',
    label: '轮换按钮显示 (图文/纯图/纯文)',
    shortLabel: '按钮模式',
    category: 'edit',
    desc: '在图标+文字、纯图标紧凑模式与纯文字模式间切换',
    accentHex: '#2dd4bf',
  },
  {
    id: 'edit:cycle_icon_style',
    label: '轮换 UI 图标美术风格',
    shortLabel: '图标风格',
    category: 'edit',
    desc: '在工程制图、几何方块、彩绘玻璃、手绘油画等多套图标间切换',
    accentHex: '#f472b6',
  },

  // ── 扩展相机与视口比例命令 ──
  {
    id: 'view:camera_explorer',
    label: '切换至探索漫游相机',
    shortLabel: '探索视角',
    category: 'view',
    desc: '兼顾地表行动与行星曲率视野的经典探索跟随视角',
    accentHex: '#38bdf8',
  },
  {
    id: 'view:camera_detail',
    label: '切换至微距细节相机',
    shortLabel: '微距细节',
    category: 'view',
    desc: '贴近体素棱边与流体粒子的高精度雕刻检查视角',
    accentHex: '#22d3ee',
  },
  {
    id: 'view:camera_fps',
    label: '切换至自由飞行 FPS 视角',
    shortLabel: '自由FPS',
    category: 'view',
    desc: '无重力约束的六自由度穿越与星核探索视角',
    accentHex: '#f59e0b',
  },
  {
    id: 'view:camera_landing',
    label: '切换至着陆降落选点视角',
    shortLabel: '着陆选点',
    category: 'view',
    desc: '高空俯瞰全球地貌并选择任意地表点实施降落',
    accentHex: '#34d399',
  },
  {
    id: 'view:camera_perspective',
    label: '切换至电影广角透视视角',
    shortLabel: '广角透视',
    category: 'view',
    desc: '适合构图摄影与导演剪辑的高景深广角透视相机',
    accentHex: '#f472b6',
  },
  {
    id: 'view:frame_fill',
    label: '视口比例：铺满工作区',
    shortLabel: '视口铺满',
    category: 'view',
    desc: '让 3D 视口完整填充中央舞台全部宽高空间',
    accentHex: '#38bdf8',
  },
  {
    id: 'view:frame_square',
    label: '视口比例：1:1 正方形取景',
    shortLabel: '视口 1:1',
    category: 'view',
    desc: '以经典等比正方形取景框构图并居中显示',
    accentHex: '#818cf8',
  },
  {
    id: 'view:frame_wide',
    label: '视口比例：16:9 宽银幕取景',
    shortLabel: '视口 16:9',
    category: 'view',
    desc: '按 16:9 电影宽屏比例裁切显示中央 3D 视口',
    accentHex: '#22d3ee',
  },
  {
    id: 'view:frame_free',
    label: '视口比例：自由拖拽宽高',
    shortLabel: '自由视口',
    category: 'view',
    desc: '解锁视口右侧/底部/角落拖拽手柄自由调节宽高尺寸',
    accentHex: '#fbbf24',
  },

  // ── 扩展建模、天灾、流体与天体操控工具 ──
  {
    id: 'tool:extrude',
    label: '选用立柱拉伸工具',
    shortLabel: '立柱拉伸',
    category: 'modeling',
    desc: '沿表面法线向上拉伸立柱、石笋与高塔',
    accentHex: '#22c55e',
  },
  {
    id: 'tool:flatten',
    label: '选用球面整平工具',
    shortLabel: '球面整平',
    category: 'modeling',
    desc: '以首击高度修筑环绕星球的平整台地',
    accentHex: '#facc15',
  },
  {
    id: 'tool:terraform',
    label: '选用生态绿化工具',
    shortLabel: '生态绿化',
    category: 'modeling',
    desc: '将贫瘠岩层转化为沃土并洒下绿洲露水',
    accentHex: '#4ade80',
  },
  {
    id: 'tool:volcano',
    label: '选用活火山造山工具',
    shortLabel: '活火山',
    category: 'modeling',
    desc: '快速堆叠带炽热火山口的玄武岩活火山',
    accentHex: '#ea580c',
  },
  {
    id: 'tool:crystalGrow',
    label: '选用晶簇生长工具',
    shortLabel: '晶簇生长',
    category: 'modeling',
    desc: '从岩壁迸发放射状闪烁晶矿尖刺群落',
    accentHex: '#06b6d4',
  },
  {
    id: 'tool:bore',
    label: '选用剖面切割工具',
    shortLabel: '剖面切割',
    category: 'modeling',
    desc: '深度剖切星球外壳与地幔以观测内部结构',
    accentHex: '#e879f9',
  },
  {
    id: 'tool:tunnel',
    label: '选用穿透钻孔工具',
    shortLabel: '穿透钻孔',
    category: 'modeling',
    shortcut: '2',
    desc: '沿视线一击钻穿整颗星球与地核直达对跖面',
    accentHex: '#f59e0b',
  },
  {
    id: 'tool:laser',
    label: '选用轨道激光工具',
    shortLabel: '轨道激光',
    category: 'modeling',
    shortcut: '3',
    desc: '发射聚能激光束直穿星核并焦化孔壁',
    accentHex: '#f43f5e',
  },
  {
    id: 'tool:continuousLaser',
    label: '选用连续扫射激光工具',
    shortLabel: '连续激光',
    category: 'modeling',
    shortcut: '4',
    desc: '按住高频连射等离子扫射激光平滑切穿地壳',
    accentHex: '#fb7185',
  },
  {
    id: 'tool:explosion',
    label: '选用高爆炸药工具',
    shortLabel: '高爆炸药',
    category: 'modeling',
    shortcut: '6',
    desc: '瞬间引爆冲击波与弹坑，击飞岩石碎片与水浪',
    accentHex: '#f97316',
  },
  {
    id: 'tool:nuke',
    label: '选用热核弹头工具',
    shortLabel: '热核弹头',
    category: 'modeling',
    shortcut: '7',
    desc: '释放蘑菇云与双环冲击波轰出玻璃化巨坑',
    accentHex: '#eab308',
  },
  {
    id: 'tool:burn',
    label: '选用炽热燃烧工具',
    shortLabel: '炽热燃烧',
    category: 'modeling',
    shortcut: '8',
    desc: '点燃并焦化地表土石冰层产生高温热斑',
    accentHex: '#ef4444',
  },
  {
    id: 'tool:lightning',
    label: '选用天罚闪电工具',
    shortLabel: '天罚闪电',
    category: 'modeling',
    desc: '召唤高空分叉蓝白闪电劈碎岩石并熔铸晶矿',
    accentHex: '#60a5fa',
  },
  {
    id: 'tool:meteor',
    label: '选用陨石轰击工具',
    shortLabel: '陨石轰击',
    category: 'modeling',
    desc: '从深空发射燃烧陨星高速俯冲砸穿地壳',
    accentHex: '#fb923c',
  },
  {
    id: 'tool:orbitalStrike',
    label: '选用天基动能弹工具',
    shortLabel: '天基动能弹',
    category: 'modeling',
    desc: '齐射三发超高速轨道穿甲钨棒垂直轰击区域',
    accentHex: '#a855f7',
  },
  {
    id: 'tool:tornado',
    label: '选用气旋龙卷工具',
    shortLabel: '气旋龙卷',
    category: 'modeling',
    desc: '召唤席卷表土与水浪的旋转大气龙卷漏斗',
    accentHex: '#2dd4bf',
  },
  {
    id: 'tool:quake',
    label: '选用地震断层工具',
    shortLabel: '地震断层',
    category: 'modeling',
    desc: '沿撞击方向撕裂大裂谷与错断山脊',
    accentHex: '#ca8a04',
  },
  {
    id: 'tool:blackHole',
    label: '选用微型黑洞工具',
    shortLabel: '微型黑洞',
    category: 'modeling',
    desc: '形成局部奇点吸引水流并将其坍缩压实为晶矿',
    accentHex: '#818cf8',
  },
  {
    id: 'tool:worm',
    label: '选用体素蠕虫工具',
    shortLabel: '体素蠕虫',
    category: 'modeling',
    desc: '释放多节活体钻地蠕虫在星球内部蜿蜒啃噬',
    accentHex: '#84cc16',
  },
  {
    id: 'tool:geyser',
    label: '选用地热喷泉工具',
    shortLabel: '地热喷泉',
    category: 'modeling',
    desc: '喷出高速直冲天际的炽热喷泉水柱',
    accentHex: '#38bdf8',
  },
  {
    id: 'tool:freezeBeam',
    label: '选用极寒射线工具',
    shortLabel: '极寒射线',
    category: 'modeling',
    desc: '将山川海洋瞬间冻结为极冰并大幅降低温度',
    accentHex: '#bae6fd',
  },
  {
    id: 'tool:paint',
    label: '选用材质喷涂工具',
    shortLabel: '材质喷涂',
    category: 'modeling',
    desc: '纯改写矿物岩性着色而不破坏地形形状',
    accentHex: '#ec4899',
  },
  {
    id: 'tool:drain',
    label: '选用局部抽水工具',
    shortLabel: '局部抽水',
    category: 'modeling',
    shortcut: 'X',
    desc: '精准吸干光标范围内的液态水粒子',
    accentHex: '#94a3b8',
  },
  {
    id: 'tool:manipulateBody',
    label: '选用星体操控手工具',
    shortLabel: '星体操控',
    category: 'modeling',
    shortcut: 'M',
    desc: '在 3D 空间拖拽移动天体并按住 Shift 施加轨道速度',
    accentHex: '#38bdf8',
  },
  {
    id: 'tool:launchMoon',
    label: '选用发射卫星工具',
    shortLabel: '发射卫星',
    category: 'modeling',
    desc: '按切向轨道速度向行星系发射 N 体卫星',
    accentHex: '#38bdf8',
  },
  {
    id: 'tool:launchPlanet',
    label: '选用创生行星工具',
    shortLabel: '创生行星',
    category: 'modeling',
    desc: '在星系空间发射带环巨行星或岩质/海洋行星',
    accentHex: '#f59e0b',
  },
  {
    id: 'tool:launchStar',
    label: '选用点亮恒星工具',
    shortLabel: '点亮恒星',
    category: 'modeling',
    desc: '在星系外围点亮不同光谱恒星并照亮行星系统',
    accentHex: '#fde047',
  },
  {
    id: 'tool:launchComet',
    label: '选用洛希彗星工具',
    shortLabel: '洛希彗星',
    category: 'modeling',
    desc: '发射水冰彗星穿越洛希极限触发潮汐撕裂成环',
    accentHex: '#22d3ee',
  },
  {
    id: 'tool:accretionSwarm',
    label: '选用吸积星云工具',
    shortLabel: '吸积星云',
    category: 'modeling',
    desc: '注入高密度自引力星子碎屑云凝聚成新星',
    accentHex: '#10b981',
  },
  {
    id: 'tool:repulsorWell',
    label: '选用白洞斥力工具',
    shortLabel: '白洞斥力',
    category: 'modeling',
    desc: '放置负引力奇点井重塑空间等势线与行星环',
    accentHex: '#2dd4bf',
  },

  // ── 扩展渲染画质与面板命令 ──
  {
    id: 'render:quality_performance',
    label: '画质预设：流畅性能',
    shortLabel: '性能画质',
    category: 'render',
    desc: '关闭屏幕空间光追与体积步进优先保障极限雕刻帧率',
    accentHex: '#34d399',
  },
  {
    id: 'render:quality_balanced',
    label: '画质预设：均衡画质',
    shortLabel: '均衡画质',
    category: 'render',
    desc: '兼顾帧率与法线细节、大气散射及实时阴影表现',
    accentHex: '#38bdf8',
  },
  {
    id: 'render:quality_high',
    label: '画质预设：高精画质',
    shortLabel: '高精画质',
    category: 'render',
    desc: '开启环境光遮蔽、接触阴影、增强 PBR 与体积散射',
    accentHex: '#818cf8',
  },
  {
    id: 'render:quality_cinematic',
    label: '画质预设：电影级画质',
    shortLabel: '电影级',
    category: 'render',
    desc: '开启屏幕空间全局光照、高精度阴影与泛光特效',
    accentHex: '#f472b6',
  },
  {
    id: 'render:quality_raytraced',
    label: '画质预设：离线光追级',
    shortLabel: '离线光追',
    category: 'render',
    desc: '启用多采样抖动累积的高精度光线追踪渲染模式',
    accentHex: '#fbbf24',
  },
  {
    id: 'render:open_render_style',
    label: '打开渲染算法与风格面板',
    shortLabel: '渲染风格',
    category: 'render',
    desc: '在右侧属性栏直接调校 DDA 步数、Surface Nets 与 SSFR',
    accentHex: '#0ea5e9',
  },
  {
    id: 'render:toggle_hud_compact',
    label: '切换视口紧凑 HUD 模式',
    shortLabel: '紧凑 HUD',
    category: 'render',
    desc: '折叠或展开视口顶部工具栏与叠层控件以扩大视野',
    accentHex: '#94a3b8',
  },

  // ── 扩展地质叠加层、测量工具与代谢命令 ──
  {
    id: 'geo:overlay_material',
    label: '着色图层：真实材质',
    shortLabel: '真实材质',
    category: 'geology',
    desc: '以物理 PBR 矿物、水体与冰川材质呈现星球表面',
    accentHex: '#34d399',
  },
  {
    id: 'geo:overlay_temperature',
    label: '着色图层：热力温度场',
    shortLabel: '温度场',
    category: 'geology',
    desc: '按热力学温度映射地表冷暖等值色带分布',
    accentHex: '#f97316',
  },
  {
    id: 'geo:overlay_pressure',
    label: '着色图层：静岩压力场',
    shortLabel: '静岩压力',
    category: 'geology',
    desc: '显示地壳与地幔内部静岩压力梯度分布',
    accentHex: '#a78bfa',
  },
  {
    id: 'geo:overlay_density',
    label: '着色图层：体素层析密度',
    shortLabel: '体素层析',
    category: 'geology',
    desc: '透视呈现地下体素密度结构与空洞分布',
    accentHex: '#22d3ee',
  },
  {
    id: 'geo:overlay_metabolism',
    label: '着色图层：化学代谢活性',
    shortLabel: '代谢场',
    category: 'geology',
    desc: '叠加显示欧拉 FVM 化学反应活性与原胞热点',
    accentHex: '#10b981',
  },
  {
    id: 'geo:overlay_lod',
    label: '着色图层：LOD 分块网格',
    shortLabel: 'LOD网格',
    category: 'geology',
    desc: '可视化八叉树分块细节层级着色以便性能诊断',
    accentHex: '#fbbf24',
  },
  {
    id: 'geo:inject_metabolism',
    label: '注入化学代谢扰动脉冲',
    shortLabel: '代谢扰动',
    category: 'geology',
    desc: '向当前行星反应网络注入一次非平衡热化学扰动',
    accentHex: '#10b981',
  },
  {
    id: 'tool:surveyPin',
    label: '选用测量控制点工具',
    shortLabel: '测绘标桩',
    category: 'geology',
    desc: '在地表布设水准控制点并记录多坐标系坐标',
    accentHex: '#38bdf8',
  },
  {
    id: 'tool:surveyTransect',
    label: '选用测地剖面线工具',
    shortLabel: '测地剖面',
    category: 'geology',
    desc: '先后点击 A/B 两点测定大圆弧长与高程剖面',
    accentHex: '#2dd4bf',
  },
  {
    id: 'tool:surveyBorehole',
    label: '选用钻孔岩芯仪工具',
    shortLabel: '钻孔岩芯',
    category: 'geology',
    desc: '沿径向垂直钻探采样地下岩层与地温梯度',
    accentHex: '#a78bfa',
  },
  {
    id: 'tool:surveyClinometer',
    label: '选用地质产状仪工具',
    shortLabel: '产状罗盘',
    category: 'geology',
    desc: '测定岩层走向/倾向/倾角与局部坡度',
    accentHex: '#fbbf24',
  },

  // ── 扩展窗口与工作区直达命令 ──
  {
    id: 'ws:game',
    label: '工作区：游戏探索',
    shortLabel: '游戏区',
    category: 'window',
    shortcut: 'Alt+1',
    desc: '聚焦行星漫游、喷气飞行与亲子互动的大视野工作区',
    accentHex: '#38bdf8',
  },
  {
    id: 'ws:modeling',
    label: '工作区：体素建模',
    shortLabel: '建模区',
    category: 'window',
    shortcut: 'Alt+2',
    desc: '强化雕刻/堆叠/平滑工具与笔刷工坊的工作区',
    accentHex: '#34d399',
  },
  {
    id: 'ws:rendering',
    label: '工作区：渲染着色',
    shortLabel: '渲染区',
    category: 'window',
    shortcut: 'Alt+3',
    desc: '集中调度等值面、流体模态与大气光影的工作区',
    accentHex: '#0ea5e9',
  },
  {
    id: 'ws:video',
    label: '工作区：视频导演',
    shortLabel: '导演区',
    category: 'window',
    shortcut: 'Alt+4',
    desc: '电影感广角透视视角与多轨导演剪辑工作区',
    accentHex: '#f472b6',
  },
  {
    id: 'ws:geology',
    label: '工作区：地质测绘',
    shortLabel: '地质区',
    category: 'window',
    shortcut: 'Alt+5',
    desc: '自动挂载经纬网、控制点与剖面钻孔的工作区',
    accentHex: '#2dd4bf',
  },
  {
    id: 'ws:metabolism',
    label: '工作区：代谢热力',
    shortLabel: '代谢区',
    category: 'window',
    shortcut: 'Alt+6',
    desc: '聚焦 FVM 化学反应流、深时演化与热力场的工作区',
    accentHex: '#fbbf24',
  },
  {
    id: 'win:toggle_left_rail',
    label: '展开 / 收起左侧工具栏',
    shortLabel: '左侧工具栏',
    category: 'window',
    desc: '控制左侧体素与天体工具停靠栏显隐',
    accentHex: '#38bdf8',
  },
  {
    id: 'win:toggle_properties',
    label: '展开 / 收起右侧属性栏',
    shortLabel: '右侧属性栏',
    category: 'window',
    desc: '控制右侧多标签属性检查器面板显隐',
    accentHex: '#a78bfa',
  },
  {
    id: 'win:layout_observatory',
    label: '切换至天文台宽屏 UI',
    shortLabel: '天文台 UI',
    category: 'window',
    shortcut: 'F4',
    desc: '切换至全幅宽屏视口与黄铜刻度顶栏的天文台界面',
    accentHex: '#f59e0b',
  },

  // ── 扩展帮助与定制命令 ──
  {
    id: 'help:open_quick_manager',
    label: '管理与自定义快速操作菜单',
    shortLabel: '定制快捷',
    category: 'help',
    desc: '手动增删、排序并管理 [Q] 快速操作菜单里的全部命令',
    accentHex: '#fbbf24',
  },
  {
    id: 'help:open_observatory',
    label: '打开天文台星体观测面板',
    shortLabel: '天文观测',
    category: 'help',
    desc: '查看星球物理参数、轨道周期与宏观测绘摘要',
    accentHex: '#38bdf8',
  },

  // ── 存档槽位与场景预设 ──
  {
    id: 'file:save_slot_1',
    label: '存入槽位 1：主世界',
    shortLabel: '存槽 1',
    category: 'start',
    desc: '将当前星球完整地形与物理场保存至本地存档槽位 1',
    accentHex: '#34d399',
  },
  {
    id: 'file:save_slot_2',
    label: '存入槽位 2：工程演练',
    shortLabel: '存槽 2',
    category: 'start',
    desc: '将当前星球完整地形与物理场保存至本地存档槽位 2',
    accentHex: '#38bdf8',
  },
  {
    id: 'file:save_slot_3',
    label: '存入槽位 3：天灾快照',
    shortLabel: '存槽 3',
    category: 'start',
    desc: '将当前星球完整地形与物理场保存至本地存档槽位 3',
    accentHex: '#f59e0b',
  },
  {
    id: 'file:load_slot_1',
    label: '读取槽位 1：主世界',
    shortLabel: '读槽 1',
    category: 'start',
    desc: '从本地存档槽位 1 快速恢复星球状态',
    accentHex: '#22d3ee',
  },
  {
    id: 'file:load_slot_2',
    label: '读取槽位 2：工程演练',
    shortLabel: '读槽 2',
    category: 'start',
    desc: '从本地存档槽位 2 快速恢复星球状态',
    accentHex: '#818cf8',
  },
  {
    id: 'file:load_slot_3',
    label: '读取槽位 3：天灾快照',
    shortLabel: '读槽 3',
    category: 'start',
    desc: '从本地存档槽位 3 快速恢复星球状态',
    accentHex: '#a78bfa',
  },
  {
    id: 'file:copy_share_url',
    label: '复制当前星球分享直达链接',
    shortLabel: '复制链接',
    category: 'start',
    desc: '提取包含当前世界种子与配置的永久直达分享链接到剪贴板',
    accentHex: '#38bdf8',
  },
  {
    id: 'file:random_seed_reroll',
    label: '随机重投世界种子',
    shortLabel: '重投种子',
    category: 'start',
    desc: '换用全新哈希伪随机数重新播种星球地形地貌',
    accentHex: '#f43f5e',
  },
  {
    id: 'file:preset_earth_like',
    label: '世界预设：类地宜居水圈行星',
    shortLabel: '类地行星',
    category: 'start',
    desc: '生成大陆、山川、平原与温和液态海洋的经典类地行星',
    accentHex: '#34d399',
  },
  {
    id: 'file:preset_magma_proto',
    label: '世界预设：冥古宙岩浆火球',
    shortLabel: '岩浆火球',
    category: 'start',
    desc: '生成全地壳高温开裂、岩浆翻滚与极度干燥的早期原行星',
    accentHex: '#ef4444',
  },
  {
    id: 'file:preset_cryo_ice',
    label: '世界预设：全冰冻雪球行星',
    shortLabel: '冰封雪球',
    category: 'start',
    desc: '生成全球冰川覆盖、晶莹剔透的反光冰层与冻结海洋',
    accentHex: '#bae6fd',
  },
  {
    id: 'file:preset_titan_hydrocarbon',
    label: '世界预设：泰坦烃类大洋行星',
    shortLabel: '泰坦烃海',
    category: 'start',
    desc: '生成富氮浓密橙黄大气与液态甲烷-乙烷低温湖泊系统',
    accentHex: '#fbbf24',
  },

  // ── 画笔笔触与全局清理 ──
  {
    id: 'edit:brush_r1',
    label: '画笔笔触：微观 1 体素',
    shortLabel: '笔触 R=1',
    category: 'edit',
    desc: '切换雕刻与涂色笔触半径为最小 1 体素单位',
    accentHex: '#38bdf8',
  },
  {
    id: 'edit:brush_r2',
    label: '画笔笔触：精细 2 体素',
    shortLabel: '笔触 R=2',
    category: 'edit',
    desc: '切换雕刻与涂色笔触半径为精细 2 体素单位',
    accentHex: '#22d3ee',
  },
  {
    id: 'edit:brush_r4',
    label: '画笔笔触：标准 4 体素',
    shortLabel: '笔触 R=4',
    category: 'edit',
    desc: '切换雕刻与涂色笔触半径为标准 4 体素单位',
    accentHex: '#34d399',
  },
  {
    id: 'edit:brush_r8',
    label: '画笔笔触：广域 8 体素',
    shortLabel: '笔触 R=8',
    category: 'edit',
    desc: '切换雕刻与涂色笔触半径为广域 8 体素单位',
    accentHex: '#f59e0b',
  },
  {
    id: 'edit:brush_r16',
    label: '画笔笔触：巨型 16 体素',
    shortLabel: '笔触 R=16',
    category: 'edit',
    desc: '切换雕刻与涂色笔触半径为巨型 16 体素单位',
    accentHex: '#ef4444',
  },
  {
    id: 'edit:brush_r32',
    label: '画笔笔触：洲际 32 体素',
    shortLabel: '笔触 R=32',
    category: 'edit',
    desc: '切换雕刻与涂色笔触半径为超大洲际 32 体素单位',
    accentHex: '#a855f7',
  },
  {
    id: 'edit:brush_hardness_soft',
    label: '画笔羽化：柔和高斯边缘',
    shortLabel: '柔和边缘',
    category: 'edit',
    desc: '笔触边缘采用渐变柔和高斯衰减',
    accentHex: '#34d399',
  },
  {
    id: 'edit:brush_hardness_hard',
    label: '画笔羽化：刚性直角硬边',
    shortLabel: '硬直切边',
    category: 'edit',
    desc: '笔触边缘采用 100% 锐利阶跃截断',
    accentHex: '#ef4444',
  },
  {
    id: 'edit:clear_magma',
    label: '清空全球液态岩浆',
    shortLabel: '排空岩浆',
    category: 'edit',
    desc: '立即排干地表及盆地中的全部滚烫熔岩流体',
    accentHex: '#f97316',
  },
  {
    id: 'edit:clear_all_fluids',
    label: '清空全部流体粒子 (水+岩浆)',
    shortLabel: '清空全流体',
    category: 'edit',
    desc: '一键排干地表湖海与地下所有液态水与高温岩浆',
    accentHex: '#0ea5e9',
  },
  {
    id: 'edit:clear_all_benchmarks',
    label: '清除全部地质测绘控制点',
    shortLabel: '清除控制点',
    category: 'edit',
    desc: '从星球表面移除全部布设的水准控制点桩',
    accentHex: '#2dd4bf',
  },
  {
    id: 'edit:clear_all_boreholes',
    label: '清除全部垂直钻探测井',
    shortLabel: '清除测井',
    category: 'edit',
    desc: '重置并清空全球已打入的深层垂直地温测井记录',
    accentHex: '#06b6d4',
  },
  {
    id: 'edit:pointer_auto',
    label: '指针：智能自适应工具准星',
    shortLabel: '智能指针',
    category: 'edit',
    desc: '根据当前激活工具自动切换最佳形态指针',
    accentHex: '#38bdf8',
  },
  {
    id: 'edit:pointer_cursor',
    label: '指针：极简十字瞄准线',
    shortLabel: '十字准星',
    category: 'edit',
    desc: '启用高精度精密十字瞄准指针',
    accentHex: '#22d3ee',
  },
  {
    id: 'edit:pointer_camera',
    label: '指针：摄影构图视点针',
    shortLabel: '构图指针',
    category: 'edit',
    desc: '显示中心光圈与对齐网格的摄影指针',
    accentHex: '#818cf8',
  },
  {
    id: 'edit:pointer_blast',
    label: '指针：爆炸打击瞄准环',
    shortLabel: '爆炸瞄准',
    category: 'edit',
    desc: '天灾爆炸与火炮落点预测准星',
    accentHex: '#f97316',
  },
  {
    id: 'edit:pointer_survey',
    label: '指针：地质勘探量角规',
    shortLabel: '勘探测规',
    category: 'edit',
    desc: '测量坡度、走向与坐标的专用工程指针',
    accentHex: '#2dd4bf',
  },
  {
    id: 'edit:pointer_inspector',
    label: '指针：体素对象探针手',
    shortLabel: '探针指引',
    category: 'edit',
    desc: '用于拾取、诊断与检查 3D 对象的探针指针',
    accentHex: '#34d399',
  },
  {
    id: 'edit:pointer_native',
    label: '指针：操作系统原生箭头',
    shortLabel: '原生鼠标',
    category: 'edit',
    desc: '还原系统默认无延迟光标',
    accentHex: '#94a3b8',
  },

  // ── 正交六视图与姿态 ──
  {
    id: 'view:ortho_top',
    label: '三视图：正顶视视角 [+Y]',
    shortLabel: '正顶视',
    category: 'view',
    desc: '从北极垂直向下俯瞰星球赤道与两极',
    accentHex: '#38bdf8',
  },
  {
    id: 'view:ortho_bottom',
    label: '三视图：正底视视角 [-Y]',
    shortLabel: '正底视',
    category: 'view',
    desc: '从南极垂直向上仰望星球地表',
    accentHex: '#0ea5e9',
  },
  {
    id: 'view:ortho_front',
    label: '三视图：正前视视角 [+Z]',
    shortLabel: '正前视',
    category: 'view',
    desc: '沿本初子午线平视正前方赤道横截面',
    accentHex: '#34d399',
  },
  {
    id: 'view:ortho_back',
    label: '三视图：正后视视角 [-Z]',
    shortLabel: '正后视',
    category: 'view',
    desc: '平视对跖面后方赤道剖切面',
    accentHex: '#2dd4bf',
  },
  {
    id: 'view:ortho_right',
    label: '三视图：正右视视角 [+X]',
    shortLabel: '正右视',
    category: 'view',
    desc: '平视东经 90° 方向侧翼视角',
    accentHex: '#f59e0b',
  },
  {
    id: 'view:ortho_left',
    label: '三视图：正左视视角 [-X]',
    shortLabel: '正左视',
    category: 'view',
    desc: '平视西经 90° 方向侧翼视角',
    accentHex: '#fbbf24',
  },
  {
    id: 'view:ortho_iso',
    label: '三视图：轴测等轴视角 [ISO]',
    shortLabel: '轴测等角',
    category: 'view',
    desc: '切换至经典 45° 俯角工程轴测等轴测投影视角',
    accentHex: '#818cf8',
  },
  {
    id: 'view:loco_walk',
    label: '机动模式：地表行走与喷气背包',
    shortLabel: '地表喷气',
    category: 'view',
    desc: '贴合重力场地表的行走、奔跑与短距喷气升空',
    accentHex: '#34d399',
  },
  {
    id: 'view:loco_flight',
    label: '机动模式：六自由度矢量飞行',
    shortLabel: '矢量飞行',
    category: 'view',
    desc: '无重力拘束的全自由度深空穿梭飞行',
    accentHex: '#38bdf8',
  },
  {
    id: 'view:loco_ortho',
    label: '机动模式：XYZ 正交投影模式',
    shortLabel: '正交机动',
    category: 'view',
    desc: '沿笛卡尔坐标三轴正交网格精密平移',
    accentHex: '#a78bfa',
  },
  {
    id: 'view:toggle_pointer_lock',
    label: '切换 FPS 准星锁定状态',
    shortLabel: '锁定准星',
    category: 'view',
    desc: '捕获光标实现无边框第一人称直接鼠标旋转',
    accentHex: '#22d3ee',
  },
  {
    id: 'view:remove_sub_viewport',
    label: '关闭当前活动多视口分屏',
    shortLabel: '关闭分屏',
    category: 'view',
    desc: '在多视口网格中移除当前选中的独立观察视口',
    accentHex: '#ef4444',
  },

  // ── 全材质画笔直选 ──
  {
    id: 'mat:soil',
    label: '选用材质：沃土腐殖质',
    shortLabel: '材质:沃土',
    category: 'modeling',
    desc: '富含有机养分与微生物的肥沃地表土壤层',
    accentHex: '#4a8f4f',
  },
  {
    id: 'mat:stone',
    label: '选用材质：致密灰岩',
    shortLabel: '材质:灰岩',
    category: 'modeling',
    desc: '中生代碳酸盐沉积岩，抗压性强且利于雕刻陡崖',
    accentHex: '#7a828f',
  },
  {
    id: 'mat:basalt',
    label: '选用材质：玄武岩洋壳',
    shortLabel: '材质:玄武岩',
    category: 'modeling',
    desc: '高密度基性火山岩，广泛分布于大洋盆地与熔岩台地',
    accentHex: '#475569',
  },
  {
    id: 'mat:sandstone',
    label: '选用材质：红色砂岩',
    shortLabel: '材质:砂岩',
    category: 'modeling',
    desc: '风成红砂岩，适合构筑干旱峡谷与丹霞风貌',
    accentHex: '#c27d57',
  },
  {
    id: 'mat:crystal',
    label: '选用材质：高纯硅酸晶矿',
    shortLabel: '材质:晶矿',
    category: 'modeling',
    desc: '半透明棱镜折射闪烁的自发光稀有硅酸盐晶簇',
    accentHex: '#29d1e0',
  },
  {
    id: 'mat:ice',
    label: '选用材质：低温极冰',
    shortLabel: '材质:极冰',
    category: 'modeling',
    desc: '高硬度深蓝折射坚冰，高温下将融化为水',
    accentHex: '#bae6fd',
  },
  {
    id: 'mat:magma',
    label: '选用材质：高温熔岩基底',
    shortLabel: '材质:熔岩',
    category: 'modeling',
    desc: '超过 1200℃ 的半固态地幔熔融岩浆物质',
    accentHex: '#ff5500',
  },
  {
    id: 'mat:gold',
    label: '选用材质：重金属金矿带',
    shortLabel: '材质:金矿',
    category: 'modeling',
    desc: '富集于星核撞击坑边缘的重金属贵金属矿脉',
    accentHex: '#facc15',
  },
  {
    id: 'mat:granite',
    label: '选用材质：大陆花岗岩',
    shortLabel: '材质:花岗岩',
    category: 'modeling',
    desc: '深成侵入酸性岩石，结晶粗大构筑大陆板块脊梁',
    accentHex: '#94a3b8',
  },
  {
    id: 'mat:obsidian',
    label: '选用材质：火山黑曜岩',
    shortLabel: '材质:黑曜岩',
    category: 'modeling',
    desc: '酸性熔岩骤冷生成的天然黑色玻璃质致密岩体',
    accentHex: '#1e293b',
  },

  // ── 高级地貌塑造与天体沙盘 ──
  {
    id: 'sculpt:fill_crater',
    label: '一键整平光标陨石坑',
    shortLabel: '填平坑洼',
    category: 'modeling',
    desc: '自动识别局部撞击坑洼并使用地层原岩填补整平',
    accentHex: '#38bdf8',
  },
  {
    id: 'sculpt:invert_terrain',
    label: '局部地势凹凸反相',
    shortLabel: '地势反转',
    category: 'modeling',
    desc: '将选定区域山脊反相为深谷、坑洞反相为高耸山尖',
    accentHex: '#f59e0b',
  },
  {
    id: 'sculpt:ridge_uplift',
    label: '板块挤压山脉隆升',
    shortLabel: '山脉隆升',
    category: 'modeling',
    desc: '模拟两向汇聚应力引发地壳纵向屈曲褶皱隆起',
    accentHex: '#34d399',
  },
  {
    id: 'sculpt:rift_valley',
    label: '板块张裂地堑深谷',
    shortLabel: '张裂地堑',
    category: 'modeling',
    desc: '产生深达数千米的地壳断陷大裂谷',
    accentHex: '#ea580c',
  },
  {
    id: 'sculpt:island_archipelago',
    label: '生成海洋火山岛弧链',
    shortLabel: '火山岛链',
    category: 'modeling',
    desc: '沿俯冲带喷发一系列点状海岛与珊瑚暗礁',
    accentHex: '#06b6d4',
  },
  {
    id: 'sculpt:meteor_cluster',
    label: '流星雨密集群集轰击',
    shortLabel: '流星雨群',
    category: 'modeling',
    desc: '召唤连续数十颗燃烧小行星轰炸地表',
    accentHex: '#f97316',
  },
  {
    id: 'sculpt:mega_tsunami',
    label: '激发超大规模海啸浪潮',
    shortLabel: '超级海啸',
    category: 'modeling',
    desc: '在深海盆地掀起数百米高巨大环状流体海啸',
    accentHex: '#0ea5e9',
  },
  {
    id: 'sculpt:magma_chamber',
    label: '注入地下隐伏岩浆房',
    shortLabel: '注入岩浆房',
    category: 'modeling',
    desc: '在地壳浅层膨胀高温岩浆泡并准备火山喷发',
    accentHex: '#ef4444',
  },
  {
    id: 'sculpt:launch_gas_giant',
    label: '发射带环气态巨行星',
    shortLabel: '气态巨星',
    category: 'modeling',
    desc: '在深空生成巨大流体外壳与璀璨冰晶光环的天体',
    accentHex: '#fbbf24',
  },
  {
    id: 'sculpt:launch_neutron_star',
    label: '发射超密中子星吸积核',
    shortLabel: '中子星核',
    category: 'modeling',
    desc: '生成微小半径却具有超强引力陷阱的高速旋转中子星',
    accentHex: '#818cf8',
  },
  {
    id: 'sculpt:launch_binary_system',
    label: '发射双星互绕引力系统',
    shortLabel: '双星系统',
    category: 'modeling',
    desc: '成对注入拥有共同质心轨道的双星天体',
    accentHex: '#a855f7',
  },
  {
    id: 'sculpt:orbital_circularize',
    label: '天体轨道一键圆化 [Circularize]',
    shortLabel: '轨道圆化',
    category: 'modeling',
    desc: '计算并施加精确切向冲量使天体偏心率降为零',
    accentHex: '#22d3ee',
  },
  {
    id: 'sculpt:trigger_shatter',
    label: '引发天体洛希极限引力碎裂',
    shortLabel: '潮汐碎裂',
    category: 'modeling',
    desc: '将靠经过近的卫星撕裂为数千块环绕行星带的碎片',
    accentHex: '#f43f5e',
  },

  // ── 高级渲染算法与分辨率 ──
  {
    id: 'render:terrain_smooth',
    label: '地形网格：光滑连续等值面',
    shortLabel: '平滑曲面',
    category: 'render',
    desc: '使用连续三角网格渲染真实自然地形',
    accentHex: '#34d399',
  },
  {
    id: 'render:terrain_blocky',
    label: '地形网格：经典方块体素',
    shortLabel: '方块体素',
    category: 'render',
    desc: '使用正方晶格渲染纯粹经典体素世界',
    accentHex: '#818cf8',
  },
  {
    id: 'render:smooth_mc',
    label: '等值面算法：Marching Cubes',
    shortLabel: 'MC 等值面',
    category: 'render',
    desc: '经典移动立方体等值面多边形化管线',
    accentHex: '#38bdf8',
  },
  {
    id: 'render:smooth_sn',
    label: '等值面算法：Surface Nets',
    shortLabel: 'Surface Nets',
    category: 'render',
    desc: '拓扑优良且计算轻巧的表面网格松弛算法',
    accentHex: '#10b981',
  },
  {
    id: 'render:smooth_mt',
    label: '等值面算法：Marching Tetrahedra',
    shortLabel: '四面体剖分',
    category: 'render',
    desc: '彻底消除二义性的四面体分解等值面重建',
    accentHex: '#2dd4bf',
  },
  {
    id: 'render:blocky_mesh',
    label: '体素算法：合并三角形网格',
    shortLabel: '面合并体素',
    category: 'render',
    desc: '剔除隐藏内面后的静态优化三角面模型',
    accentHex: '#60a5fa',
  },
  {
    id: 'render:blocky_instanced',
    label: '体素算法：GPU 硬件实例化立方体',
    shortLabel: 'GPU 实例化',
    category: 'render',
    desc: '直接通过 GPU Hardware Instancing 快速绘制大量立方体',
    accentHex: '#a78bfa',
  },
  {
    id: 'render:blocky_dda',
    label: '体素算法：GPU DDA 光线步进',
    shortLabel: 'GPU DDA',
    category: 'render',
    desc: '视口直接在计算着色器里进行无多边形 3D DDA 步进',
    accentHex: '#f59e0b',
  },
  {
    id: 'render:fluid_spheres',
    label: '流体模态：光滑独立球元',
    shortLabel: '独立球元',
    category: 'render',
    desc: '每个流体粒子呈现为带菲涅尔反光的独立水球',
    accentHex: '#0ea5e9',
  },
  {
    id: 'render:fluid_poly',
    label: '流体模态：低多边形流动网格',
    shortLabel: 'Low-Poly液面',
    category: 'render',
    desc: '硬朗艺术风格的三角面多边形流动水面',
    accentHex: '#22d3ee',
  },
  {
    id: 'render:toggle_atmo_scattering',
    label: '开关物理大气散射与光晕',
    shortLabel: '大气散射',
    category: 'render',
    desc: '计算瑞利散射与米氏散射产生晨昏晚霞',
    accentHex: '#38bdf8',
  },
  {
    id: 'render:toggle_volumetric_fog',
    label: '开关积云体积光与光斑',
    shortLabel: '体积光影',
    category: 'render',
    desc: '光线穿透云隙形成的逼真丁达尔光束',
    accentHex: '#f59e0b',
  },
  {
    id: 'render:toggle_raytracing',
    label: '开关屏幕空间光线追踪 [SSR/SSGI]',
    shortLabel: '光追反射',
    category: 'render',
    desc: '水面、冰面与金属矿物的实时屏幕空间精确反射',
    accentHex: '#f472b6',
  },
  {
    id: 'render:toggle_ao',
    label: '开关环境光遮蔽 [GTAO]',
    shortLabel: '环境光遮蔽',
    category: 'render',
    desc: '沟壑、洞窟与山体凹陷处真实接触阴影',
    accentHex: '#94a3b8',
  },
  {
    id: 'render:toggle_bloom',
    label: '开关 HDR 高光光晕泛光',
    shortLabel: '高光泛光',
    category: 'render',
    desc: '熔岩、激光与恒星强烈发光物体的呼吸光晕',
    accentHex: '#fbbf24',
  },
  {
    id: 'render:res_scale_100',
    label: '内部渲染分辨率：100% 点对点',
    shortLabel: '分辨率 100%',
    category: 'render',
    desc: '以原始像素 1:1 绘制 3D 画布',
    accentHex: '#38bdf8',
  },
  {
    id: 'render:res_scale_150',
    label: '内部渲染分辨率：150% 超采样',
    shortLabel: '超清 150%',
    category: 'render',
    desc: '超采样渲染消除锯齿并提升微小晶矿光斑锐利度',
    accentHex: '#10b981',
  },
  {
    id: 'render:res_scale_50',
    label: '内部渲染分辨率：50% 极速模式',
    shortLabel: '加速 50%',
    category: 'render',
    desc: '降采样加速以在复杂天体碰撞时维持满帧率',
    accentHex: '#f59e0b',
  },

  // ── 行星生命演化纪元与环境参数 ──
  {
    id: 'epoch:epoch0_accretion',
    label: '纪元：Epoch 0 · 星子吸积期 [4.5 Ga]',
    shortLabel: '纪元:吸积期',
    category: 'geology',
    desc: '星际碎屑聚合、密集陨石重轰击与高能熔融初始阶段',
    accentHex: '#ef4444',
  },
  {
    id: 'epoch:epoch1_magma_ocean',
    label: '纪元：Epoch 1 · 岩浆海分异期 [4.3 Ga]',
    shortLabel: '纪元:岩浆海',
    category: 'geology',
    desc: '全球熔岩洋冷却、核幔圈层分异与早期玄武岩壳成型',
    accentHex: '#f97316',
  },
  {
    id: 'epoch:epoch2_condensation',
    label: '纪元：Epoch 2 · 原始大洋凝聚期 [3.8 Ga]',
    shortLabel: '纪元:原始洋',
    category: 'geology',
    desc: '大气水汽大规模暴雨冷却并注满全球构造盆地',
    accentHex: '#06b6d4',
  },
  {
    id: 'epoch:epoch3_tectonic_metabolism',
    label: '纪元：Epoch 3 · 板块构造代谢期 [2.5 Ga]',
    shortLabel: '纪元:构造带',
    category: 'geology',
    desc: '板块俯冲抬升与深海热泉口自催化前生命化学循环',
    accentHex: '#10b981',
  },
  {
    id: 'epoch:epoch4_biosphere_homeostasis',
    label: '纪元：Epoch 4 · 生物圈稳态期 [0.5 Ga]',
    shortLabel: '纪元:生物圈',
    category: 'geology',
    desc: '含氧宜居大气成型、植被覆盖与碳酸盐气候稳态调控',
    accentHex: '#34d399',
  },
  {
    id: 'epoch:epoch5_senescence',
    label: '纪元：Epoch 5 · 终末衰变期 [7.5 Ga]',
    shortLabel: '纪元:终末期',
    category: 'geology',
    desc: '地幔冷却固化、海洋蒸发逸散与恒星红巨星吞噬前夜',
    accentHex: '#a855f7',
  },
  {
    id: 'epoch:step_1myr',
    label: '深时演化加速：+1 Myr (一百万年)',
    shortLabel: '+1 Myr',
    category: 'geology',
    desc: '加速一百万年尺度的沉积搬运与河床下切',
    accentHex: '#38bdf8',
  },
  {
    id: 'epoch:step_50myr',
    label: '深时演化加速：+50 Myr (五千万年)',
    shortLabel: '+50 Myr',
    category: 'geology',
    desc: '板块漂移大洋闭合与造山带隆升演进',
    accentHex: '#f59e0b',
  },
  {
    id: 'epoch:step_100myr',
    label: '深时演化加速：+100 Myr (一亿年)',
    shortLabel: '+100 Myr',
    category: 'geology',
    desc: '超大陆裂解与新生代气候冷暖大周期转换',
    accentHex: '#ef4444',
  },
  {
    id: 'epoch:step_500myr',
    label: '深时演化加速：+500 Myr (五亿年)',
    shortLabel: '+500 Myr',
    category: 'geology',
    desc: '显生宙全流程巨变与板块构造旋回演进',
    accentHex: '#a78bfa',
  },
  {
    id: 'epoch:trigger_bombardment',
    label: '触发巨行星晚期重轰击事件',
    shortLabel: '大轰击事件',
    category: 'geology',
    desc: '模拟外太阳系行星轨道共振引发的大规模小行星暴雨',
    accentHex: '#f97316',
  },
  {
    id: 'env:gravity_zero',
    label: '物理环境：0G 完全微重力',
    shortLabel: '重力:0G',
    category: 'geology',
    desc: '取消向心引力，水体与碎屑漂浮悬空',
    accentHex: '#a855f7',
  },
  {
    id: 'env:gravity_moon',
    label: '物理环境：0.16G 月球低重力',
    shortLabel: '重力:0.16G',
    category: 'geology',
    desc: '1.62 m/s² 弱重力环境，跳跃更高且浪花飞扬持久',
    accentHex: '#94a3b8',
  },
  {
    id: 'env:gravity_mars',
    label: '物理环境：0.38G 火星中低重力',
    shortLabel: '重力:0.38G',
    category: 'geology',
    desc: '3.72 m/s² 环境，适合低重力山体构造稳定',
    accentHex: '#f97316',
  },
  {
    id: 'env:gravity_earth',
    label: '物理环境：1.0G 标准地球重力',
    shortLabel: '重力:1.0G',
    category: 'geology',
    desc: '9.81 m/s² 标准地表重力加速度',
    accentHex: '#34d399',
  },
  {
    id: 'env:gravity_jupiter',
    label: '物理环境：2.5G 木星强重力场',
    shortLabel: '重力:2.5G',
    category: 'geology',
    desc: '24.79 m/s² 超强重力，流体迅速铺平且极难跳起',
    accentHex: '#ef4444',
  },
  {
    id: 'env:sun_noon',
    label: '光照时间：正午顶空直射',
    shortLabel: '太阳正午',
    category: 'geology',
    desc: '日光垂直照射赤道无偏角明亮采光',
    accentHex: '#fbbf24',
  },
  {
    id: 'env:sun_dusk',
    label: '光照时间：黄昏壮丽晚霞',
    shortLabel: '黄昏落日',
    category: 'geology',
    desc: '低高度角斜射激发浓厚橙红大气散射',
    accentHex: '#f97316',
  },
  {
    id: 'env:sun_dawn',
    label: '光照时间：清晨初升拂晓',
    shortLabel: '清晨拂晓',
    category: 'geology',
    desc: '地平线上微光泛起呈现淡紫蓝晨光',
    accentHex: '#38bdf8',
  },
  {
    id: 'env:sun_midnight',
    label: '光照时间：子夜深邃暗夜',
    shortLabel: '子夜星空',
    category: 'geology',
    desc: '无日光干扰，清晰呈现晶矿自发光与深空银河',
    accentHex: '#818cf8',
  },
  {
    id: 'env:sim_speed_quarter',
    label: '模拟流速：0.25x 超慢动作',
    shortLabel: '流速 0.25x',
    category: 'geology',
    desc: '用于仔细观测流体碰撞飞沫与冲击波细微阶段',
    accentHex: '#2dd4bf',
  },
  {
    id: 'env:sim_speed_1x',
    label: '模拟流速：1.0x 现实基准',
    shortLabel: '流速 1.0x',
    category: 'geology',
    desc: '标准实时物理模拟演化速率',
    accentHex: '#34d399',
  },
  {
    id: 'env:sim_speed_5x',
    label: '模拟流速：5.0x 快速演化',
    shortLabel: '流速 5.0x',
    category: 'geology',
    desc: '加速流体流动沉降与大气积云飘移',
    accentHex: '#f59e0b',
  },

  // ── 窗口直达属性面板 ──
  {
    id: 'win:prop_tab_render',
    label: '面板直达：渲染算法与管线',
    shortLabel: '属性:渲染',
    category: 'window',
    desc: '展开右侧属性栏并切到渲染算法调校面板',
    accentHex: '#0ea5e9',
  },
  {
    id: 'win:prop_tab_observatory',
    label: '面板直达：天文台宏观观测',
    shortLabel: '属性:天文',
    category: 'window',
    desc: '展开右侧属性栏并切到行星物理学宏观数据面板',
    accentHex: '#38bdf8',
  },
  {
    id: 'win:prop_tab_gravity',
    label: '面板直达：宇宙天体引力沙盘',
    shortLabel: '属性:引力',
    category: 'window',
    desc: '展开右侧属性栏并切到多体轨道操控面板',
    accentHex: '#a855f7',
  },
  {
    id: 'win:prop_tab_studio',
    label: '面板直达：画笔与工坊配置',
    shortLabel: '属性:工坊',
    category: 'window',
    desc: '展开右侧属性栏并切到画笔参数面板',
    accentHex: '#34d399',
  },
  {
    id: 'win:prop_tab_system',
    label: '面板直达：系统与外设设置',
    shortLabel: '属性:系统',
    category: 'window',
    desc: '展开右侧属性栏并切到按键与系统设置面板',
    accentHex: '#f59e0b',
  },

  // ── 帮助、伴学与诊断 ──
  {
    id: 'help:toggle_kid_guard',
    label: '开启/关闭儿童安全护栏模式',
    shortLabel: '安全护栏',
    category: 'help',
    desc: '锁定高危核爆天灾工具，提供亲子科普伴学模式',
    accentHex: '#f59e0b',
  },
  {
    id: 'help:coop_role_pilot',
    label: '伴学角色：领航员驾驶舱预设',
    shortLabel: '领航员角色',
    category: 'help',
    desc: '聚焦相机飞跃与轨道导航的协作角色配置',
    accentHex: '#38bdf8',
  },
  {
    id: 'help:coop_role_geologist',
    label: '伴学角色：地质科考队员预设',
    shortLabel: '地质队员',
    category: 'help',
    desc: '聚焦打点、岩性测定与剖面分析的角色配置',
    accentHex: '#2dd4bf',
  },
  {
    id: 'help:coop_role_artist',
    label: '伴学角色：自然造物艺术家预设',
    shortLabel: '造物艺术家',
    category: 'help',
    desc: '聚焦造山、绿化、造水与晶矿点缀的建造角色',
    accentHex: '#ec4899',
  },
  {
    id: 'help:open_hardware_tester',
    label: '打开外设硬件与按键诊断面板',
    shortLabel: '硬件测试',
    category: 'help',
    desc: '检测键盘键位码、鼠标手势及手柄轴信号',
    accentHex: '#a78bfa',
  },
  {
    id: 'help:open_audio_settings',
    label: '空间音频与音效音量面板',
    shortLabel: '音效设置',
    category: 'help',
    desc: '调节流体浪潮、风声气旋与机械点击音效',
    accentHex: '#34d399',
  },
  {
    id: 'help:export_diagnostics',
    label: '导出系统运行与 GPU 诊断日志',
    shortLabel: '导出诊断',
    category: 'help',
    desc: '生成格式化显卡管线耗时、内存占用及报错排查快照',
    accentHex: '#94a3b8',
  },
];

export const DEFAULT_QUICK_FAVORITE_IDS: ReadonlyArray<string> = [
  'tool:carve',
  'tool:water',
  'tool:magma',
  'render:cycle_terrain_mode',
  'render:cycle_fluid_style',
  'view:level_horizon',
  'geo:toggle_cutaway',
  'render:screenshot',
  'sim:toggle_pause',
];

export const DEFAULT_QAT_IDS: ReadonlyArray<string> = [
  'file:quick_save',
  'edit:undo',
  'edit:redo',
  'sim:toggle_pause',
  'render:screenshot',
];

const STUDIO_PREFS_KEY = 'terrasphere_studio_pro_v1';

export type StudioViewportFrameMode = 'fill' | 'square' | 'wide_16_9' | 'free';
export type StudioMenuDropdownLayout = 'list' | 'grid' | 'icons';

export function resolveMenuDropdownLayout(v: unknown): StudioMenuDropdownLayout {
  if (v === 'list') return 'list';
  if (v === 'icons') return 'icons';
  return 'grid';
}

export interface RibbonCommandGroupPartition {
  primaryCmds: string[];
  stackedColumns: string[][];
}

/**
 * Partitions command IDs within a menu group into Office Ribbon chunks:
 * - 1 to 2 prominent primary hero cards (upper left)
 * - Remaining commands grouped into 3-4 row stacked columns (upper right)
 */
export function partitionRibbonCommandGroup(
  commandIds: ReadonlyArray<string>,
  rowsPerCol: number = 3,
): RibbonCommandGroupPartition {
  if (!commandIds || commandIds.length === 0) {
    return { primaryCmds: [], stackedColumns: [] };
  }
  if (commandIds.length <= 2) {
    return { primaryCmds: [...commandIds], stackedColumns: [] };
  }
  const primaryCount = commandIds.length >= 7 ? 2 : 1;
  const primaryCmds = commandIds.slice(0, primaryCount);
  const remaining = commandIds.slice(primaryCount);
  const stackedColumns: string[][] = [];
  const chunkSize = Math.max(2, Math.min(4, rowsPerCol));
  for (let i = 0; i < remaining.length; i += chunkSize) {
    stackedColumns.push(remaining.slice(i, i + chunkSize));
  }
  return { primaryCmds, stackedColumns };
}

export const STUDIO_VIEWPORT_FRAME_MODES: ReadonlyArray<{
  readonly id: StudioViewportFrameMode;
  readonly label: string;
  readonly desc: string;
}> = [
  { id: 'fill', label: '铺满', desc: '全幅填充中央3D视口工作区' },
  { id: 'square', label: '1:1', desc: '经典等比方窗摄影取景框' },
  { id: 'wide_16_9', label: '16:9', desc: '电影宽银幕横屏取景框' },
  { id: 'free', label: '自由', desc: '拖拽边框或手柄自由调节窗口宽高' },
];

export type ViewportPaneViewPreset =
  | 'active'
  | 'perspective'
  | 'top'
  | 'front'
  | 'right'
  | 'left'
  | 'back'
  | 'bottom'
  | 'iso';

export type ViewportPaneTerrainMode =
  | 'inherit'
  | 'smooth'
  | 'blocky_dda'
  | 'blocky_instanced'
  | 'wireframe'
  | 'voxel_edges';

export type ViewportPaneOverlayMode = 'inherit' | TerrainOverlayMode;
export type ViewportPaneFluidStyle = 'inherit' | FluidRenderStyle;

export const VIEWPORT_PANE_TERRAIN_MODE_OPTIONS: ReadonlyArray<{
  readonly id: ViewportPaneTerrainMode;
  readonly label: string;
  readonly shortLabel: string;
}> = [
  { id: 'inherit', label: '继承全局渲染模式', shortLabel: '继承' },
  { id: 'smooth', label: '平滑曲面网格', shortLabel: '平滑' },
  { id: 'blocky_dda', label: '方块 (GPU DDA步进)', shortLabel: 'DDA' },
  { id: 'blocky_instanced', label: '方块 (GPU实例化)', shortLabel: '方块' },
  { id: 'wireframe', label: '三角形线框模式', shortLabel: '线框' },
  { id: 'voxel_edges', label: '体素晶格棱边', shortLabel: '棱边' },
];

export const VIEWPORT_PANE_OVERLAY_OPTIONS: ReadonlyArray<{
  readonly id: ViewportPaneOverlayMode;
  readonly label: string;
  readonly shortLabel: string;
}> = [
  { id: 'inherit', label: '继承全局图层', shortLabel: '继承' },
  { id: 'material', label: '真实材质', shortLabel: '材质' },
  { id: 'temperature', label: '温度热力', shortLabel: '温度' },
  { id: 'pressure', label: '静岩压力', shortLabel: '压力' },
  { id: 'density', label: '体素密度', shortLabel: '密度' },
  { id: 'metabolism', label: '化学代谢', shortLabel: '代谢' },
];

export interface ViewportPaneConfig {
  id: string;
  label: string;
  viewPreset: ViewportPaneViewPreset;
  projection: 'perspective' | 'orthographic';
  orthoZoom: number;
  yawOffsetDeg: number;
  pitchOffsetDeg: number;
  /** World-space look-target offset normalized by planet baseRadius */
  panOffset: [number, number, number];
  terrainMode: ViewportPaneTerrainMode;
  overlayMode: ViewportPaneOverlayMode;
  fluidStyle: ViewportPaneFluidStyle;
  resolutionScale: number | null;
}

export const MAX_PANE_PAN_OFFSET_RADII = 4.0;

export function clampPanePanOffset(v: unknown): [number, number, number] {
  if (!Array.isArray(v) || v.length < 3) return [0, 0, 0];
  let x = typeof v[0] === 'number' && Number.isFinite(v[0]) ? v[0] : 0;
  let y = typeof v[1] === 'number' && Number.isFinite(v[1]) ? v[1] : 0;
  let z = typeof v[2] === 'number' && Number.isFinite(v[2]) ? v[2] : 0;
  const len = Math.hypot(x, y, z);
  if (len > MAX_PANE_PAN_OFFSET_RADII && len > 1e-6) {
    const s = MAX_PANE_PAN_OFFSET_RADII / len;
    x *= s;
    y *= s;
    z *= s;
  }
  return [Number(x.toFixed(3)), Number(y.toFixed(3)), Number(z.toFixed(3))];
}

export function resolveViewportPaneTerrainMode(v: unknown): ViewportPaneTerrainMode {
  if (
    v === 'inherit' ||
    v === 'smooth' ||
    v === 'blocky_dda' ||
    v === 'blocky_instanced' ||
    v === 'wireframe' ||
    v === 'voxel_edges'
  ) {
    return v;
  }
  return 'inherit';
}

export function resolveViewportPaneOverlayMode(v: unknown): ViewportPaneOverlayMode {
  if (
    v === 'inherit' ||
    v === 'material' ||
    v === 'temperature' ||
    v === 'density' ||
    v === 'metabolism' ||
    v === 'pressure'
  ) {
    return v;
  }
  return 'inherit';
}

export function resolveViewportPaneFluidStyle(v: unknown): ViewportPaneFluidStyle {
  if (v === 'inherit' || v === undefined || v === null) {
    return 'inherit';
  }
  return resolveFluidRenderStyle(v);
}

export function clampPaneYawDeg(deg: unknown): number {
  if (typeof deg !== 'number' || !Number.isFinite(deg)) return 0;
  let wrapped = ((deg + 180) % 360 + 360) % 360 - 180;
  if (wrapped <= -180) wrapped += 360;
  return Number(wrapped.toFixed(1));
}

export function clampPanePitchDeg(deg: unknown): number {
  if (typeof deg !== 'number' || !Number.isFinite(deg)) return 0;
  return Number(Math.max(-89, Math.min(89, deg)).toFixed(1));
}

export function computeSubPaneDirectionVectors(
  baseDir: readonly [number, number, number],
  baseUp: readonly [number, number, number],
  yawOffsetDeg: number,
  pitchOffsetDeg: number,
): { dir: [number, number, number]; up: [number, number, number] } {
  const yawRad = (clampPaneYawDeg(yawOffsetDeg) * Math.PI) / 180;
  const pitchRad = (clampPanePitchDeg(pitchOffsetDeg) * Math.PI) / 180;
  if (Math.abs(yawRad) < 1e-6 && Math.abs(pitchRad) < 1e-6) {
    const dLen = Math.hypot(baseDir[0], baseDir[1], baseDir[2]) || 1;
    const uLen = Math.hypot(baseUp[0], baseUp[1], baseUp[2]) || 1;
    return {
      dir: [baseDir[0] / dLen, baseDir[1] / dLen, baseDir[2] / dLen],
      up: [baseUp[0] / uLen, baseUp[1] / uLen, baseUp[2] / uLen],
    };
  }
  const basis = stepSphericalTrackballBasis(baseDir, baseUp, yawRad, pitchRad);
  return { dir: basis.radial, up: basis.up };
}

export interface ViewportPaneRect {
  readonly id: string;
  readonly col: number;
  readonly row: number;
  readonly cols: number;
  readonly rows: number;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export const VIEWPORT_PANE_VIEW_OPTIONS: ReadonlyArray<{
  readonly id: ViewportPaneViewPreset;
  readonly label: string;
  readonly shortLabel: string;
  readonly defaultProjection: 'perspective' | 'orthographic';
}> = [
  { id: 'active', label: '主相机同步视图', shortLabel: '主视图', defaultProjection: 'perspective' },
  { id: 'perspective', label: '自由透视 (3D)', shortLabel: '透视', defaultProjection: 'perspective' },
  { id: 'top', label: '顶视图 Top (+Y)', shortLabel: '顶视 +Y', defaultProjection: 'orthographic' },
  { id: 'front', label: '前视图 Front (+Z)', shortLabel: '前视 +Z', defaultProjection: 'orthographic' },
  { id: 'right', label: '右视图 Right (+X)', shortLabel: '右视 +X', defaultProjection: 'orthographic' },
  { id: 'left', label: '左视图 Left (-X)', shortLabel: '左视 -X', defaultProjection: 'orthographic' },
  { id: 'back', label: '后视图 Back (-Z)', shortLabel: '后视 -Z', defaultProjection: 'orthographic' },
  { id: 'bottom', label: '底视图 Bottom (-Y)', shortLabel: '底视 -Y', defaultProjection: 'orthographic' },
  { id: 'iso', label: '等轴测 Isometric', shortLabel: '等轴测', defaultProjection: 'orthographic' },
];

export const MAX_VIEWPORT_PANES = 9;

export function resolveViewportPaneViewPreset(v: unknown): ViewportPaneViewPreset {
  if (
    v === 'active' ||
    v === 'perspective' ||
    v === 'top' ||
    v === 'front' ||
    v === 'right' ||
    v === 'left' ||
    v === 'back' ||
    v === 'bottom' ||
    v === 'iso'
  ) {
    return v;
  }
  return 'active';
}

export function getViewportPaneViewMeta(id: ViewportPaneViewPreset) {
  return VIEWPORT_PANE_VIEW_OPTIONS.find((o) => o.id === id) ?? VIEWPORT_PANE_VIEW_OPTIONS[0];
}

function makeDefaultPane(
  id: string,
  label: string,
  viewPreset: ViewportPaneViewPreset,
  projection: 'perspective' | 'orthographic',
): ViewportPaneConfig {
  return {
    id,
    label,
    viewPreset,
    projection,
    orthoZoom: 1.0,
    yawOffsetDeg: 0,
    pitchOffsetDeg: 0,
    panOffset: [0, 0, 0],
    terrainMode: 'inherit',
    overlayMode: 'inherit',
    fluidStyle: 'inherit',
    resolutionScale: null,
  };
}

export function createSingleViewportPanes(): ViewportPaneConfig[] {
  return [makeDefaultPane('vp_main', '主视口', 'active', 'perspective')];
}

export function createTriViewQuadPanes(): ViewportPaneConfig[] {
  return [
    makeDefaultPane('vp_main', '透视 · 主视图', 'active', 'perspective'),
    makeDefaultPane('vp_top', '顶视图 (+Y)', 'top', 'orthographic'),
    makeDefaultPane('vp_front', '前视图 (+Z)', 'front', 'orthographic'),
    makeDefaultPane('vp_right', '右视图 (+X)', 'right', 'orthographic'),
  ];
}

export function addViewportPane(panes: ReadonlyArray<ViewportPaneConfig>): ViewportPaneConfig[] {
  if (panes.length >= MAX_VIEWPORT_PANES) return [...panes];
  const base = panes.length === 0 ? createSingleViewportPanes() : [...panes];
  const candidatePresets: ViewportPaneViewPreset[] = [
    'top',
    'front',
    'right',
    'iso',
    'left',
    'back',
    'bottom',
    'perspective',
  ];
  const used = new Set(base.map((p) => p.viewPreset));
  const nextPreset =
    candidatePresets.find((p) => !used.has(p)) ??
    candidatePresets[base.length % candidatePresets.length];
  const meta = getViewportPaneViewMeta(nextPreset);
  return [
    ...base,
    makeDefaultPane(
      `vp_${base.length + 1}_${nextPreset}`,
      meta.shortLabel,
      nextPreset,
      meta.defaultProjection,
    ),
  ];
}

export function removeViewportPane(
  panes: ReadonlyArray<ViewportPaneConfig>,
  id: string,
): ViewportPaneConfig[] {
  if (panes.length <= 1) return createSingleViewportPanes();
  const filtered = panes.filter((p) => p.id !== id);
  return filtered.length > 0 ? filtered : createSingleViewportPanes();
}

export function isTriViewQuadActive(panes: ReadonlyArray<ViewportPaneConfig>): boolean {
  if (panes.length !== 4) return false;
  const presets = panes.map((p) => p.viewPreset);
  return (
    presets.includes('top') &&
    presets.includes('front') &&
    presets.includes('right') &&
    (presets.includes('active') || presets.includes('perspective'))
  );
}

/**
 * Computes crisp pixel-aligned multi-viewport grid rectangles inside [0..width] x [0..height]
 * with zero hairline gaps (top-left origin matching both CSS overlay & WebGPU setViewport).
 */
export function computeMultiViewportPaneRects(
  panes: ReadonlyArray<ViewportPaneConfig>,
  containerWidth: number,
  containerHeight: number,
): ViewportPaneRect[] {
  const safePanes = panes.length > 0 ? panes : createSingleViewportPanes();
  const count = Math.min(MAX_VIEWPORT_PANES, safePanes.length);
  const w = Math.max(1, Math.floor(containerWidth));
  const h = Math.max(1, Math.floor(containerHeight));

  if (count === 1) {
    return [
      {
        id: safePanes[0].id,
        col: 0,
        row: 0,
        cols: 1,
        rows: 1,
        x: 0,
        y: 0,
        width: w,
        height: h,
      },
    ];
  }

  let cols = 2;
  let rows = 1;
  if (count === 2) {
    cols = w >= h * 0.85 ? 2 : 1;
    rows = cols === 2 ? 1 : 2;
  } else if (count === 3 || count === 4) {
    cols = 2;
    rows = 2;
  } else if (count <= 6) {
    cols = 3;
    rows = 2;
  } else {
    cols = 3;
    rows = 3;
  }

  const colEdges: number[] = [0];
  for (let c = 1; c < cols; c++) {
    colEdges.push(Math.round((w * c) / cols));
  }
  colEdges.push(w);

  const rowEdges: number[] = [0];
  for (let r = 1; r < rows; r++) {
    rowEdges.push(Math.round((h * r) / rows));
  }
  rowEdges.push(h);

  const out: ViewportPaneRect[] = [];
  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / cols);
    const col = i % cols;
    // For 3 panes in a 2x2 grid, make pane 0 span the left column or bottom pane span full width
    const isBottomLastOdd = count === 3 && i === 2 && cols === 2;
    const x0 = colEdges[col];
    const x1 = isBottomLastOdd ? colEdges[cols] : colEdges[col + 1];
    const y0 = rowEdges[row];
    const y1 = rowEdges[row + 1];
    out.push({
      id: safePanes[i].id,
      col,
      row,
      cols,
      rows,
      x: x0,
      y: y0,
      width: Math.max(1, x1 - x0),
      height: Math.max(1, y1 - y0),
    });
  }
  return out;
}

export interface StoredStudioProPrefs {
  workspacePreset: StudioWorkspaceId;
  activeCustomSlotId: string | null;
  customWorkspaces: StudioCustomWorkspaceSlot[];
  propertyTab: StudioPropertyTabId;
  ribbonOpen: boolean;
  quickBarOpen: boolean;
  leftRailOpen: boolean;
  outlinerOpen: boolean;
  propertiesOpen: boolean;
  timelineOpen: boolean;
  viewportFrameMode: StudioViewportFrameMode;
  viewportCustomWidthPx: number | null;
  viewportCustomHeightPx: number | null;
  rightDockWidthPx: number;
  viewportHudCompact: boolean;
  menuDropdownLayout: StudioMenuDropdownLayout;
  viewportPanes: ViewportPaneConfig[];
  activeViewportPaneId: string;
  quickFavoriteIds: string[];
  qatIds: string[];
}

export function clampRightDockWidth(w?: number, maxWidthPx = 620): number {
  if (typeof w !== 'number' || !Number.isFinite(w)) {
    return 396;
  }
  const safeMax = Math.max(300, Math.round(maxWidthPx));
  return Math.max(280, Math.min(safeMax, Math.round(w)));
}

export function resolveViewportFrameMode(v: unknown): StudioViewportFrameMode {
  if (v === 'fill' || v === 'square' || v === 'wide_16_9' || v === 'free') {
    return v;
  }
  return 'fill';
}

export function computeStudioViewportFrameRect(params: {
  stageWidth: number;
  stageHeight: number;
  mode: StudioViewportFrameMode;
  customWidthPx?: number | null;
  customHeightPx?: number | null;
}): { width: number; height: number; isFill: boolean } {
  const sw = Math.max(0, Math.floor(params.stageWidth));
  const sh = Math.max(0, Math.floor(params.stageHeight));
  if (sw <= 0 || sh <= 0) {
    return { width: 0, height: 0, isFill: true };
  }
  if (params.mode === 'fill') {
    return { width: sw, height: sh, isFill: true };
  }
  if (params.mode === 'square') {
    const side = Math.max(160, Math.min(sw, sh));
    return { width: side, height: side, isFill: false };
  }
  if (params.mode === 'wide_16_9') {
    const maxW = Math.min(sw, Math.floor((sh * 16) / 9));
    const width = Math.max(160, maxW);
    const height = Math.max(90, Math.min(sh, Math.floor((width * 9) / 16)));
    return { width, height, isFill: false };
  }
  const defaultFreeW = Math.max(240, Math.round(sw * 0.86));
  const defaultFreeH = Math.max(180, Math.round(sh * 0.86));
  const width = Math.max(
    Math.min(220, sw),
    Math.min(sw, Math.round(params.customWidthPx ?? defaultFreeW)),
  );
  const height = Math.max(
    Math.min(180, sh),
    Math.min(sh, Math.round(params.customHeightPx ?? defaultFreeH)),
  );
  return { width, height, isFill: false };
}

export function createDefaultStudioProPrefs(): StoredStudioProPrefs {
  return {
    workspacePreset: 'modeling',
    activeCustomSlotId: null,
    customWorkspaces: [],
    propertyTab: 'render_style',
    ribbonOpen: true,
    quickBarOpen: true,
    leftRailOpen: true,
    outlinerOpen: true,
    propertiesOpen: true,
    timelineOpen: true,
    viewportFrameMode: 'fill',
    viewportCustomWidthPx: null,
    viewportCustomHeightPx: null,
    rightDockWidthPx: 396,
    viewportHudCompact: false,
    menuDropdownLayout: 'grid',
    viewportPanes: createSingleViewportPanes(),
    activeViewportPaneId: 'vp_main',
    quickFavoriteIds: [...DEFAULT_QUICK_FAVORITE_IDS],
    qatIds: [...DEFAULT_QAT_IDS],
  };
}

export function resolveStudioWorkspacePreset(id: unknown): StudioWorkspacePreset {
  return (
    STUDIO_WORKSPACE_PRESETS.find((p) => p.id === id) ??
    STUDIO_WORKSPACE_PRESETS[1]
  );
}

export function resolveStudioPropertyTab(id: unknown): StudioPropertyTabId {
  if (
    id === 'render_style' ||
    id === 'observatory' ||
    id === 'gravity' ||
    id === 'studio' ||
    id === 'system' ||
    id === 'atmos' ||
    id === 'survey' ||
    id === 'metabolism' ||
    id === 'debug' ||
    id === 'companion'
  ) {
    return id;
  }
  return 'render_style';
}

export function getStudioCommandMeta(
  cmdId: string,
  customToolNames?: Record<string, string>,
): StudioCommandDescriptor | null {
  if (cmdId.startsWith('custom_tool:')) {
    const toolId = cmdId.slice('custom_tool:'.length);
    const title = customToolNames?.[toolId] ?? toolId;
    return {
      id: cmdId,
      label: `自定义工具：${title}`,
      shortLabel: title,
      category: 'modeling',
      desc: '用户创建的自定义行星交互工具',
      accentHex: '#f59e0b',
    };
  }
  return STUDIO_COMMAND_CATALOG.find((c) => c.id === cmdId) ?? null;
}

export function toggleQuickFavoriteId(list: ReadonlyArray<string>, id: string): string[] {
  if (list.includes(id)) {
    return list.filter((item) => item !== id);
  }
  return [...list, id];
}

export function addQuickFavoriteId(list: ReadonlyArray<string>, id: string): string[] {
  if (list.includes(id)) return [...list];
  return [...list, id];
}

export function removeQuickFavoriteId(list: ReadonlyArray<string>, id: string): string[] {
  return list.filter((item) => item !== id);
}

export function moveQuickFavoriteId(
  list: ReadonlyArray<string>,
  id: string,
  direction: -1 | 1,
): string[] {
  const idx = list.indexOf(id);
  if (idx < 0) return [...list];
  const nextIdx = idx + direction;
  if (nextIdx < 0 || nextIdx >= list.length) return [...list];
  const copy = [...list];
  const [item] = copy.splice(idx, 1);
  copy.splice(nextIdx, 0, item);
  return copy;
}

export function searchStudioCommands(
  query: string,
  category: StudioCommandCategory | 'all' = 'all',
  extraCustomTools: ReadonlyArray<{ id: string; name: string }> = [],
): StudioCommandDescriptor[] {
  const q = query.trim().toLowerCase();
  const customDescriptors: StudioCommandDescriptor[] = extraCustomTools.map((t) => ({
    id: `custom_tool:${t.id}`,
    label: `自定义工具：${t.name}`,
    shortLabel: t.name,
    category: 'modeling',
    desc: '用户工坊自定义创建的工具',
    accentHex: '#f59e0b',
  }));
  const all = [...STUDIO_COMMAND_CATALOG, ...customDescriptors];
  return all.filter((cmd) => {
    if (category !== 'all' && cmd.category !== category) return false;
    if (!q) return true;
    return (
      cmd.label.toLowerCase().includes(q) ||
      cmd.shortLabel.toLowerCase().includes(q) ||
      cmd.desc.toLowerCase().includes(q) ||
      (cmd.shortcut?.toLowerCase().includes(q) ?? false)
    );
  });
}

export function loadStudioProPrefs(): StoredStudioProPrefs {
  const defaults = createDefaultStudioProPrefs();
  try {
    const raw = localStorage.getItem(STUDIO_PREFS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<StoredStudioProPrefs>;
    const preset = resolveStudioWorkspacePreset(parsed.workspacePreset);
    const sanitizeIds = (arr: unknown, fallback: ReadonlyArray<string>): string[] => {
      if (!Array.isArray(arr)) return [...fallback];
      return arr.filter((x): x is string => typeof x === 'string' && x.length > 0);
    };
    const customWorkspaces = Array.isArray(parsed.customWorkspaces)
      ? parsed.customWorkspaces.filter(
          (w): w is StudioCustomWorkspaceSlot =>
            Boolean(w && typeof w.id === 'string' && typeof w.name === 'string'),
        )
      : [];
    const sanitizePanes = (rawPanes: unknown): ViewportPaneConfig[] => {
      if (!Array.isArray(rawPanes) || rawPanes.length === 0) {
        return createSingleViewportPanes();
      }
      const valid = rawPanes
        .filter((p): p is Partial<ViewportPaneConfig> => Boolean(p && typeof p.id === 'string'))
        .slice(0, MAX_VIEWPORT_PANES)
        .map((p, idx) => {
          const viewPreset = resolveViewportPaneViewPreset(p.viewPreset);
          const meta = getViewportPaneViewMeta(viewPreset);
          return {
            id: p.id || `vp_${idx + 1}`,
            label: typeof p.label === 'string' && p.label.trim() ? p.label : meta.shortLabel,
            viewPreset,
            projection: (p.projection === 'orthographic' || p.projection === 'perspective'
              ? p.projection
              : meta.defaultProjection) as 'perspective' | 'orthographic',
            orthoZoom:
              typeof p.orthoZoom === 'number' && Number.isFinite(p.orthoZoom)
                ? Math.max(0.15, Math.min(20, p.orthoZoom))
                : 1.0,
            yawOffsetDeg: clampPaneYawDeg(p.yawOffsetDeg),
            pitchOffsetDeg: clampPanePitchDeg(p.pitchOffsetDeg),
            panOffset: clampPanePanOffset(p.panOffset),
            terrainMode: resolveViewportPaneTerrainMode(p.terrainMode),
            overlayMode: resolveViewportPaneOverlayMode(p.overlayMode),
            fluidStyle: resolveViewportPaneFluidStyle(p.fluidStyle),
            resolutionScale:
              typeof p.resolutionScale === 'number' && Number.isFinite(p.resolutionScale)
                ? clampRenderResolutionScale(p.resolutionScale)
                : null,
          };
        });
      return valid.length > 0 ? valid : createSingleViewportPanes();
    };
    const loadedPanes = sanitizePanes(parsed.viewportPanes);
    const activeViewportPaneId =
      typeof parsed.activeViewportPaneId === 'string' &&
      loadedPanes.some((p) => p.id === parsed.activeViewportPaneId)
        ? parsed.activeViewportPaneId
        : loadedPanes[0].id;
    return {
      workspacePreset: preset.id,
      activeCustomSlotId:
        typeof parsed.activeCustomSlotId === 'string' ? parsed.activeCustomSlotId : null,
      customWorkspaces: customWorkspaces.slice(0, 6),
      propertyTab: resolveStudioPropertyTab(parsed.propertyTab),
      ribbonOpen: parsed.ribbonOpen ?? defaults.ribbonOpen,
      quickBarOpen: parsed.quickBarOpen ?? defaults.quickBarOpen,
      leftRailOpen: parsed.leftRailOpen ?? defaults.leftRailOpen,
      outlinerOpen: parsed.outlinerOpen ?? defaults.outlinerOpen,
      propertiesOpen: parsed.propertiesOpen ?? defaults.propertiesOpen,
      timelineOpen: parsed.timelineOpen ?? defaults.timelineOpen,
      viewportFrameMode: resolveViewportFrameMode(parsed.viewportFrameMode),
      viewportCustomWidthPx:
        typeof parsed.viewportCustomWidthPx === 'number' && Number.isFinite(parsed.viewportCustomWidthPx)
          ? Math.round(parsed.viewportCustomWidthPx)
          : null,
      viewportCustomHeightPx:
        typeof parsed.viewportCustomHeightPx === 'number' && Number.isFinite(parsed.viewportCustomHeightPx)
          ? Math.round(parsed.viewportCustomHeightPx)
          : null,
      rightDockWidthPx: clampRightDockWidth(parsed.rightDockWidthPx),
      viewportHudCompact: parsed.viewportHudCompact ?? defaults.viewportHudCompact,
      menuDropdownLayout: resolveMenuDropdownLayout(parsed.menuDropdownLayout),
      viewportPanes: loadedPanes,
      activeViewportPaneId,
      quickFavoriteIds: sanitizeIds(parsed.quickFavoriteIds, defaults.quickFavoriteIds),
      qatIds: sanitizeIds(parsed.qatIds, defaults.qatIds),
    };
  } catch {
    return defaults;
  }
}

export function saveStudioProPrefs(prefs: StoredStudioProPrefs): void {
  try {
    localStorage.setItem(STUDIO_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function computeOverflowSplitIndex(
  itemWidths: ReadonlyArray<number>,
  availableWidth: number,
  overflowBtnWidth: number,
  gapPx = 2,
): number {
  const n = itemWidths.length;
  if (n === 0 || availableWidth <= 0) return 0;
  let totalAll = 0;
  for (let i = 0; i < n; i++) {
    totalAll += itemWidths[i] + (i > 0 ? gapPx : 0);
  }
  if (totalAll <= availableWidth) return n;

  const budget = Math.max(0, availableWidth - overflowBtnWidth - gapPx);
  let acc = 0;
  let count = 0;
  for (let i = 0; i < n; i++) {
    const next = acc + itemWidths[i] + (i > 0 ? gapPx : 0);
    if (next <= budget) {
      acc = next;
      count++;
    } else {
      break;
    }
  }
  return count;
}

export function partitionOverflowWithActive<T>(
  items: ReadonlyArray<T>,
  itemWidths: ReadonlyArray<number>,
  availableWidth: number,
  overflowBtnWidth: number,
  activeIndex: number,
  gapPx = 2,
): { visible: T[]; overflow: T[] } {
  const count = computeOverflowSplitIndex(itemWidths, availableWidth, overflowBtnWidth, gapPx);
  if (count >= items.length) {
    return { visible: [...items], overflow: [] };
  }
  if (activeIndex < 0 || activeIndex >= items.length || activeIndex < count) {
    return {
      visible: items.slice(0, count),
      overflow: items.slice(count),
    };
  }
  const budget = Math.max(0, availableWidth - overflowBtnWidth - gapPx);
  const activeW = itemWidths[activeIndex] ?? 0;
  const remBudget = Math.max(0, budget - activeW - gapPx);
  let acc = 0;
  const visibleIdx: number[] = [];
  for (let i = 0; i < items.length; i++) {
    if (i === activeIndex) continue;
    const next = acc + (itemWidths[i] ?? 0) + (visibleIdx.length > 0 ? gapPx : 0);
    if (next <= remBudget) {
      acc = next;
      visibleIdx.push(i);
    } else {
      break;
    }
  }
  if (activeW <= budget) {
    visibleIdx.push(activeIndex);
  }
  const visibleSet = new Set(visibleIdx);
  return {
    visible: items.filter((_, i) => visibleSet.has(i)),
    overflow: items.filter((_, i) => !visibleSet.has(i)),
  };
}

export interface WorkspaceHeaderBudgetParams {
  headerWidth: number;
  leftFixedWidth: number;
  rightFixedWidth: number;
  menuNaturalWidth: number;
  workspaceNaturalWidth: number;
  saveBtnWidth: number;
  isCosmos?: boolean;
  cosmosScenariosNaturalWidth?: number;
}

/**
 * Computes the horizontal pixel budget available for the top-bar workspace switcher
 * purely from the header width and measured sibling controls, avoiding any shrink-wrap
 * ResizeObserver feedback loop on the tab strip itself.
 */
export function computeWorkspaceSwitcherBudgetPx(
  params: WorkspaceHeaderBudgetParams,
): number {
  const {
    headerWidth,
    leftFixedWidth,
    rightFixedWidth,
    menuNaturalWidth,
    workspaceNaturalWidth,
    saveBtnWidth,
    isCosmos = false,
    cosmosScenariosNaturalWidth = 280,
  } = params;

  const safeHeader = Math.max(320, headerWidth);
  const safeSave = Math.max(0, saveBtnWidth);
  const totalWsWanted = Math.max(64, workspaceNaturalWidth + safeSave);
  const outerChromePx = 28;
  const totalFlexBudget = Math.max(120, safeHeader - leftFixedWidth - rightFixedWidth - outerChromePx);

  if (isCosmos) {
    if (cosmosScenariosNaturalWidth + totalWsWanted <= totalFlexBudget) {
      return totalWsWanted;
    }
    const minScenarioReserve = Math.min(
      cosmosScenariosNaturalWidth,
      Math.max(136, Math.floor(totalFlexBudget * 0.42)),
    );
    return Math.min(totalWsWanted, Math.max(112, totalFlexBudget - minScenarioReserve));
  }

  if (menuNaturalWidth + totalWsWanted <= totalFlexBudget) {
    return totalWsWanted;
  }

  // Keep primary menus visible while giving workspace tabs all genuinely free space
  const desiredMenuAlloc = Math.min(
    menuNaturalWidth,
    Math.max(150, Math.floor(totalFlexBudget * 0.52)),
  );
  return Math.min(totalWsWanted, Math.max(112, totalFlexBudget - desiredMenuAlloc));
}
