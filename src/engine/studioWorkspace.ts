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
  terrainMode: ViewportPaneTerrainMode;
  overlayMode: ViewportPaneOverlayMode;
  fluidStyle: ViewportPaneFluidStyle;
  resolutionScale: number | null;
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

