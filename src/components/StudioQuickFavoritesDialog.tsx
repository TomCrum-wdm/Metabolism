import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Keyboard,
  Pin,
  Plus,
  RotateCcw,
  Search,
  Settings2,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { PlanetToolDef } from '../engine/toolRegistry';
import {
  getStudioCommandMeta,
  searchStudioCommands,
  STUDIO_COMMAND_CATEGORIES,
  StudioCommandCategory,
} from '../engine/studioWorkspace';

interface StudioQuickFavoritesPopupProps {
  open: boolean;
  quickFavoriteIds: ReadonlyArray<string>;
  customTools: ReadonlyArray<PlanetToolDef>;
  onExecuteCommand: (cmdId: string) => void;
  onRemoveFavorite: (cmdId: string) => void;
  onMoveFavorite: (cmdId: string, dir: -1 | 1) => void;
  onOpenManager: () => void;
  onClose: () => void;
}

export const StudioQuickFavoritesPopup: React.FC<StudioQuickFavoritesPopupProps> = ({
  open,
  quickFavoriteIds,
  customTools,
  onExecuteCommand,
  onRemoveFavorite,
  onMoveFavorite,
  onOpenManager,
  onClose,
}) => {
  const [filterText, setFilterText] = useState('');
  const [reorderMode, setReorderMode] = useState(false);

  const customToolNames = useMemo(() => {
    const map: Record<string, string> = {};
    for (const t of customTools) map[t.id] = t.name;
    return map;
  }, [customTools]);

  const resolvedFavorites = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return quickFavoriteIds
      .map((id) => getStudioCommandMeta(id, customToolNames))
      .filter((item): item is NonNullable<typeof item> => Boolean(item))
      .filter(
        (item) =>
          !q ||
          item.label.toLowerCase().includes(q) ||
          item.shortLabel.toLowerCase().includes(q) ||
          (item.shortcut?.toLowerCase().includes(q) ?? false),
      );
  }, [customToolNames, filterText, quickFavoriteIds]);

  if (!open) return null;

  return (
    <div
      data-testid="studio-quick-favorites-backdrop"
      data-ui-viewport-shield="true"
      onClick={onClose}
      onContextMenu={(e) => e.preventDefault()}
      className="fixed inset-0 z-[58] bg-black/45 backdrop-blur-[1px] flex items-center justify-center p-4"
    >
      <div
        data-testid="studio-quick-favorites-popup"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-sm border border-amber-400/50 bg-[#0b101b] text-slate-100 shadow-2xl overflow-hidden"
      >
        <div className="px-3.5 py-2.5 border-b border-slate-800 bg-[#101727] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Star className="w-4 h-4 text-amber-400 fill-amber-400/20 shrink-0" />
            <h3 className="font-display text-sm font-semibold text-white whitespace-nowrap truncate">
              快速操作菜单
            </h3>
            <span className="font-mono-tabular text-[11px] text-slate-400 whitespace-nowrap">
              [Q] · {quickFavoriteIds.length} 项
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="studio-qf-toggle-reorder"
              onClick={() => setReorderMode((v) => !v)}
              className={`h-7 px-2.5 rounded-xs border text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                reorderMode
                  ? 'border-sky-400 bg-sky-950/75 text-sky-100'
                  : 'border-slate-700 bg-[#080c15] text-slate-300 hover:text-white'
              }`}
            >
              <Settings2 className="w-3 h-3 shrink-0" />
              <span>{reorderMode ? '完成排序' : '排序/删减'}</span>
            </button>
            <button
              type="button"
              data-testid="studio-qf-open-manager-btn"
              onClick={() => {
                onClose();
                onOpenManager();
              }}
              className="h-7 px-2.5 rounded-xs border border-amber-400/70 bg-amber-950/60 hover:bg-amber-900/70 text-[11px] font-medium text-amber-100 flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>手动添加功能</span>
            </button>
            <button
              type="button"
              aria-label="关闭快速操作菜单"
              onClick={onClose}
              className="w-7 h-7 rounded-xs border border-slate-700 bg-[#080c15] text-slate-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="px-3.5 py-2 border-b border-slate-800/80 bg-[#090e18]">
          <div className="relative flex items-center">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 pointer-events-none" />
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="搜索已收藏命令或快捷键..."
              className="w-full h-8 pl-8 pr-3 rounded-xs border border-slate-800 bg-[#060911] text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
            />
          </div>
        </div>

        <div className="p-3 max-h-[54vh] overflow-y-auto">
          {resolvedFavorites.length === 0 ? (
            <div className="py-8 text-center space-y-2.5">
              <p className="text-xs text-slate-400">
                {quickFavoriteIds.length === 0
                  ? '快速操作菜单暂无命令，可手动添加常用建模、渲染或地质功能。'
                  : '未找到匹配的已收藏操作。'}
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenManager();
                }}
                className="h-8 px-3 rounded-xs border border-amber-400/70 bg-amber-950/60 text-xs text-amber-100 hover:bg-amber-900/75 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>从全部功能库添加</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {resolvedFavorites.map((cmd, idx) => (
                <div
                  key={cmd.id}
                  className="group flex items-center gap-1 rounded-xs border border-slate-800 bg-[#0e1423] hover:border-slate-600 transition-colors"
                >
                  <button
                    type="button"
                    data-testid={`studio-qf-exec-${cmd.id}`}
                    onClick={() => {
                      onExecuteCommand(cmd.id);
                      onClose();
                    }}
                    className="flex-1 min-w-0 px-2.5 py-2 flex items-center justify-between gap-2 text-left cursor-pointer"
                    title={cmd.desc}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-1.5 h-4 rounded-[1px] shrink-0"
                        style={{ backgroundColor: cmd.accentHex }}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-medium text-slate-100 truncate">
                        {cmd.label}
                      </span>
                    </span>
                    {cmd.shortcut && (
                      <span className="font-mono-tabular text-[10px] text-slate-400 shrink-0">
                        {cmd.shortcut}
                      </span>
                    )}
                  </button>
                  {reorderMode && (
                    <div className="flex items-center gap-0.5 pr-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => onMoveFavorite(cmd.id, -1)}
                        aria-label="上移"
                        className="w-6 h-6 rounded-xs border border-slate-700 bg-[#080c15] text-slate-300 hover:text-white disabled:opacity-30 flex items-center justify-center cursor-pointer"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === resolvedFavorites.length - 1}
                        onClick={() => onMoveFavorite(cmd.id, 1)}
                        aria-label="下移"
                        className="w-6 h-6 rounded-xs border border-slate-700 bg-[#080c15] text-slate-300 hover:text-white disabled:opacity-30 flex items-center justify-center cursor-pointer"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveFavorite(cmd.id)}
                        aria-label="移除"
                        className="w-6 h-6 rounded-xs border border-rose-500/40 bg-rose-950/40 text-rose-300 hover:text-white flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="px-3.5 py-2 border-t border-slate-800 bg-[#080c15] flex items-center justify-between text-[11px] text-slate-400">
          <span>提示：在顶部各菜单项右侧点击 ★ 也可随时加入或移出此菜单</span>
          <span className="font-mono-tabular text-amber-300 whitespace-nowrap">按 Q 键快速呼出</span>
        </div>
      </div>
    </div>
  );
};

interface StudioQuickFavoritesManagerModalProps {
  open: boolean;
  quickFavoriteIds: ReadonlyArray<string>;
  qatIds: ReadonlyArray<string>;
  customTools: ReadonlyArray<PlanetToolDef>;
  onToggleFavorite: (cmdId: string) => void;
  onMoveFavorite: (cmdId: string, dir: -1 | 1) => void;
  onToggleQat: (cmdId: string) => void;
  onMoveQat: (cmdId: string, dir: -1 | 1) => void;
  onResetDefaults: (target: 'quick' | 'qat') => void;
  onExecuteCommand: (cmdId: string) => void;
  onClose: () => void;
}

export const StudioQuickFavoritesManagerModal: React.FC<StudioQuickFavoritesManagerModalProps> = ({
  open,
  quickFavoriteIds,
  qatIds,
  customTools,
  onToggleFavorite,
  onMoveFavorite,
  onToggleQat,
  onMoveQat,
  onResetDefaults,
  onExecuteCommand,
  onClose,
}) => {
  const [targetBar, setTargetBar] = useState<'quick' | 'qat'>('quick');
  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState<StudioCommandCategory | 'all'>('all');

  const customToolNames = useMemo(() => {
    const map: Record<string, string> = {};
    for (const t of customTools) map[t.id] = t.name;
    return map;
  }, [customTools]);

  const filteredCatalog = useMemo(
    () =>
      searchStudioCommands(
        searchQuery,
        category,
        customTools.map((t) => ({ id: t.id, name: t.name })),
      ),
    [category, customTools, searchQuery],
  );

  const activeIds = targetBar === 'quick' ? quickFavoriteIds : qatIds;
  const activeItems = useMemo(
    () =>
      activeIds
        .map((id) => getStudioCommandMeta(id, customToolNames))
        .filter((x): x is NonNullable<typeof x> => Boolean(x)),
    [activeIds, customToolNames],
  );

  if (!open) return null;

  return (
    <div
      data-testid="studio-qf-manager-backdrop"
      data-ui-viewport-shield="true"
      onClick={onClose}
      onContextMenu={(e) => e.preventDefault()}
      className="fixed inset-0 z-[60] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        data-testid="studio-qf-manager-modal"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        className="w-full max-w-4xl h-[min(82vh,680px)] rounded-sm border border-slate-700 bg-[#0a0f1a] text-slate-100 shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-slate-800 bg-[#0f1626] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Settings2 className="w-4 h-4 text-amber-400 shrink-0" />
            <h2 className="font-display text-sm font-semibold text-white whitespace-nowrap">
              自定义快速操作与顶部快捷栏 (QAT)
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 p-0.5 rounded-xs border border-slate-800 bg-[#070b14]">
              <button
                type="button"
                data-testid="studio-manager-target-quick"
                onClick={() => setTargetBar('quick')}
                className={`h-7 px-3 rounded-xs text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                  targetBar === 'quick'
                    ? 'bg-amber-500/20 text-amber-100 border border-amber-400/60'
                    : 'text-slate-400 hover:text-white border border-transparent'
                }`}
              >
                <Star className="w-3.5 h-3.5 shrink-0" />
                <span>快速操作菜单 [Q] ({quickFavoriteIds.length})</span>
              </button>
              <button
                type="button"
                data-testid="studio-manager-target-qat"
                onClick={() => setTargetBar('qat')}
                className={`h-7 px-3 rounded-xs text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                  targetBar === 'qat'
                    ? 'bg-sky-500/20 text-sky-100 border border-sky-400/60'
                    : 'text-slate-400 hover:text-white border border-transparent'
                }`}
              >
                <Pin className="w-3.5 h-3.5 shrink-0" />
                <span>顶部快速访问栏 ({qatIds.length})</span>
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭自定义功能管理器"
              className="w-8 h-8 rounded-xs border border-slate-700 bg-[#080c15] text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-slate-800 overflow-hidden">
          {/* Left 7 cols: Searchable Functional Catalog */}
          <div className="md:col-span-7 flex flex-col min-h-0 overflow-hidden">
            <div className="p-3 border-b border-slate-800 space-y-2 bg-[#090d17] shrink-0">
              <div className="relative flex items-center">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 pointer-events-none" />
                <input
                  type="text"
                  data-testid="studio-manager-search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="搜索全部功能：雕刻、流体、SSFR、DDA、钻孔、导演、截屏..."
                  className="w-full h-8 pl-8 pr-3 rounded-xs border border-slate-700 bg-[#060911] text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                />
              </div>
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                <button
                  type="button"
                  onClick={() => setCategory('all')}
                  className={`h-6 px-2.5 rounded-xs text-[11px] whitespace-nowrap cursor-pointer border ${
                    category === 'all'
                      ? 'border-sky-400 bg-sky-950/75 text-sky-100 font-medium'
                      : 'border-slate-800 bg-[#080c15] text-slate-400 hover:text-white'
                  }`}
                >
                  全部功能
                </button>
                {STUDIO_COMMAND_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`h-6 px-2.5 rounded-xs text-[11px] whitespace-nowrap cursor-pointer border ${
                      category === cat.id
                        ? 'border-sky-400 bg-sky-950/75 text-sky-100 font-medium'
                        : 'border-slate-800 bg-[#080c15] text-slate-400 hover:text-white'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-1">
              {filteredCatalog.map((cmd) => {
                const isAdded = activeIds.includes(cmd.id);
                return (
                  <div
                    key={cmd.id}
                    className={`px-2.5 py-2 rounded-xs border flex items-center justify-between gap-2 transition-colors ${
                      isAdded
                        ? 'border-amber-500/45 bg-amber-950/15'
                        : 'border-slate-800/80 bg-[#0d1322] hover:border-slate-700'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-1.5 h-3.5 rounded-[1px] shrink-0"
                          style={{ backgroundColor: cmd.accentHex }}
                          aria-hidden="true"
                        />
                        <span className="text-xs font-medium text-white truncate">
                          {cmd.label}
                        </span>
                        {cmd.shortcut && (
                          <span className="font-mono-tabular text-[10px] text-slate-400 shrink-0">
                            {cmd.shortcut}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 truncate pl-3.5 mt-0.5">
                        {cmd.desc}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onExecuteCommand(cmd.id)}
                        className="h-7 px-2 rounded-xs border border-slate-700 bg-[#080c15] hover:border-slate-500 text-[11px] text-slate-300 hover:text-white cursor-pointer whitespace-nowrap"
                      >
                        立即执行
                      </button>
                      <button
                        type="button"
                        data-testid={`studio-manager-toggle-${cmd.id}`}
                        onClick={() =>
                          targetBar === 'quick'
                            ? onToggleFavorite(cmd.id)
                            : onToggleQat(cmd.id)
                        }
                        className={`h-7 px-2.5 rounded-xs border text-[11px] font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                          isAdded
                            ? 'border-emerald-400/70 bg-emerald-950/60 text-emerald-100 hover:bg-rose-950/70 hover:border-rose-400 hover:text-rose-100'
                            : 'border-amber-400/60 bg-amber-950/40 text-amber-100 hover:bg-amber-900/60'
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <Check className="w-3 h-3 shrink-0" />
                            <span>已添加</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3 h-3 shrink-0" />
                            <span>添加</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right 5 cols: Active Pinned Order */}
          <div className="md:col-span-5 flex flex-col min-h-0 overflow-hidden bg-[#080c15]">
            <div className="px-3 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
              <span className="text-xs font-semibold text-white">
                {targetBar === 'quick' ? '快速操作当前排序' : '顶部快速访问栏当前排序'}
              </span>
              <button
                type="button"
                data-testid="studio-manager-reset"
                onClick={() => onResetDefaults(targetBar)}
                className="h-6 px-2 rounded-xs border border-slate-700 bg-[#0d1322] hover:text-white text-[11px] text-slate-300 flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3 shrink-0" />
                <span>恢复默认</span>
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-1">
              {activeItems.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  当前列表为空，请从左侧勾选添加常用功能。
                </div>
              ) : (
                activeItems.map((cmd, idx) => (
                  <div
                    key={cmd.id}
                    className="px-2.5 py-1.5 rounded-xs border border-slate-800 bg-[#0d1322] flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono-tabular text-[10px] text-slate-500 w-4 shrink-0">
                        {idx + 1}.
                      </span>
                      <span className="text-xs text-slate-100 truncate">{cmd.shortLabel}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() =>
                          targetBar === 'quick'
                            ? onMoveFavorite(cmd.id, -1)
                            : onMoveQat(cmd.id, -1)
                        }
                        aria-label="上移"
                        className="w-6 h-6 rounded-xs border border-slate-700 bg-[#080c15] text-slate-300 hover:text-white disabled:opacity-30 flex items-center justify-center cursor-pointer"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === activeItems.length - 1}
                        onClick={() =>
                          targetBar === 'quick'
                            ? onMoveFavorite(cmd.id, 1)
                            : onMoveQat(cmd.id, 1)
                        }
                        aria-label="下移"
                        className="w-6 h-6 rounded-xs border border-slate-700 bg-[#080c15] text-slate-300 hover:text-white disabled:opacity-30 flex items-center justify-center cursor-pointer"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          targetBar === 'quick'
                            ? onToggleFavorite(cmd.id)
                            : onToggleQat(cmd.id)
                        }
                        aria-label="移除"
                        className="w-6 h-6 rounded-xs border border-rose-500/40 bg-rose-950/35 text-rose-300 hover:text-white flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface StudioShortcutsHelpModalProps {
  open: boolean;
  onClose: () => void;
}

export const StudioShortcutsHelpModal: React.FC<StudioShortcutsHelpModalProps> = ({
  open,
  onClose,
}) => {
  if (!open) return null;

  const groups: ReadonlyArray<{
    title: string;
    rows: ReadonlyArray<{ key: string; desc: string }>;
  }> = [
    {
      title: '工作区与混合办公栏',
      rows: [
        { key: 'Q', desc: '弹出可自定义快速操作菜单' },
        { key: 'Ctrl + F1', desc: '折叠/展开顶部办公功能区 (Ribbon)' },
        { key: 'F4', desc: '在融合工坊、工程工作台与 Spore HUD 间循环切换' },
        { key: 'F2 / F3', desc: '直达系统设置 / 性能与体素探针面板' },
        { key: 'F8 / F11', desc: '切换仅图标极简 / 沉浸全屏' },
      ],
    },
    {
      title: '三维雕刻、渲染与镜头',
      rows: [
        { key: '1 - 9', desc: '快速选用雕刻、堆叠、水体、岩浆与地质工具' },
        { key: 'V / T', desc: '切换平滑/方块几何模式 / 轮换物理着色场' },
        { key: 'Tab / H', desc: '轮换相机观察模式 / 轮换步行与 6DoF 运动模式' },
        { key: 'F / \\ / O', desc: '对焦指针表面 / 平视归正地平线 / 解锁极点翻转' },
        { key: 'Ctrl+Z / Y', desc: '撤销与重做地形体素编辑历史' },
      ],
    },
    {
      title: '地质测绘、导演与协同',
      rows: [
        { key: 'U / N / J / C', desc: '打开地质测绘 / 全景地图 / 化学代谢 / 大气面板' },
        { key: 'F9 / F10', desc: '打开多轨视频导演工作室 / 导出高清 PNG 截图' },
        { key: 'B / G / L', desc: '世界种子工坊 / 重力场矢量 / 锁定局部体素探针' },
        { key: 'Esc / P', desc: '关闭浮窗或暂停实时物理仿真' },
      ],
    },
  ];

  return (
    <div
      data-testid="studio-shortcuts-backdrop"
      data-ui-viewport-shield="true"
      onClick={onClose}
      className="fixed inset-0 z-[60] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        data-testid="studio-shortcuts-modal"
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-sm border border-slate-700 bg-[#0b101b] text-slate-100 shadow-2xl overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-slate-800 bg-[#0f1626] flex items-center justify-between">
          <span className="flex items-center gap-2 font-display text-sm font-semibold text-white">
            <Keyboard className="w-4 h-4 text-sky-400 shrink-0" />
            <span>融合工坊快捷键与操作速查</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭快捷键指南"
            className="w-7 h-7 rounded-xs border border-slate-700 bg-[#080c15] text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-4 max-h-[68vh] overflow-y-auto">
          {groups.map((grp) => (
            <div key={grp.title} className="space-y-2">
              <h3 className="text-xs font-semibold text-sky-300 border-b border-slate-800 pb-1">
                {grp.title}
              </h3>
              <div className="space-y-1.5">
                {grp.rows.map((r) => (
                  <div key={r.key} className="flex items-start justify-between gap-2 text-[11px]">
                    <span className="font-mono-tabular px-1.5 py-0.5 rounded-xs border border-slate-700 bg-[#070b14] text-amber-200 whitespace-nowrap shrink-0">
                      {r.key}
                    </span>
                    <span className="text-slate-300 leading-snug text-right">{r.desc}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
