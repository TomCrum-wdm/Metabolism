import React, { useSyncExternalStore } from 'react';
import {
  Activity,
  ArrowUpFromLine,
  Bomb,
  Boxes,
  Bug,
  CloudLightning,
  Compass,
  Crosshair,
  Disc3,
  Droplets,
  Eraser,
  Flame,
  FlameKindling,
  Gem,
  Layers,
  Magnet,
  MapPin,
  Minus,
  Mountain,
  Orbit,
  Paintbrush,
  Pickaxe,
  Pipette,
  Radar,
  Radiation,
  Radio,
  Rocket,
  Ruler,
  Scissors,
  Snowflake,
  Sparkles,
  Sun,
  Trees,
  Wand2,
  Waves,
  Wind,
  Zap,
} from 'lucide-react';
import {
  getCurrentUiIconStyle,
  subscribeUiIconStyle,
  UiIconStyle,
} from '../engine/persistence';
import { ToolIconName } from '../engine/toolRegistry';

export const TOOL_ICON_MAP: Record<
  ToolIconName,
  React.FC<React.SVGProps<SVGSVGElement>>
> = {
  pipette: Pipette,
  radar: Radar,
  pickaxe: Pickaxe,
  crosshair: Crosshair,
  zap: Zap,
  radio: Radio,
  sun: Sun,
  scissors: Scissors,
  bomb: Bomb,
  radiation: Radiation,
  flame: Flame,
  'flame-kindling': FlameKindling,
  'cloud-lightning': CloudLightning,
  orbit: Orbit,
  bug: Bug,
  rocket: Rocket,
  disc3: Disc3,
  wind: Wind,
  boxes: Boxes,
  'arrow-up-from-line': ArrowUpFromLine,
  mountain: Mountain,
  gem: Gem,
  activity: Activity,
  waves: Waves,
  minus: Minus,
  trees: Trees,
  paintbrush: Paintbrush,
  snowflake: Snowflake,
  droplets: Droplets,
  sparkles: Sparkles,
  eraser: Eraser,
  magnet: Magnet,
  'map-pin': MapPin,
  ruler: Ruler,
  layers: Layers,
  compass: Compass,
  wand: Wand2,
};

export const TOOL_ICON_OPTIONS: ReadonlyArray<{
  id: ToolIconName;
  label: string;
}> = [
  { id: 'sun', label: '大激光' },
  { id: 'radio', label: '连续束' },
  { id: 'zap', label: '电弧束' },
  { id: 'crosshair', label: '准星钻' },
  { id: 'bomb', label: '炸弹' },
  { id: 'radiation', label: '核爆' },
  { id: 'flame', label: '火焰' },
  { id: 'flame-kindling', label: '熔岩' },
  { id: 'cloud-lightning', label: '闪电' },
  { id: 'orbit', label: '陨石' },
  { id: 'bug', label: '蠕虫' },
  { id: 'rocket', label: '动能弹' },
  { id: 'disc3', label: '黑洞' },
  { id: 'wind', label: '龙卷' },
  { id: 'mountain', label: '火山' },
  { id: 'gem', label: '晶矿' },
  { id: 'activity', label: '震波' },
  { id: 'pickaxe', label: '矿镐' },
  { id: 'boxes', label: '堆叠' },
  { id: 'arrow-up-from-line', label: '拉伸' },
  { id: 'trees', label: '绿化' },
  { id: 'snowflake', label: '极冰' },
  { id: 'droplets', label: '水滴' },
  { id: 'magnet', label: '牵引光束' },
  { id: 'wand', label: '自定义' },
];

export const ToolIcon: React.FC<{
  iconName: ToolIconName;
  className?: string;
  style?: React.CSSProperties;
  iconStyleOverride?: UiIconStyle;
}> = ({ iconName, className, style, iconStyleOverride }) => {
  const globalIconStyle = useSyncExternalStore(
    subscribeUiIconStyle,
    getCurrentUiIconStyle,
    getCurrentUiIconStyle,
  );
  const resolvedStyle = iconStyleOverride ?? globalIconStyle;
  const IconComp = TOOL_ICON_MAP[iconName] ?? Wand2;

  if (resolvedStyle === 'square_solid') {
    return (
      <svg
        viewBox="0 0 24 24"
        preserveAspectRatio="none"
        data-tool-solid-svg="true"
        style={style}
        className={className}
        aria-hidden="true"
      >
        <rect x="0" y="0" width="24" height="24" rx="0" fill="currentColor" />
        <rect
          x="0.5"
          y="0.5"
          width="23"
          height="23"
          rx="0"
          fill="none"
          stroke="rgba(255, 255, 255, 0.24)"
          strokeWidth="0.75"
        />
        <IconComp
          x={1.8}
          y={1.8}
          width={20.4}
          height={20.4}
          stroke="#050810"
          strokeWidth={2.4}
          fill="rgba(5, 8, 16, 0.22)"
        />
      </svg>
    );
  }

  return <IconComp className={className} style={style} />;
};
