import React from 'react';
import {
  classifyToolIconToLegend,
  ConstructivistLegendId,
} from '../engine/buttonColorMarkers';
import { FullArtUiIconId } from './FullArtUiIcon';
import { classifyUiIconToLegend } from './GeoSquareVectorGlyph';

export interface CadEngPaletteSpec {
  readonly bg: string;
  readonly grid: string;
  readonly frame: string;
  readonly primary: string;
  readonly blue: string;
  readonly accent: string;
  readonly wash: string;
}

/**
 * 60-30-10 precision engineering palette:
 * - Matte graphite substrate (#14171D) + cold steel perimeter (#2C3442)
 * - Calibrated engineering white-silver primary contour (#E6EDF7) & CAD blue (#38BDF8)
 * - Restrained functional micro-datum accent (~10% visual budget)
 */
export const CAD_ENG_PALETTE: Record<ConstructivistLegendId, CadEngPaletteSpec> = {
  destroy: {
    bg: '#14171D',
    grid: '#475569',
    frame: '#364152',
    primary: '#E6EDF7',
    blue: '#38BDF8',
    accent: '#F43F5E',
    wash: 'rgba(244, 63, 94, 0.16)',
  },
  create: {
    bg: '#14171D',
    grid: '#475569',
    frame: '#364152',
    primary: '#E6EDF7',
    blue: '#38BDF8',
    accent: '#10B981',
    wash: 'rgba(16, 185, 129, 0.16)',
  },
  sim: {
    bg: '#14171D',
    grid: '#475569',
    frame: '#364152',
    primary: '#E6EDF7',
    blue: '#38BDF8',
    accent: '#F59E0B',
    wash: 'rgba(245, 158, 11, 0.16)',
  },
  nav: {
    bg: '#14171D',
    grid: '#475569',
    frame: '#364152',
    primary: '#E6EDF7',
    blue: '#60A5FA',
    accent: '#38BDF8',
    wash: 'rgba(56, 189, 248, 0.16)',
  },
  probe: {
    bg: '#14171D',
    grid: '#475569',
    frame: '#364152',
    primary: '#E6EDF7',
    blue: '#38BDF8',
    accent: '#14B8A6',
    wash: 'rgba(20, 184, 166, 0.16)',
  },
  system: {
    bg: '#14171D',
    grid: '#475569',
    frame: '#364152',
    primary: '#E6EDF7',
    blue: '#38BDF8',
    accent: '#A78BFA',
    wash: 'rgba(167, 139, 250, 0.16)',
  },
};

/**
 * Light engineering drafting palette (technical whiteprint / archival vellum paper):
 * - Cool archival drafting paper (#F3F6FA) + precision steel rule (#CBD5E1)
 * - Deep technical ink primary contour (#0F172A) & engineering cobalt blue (#0284C7 / #2563EB)
 * - Restrained high-contrast semantic micro-datum accents (~10% visual budget)
 */
export const CAD_ENG_LIGHT_PALETTE: Record<ConstructivistLegendId, CadEngPaletteSpec> = {
  destroy: {
    bg: '#F3F6FA',
    grid: '#94A3B8',
    frame: '#CBD5E1',
    primary: '#0F172A',
    blue: '#0284C7',
    accent: '#E11D48',
    wash: 'rgba(225, 29, 72, 0.13)',
  },
  create: {
    bg: '#F3F6FA',
    grid: '#94A3B8',
    frame: '#CBD5E1',
    primary: '#0F172A',
    blue: '#0284C7',
    accent: '#059669',
    wash: 'rgba(5, 150, 105, 0.13)',
  },
  sim: {
    bg: '#F3F6FA',
    grid: '#94A3B8',
    frame: '#CBD5E1',
    primary: '#0F172A',
    blue: '#0284C7',
    accent: '#D97706',
    wash: 'rgba(217, 119, 6, 0.14)',
  },
  nav: {
    bg: '#F3F6FA',
    grid: '#94A3B8',
    frame: '#CBD5E1',
    primary: '#0F172A',
    blue: '#2563EB',
    accent: '#0284C7',
    wash: 'rgba(37, 99, 235, 0.13)',
  },
  probe: {
    bg: '#F3F6FA',
    grid: '#94A3B8',
    frame: '#CBD5E1',
    primary: '#0F172A',
    blue: '#0284C7',
    accent: '#0D9488',
    wash: 'rgba(13, 148, 136, 0.13)',
  },
  system: {
    bg: '#F3F6FA',
    grid: '#94A3B8',
    frame: '#CBD5E1',
    primary: '#0F172A',
    blue: '#0284C7',
    accent: '#7C3AED',
    wash: 'rgba(124, 58, 237, 0.13)',
  },
};

export type CadTone = 'p' | 'b' | 'a' | 'g' | 'w';
export type CadLinePrim = readonly ['l', string, CadTone, number?, string?];
export type CadFillPrim = readonly ['f', string, CadTone, number?];
export type CadRectPrim = readonly ['r', number, number, number, number, CadTone | null, CadTone | null, number?];
export type CadPrim = CadLinePrim | CadFillPrim | CadRectPrim;

const ensureMoveTo = (d: string): string => (/^[Mm]/.test(d.trimStart()) ? d : `M${d.trimStart()}`);
/** Stroke path with explicit weight and optional hairline construction dash */
const L = (d: string, t: CadTone = 'p', w = 1.4, dash?: string): CadLinePrim => ['l', ensureMoveTo(d), t, w, dash];
/** Hairline engineering reference / construction line (0.75px) */
const H = (d: string, dash = '1.5 1.5'): CadLinePrim => ['l', ensureMoveTo(d), 'g', 0.75, dash];
/** Subtle filled CAD region or hatch */
const F = (d: string, t: CadTone = 'w', op = 1): CadFillPrim => ['f', ensureMoveTo(d), t, op];
/** Crisp zero-radius square/rect box */
const B = (
  x: number,
  y: number,
  w: number,
  h: number,
  fill: CadTone | null,
  stroke: CadTone | null = 'p',
  sw = 1.3,
): CadRectPrim => ['r', x, y, w, h, fill, stroke, sw];

/**
 * 67 bespoke precision CAD / CAE / scientific instrument square schematic glyphs.
 * Strict constraints:
 * - Zero rounded corners (rx=0), zero smooth circular primitives
 * - Dual stroke weights (0.7px datum grid / construction lines + 1.35-1.5px primary contour)
 * - 100% independently authored schematics (zero Lucide or geo_square reuse)
 */
export const CAD_ENG_PRIMS: Record<string, ReadonlyArray<CadPrim>> = {
  // === 37 PLANET & SIMULATION TOOL ICONS ===
  activity: [
    H('3.5 12H20.5', '1.2 1.4'),
    H('12 4V20', '1.2 1.4'),
    B(4, 5, 16, 14, 'w', 'g', 0.75),
    L('4 12H7.5L9.5 6.5L13 17.5L15.5 9.5L17 12H20', 'p', 1.45),
    B(8.5, 5.5, 2, 2, 'a', null),
  ],
  arrow_up_from_line: [
    H('12 4.5V19'),
    L('5 18.5H19', 'b', 1.4),
    L('5 16.5V18.5M19 16.5V18.5', 'g', 0.8),
    L('12 5V15.5', 'p', 1.5),
    L('8 9L12 5L16 9', 'p', 1.45),
    B(11, 4, 2, 2, 'a', null),
  ],
  bomb: [
    H('5 19L19 5', '1.4 1.4'),
    F('7 9H14L16 11V17H7Z', 'w'),
    L('7 9H14L16 11V17H7Z', 'p', 1.45),
    L('13 9V7H16', 'b', 1.2),
    L('16.5 6.5L19 4M16 4H19V7', 'a', 1.35),
    B(9, 11, 2.5, 2.5, 'b', null),
  ],
  boxes: [
    F('7.5 4.5H16.5V10.5H7.5Z', 'w'),
    B(7.5, 4.5, 9, 6, null, 'b', 1.2),
    B(4, 12.5, 7.5, 7, 'w', 'p', 1.4),
    B(12.5, 12.5, 7.5, 7, null, 'p', 1.4),
    L('12 4.5V10.5M4 16H11.5M12.5 16H20', 'g', 0.7),
    B(15, 14.5, 2.2, 2.2, 'a', null),
  ],
  bug: [
    H('12 4V20', '1.2 1.2'),
    B(8.5, 7.5, 7, 10.5, 'w', 'p', 1.4),
    L('9.5 7.5V5H14.5V7.5', 'b', 1.25),
    L('8.5 10H4.5V8.5M8.5 13.5H4M8.5 17H5V19', 'p', 1.2),
    L('15.5 10H19.5V8.5M15.5 13.5H20M15.5 17H19V19', 'p', 1.2),
    B(11, 11.5, 2, 2, 'a', null),
  ],
  cloud_lightning: [
    B(4.5, 5.5, 15, 6, 'w', 'p', 1.35),
    L('7 5.5V4H14V5.5', 'b', 1.15),
    H('6 8.5H18', '1.2 1.2'),
    L('12.5 11.5L9.5 15.5H13.5L11 20', 'a', 1.55),
    B(11.5, 14.5, 2, 2, 'p', null),
  ],
  compass: [
    H('12 3.5V20.5M3.5 12H20.5', '1.3 1.5'),
    L('8 4H16L20 8V16L16 20H8L4 16V8Z', 'p', 1.35),
    F('12 6.5L14.5 12H9.5Z', 'a', 0.9),
    L('12 6.5L14.5 12L12 17.5L9.5 12Z', 'b', 1.2),
    B(11, 11, 2, 2, 'p', null),
  ],
  crosshair: [
    L('4.5 8V4.5H8M16 4.5H19.5V8M19.5 16V19.5H16M8 19.5H4.5V16', 'b', 1.25),
    L('12 3.5V8.5M12 15.5V20.5M3.5 12H8.5M15.5 12H20.5', 'p', 1.45),
    B(9, 9, 6, 6, 'w', 'p', 1.1),
    B(11, 11, 2, 2, 'a', null),
  ],
  disc3: [
    H('4 12H20M12 4V20', '1.3 1.4'),
    L('7.5 4.5H16.5L19.5 7.5V16.5L16.5 19.5H7.5L4.5 16.5V7.5Z', 'p', 1.4),
    L('9.5 7.5H14.5L16.5 9.5V14.5L14.5 16.5H9.5L7.5 14.5V9.5Z', 'b', 1.15),
    B(10.5, 10.5, 3, 3, 'a', null),
  ],
  droplets: [
    H('4 19H20', '1.4 1.4'),
    F('12 4.5L16.5 11.5V16.5H7.5V11.5Z', 'w'),
    L('12 4.5L16.5 11.5V16.5H7.5V11.5Z', 'p', 1.45),
    L('10 12.5V14.5H12', 'b', 1.25),
    L('6 7L8 9.5M18 7L16 9.5', 'g', 0.8),
    B(11, 14, 2, 2, 'a', null),
  ],
  eraser: [
    H('4 18.5H20', '1.2 1.2'),
    F('5 14L12.5 6.5L18.5 12.5L13 18H7Z', 'w'),
    L('5 14L12.5 6.5L18.5 12.5L13 18H7Z', 'p', 1.45),
    L('9.5 9.5L15.5 15.5', 'b', 1.25),
    L('13 18H19.5', 'a', 1.4),
  ],
  flame: [
    H('12 4V20M5 18.5H19', '1.2 1.4'),
    F('12 4.5L17.5 11V17.5H6.5V12L10 8.5V11Z', 'w'),
    L('12 4.5L17.5 11V17.5H6.5V12L10 8.5V11Z', 'p', 1.45),
    L('12 10.5L14.5 13.5V17.5H9.5V14Z', 'a', 1.25),
    B(11, 15, 2, 2, 'b', null),
  ],
  flame_kindling: [
    H('12 4V14', '1.2 1.2'),
    F('12 4.5L15.5 9.5V13.5H8.5V9.5Z', 'w'),
    L('12 4.5L15.5 9.5V13.5H8.5V9.5Z', 'p', 1.4),
    L('5 16L19 19M5 19L19 16', 'b', 1.35),
    B(11, 10.5, 2, 2, 'a', null),
  ],
  gem: [
    H('4.5 9.5H19.5M12 5V19.5', '1.1 1.2'),
    F('7.5 5H16.5L19.5 9.5L12 19.5L4.5 9.5Z', 'w'),
    L('7.5 5H16.5L19.5 9.5L12 19.5L4.5 9.5Z', 'p', 1.45),
    L('7.5 5L9.5 9.5L12 19.5L14.5 9.5L16.5 5', 'b', 1.0),
    B(11, 8.5, 2, 2, 'a', null),
  ],
  layers: [
    H('12 4V20', '1.2 1.4'),
    F('12 4.5L19.5 8.5L12 12.5L4.5 8.5Z', 'w'),
    L('12 4.5L19.5 8.5L12 12.5L4.5 8.5Z', 'p', 1.4),
    L('4.5 12L12 16L19.5 12', 'b', 1.35),
    L('4.5 15.5L12 19.5L19.5 15.5', 'p', 1.35),
    B(11, 7.5, 2, 2, 'a', null),
  ],
  magnet: [
    H('12 5V19', '1.2 1.3'),
    L('6.5 5.5V15.5L9.5 18.5H14.5L17.5 15.5V5.5H14V14.5H10V5.5Z', 'p', 1.4),
    B(6.5, 5.5, 3.5, 2.5, 'a', 'p', 0.9),
    B(14, 5.5, 3.5, 2.5, 'b', 'p', 0.9),
    L('5 11H6.5M17.5 11H19', 'g', 0.8),
  ],
  map_pin: [
    H('5 19H19M12 4V19', '1.2 1.2'),
    F('7.5 5.5H16.5V13L12 18.5L7.5 13Z', 'w'),
    L('7.5 5.5H16.5V13L12 18.5L7.5 13Z', 'p', 1.45),
    B(10.2, 8.2, 3.6, 3.6, null, 'b', 1.15),
    B(11, 9, 2, 2, 'a', null),
  ],
  minus: [
    H('4 7H20M4 17H20', '1.2 1.5'),
    B(5, 10, 14, 4, 'w', 'p', 1.4),
    L('5 8.5V15.5M19 8.5V15.5', 'b', 1.15),
    B(11, 11, 2, 2, 'a', null),
  ],
  mountain: [
    H('4 18.5H20', '1.1 1.2'),
    F('4.5 18.5L10.5 7L14 13.5L16 10.5L19.5 18.5Z', 'w'),
    L('4.5 18.5L10.5 7L14 13.5L16 10.5L19.5 18.5Z', 'p', 1.45),
    L('8.5 11H12.5', 'b', 1.15),
    B(9.5, 5, 2, 2, 'a', null),
  ],
  orbit: [
    H('4.5 19.5L19.5 4.5', '1.3 1.4'),
    L('4.5 15L9 4.5H19.5L15 19.5H4.5Z', 'b', 1.15),
    B(9.5, 9.5, 5, 5, 'w', 'p', 1.4),
    B(16, 5.5, 2.5, 2.5, 'a', null),
    B(5.5, 16, 2.5, 2.5, 'p', null),
  ],
  paintbrush: [
    H('5 19H19', '1.2 1.4'),
    L('15.5 4.5L19.5 8.5L11.5 16.5L7.5 12.5Z', 'p', 1.4),
    L('13 7L17 11', 'b', 1.2),
    F('4.5 15.5H8.5V19.5H4.5Z', 'w'),
    L('4.5 15.5H8.5V19.5H4.5Z', 'a', 1.3),
  ],
  pickaxe: [
    H('4.5 19.5L19.5 4.5', '1.2 1.4'),
    L('6 18L16.5 7.5', 'p', 1.55),
    L('9.5 5.5H16.5L18.5 12.5', 'b', 1.45),
    L('13 5.5L18.5 11', 'p', 1.1),
    B(15.5, 6.5, 2, 2, 'a', null),
  ],
  pipette: [
    H('4.5 19.5L19.5 4.5', '1.2 1.4'),
    F('14 5L19 10L16 13L11 8Z', 'w'),
    L('14 5L19 10L16 13L11 8Z', 'b', 1.3),
    L('11 8L5.5 13.5V18.5H10.5L16 13', 'p', 1.45),
    B(5, 17, 2.2, 2.2, 'a', null),
  ],
  radar: [
    H('12 4V20M4 12H20', '1.2 1.4'),
    B(4.5, 4.5, 15, 15, null, 'p', 1.35),
    B(8, 8, 8, 8, null, 'b', 1.05),
    L('12 12L18 6', 'a', 1.5),
    B(15, 6.5, 2, 2, 'a', null),
  ],
  radiation: [
    H('12 4V20M4 12H20', '1.2 1.4'),
    B(10.2, 10.2, 3.6, 3.6, 'a', 'p', 1.2),
    F('6.5 6H10.5L11.5 9.5H7.5Z', 'w'),
    L('6.5 6H10.5L11.5 9.5H7.5Z', 'p', 1.25),
    L('13.5 6H17.5L16.5 9.5H12.5Z', 'p', 1.25),
    L('9.5 14.5H14.5L16 18.5H8Z', 'b', 1.35),
  ],
  radio: [
    H('12 12V19.5', '1.2 1.2'),
    B(10.2, 9.8, 3.6, 3.6, 'a', 'p', 1.25),
    L('12 13.5L9 19.5H15Z', 'p', 1.35),
    L('7.5 6.5H5.5V15.5H7.5', 'b', 1.3),
    L('16.5 6.5H18.5V15.5H16.5', 'b', 1.3),
    L('4 9H5.5M18.5 9H20', 'g', 0.8),
  ],
  rocket: [
    H('4.5 19.5L19.5 4.5', '1.2 1.4'),
    F('10 9L16 4.5H19.5V8L15 14L10 14Z', 'w'),
    L('10 9L16 4.5H19.5V8L15 14H10Z', 'p', 1.45),
    L('8 11H10M13 14V16', 'b', 1.3),
    L('5 19L8 16M5.5 15.5L8.5 18.5', 'a', 1.35),
  ],
  ruler: [
    B(4.5, 8.5, 15, 7, 'w', 'p', 1.4),
    L('8 8.5V12M11 8.5V11M14 8.5V12M17 8.5V11', 'b', 1.15),
    H('4.5 5.5H19.5', '1.2 1.2'),
    L('4.5 4.5V6.5M19.5 4.5V6.5', 'g', 0.85),
    B(10, 12.8, 2, 2, 'a', null),
  ],
  scissors: [
    H('4 12H20', '1.2 1.4'),
    B(4.5, 5.5, 4.5, 4.5, 'w', 'p', 1.35),
    B(4.5, 14, 4.5, 4.5, 'w', 'p', 1.35),
    L('9 8.5L19 16.5M9 15.5L19 7.5', 'p', 1.45),
    B(12, 11, 2, 2, 'a', null),
  ],
  snowflake: [
    L('12 4V20M4 12H20', 'p', 1.45),
    L('6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5', 'b', 1.1),
    L('9.5 5.5L12 8L14.5 5.5M9.5 18.5L12 16L14.5 18.5', 'p', 1.2),
    L('5.5 9.5L8 12L5.5 14.5M18.5 9.5L16 12L18.5 14.5', 'p', 1.2),
    B(11, 11, 2, 2, 'a', null),
  ],
  sparkles: [
    H('4.5 12H19.5M12 4.5V19.5', '1.2 1.4'),
    F('12 5L14 10L19 12L14 14L12 19L10 14L5 12L10 10Z', 'w'),
    L('12 5L14 10L19 12L14 14L12 19L10 14L5 12L10 10Z', 'p', 1.4),
    L('17 4.5V7.5M15.5 6H18.5', 'b', 1.15),
    B(5.5, 5.5, 2.2, 2.2, 'a', null),
  ],
  sun: [
    H('12 3.5V20.5M3.5 12H20.5', '1.1 1.3'),
    L('12 4V6.5M12 17.5V20M4 12H6.5M17.5 12H20', 'b', 1.3),
    L('6.5 6.5L8.2 8.2M15.8 15.8L17.5 17.5M17.5 6.5L15.8 8.2M8.2 15.8L6.5 17.5', 'b', 1.1),
    B(8.5, 8.5, 7, 7, 'w', 'p', 1.45),
    B(11, 11, 2, 2, 'a', null),
  ],
  trees: [
    H('4 19H20', '1.2 1.2'),
    F('9.5 5L14 12.5H5Z', 'w'),
    L('9.5 5L14 12.5H5Z', 'p', 1.4),
    L('9.5 12.5V19', 'p', 1.45),
    L('15.5 8L19 14H12.5', 'b', 1.25),
    L('15.5 14V19', 'b', 1.25),
    B(8.5, 4.5, 2, 2, 'a', null),
  ],
  wand: [
    H('4.5 19.5L19.5 4.5', '1.2 1.4'),
    L('5 19L15 9', 'p', 1.55),
    B(14, 5, 5, 5, 'w', 'b', 1.2),
    L('16.5 3.5V5M16.5 10V11.5M12.5 7.5H14M19 7.5H20.5', 'a', 1.2),
    B(15.5, 6.5, 2, 2, 'a', null),
  ],
  waves: [
    H('4 12H20', '1.2 1.4'),
    L('4 9H7.5L9.5 7H13.5L15.5 9H20', 'b', 1.3),
    L('4 13.5H7.5L9.5 11.5H13.5L15.5 13.5H20', 'p', 1.45),
    L('4 17.5H7.5L9.5 15.5H13.5L15.5 17.5H20', 'p', 1.2),
    B(10.5, 6.5, 2, 2, 'a', null),
  ],
  wind: [
    H('4 7H19M4 17H19', '1.3 1.5'),
    L('4 9H16.5V6.5H14', 'b', 1.3),
    L('4 12.5H19V15H16.5', 'p', 1.45),
    L('4 16H13V18.5H10.5', 'p', 1.25),
    B(15.5, 8, 2, 2, 'a', null),
  ],
  zap: [
    H('5 5H19M5 19H19', '1.2 1.4'),
    F('13.5 4.5L7 12.5H12L10.5 19.5L17 11.5H12Z', 'w'),
    L('13.5 4.5L7 12.5H12L10.5 19.5L17 11.5H12Z', 'p', 1.45),
    B(11, 11, 2, 2, 'a', null),
  ],

  // === 30 WORKSPACE, TOP BAR, RAIL & POINTER UI ICONS ===
  ui_aperture_shot: [
    H('12 4V20M4 12H20', '1.2 1.4'),
    B(4.5, 6, 15, 12, 'w', 'p', 1.4),
    L('8.5 6L10 4.5H14L15.5 6', 'b', 1.2),
    B(9.5, 9.5, 5, 5, null, 'b', 1.2),
    B(11, 11, 2, 2, 'a', null),
  ],
  ui_brand_globe: [
    B(4.5, 4.5, 15, 15, 'w', 'p', 1.4),
    L('4.5 12H19.5M12 4.5V19.5', 'b', 1.15),
    L('8 4.5V19.5M16 4.5V19.5', 'g', 0.8),
    B(11, 11, 2, 2, 'a', null),
  ],
  ui_clear_water: [
    H('4.5 16.5H19.5', '1.2 1.2'),
    L('4.5 13H8.5L10.5 11H14.5L16.5 13H19.5', 'b', 1.3),
    L('4.5 17H19.5', 'p', 1.3),
    L('8.5 5.5L15.5 12.5M15.5 5.5L8.5 12.5', 'a', 1.5),
  ],
  ui_collapse_rail: [
    B(4.5, 4.5, 15, 15, 'w', 'p', 1.35),
    L('9.5 4.5V19.5', 'b', 1.3),
    B(4.5, 4.5, 5, 15, 'w', null),
    L('16.5 9L13 12L16.5 15', 'p', 1.45),
    B(6, 6, 2, 2, 'a', null),
  ],
  ui_cutaway_slice: [
    B(5, 5, 14, 14, 'w', 'p', 1.4),
    L('5 19L19 5', 'a', 1.5),
    L('10 5H19V14', 'b', 1.2),
    L('9.5 14.5L14.5 9.5M13 18L18 13', 'g', 0.85),
  ],
  ui_director_clap: [
    B(4.5, 9.5, 15, 10, 'w', 'p', 1.4),
    L('4.5 9.5L6.5 5.5H19.5L17.5 9.5', 'b', 1.3),
    L('9 5.5L11 9.5M13.5 5.5L15.5 9.5', 'p', 1.15),
    L('10.5 12.5V16.5L14.5 14.5Z', 'a', 1.25),
  ],
  ui_expand_rail: [
    B(4.5, 4.5, 15, 15, 'w', 'p', 1.35),
    L('9.5 4.5V19.5', 'b', 1.3),
    L('13 9L16.5 12L13 15', 'p', 1.45),
    B(6, 6, 2, 2, 'a', null),
  ],
  ui_layout_grid: [
    B(4.5, 4.5, 6.5, 6.5, 'w', 'p', 1.35),
    B(13, 4.5, 6.5, 6.5, null, 'b', 1.3),
    B(4.5, 13, 6.5, 6.5, null, 'b', 1.3),
    B(13, 13, 6.5, 6.5, 'w', 'p', 1.35),
    B(15.2, 6.7, 2, 2, 'a', null),
  ],
  ui_maximize_vp: [
    H('6 6L18 18M18 6L6 18', '1.2 1.5'),
    L('4.5 9V4.5H9M15 4.5H19.5V9M19.5 15V19.5H15M9 19.5H4.5V15', 'p', 1.45),
    B(9.5, 9.5, 5, 5, 'w', 'b', 1.15),
    B(11, 11, 2, 2, 'a', null),
  ],
  ui_pause_sim: [
    B(4.5, 4.5, 15, 15, null, 'g', 0.8),
    B(7, 6.5, 3.5, 11, 'w', 'p', 1.45),
    B(13.5, 6.5, 3.5, 11, 'w', 'p', 1.45),
    B(14.2, 7.5, 2, 2, 'a', null),
  ],
  ui_play_sim: [
    B(4.5, 4.5, 15, 15, null, 'g', 0.8),
    F('7.5 6.5L17.5 12L7.5 17.5Z', 'w'),
    L('7.5 6.5L17.5 12L7.5 17.5Z', 'p', 1.5),
    L('7.5 9.5V14.5', 'b', 1.15),
    B(14.5, 11, 2, 2, 'a', null),
  ],
  ui_plus_add: [
    H('5 5H19M5 19H19', '1.2 1.5'),
    L('12 5V19M5 12H19', 'p', 1.55),
    B(9.5, 9.5, 5, 5, 'w', 'b', 1.0),
    B(11, 11, 2, 2, 'a', null),
  ],
  ui_ptr_auto_tool: [
    L('5 4.5L13.5 11L10 12.5L12 17.5L9.5 18.5L7.5 13.5L5 15.5Z', 'p', 1.4),
    B(14, 13.5, 5.5, 5.5, 'w', 'b', 1.25),
    L('16.7 13.5V19M14 16.2H19.5', 'a', 1.1),
  ],
  ui_ptr_browser_native: [
    F('6.5 4.5L17.5 13.5H12L14.5 18.5L12 19.5L9.5 14.5L6.5 17Z', 'w'),
    L('6.5 4.5L17.5 13.5H12L14.5 18.5L12 19.5L9.5 14.5L6.5 17Z', 'p', 1.45),
    B(15.5, 5.5, 2.2, 2.2, 'b', null),
  ],
  ui_ptr_camera_focus: [
    L('4.5 8V4.5H8M16 4.5H19.5V8M19.5 16V19.5H16M8 19.5H4.5V16', 'b', 1.25),
    B(8.5, 8.5, 7, 7, 'w', 'p', 1.35),
    L('12 6.5V8.5M12 15.5V17.5M6.5 12H8.5M15.5 12H17.5', 'p', 1.15),
    B(11, 11, 2, 2, 'a', null),
  ],
  ui_ptr_camera_orbit: [
    L('4.5 10.5V7.5H19.5V10.5M19.5 13.5V16.5H4.5V13.5', 'b', 1.25),
    L('17.5 5.5L19.5 7.5L17.5 9.5M6.5 14.5L4.5 16.5L6.5 18.5', 'p', 1.3),
    B(9.5, 9.5, 5, 5, 'w', 'p', 1.3),
    B(11, 11, 2, 2, 'a', null),
  ],
  ui_ptr_cosmos_astro: [
    H('4.5 19.5L19.5 4.5M4.5 4.5L19.5 19.5', '1.3 1.5'),
    L('12 4.5L14 10L19.5 12L14 14L12 19.5L10 14L4.5 12L10 10Z', 'p', 1.4),
    B(10.5, 10.5, 3, 3, 'b', null),
    B(16.5, 5.5, 2, 2, 'a', null),
  ],
  ui_ptr_create_sculpt: [
    H('4.5 18.5H19.5', '1.2 1.2'),
    F('5.5 18.5V12.5H10.5V8H18.5V18.5Z', 'w'),
    L('5.5 18.5V12.5H10.5V8H18.5V18.5Z', 'p', 1.4),
    L('14.5 4.5V9.5M12 7H17', 'a', 1.35),
    B(7, 14.5, 2, 2, 'b', null),
  ],
  ui_ptr_debug_inspector: [
    B(4.5, 5.5, 15, 13, 'w', 'p', 1.35),
    L('4.5 8.5H19.5', 'b', 1.15),
    L('7.5 11.5L10 13.5L7.5 15.5M11.5 15.5H16', 'p', 1.3),
    B(16, 6, 2, 2, 'a', null),
  ],
  ui_ptr_destroy_blast: [
    L('12 4V8M12 16V20M4 12H8M16 12H20', 'p', 1.45),
    L('6 6L9 9M18 6L15 9M6 18L9 15M18 18L15 15', 'b', 1.25),
    B(9.5, 9.5, 5, 5, 'w', 'a', 1.4),
    B(11, 11, 2, 2, 'a', null),
  ],
  ui_ptr_destroy_cosmic: [
    H('4.5 12H19.5M12 4.5V19.5', '1.2 1.4'),
    B(5.5, 5.5, 13, 13, null, 'b', 1.15),
    L('7 7L17 17M17 7L7 17', 'p', 1.45),
    B(10, 10, 4, 4, 'a', 'p', 1.1),
  ],
  ui_ptr_survey_probe: [
    H('4 12H20M12 4V20', '1.1 1.3'),
    B(6.5, 6.5, 11, 11, 'w', 'p', 1.35),
    L('12 4.5V8M12 16V19.5M4.5 12H8M16 12H19.5', 'b', 1.25),
    B(11, 11, 2, 2, 'a', null),
  ],
  ui_ptr_ui_cursor: [
    B(4.5, 4.5, 15, 15, null, 'g', 0.8),
    F('6.5 6.5L16.5 12.5L11.5 13.5L10 18Z', 'w'),
    L('6.5 6.5L16.5 12.5L11.5 13.5L10 18Z', 'p', 1.4),
    L('13 14.5L17 18.5', 'b', 1.3),
    B(16, 6, 2, 2, 'a', null),
  ],
  ui_quick_star: [
    H('4.5 12H19.5M12 4.5V19.5', '1.2 1.4'),
    F('12 4.5L14.5 9.5H19.5L15.5 13.5L17 19L12 16L7 19L8.5 13.5L4.5 9.5H9.5Z', 'w'),
    L('12 4.5L14.5 9.5H19.5L15.5 13.5L17 19L12 16L7 19L8.5 13.5L4.5 9.5H9.5Z', 'p', 1.35),
    B(11, 11, 2, 2, 'a', null),
  ],
  ui_redo_arrow: [
    H('4.5 17.5H18.5', '1.3 1.4'),
    L('6.5 17.5V9.5H18', 'p', 1.45),
    L('14.5 6L18 9.5L14.5 13', 'b', 1.45),
    B(5.5, 16.5, 2, 2, 'a', null),
  ],
  ui_right_panel: [
    B(4.5, 4.5, 15, 15, null, 'p', 1.35),
    B(14, 4.5, 5.5, 15, 'w', 'b', 1.25),
    L('7 9.5L10.5 12L7 14.5', 'p', 1.35),
    B(15.7, 6.5, 2, 2, 'a', null),
  ],
  ui_save_disk: [
    F('5 4.5H16.5L19 7V19.5H5Z', 'w'),
    L('5 4.5H16.5L19 7V19.5H5Z', 'p', 1.4),
    B(8, 4.5, 7, 5, null, 'b', 1.15),
    B(7.5, 13, 9, 6.5, null, 'b', 1.15),
    B(12.2, 5.8, 1.8, 2.5, 'a', null),
  ],
  ui_semantic_mesh: [
    L('6 6L18 6L18 18L6 18Z', 'g', 0.8),
    L('6 6L18 18M18 6L6 18M12 6V18', 'b', 1.15),
    B(4.5, 4.5, 3, 3, 'w', 'p', 1.25),
    B(16.5, 4.5, 3, 3, 'w', 'p', 1.25),
    B(4.5, 16.5, 3, 3, 'w', 'p', 1.25),
    B(16.5, 16.5, 3, 3, 'w', 'p', 1.25),
    B(10.5, 10.5, 3, 3, 'a', 'p', 1.1),
  ],
  ui_undo_arrow: [
    H('5.5 17.5H19.5', '1.3 1.4'),
    L('17.5 17.5V9.5H6', 'p', 1.45),
    L('9.5 6L6 9.5L9.5 13', 'b', 1.45),
    B(16.5, 16.5, 2, 2, 'a', null),
  ],
  ui_world_map: [
    F('4.5 5.5L9.5 4.5L14.5 6L19.5 4.5V18.5L14.5 19.5L9.5 18L4.5 19.5Z', 'w'),
    L('4.5 5.5L9.5 4.5L14.5 6L19.5 4.5V18.5L14.5 19.5L9.5 18L4.5 19.5Z', 'p', 1.4),
    L('9.5 4.5V18M14.5 6V19.5', 'b', 1.15),
    B(11, 10.5, 2, 2, 'a', null),
  ],
};

export const CadEngVectorGlyph: React.FC<{
  glyphKey: string;
  legendGroup?: ConstructivistLegendId;
  variant?: 'dark' | 'light';
  className?: string;
  style?: React.CSSProperties;
}> = ({ glyphKey, legendGroup, variant = 'dark', className, style }) => {
  const normKey = glyphKey.replace(/-/g, '_');
  const resolvedGroup =
    legendGroup ??
    (normKey.startsWith('ui_')
      ? classifyUiIconToLegend(normKey as FullArtUiIconId)
      : classifyToolIconToLegend(glyphKey));
  const pal = (variant === 'light' ? CAD_ENG_LIGHT_PALETTE : CAD_ENG_PALETTE)[resolvedGroup];
  const prims = CAD_ENG_PRIMS[normKey] ?? CAD_ENG_PRIMS.wand;

  const toneColor = (tone: CadTone): string => {
    switch (tone) {
      case 'p':
        return pal.primary;
      case 'b':
        return pal.blue;
      case 'a':
        return pal.accent;
      case 'g':
        return pal.grid;
      case 'w':
        return pal.wash;
    }
  };

  return (
    <svg
      viewBox="0 0 24 24"
      preserveAspectRatio="xMidYMid meet"
      data-tool-cadeng-svg="true"
      data-cadeng-variant={variant}
      data-cadeng-key={normKey}
      data-cadeng-group={resolvedGroup}
      style={style}
      className={`block shrink-0 ${className ?? 'w-full h-full'}`}
      aria-hidden="true"
    >
      {/* Technical drafting canvas & 1px square perimeter */}
      <rect x="0" y="0" width="24" height="24" rx="0" fill={pal.bg} />
      <rect
        x="0.5"
        y="0.5"
        width="23"
        height="23"
        rx="0"
        fill="none"
        stroke={pal.frame}
        strokeWidth="1"
      />

      {/* Precision vernier ruler micro-ticks along top & left engineering margins */}
      <path
        d="M6 0.5V2M12 0.5V2.3M18 0.5V2M0.5 6H2M0.5 12H2.3M0.5 18H2M23.5 12H22M12 23.5V22"
        fill="none"
        stroke={pal.grid}
        strokeWidth="0.65"
        strokeLinecap="square"
      />

      {/* Sharp CAD L-bracket corner datums + top-right semantic micro indicator */}
      <path
        d="M0.5 3.5V0.5H3.5M20.5 23.5H23.5V20.5"
        fill="none"
        stroke={pal.blue}
        strokeOpacity={variant === 'light' ? '0.82' : '0.55'}
        strokeWidth="0.85"
        strokeLinecap="square"
      />
      <rect x="20.5" y="1.5" width="2" height="2" rx="0" fill={pal.accent} />

      {/* Dual-weight orthographic schematic geometry */}
      {prims.map((pr, idx) => {
        if (pr[0] === 'l') {
          return (
            <path
              key={idx}
              d={pr[1]}
              fill="none"
              stroke={toneColor(pr[2])}
              strokeWidth={pr[3] ?? 1.4}
              strokeDasharray={pr[4]}
              strokeLinecap="square"
              strokeLinejoin="miter"
            />
          );
        }
        if (pr[0] === 'f') {
          return (
            <path
              key={idx}
              d={pr[1]}
              fill={toneColor(pr[2])}
              fillOpacity={pr[3] ?? 1}
              stroke="none"
            />
          );
        }
        return (
          <rect
            key={idx}
            x={pr[1]}
            y={pr[2]}
            width={pr[3]}
            height={pr[4]}
            rx="0"
            fill={pr[5] ? toneColor(pr[5]) : 'none'}
            stroke={pr[6] ? toneColor(pr[6]) : 'none'}
            strokeWidth={pr[6] ? (pr[7] ?? 1.3) : 0}
            strokeLinejoin="miter"
          />
        );
      })}
    </svg>
  );
};
