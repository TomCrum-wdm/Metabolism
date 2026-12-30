import React, { useState, useSyncExternalStore } from 'react';
import {
  getCurrentUiIconStyle,
  subscribeUiIconStyle,
} from '../engine/persistence';
import { PointerPresetId } from '../engine/pointerSystem';
import { CadEngVectorGlyph } from './CadEngVectorGlyph';
import { GeoSquareVectorGlyph } from './GeoSquareVectorGlyph';

export type FullArtUiIconId =
  | 'ui_aperture_shot'
  | 'ui_brand_globe'
  | 'ui_clear_water'
  | 'ui_collapse_rail'
  | 'ui_cutaway_slice'
  | 'ui_director_clap'
  | 'ui_expand_rail'
  | 'ui_layout_grid'
  | 'ui_maximize_vp'
  | 'ui_pause_sim'
  | 'ui_play_sim'
  | 'ui_plus_add'
  | 'ui_ptr_auto_tool'
  | 'ui_ptr_browser_native'
  | 'ui_ptr_camera_focus'
  | 'ui_ptr_camera_orbit'
  | 'ui_ptr_cosmos_astro'
  | 'ui_ptr_create_sculpt'
  | 'ui_ptr_debug_inspector'
  | 'ui_ptr_destroy_blast'
  | 'ui_ptr_destroy_cosmic'
  | 'ui_ptr_survey_probe'
  | 'ui_ptr_ui_cursor'
  | 'ui_quick_star'
  | 'ui_redo_arrow'
  | 'ui_right_panel'
  | 'ui_save_disk'
  | 'ui_semantic_mesh'
  | 'ui_undo_arrow'
  | 'ui_world_map';

export const FULL_ART_UI_ICON_IDS: ReadonlyArray<FullArtUiIconId> = [
  'ui_aperture_shot',
  'ui_brand_globe',
  'ui_clear_water',
  'ui_collapse_rail',
  'ui_cutaway_slice',
  'ui_director_clap',
  'ui_expand_rail',
  'ui_layout_grid',
  'ui_maximize_vp',
  'ui_pause_sim',
  'ui_play_sim',
  'ui_plus_add',
  'ui_ptr_auto_tool',
  'ui_ptr_browser_native',
  'ui_ptr_camera_focus',
  'ui_ptr_camera_orbit',
  'ui_ptr_cosmos_astro',
  'ui_ptr_create_sculpt',
  'ui_ptr_debug_inspector',
  'ui_ptr_destroy_blast',
  'ui_ptr_destroy_cosmic',
  'ui_ptr_survey_probe',
  'ui_ptr_ui_cursor',
  'ui_quick_star',
  'ui_redo_arrow',
  'ui_right_panel',
  'ui_save_disk',
  'ui_semantic_mesh',
  'ui_undo_arrow',
  'ui_world_map',
];

export const POINTER_PRESET_FULL_ART_MAP: Record<PointerPresetId, FullArtUiIconId> = {
  ui_cursor: 'ui_ptr_ui_cursor',
  browser_native: 'ui_ptr_browser_native',
  auto_tool: 'ui_ptr_auto_tool',
  camera_orbit: 'ui_ptr_camera_orbit',
  camera_focus: 'ui_ptr_camera_focus',
  destroy_blast: 'ui_ptr_destroy_blast',
  destroy_cosmic: 'ui_ptr_destroy_cosmic',
  survey_probe: 'ui_ptr_survey_probe',
  create_sculpt: 'ui_ptr_create_sculpt',
  cosmos_astro: 'ui_ptr_cosmos_astro',
  debug_inspector: 'ui_ptr_debug_inspector',
};

const FULL_ART_UI_FALLBACK_BG: Record<FullArtUiIconId, string> = {
  ui_aperture_shot: 'linear-gradient(145deg, #1b3446, #0d161f)',
  ui_brand_globe: 'linear-gradient(145deg, #173a5e, #0d1828)',
  ui_clear_water: 'linear-gradient(145deg, #164452, #2b1d14)',
  ui_collapse_rail: 'linear-gradient(145deg, #2d231b, #14110e)',
  ui_cutaway_slice: 'linear-gradient(145deg, #6e2d18, #161822)',
  ui_director_clap: 'linear-gradient(145deg, #4b1d28, #1d1214)',
  ui_expand_rail: 'linear-gradient(145deg, #163338, #3d2c15)',
  ui_layout_grid: 'linear-gradient(145deg, #2a3444, #1c1917)',
  ui_maximize_vp: 'linear-gradient(145deg, #1e3252, #0f1724)',
  ui_pause_sim: 'linear-gradient(145deg, #4b3414, #18120c)',
  ui_play_sim: 'linear-gradient(145deg, #1b422b, #2c2414)',
  ui_plus_add: 'linear-gradient(145deg, #3c2f1c, #181512)',
  ui_ptr_auto_tool: 'linear-gradient(145deg, #154247, #1c1a32)',
  ui_ptr_browser_native: 'linear-gradient(145deg, #29333e, #14181e)',
  ui_ptr_camera_focus: 'linear-gradient(145deg, #1d2d4a, #101520)',
  ui_ptr_camera_orbit: 'linear-gradient(145deg, #1a3350, #0d1826)',
  ui_ptr_cosmos_astro: 'linear-gradient(145deg, #232450, #111328)',
  ui_ptr_create_sculpt: 'linear-gradient(145deg, #1b422c, #2d2218)',
  ui_ptr_debug_inspector: 'linear-gradient(145deg, #3c1b4d, #190e20)',
  ui_ptr_destroy_blast: 'linear-gradient(145deg, #6b2214, #20100d)',
  ui_ptr_destroy_cosmic: 'linear-gradient(145deg, #5e1d1e, #1a0f12)',
  ui_ptr_survey_probe: 'linear-gradient(145deg, #164440, #0d2120)',
  ui_ptr_ui_cursor: 'linear-gradient(145deg, #2b241d, #141210)',
  ui_quick_star: 'linear-gradient(145deg, #4c3312, #1b130a)',
  ui_redo_arrow: 'linear-gradient(145deg, #1c314b, #111a28)',
  ui_right_panel: 'linear-gradient(145deg, #30261d, #171310)',
  ui_save_disk: 'linear-gradient(145deg, #193e2e, #241e16)',
  ui_semantic_mesh: 'linear-gradient(145deg, #142a4d, #0c172b)',
  ui_undo_arrow: 'linear-gradient(145deg, #223f56, #14202b)',
  ui_world_map: 'linear-gradient(145deg, #1e3b5c, #332516)',
};

const STAINED_GLASS_UI_FALLBACK_BG: Record<FullArtUiIconId, string> = {
  ui_aperture_shot: 'linear-gradient(145deg, #0d9488, #facc15)',
  ui_brand_globe: 'linear-gradient(145deg, #0284c7, #2dd4bf)',
  ui_clear_water: 'linear-gradient(145deg, #0ea5e9, #fde047)',
  ui_collapse_rail: 'linear-gradient(145deg, #f59e0b, #0ea5e9)',
  ui_cutaway_slice: 'linear-gradient(145deg, #f97316, #38bdf8)',
  ui_director_clap: 'linear-gradient(145deg, #e11d48, #fbbf24)',
  ui_expand_rail: 'linear-gradient(145deg, #10b981, #38bdf8)',
  ui_layout_grid: 'linear-gradient(145deg, #f59e0b, #2563eb)',
  ui_maximize_vp: 'linear-gradient(145deg, #2563eb, #2dd4bf)',
  ui_pause_sim: 'linear-gradient(145deg, #fbbf24, #0ea5e9)',
  ui_play_sim: 'linear-gradient(145deg, #22c55e, #fde047)',
  ui_plus_add: 'linear-gradient(145deg, #10b981, #fbbf24)',
  ui_ptr_auto_tool: 'linear-gradient(145deg, #14b8a6, #facc15)',
  ui_ptr_browser_native: 'linear-gradient(145deg, #38bdf8, #818cf8)',
  ui_ptr_camera_focus: 'linear-gradient(145deg, #0284c7, #fbbf24)',
  ui_ptr_camera_orbit: 'linear-gradient(145deg, #2563eb, #2dd4bf)',
  ui_ptr_cosmos_astro: 'linear-gradient(145deg, #7c3aed, #ec4899)',
  ui_ptr_create_sculpt: 'linear-gradient(145deg, #10b981, #facc15)',
  ui_ptr_debug_inspector: 'linear-gradient(145deg, #9333ea, #38bdf8)',
  ui_ptr_destroy_blast: 'linear-gradient(145deg, #e11d48, #f97316)',
  ui_ptr_destroy_cosmic: 'linear-gradient(145deg, #a855f7, #f43f5e)',
  ui_ptr_survey_probe: 'linear-gradient(145deg, #0d9488, #38bdf8)',
  ui_ptr_ui_cursor: 'linear-gradient(145deg, #7c3aed, #2dd4bf)',
  ui_quick_star: 'linear-gradient(145deg, #f59e0b, #fde047)',
  ui_redo_arrow: 'linear-gradient(145deg, #f59e0b, #0ea5e9)',
  ui_right_panel: 'linear-gradient(145deg, #0284c7, #f59e0b)',
  ui_save_disk: 'linear-gradient(145deg, #10b981, #38bdf8)',
  ui_semantic_mesh: 'linear-gradient(145deg, #0284c7, #818cf8)',
  ui_undo_arrow: 'linear-gradient(145deg, #0ea5e9, #fde047)',
  ui_world_map: 'linear-gradient(145deg, #0284c7, #eab308)',
};

export function getFullArtUiIconSrc(id: FullArtUiIconId): string {
  return `/assets/icons/${id}.jpg`;
}

export function getStainedGlassUiIconSrc(id: FullArtUiIconId): string {
  return `/assets/icons_stained_glass/${id}.jpg`;
}

export const FullArtUiIcon: React.FC<{
  id: FullArtUiIconId;
  fallback: React.ReactElement;
  className?: string;
  alt?: string;
  style?: React.CSSProperties;
}> = ({ id, fallback, className, alt = '', style }) => {
  const iconStyle = useSyncExternalStore(
    subscribeUiIconStyle,
    getCurrentUiIconStyle,
    getCurrentUiIconStyle,
  );
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (iconStyle === 'cad_eng' || iconStyle === 'cad_eng_light') {
    const isLight = iconStyle === 'cad_eng_light';
    return (
      <span
        data-tool-cadeng-wrap="true"
        data-cadeng-variant={isLight ? 'light' : 'dark'}
        data-cadeng-key={id}
        className={`relative block overflow-hidden leading-none ${className ?? 'w-full h-full'}`}
        style={style}
        aria-hidden={alt ? undefined : true}
      >
        <CadEngVectorGlyph
          glyphKey={id}
          variant={isLight ? 'light' : 'dark'}
          className="w-full h-full"
        />
      </span>
    );
  }

  if (iconStyle === 'geo_square') {
    return (
      <span
        data-tool-geosquare-wrap="true"
        data-geosquare-key={id}
        className={`relative block overflow-hidden leading-none ${className ?? 'w-full h-full'}`}
        style={style}
        aria-hidden={alt ? undefined : true}
      >
        <GeoSquareVectorGlyph glyphKey={id} className="w-full h-full" />
      </span>
    );
  }

  if (iconStyle !== 'full_art_tile' && iconStyle !== 'stained_glass') {
    return fallback;
  }

  const isStainedGlass = iconStyle === 'stained_glass';
  const imgSrc = isStainedGlass ? getStainedGlassUiIconSrc(id) : getFullArtUiIconSrc(id);
  const fallbackBg = isStainedGlass ? STAINED_GLASS_UI_FALLBACK_BG[id] : FULL_ART_UI_FALLBACK_BG[id];
  const failed = failedSrc === imgSrc;

  return (
    <span
      data-tool-fullart-wrap="true"
      data-fullart-style={iconStyle}
      data-fullart-key={id}
      className={`relative block overflow-hidden leading-none ${className ?? 'w-full h-full'}`}
      style={{
        background: fallbackBg,
        ...style,
      }}
      aria-hidden={alt ? undefined : true}
    >
      {!failed ? (
        <img
          src={imgSrc}
          alt={alt}
          data-tool-fullart-img="true"
          data-fullart-style={iconStyle}
          referrerPolicy="no-referrer"
          draggable={false}
          loading="eager"
          decoding="async"
          onError={() => setFailedSrc(imgSrc)}
          className="w-full h-full object-cover block select-none pointer-events-none"
        />
      ) : (
        <span className="w-full h-full flex items-center justify-center opacity-80">
          {fallback}
        </span>
      )}
    </span>
  );
};
