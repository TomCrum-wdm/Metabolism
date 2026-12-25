import React, { useState } from 'react';
import {
  Camera,
  Compass,
  Hammer,
  HelpCircle,
  Keyboard,
  MousePointerClick,
} from 'lucide-react';

import { TitleAppearanceMode } from '../engine/seedTiles';
import { ScrubberDockSide } from '../engine/customScrollbar';

type HelpTopic = 'all' | 'camera' | 'radial' | 'sculpt' | 'shortcuts';

interface ShortcutRow {
  keys: string;
  action: string;
  detail: string;
}

const SHORTCUT_ROWS: ReadonlyArray<ShortcutRow> = [
  { keys: 'Esc / P', action: '暂停控制与性能剖析', detail: '冻结或实时调节 10 项物理子系统并保存存档' },
  { keys: 'Tab', action: '轮换相机模式', detail: '在自由视角、轨道环绕、微距精密、着陆模式间切换' },
  { keys: 'F4', action: '工作台 / Spore HUD', detail: '切换专业 CAD 工程工作台与 Spore 探索环状界面' },
  { keys: 'F8', action: '无字仅图标模式', detail: '切换纯图标极简模式以释放更多三维视口面积' },
  { keys: 'F11', action: '全屏沉浸切换', detail: '自适应原生全屏或 Edge/iOS 强制视口全屏' },
  { keys: 'Ctrl+Z / Y', action: '撤销与重做', detail: '随时回退或恢复体素雕刻与地质修改步骤' },
  { keys: '1-9 / 0', action: '快选地质工具', detail: '依次切换开凿、隧道、激光、核爆、熔岩、造水工具' },
  { keys: 'O / \\', action: '极点解锁 / 平视归正', detail: '解锁 360° 无极点俯仰限制，或一键校准地平线' },
  { keys: 'V / T / K', action: '渲染 / 场图 / 模拟启停', detail: '切换光滑网格与方块体素、热力/应力场及暂停模拟' },
];

export const TitleHelpView: React.FC<{
  appearanceMode?: TitleAppearanceMode;
  dockSide?: ScrubberDockSide;
}> = ({
  appearanceMode = 'dark',
  dockSide = 'top',
}) => {
  const [topic, setTopic] = useState<HelpTopic>('all');
  const isLight = appearanceMode === 'light';
  const isRightDock = dockSide === 'right';
  const edgeMarginCls = isRightDock ? 'ml-auto mr-0' : dockSide === 'left' ? 'mr-auto ml-0' : 'mx-auto';

  const showSection = (id: Exclude<HelpTopic, 'all'>) =>
    topic === 'all' || topic === id;

  const cardClass = isLight
    ? 'rounded-sm border border-slate-300 bg-white p-4 space-y-2.5 shadow-xs'
    : 'rounded-sm border border-slate-800 bg-[#0b111e] p-4 space-y-2.5';
  const headingClass = isLight
    ? 'font-display text-sm font-semibold text-slate-950'
    : 'font-display text-sm font-semibold text-white';
  const listClass = isLight
    ? 'space-y-2 text-xs text-slate-700 leading-relaxed'
    : 'space-y-2 text-xs text-slate-300 leading-relaxed';
  const strongClass = isLight ? 'text-slate-950 font-semibold' : 'text-white font-medium';

  return (
    <div
      data-testid="submenu-help-view"
      data-dock={dockSide}
      className={`max-w-5xl ${edgeMarginCls} w-full space-y-4`}
    >
      {/* Functional Category Filter Tabs */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 pb-3 border-b ${
          isRightDock ? 'flex-row-reverse' : ''
        } ${
          isLight ? 'border-slate-300' : 'border-slate-800/80'
        }`}
      >
        <div className={`flex items-center gap-2 ${isRightDock ? 'flex-row-reverse' : ''}`}>
          <HelpCircle className={`w-4 h-4 shrink-0 ${isLight ? 'text-sky-700' : 'text-sky-400'}`} />
          <h2 className={headingClass}>
            操作指南与功能说明书
          </h2>
        </div>

        <div
          className={`flex items-center gap-1 p-1 rounded-xs border ${
            isLight ? 'border-slate-300 bg-white' : 'border-slate-800 bg-[#0b111e]'
          }`}
        >
          {(
            [
              { id: 'all', label: '全部章节' },
              { id: 'camera', label: '相机与摇杆' },
              { id: 'radial', label: '径向圆盘' },
              { id: 'sculpt', label: '雕刻与流体' },
              { id: 'shortcuts', label: '快捷键' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTopic(item.id)}
              className={`h-7 px-3 rounded-xs text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                topic === item.id
                  ? isLight
                    ? 'bg-sky-600 border border-sky-700 text-white'
                    : 'bg-sky-500/20 border border-sky-400/60 text-sky-200'
                  : isLight
                    ? 'border border-transparent text-slate-600 hover:text-slate-950'
                    : 'border border-transparent text-slate-400 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Help Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {showSection('camera') && (
          <article data-scrub-section="01·相机摇杆" className={cardClass}>
            <div className={`flex items-center gap-2 ${isLight ? 'text-sky-700' : 'text-sky-300'}`}>
              <span
                data-jump-left-anchor="true"
                className="font-mono-tabular text-xs font-bold px-1.5 py-0.5 rounded-xs border border-sky-400/60 bg-sky-950/80 text-sky-200 shadow-xs shrink-0"
              >
                01
              </span>
              <Camera className="w-4 h-4 shrink-0" />
              <h3 className={headingClass}>
                多视角相机与触控微操
              </h3>
            </div>
            <ul className={listClass}>
              <li>
                <span className={strongClass}>视角旋转与缩放：</span>
                鼠标右键拖拽或双指捏合旋转，滚轮缩放视角；触控模式下右侧缩放与 XYZ 三轴按钮均支持点击微调或按住上下/左右滑动。
              </li>
              <li>
                <span className={strongClass}>相机同步摇杆：</span>
                切换不同相机模式时，左侧虚拟摇杆自动匹配当前视角手势逻辑与视觉风格。
              </li>
              <li>
                <span className={strongClass}>微距精密模式：</span>
                缩放推进时视角严格锁定在目标点而不发生右偏，并在摇杆旁提供独立的微距移动灵敏度滑块。
              </li>
            </ul>
          </article>
        )}

        {showSection('radial') && (
          <article data-scrub-section="02·径向圆盘" className={cardClass}>
            <div className={`flex items-center gap-2 ${isLight ? 'text-cyan-700' : 'text-cyan-300'}`}>
              <span
                data-jump-left-anchor="true"
                className="font-mono-tabular text-xs font-bold px-1.5 py-0.5 rounded-xs border border-cyan-400/60 bg-cyan-950/80 text-cyan-200 shadow-xs shrink-0"
              >
                02
              </span>
              <MousePointerClick className="w-4 h-4 shrink-0" />
              <h3 className={headingClass}>
                多功能径向圆盘与流畅模式
              </h3>
            </div>
            <ul className={listClass}>
              <li>
                <span className={strongClass}>智能右键 / 长按路由：</span>
                在非工具画布与功能区长按或右键，自动展开对应圆环菜单；右键点击相机等专项按钮将直达相机径向盘。
              </li>
              <li>
                <span className={strongClass}>流畅拖拽模式：</span>
                启用后按住界面按钮即可无缝拖出径向圆环，手指或鼠标直接滑向目标扇区松手即生效，无需二次点击。
              </li>
              <li>
                <span className={strongClass}>防滑干扰与分级阈值：</span>
                疑似滑动/滚动操作会直接屏蔽右键菜单；除相机等特殊多功能按钮保持秒开外，普通按钮与空白区均拉长触发阈值（可在设置或浏览器适配中自由调节）。
              </li>
              <li>
                <span className={strongClass}>单次浏览器菜单：</span>
                径向菜单与自定义右键中均内置「单次显示原生浏览器菜单」入口，随时按需调用系统原生选项。
              </li>
            </ul>
          </article>
        )}

        {showSection('sculpt') && (
          <article data-scrub-section="03·雕刻流体" className={cardClass}>
            <div className={`flex items-center gap-2 ${isLight ? 'text-emerald-700' : 'text-emerald-300'}`}>
              <span
                data-jump-left-anchor="true"
                className="font-mono-tabular text-xs font-bold px-1.5 py-0.5 rounded-xs border border-emerald-400/60 bg-emerald-950/80 text-emerald-200 shadow-xs shrink-0"
              >
                03
              </span>
              <Hammer className="w-4 h-4 shrink-0" />
              <h3 className={headingClass}>
                地质雕刻、多相流体与测绘
              </h3>
            </div>
            <ul className={listClass}>
              <li>
                <span className={strongClass}>紧凑自适应工具栏：</span>
                左侧工具栏默认保持最小紧凑宽度不占视野，拖住右侧边缘可自由调宽，系统会自动增加每行按钮数而非拉伸按钮。
              </li>
              <li>
                <span className={strongClass}>多相物理仿真：</span>
                支持水体、岩浆与水蒸气相变流动，所有地形开凿、造水与引爆操作均可随时撤回重做并写入 IndexedDB 存档。
              </li>
              <li>
                <span className={strongClass}>经纬测绘与亲子陪娃舱：</span>
                内置地质倾角罗盘、剖面采样、多球面投影小地图及护眼安全锁科普探索模式。
              </li>
            </ul>
          </article>
        )}

        {showSection('camera') && (
          <article data-scrub-section="04·启动存档" className={cardClass}>
            <div className={`flex items-center gap-2 ${isLight ? 'text-amber-700' : 'text-amber-300'}`}>
              <span
                data-jump-left-anchor="true"
                className="font-mono-tabular text-xs font-bold px-1.5 py-0.5 rounded-xs border border-amber-400/60 bg-amber-950/80 text-amber-200 shadow-xs shrink-0"
              >
                04
              </span>
              <Compass className="w-4 h-4 shrink-0" />
              <h3 className={headingClass}>
                零负载启动与本地存档管理
              </h3>
            </div>
            <ul className={listClass}>
              <li>
                <span className={strongClass}>零三维首屏加速：</span>
                主界面启动时不初始化 WebGPU / Three.js 场景，不产生任何显卡渲染负载；仅在点击进入星球或载入存档后按需创建三维世界。
              </li>
              <li>
                <span className={strongClass}>TS3 复合编码：</span>
                在「星球存档 · 开始游戏」二级菜单中可复制或粘贴 TS3 种子编码，直接分享完整星球参数与地貌。
              </li>
            </ul>
          </article>
        )}
      </div>

      {/* Keyboard Shortcuts Table */}
      {showSection('shortcuts') && (
        <div
          data-scrub-section="05·快捷键"
          className={`rounded-sm border overflow-hidden ${
            isLight ? 'border-slate-300 bg-white shadow-xs' : 'border-slate-800 bg-[#0b111e]'
          }`}
        >
          <div
            className={`px-4 py-2.5 border-b flex items-center gap-2 ${
              isLight ? 'border-slate-200' : 'border-slate-800'
            }`}
          >
            <span
              data-jump-left-anchor="true"
              className="font-mono-tabular text-xs font-bold px-1.5 py-0.5 rounded-xs border border-sky-400/60 bg-sky-950/80 text-sky-200 shadow-xs shrink-0"
            >
              05
            </span>
            <Keyboard className={`w-4 h-4 shrink-0 ${isLight ? 'text-sky-700' : 'text-sky-400'}`} />
            <h3 className={headingClass}>
              常用桌面快捷键一览
            </h3>
          </div>
          <div className={`divide-y ${isLight ? 'divide-slate-200' : 'divide-slate-800/70'}`}>
            {SHORTCUT_ROWS.map((row) => (
              <div
                key={row.keys}
                className="px-4 py-2.5 grid grid-cols-12 gap-3 items-center text-xs"
              >
                <div
                  className={`col-span-4 sm:col-span-3 font-mono-tabular font-semibold ${
                    isLight ? 'text-cyan-800' : 'text-cyan-300'
                  }`}
                >
                  {row.keys}
                </div>
                <div
                  className={`col-span-8 sm:col-span-3 font-medium ${
                    isLight ? 'text-slate-950' : 'text-white'
                  }`}
                >
                  {row.action}
                </div>
                <div
                  className={`col-span-12 sm:col-span-6 ${
                    isLight ? 'text-slate-600' : 'text-slate-400'
                  }`}
                >
                  {row.detail}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
