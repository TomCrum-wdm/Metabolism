export type MaximizableAreaKind =
  | 'menubar'
  | 'toolbar'
  | 'bottombar'
  | 'inspector'
  | 'viewport'
  | 'panel';

export interface MaximizableAreaRule {
  selector: string;
  id: string;
  label: string;
  kind: MaximizableAreaKind;
}

export interface MaximizableAreaMeta {
  id: string;
  testId?: string;
  label: string;
  kind: MaximizableAreaKind;
}

export interface ResolvedMaximizableArea {
  element: HTMLElement;
  meta: MaximizableAreaMeta;
}

/**
 * Matches Blender's area maximize/restore shortcut: Ctrl + Space (no Alt/Shift/Meta).
 */
export function isCtrlSpaceAreaShortcut(e: {
  code?: string;
  key?: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
  isComposing?: boolean;
}): boolean {
  if (e.isComposing) return false;
  if (!e.ctrlKey || e.altKey || e.shiftKey || e.metaKey) return false;
  return e.code === 'Space' || e.key === ' ';
}

/**
 * Ordered priority list of maximizable workspace modules across all layout modes.
 * Covers menu bars, context bars, left toolbars, right inspector panes/rails,
 * bottom benches/timelines, drawers, and the 3D viewport stage.
 */
export const MAXIMIZABLE_AREA_RULES: ReadonlyArray<MaximizableAreaRule> = [
  // Top menu bars & context strips
  { selector: '[data-testid="cad-top-bar"]', id: 'cad-top-bar', label: '顶部菜单栏', kind: 'menubar' },
  { selector: '[data-testid="studio-top-menubar"]', id: 'studio-top-menubar', label: '工作台菜单栏', kind: 'menubar' },
  { selector: '[data-testid="cosmos-command-header"]', id: 'cosmos-command-header', label: '宇宙命令栏', kind: 'menubar' },
  { selector: '[data-testid="observatory-top-bar"]', id: 'observatory-top-bar', label: '天文台顶栏', kind: 'menubar' },
  { selector: '[data-testid="mobile-compact-top-bar"]', id: 'mobile-compact-top-bar', label: '顶部工具栏', kind: 'menubar' },
  { selector: '[data-testid="viewport-context-header"]', id: 'viewport-context-header', label: '视口上下文栏', kind: 'menubar' },
  { selector: '[data-testid="studio-viewport-subheader"]', id: 'studio-viewport-subheader', label: '视口子菜单栏', kind: 'menubar' },

  // Left tool palettes & rails
  { selector: '[data-testid="left-tool-palette"]', id: 'left-tool-palette', label: '左侧工具栏', kind: 'toolbar' },
  { selector: '[data-testid="studio-left-tool-rail"]', id: 'studio-left-tool-rail', label: '工作台左侧工具栏', kind: 'toolbar' },
  { selector: '[data-testid="observatory-left-rail"]', id: 'observatory-left-rail', label: '天文台左侧工具栏', kind: 'toolbar' },
  { selector: '[data-testid="cosmos-left-toolbar"]', id: 'cosmos-left-toolbar', label: '宇宙左侧工具栏', kind: 'toolbar' },

  // Right inspector sub-areas (activity rail, legend dock, inspector pane, drawer, full dock)
  { selector: '[data-testid="right-activity-rail"]', id: 'right-activity-rail', label: '右侧活动栏', kind: 'toolbar' },
  { selector: '[data-testid="right-legend-dock"]', id: 'right-legend-dock', label: '色标图例栏', kind: 'toolbar' },
  { selector: '[data-testid="right-inspector-pane"]', id: 'right-inspector-pane', label: '右侧检视面板', kind: 'inspector' },
  { selector: '[data-testid="right-inspector-dock"]', id: 'right-inspector-dock', label: '右侧检视区', kind: 'inspector' },
  { selector: '[data-testid="studio-right-dock"]', id: 'studio-right-dock', label: '工作台右侧栏', kind: 'inspector' },
  { selector: '[data-testid="observatory-right-drawer"]', id: 'observatory-right-drawer', label: '天文台右侧抽屉', kind: 'inspector' },
  { selector: '[data-testid="cosmos-legacy-settings-drawer"]', id: 'cosmos-legacy-settings-drawer', label: '高级设置抽屉', kind: 'panel' },

  // Bottom benches, timelines & verniers
  { selector: '[data-testid="bottom-parameter-bench"]', id: 'bottom-parameter-bench', label: '底部参数栏', kind: 'bottombar' },
  { selector: '[data-testid="cad-bottom-dock"]', id: 'cad-bottom-dock', label: '底部材质参数栏', kind: 'bottombar' },
  { selector: '[data-testid="studio-bottom-timeline"]', id: 'studio-bottom-timeline', label: '底部时间轴栏', kind: 'bottombar' },
  { selector: '[data-testid="observatory-bottom-vernier"]', id: 'observatory-bottom-vernier', label: '底部游标栏', kind: 'bottombar' },
  { selector: '[data-testid="mobile-compact-bottom-dock"]', id: 'mobile-compact-bottom-dock', label: '底部工具栏', kind: 'bottombar' },

  // Center 3D viewport
  { selector: '[data-testid="planet-stage-wrapper"]', id: 'planet-stage-wrapper', label: '3D 视口', kind: 'viewport' },

  // Explicit opt-in attribute for custom/floating panels
  { selector: '[data-area-maximizable="true"]', id: 'custom-module', label: '当前模块', kind: 'panel' },
];

export function shouldIgnoreAreaMaximizeTarget(target: Element | null): boolean {
  if (!target) return false;
  if (target.closest('[data-area-max-chrome="true"]')) return true;
  if (target.closest('[data-testid="radial-marking-menu"]')) return true;
  if (target.closest('[data-testid="radial-hex-loupe"]')) return true;
  return false;
}

function inferLabelForGenericElement(el: HTMLElement): { label: string; kind: MaximizableAreaKind } {
  const explicitLabel = el.getAttribute('data-area-label') || el.getAttribute('aria-label');
  const tag = el.tagName.toLowerCase();
  if (tag === 'header') return { label: explicitLabel || '顶部菜单栏', kind: 'menubar' };
  if (tag === 'footer') return { label: explicitLabel || '底部功能栏', kind: 'bottombar' };
  if (tag === 'aside') return { label: explicitLabel || '侧边工具栏', kind: 'toolbar' };
  if (tag === 'nav') return { label: explicitLabel || '导航栏', kind: 'toolbar' };
  return { label: explicitLabel || '当前模块', kind: 'panel' };
}

/**
 * Pure matching helper that takes an element and returns its matched rule metadata
 * without touching layout or global document state.
 */
export function matchMaximizableAreaFromElement(
  startEl: Element | null,
): ResolvedMaximizableArea | null {
  if (!startEl || shouldIgnoreAreaMaximizeTarget(startEl)) return null;

  for (const rule of MAXIMIZABLE_AREA_RULES) {
    const matched = startEl.closest(rule.selector);
    if (matched instanceof HTMLElement) {
      const explicitLabel = matched.getAttribute('data-area-label');
      const testId = matched.getAttribute('data-testid') || undefined;
      return {
        element: matched,
        meta: {
          id: rule.id === 'custom-module' ? testId || rule.id : rule.id,
          testId,
          label: explicitLabel || rule.label,
          kind: rule.kind,
        },
      };
    }
  }

  // Fallback for semantic landmarks (header / aside / nav / footer / dialog)
  const generic = startEl.closest('header, aside, nav, footer, [role="dialog"]');
  if (generic instanceof HTMLElement && generic.tagName.toLowerCase() !== 'main') {
    const inferred = inferLabelForGenericElement(generic);
    const testId = generic.getAttribute('data-testid') || undefined;
    return {
      element: generic,
      meta: {
        id: testId || generic.tagName.toLowerCase(),
        testId,
        label: inferred.label,
        kind: inferred.kind,
      },
    };
  }

  return null;
}

/**
 * Resolves the maximizable module currently under the pointer (falling back to
 * event target, focused element, or the main 3D viewport stage).
 */
export function resolveAreaUnderPointer(options: {
  pointerX: number | null;
  pointerY: number | null;
  eventTarget: EventTarget | null;
  doc: Document;
}): ResolvedMaximizableArea | null {
  const { pointerX, pointerY, eventTarget, doc } = options;

  const candidates: (Element | null)[] = [];
  if (
    pointerX !== null &&
    pointerY !== null &&
    typeof doc.elementFromPoint === 'function'
  ) {
    const atPoint = doc.elementFromPoint(pointerX, pointerY);
    if (atPoint) candidates.push(atPoint);
  }
  if (eventTarget instanceof Element) {
    candidates.push(eventTarget);
  }
  if (doc.activeElement instanceof Element && doc.activeElement !== doc.body) {
    candidates.push(doc.activeElement);
  }

  for (const cand of candidates) {
    const resolved = matchMaximizableAreaFromElement(cand);
    if (resolved) return resolved;
  }

  // Default to the 3D viewport stage when cursor is over empty space
  const stage = doc.querySelector('[data-testid="planet-stage-wrapper"]');
  if (stage instanceof HTMLElement) {
    return {
      element: stage,
      meta: {
        id: 'planet-stage-wrapper',
        testId: 'planet-stage-wrapper',
        label: '3D 视口',
        kind: 'viewport',
      },
    };
  }

  return null;
}

/**
 * Marks/unmarks the maximized element and its ancestor chain so CSS fixed positioning
 * is never trapped by ancestor overflow/transform/filter/z-index stacking contexts.
 */
export function clearAreaMaximizeAttributes(doc: Document): void {
  delete doc.documentElement.dataset.tsAreaMaxActive;
  delete doc.documentElement.dataset.tsAreaMaxKind;
  doc.querySelectorAll('[data-area-maximized]').forEach((el) => {
    el.removeAttribute('data-area-maximized');
    el.removeAttribute('data-area-max-kind');
  });
  doc.querySelectorAll('[data-area-max-ancestor]').forEach((el) => {
    el.removeAttribute('data-area-max-ancestor');
  });
}

export function applyAreaMaximizeAttributes(
  doc: Document,
  target: HTMLElement,
  meta: MaximizableAreaMeta,
): void {
  clearAreaMaximizeAttributes(doc);

  doc.documentElement.dataset.tsAreaMaxActive = 'true';
  doc.documentElement.dataset.tsAreaMaxKind = meta.kind;
  target.setAttribute('data-area-maximized', 'true');
  target.setAttribute('data-area-max-kind', meta.kind);

  let cur: HTMLElement | null = target.parentElement;
  while (cur && cur !== doc.body && cur !== doc.documentElement) {
    cur.setAttribute('data-area-max-ancestor', 'true');
    cur = cur.parentElement;
  }
}
