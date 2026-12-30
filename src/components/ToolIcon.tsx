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
  classifyToolIconToLegend,
  ConstructivistLegendId,
  GOUACHE_MORANDI_PALETTE,
  GOUACHE_SHAPE_PATHS,
} from '../engine/buttonColorMarkers';
import {
  getCurrentUiIconStyle,
  subscribeUiIconStyle,
  UiIconStyle,
} from '../engine/persistence';
import { ToolIconName } from '../engine/toolRegistry';
import { CadEngVectorGlyph } from './CadEngVectorGlyph';
import { GeoSquareVectorGlyph } from './GeoSquareVectorGlyph';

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

export function getFullArtIconSrc(iconName: ToolIconName): string {
  return `/assets/icons/${iconName.replace(/-/g, '_')}.jpg`;
}

export function getStainedGlassIconSrc(iconName: ToolIconName): string {
  return `/assets/icons_stained_glass/${iconName.replace(/-/g, '_')}.jpg`;
}

export const ToolIcon: React.FC<{
  iconName: ToolIconName;
  className?: string;
  style?: React.CSSProperties;
  iconStyleOverride?: UiIconStyle;
  semanticGroup?: ConstructivistLegendId;
}> = ({ iconName, className, style, iconStyleOverride, semanticGroup }) => {
  const globalIconStyle = useSyncExternalStore(
    subscribeUiIconStyle,
    getCurrentUiIconStyle,
    getCurrentUiIconStyle,
  );
  const resolvedStyle = iconStyleOverride ?? globalIconStyle;
  const IconComp = TOOL_ICON_MAP[iconName] ?? Wand2;

  if (resolvedStyle === 'cad_eng' || resolvedStyle === 'cad_eng_light') {
    const isLight = resolvedStyle === 'cad_eng_light';
    return (
      <span
        data-tool-cadeng-wrap="true"
        data-cadeng-variant={isLight ? 'light' : 'dark'}
        data-cadeng-key={iconName}
        className={`relative block overflow-hidden leading-none ${className ?? ''}`}
        style={style}
        aria-hidden="true"
      >
        <CadEngVectorGlyph
          glyphKey={iconName}
          legendGroup={semanticGroup}
          variant={isLight ? 'light' : 'dark'}
          className="w-full h-full"
        />
      </span>
    );
  }

  if (resolvedStyle === 'geo_square') {
    return (
      <span
        data-tool-geosquare-wrap="true"
        data-geosquare-key={iconName}
        className={`relative block overflow-hidden leading-none ${className ?? ''}`}
        style={style}
        aria-hidden="true"
      >
        <GeoSquareVectorGlyph
          glyphKey={iconName}
          legendGroup={semanticGroup}
          className="w-full h-full"
        />
      </span>
    );
  }

  if (resolvedStyle === 'full_art_tile' || resolvedStyle === 'stained_glass') {
    const imgSrc =
      resolvedStyle === 'stained_glass'
        ? getStainedGlassIconSrc(iconName)
        : getFullArtIconSrc(iconName);
    return (
      <span
        data-tool-fullart-wrap="true"
        data-fullart-style={resolvedStyle}
        data-fullart-key={iconName}
        className={`relative block overflow-hidden leading-none ${className ?? ''}`}
        style={style}
        aria-hidden="true"
      >
        <img
          src={imgSrc}
          alt=""
          data-tool-fullart-img="true"
          data-fullart-style={resolvedStyle}
          draggable={false}
          loading="eager"
          decoding="async"
          className="w-full h-full object-cover block select-none pointer-events-none"
        />
      </span>
    );
  }

  if (resolvedStyle === 'gouache_print') {
    const legendId = semanticGroup ?? classifyToolIconToLegend(iconName);
    const spec = GOUACHE_MORANDI_PALETTE[legendId];
    const shapePath = GOUACHE_SHAPE_PATHS[spec.shape];
    return (
      <span
        data-tool-gouache-wrap="true"
        data-gouache-shape={spec.shape}
        data-gouache-group={legendId}
        className={`relative inline-flex items-center justify-center ${className ?? ''}`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 26 26"
          data-tool-gouache-svg="true"
          data-gouache-shape={spec.shape}
          data-gouache-group={legendId}
          className="w-full h-full overflow-visible"
          aria-hidden="true"
        >
          {/* Offset lithograph underprint plate (slight misregistration) */}
          <g transform="translate(1.35 1.35)">
            <path
              d={shapePath}
              fill={spec.darkHex}
              stroke={spec.fillHex}
              strokeOpacity="0.48"
              strokeWidth="0.7"
              strokeLinejoin="round"
            />
          </g>
          {/* Primary matte mineral gouache silhouette */}
          <path
            d={shapePath}
            fill={spec.fillHex}
            stroke={spec.strokeHex}
            strokeOpacity="0.9"
            strokeWidth="0.95"
            strokeLinejoin="round"
          />
          {/* Subtle inner pastel register wash arc */}
          <path
            d={shapePath}
            transform="translate(12 12) scale(0.76) translate(-12 -12)"
            fill={spec.pastelHex}
            fillOpacity="0.28"
            stroke={spec.pastelHex}
            strokeOpacity="0.42"
            strokeWidth="0.6"
            strokeDasharray="3.2 2.4"
          />
          {/* Crisp high-contrast inner ink symbol */}
          <IconComp
            x={6.1}
            y={6.1}
            width={11.8}
            height={11.8}
            stroke={spec.inkHex}
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </svg>
      </span>
    );
  }

  if (resolvedStyle === 'constructivist') {
    return (
      <span
        data-tool-construct-wrap="true"
        className={`relative inline-flex items-center justify-center ${className ?? ''}`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 24 24"
          data-tool-construct-svg="true"
          className="w-full h-full"
          aria-hidden="true"
        >
          <path
            d="M1 5.5V1H5.5M18.5 1H23V5.5M23 18.5V23H18.5M5.5 23H1V18.5"
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />
          <IconComp
            x={3.5}
            y={3.5}
            width={17}
            height={17}
            stroke="currentColor"
            strokeWidth={1.95}
            fill="none"
          />
        </svg>
      </span>
    );
  }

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

  if (resolvedStyle === 'adaptive_hud') {
    return (
      <span
        data-tool-adaptive-wrap="true"
        style={style}
        className={`relative inline-flex items-center justify-center overflow-hidden ${className ?? ''}`}
        aria-hidden="true"
      >
        {/* Full-bleed adaptive telemetry wing ticks (fill wide/tall margins edge-to-edge) */}
        <span data-adaptive-wing="left" className="pointer-events-none" aria-hidden="true" />
        <span data-adaptive-wing="right" className="pointer-events-none" aria-hidden="true" />

        {/* Concentric optical bezel for circle / wheel modes */}
        <svg
          viewBox="0 0 24 24"
          data-tool-adaptive-svg="true"
          className="relative w-full h-full"
          aria-hidden="true"
        >
          {/* Circle optical caliper bezel */}
          <g data-adaptive-layer="circle">
            <circle
              cx="12"
              cy="12"
              r="11.1"
              fill="rgba(7, 11, 20, 0.72)"
              stroke="currentColor"
              strokeOpacity="0.48"
              strokeWidth="0.95"
            />
            <circle
              cx="12"
              cy="12"
              r="9.2"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeDasharray="12 3.2 8 3.2 18 3.2"
              transform="rotate(-90 12 12)"
            />
            <path
              d="M12 1.1V3.1M12 20.9V22.9M1.1 12H3.1M20.9 12H22.9"
              stroke="#f59e0b"
              strokeWidth="1.2"
            />
          </g>

          {/* Wheel / Rotary dial toothed bezel */}
          <g data-adaptive-layer="wheel">
            <circle
              cx="12"
              cy="12"
              r="11.2"
              fill="rgba(6, 9, 17, 0.8)"
              stroke="currentColor"
              strokeOpacity="0.42"
              strokeWidth="0.85"
            />
            <circle
              cx="12"
              cy="12"
              r="10.0"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeDasharray="1.15 2.05"
              strokeOpacity="0.82"
            />
            <circle
              cx="12"
              cy="12"
              r="8.0"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.05"
              strokeDasharray="11 4.2"
              transform="rotate(-110 12 12)"
            />
            <polygon points="12,0.6 10.5,3.2 13.5,3.2" fill="#f59e0b" />
          </g>

          {/* Box/Rect precision registration crosshair (outer corners are rendered flush on button edge!) */}
          <g data-adaptive-layer="box">
            <path
              d="M12 1.4V3.4M12 20.6V22.6M1.4 12H3.4M20.6 12H22.6"
              stroke="currentColor"
              strokeOpacity="0.42"
              strokeWidth="0.9"
            />
          </g>

          <IconComp
            x={3.6}
            y={3.6}
            width={16.8}
            height={16.8}
            stroke="currentColor"
            strokeWidth={2.05}
            fill="none"
          />
        </svg>
      </span>
    );
  }

  return <IconComp className={className} style={style} />;
};
