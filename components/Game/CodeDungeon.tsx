import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import confetti from 'canvas-confetti';
import toast from 'react-hot-toast';
import { useClassroomCourse } from '../../hooks/useClassroomCourse';
import ClassroomHeaderBar from '../Classroom/ClassroomHeaderBar';
import {
  CodeLang,
  DungeonFrame,
  DungeonRunResult,
  runDungeonSimulation,
} from './codeDungeon/dungeonEngine';
import { DUNGEON_LEVELS } from './codeDungeon/dungeonLevels';
import DungeonCanvas, { DungeonHeroChoice } from './codeDungeon/DungeonCanvas';
import { playDungeonSfx, setDungeonMusic } from './codeDungeon/dungeonAudio';

type TypingMode = 'standard' | 'min_adv' | 'super_adv';

const HERO_INFO: Record<DungeonHeroChoice, { name: string; title: string; icon: string }> = {
  anya: { name: 'Anya', title: 'Iron Knight', icon: '🗡️' },
  kael: { name: 'Kael', title: 'Shadow Ranger', icon: '⚔️' },
  zara: { name: 'Zara', title: 'Arcane Mage', icon: '🧙' },
};

const CodeDungeon: React.FC = () => {
  const classroom = useClassroomCourse('codedungeon', DUNGEON_LEVELS.length);
  const [currentIdx, setCurrentIdx] = useState(0);
  const level = DUNGEON_LEVELS[currentIdx];

  const [lang, setLang] = useState<CodeLang>('python');
  const [heroChoice, setHeroChoice] = useState<DungeonHeroChoice>('anya');
  const [sfxOn, setSfxOn] = useState(true);
  const [musicOn, setMusicOn] = useState(false);

  const typingModeKey = `fl_codedungeon_typing_${classroom.userInfo.id}`;
  const [typingMode, setTypingMode] = useState<TypingMode>(() => {
    const saved = localStorage.getItem(typingModeKey);
    return saved === 'min_adv' || saved === 'super_adv' ? saved : 'standard';
  });
  const isTypeOnly = typingMode !== 'standard';

  const [code, setCode] = useState<string>(() => level.starterCodePy);
  const [runResult, setRunResult] = useState<DungeonRunResult | null>(null);
  const [frameIdx, setFrameIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const [showMapModal, setShowMapModal] = useState(false);
  const [showHintsModal, setShowHintsModal] = useState(false);
  const [showLearnModal, setShowLearnModal] = useState(false);
  const [hintTier, setHintTier] = useState<1 | 2 | 3>(1);
  const [showVictoryModal, setShowVictoryModal] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const playTimerRef = useRef<number | null>(null);
  const levelStartRef = useRef<number>(Date.now());
  const sfxRef = useRef(sfxOn);
  sfxRef.current = sfxOn;

  // Toggle background medieval lute music cleanly & stop on unmount
  useEffect(() => {
    setDungeonMusic(musicOn);
    return () => setDungeonMusic(false);
  }, [musicOn]);

  const stopPlayback = useCallback(() => {
    if (playTimerRef.current !== null) {
      window.clearTimeout(playTimerRef.current);
      playTimerRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  // Build idle starting frame for current level
  const idleFrame: DungeonFrame = useMemo(
    () => ({
      stepIndex: 0,
      heroX: level.start.x,
      heroY: level.start.y,
      heroFacing: 'right',
      heroHp: 100,
      maxHp: 100,
      heroAction: 'idle',
      speech: level.introSpeech,
      gems: level.gems.map((g) => ({ ...g })),
      enemies: level.enemies.map((e) => ({ ...e })),
      trail: [{ x: level.start.x, y: level.start.y }],
      activeLine: null,
      completedLines: [],
      goalsMet: {
        gems: !level.goals.collectAllGems || level.gems.length === 0,
        enemies:
          !level.goals.defeatAllEnemies ||
          level.enemies.filter((e) => e.kind === 'goblin' || e.kind === 'ogre').length === 0,
        spikes: true,
        allPassed: false,
      },
      logMessage: level.introSpeech,
    }),
    [level]
  );

  // Reset editor & stage when changing level or language
  useEffect(() => {
    stopPlayback();
    setCode(
      isTypeOnly
        ? ''
        : lang === 'python'
        ? level.starterCodePy
        : level.starterCodeJs
    );
    setRunResult(null);
    setFrameIdx(0);
    setHintTier(1);
    setShowVictoryModal(false);
    levelStartRef.current = Date.now();
  }, [currentIdx, lang, level, stopPlayback]);

  const frames = runResult?.frames || [idleFrame];
  const currentFrame = frames[Math.min(frameIdx, frames.length - 1)] || idleFrame;
  const maxFrameIdx = Math.max(0, frames.length - 1);

  // Playback loop stepping through recorded frames
  useEffect(() => {
    if (!isPlaying || !runResult) return;
    if (frameIdx >= runResult.frames.length - 1) {
      setIsPlaying(false);
      return;
    }
    playTimerRef.current = window.setTimeout(() => {
      const nextIdx = frameIdx + 1;
      const nextFrame = runResult.frames[nextIdx];
      setFrameIdx(nextIdx);
      if (sfxRef.current && nextFrame?.sfx) {
        playDungeonSfx(nextFrame.sfx);
      }
      if (nextIdx === runResult.frames.length - 1) {
        setIsPlaying(false);
        if (runResult.won) {
          confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
        }
      }
    }, 340);

    return () => {
      if (playTimerRef.current !== null) {
        window.clearTimeout(playTimerRef.current);
      }
    };
  }, [isPlaying, frameIdx, runResult]);

  const handleRunCode = async () => {
    stopPlayback();
    const res = runDungeonSimulation(level, code, lang);
    setRunResult(res);
    setFrameIdx(0);
    setShowVictoryModal(false);

    const elapsedSec = Math.max(1, Math.round((Date.now() - levelStartRef.current) / 1000));

    if (res.syntaxError) {
      if (sfxOn) playDungeonSfx('hurt');
      toast.error(res.syntaxError.message);
    } else if (res.frames.length > 1) {
      setIsPlaying(true);
    } else {
      toast(res.message, { icon: '⚔️' });
    }

    await classroom.recordAttempt({
      levelNumber: level.id,
      levelTitle: level.title,
      concept: level.concept,
      passed: res.won,
      code,
      statementCount: res.codeLinesUsed,
      parStatements: level.parLines,
      twoStarMaxStatements: level.parLines + 4,
      requiresConcept: false,
      usedTargetConcept: true,
      hintsUsed: showHintsModal ? hintTier : 0,
      timeSpentSec: elapsedSec,
      error: res.won ? '' : res.message,
    });
    levelStartRef.current = Date.now();
  };

  const handleDoneClick = () => {
    if (!runResult?.won) {
      toast('Complete all Dungeon Goals and press RUN first!', { icon: '⚔️' });
      return;
    }
    setShowVictoryModal(true);
  };

  const handleInsertMethod = (pyText: string, jsText: string) => {
    if (isTypeOnly) {
      toast('⌨️ Adv Mode: Type this hero method yourself!', { id: 'dungeon-adv' });
      return;
    }
    const snippet = lang === 'python' ? pyText : jsText;
    const el = textareaRef.current;
    if (!el) {
      setCode((prev) => `${prev.trimEnd()}\n${snippet}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const before = code.slice(0, start);
    const after = code.slice(end);
    const needsNewline = before.length > 0 && !before.endsWith('\n');
    const insertion = (needsNewline ? '\n' : '') + snippet;
    setCode(before + insertion + after);
    setTimeout(() => {
      el.focus();
      const caret = start + insertion.length;
      el.setSelectionRange(caret, caret);
    }, 0);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const spaces = lang === 'python' ? '    ' : '  ';
      setCode(code.slice(0, start) + spaces + code.slice(end));
      setTimeout(() => {
        el.selectionStart = el.selectionEnd = start + spaces.length;
      }, 0);
    }
  };

  const selectTypingMode = (next: TypingMode) => {
    setTypingMode(next);
    localStorage.setItem(typingModeKey, next);
    const starter = lang === 'python' ? level.starterCodePy : level.starterCodeJs;
    if (next === 'standard' && !code.trim()) setCode(starter);
    if (next !== 'standard' && code.trim() === starter.trim()) setCode('');
  };

  const editorLines = useMemo(() => {
    const arr = code.split('\n');
    return Array.from({ length: Math.max(arr.length, 14) }, (_, i) => i + 1);
  }, [code]);

  const isLast = currentIdx >= DUNGEON_LEVELS.length - 1;
  const nextLock = !isLast ? classroom.getLevelLockReason(level.id + 1) : null;
  const clearedCount = DUNGEON_LEVELS.filter(
    (l) => (classroom.progressByLevel[l.id]?.bestStars || 0) > 0
  ).length;
  const earnedStars: 2 | 3 =
    runResult && runResult.codeLinesUsed <= level.parLines ? 3 : 2;

  return (
    <div className="flex flex-col w-full max-w-[1380px] mx-auto">
      <ClassroomHeaderBar
        classrooms={classroom.classrooms}
        activeClassroom={classroom.activeClassroom}
        onSelectClassroom={classroom.setActiveClassroomId}
        onJoinByCode={classroom.joinByCode}
        pacing={classroom.pacing}
        activePair={classroom.activePair}
        classmates={classroom.classmates}
        onStartPair={classroom.startPair}
        onSwapDriver={classroom.swapDriver}
        onEndPair={classroom.endPair}
        isOnline={classroom.isOnline}
        queuedSyncCount={classroom.queuedSyncCount}
        onManualSync={classroom.flushOfflineQueue}
      />

      {/* Main Medieval RPG Frame — Playful Kid-Friendly Storybook Fonts */}
      <div className="font-kids rounded-2xl overflow-hidden border-2 border-[#4a3728] bg-[#211912] shadow-2xl relative">
        {/* ── TOP MEDIEVAL OAK HEADER BAR (matches screenshot!) ────────────── */}
        <div className="px-4 py-2.5 bg-gradient-to-b from-[#3d2c1e] to-[#271c13] border-b-2 border-[#140e09] flex flex-wrap items-center justify-between gap-2.5">
          {/* Left: MAP button + Level arrows */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowMapModal(true)}
              className="px-3 py-1.5 rounded-lg bg-[#523b28] hover:bg-[#664a32] border border-[#7c5c40] text-amber-100 text-xs font-extrabold tracking-wide shadow flex items-center gap-1.5 transition"
            >
              <span>◄</span>
              <span>MAP</span>
              <span className="text-[10px] text-amber-300/90">
                ({clearedCount}/{DUNGEON_LEVELS.length})
              </span>
            </button>

            <div className="hidden sm:flex items-center bg-[#1c140d] rounded-lg border border-[#4a3728] p-0.5">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="px-2 py-1 text-xs font-bold text-amber-200 hover:text-white disabled:opacity-30"
              >
                ◄
              </button>
              <span className="px-2 text-[11px] font-bold text-amber-100">
                Lv {level.id}/{DUNGEON_LEVELS.length}
              </span>
              <button
                type="button"
                disabled={isLast || nextLock !== null}
                onClick={() => setCurrentIdx((i) => Math.min(DUNGEON_LEVELS.length - 1, i + 1))}
                className="px-2 py-1 text-xs font-bold text-amber-200 hover:text-white disabled:opacity-30"
              >
                ►
              </button>
            </div>
          </div>

          {/* Center: Embossed Dungeon Title Plaque */}
          <div className="px-4 py-1 rounded-lg bg-[#1d150f] border border-[#6e543c] shadow-inner text-center">
            <h1 className="font-kids-title text-sm sm:text-base font-bold uppercase tracking-wider text-amber-100">
              {level.title}
            </h1>
          </div>

          {/* Right: LEARN + HINTS + Language + Hero Switcher */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setShowLearnModal(true)}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 border border-emerald-400/50 text-white text-xs font-extrabold shadow transition"
            >
              📖 LEARN
            </button>

            <button
              type="button"
              onClick={() => setShowHintsModal(true)}
              className="px-2.5 py-1.5 rounded-lg bg-[#3b66b0] hover:bg-[#4978ca] border border-[#6a95e0] text-white text-xs font-extrabold shadow transition"
            >
              HINTS
            </button>

            {/* Python / JavaScript Toggle */}
            <div className="flex items-center bg-[#18110c] rounded-lg border border-[#4a3728] p-0.5">
              <button
                type="button"
                onClick={() => setLang('python')}
                className={`px-2 py-1 rounded text-[11px] font-bold transition ${
                  lang === 'python'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-amber-200/70 hover:text-white'
                }`}
              >
                Python
              </button>
              <button
                type="button"
                onClick={() => setLang('javascript')}
                className={`px-2 py-1 rounded text-[11px] font-bold transition ${
                  lang === 'javascript'
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-amber-200/70 hover:text-white'
                }`}
              >
                JS
              </button>
            </div>

            {/* Hero Avatar Selector */}
            <div className="flex items-center bg-[#18110c] rounded-lg border border-[#4a3728] p-0.5">
              {(['anya', 'kael', 'zara'] as DungeonHeroChoice[]).map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHeroChoice(h)}
                  title={`${HERO_INFO[h].name} — ${HERO_INFO[h].title}`}
                  className={`px-1.5 py-0.5 rounded text-xs transition ${
                    heroChoice === h ? 'bg-[#5c432e]' : 'opacity-50 hover:opacity-100'
                  }`}
                >
                  {HERO_INFO[h].icon}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── MAIN SPLIT-SCREEN RPG STAGE + PARCHMENT SCROLL EDITOR ────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* LEFT: Dungeon World + Floating Goals + Timeline Scrubber + Hero Plaque */}
          <div className="lg:col-span-7 flex flex-col bg-[#221a14] border-b-2 lg:border-b-0 lg:border-r-2 border-[#120d09]">
            {/* Dungeon Viewport with Floating Top-Left GOALS Overlay */}
            <div className="relative flex-1 min-h-[380px] sm:min-h-[430px] flex items-center justify-center bg-[#2b2119]">
              <DungeonCanvas level={level} frame={currentFrame} heroChoice={heroChoice} />

              {/* Signature Top-Left Translucent GOALS Panel */}
              <div className="absolute top-3 left-3 z-20 bg-[#1e1711]/90 backdrop-blur-sm border border-[#705b46] rounded-lg px-3 py-2 shadow-lg max-w-[230px]">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-[10px] font-black uppercase tracking-wider text-amber-200">
                    GOALS:
                  </span>
                  <span
                    className={`text-[10px] font-black uppercase ${
                      currentFrame.goalsMet.allPassed
                        ? 'text-emerald-400'
                        : runResult && !runResult.won && frameIdx === maxFrameIdx
                        ? 'text-rose-400'
                        : 'text-amber-300'
                    }`}
                  >
                    {currentFrame.goalsMet.allPassed
                      ? 'SUCCESS!'
                      : runResult && !runResult.won && frameIdx === maxFrameIdx
                      ? 'TRY AGAIN'
                      : 'IN PROGRESS'}
                  </span>
                </div>
                <ul className="space-y-0.5 text-[11px] font-semibold">
                  {level.goals.collectAllGems && (
                    <li
                      className={
                        currentFrame.goalsMet.gems ? 'text-emerald-300' : 'text-amber-100/85'
                      }
                    >
                      {currentFrame.goalsMet.gems ? '✓' : '○'} Collect all gems (
                      {currentFrame.gems.filter((g) => g.collected).length}/{level.gems.length})
                    </li>
                  )}
                  {level.goals.defeatAllEnemies && (
                    <li
                      className={
                        currentFrame.goalsMet.enemies ? 'text-emerald-300' : 'text-amber-100/85'
                      }
                    >
                      {currentFrame.goalsMet.enemies ? '✓' : '○'} Defeat all guards
                    </li>
                  )}
                  {level.goals.avoidSpikes && (
                    <li
                      className={
                        currentFrame.goalsMet.spikes ? 'text-emerald-300' : 'text-rose-400'
                      }
                    >
                      {currentFrame.goalsMet.spikes ? '✓' : '✕'} Don&apos;t touch the spikes
                    </li>
                  )}
                </ul>
              </div>

              {/* Floating Zero-Shift Notification Pill over Dungeon Bottom */}
              {runResult && !runResult.won && (runResult.syntaxError || frameIdx === maxFrameIdx) && (
                <div className="absolute bottom-3 left-3 right-3 z-30 px-4 py-2.5 rounded-xl bg-[#1c140e]/95 border-2 border-amber-400 text-amber-100 text-sm font-semibold shadow-2xl flex items-center justify-between gap-3">
                  <span className="leading-snug">💡 {runResult.message}</span>
                  <button
                    type="button"
                    onClick={() => {
                      stopPlayback();
                      setRunResult(null);
                      setFrameIdx(0);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs shrink-0"
                  >
                    Got It
                  </button>
                </div>
              )}
            </div>

            {/* ── TIMELINE SCRUBBER BAR (CodeCombat signature playback debugger!) ── */}
            <div className="px-4 py-2.5 bg-[#1b140e] border-t-2 border-[#463426] flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (!runResult) {
                    handleRunCode();
                    return;
                  }
                  if (isPlaying) {
                    stopPlayback();
                  } else {
                    if (frameIdx >= maxFrameIdx) setFrameIdx(0);
                    setIsPlaying(true);
                  }
                }}
                className="w-8 h-8 rounded-lg bg-[#3c2d20] hover:bg-[#523d2c] border border-[#6e543c] text-amber-200 font-bold text-xs flex items-center justify-center shrink-0"
                title={isPlaying ? 'Pause playback' : 'Play / Replay run'}
              >
                {isPlaying ? '⏸' : '▶'}
              </button>

              {/* Draggable Golden Timeline Scrubber */}
              <div className="flex-1 flex items-center gap-2">
                <input
                  type="range"
                  min={0}
                  max={maxFrameIdx}
                  value={Math.min(frameIdx, maxFrameIdx)}
                  onChange={(e) => {
                    stopPlayback();
                    setFrameIdx(Number(e.target.value));
                  }}
                  disabled={maxFrameIdx === 0}
                  aria-label="Replay timeline scrubber"
                  className="w-full accent-[#f59e0b] cursor-pointer disabled:opacity-40"
                />
                <span className="text-[10px] font-mono text-amber-200/75 w-12 text-right shrink-0">
                  {frameIdx}/{maxFrameIdx}
                </span>
              </div>

              {/* Audio Controls (SFX + Lute Music — matching screenshot icons!) */}
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setSfxOn((v) => !v)}
                  title="Toggle sound effects"
                  className={`px-2 py-1 rounded-md text-xs border transition ${
                    sfxOn
                      ? 'bg-[#3c2d20] border-[#6e543c] text-amber-200'
                      : 'bg-[#18110c] border-[#2e2218] text-slate-500'
                  }`}
                >
                  {sfxOn ? '🔊' : '🔇'}
                </button>
                <button
                  type="button"
                  onClick={() => setMusicOn((v) => !v)}
                  title="Toggle medieval dungeon music"
                  className={`px-2 py-1 rounded-md text-xs border transition ${
                    musicOn
                      ? 'bg-amber-500/20 border-amber-400/60 text-amber-300'
                      : 'bg-[#18110c] border-[#2e2218] text-slate-500'
                  }`}
                >
                  🎵
                </button>
              </div>
            </div>

            {/* ── BOTTOM HERO PORTRAIT & BATTLE LOG BAR ───────────────────────── */}
            <div className="px-4 py-2.5 bg-gradient-to-r from-[#3a2a1d] via-[#2c2016] to-[#3a2a1d] border-t border-[#5a4330] flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#1c140e] border-2 border-[#a88255] flex items-center justify-center text-xl shadow">
                  {HERO_INFO[heroChoice].icon}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-amber-100">
                      {HERO_INFO[heroChoice].name}
                    </span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#1c140e] text-amber-300 border border-[#5a4330]">
                      {level.concept}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="w-24 h-2 bg-[#140e0a] rounded-full overflow-hidden border border-[#5a4330]">
                      <div
                        className={`h-full transition-all duration-300 ${
                          currentFrame.heroHp > 40 ? 'bg-emerald-500' : 'bg-rose-500'
                        }`}
                        style={{ width: `${currentFrame.heroHp}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-mono text-amber-200/80">
                      HP {currentFrame.heroHp}/100
                    </span>
                  </div>
                </div>
              </div>

              <div className="text-xs text-amber-100/90 font-medium truncate max-w-[260px]">
                {currentFrame.logMessage || level.introSpeech}
              </div>
            </div>
          </div>

          {/* RIGHT: Torn Aged-Parchment Code Editor + RUN/DONE + Gear Methods Tray */}
          <div className="lg:col-span-5 flex flex-col bg-[#1b140e]">
            {/* Aged Parchment Scroll Editor */}
            <div className="flex-1 flex flex-col bg-[#f5ecd4] text-slate-900 relative min-h-[300px] border-l-4 border-[#c9b78f]">
              {/* Top Parchment Subtle Bar */}
              <div className="px-3.5 py-1.5 bg-[#eadbb8] border-b border-[#d5c39a] flex items-center justify-between text-[11px]">
                <span className="font-mono font-bold text-[#5c4829]">
                  {lang === 'python' ? 'hero_script.py' : 'hero_script.js'}
                </span>
                <div className="flex items-center gap-1">
                  <span className="text-[10px] font-bold text-[#785e38] mr-1">
                    Par ≤ {level.parLines} lines
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      stopPlayback();
                      setCode(lang === 'python' ? level.starterCodePy : level.starterCodeJs);
                      setRunResult(null);
                      setFrameIdx(0);
                    }}
                    className="px-2 py-0.5 rounded bg-[#dcc9a0] hover:bg-[#cfb98a] text-[#45331a] font-bold text-[10px]"
                  >
                    ↺ Reset
                  </button>
                </div>
              </div>

              {/* Editor Area with Live Execution Checkmarks (✓) & Active Highlight Arrow (▶) */}
              <div className="flex-1 flex overflow-hidden relative">
                {/* Line Number + Live Execution Gutter */}
                <div className="w-12 py-3 bg-[#efe3c6] border-r border-[#dfd0ad] select-none font-mono text-xs shrink-0">
                  {editorLines.map((lineNum) => {
                    const isActive = currentFrame.activeLine === lineNum;
                    const isDone = currentFrame.completedLines.includes(lineNum);
                    const isErr = runResult?.syntaxError?.line === lineNum;
                    return (
                      <div
                        key={lineNum}
                        className={`h-6 leading-6 px-1.5 flex items-center justify-between ${
                          isActive
                            ? 'bg-sky-200/90 text-sky-900 font-black'
                            : isErr
                            ? 'bg-rose-200 text-rose-900 font-black'
                            : 'text-[#8c7853]'
                        }`}
                      >
                        <span className="text-[10px]">
                          {isActive ? '▶' : isErr ? '!' : isDone ? '✓' : ''}
                        </span>
                        <span>{lineNum}</span>
                      </div>
                    );
                  })}
                </div>

                {/* Live Active-Line Highlight Overlay behind Textarea */}
                <div className="flex-1 relative">
                  {currentFrame.activeLine && (
                    <div
                      className="pointer-events-none absolute left-0 right-0 h-6 bg-sky-300/35 border-y border-sky-500/70 transition-all duration-150"
                      style={{ top: `${12 + (currentFrame.activeLine - 1) * 24}px` }}
                    />
                  )}
                  <textarea
                    ref={textareaRef}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onPaste={(e) => {
                      if (isTypeOnly) {
                        e.preventDefault();
                        toast.error('Paste is disabled in Adv Mode — type the code yourself!');
                      }
                    }}
                    spellCheck={false}
                    placeholder={
                      lang === 'python'
                        ? '# Type hero.moveRight() and press RUN...'
                        : '// Type hero.moveRight(); and press RUN...'
                    }
                    className="relative z-10 w-full h-full bg-transparent text-[#231f20] font-mono text-sm leading-6 p-3 focus:outline-none resize-none"
                  />
                </div>
              </div>

              {/* Signature Embossed RUN & DONE Buttons (exact match to screenshot!) */}
              <div className="p-2.5 bg-[#eadbb8] border-t border-[#d4c298] grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleRunCode}
                  className="py-2.5 rounded-lg bg-[#6c655d] hover:bg-[#5a544d] text-white font-black uppercase tracking-wider text-sm shadow-[0_3px_0_#3f3a35] active:translate-y-[1px] transition"
                >
                  ▶ RUN
                </button>
                <button
                  type="button"
                  onClick={handleDoneClick}
                  className={`py-2.5 rounded-lg font-black uppercase tracking-wider text-sm transition ${
                    runResult?.won
                      ? 'bg-[#4f9f44] hover:bg-[#438a39] text-white shadow-[0_3px_0_#2e6326] active:translate-y-[1px]'
                      : 'bg-[#4f9f44]/40 text-white/70 cursor-not-allowed'
                  }`}
                >
                  DONE
                </button>
              </div>
            </div>

            {/* ── EQUIPPED GEAR METHODS TRAY (Bottom-Right Spellbook!) ─────── */}
            <div className="p-3 bg-[#15100c] border-t-2 border-[#4a3728]">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-300/90">
                  🥾 Equipped Hero Methods
                </span>
                {/* 3-Tier Typing Switcher */}
                <div className="flex items-center bg-[#231b14] p-0.5 rounded-md border border-[#463426]">
                  {(
                    [
                      { id: 'standard' as TypingMode, label: 'Guided' },
                      { id: 'min_adv' as TypingMode, label: 'Min-Adv' },
                      { id: 'super_adv' as TypingMode, label: 'Super Adv' },
                    ]
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => selectTypingMode(m.id)}
                      className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase transition ${
                        typingMode === m.id
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-amber-200/60 hover:text-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {typingMode === 'super_adv' ? (
                <div className="p-2.5 rounded-lg bg-orange-500/10 border border-orange-500/30 text-xs text-orange-200 font-semibold">
                  🔥 Super Adv Mode — Type hero methods purely from memory!
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[145px] overflow-y-auto pr-1">
                  {level.methods.map((m) => (
                    <button
                      key={m.method}
                      type="button"
                      onClick={() => handleInsertMethod(m.insertTextPy, m.insertTextJs)}
                      title={m.description}
                      className={`px-2.5 py-1.5 rounded-lg border text-left flex items-center gap-2 transition ${
                        typingMode === 'min_adv'
                          ? 'bg-[#211913] border-dashed border-amber-500/40 cursor-not-allowed'
                          : 'bg-[#251c14] hover:bg-[#38291d] border-[#4c3928] hover:border-amber-400/60'
                      }`}
                    >
                      <span className="text-base shrink-0">{m.gearIcon}</span>
                      <div className="min-w-0">
                        <div className="font-mono text-[11px] font-bold text-amber-300 truncate">
                          {typingMode === 'min_adv' ? `🔒 ${m.method}` : m.method}
                        </div>
                        <div className="text-[9px] text-amber-100/60 truncate">{m.gearName}</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── CAMPAIGN MAP MODAL (12 LEVELS) ───────────────────────────────── */}
        {showMapModal && (
          <div className="absolute inset-0 z-[200] bg-[#16100b] p-6 flex flex-col">
            <div className="flex items-center justify-between border-b border-[#4a3728] pb-4 mb-5">
              <div>
                <h3 className="text-xl font-black text-amber-100">🗺️ Dungeons of Eldergard — Campaign Map</h3>
                <p className="text-xs text-amber-200/70">
                  Master Python &amp; JavaScript methods, arguments, combat strings, loops, variables &amp; enemy sensors!
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowMapModal(false)}
                className="px-4 py-2 rounded-xl bg-[#3d2c1e] border border-[#6e543c] text-amber-100 text-xs font-bold"
              >
                ✕ Close
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 overflow-y-auto pr-1">
              {DUNGEON_LEVELS.map((l, idx) => {
                const lock = classroom.getLevelLockReason(l.id);
                const unlocked = lock === null;
                const best = classroom.progressByLevel[l.id]?.bestStars || 0;
                return (
                  <button
                    key={l.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => {
                      setCurrentIdx(idx);
                      setShowMapModal(false);
                    }}
                    className={`p-4 rounded-2xl border text-left flex flex-col justify-between h-28 transition ${
                      idx === currentIdx
                        ? 'bg-amber-500/20 border-amber-400'
                        : unlocked
                        ? 'bg-[#261c14] border-[#4a3728] hover:border-amber-400/60'
                        : 'bg-[#140e0a] border-[#261c14] opacity-40 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-[11px] font-black text-amber-300">LV {l.id}</span>
                      {unlocked ? (
                        <span className="text-xs">
                          {[1, 2, 3].map((s) => (
                            <span key={s} className={best >= s ? 'text-amber-400' : 'text-[#4a3728]'}>
                              ★
                            </span>
                          ))}
                        </span>
                      ) : (
                        <span>🔒</span>
                      )}
                    </div>
                    <div>
                      <div className="text-xs font-black text-amber-50 line-clamp-1">{l.title}</div>
                      <span className="text-[10px] text-amber-200/70 block line-clamp-1">
                        {l.concept}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ── LEARN MODAL (Concept Guide, Objective & Expected Outcome) ─────── */}
        {showLearnModal && (
          <div
            className="absolute inset-0 z-[210] bg-slate-950/95 flex items-center justify-center p-4"
            onClick={() => setShowLearnModal(false)}
          >
            <div
              className="bg-[#211912] border-2 border-[#6e543c] rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-3.5 bg-[#3d2c1e] border-b border-[#6e543c] flex items-center justify-between">
                <div className="font-black text-amber-100 text-sm">
                  📖 {level.campaignAct} · {level.concept}
                </div>
                <button
                  type="button"
                  onClick={() => setShowLearnModal(false)}
                  className="px-2.5 py-1 rounded bg-[#1d150f] text-amber-200 text-xs font-bold"
                >
                  ✕ Close
                </button>
              </div>
              <div className="p-5 space-y-4 text-amber-50">
                <p className="text-sm leading-relaxed text-amber-100/90">
                  {level.learnGuide.summary}
                </p>
                <div className="p-3 rounded-xl bg-[#16100b] border border-[#4a3728]">
                  <div className="text-[10px] font-black uppercase text-amber-400 mb-1">
                    🎯 Mission Objective
                  </div>
                  <p className="text-xs text-amber-100">{level.learnGuide.objective}</p>
                </div>
                <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40">
                  <div className="text-[10px] font-black uppercase text-emerald-400 mb-1">
                    🏆 Expected Learning Outcome
                  </div>
                  <p className="text-xs text-emerald-100">{level.learnGuide.outcome}</p>
                </div>
                <div>
                  <div className="text-[10px] font-black uppercase text-sky-300 mb-1">
                    Example Code:
                  </div>
                  <pre className="p-3 rounded-xl bg-[#120d09] border border-[#4a3728] font-mono text-xs text-emerald-300 overflow-x-auto">
                    {level.learnGuide.examplePy}
                  </pre>
                </div>
                <button
                  type="button"
                  onClick={() => setShowLearnModal(false)}
                  className="w-full py-2.5 rounded-xl bg-[#4f9f44] hover:bg-[#438a39] text-white font-black text-sm"
                >
                  ⚔️ Back to Dungeon
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── HINTS MODAL ──────────────────────────────────────────────────── */}
        {showHintsModal && (
          <div
            className="absolute inset-0 z-[210] bg-slate-950/90 flex items-center justify-center p-4"
            onClick={() => setShowHintsModal(false)}
          >
            <div
              className="bg-[#211912] border-2 border-[#6a95e0] rounded-2xl w-full max-w-md overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-3.5 bg-[#3b66b0] text-white flex items-center justify-between">
                <span className="font-black text-sm">💡 Dungeon Scroll Hints ({hintTier}/3)</span>
                <button
                  type="button"
                  onClick={() => setShowHintsModal(false)}
                  className="px-2.5 py-1 rounded bg-white/15 text-xs font-bold"
                >
                  ✕ Close
                </button>
              </div>
              <div className="p-5 space-y-4">
                <pre className="whitespace-pre-wrap font-sans text-sm text-amber-100 leading-relaxed bg-[#16100b] p-4 rounded-xl border border-[#4a3728]">
                  {level.hints[hintTier - 1]}
                </pre>
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={hintTier <= 1}
                    onClick={() => setHintTier((t) => Math.max(1, t - 1) as 1 | 2 | 3)}
                    className="px-3 py-2 rounded-lg bg-[#33261b] text-amber-200 text-xs font-bold disabled:opacity-30"
                  >
                    ◄ Prev Hint
                  </button>
                  <button
                    type="button"
                    disabled={hintTier >= (isTypeOnly ? 2 : 3)}
                    onClick={() =>
                      setHintTier((t) => Math.min(isTypeOnly ? 2 : 3, t + 1) as 1 | 2 | 3)
                    }
                    className="px-3 py-2 rounded-lg bg-[#3b66b0] text-white text-xs font-bold disabled:opacity-30"
                  >
                    Next Hint ►
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── VICTORY BANNER MODAL ─────────────────────────────────────────── */}
        {showVictoryModal && (
          <div className="absolute inset-0 z-[220] bg-slate-950/95 flex items-center justify-center p-6">
            <div className="bg-[#231a12] border-2 border-[#a88255] rounded-3xl p-7 max-w-sm w-full text-center shadow-2xl">
              <div className="text-5xl mb-2">⚔️💎</div>
              <h3 className="text-2xl font-black text-amber-100">VICTORY!</h3>
              <div className="flex justify-center gap-3 my-4">
                {[1, 2, 3].map((s) => (
                  <span
                    key={s}
                    className={`text-4xl ${earnedStars >= s ? 'text-amber-400' : 'text-[#4a3728]'}`}
                  >
                    ★
                  </span>
                ))}
              </div>
              <p className="text-sm text-amber-100/85 mb-5 leading-relaxed">
                {earnedStars === 3
                  ? `Flawless conquest in ${runResult?.codeLinesUsed} lines (Par ≤ ${level.parLines})!`
                  : `Dungeon cleared in ${runResult?.codeLinesUsed} lines! Try ≤ ${level.parLines} lines for ★★★.`}
              </p>
              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={!isLast && nextLock !== null}
                  onClick={() => {
                    if (!isLast) {
                      setCurrentIdx((i) => i + 1);
                    } else {
                      toast.success('You conquered all 12 Dungeons of Eldergard! ⚔️🏆');
                      setShowVictoryModal(false);
                    }
                  }}
                  className="w-full py-3.5 rounded-xl bg-[#4f9f44] hover:bg-[#438a39] disabled:opacity-40 text-white font-black text-sm shadow-lg"
                >
                  {isLast
                    ? '🏆 Campaign Complete!'
                    : nextLock
                    ? '🔒 Next Chamber Locked'
                    : `Next Chamber: Lv ${level.id + 1} →`}
                </button>
                <button
                  type="button"
                  onClick={() => setShowVictoryModal(false)}
                  className="w-full py-2 text-amber-200/70 hover:text-white font-bold text-xs"
                >
                  Inspect Replay Timeline
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CodeDungeon;
