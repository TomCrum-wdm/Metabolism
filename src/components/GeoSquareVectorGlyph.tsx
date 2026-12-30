import React from 'react';
import {
  classifyToolIconToLegend,
  ConstructivistLegendId,
} from '../engine/buttonColorMarkers';
import { FullArtUiIconId } from './FullArtUiIcon';

export interface GeoSquarePaletteSpec {
  readonly bg: string;
  readonly frame: string;
  readonly primary: string;
  readonly secondary: string;
  readonly highlight: string;
  readonly border: string;
}

export const GEO_SQUARE_PALETTE: Record<ConstructivistLegendId, GeoSquarePaletteSpec> = {
  destroy: {
    bg: '#1D070E',
    frame: '#4C0D1D',
    primary: '#F43F5E',
    secondary: '#FB923C',
    highlight: '#FFF1F2',
    border: '#FB7185',
  },
  create: {
    bg: '#041B13',
    frame: '#0B3B28',
    primary: '#10B981',
    secondary: '#34D399',
    highlight: '#BEF264',
    border: '#34D399',
  },
  sim: {
    bg: '#1E1304',
    frame: '#4A3006',
    primary: '#F59E0B',
    secondary: '#FACC15',
    highlight: '#FEF9C3',
    border: '#FBBF24',
  },
  nav: {
    bg: '#061529',
    frame: '#0F305C',
    primary: '#38BDF8',
    secondary: '#3B82F6',
    highlight: '#E0F2FE',
    border: '#60A5FA',
  },
  probe: {
    bg: '#051C1B',
    frame: '#0B3D3B',
    primary: '#14B8A6',
    secondary: '#2DD4BF',
    highlight: '#CCFBF1',
    border: '#2DD4BF',
  },
  system: {
    bg: '#140924',
    frame: '#2E1454',
    primary: '#A855F7',
    secondary: '#818CF8',
    highlight: '#F3E8FF',
    border: '#C084FC',
  },
};

export function classifyUiIconToLegend(id: FullArtUiIconId): ConstructivistLegendId {
  switch (id) {
    case 'ui_ptr_destroy_blast':
    case 'ui_ptr_destroy_cosmic':
    case 'ui_clear_water':
      return 'destroy';
    case 'ui_ptr_create_sculpt':
    case 'ui_plus_add':
      return 'create';
    case 'ui_director_clap':
    case 'ui_pause_sim':
    case 'ui_play_sim':
    case 'ui_quick_star':
    case 'ui_ptr_auto_tool':
      return 'sim';
    case 'ui_brand_globe':
    case 'ui_maximize_vp':
    case 'ui_ptr_camera_focus':
    case 'ui_ptr_camera_orbit':
    case 'ui_ptr_cosmos_astro':
    case 'ui_world_map':
      return 'nav';
    case 'ui_aperture_shot':
    case 'ui_cutaway_slice':
    case 'ui_ptr_browser_native':
    case 'ui_ptr_debug_inspector':
    case 'ui_ptr_survey_probe':
    case 'ui_ptr_ui_cursor':
    case 'ui_semantic_mesh':
      return 'probe';
    case 'ui_collapse_rail':
    case 'ui_expand_rail':
    case 'ui_layout_grid':
    case 'ui_redo_arrow':
    case 'ui_right_panel':
    case 'ui_save_disk':
    case 'ui_undo_arrow':
    default:
      return 'system';
  }
}

export type GeoTone = 'b' | 'f' | 'p' | 's' | 'h';
export type GeoRectPrim = readonly ['r', number, number, number, number, GeoTone];
export type GeoPolyPrim = readonly ['p', string, GeoTone];
export type GeoPrim = GeoRectPrim | GeoPolyPrim;

const R = (x: number, y: number, w: number, h: number, t: GeoTone): GeoRectPrim => ['r', x, y, w, h, t];
const P = (pts: string, t: GeoTone): GeoPolyPrim => ['p', pts, t];

/**
 * 67 bespoke modular geometric square & 45-deg chamfered vector icons.
 * Strict rules: 24x24 square grid, zero rounded corners, zero Lucide reuse.
 */
export const GEO_SQUARE_PRIMS: Record<string, ReadonlyArray<GeoPrim>> = {
  // === 37 TOOL ICONS ===
  activity: [
    R(3, 11, 18, 2, 'f'),
    R(3, 11, 4, 2, 's'),
    P('7,13 9,5 11,5 9,13', 'p'),
    P('9,5 11,5 15,19 13,19', 'h'),
    P('13,19 15,19 17,9 15,9', 'p'),
    R(16, 11, 5, 2, 's'),
    R(10, 4, 2, 2, 'h'),
  ],
  arrow_up_from_line: [
    R(4, 18, 16, 2.5, 's'),
    R(10, 9, 4, 7, 'p'),
    P('12,4 18,10 6,10', 'h'),
    R(11, 9, 2, 3, 'h'),
  ],
  bomb: [
    R(5, 8, 11, 11, 'p'),
    R(7, 10, 4, 4, 'h'),
    R(14, 6, 3, 3, 's'),
    R(16, 4, 3, 2, 'h'),
    R(18, 2, 3, 3, 'h'),
    P('16,8 19,8 19,11', 's'),
  ],
  boxes: [
    R(8, 3, 8, 8, 'h'),
    R(10, 5, 4, 4, 's'),
    R(4, 13, 7, 7, 'p'),
    R(13, 13, 7, 7, 's'),
    R(5, 14, 2, 2, 'h'),
    R(14, 14, 2, 2, 'h'),
  ],
  bug: [
    R(9, 4, 6, 3, 's'),
    R(7, 8, 10, 11, 'p'),
    R(4, 9, 3, 2, 'h'),
    R(17, 9, 3, 2, 'h'),
    R(3, 13, 4, 2, 'h'),
    R(17, 13, 4, 2, 'h'),
    R(4, 17, 3, 2, 's'),
    R(17, 17, 3, 2, 's'),
    R(11, 10, 2, 7, 'b'),
    R(6, 3, 2, 2, 'h'),
    R(16, 3, 2, 2, 'h'),
  ],
  cloud_lightning: [
    R(5, 6, 9, 5, 's'),
    R(8, 4, 7, 3, 'h'),
    R(4, 9, 15, 4, 'p'),
    P('12,11 16,11 12,15 15,15 9,21 11,16 8,16', 'h'),
  ],
  compass: [
    R(4, 4, 16, 16, 'f'),
    R(6, 6, 12, 12, 'b'),
    R(4, 4, 3, 3, 's'),
    R(17, 4, 3, 3, 's'),
    R(4, 17, 3, 3, 's'),
    R(17, 17, 3, 3, 's'),
    P('15,7 9,11 13,13', 'h'),
    P('9,17 15,13 11,11', 'p'),
  ],
  crosshair: [
    R(5, 5, 5, 2, 'p'),
    R(5, 5, 2, 5, 'p'),
    R(14, 5, 5, 2, 'p'),
    R(17, 5, 2, 5, 'p'),
    R(5, 17, 5, 2, 'p'),
    R(5, 14, 2, 5, 'p'),
    R(14, 17, 5, 2, 'p'),
    R(17, 14, 2, 5, 'p'),
    R(11, 3, 2, 4, 's'),
    R(11, 17, 2, 4, 's'),
    R(3, 11, 4, 2, 's'),
    R(17, 11, 4, 2, 's'),
    R(10, 10, 4, 4, 'h'),
  ],
  disc3: [
    R(4, 4, 16, 16, 'p'),
    R(6, 6, 12, 12, 'b'),
    R(7, 7, 10, 10, 's'),
    R(9, 9, 6, 6, 'b'),
    R(11, 11, 2, 2, 'h'),
    R(4, 4, 4, 2, 'h'),
    R(16, 18, 4, 2, 'h'),
  ],
  droplets: [
    P('8,5 12,11 12,17 4,17 4,11', 'p'),
    R(6, 13, 2, 2, 'h'),
    P('16,4 19,8 19,12 13,12 13,8', 's'),
    R(15, 9, 2, 2, 'h'),
    R(15, 15, 4, 4, 'p'),
  ],
  eraser: [
    P('11,5 20,5 14,15 5,15', 'p'),
    P('11,5 16,5 13,10 8,10', 'h'),
    R(4, 17, 16, 2.5, 's'),
    R(16, 14, 4, 2, 'h'),
  ],
  flame: [
    P('12,3 17,9 17,19 7,19 7,11', 'p'),
    P('14,6 19,12 19,19 14,19', 's'),
    R(10, 12, 4, 7, 'h'),
    R(6, 13, 3, 6, 's'),
  ],
  flame_kindling: [
    P('12,3 16,8 16,13 8,13 8,8', 'p'),
    R(11, 8, 2, 5, 'h'),
    R(4, 15, 16, 2.5, 's'),
    P('5,19 19,15 19,17 5,21', 'p'),
    R(5, 14, 3, 2, 'h'),
  ],
  gem: [
    P('7,5 17,5 20,10 12,20 4,10', 'p'),
    P('8,7 16,7 17,10 12,16 7,10', 's'),
    R(10, 8, 4, 3, 'h'),
  ],
  layers: [
    P('12,4 20,8 12,12 4,8', 'h'),
    P('12,10 20,13.5 12,17 4,13.5', 's'),
    P('12,15 20,18.5 12,21 4,18.5', 'p'),
  ],
  magnet: [
    R(5, 4, 4, 15, 'p'),
    R(15, 4, 4, 15, 'p'),
    R(5, 15, 14, 4, 's'),
    R(5, 4, 4, 3.5, 'h'),
    R(15, 4, 4, 3.5, 'h'),
  ],
  map_pin: [
    R(6, 4, 12, 11, 'p'),
    R(9, 7, 6, 5, 'b'),
    R(10, 8, 4, 3, 'h'),
    P('8,15 16,15 12,21', 's'),
  ],
  minus: [
    R(4, 4, 16, 16, 'f'),
    R(4, 9, 16, 6, 'p'),
    R(6, 11, 12, 2, 'h'),
  ],
  mountain: [
    P('3,19 9,7 15,19', 'p'),
    P('11,19 16,10 21,19', 's'),
    P('9,7 11.5,12 6.5,12', 'h'),
    R(16, 4, 4, 4, 'h'),
  ],
  orbit: [
    R(9, 9, 6, 6, 'h'),
    R(4, 4, 16, 2, 'p'),
    R(4, 18, 16, 2, 'p'),
    R(4, 4, 2, 16, 's'),
    R(18, 4, 2, 16, 's'),
    R(16, 3, 4, 4, 'h'),
    R(4, 17, 3, 3, 'p'),
  ],
  paintbrush: [
    P('15,4 20,4 20,9 14,13 11,10', 'h'),
    R(10, 10, 4, 4, 's'),
    P('10,14 13,14 7,20 4,20 4,17', 'p'),
  ],
  pickaxe: [
    P('6,4 18,4 20,7 16,9 12,7 7,7', 'h'),
    P('11,7 14,7 7,20 4,20', 'p'),
    R(10, 6, 4, 3, 's'),
  ],
  pipette: [
    P('14,4 20,4 20,10 17,12 12,7', 's'),
    P('12,7 15,10 9,16 6,13', 'p'),
    P('6,13 9,16 5,19 4,18', 'h'),
    R(4, 18, 2.5, 2.5, 'h'),
  ],
  radar: [
    R(4, 4, 16, 16, 'f'),
    R(6, 6, 12, 12, 'b'),
    R(8, 8, 8, 8, 'p'),
    R(10, 10, 4, 4, 'b'),
    R(11, 11, 2, 2, 'h'),
    P('12,12 19,5 19,12', 's'),
    R(15, 6, 3, 3, 'h'),
  ],
  radiation: [
    R(10, 10, 4, 4, 'h'),
    P('4,5 10,5 10,10 6,10', 'p'),
    P('14,5 20,5 18,10 14,10', 'p'),
    P('9,15 15,15 17,20 7,20', 's'),
  ],
  radio: [
    R(10, 10, 4, 4, 'h'),
    R(6, 6, 2, 12, 's'),
    R(16, 6, 2, 12, 's'),
    R(3, 4, 2, 16, 'p'),
    R(19, 4, 2, 16, 'p'),
    R(6, 6, 4, 2, 's'),
    R(14, 6, 4, 2, 's'),
    R(6, 16, 4, 2, 's'),
    R(14, 16, 4, 2, 's'),
  ],
  rocket: [
    P('14,4 20,4 20,10 12,16 8,12', 'p'),
    R(14, 6, 3, 3, 'h'),
    P('8,12 4,14 8,16', 's'),
    P('12,16 14,20 10,18', 's'),
    R(4, 17, 3, 3, 'h'),
  ],
  ruler: [
    P('4,14 14,4 20,10 10,20', 'p'),
    R(9, 10, 2, 2, 'h'),
    R(11, 8, 2, 2, 'h'),
    R(7, 12, 2, 2, 'h'),
    R(13, 6, 2, 2, 's'),
  ],
  scissors: [
    R(4, 4, 6, 6, 's'),
    R(6, 6, 2, 2, 'b'),
    R(4, 14, 6, 6, 's'),
    R(6, 16, 2, 2, 'b'),
    P('9,8 20,17 18,19 8,10', 'p'),
    P('9,16 20,7 18,5 8,14', 'h'),
  ],
  snowflake: [
    R(11, 3, 2, 18, 's'),
    R(3, 11, 18, 2, 's'),
    R(6, 6, 3, 3, 'p'),
    R(15, 6, 3, 3, 'p'),
    R(6, 15, 3, 3, 'p'),
    R(15, 15, 3, 3, 'p'),
    R(9, 9, 6, 6, 'h'),
    R(11, 11, 2, 2, 'p'),
  ],
  sparkles: [
    P('10,4 12,9 17,11 12,13 10,18 8,13 3,11 8,9', 'h'),
    R(15, 4, 5, 5, 's'),
    R(16, 15, 4, 4, 'p'),
  ],
  sun: [
    R(8, 8, 8, 8, 'h'),
    R(10, 10, 4, 4, 's'),
    R(11, 3, 2, 4, 'p'),
    R(11, 17, 2, 4, 'p'),
    R(3, 11, 4, 2, 'p'),
    R(17, 11, 4, 2, 'p'),
    R(5, 5, 3, 3, 's'),
    R(16, 5, 3, 3, 's'),
    R(5, 16, 3, 3, 's'),
    R(16, 16, 3, 3, 's'),
  ],
  trees: [
    P('9,4 14,11 4,11', 'h'),
    P('9,9 15,16 3,16', 'p'),
    R(8, 16, 2, 4, 's'),
    P('16,7 21,14 11,14', 's'),
    R(15, 14, 2, 6, 'p'),
  ],
  wand: [
    P('4,17 14,7 17,10 7,20', 'p'),
    P('13,8 15,6 18,9 16,11', 'h'),
    R(5, 5, 4, 4, 's'),
    R(16, 4, 4, 4, 'h'),
    R(16, 15, 3, 3, 's'),
  ],
  waves: [
    R(3, 5, 6, 3, 'h'),
    R(9, 7, 6, 3, 'h'),
    R(15, 5, 6, 3, 'h'),
    R(3, 11, 6, 3, 's'),
    R(9, 13, 6, 3, 's'),
    R(15, 11, 6, 3, 's'),
    R(3, 17, 18, 2.5, 'p'),
  ],
  wind: [
    R(3, 6, 13, 2.5, 'h'),
    R(14, 4, 5, 4, 's'),
    R(3, 11, 17, 2.5, 'p'),
    R(17, 13, 3, 3, 'h'),
    R(5, 16, 10, 2.5, 's'),
  ],
  zap: [
    P('13,3 5,13 11,13 9,21 19,10 13,10', 'h'),
    R(10, 10, 4, 3, 's'),
  ],

  // === 30 UI / POINTER / RAIL / TOP-BAR ICONS ===
  ui_aperture_shot: [
    R(4, 4, 16, 16, 'f'),
    R(4, 4, 7, 7, 'p'),
    R(13, 4, 7, 7, 's'),
    R(4, 13, 7, 7, 's'),
    R(13, 13, 7, 7, 'p'),
    R(9, 9, 6, 6, 'b'),
    R(10, 10, 4, 4, 'h'),
  ],
  ui_brand_globe: [
    R(4, 4, 16, 16, 'p'),
    R(6, 6, 12, 12, 'b'),
    R(11, 4, 2, 16, 's'),
    R(4, 11, 16, 2, 's'),
    R(7, 7, 4, 4, 'h'),
    R(13, 13, 4, 4, 's'),
  ],
  ui_clear_water: [
    P('12,4 17,11 17,18 7,18 7,11', 'p'),
    R(9, 12, 3, 3, 's'),
    P('4,5 6,3 20,17 18,19', 'h'),
  ],
  ui_collapse_rail: [
    R(4, 4, 5, 16, 'h'),
    R(11, 4, 9, 16, 'f'),
    P('17,8 17,16 12,12', 's'),
  ],
  ui_cutaway_slice: [
    R(4, 4, 16, 16, 'p'),
    R(12, 4, 8, 8, 'b'),
    R(13, 5, 6, 6, 'h'),
    P('4,20 20,4 20,7 7,20', 's'),
  ],
  ui_director_clap: [
    R(4, 9, 16, 11, 'p'),
    P('4,5 19,3 20,7 4,9', 'h'),
    R(6, 12, 12, 2, 'h'),
    R(6, 15, 8, 2, 's'),
  ],
  ui_expand_rail: [
    R(4, 4, 5, 16, 's'),
    R(11, 4, 9, 16, 'f'),
    P('12,8 12,16 18,12', 'h'),
  ],
  ui_layout_grid: [
    R(4, 4, 7, 7, 'h'),
    R(13, 4, 7, 7, 'p'),
    R(4, 13, 7, 7, 'p'),
    R(13, 13, 7, 7, 's'),
  ],
  ui_maximize_vp: [
    R(4, 4, 5, 2, 'h'),
    R(4, 4, 2, 5, 'h'),
    R(15, 4, 5, 2, 'h'),
    R(18, 4, 2, 5, 'h'),
    R(4, 18, 5, 2, 'h'),
    R(4, 15, 2, 5, 'h'),
    R(15, 18, 5, 2, 'h'),
    R(18, 15, 2, 5, 'h'),
    R(9, 9, 6, 6, 'p'),
    R(11, 11, 2, 2, 's'),
  ],
  ui_pause_sim: [
    R(5, 4, 5, 16, 'h'),
    R(14, 4, 5, 16, 's'),
  ],
  ui_play_sim: [
    P('6,4 19,12 6,20', 'h'),
    R(6, 4, 3, 16, 's'),
  ],
  ui_plus_add: [
    R(4, 4, 16, 16, 'f'),
    R(10, 5, 4, 14, 'h'),
    R(5, 10, 14, 4, 'p'),
    R(10, 10, 4, 4, 'h'),
  ],
  ui_ptr_auto_tool: [
    P('11,4 13,9 18,11 13,13 11,18 9,13 4,11 9,9', 'h'),
    R(16, 4, 4, 4, 's'),
    R(16, 16, 4, 4, 'p'),
  ],
  ui_ptr_browser_native: [
    P('5,4 18,12 12,13 15,19 12,20 9,14 5,17', 'h'),
    R(5, 4, 3, 3, 's'),
  ],
  ui_ptr_camera_focus: [
    R(4, 4, 5, 2, 's'),
    R(4, 4, 2, 5, 's'),
    R(15, 4, 5, 2, 's'),
    R(18, 4, 2, 5, 's'),
    R(4, 18, 5, 2, 's'),
    R(4, 15, 2, 5, 's'),
    R(15, 18, 5, 2, 's'),
    R(18, 15, 2, 5, 's'),
    R(8, 8, 8, 8, 'p'),
    R(10, 10, 4, 4, 'h'),
  ],
  ui_ptr_camera_orbit: [
    R(4, 5, 16, 14, 'p'),
    R(6, 7, 12, 10, 'b'),
    R(9, 9, 6, 6, 'h'),
    R(11, 11, 2, 2, 's'),
    R(15, 3, 4, 2, 's'),
  ],
  ui_ptr_cosmos_astro: [
    R(9, 9, 6, 6, 'h'),
    P('4,14 14,4 20,10 10,20', 'f'),
    R(4, 6, 4, 4, 's'),
    R(16, 14, 4, 4, 'p'),
    R(16, 4, 3, 3, 'h'),
  ],
  ui_ptr_create_sculpt: [
    R(5, 4, 14, 6, 'h'),
    R(10, 10, 4, 10, 'p'),
    R(5, 4, 4, 6, 's'),
  ],
  ui_ptr_debug_inspector: [
    R(4, 4, 16, 16, 'f'),
    P('6,8 11,12 6,16 6,14 9,12 6,10', 'h'),
    R(12, 14, 6, 2, 's'),
    R(4, 4, 16, 2, 'p'),
  ],
  ui_ptr_destroy_blast: [
    R(4, 4, 6, 6, 'h'),
    R(14, 4, 6, 6, 's'),
    R(4, 14, 6, 6, 's'),
    R(14, 14, 6, 6, 'h'),
    R(9, 9, 6, 6, 'p'),
    R(11, 11, 2, 2, 'h'),
  ],
  ui_ptr_destroy_cosmic: [
    R(4, 4, 16, 2, 'p'),
    R(4, 18, 16, 2, 'p'),
    R(4, 4, 2, 16, 'p'),
    R(18, 4, 2, 16, 'p'),
    P('6,4 20,18 18,20 4,6', 's'),
    R(9, 9, 6, 6, 'h'),
  ],
  ui_ptr_survey_probe: [
    R(4, 4, 11, 11, 'p'),
    R(6, 6, 7, 7, 'b'),
    R(8, 8, 3, 3, 'h'),
    P('13,15 15,13 20,18 18,20', 's'),
  ],
  ui_ptr_ui_cursor: [
    P('6,4 19,12 13,14 10,20', 'h'),
    R(14, 14, 5, 5, 's'),
  ],
  ui_quick_star: [
    P('12,3 14,9 21,9 15,14 17,20 12,16 7,20 9,14 3,9 10,9', 'h'),
    R(10, 10, 4, 4, 's'),
  ],
  ui_redo_arrow: [
    R(6, 9, 10, 3, 'p'),
    R(6, 9, 3, 9, 'p'),
    R(6, 15, 7, 3, 's'),
    P('14,5 20,10.5 14,16', 'h'),
  ],
  ui_right_panel: [
    R(4, 4, 16, 16, 'f'),
    R(6, 6, 6, 12, 'b'),
    R(13, 6, 5, 12, 'h'),
    R(14, 8, 3, 3, 's'),
  ],
  ui_save_disk: [
    R(4, 4, 16, 16, 'p'),
    R(7, 4, 9, 6, 'h'),
    R(12, 5, 2, 4, 'p'),
    R(7, 13, 10, 7, 's'),
    R(9, 15, 6, 2, 'h'),
  ],
  ui_semantic_mesh: [
    R(4, 4, 5, 5, 'h'),
    R(15, 4, 5, 5, 's'),
    R(9, 15, 6, 5, 'p'),
    R(9, 6, 6, 2, 'p'),
    P('6,9 8,9 12,15 10,15', 's'),
    P('16,9 18,9 14,15 12,15', 's'),
  ],
  ui_undo_arrow: [
    R(8, 9, 10, 3, 'p'),
    R(15, 9, 3, 9, 'p'),
    R(11, 15, 7, 3, 's'),
    P('10,5 4,10.5 10,16', 'h'),
  ],
  ui_world_map: [
    P('4,6 9,4 9,18 4,20', 'p'),
    P('9,4 15,6 15,20 9,18', 's'),
    P('15,6 20,4 20,18 15,20', 'h'),
    R(10, 9, 4, 4, 'b'),
  ],
};

export const GeoSquareVectorGlyph: React.FC<{
  glyphKey: string;
  legendGroup?: ConstructivistLegendId;
  className?: string;
  style?: React.CSSProperties;
}> = ({ glyphKey, legendGroup, className, style }) => {
  const normKey = glyphKey.replace(/-/g, '_');
  const resolvedGroup =
    legendGroup ??
    (normKey.startsWith('ui_')
      ? classifyUiIconToLegend(normKey as FullArtUiIconId)
      : classifyToolIconToLegend(glyphKey));
  const pal = GEO_SQUARE_PALETTE[resolvedGroup];
  const prims = GEO_SQUARE_PRIMS[normKey] ?? GEO_SQUARE_PRIMS.wand;

  const toneColor = (tone: GeoTone): string => {
    switch (tone) {
      case 'b':
        return pal.bg;
      case 'f':
        return pal.frame;
      case 'p':
        return pal.primary;
      case 's':
        return pal.secondary;
      case 'h':
        return pal.highlight;
    }
  };

  return (
    <svg
      viewBox="0 0 24 24"
      preserveAspectRatio="xMidYMid meet"
      data-tool-geosquare-svg="true"
      data-geosquare-key={normKey}
      data-geosquare-group={resolvedGroup}
      style={style}
      className={`block shrink-0 ${className ?? 'w-full h-full'}`}
      aria-hidden="true"
    >
      {/* Strict sharp square background & 1px architectural frame */}
      <rect x="0" y="0" width="24" height="24" rx="0" fill={pal.bg} />
      <rect
        x="1"
        y="1"
        width="22"
        height="22"
        rx="0"
        fill="none"
        stroke={pal.frame}
        strokeWidth="1"
      />
      {/* Corner square modular registration ticks */}
      <rect x="0" y="0" width="3" height="1" rx="0" fill={pal.border} />
      <rect x="0" y="0" width="1" height="3" rx="0" fill={pal.border} />
      <rect x="21" y="23" width="3" height="1" rx="0" fill={pal.border} />
      <rect x="23" y="21" width="1" height="3" rx="0" fill={pal.border} />

      {prims.map((pr, idx) =>
        pr[0] === 'r' ? (
          <rect
            key={idx}
            x={pr[1]}
            y={pr[2]}
            width={pr[3]}
            height={pr[4]}
            rx="0"
            fill={toneColor(pr[5])}
          />
        ) : (
          <polygon key={idx} points={pr[1]} fill={toneColor(pr[2])} />
        ),
      )}
    </svg>
  );
};
