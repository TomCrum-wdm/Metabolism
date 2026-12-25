import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  Compass,
  Eye,
  HelpCircle,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Unlock,
  Volume2,
  VolumeX,
  Wand2,
  X,
} from 'lucide-react';
import { PagedScrollContainer } from './PagedScrollbar';
import {
  ActiveTreasureHunt,
  bearingToChineseCompass,
  COMPANION_BADGES,
  COMPANION_STORIES,
  CompanionProgress,
  CompanionSceneAction,
  computeSphericalBearingDeg,
  computeSphericalGreatCircleDistanceM,
  COOP_ROLE_PROFILES,
  createTreasureHuntSample,
  formatTimerMmSs,
  generateParentMathChallenge,
  KID_FUN_PRESETS,
  playCompanionChime,
  SCIENCE_QUIZ_QUESTIONS,
  speakStoryChinese,
  stopStorySpeech,
  TREASURE_RELIC_CATALOG,
  verifyParentGateAnswer,
} from '../engine/parentChildCompanion';
import { SandboxConfig, SandboxTelemetry } from '../engine/webgpuScene';

export type CompanionSubTab =
  | 'stories'
  | 'treasure'
  | 'lab'
  | 'quiz'
  | 'badges';

interface ParentChildCompanionPanelProps {
  config: SandboxConfig;
  telemetry: SandboxTelemetry;
  progress: CompanionProgress;
  iconOnlyMode?: boolean;
  onUpdateProgress: (
    updater: (prev: CompanionProgress) => CompanionProgress,
  ) => void;
  onExecuteSceneAction: (action: CompanionSceneAction) => void;
  onSelectRoleProfile: (roleId: 'kid_builder' | 'parent_guide') => void;
  onQuickSaveSnapshot: () => void;
  onTeleportToLatLon: (latDeg: number, lonDeg: number) => void;
  onClose: () => void;
}

export const ParentChildCompanionPanel: React.FC<
  ParentChildCompanionPanelProps
> = ({
  config,
  telemetry,
  progress,
  iconOnlyMode = false,
  onUpdateProgress,
  onExecuteSceneAction,
  onSelectRoleProfile,
  onQuickSaveSnapshot,
  onTeleportToLatLon,
  onClose,
}) => {
  const [subTab, setSubTab] = useState<CompanionSubTab>('stories');
  const [speakingStoryId, setSpeakingStoryId] = useState<string | null>(null);

  // Eye-care play timer state
  const [timerRunning, setTimerRunning] = useState(false);
  const [remainingSec, setRemainingSec] = useState(
    () => progress.timerMinutes * 60,
  );
  const [restAlertOpen, setRestAlertOpen] = useState(false);

  // Parent math gate modal/inline prompt when unlocking kidSafeGuard
  const [gateOpen, setGateOpen] = useState(false);
  const [gateChallenge, setGateChallenge] = useState(() =>
    generateParentMathChallenge(Date.now()),
  );
  const [gateInput, setGateInput] = useState('');
  const [gateError, setGateError] = useState<string | null>(null);

  // Geo-Treasure Hunt state
  const [treasure, setTreasure] = useState<ActiveTreasureHunt>(() =>
    createTreasureHuntSample(
      telemetry.playerLatDeg,
      telemetry.playerLonDeg,
      progress.treasuresFoundIds,
      202612,
    ),
  );
  const [treasureJustFound, setTreasureJustFound] = useState<string | null>(
    null,
  );

  // Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          setRestAlertOpen(true);
          playCompanionChime('rest', config.muted);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [config.muted, timerRunning]);

  useEffect(() => {
    return () => {
      stopStorySpeech();
    };
  }, []);

  const treasureDistanceM = useMemo(
    () =>
      computeSphericalGreatCircleDistanceM(
        telemetry.playerLatDeg,
        telemetry.playerLonDeg,
        treasure.targetLatDeg,
        treasure.targetLonDeg,
        telemetry.planetRadius,
      ),
    [
      telemetry.planetRadius,
      telemetry.playerLatDeg,
      telemetry.playerLonDeg,
      treasure.targetLatDeg,
      treasure.targetLonDeg,
    ],
  );

  const treasureBearingDeg = useMemo(
    () =>
      computeSphericalBearingDeg(
        telemetry.playerLatDeg,
        telemetry.playerLonDeg,
        treasure.targetLatDeg,
        treasure.targetLonDeg,
      ),
    [
      telemetry.playerLatDeg,
      telemetry.playerLonDeg,
      treasure.targetLatDeg,
      treasure.targetLonDeg,
    ],
  );

  const unlockDistanceThreshold = Math.max(2.2, telemetry.planetRadius * 0.19);
  const canDigTreasure = treasureDistanceM <= unlockDistanceThreshold;

  const unlockedBadgesCount = useMemo(
    () =>
      COMPANION_BADGES.filter((b) => b.evaluateUnlocked(progress)).length,
    [progress],
  );

  const handleToggleKidSafeGuard = () => {
    if (!progress.kidSafeGuard) {
      onUpdateProgress((prev) => ({ ...prev, kidSafeGuard: true }));
      return;
    }
    setGateChallenge(generateParentMathChallenge(Date.now()));
    setGateInput('');
    setGateError(null);
    setGateOpen(true);
  };

  const handleConfirmParentGate = (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyParentGateAnswer(gateChallenge, gateInput)) {
      onUpdateProgress((prev) => ({ ...prev, kidSafeGuard: false }));
      setGateOpen(false);
      setGateInput('');
      setGateError(null);
    } else {
      setGateError('算错啦，请再检查一下哦');
    }
  };

  const handleSelectStoryPlay = (
    storyId: string,
    title: string,
    narration: string,
    parentQuestion: string,
  ) => {
    if (speakingStoryId === storyId) {
      stopStorySpeech();
      setSpeakingStoryId(null);
      return;
    }
    const ok = speakStoryChinese(`${title}。${narration}。${parentQuestion}`);
    setSpeakingStoryId(ok ? storyId : null);
    onUpdateProgress((prev) =>
      prev.storiesReadIds.includes(storyId)
        ? prev
        : { ...prev, storiesReadIds: [...prev.storiesReadIds, storyId] },
    );
  };

  const handleTriggerStoryScene = (
    storyId: string,
    action: CompanionSceneAction,
  ) => {
    onExecuteSceneAction(action);
    onUpdateProgress((prev) =>
      prev.storiesReadIds.includes(storyId)
        ? prev
        : { ...prev, storiesReadIds: [...prev.storiesReadIds, storyId] },
    );
  };

  const handleDigTreasure = () => {
    const relic = treasure.relic;
    playCompanionChime('treasure', config.muted);
    setTreasureJustFound(relic.name);
    onUpdateProgress((prev) => ({
      ...prev,
      treasuresFoundIds: prev.treasuresFoundIds.includes(relic.id)
        ? prev.treasuresFoundIds
        : [...prev.treasuresFoundIds, relic.id],
    }));
    window.setTimeout(() => {
      setTreasure((prev) =>
        createTreasureHuntSample(
          telemetry.playerLatDeg,
          telemetry.playerLonDeg,
          [...progress.treasuresFoundIds, prev.relic.id],
          Date.now(),
        ),
      );
    }, 350);
  };

  const currentQuestion =
    SCIENCE_QUIZ_QUESTIONS[quizIndex % SCIENCE_QUIZ_QUESTIONS.length];

  const handleAnswerQuiz = (optionIdx: number) => {
    if (selectedChoice !== null) return;
    setSelectedChoice(optionIdx);
    const isCorrect = optionIdx === currentQuestion.correctIndex;
    if (isCorrect) {
      playCompanionChime('quiz', config.muted);
    }
    onUpdateProgress((prev) => {
      const alreadySolved = prev.quizAnsweredIds.includes(currentQuestion.id);
      return {
        ...prev,
        quizAnsweredIds: alreadySolved
          ? prev.quizAnsweredIds
          : [...prev.quizAnsweredIds, currentQuestion.id],
        quizCorrectCount:
          isCorrect && !alreadySolved
            ? prev.quizCorrectCount + 1
            : prev.quizCorrectCount,
        quizStreak: isCorrect ? prev.quizStreak + 1 : 0,
      };
    });
  };

  return (
    <section
      data-testid="parent-child-companion-panel"
      className="flex-1 min-h-0 flex flex-col bg-[#080c15] text-slate-200 overflow-hidden"
    >
      {/* Header */}
      <div className="px-3 py-2 border-b border-slate-800 bg-[#0b101d] flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <h2 className="font-display text-xs font-semibold text-white truncate">
            亲子陪娃星球探索舱
          </h2>
          <p className="text-[10px] font-mono-tabular text-slate-400 truncate">
            安全锁 · 护眼计时 · 科普绘本 · 经纬寻宝 · 问答 · 勋章 ({unlockedBadgesCount}/
            {COMPANION_BADGES.length})
          </p>
        </div>
        <button
          type="button"
          tabIndex={-1}
          data-testid="companion-close-btn"
          onClick={onClose}
          aria-label="关闭陪娃面板"
          className="w-6 h-6 rounded-xs border border-slate-800 bg-[#080c15] hover:border-slate-500 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Persistent Child Safe-Guard + Eye-Care Play Timer Bar */}
      <div className="px-2.5 py-2 border-b border-slate-800 bg-[#0a0f1c] space-y-2 shrink-0">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            data-testid="kid-safeguard-toggle-btn"
            onClick={handleToggleKidSafeGuard}
            aria-label={progress.kidSafeGuard ? '防炸星守护：已锁定' : '开启儿童安全守护锁'}
            className={`h-7 px-2 rounded-xs border text-[10.5px] font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              progress.kidSafeGuard
                ? 'border-emerald-400/80 bg-emerald-950/65 text-emerald-200'
                : 'border-slate-700 bg-[#080c15] text-slate-300 hover:border-emerald-400/70'
            }`}
            title="开启后将自动屏蔽核爆、灭星激光等强破坏工具，避免宝宝误删星球"
          >
            {progress.kidSafeGuard ? (
              <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            ) : (
              <Unlock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            )}
            {!iconOnlyMode && (
              <span className="truncate">
                {progress.kidSafeGuard ? '守护：已锁' : '安全守护锁'}
              </span>
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="kid-snapshot-btn"
            onClick={onQuickSaveSnapshot}
            aria-label="存安全快照"
            title="一键保存当前星球快照，方便宝宝随便捏完后再恢复"
            className="h-7 px-2 rounded-xs border border-slate-700 bg-[#080c15] hover:border-sky-400 text-[10.5px] text-slate-200 flex items-center justify-center gap-1 cursor-pointer"
          >
            <Save className="w-3 h-3 text-sky-400 shrink-0" />
            {!iconOnlyMode && <span>存安全快照</span>}
          </button>
        </div>

        {gateOpen && (
          <form
            onSubmit={handleConfirmParentGate}
            data-testid="parent-math-gate-form"
            className="rounded-xs border border-amber-500/60 bg-amber-950/35 p-2 grid grid-cols-[auto_1fr_3.5rem_auto_auto] items-center gap-1.5 text-[11px]"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="text-amber-100 truncate">家长解锁：{gateChallenge.prompt}</span>
            <input
              type="text"
              inputMode="numeric"
              value={gateInput}
              onChange={(e) => setGateInput(e.target.value)}
              placeholder="答案"
              className="w-14 h-6 px-1.5 rounded-xs border border-amber-400/60 bg-[#050810] text-white font-mono-tabular text-center focus:outline-none"
            />
            <button
              type="submit"
              className="h-6 px-2 rounded-xs border border-amber-400 bg-amber-700/75 text-white font-medium cursor-pointer"
            >
              解锁
            </button>
            <button
              type="button"
              onClick={() => setGateOpen(false)}
              className="h-6 px-1.5 text-slate-400 hover:text-white cursor-pointer"
            >
              取消
            </button>
            {gateError && (
              <span className="col-span-full text-[10px] text-rose-300">{gateError}</span>
            )}
          </form>
        )}

        {/* Eye-Care Timer Strip */}
        <div className="flex items-center justify-between gap-2 text-[10.5px]">
          <div className="flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="text-slate-300">护眼计时</span>
            <span
              data-testid="eyecare-timer-readout"
              className={`font-mono-tabular font-semibold ${
                remainingSec === 0
                  ? 'text-amber-300'
                  : timerRunning
                    ? 'text-cyan-300'
                    : 'text-slate-200'
              }`}
            >
              {formatTimerMmSs(remainingSec)}
            </span>
          </div>

          <div className="grid grid-cols-6 gap-1">
            {[5, 10, 15, 25].map((mins) => (
              <button
                key={mins}
                type="button"
                tabIndex={-1}
                onClick={() => {
                  setTimerRunning(false);
                  setRestAlertOpen(false);
                  setRemainingSec(mins * 60);
                  onUpdateProgress((prev) => ({ ...prev, timerMinutes: mins }));
                }}
                className={`h-5 px-1 rounded-xs border font-mono-tabular text-[9.5px] cursor-pointer ${
                  progress.timerMinutes === mins
                    ? 'border-cyan-400 bg-cyan-950/70 text-cyan-200'
                    : 'border-slate-800 bg-[#080c15] text-slate-400 hover:text-white'
                }`}
              >
                {mins}m
              </button>
            ))}

            <button
              type="button"
              tabIndex={-1}
              data-testid="eyecare-timer-start-btn"
              onClick={() => {
                if (remainingSec === 0) {
                  setRemainingSec(progress.timerMinutes * 60);
                  setRestAlertOpen(false);
                }
                setTimerRunning((v) => !v);
              }}
              aria-label={timerRunning ? '暂停护眼计时' : '开始护眼计时'}
              className="h-5 rounded-xs border border-slate-700 bg-[#0d1322] hover:border-cyan-400 text-cyan-300 flex items-center justify-center cursor-pointer"
            >
              {timerRunning ? (
                <Pause className="w-3 h-3" />
              ) : (
                <Play className="w-3 h-3" />
              )}
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={() => {
                setTimerRunning(false);
                setRestAlertOpen(false);
                setRemainingSec(progress.timerMinutes * 60);
              }}
              aria-label="重置计时器"
              className="h-5 rounded-xs border border-slate-700 bg-[#0d1322] hover:border-slate-500 text-slate-300 flex items-center justify-center cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
        </div>

        {restAlertOpen && (
          <div
            data-testid="eyecare-rest-banner"
            className="rounded-xs border border-amber-400/70 bg-amber-950/50 px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px] text-amber-100"
          >
            <span>陪玩时间到啦！一起远眺窗外 20 秒、眨眨眼再继续吧。</span>
            <button
              type="button"
              onClick={() => {
                setRestAlertOpen(false);
                setRemainingSec(progress.timerMinutes * 60);
              }}
              className="h-5 px-2 rounded-xs border border-amber-400/70 bg-amber-800/60 text-[10px] text-white cursor-pointer shrink-0"
            >
              休息好啦
            </button>
          </div>
        )}
      </div>

      {/* 5 Feature Module Sub-Tabs */}
      <div className="grid grid-cols-5 border-b border-slate-800 bg-[#070b14] shrink-0">
        {(
          [
            {
              id: 'stories',
              label: '绘本',
              icon: <BookOpen className="w-3.5 h-3.5" />,
            },
            {
              id: 'treasure',
              label: '寻宝',
              icon: <Compass className="w-3.5 h-3.5" />,
            },
            {
              id: 'lab',
              label: '变身',
              icon: <Wand2 className="w-3.5 h-3.5" />,
            },
            {
              id: 'quiz',
              label: '问答',
              icon: <HelpCircle className="w-3.5 h-3.5" />,
            },
            {
              id: 'badges',
              label: '勋章',
              icon: <Award className="w-3.5 h-3.5" />,
            },
          ] as const
        ).map((tab) => {
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              tabIndex={-1}
              data-testid={`companion-tab-${tab.id}`}
              title={tab.label}
              aria-label={tab.label}
              onClick={() => setSubTab(tab.id)}
              className={`${iconOnlyMode ? 'h-7' : 'h-9'} flex flex-col items-center justify-center gap-0.5 border-b-2 text-[10px] font-medium cursor-pointer transition-colors ${
                active
                  ? 'border-amber-400 bg-[#0c1322] text-amber-200'
                  : 'border-transparent text-slate-400 hover:text-white hover:bg-[#0b101d]'
              }`}
            >
              {tab.icon}
              {!iconOnlyMode && <span>{tab.label}</span>}
            </button>
          );
        })}
      </div>

      {/* Scrollable Sub-Module Content */}
      <PagedScrollContainer
        outwardSide="left"
        pagerPlacement="footer"
        testId="companion-panel-scroller"
        bottomOverscroll
        className="flex-1 min-h-0"
        viewportClassName="p-2.5 space-y-2.5 text-[11px]"
      >
        {/* 1. Interactive 3D Planet Science Storybook */}
        {subTab === 'stories' && (
          <div className="space-y-2.5" data-testid="companion-stories-view">
            <div className="text-[10.5px] text-slate-400 leading-relaxed">
              每篇故事配有真实 3D 星球演示和“陪娃提问引导”，支持语音朗读一起边看边讲（已学{' '}
              <span className="font-mono-tabular text-amber-300 font-semibold">
                {progress.storiesReadIds.length}/{COMPANION_STORIES.length}
              </span>
              ）。
            </div>

            {COMPANION_STORIES.map((story) => {
              const isRead = progress.storiesReadIds.includes(story.id);
              const isSpeaking = speakingStoryId === story.id;
              return (
                <article
                  key={story.id}
                  className="rounded-xs border border-slate-800 bg-[#0c111d] p-2.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono-tabular text-amber-300 flex items-center gap-1.5">
                        <span>{story.episode}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-400">{story.topicTag}</span>
                        {isRead && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-300">已探索</span>
                          </>
                        )}
                      </div>
                      <h3 className="font-display text-xs font-semibold text-white mt-0.5">
                        {story.title}
                      </h3>
                    </div>

                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() =>
                        handleSelectStoryPlay(
                          story.id,
                          story.title,
                          story.narration,
                          story.parentQuestion,
                        )
                      }
                      className={`h-6 px-2 rounded-xs border text-[10px] flex items-center gap-1 cursor-pointer shrink-0 ${
                        isSpeaking
                          ? 'border-amber-400 bg-amber-950/70 text-amber-200'
                          : 'border-slate-700 bg-[#080c15] text-slate-300 hover:border-cyan-400'
                      }`}
                    >
                      {isSpeaking ? (
                        <>
                          <VolumeX className="w-3 h-3" />
                          <span>停止</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3 h-3 text-cyan-400" />
                          <span>朗读</span>
                        </>
                      )}
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-200 leading-relaxed">
                    {story.narration}
                  </p>

                  <div className="text-[10.5px] text-cyan-200 bg-[#080d18] border border-slate-800/80 rounded-xs px-2 py-1.5 leading-relaxed">
                    <span className="font-semibold text-cyan-300">
                      陪娃互动提问：
                    </span>
                    {story.parentQuestion}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="text-[10px] text-slate-400 truncate">
                      {story.funFact}
                    </span>
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid={`story-demo-${story.id}`}
                      onClick={() =>
                        handleTriggerStoryScene(story.id, story.sceneAction)
                      }
                      className="h-7 px-2.5 rounded-xs border border-sky-500/70 bg-sky-950/60 hover:bg-sky-900/75 text-[10.5px] font-medium text-sky-100 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      3D 现场演示
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* 2. Spherical Great-Circle Geo-Treasure Hunt */}
        {subTab === 'treasure' && (
          <div className="space-y-2.5" data-testid="companion-treasure-view">
            <div className="rounded-xs border border-slate-800 bg-[#0c111d] p-2.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-mono-tabular text-amber-300 block">
                    当前目标宝藏
                  </span>
                  <h3 className="font-display text-xs font-semibold text-white">
                    {treasure.relic.name}
                  </h3>
                  <p className="text-[10.5px] text-slate-400">
                    {treasure.relic.clueTitle}
                  </p>
                </div>

                {/* Live Spherical Compass Dial */}
                <svg
                  viewBox="0 0 64 64"
                  className="w-14 h-14 shrink-0"
                  aria-label="宝藏指南针"
                >
                  <circle
                    cx="32"
                    cy="32"
                    r="28"
                    fill="#060912"
                    stroke={canDigTreasure ? '#34d399' : '#38bdf8'}
                    strokeWidth="1.5"
                    strokeOpacity="0.65"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r="16"
                    fill="none"
                    stroke="#1e293b"
                    strokeDasharray="3 2"
                  />
                  <text
                    x="32"
                    y="11"
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="7"
                  >
                    N
                  </text>
                  <g
                    transform={`rotate(${treasureBearingDeg.toFixed(1)} 32 32)`}
                  >
                    <polygon
                      points="32,8 37,32 32,27 27,32"
                      fill={treasure.relic.colorHex}
                    />
                    <polygon points="32,54 35,32 29,32" fill="#334155" />
                  </g>
                  <circle cx="32" cy="32" r="2.5" fill="#e2e8f0" />
                </svg>
              </div>

              <div className="grid grid-cols-3 gap-1.5 font-mono-tabular text-[10.5px] bg-[#070b14] border border-slate-800 rounded-xs p-2">
                <div>
                  <span className="text-[9.5px] text-slate-500 block">
                    目标坐标
                  </span>
                  <span className="text-cyan-200">
                    {treasure.targetLatDeg.toFixed(1)}°,{' '}
                    {treasure.targetLonDeg.toFixed(1)}°
                  </span>
                </div>
                <div>
                  <span className="text-[9.5px] text-slate-500 block">
                    球面大圆距离
                  </span>
                  <span
                    data-testid="treasure-distance-readout"
                    className={
                      canDigTreasure
                        ? 'text-emerald-300 font-semibold'
                        : 'text-amber-300 font-semibold'
                    }
                  >
                    {treasureDistanceM.toFixed(1)} m
                  </span>
                </div>
                <div>
                  <span className="text-[9.5px] text-slate-500 block">
                    探索方位
                  </span>
                  <span className="text-sky-200">
                    {bearingToChineseCompass(treasureBearingDeg)}
                  </span>
                </div>
              </div>

              <div className="text-[10.5px] text-slate-300">
                {canDigTreasure
                  ? '探测器发出响声啦，宝藏就在脚下，快点击“挖掘开启宝箱”！'
                  : treasureDistanceM < telemetry.planetRadius * 0.45
                    ? `热力提示：越来越近啦，朝着${bearingToChineseCompass(treasureBearingDeg)}（${Math.round(treasureBearingDeg)}°）再走一段！`
                    : `探索指南：按 [WASD] 或 [H] 切换飞行模式，往${bearingToChineseCompass(treasureBearingDeg)}进发吧！`}
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="treasure-dig-btn"
                  disabled={!canDigTreasure}
                  onClick={handleDigTreasure}
                  className={`h-8 px-1.5 rounded-xs border text-[10.5px] font-semibold cursor-pointer transition-colors truncate ${
                    canDigTreasure
                      ? 'border-emerald-400 bg-emerald-600/80 hover:bg-emerald-500 text-white'
                      : 'border-slate-800 bg-[#080c15] text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {canDigTreasure
                    ? '挖掘宝箱！'
                    : `≤${unlockDistanceThreshold.toFixed(1)}m`}
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="treasure-assist-fly-btn"
                  onClick={() =>
                    onTeleportToLatLon(
                      treasure.targetLatDeg,
                      treasure.targetLonDeg,
                    )
                  }
                  title="辅助低龄宝宝直接传送到宝藏附近"
                  className="h-8 px-1.5 rounded-xs border border-sky-500/60 bg-sky-950/60 hover:bg-sky-900/70 text-[10.5px] text-sky-200 cursor-pointer truncate"
                >
                  辅助传送
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => {
                    setTreasureJustFound(null);
                    setTreasure(
                      createTreasureHuntSample(
                        telemetry.playerLatDeg,
                        telemetry.playerLonDeg,
                        progress.treasuresFoundIds,
                        Date.now(),
                      ),
                    );
                  }}
                  className="h-8 px-1.5 rounded-xs border border-slate-700 bg-[#080c15] hover:border-amber-400 text-[10.5px] text-slate-200 cursor-pointer truncate"
                >
                  换藏宝点
                </button>
              </div>

              {treasureJustFound && (
                <div className="rounded-xs border border-emerald-500/70 bg-emerald-950/50 px-2.5 py-2 text-[11px] text-emerald-100">
                  成功挖到「<strong>{treasureJustFound}</strong>」！已收录进下方星球宝藏图鉴。
                </div>
              )}
            </div>

            {/* Treasure Collection Gallery */}
            <div className="rounded-xs border border-slate-800 bg-[#0c111d] p-2.5 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-white">星球珍奇宝藏图鉴</span>
                <span className="font-mono-tabular text-amber-300">
                  {progress.treasuresFoundIds.length}/{TREASURE_RELIC_CATALOG.length}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {TREASURE_RELIC_CATALOG.map((relic) => {
                  const found = progress.treasuresFoundIds.includes(relic.id);
                  return (
                    <div
                      key={relic.id}
                      className={`rounded-xs border px-2 py-1.5 ${
                        found
                          ? 'border-emerald-500/50 bg-emerald-950/25'
                          : 'border-slate-800/80 bg-[#070b14] opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className="font-semibold text-[11px]"
                          style={{ color: found ? relic.colorHex : '#94a3b8' }}
                        >
                          {found ? relic.name : `未发现 · ${relic.name}`}
                        </span>
                        <span className="text-[9.5px] font-mono-tabular text-slate-400">
                          {found ? '已收藏' : '待寻找'}
                        </span>
                      </div>
                      {found && (
                        <p className="text-[10px] text-slate-300 mt-0.5 leading-relaxed">
                          {relic.scientificNote}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* 3. Co-Op Roles & Instant Fun Presets */}
        {subTab === 'lab' && (
          <div className="space-y-2.5" data-testid="companion-lab-view">
            <div className="rounded-xs border border-slate-800 bg-[#0c111d] p-2.5 space-y-2">
              <h3 className="font-display text-xs font-semibold text-white">
                双人同屏亲子分工预设
              </h3>
              <div className="grid grid-cols-2 gap-1.5">
                {COOP_ROLE_PROFILES.map((role) => (
                  <button
                    key={role.id}
                    type="button"
                    tabIndex={-1}
                    data-testid={`coop-role-${role.id}`}
                    onClick={() => onSelectRoleProfile(role.id)}
                    className="text-left rounded-xs border border-slate-700 bg-[#080c15] hover:border-sky-400 p-2 space-y-1 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sky-200">
                        {role.name}
                      </span>
                      <span className="text-[10px] font-mono-tabular text-slate-400">
                        笔刷 {role.brushRadius.toFixed(1)}m
                      </span>
                    </div>
                    <p className="text-[10.5px] text-slate-300 leading-snug">
                      {role.desc}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xs border border-slate-800 bg-[#0c111d] p-2.5 space-y-2">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <h3 className="font-display text-xs font-semibold text-white">
                  一键趣味变身物理实验室
                </h3>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {KID_FUN_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    tabIndex={-1}
                    data-testid={`fun-preset-${preset.id}`}
                    onClick={() => onExecuteSceneAction(preset.action)}
                    className="flex flex-col justify-between gap-1 rounded-xs border border-slate-800 bg-[#080c15] hover:border-cyan-400 px-2 py-1.5 text-left cursor-pointer transition-colors min-w-0"
                  >
                    <div className="min-w-0">
                      <div
                        className="text-[10.5px] font-semibold truncate"
                        style={{ color: preset.accentHex }}
                      >
                        {preset.name}
                      </div>
                      <div className="text-[9.5px] text-slate-400 truncate">
                        {preset.subtitle}
                      </div>
                    </div>
                    <span className="h-5 px-1.5 rounded-xs border border-slate-700 bg-[#0d1424] text-[9.5px] text-slate-200 inline-flex items-center justify-center self-end">
                      {preset.action.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 4. Interactive Planet Science Quiz */}
        {subTab === 'quiz' && (
          <div className="space-y-2.5" data-testid="companion-quiz-view">
            <div className="flex items-center justify-between text-[10.5px] font-mono-tabular bg-[#0c111d] border border-slate-800 rounded-xs px-2.5 py-1.5">
              <span className="text-slate-300">
                题目 {quizIndex + 1} / {SCIENCE_QUIZ_QUESTIONS.length}
              </span>
              <span className="text-emerald-300">
                已答对 {progress.quizCorrectCount} 题 · 连胜 {progress.quizStreak}
              </span>
            </div>

            <div className="rounded-xs border border-slate-800 bg-[#0c111d] p-3 space-y-2.5">
              <h3 className="font-display text-xs font-semibold text-white leading-relaxed">
                {currentQuestion.question}
              </h3>

              <div className="grid grid-cols-2 gap-1.5">
                {currentQuestion.options.map((opt, idx) => {
                  const isPicked = selectedChoice === idx;
                  const isAnswer = idx === currentQuestion.correctIndex;
                  const revealed = selectedChoice !== null;
                  return (
                    <button
                      key={opt}
                      type="button"
                      tabIndex={-1}
                      data-testid={`quiz-option-${idx}`}
                      disabled={revealed}
                      onClick={() => handleAnswerQuiz(idx)}
                      className={`w-full text-left px-2.5 py-2 rounded-xs border text-[11px] flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                        !revealed
                          ? 'border-slate-700 bg-[#080c15] hover:border-cyan-400 text-slate-200'
                          : isAnswer
                            ? 'border-emerald-400 bg-emerald-950/60 text-emerald-100 font-semibold'
                            : isPicked
                              ? 'border-rose-400 bg-rose-950/50 text-rose-200'
                              : 'border-slate-800 bg-[#060911] text-slate-500'
                      }`}
                    >
                      <span>{opt}</span>
                      {revealed && isAnswer && (
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedChoice !== null && (
                <div className="rounded-xs border border-cyan-500/40 bg-[#07101f] p-2.5 space-y-2">
                  <p className="text-[11px] text-cyan-100 leading-relaxed">
                    <strong>科学小解释：</strong>
                    {currentQuestion.explanation}
                  </p>
                  {currentQuestion.verifyAction && (
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() =>
                        onExecuteSceneAction(currentQuestion.verifyAction!)
                      }
                      className="h-7 px-2.5 rounded-xs border border-sky-400/70 bg-sky-950/70 hover:bg-sky-900/80 text-[10.5px] text-sky-100 cursor-pointer"
                    >
                      {currentQuestion.verifyAction.label}
                    </button>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => {
                    setSelectedChoice(null);
                    setQuizIndex(
                      (i) =>
                        (i - 1 + SCIENCE_QUIZ_QUESTIONS.length) %
                        SCIENCE_QUIZ_QUESTIONS.length,
                    );
                  }}
                  className="h-7 px-2.5 rounded-xs border border-slate-700 bg-[#080c15] text-[11px] text-slate-300 hover:text-white cursor-pointer"
                >
                  上一题
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="quiz-next-btn"
                  onClick={() => {
                    setSelectedChoice(null);
                    setQuizIndex((i) => (i + 1) % SCIENCE_QUIZ_QUESTIONS.length);
                  }}
                  className="h-7 px-3 rounded-xs border border-amber-400/70 bg-amber-950/60 hover:bg-amber-900/70 text-[11px] text-amber-100 font-medium cursor-pointer"
                >
                  下一题
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 5. Explorer Badges & Live Quest Progress */}
        {subTab === 'badges' && (
          <div className="space-y-2" data-testid="companion-badges-view">
            <div className="flex items-center justify-between text-[10.5px] bg-[#0c111d] border border-slate-800 rounded-xs px-2.5 py-1.5">
              <span className="text-slate-300">科学探索成长勋章墙</span>
              <span className="font-mono-tabular text-amber-300 font-semibold">
                {unlockedBadgesCount} / {COMPANION_BADGES.length} 已点亮
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {COMPANION_BADGES.map((badge) => {
                const unlocked = badge.evaluateUnlocked(progress);
                return (
                  <div
                    key={badge.id}
                    data-testid={`companion-badge-${badge.id}`}
                    className={`rounded-xs border px-2.5 py-2 flex items-center justify-between gap-2 ${
                      unlocked
                        ? 'border-amber-400/70 bg-amber-950/35'
                        : 'border-slate-800 bg-[#090d18] opacity-75'
                    }`}
                  >
                    <div className="min-w-0">
                      <div
                        className={`text-[11px] font-semibold ${
                          unlocked ? 'text-amber-200' : 'text-slate-400'
                        }`}
                      >
                        {badge.title}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">
                        {badge.desc}
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-mono-tabular shrink-0 ${
                        unlocked ? 'text-emerald-300 font-semibold' : 'text-slate-500'
                      }`}
                    >
                      {unlocked ? '已点亮' : '未达成'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </PagedScrollContainer>
    </section>
  );
};
