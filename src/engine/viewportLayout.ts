import { UiLayoutMode } from './locomotion';

export interface WorkspaceLayoutInput {
  viewportWidth: number;
  viewportHeight: number;
  uiLayoutMode: UiLayoutMode;
  wantLeftDock: boolean;
  leftExpanded: boolean;
  customLeftWidthPx?: number;
  rightTabOpen: boolean;
  wantBottomDock: boolean;
}

export type ResponsiveLayoutReason =
  | 'desktop-ok'
  | 'narrow-width'
  | 'short-height'
  | 'cramped-stage';

export interface WorkspaceLayoutPlan {
  isMobileMode: boolean;
  isLandscape: boolean;
  /** True when in Mobile Mode and landscape (vw > vh): right pane holds full-height 3D stage, left pane unifies all controls */
  isMobileLandscape: boolean;
  /** Width of the unified left control pane in mobile landscape mode (0 otherwise) */
  mobileLeftPaneWidthPx: number;
  mobileReason: ResponsiveLayoutReason;
  /** Float right inspector over right edge in desktop mode when docking it would shrink the 1:1 square stage */
  overlayInspector: boolean;
  /** Auto-compact left palette to icon rail when expanded width would shrink the 1:1 square stage */
  collapseLeftDockToCompact: boolean;
  /** Estimated 1:1 square planet viewport side length (CSS px) */
  estimatedSquareStagePx: number;
  /** Target minimum square side threshold used to decide responsive collapse */
  minHealthySquarePx: number;
}

// Chrome measurements aligned with Tailwind layout classes in GameHud / LeftToolPalette / RightInspectorDock / MobileWorkspaceShell
export const LEFT_PALETTE_MIN_W = 44;
export const LEFT_PALETTE_DEFAULT_W = 104;
export const LEFT_PALETTE_MAX_W = 360;
export const MOBILE_LEFT_PANE_MIN_W = 148;
export const MOBILE_LEFT_PANE_DEFAULT_MAX_W = 236;
export const MOBILE_LEFT_PANE_MAX_W = 520;

const DESKTOP_TOP_AND_CONTEXT_H = 104;
const DESKTOP_BOTTOM_OPEN_H = 112;
const DESKTOP_BOTTOM_COLLAPSED_H = 28;
const LEFT_RAIL_W = LEFT_PALETTE_MIN_W;
const RIGHT_RAIL_W = 44;
const RIGHT_PANEL_W = 396;
const MOBILE_CHROME_H = 80; // 36px compact top bar + 44px compact bottom dock (portrait mobile only)

export function clampLeftPaletteWidth(
  widthPx: number | undefined,
  viewportWidth = 1440,
): number {
  const maxByViewport = Math.max(
    LEFT_PALETTE_DEFAULT_W,
    Math.min(LEFT_PALETTE_MAX_W, Math.floor(viewportWidth * 0.36)),
  );
  if (typeof widthPx !== 'number' || !Number.isFinite(widthPx)) {
    return LEFT_PALETTE_DEFAULT_W;
  }
  return Math.round(Math.min(maxByViewport, Math.max(LEFT_PALETTE_MIN_W, widthPx)));
}

export function clampMobileLeftPaneWidth(
  widthPx: number | undefined,
  viewportWidth: number,
): number {
  const maxByViewport = Math.max(
    MOBILE_LEFT_PANE_MIN_W,
    Math.min(MOBILE_LEFT_PANE_MAX_W, viewportWidth - 200),
  );
  if (typeof widthPx !== 'number' || !Number.isFinite(widthPx)) {
    return Math.min(MOBILE_LEFT_PANE_DEFAULT_MAX_W, maxByViewport);
  }
  return Math.round(Math.min(maxByViewport, Math.max(MOBILE_LEFT_PANE_MIN_W, widthPx)));
}

/**
 * Computes fixed-cell integer column count fitting inside a resizable toolbar width so
 * buttons never stretch horizontally when extra space is available and instead pack more per row.
 */
export function computeCompactAutoCols(
  containerWidthPx: number,
  cellWidthPx = 28,
  gapPx = 3,
  paddingPx = 6,
): number {
  const safeCell = Math.max(16, cellWidthPx);
  const safeGap = Math.max(0, gapPx);
  const innerW = Math.max(safeCell, containerWidthPx - paddingPx * 2);
  return Math.max(1, Math.floor((innerW + safeGap) / (safeCell + safeGap)));
}

/**
 * Computes exact 1:1 square pixel side length fitting inside an available stage box.
 * Always prioritizes a true square (width === height) centered or docked in the stage container.
 */
export function computeSquareStageSize(
  availWidth: number,
  availHeight: number,
  minSide = 96,
): number {
  if (!Number.isFinite(availWidth) || !Number.isFinite(availHeight)) return 0;
  if (availWidth <= 0 || availHeight <= 0) return 0;
  const rawMin = Math.floor(Math.min(availWidth, availHeight));
  if (rawMin <= 0) return 0;
  if (rawMin >= minSide) return rawMin;
  return Math.max(1, rawMin);
}

/**
 * In mobile landscape (`vw > vh`), places all controls in a compact left pane by default
 * (never bloating to fill spare width even when space is abundant) and lets users drag-resize it.
 */
function computeMobileStageMetrics(vw: number, vh: number): {
  isLandscape: boolean;
  isMobileLandscape: boolean;
  mobileLeftPaneWidthPx: number;
  estimatedSquareStagePx: number;
} {
  const isLandscape = vw > vh;
  if (!isLandscape) {
    return {
      isLandscape: false,
      isMobileLandscape: false,
      mobileLeftPaneWidthPx: 0,
      estimatedSquareStagePx: computeSquareStageSize(vw, Math.max(120, vh - MOBILE_CHROME_H)),
    };
  }

  const spareLeftW = Math.max(168, vw - vh);
  const compactTarget = Math.min(
    MOBILE_LEFT_PANE_DEFAULT_MAX_W,
    Math.max(176, Math.round(vw * 0.25)),
  );
  const mobileLeftPaneWidthPx = Math.min(compactTarget, Math.max(176, spareLeftW));

  const rightStageW = Math.max(120, vw - mobileLeftPaneWidthPx);
  return {
    isLandscape: true,
    isMobileLandscape: true,
    mobileLeftPaneWidthPx,
    estimatedSquareStagePx: computeSquareStageSize(rightStageW, vh),
  };
}

/**
 * Pure responsive layout solver:
 * - Keeps left toolbar ultra-compact by default even when ample horizontal space exists.
 * - Prioritizes keeping a large, unobstructed 1:1 square planet viewport over keeping desktop panels expanded.
 * - Automatically transitions into Mobile Mode (with full-feature secondary menus/sheets) when space is tight.
 * - On medium desktop widths, prefers compacting left palette or floating inspector panels before crushing the square viewport.
 */
export function computeResponsiveWorkspaceLayout(
  input: WorkspaceLayoutInput,
): WorkspaceLayoutPlan {
  const vw = Math.max(0, Math.round(input.viewportWidth));
  const vh = Math.max(0, Math.round(input.viewportHeight));

  if (vw === 0 || vh === 0) {
    return {
      isMobileMode: false,
      isLandscape: false,
      isMobileLandscape: false,
      mobileLeftPaneWidthPx: 0,
      mobileReason: 'desktop-ok',
      overlayInspector: false,
      collapseLeftDockToCompact: false,
      estimatedSquareStagePx: 0,
      minHealthySquarePx: 0,
    };
  }

  const isLandscape = vw > vh;
  const minHealthySquarePx = Math.min(440, Math.round(Math.min(vw, vh) * 0.54));

  // Hard thresholds for phones, tablets, split panes, and short landscape windows
  if (vw < 960) {
    const mobile = computeMobileStageMetrics(vw, vh);
    return {
      isMobileMode: true,
      ...mobile,
      mobileReason: 'narrow-width',
      overlayInspector: true,
      collapseLeftDockToCompact: true,
      minHealthySquarePx,
    };
  }

  if (vh < 580) {
    const mobile = computeMobileStageMetrics(vw, vh);
    return {
      isMobileMode: true,
      ...mobile,
      mobileReason: 'short-height',
      overlayInspector: true,
      collapseLeftDockToCompact: true,
      minHealthySquarePx,
    };
  }

  // Evaluate Spore HUD space: Spore corner pods need generous horizontal + vertical span (~1100x680)
  if (input.uiLayoutMode === 'spore' && (vw < 1100 || vh < 680)) {
    const mobile = computeMobileStageMetrics(vw, vh);
    return {
      isMobileMode: true,
      ...mobile,
      mobileReason: vw < 1100 ? 'narrow-width' : 'short-height',
      overlayInspector: true,
      collapseLeftDockToCompact: true,
      minHealthySquarePx,
    };
  }

  // Desktop Workstation checks: determine if side panels crush the 1:1 square viewport
  const bottomH = input.wantBottomDock ? DESKTOP_BOTTOM_OPEN_H : DESKTOP_BOTTOM_COLLAPSED_H;
  const stageH = Math.max(120, vh - DESKTOP_TOP_AND_CONTEXT_H - bottomH);

  const desiredLeftW = clampLeftPaletteWidth(input.customLeftWidthPx, vw);
  const leftExpandedW = input.wantLeftDock ? desiredLeftW : 0;
  const leftCompactW = input.wantLeftDock ? LEFT_RAIL_W : 0;
  const rightClosedW = RIGHT_RAIL_W;
  const rightOpenW = RIGHT_RAIL_W + RIGHT_PANEL_W;

  // Best-case desktop stage with compact rail + overlaid inspector
  const maxDesktopStageW = Math.max(120, vw - leftCompactW - rightClosedW);
  const maxDesktopSquare = computeSquareStageSize(maxDesktopStageW, stageH);
  const mobile = computeMobileStageMetrics(vw, vh);

  // If even compact desktop chrome leaves the square viewport notably smaller than mobile mode or cramped:
  if (
    maxDesktopSquare < minHealthySquarePx &&
    mobile.estimatedSquareStagePx > maxDesktopSquare + 28
  ) {
    return {
      isMobileMode: true,
      ...mobile,
      mobileReason: 'cramped-stage',
      overlayInspector: true,
      collapseLeftDockToCompact: true,
      minHealthySquarePx,
    };
  }

  // Desktop mode: check whether left expanded dock or right inspector dock steals square area
  const stageWExpandedNoRight = Math.max(120, vw - leftExpandedW - rightClosedW);
  const squareWithExpandedLeft = computeSquareStageSize(stageWExpandedNoRight, stageH);
  const collapseLeftDockToCompact =
    input.wantLeftDock &&
    input.leftExpanded &&
    maxDesktopSquare - squareWithExpandedLeft > 36;

  const chosenLeftW = !input.wantLeftDock
    ? 0
    : input.leftExpanded && !collapseLeftDockToCompact
      ? desiredLeftW
      : LEFT_RAIL_W;

  const stageWWithDockedRight = Math.max(120, vw - chosenLeftW - rightOpenW);
  const stageWWithoutDockedRight = Math.max(120, vw - chosenLeftW - rightClosedW);
  const squareWithDockedRight = computeSquareStageSize(stageWWithDockedRight, stageH);
  const squareWithoutDockedRight = computeSquareStageSize(stageWWithoutDockedRight, stageH);

  // Float inspector over right edge if docking it would reduce the 1:1 square viewport by > 24px
  const overlayInspector =
    input.rightTabOpen &&
    squareWithoutDockedRight - squareWithDockedRight > 24;

  const finalSquare = overlayInspector ? squareWithoutDockedRight : squareWithDockedRight;

  return {
    isMobileMode: false,
    isLandscape,
    isMobileLandscape: false,
    mobileLeftPaneWidthPx: 0,
    mobileReason: 'desktop-ok',
    overlayInspector,
    collapseLeftDockToCompact,
    estimatedSquareStagePx: finalSquare,
    minHealthySquarePx,
  };
}
