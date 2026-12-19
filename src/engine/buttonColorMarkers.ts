import type { CSSProperties } from 'react';
import { POINTER_CATEGORY_TAG_MAP, PointerPresetDef } from './pointerSystem';
import { getToolCategoryTags, PlanetToolDef, TOOL_CATEGORY_TAG_MAP } from './toolRegistry';

export type ButtonSemanticType =
  | 'destroy'
  | 'create'
  | 'play'
  | 'cosmos_scale'
  | 'planet_scale'
  | 'probe'
  | 'camera'
  | 'sim'
  | 'render'
  | 'material'
  | 'layout'
  | 'pointer'
  | 'history'
  | 'danger'
  | 'companion'
  | 'system';

export interface ButtonTypeColorSpec {
  readonly id: ButtonSemanticType;
  readonly label: string;
  readonly colorHex: string;
}

export const BUTTON_TYPE_COLORS: Record<ButtonSemanticType, ButtonTypeColorSpec> = {
  destroy: { id: 'destroy', label: '破坏爆破', colorHex: '#F43F5E' },
  create: { id: 'create', label: '创生增材', colorHex: '#10B981' },
  play: { id: 'play', label: '物理交互', colorHex: '#F59E0B' },
  cosmos_scale: { id: 'cosmos_scale', label: '星空轨道', colorHex: '#A855F7' },
  planet_scale: { id: 'planet_scale', label: '星球地形', colorHex: '#38BDF8' },
  probe: { id: 'probe', label: '测绘探测', colorHex: '#2DD4BF' },
  camera: { id: 'camera', label: '视角相机', colorHex: '#60A5FA' },
  sim: { id: 'sim', label: '模拟演化', colorHex: '#EAB308' },
  render: { id: 'render', label: '渲染着色', colorHex: '#C084FC' },
  material: { id: 'material', label: '材质流体', colorHex: '#FB923C' },
  layout: { id: 'layout', label: '布局导航', colorHex: '#0EA5E9' },
  pointer: { id: 'pointer', label: '指针调试', colorHex: '#EC4899' },
  history: { id: 'history', label: '历史确认', colorHex: '#22C55E' },
  danger: { id: 'danger', label: '重置删除', colorHex: '#EF4444' },
  companion: { id: 'companion', label: '亲子护眼', colorHex: '#FBBF24' },
  system: { id: 'system', label: '系统配置', colorHex: '#94A3B8' },
};

const DEFAULT_FALLBACK_CONTOUR = '#475569';

export function normalizeButtonMarkerColors(colors: ReadonlyArray<string>): string[] {
  const out: string[] = [];
  for (const raw of colors) {
    const trimmed = typeof raw === 'string' ? raw.trim() : '';
    if (!trimmed) continue;
    const upper = trimmed.toUpperCase();
    if (!out.some((existing) => existing.toUpperCase() === upper)) {
      out.push(trimmed);
    }
    if (out.length >= 6) break;
  }
  return out.length > 0 ? out : [DEFAULT_FALLBACK_CONTOUR];
}

/**
 * Converts 1..N semantic marker colors into a razor-sharp CSS border-image gradient:
 * - 1 color: solid perimeter contour
 * - 2 colors: crisp 135deg split (top+left = c1, right+bottom = c2)
 * - 3+ colors: stepped conic-gradient perimeter sectors with hard stops
 */
export function resolveButtonContourGradient(colors: ReadonlyArray<string>): string {
  const palette = normalizeButtonMarkerColors(colors);
  if (palette.length === 1) {
    return `linear-gradient(0deg, ${palette[0]}, ${palette[0]})`;
  }
  if (palette.length === 2) {
    return `linear-gradient(135deg, ${palette[0]} 0%, ${palette[0]} 50%, ${palette[1]} 50%, ${palette[1]} 100%)`;
  }
  const n = palette.length;
  const stops: string[] = [];
  for (let i = 0; i < n; i++) {
    const startDeg = ((i * 360) / n).toFixed(1).replace(/\.0$/, '');
    const endDeg = (((i + 1) * 360) / n).toFixed(1).replace(/\.0$/, '');
    stops.push(`${palette[i]} ${startDeg}deg ${endDeg}deg`);
  }
  return `conic-gradient(from -45deg, ${stops.join(', ')})`;
}

export function getToolButtonMarkerColors(tool: PlanetToolDef): string[] {
  const tags = getToolCategoryTags(tool);
  const tagColors = tags.map((tid) => TOOL_CATEGORY_TAG_MAP[tid].colorHex);
  return normalizeButtonMarkerColors([tool.attributes.colorHex, ...tagColors]);
}

export function getPointerButtonMarkerColors(preset: PointerPresetDef): string[] {
  const tagColors = preset.tags.map((tid) => POINTER_CATEGORY_TAG_MAP[tid]?.colorHex ?? preset.primaryColor);
  return normalizeButtonMarkerColors([preset.primaryColor, ...tagColors]);
}

export function typesToMarkerColors(types: ReadonlyArray<ButtonSemanticType>): string[] {
  return normalizeButtonMarkerColors(types.map((t) => BUTTON_TYPE_COLORS[t].colorHex));
}

export function buildExplicitButtonMarkerProps(colors: ReadonlyArray<string>): {
  'data-btn-explicit': 'true';
  'data-btn-marker-count': string;
  'data-btn-colors': string;
  style: CSSProperties;
} {
  const palette = normalizeButtonMarkerColors(colors);
  return {
    'data-btn-explicit': 'true',
    'data-btn-marker-count': String(palette.length),
    'data-btn-colors': palette.join(','),
    style: {
      '--btn-contour-bg': resolveButtonContourGradient(palette),
      '--btn-primary-color': palette[0],
    } as CSSProperties,
  };
}

export interface ButtonMetaHint {
  testId?: string;
  radialGroup?: string;
  ariaLabel?: string;
  title?: string;
  text?: string;
}

export function classifyButtonMarkerColors(meta: ButtonMetaHint): string[] {
  const id = (meta.testId ?? '').toLowerCase();
  const group = (meta.radialGroup ?? '').toLowerCase();
  const combined = `${id} ${group} ${meta.ariaLabel ?? ''} ${meta.title ?? ''} ${meta.text ?? ''}`.toLowerCase();
  const picked: ButtonSemanticType[] = [];

  const pushType = (t: ButtonSemanticType) => {
    if (!picked.includes(t)) picked.push(t);
  };

  if (
    id.includes('delete') ||
    id.includes('clear') ||
    id.includes('reset') ||
    id.includes('close') ||
    /删除|重置|清空|退回|移除|destroy|nuke|laser|blast|strike/.test(combined)
  ) {
    pushType(/重置|清空|删除|关闭|取消/.test(combined) ? 'danger' : 'destroy');
  }

  if (
    group === 'render_style' ||
    group === 'overlay' ||
    id.includes('render') ||
    id.includes('blocky') ||
    id.includes('algorithm') ||
    id.includes('visuals') ||
    id.includes('overlay') ||
    /渲染|流体|方块|平滑|线框|棱边|着色|温度场|视觉|网格算法|ssfr|dda/.test(combined)
  ) {
    pushType('render');
  }

  if (
    group === 'camera' ||
    id.includes('camera') ||
    id.includes('orbit') ||
    id.includes('horizon') ||
    id.includes('zoom') ||
    id.includes('triview') ||
    id.includes('add-pane') ||
    id.includes('single-pane') ||
    id.includes('compound') ||
    /相机|视角|环绕|极点|聚焦|平视|视口|三视图|复眼|fov|缩放|拉远|放大/.test(combined)
  ) {
    pushType('camera');
  }

  if (
    id.includes('pointer') ||
    id.includes('debug') ||
    id.includes('pick') ||
    /指针|调试|webgpu|探针|性能/.test(combined)
  ) {
    pushType('pointer');
  }

  if (
    id.includes('gravity') ||
    id.includes('cosmos') ||
    id.includes('galaxy') ||
    /引力|星系|轨道|行星|卫星|恒星|拉格朗日|洛希/.test(combined)
  ) {
    pushType('cosmos_scale');
  }

  if (
    id.includes('survey') ||
    id.includes('map') ||
    id.includes('coord') ||
    id.includes('observatory') ||
    id.includes('borehole') ||
    /测绘|经纬|坐标|地图|剖面|钻孔|产状|观测台|控制点/.test(combined)
  ) {
    pushType('probe');
  }

  if (
    id.includes('sim-pause') ||
    id.includes('epoch') ||
    id.includes('metabolism') ||
    id.includes('atmos') ||
    id.includes('director') ||
    id.includes('timeline') ||
    /物理|冻结|恢复|演化|大气|热力|导演|录制|帧|日照|昼夜/.test(combined)
  ) {
    pushType('sim');
  }

  if (
    id.includes('material') ||
    id.includes('water') ||
    /材质|水体|岩|土|晶|冰|熔岩/.test(combined)
  ) {
    pushType('material');
  }

  if (
    id.includes('companion') ||
    id.includes('kid') ||
    /陪娃|亲子|护眼|勋章/.test(combined)
  ) {
    pushType('companion');
  }

  if (
    id.includes('undo') ||
    id.includes('redo') ||
    id.includes('save') ||
    /撤销|重做|保存|确定|应用|生成/.test(combined)
  ) {
    pushType('history');
  }

  if (
    id.includes('ui-layout') ||
    id.includes('studio') ||
    id.includes('rail') ||
    id.includes('sheet') ||
    id.includes('menu') ||
    id.includes('tab') ||
    id.includes('qf-') ||
    id.includes('layout-tab') ||
    id.includes('toggle') ||
    /工作台|融合工坊|spore|菜单|布局|面板|工具栏|展开|折叠|收起|分页|上页|下页|标签/.test(combined)
  ) {
    pushType('layout');
  }

  if (
    id.includes('seed') ||
    id.includes('system') ||
    id.includes('share') ||
    id.includes('fullscreen') ||
    id.includes('touch') ||
    /系统|设置|种子|存档|全屏|分享|触屏|静音|音量|帮助/.test(combined)
  ) {
    pushType('system');
  }

  if (picked.length === 0) {
    pushType('layout');
  }

  return typesToMarkerColors(picked.slice(0, 4));
}

function resolveButtonHasTextLabel(btn: HTMLButtonElement): boolean {
  if (typeof document === 'undefined' || typeof document.createTreeWalker !== 'function') {
    return (btn.textContent ?? '').trim().length > 0;
  }
  const walker = document.createTreeWalker(btn, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    const txt = node.nodeValue?.trim();
    if (txt) {
      const parent = node.parentElement;
      if (!parent || !parent.closest('[data-btn-badge="true"]')) {
        return true;
      }
    }
    node = walker.nextNode();
  }
  return false;
}

export function applyButtonColorMarkersToElement(btn: HTMLButtonElement): void {
  if (btn.dataset.btnRaw === 'true') return;

  const hasText = resolveButtonHasTextLabel(btn) ? 'true' : 'false';
  if (btn.dataset.btnHasText !== hasText) {
    btn.dataset.btnHasText = hasText;
  }
  const hasBlock = btn.querySelector('div, p, h1, h2, h3, h4, ul, ol') ? 'true' : 'false';
  if (btn.dataset.btnHasBlock !== hasBlock) {
    btn.dataset.btnHasBlock = hasBlock;
  }

  const explicitRaw = btn.dataset.btnColors;
  if (btn.dataset.btnExplicit === 'true' && explicitRaw) {
    const palette = normalizeButtonMarkerColors(explicitRaw.split(','));
    const gradient = resolveButtonContourGradient(palette);
    if (btn.style.getPropertyValue('--btn-contour-bg') !== gradient) {
      btn.style.setProperty('--btn-contour-bg', gradient);
    }
    if (btn.style.getPropertyValue('--btn-primary-color') !== palette[0]) {
      btn.style.setProperty('--btn-primary-color', palette[0]);
    }
    return;
  }

  const colors = classifyButtonMarkerColors({
    testId: btn.dataset.testid,
    radialGroup: btn.dataset.radialGroup,
    ariaLabel: btn.getAttribute('aria-label') ?? undefined,
    title: btn.getAttribute('title') ?? undefined,
    text: btn.textContent ?? undefined,
  });
  const sig = colors.join(',');
  if (
    btn.dataset.btnAutoSig === sig &&
    btn.style.getPropertyValue('--btn-contour-bg') &&
    btn.style.getPropertyValue('--btn-primary-color')
  ) {
    return;
  }
  btn.dataset.btnAutoSig = sig;
  btn.dataset.btnMarkerCount = String(colors.length);
  btn.style.setProperty('--btn-contour-bg', resolveButtonContourGradient(colors));
  btn.style.setProperty('--btn-primary-color', colors[0]);
}

export function installGlobalButtonMarkerObserver(rootEl: HTMLElement): () => void {
  if (typeof window === 'undefined' || typeof MutationObserver === 'undefined') {
    return () => {};
  }

  const scanRoot = () => {
    const buttons = rootEl.querySelectorAll<HTMLButtonElement>('button');
    for (let i = 0; i < buttons.length; i++) {
      applyButtonColorMarkersToElement(buttons[i]);
    }
  };

  scanRoot();

  let rafId = 0;
  const scheduleScan = () => {
    if (rafId !== 0) return;
    rafId = window.requestAnimationFrame(() => {
      rafId = 0;
      scanRoot();
    });
  };

  const observer = new MutationObserver((mutations) => {
    let relevant = false;
    for (let i = 0; i < mutations.length; i++) {
      const m = mutations[i];
      if (m.type === 'childList' || m.type === 'characterData') {
        relevant = true;
        break;
      } else if (m.type === 'attributes') {
        if (
          m.target instanceof HTMLButtonElement &&
          (m.attributeName === 'data-btn-colors' ||
            m.attributeName === 'data-testid' ||
            m.attributeName === 'aria-label' ||
            m.attributeName === 'title')
        ) {
          applyButtonColorMarkersToElement(m.target);
        }
      }
    }
    if (relevant) scheduleScan();
  });

  observer.observe(rootEl, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['data-btn-colors', 'data-testid', 'aria-label', 'title'],
  });

  return () => {
    observer.disconnect();
    if (rafId !== 0) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };
}
