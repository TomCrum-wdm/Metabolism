import React, { useSyncExternalStore } from 'react';
import { Network, X } from 'lucide-react';
import {
  clearLegendHighlight,
  CONSTRUCTIVIST_LEGENDS,
  ConstructivistGlyphKind,
  ConstructivistLegendId,
  getActiveLegendIds,
  getHoverLegendId,
  GOUACHE_MORANDI_PALETTE,
  GOUACHE_SHAPE_PATHS,
  GouacheShapeKind,
  setHoverLegendId,
  subscribeLegendHighlight,
  toggleActiveLegendId,
} from '../engine/buttonColorMarkers';
import {
  getCurrentUiIconStyle,
  subscribeUiIconStyle,
} from '../engine/persistence';
import { openSemanticMesh } from '../engine/semanticMesh';
import {
  CAD_ENG_LIGHT_PALETTE,
  CAD_ENG_PALETTE,
  CadEngVectorGlyph,
} from './CadEngVectorGlyph';
import { GEO_SQUARE_PALETTE, GeoSquareVectorGlyph } from './GeoSquareVectorGlyph';

export const ConstructivistGlyph: React.FC<{
  kind: ConstructivistGlyphKind;
  color: string;
  className?: string;
}> = ({ kind, color, className = 'w-2.5 h-2.5 shrink-0' }) => (
  <svg viewBox="0 0 12 12" data-inline-icon="true" className={className} aria-hidden="true">
    {kind === 'triangle' && <polygon points="6,1.5 11,10.5 1,10.5" fill={color} />}
    {kind === 'cross' && (
      <path d="M4.5 1.2H7.5V4.5H10.8V7.5H7.5V10.8H4.5V7.5H1.2V4.5H4.5Z" fill={color} />
    )}
    {kind === 'circle' && <circle cx="6" cy="6" r="4.5" fill={color} />}
    {kind === 'chevron' && (
      <polygon points="1.5,2 6.5,2 10.5,6 6.5,10 1.5,10 5.5,6" fill={color} />
    )}
    {kind === 'reticle' && (
      <>
        <rect x="1.5" y="1.5" width="9" height="9" fill="none" stroke={color} strokeWidth="1.6" />
        <rect x="4.6" y="4.6" width="2.8" height="2.8" fill={color} />
      </>
    )}
    {kind === 'bars' && (
      <>
        <rect x="1.2" y="2" width="9.6" height="2.1" fill={color} />
        <rect x="1.2" y="5" width="6.2" height="2.1" fill={color} />
        <rect x="1.2" y="8" width="9.6" height="2.1" fill={color} />
      </>
    )}
  </svg>
);

export const GouacheShapeGlyph: React.FC<{
  shape: GouacheShapeKind;
  fill: string;
  underprint: string;
  stroke?: string;
  className?: string;
}> = ({ shape, fill, underprint, stroke = '#EFE9DD', className = 'w-3 h-3 shrink-0' }) => (
  <svg
    viewBox="0 0 26 26"
    data-inline-icon="true"
    data-gouache-legend-glyph="true"
    className={className}
    aria-hidden="true"
  >
    <path d={GOUACHE_SHAPE_PATHS[shape]} transform="translate(1.5 1.5)" fill={underprint} />
    <path
      d={GOUACHE_SHAPE_PATHS[shape]}
      fill={fill}
      stroke={stroke}
      strokeWidth="1.4"
      strokeOpacity="0.92"
      strokeLinejoin="round"
    />
  </svg>
);

export interface ConstructivistLegendBarProps {
  compact?: boolean;
  showMeshButton?: boolean;
  counts?: Partial<Record<ConstructivistLegendId, number>>;
  className?: string;
}

const CAD_ENG_LEGEND_TOOL: Record<ConstructivistLegendId, string> = {
  destroy: 'crosshair',
  create: 'trees',
  sim: 'sun',
  nav: 'compass',
  probe: 'radar',
  system: 'layers',
};

const GEO_SQUARE_LEGEND_TOOL: Record<ConstructivistLegendId, string> = {
  destroy: 'flame',
  create: 'trees',
  sim: 'sun',
  nav: 'orbit',
  probe: 'radar',
  system: 'layers',
};

const STAINED_GLASS_LEGEND_THUMB: Record<ConstructivistLegendId, string> = {
  destroy: '/assets/icons_stained_glass/flame.jpg',
  create: '/assets/icons_stained_glass/trees.jpg',
  sim: '/assets/icons_stained_glass/sun.jpg',
  nav: '/assets/icons_stained_glass/orbit.jpg',
  probe: '/assets/icons_stained_glass/radar.jpg',
  system: '/assets/icons_stained_glass/layers.jpg',
};

const STAINED_GLASS_LEGEND_ACCENT: Record<ConstructivistLegendId, string> = {
  destroy: '#F43F5E',
  create: '#10B981',
  sim: '#FBBF24',
  nav: '#38BDF8',
  probe: '#2DD4BF',
  system: '#A855F7',
};

const FULL_ART_LEGEND_THUMB: Record<ConstructivistLegendId, string> = {
  destroy: '/assets/icons/flame.jpg',
  create: '/assets/icons/trees.jpg',
  sim: '/assets/icons/sun.jpg',
  nav: '/assets/icons/orbit.jpg',
  probe: '/assets/icons/radar.jpg',
  system: '/assets/icons/layers.jpg',
};

const FULL_ART_LEGEND_ACCENT: Record<ConstructivistLegendId, string> = {
  destroy: '#D96B43',
  create: '#4FA373',
  sim: '#E5A93C',
  nav: '#5E8EDB',
  probe: '#3DB8A8',
  system: '#B89070',
};

const GOUACHE_CHIP_RADIUS: Record<ConstructivistLegendId, string> = {
  destroy: '4px 4px 10px 10px',
  create: '11px 3px 11px 3px',
  sim: '10px 10px 3px 3px',
  nav: '6px 6px 6px 6px',
  probe: '2px 10px 2px 10px',
  system: '9px 9px 9px 9px',
};

/**
 * Interactive Color Legend Strip (adapts across Full-Art Oil Tile, Gouache Print & Constructivist):
 * - In 'full_art_tile': displays crisp edge-to-edge painted square art thumbnails (zero SVG).
 * - In 'gouache_print': displays Morandi mineral organic badges (shield/leaf/arch/hex/diamond/cartouche).
 * - In 'constructivist': keeps the UI calm (matte charcoal + bone ivory) until hovered/clicked.
 * - Shift+Click allows combining multiple legends.
 */
export const ConstructivistLegendBar: React.FC<ConstructivistLegendBarProps> = ({
  compact = false,
  showMeshButton = true,
  counts,
  className = '',
}) => {
  const iconStyle = useSyncExternalStore(
    subscribeUiIconStyle,
    getCurrentUiIconStyle,
    getCurrentUiIconStyle,
  );
  const activeIds = useSyncExternalStore(
    subscribeLegendHighlight,
    getActiveLegendIds,
    getActiveLegendIds,
  );
  const hoverId = useSyncExternalStore(
    subscribeLegendHighlight,
    getHoverLegendId,
    getHoverLegendId,
  );
  const isCadEngDark = iconStyle === 'cad_eng';
  const isCadEngLight = iconStyle === 'cad_eng_light';
  const isCadEng = isCadEngDark || isCadEngLight;
  const isGeoSquare = iconStyle === 'geo_square';
  const isStainedGlass = iconStyle === 'stained_glass';
  const isFullArt = iconStyle === 'full_art_tile';
  const isTileMosaic = isStainedGlass || isFullArt;
  const isSquareFlushLegend = isCadEng || isGeoSquare || isTileMosaic;
  const isGouache = iconStyle === 'gouache_print';

  return (
    <div
      data-testid="constructivist-legend-bar"
      data-legend-theme={
        isCadEngLight
          ? 'cad_eng_light'
          : isCadEngDark
            ? 'cad_eng'
            : isGeoSquare
              ? 'geo_square'
              : isStainedGlass
                ? 'stained_glass'
                : isFullArt
                  ? 'full_art_tile'
                  : isGouache
                    ? 'gouache_print'
                    : 'constructivist'
      }
      className={`flex items-center shrink-0 select-none ${
        isCadEngLight
          ? 'gap-0 bg-[#F3F6FA] border border-[#CBD5E1]'
          : isCadEngDark
            ? 'gap-0 bg-[#14171D] border border-[#2C3442]'
            : isGeoSquare
              ? 'gap-0 bg-[#080C14] border border-slate-700'
              : isStainedGlass
                ? 'gap-0 bg-[#101826] border border-[#FFF8E6]/35'
                : isFullArt
                  ? 'gap-0 bg-[#14110E] border border-[#F5E6C8]/25'
                  : isGouache
                    ? 'gap-1 bg-[#1C1B1A] border border-[#EFE9DD]/22 px-1 py-0.5 rounded-[10px]'
                    : 'gap-0 bg-[#141517] border border-[#2E3136]'
      } ${className}`}
      role="group"
      aria-label={
        isCadEngLight
          ? '亮色工程制图功能图例'
          : isCadEngDark
            ? '精密工程功能图例'
            : isGeoSquare
              ? '几何方格功能图例'
              : isStainedGlass
                ? '彩色琉璃功能图例'
                : isFullArt
                  ? '满幅油画功能图例'
                  : isGouache
                    ? '水粉版画异形功能色标'
                    : '构成主义功能色标高亮'
      }
    >
      {CONSTRUCTIVIST_LEGENDS.map((leg) => {
        const isActive = activeIds.includes(leg.id);
        const isHovered = hoverId === leg.id;
        const count = counts?.[leg.id];
        const mSpec = GOUACHE_MORANDI_PALETTE[leg.id];
        const cadSpec = (isCadEngLight ? CAD_ENG_LIGHT_PALETTE : CAD_ENG_PALETTE)[leg.id];
        const geoSpec = GEO_SQUARE_PALETTE[leg.id];
        const tileAccent = isStainedGlass
          ? STAINED_GLASS_LEGEND_ACCENT[leg.id]
          : FULL_ART_LEGEND_ACCENT[leg.id];
        const tileThumb = isStainedGlass
          ? STAINED_GLASS_LEGEND_THUMB[leg.id]
          : FULL_ART_LEGEND_THUMB[leg.id];
        return (
          <button
            key={leg.id}
            type="button"
            tabIndex={-1}
            data-legend-chip="true"
            data-testid={`legend-chip-${leg.id}`}
            aria-pressed={isActive}
            title={
              isGouache
                ? `${mSpec.shapeLabel} · ${leg.label} · ${leg.desc}（悬停预览 / 点击锁定高亮 / Shift+点击叠加）`
                : `${leg.label} · ${leg.desc}（悬停预览 / 点击锁定高亮 / Shift+点击叠加）`
            }
            onMouseEnter={() => setHoverLegendId(leg.id)}
            onMouseLeave={() => setHoverLegendId(null)}
            onClick={(e) => {
              e.currentTarget.blur();
              toggleActiveLegendId(leg.id, e.shiftKey);
            }}
            style={
              isCadEngLight
                ? {
                    borderColor: isActive ? '#0284C7' : isHovered ? cadSpec.accent : '#CBD5E1',
                    backgroundColor: isActive ? '#DBEAFE' : isHovered ? '#E2E8F0' : '#F3F6FA',
                    color: '#0F172A',
                    boxShadow: isActive ? `inset 0 -2px 0 ${cadSpec.accent}` : undefined,
                  }
                : isCadEngDark
                  ? {
                      borderColor: isActive ? '#38BDF8' : isHovered ? cadSpec.accent : '#2C3442',
                      backgroundColor: isActive ? '#1C222E' : isHovered ? '#181D26' : '#14171D',
                      color: isActive ? '#FFFFFF' : '#E6EDF7',
                      boxShadow: isActive ? `inset 0 -2px 0 ${cadSpec.accent}` : undefined,
                    }
                : isGeoSquare
                  ? {
                      borderColor: isActive ? geoSpec.highlight : isHovered ? geoSpec.primary : '#1E293B',
                      backgroundColor: isActive ? geoSpec.frame : isHovered ? geoSpec.bg : '#0B111C',
                      color: isActive ? '#FFFFFF' : geoSpec.highlight,
                      boxShadow: isActive ? `inset 0 -2px 0 ${geoSpec.primary}` : undefined,
                    }
                : isStainedGlass
                  ? {
                      borderColor: isActive ? '#FFF8E6' : isHovered ? tileAccent : '#1B2A40',
                      backgroundColor: isActive ? '#123A52' : isHovered ? '#142942' : '#0F172A',
                      color: isActive ? '#FFF8E6' : '#E6F4FA',
                      boxShadow: isActive ? `inset 0 -2px 0 ${tileAccent}` : undefined,
                    }
                  : isFullArt
                    ? {
                        borderColor: isActive ? '#F5E6C8' : isHovered ? tileAccent : '#2C231C',
                        backgroundColor: isActive ? '#2F2217' : isHovered ? '#231A13' : '#181410',
                        color: isActive ? '#FFF7E6' : '#E8DEC8',
                        boxShadow: isActive ? `inset 0 -2px 0 ${tileAccent}` : undefined,
                      }
                    : isGouache
                      ? {
                          borderRadius: GOUACHE_CHIP_RADIUS[leg.id],
                          borderColor: isActive ? '#EFE9DD' : isHovered ? mSpec.pastelHex : mSpec.fillHex,
                          backgroundColor: isActive
                            ? mSpec.fillHex
                            : isHovered
                              ? mSpec.softBgCss
                              : '#242220',
                          color: isActive ? mSpec.inkHex : mSpec.pastelHex,
                          boxShadow: isActive ? `1.5px 1.5px 0 ${mSpec.darkHex}` : undefined,
                        }
                      : {
                          borderColor: isActive || isHovered ? leg.colorHex : '#2E3136',
                          backgroundColor: isActive
                            ? leg.colorHex
                            : isHovered
                              ? leg.softBgHex
                              : '#1B1D20',
                          color: isActive ? '#141517' : '#EFECE4',
                        }
            }
            className={`${
              isSquareFlushLegend
                ? compact
                  ? 'h-5 pr-1.5 pl-0 text-[9.5px]'
                  : 'h-6 pr-2 pl-0 text-[10px]'
                : compact
                  ? 'h-5 px-1.5 text-[9.5px]'
                  : 'h-6 px-2 text-[10px]'
            } ${
              isGouache ? 'border' : 'border-r'
            } flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition-colors shrink-0 font-medium overflow-hidden`}
          >
            {isCadEng ? (
              <CadEngVectorGlyph
                glyphKey={CAD_ENG_LEGEND_TOOL[leg.id]}
                legendGroup={leg.id}
                variant={isCadEngLight ? 'light' : 'dark'}
                className={`${compact ? 'w-5 h-5' : 'w-6 h-6'} shrink-0 pointer-events-none`}
              />
            ) : isGeoSquare ? (
              <GeoSquareVectorGlyph
                glyphKey={GEO_SQUARE_LEGEND_TOOL[leg.id]}
                legendGroup={leg.id}
                className={`${compact ? 'w-5 h-5' : 'w-6 h-6'} shrink-0 pointer-events-none`}
              />
            ) : isTileMosaic ? (
              <img
                src={tileThumb}
                alt=""
                draggable={false}
                className={`${compact ? 'w-5 h-5' : 'w-6 h-6'} object-cover block shrink-0 pointer-events-none`}
                aria-hidden="true"
              />
            ) : isGouache ? (
              <GouacheShapeGlyph
                shape={mSpec.shape}
                fill={isActive ? mSpec.pastelHex : mSpec.fillHex}
                underprint={mSpec.darkHex}
                stroke={isActive ? mSpec.inkHex : mSpec.strokeHex}
                className="w-3 h-3 shrink-0"
              />
            ) : (
              <ConstructivistGlyph
                kind={leg.glyph}
                color={isActive ? '#141517' : leg.colorHex}
                className="w-2.5 h-2.5 shrink-0"
              />
            )}
            <span>{leg.shortLabel}</span>
            {!compact && typeof count === 'number' && (
              <span
                className={`font-mono-tabular text-[8.5px] ${
                  isCadEngLight
                    ? 'text-[#334155]'
                    : isActive
                      ? isGouache
                        ? 'opacity-80'
                        : 'text-[#141517]/80'
                      : isGouache
                        ? 'opacity-65'
                        : 'text-[#9A9890]'
                }`}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}

      {activeIds.length > 0 && (
        <button
          type="button"
          tabIndex={-1}
          data-legend-chip="true"
          data-testid="legend-clear-btn"
          title={isGouache ? '清除色标高亮，恢复全彩莫兰迪版画视图' : '清除色标高亮，恢复素雅统一视图'}
          aria-label="清除色标高亮"
          onClick={() => clearLegendHighlight()}
          className={`${
            compact ? 'h-5 px-1 text-[9.5px]' : 'h-6 px-1.5 text-[10px]'
          } ${
            isCadEngLight
              ? 'border-r border-[#CBD5E1] bg-[#E2E8F0] hover:bg-[#CBD5E1] text-[#0F172A]'
              : isCadEngDark
                ? 'border-r border-[#2C3442] bg-[#14171D] hover:bg-[#1C222E] text-[#E6EDF7]'
                : isGouache
                  ? 'border border-[#EFE9DD]/35 rounded-[8px] bg-[#242220] hover:bg-[#322E2A] text-[#EFE9DD]'
                  : 'border-r border-[#2E3136] bg-[#1B1D20] hover:bg-[#2A2D32] text-[#EFECE4]'
          } flex items-center gap-0.5 cursor-pointer whitespace-nowrap shrink-0`}
        >
          <X className="w-2.5 h-2.5 shrink-0" />
          {!compact && <span>{isGouache ? '全彩' : '素雅'}</span>}
        </button>
      )}

      {showMeshButton && (
        <button
          type="button"
          tabIndex={-1}
          data-legend-chip="true"
          data-mesh-control="true"
          data-testid="open-semantic-mesh-btn"
          title="打开全屏网状搜索与标签关系图谱 [Ctrl+K]"
          aria-label="打开网状关系图谱"
          onClick={() => openSemanticMesh('', activeIds.length === 1 ? `legend:${activeIds[0]}` : null)}
          className={`${
            compact ? 'h-5 px-1.5 text-[9.5px]' : 'h-6 px-2 text-[10px]'
          } ${
            isCadEngLight
              ? 'bg-[#E2E8F0] hover:bg-[#0284C7] hover:text-white text-[#0F172A]'
              : isCadEngDark
                ? 'bg-[#14171D] hover:bg-[#38BDF8] hover:text-[#0F172A] text-[#E6EDF7]'
                : isGouache
                  ? 'border border-[#EFE9DD]/35 rounded-[8px] bg-[#2B2825] hover:bg-[#EFE9DD] hover:text-[#1C1B1A] text-[#EFE9DD]'
                  : 'bg-[#1B1D20] hover:bg-[#EFECE4] hover:text-[#141517] text-[#EFECE4]'
          } flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors`}
        >
          <Network className="w-3 h-3 shrink-0" />
          <span>图谱</span>
        </button>
      )}
    </div>
  );
};
