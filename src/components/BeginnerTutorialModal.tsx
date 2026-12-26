import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  GraduationCap,
  Hammer,
  Layers,
  MousePointerClick,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import {
  BEGINNER_TUTORIAL_STEPS,
  clampBeginnerTutorialStepIndex,
  loadBeginnerTutorialState,
  markBeginnerTutorialCompleted,
  resetBeginnerTutorialState,
  saveBeginnerTutorialState,
  TutorialActionId,
} from '../engine/beginnerTutorial';

export interface BeginnerTutorialModalProps {
  open: boolean;
  onClose: () => void;
  initialStepIndex?: number;
  isLight?: boolean;
  onAction?: (actionId: TutorialActionId) => void;
}

const STEP_ICONS = [Compass, Layers, MousePointerClick, Hammer, Sparkles] as const;

export const BeginnerTutorialModal: React.FC<BeginnerTutorialModalProps> = ({
  open,
  onClose,
  initialStepIndex,
  isLight = false,
  onAction,
}) => {
  const [tutorialState, setTutorialState] = useState(() => loadBeginnerTutorialState());
  const [stepIdx, setStepIdx] = useState<number>(() =>
    clampBeginnerTutorialStepIndex(
      initialStepIndex ?? loadBeginnerTutorialState().lastStepIndex,
    ),
  );

  useEffect(() => {
    if (!open) return;
    const saved = loadBeginnerTutorialState();
    setTutorialState(saved);
    setStepIdx(
      clampBeginnerTutorialStepIndex(
        typeof initialStepIndex === 'number' ? initialStepIndex : saved.lastStepIndex,
      ),
    );
  }, [initialStepIndex, open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      } else if (e.key === 'ArrowRight') {
        setStepIdx((prev) => {
          const next = clampBeginnerTutorialStepIndex(prev + 1);
          saveBeginnerTutorialState({ ...loadBeginnerTutorialState(), lastStepIndex: next });
          return next;
        });
      } else if (e.key === 'ArrowLeft') {
        setStepIdx((prev) => {
          const next = clampBeginnerTutorialStepIndex(prev - 1);
          saveBeginnerTutorialState({ ...loadBeginnerTutorialState(), lastStepIndex: next });
          return next;
        });
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose, open]);

  if (!open || typeof document === 'undefined') return null;

  const total = BEGINNER_TUTORIAL_STEPS.length;
  const activeStep = BEGINNER_TUTORIAL_STEPS[stepIdx] ?? BEGINNER_TUTORIAL_STEPS[0];
  const StepIcon = STEP_ICONS[stepIdx] ?? BookOpen;
  const isFirst = stepIdx <= 0;
  const isLast = stepIdx >= total - 1;

  const selectStep = (nextIdx: number) => {
    const clamped = clampBeginnerTutorialStepIndex(nextIdx, total);
    setStepIdx(clamped);
    setTutorialState((prev) =>
      saveBeginnerTutorialState({ ...prev, lastStepIndex: clamped }),
    );
  };

  const handleFinish = () => {
    const next = markBeginnerTutorialCompleted(stepIdx);
    setTutorialState(next);
    onClose();
  };

  const handleReset = () => {
    const next = resetBeginnerTutorialState();
    setTutorialState(next);
    setStepIdx(0);
  };

  const content = (
    <div
      data-app-modal-portal="true"
      data-testid="beginner-tutorial-modal"
      role="dialog"
      aria-modal="true"
      aria-label="新手引导教程"
      className="fixed inset-0 z-[95] flex items-center justify-center p-3 sm:p-5 bg-black/70 backdrop-blur-[2px] pointer-events-auto select-text"
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-2xl max-h-[88vh] flex flex-col rounded-sm border shadow-2xl overflow-hidden ${
          isLight
            ? 'border-slate-300 bg-white text-slate-900'
            : 'border-cyan-500/45 bg-[#080d19] text-slate-100'
        }`}
      >
        {/* Top Title Strip */}
        <div
          className={`shrink-0 px-4 py-3 border-b flex items-center justify-between gap-3 ${
            isLight ? 'border-slate-200 bg-slate-50' : 'border-slate-800 bg-[#0b1222]'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-7 h-7 rounded-xs border flex items-center justify-center shrink-0 ${
                isLight
                  ? 'border-sky-300 bg-sky-100 text-sky-800'
                  : 'border-cyan-400/50 bg-cyan-950/70 text-cyan-300'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display text-sm sm:text-base font-bold truncate">
                  新手交互教程
                </h2>
                <span
                  className={`font-mono-tabular text-[10px] px-1.5 py-0.5 rounded-xs border ${
                    tutorialState.completed
                      ? isLight
                        ? 'border-emerald-300 bg-emerald-100 text-emerald-800'
                        : 'border-emerald-500/50 bg-emerald-950/60 text-emerald-300'
                      : isLight
                        ? 'border-sky-300 bg-sky-50 text-sky-800'
                        : 'border-cyan-500/40 bg-cyan-950/50 text-cyan-300'
                  }`}
                >
                  {tutorialState.completed ? '已完成学习' : `第 ${stepIdx + 1} / ${total} 步`}
                </span>
              </div>
              <p className={`text-[11px] truncate ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                五分钟掌握首屏零负载生成、精密进度条、相机操控与地质流体工具
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="beginner-tutorial-close-btn"
            onClick={onClose}
            aria-label="关闭新手教程"
            className={`p-1.5 rounded-xs border cursor-pointer transition-colors ${
              isLight
                ? 'border-slate-300 bg-white text-slate-600 hover:text-slate-950'
                : 'border-slate-700 bg-[#0d1425] text-slate-400 hover:text-white'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Clickable Step Progress Pills & Segmented Bar */}
        <div
          className={`shrink-0 px-4 pt-3 pb-2.5 border-b space-y-2 ${
            isLight ? 'border-slate-200 bg-white' : 'border-slate-800/80 bg-[#070b15]'
          }`}
        >
          <div className="grid grid-cols-5 gap-1.5">
            {BEGINNER_TUTORIAL_STEPS.map((step, idx) => {
              const active = idx === stepIdx;
              const visited = idx < stepIdx || tutorialState.completed;
              return (
                <button
                  key={step.id}
                  type="button"
                  data-testid={`tutorial-step-tab-${idx}`}
                  onClick={() => selectStep(idx)}
                  className={`px-2 py-1.5 rounded-xs border text-left transition-colors cursor-pointer ${
                    active
                      ? isLight
                        ? 'border-sky-700 bg-sky-600 text-white'
                        : 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                      : visited
                        ? isLight
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                          : 'border-emerald-500/40 bg-emerald-950/35 text-emerald-200 hover:border-emerald-400'
                        : isLight
                          ? 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-400'
                          : 'border-slate-800 bg-[#0b111f] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="font-mono-tabular text-[10px] font-bold leading-none">
                    {step.stepNum}
                  </div>
                  <div className="text-[10.5px] font-medium truncate mt-0.5">
                    {step.category.slice(0, 4)}
                  </div>
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-5 gap-1 h-1">
            {BEGINNER_TUTORIAL_STEPS.map((step, idx) => (
              <span
                key={`${step.id}-bar`}
                className={`rounded-full transition-colors ${
                  idx <= stepIdx
                    ? isLight
                      ? 'bg-sky-600'
                      : 'bg-cyan-400'
                    : isLight
                      ? 'bg-slate-200'
                      : 'bg-slate-800'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Step Body */}
        <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar p-4 space-y-3.5">
          <div className="flex items-start gap-3">
            <span
              className={`w-9 h-9 rounded-xs border flex items-center justify-center shrink-0 ${
                isLight
                  ? 'border-sky-300 bg-sky-50 text-sky-700'
                  : 'border-cyan-500/45 bg-cyan-950/60 text-cyan-300'
              }`}
            >
              <StepIcon className="w-5 h-5" />
            </span>
            <div className="min-w-0 space-y-1">
              <div
                className={`font-mono-tabular text-[11px] font-semibold ${
                  isLight ? 'text-sky-700' : 'text-cyan-300'
                }`}
              >
                STEP {activeStep.stepNum} · {activeStep.category}
              </div>
              <h3 className="font-display text-base sm:text-lg font-bold leading-snug">
                {activeStep.title}
              </h3>
              <p
                className={`text-xs leading-relaxed ${
                  isLight ? 'text-slate-700' : 'text-slate-300'
                }`}
              >
                {activeStep.summary}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {activeStep.bullets.map((item, idx) => (
              <div
                key={item.label}
                className={`rounded-xs border px-3 py-2.5 flex items-start gap-2.5 ${
                  isLight
                    ? 'border-slate-200 bg-slate-50/90'
                    : 'border-slate-800 bg-[#0c1324]'
                }`}
              >
                <span
                  className={`font-mono-tabular text-[10px] font-bold px-1.5 py-0.5 rounded-xs border shrink-0 mt-0.5 ${
                    isLight
                      ? 'border-sky-300 bg-white text-sky-800'
                      : 'border-cyan-500/40 bg-[#081222] text-cyan-300'
                  }`}
                >
                  {idx + 1}
                </span>
                <div className="text-xs leading-relaxed">
                  <span
                    className={`font-semibold ${
                      isLight ? 'text-slate-950' : 'text-white'
                    }`}
                  >
                    {item.label}：
                  </span>
                  <span className={isLight ? 'text-slate-700' : 'text-slate-300'}>
                    {item.detail}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {activeStep.keys && activeStep.keys.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {activeStep.keys.map((keyLabel) => (
                <span
                  key={keyLabel}
                  className={`font-mono-tabular text-[11px] px-2 py-0.5 rounded-xs border ${
                    isLight
                      ? 'border-slate-300 bg-slate-100 text-slate-800'
                      : 'border-slate-700 bg-[#10182b] text-cyan-200'
                  }`}
                >
                  {keyLabel}
                </span>
              ))}
            </div>
          )}

          <div
            className={`rounded-xs border px-3 py-2 text-[11.5px] flex items-start gap-2 leading-relaxed ${
              isLight
                ? 'border-amber-300 bg-amber-50 text-amber-950'
                : 'border-amber-500/40 bg-amber-950/35 text-amber-100'
            }`}
          >
            <Sparkles
              className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                isLight ? 'text-amber-700' : 'text-amber-300'
              }`}
            />
            <span>{activeStep.tip}</span>
          </div>

          {onAction && activeStep.suggestedAction && (
            <div>
              <button
                type="button"
                data-testid={`tutorial-action-${activeStep.suggestedAction.id}`}
                onClick={() => {
                  const actionId = activeStep.suggestedAction!.id;
                  onClose();
                  onAction(actionId);
                }}
                className={`h-8 px-3 rounded-xs border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  isLight
                    ? 'border-sky-700 bg-sky-50 hover:bg-sky-100 text-sky-900'
                    : 'border-cyan-400/60 bg-cyan-950/50 hover:bg-cyan-900/60 text-cyan-200'
                }`}
              >
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                <span>立即体验：{activeStep.suggestedAction.label}</span>
              </button>
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <div
          className={`shrink-0 px-4 py-2.5 border-t flex items-center justify-between gap-2 ${
            isLight ? 'border-slate-200 bg-slate-50' : 'border-slate-800 bg-[#0b1222]'
          }`}
        >
          <div className="flex items-center gap-2">
            {tutorialState.completed && (
              <button
                type="button"
                data-testid="tutorial-reset-btn"
                onClick={handleReset}
                className={`h-8 px-2.5 rounded-xs border text-xs flex items-center gap-1 cursor-pointer transition-colors ${
                  isLight
                    ? 'border-slate-300 bg-white hover:bg-slate-100 text-slate-700'
                    : 'border-slate-700 bg-[#0d1425] hover:border-slate-500 text-slate-300'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>重头开始</span>
              </button>
            )}
            <span className={`font-mono-tabular text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
              支持 ← / → 方向键翻页
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="tutorial-prev-btn"
              disabled={isFirst}
              onClick={() => selectStep(stepIdx - 1)}
              className={`h-8 px-3 rounded-xs border text-xs font-medium flex items-center gap-1 cursor-pointer disabled:opacity-35 disabled:pointer-events-none transition-colors ${
                isLight
                  ? 'border-slate-300 bg-white hover:bg-slate-100 text-slate-800'
                  : 'border-slate-700 bg-[#0d1425] hover:border-cyan-400/70 text-slate-200'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>上一步</span>
            </button>

            {isLast ? (
              <button
                type="button"
                data-testid="tutorial-finish-btn"
                onClick={handleFinish}
                className="h-8 px-3.5 rounded-xs border border-emerald-500 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>完成教程</span>
              </button>
            ) : (
              <button
                type="button"
                data-testid="tutorial-next-btn"
                onClick={() => selectStep(stepIdx + 1)}
                className="h-8 px-3.5 rounded-xs border border-cyan-500 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <span>下一步</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(content, document.body);
};
