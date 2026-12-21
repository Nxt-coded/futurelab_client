import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import toast from 'react-hot-toast';
import { useClassroomCourse } from '../../hooks/useClassroomCourse';
import ClassroomHeaderBar from '../Classroom/ClassroomHeaderBar';
import {
  ConceptLevelDef,
  SimSnapshot,
  runConceptLevel,
} from './conceptQuest/engine';
import { CONCEPT_BADGES, CONCEPT_LEVELS } from './conceptQuest/levels';
import ConceptWorldCanvas from './conceptQuest/ConceptWorldCanvas';

interface ConceptQuestProps {
  levelRange?: [number, number]; // Inclusive 1-based range e.g. [1, 6]
  partLabel?: string;
}

function buildInitialSnapshot(level: ConceptLevelDef): SimSnapshot {
  return {
    botX: level.start.x,
    botY: level.start.y,
    botDir: level.start.dir,
    battery: level.battery ?? 5,
    parcels: level.parcels.map((p) => ({ ...p, collected: false })),
    bridges: (level.bridges || []).map((b) => ({ ...b })),
    hazards: (level.hazards || []).map((h) => ({ ...h })),
    pads: (level.pads || []).map((p) => ({ ...p, triggered: false })),
    logs: [],
  };
}

type TypingMode = 'standard' | 'min_adv' | 'super_adv';

const ConceptQuest: React.FC<ConceptQuestProps> = ({ levelRange, partLabel }) => {
  const classroom = useClassroomCourse('conceptquest', CONCEPT_LEVELS.length);
  const minIdx = levelRange ? Math.max(0, levelRange[0] - 1) : 0;
  const maxIdx = levelRange
    ? Math.min(CONCEPT_LEVELS.length - 1, levelRange[1] - 1)
    : CONCEPT_LEVELS.length - 1;

  const [currentIdx, setCurrentIdx] = useState<number>(minIdx);
  const level = CONCEPT_LEVELS[currentIdx];

  const typingModeStorageKey = `fl_conceptquest_typing_mode_${classroom.userInfo.id}`;
  const [typingMode, setTypingMode] = useState<TypingMode>(() => {
    const saved = localStorage.getItem(typingModeStorageKey);
    if (saved === 'standard' || saved === 'min_adv' || saved === 'super_adv') return saved;
    // Migrate legacy boolean key if present
    const legacy = localStorage.getItem(`fl_conceptquest_adv_mode_${classroom.userInfo.id}`);
    return legacy === 'true' ? 'super_adv' : 'standard';
  });
  const isTypeOnlyMode = typingMode !== 'standard';

  const [code, setCode] = useState<string>(() =>
    typingMode !== 'standard' ? '' : level.starterCode
  );
  const [snapshot, setSnapshot] = useState<SimSnapshot>(() => buildInitialSnapshot(level));
  const [isRunning, setIsRunning] = useState(false);
  const [fastMode, setFastMode] = useState(false);
  const [activeLine, setActiveLine] = useState<number | null>(null);
  const [errorLine, setErrorLine] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hintTier, setHintTier] = useState<0 | 1 | 2 | 3>(0);
  const [showLevelModal, setShowLevelModal] = useState(false);
  const [resultModal, setResultModal] = useState<{
    stars: 1 | 2 | 3;
    usedConcept: boolean;
    statementCount: number;
    feedback: string;
    badgeEarned?: string;
    solvedMode?: TypingMode;
  } | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const levelStartRef = useRef<number>(Date.now());
  const playbackCancelRef = useRef<boolean>(false);

  const selectTypingMode = (next: TypingMode) => {
    if (next === typingMode) return;
    setTypingMode(next);
    localStorage.setItem(typingModeStorageKey, next);
    if (next === 'standard') {
      if (!code.trim()) setCode(level.starterCode);
      toast('Guided Mode — Command chips are clickable.');
    } else if (next === 'min_adv') {
      if (code.trim() === level.starterCode.trim()) setCode('');
      if (hintTier === 3) setHintTier(2);
      toast('⌨️ Min-Adv Mode — Commands shown as read-only reference; type them yourself!', {
        duration: 3000,
      });
    } else {
      if (code.trim() === level.starterCode.trim()) setCode('');
      if (hintTier === 3) setHintTier(2);
      toast('🔥 Super Adv Mode — Commands hidden! Pure type-from-memory coding.', {
        duration: 3000,
      });
    }
  };

  // Reset stage when switching levels
  useEffect(() => {
    playbackCancelRef.current = true;
    setCode(isTypeOnlyMode ? '' : level.starterCode);
    setSnapshot(buildInitialSnapshot(level));
    setIsRunning(false);
    setActiveLine(null);
    setErrorLine(null);
    setErrorMsg(null);
    setHintTier(0);
    setResultModal(null);
    levelStartRef.current = Date.now();
  }, [currentIdx, level]);

  // Enforce teacher pacing cap live if lowered below active level
  useEffect(() => {
    if (
      !classroom.userInfo.isStaff &&
      classroom.pacing.maxUnlockedLevel !== null &&
      level.id > classroom.pacing.maxUnlockedLevel
    ) {
      const clampedIdx = Math.max(
        minIdx,
        Math.min(maxIdx, classroom.pacing.maxUnlockedLevel - 1)
      );
      setCurrentIdx(clampedIdx);
    }
  }, [classroom.pacing.maxUnlockedLevel, classroom.userInfo.isStaff, level.id, minIdx, maxIdx]);

  const handleReset = () => {
    playbackCancelRef.current = true;
    setIsRunning(false);
    setActiveLine(null);
    setErrorLine(null);
    setErrorMsg(null);
    setResultModal(null);
    setSnapshot(buildInitialSnapshot(level));
  };

  const insertToken = (token: string) => {
    if (isTypeOnlyMode) return;
    const el = textareaRef.current;
    if (!el) {
      setCode((prev) => (prev ? `${prev.trimEnd()}\n${token}` : token));
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const before = code.slice(0, start);
    const after = code.slice(end);
    const prefix = before.length > 0 && !before.endsWith('\n') && !before.endsWith(' ') ? '\n' : '';
    const nextCode = before + prefix + token + after;
    setCode(nextCode);
    setTimeout(() => {
      el.focus();
      const caret = start + prefix.length + token.length;
      el.setSelectionRange(caret, caret);
    }, 0);
  };

  const handleRun = async () => {
    if (isRunning) return;
    playbackCancelRef.current = false;
    setIsRunning(true);
    setErrorMsg(null);
    setErrorLine(null);
    setResultModal(null);
    setSnapshot(buildInitialSnapshot(level));

    const exec = runConceptLevel(level, code);

    // Animate trace frames smoothly
    const delayMs = fastMode ? 120 : 280;
    for (const frame of exec.frames) {
      if (playbackCancelRef.current) return;
      setActiveLine(frame.line);
      setSnapshot(frame.snapshot);
      await new Promise((r) => setTimeout(r, delayMs));
    }

    if (playbackCancelRef.current) return;
    setActiveLine(null);
    setSnapshot(exec.finalSnapshot);
    setIsRunning(false);

    const elapsedSec = Math.max(1, Math.round((Date.now() - levelStartRef.current) / 1000));
    const usedTargetConcept = exec.detectedConcepts.includes(level.concept);

    if (!exec.passed) {
      setErrorMsg(exec.error || 'Mission incomplete — check your code and try again!');
      setErrorLine(exec.errorLine);
      await classroom.recordAttempt({
        levelNumber: level.id,
        levelTitle: level.title,
        concept: level.conceptLabel,
        passed: false,
        code,
        statementCount: exec.statementCount,
        parStatements: level.parStatements,
        requiresConcept: true,
        usedTargetConcept,
        hintsUsed: hintTier,
        timeSpentSec: elapsedSec,
        error: exec.error || 'Incomplete mission',
      });
      levelStartRef.current = Date.now();
      return;
    }

    // Compute 1-3 stars using authoritative AST concept verification + par statement count
    let earnedStars: 1 | 2 | 3 = 1;
    let feedback = `Solved! Use ${level.conceptLabel} to unlock ★★ and ★★★.`;
    if (usedTargetConcept && exec.statementCount <= level.parStatements) {
      earnedStars = 3;
      feedback = `Masterful ${level.conceptLabel} solution in ${exec.statementCount} statements!`;
    } else if (usedTargetConcept) {
      earnedStars = 2;
      feedback = `Great ${level.conceptLabel} usage! Trim your code to ≤ ${level.parStatements} lines for ★★★.`;
    }

    // Check if this completes the 2-level concept badge
    const conceptLevels = CONCEPT_LEVELS.filter((l) => l.concept === level.concept);
    const otherLevelsDone = conceptLevels
      .filter((l) => l.id !== level.id)
      .every((l) => (classroom.progressByLevel[l.id]?.bestStars || 0) >= 2);
    const badgeEarned =
      earnedStars >= 2 && otherLevelsDone ? level.conceptLabel : undefined;

    if (earnedStars === 3 || badgeEarned) {
      confetti({ particleCount: 70, spread: 65, origin: { y: 0.65 } });
    }

    setResultModal({
      stars: earnedStars,
      usedConcept: usedTargetConcept,
      statementCount: exec.statementCount,
      feedback,
      badgeEarned,
      solvedMode: typingMode,
    });

    await classroom.recordAttempt({
      levelNumber: level.id,
      levelTitle: level.title,
      concept: level.conceptLabel,
      passed: true,
      code,
      statementCount: exec.statementCount,
      parStatements: level.parStatements,
      requiresConcept: true,
      usedTargetConcept,
      hintsUsed: hintTier,
      timeSpentSec: elapsedSec,
    });
    levelStartRef.current = Date.now();
  };

  const maxHintTier: 2 | 3 = !isTypeOnlyMode && classroom.pacing.superHintsEnabled ? 3 : 2;

  const handleRequestHint = () => {
    if (hintTier < maxHintTier) {
      setHintTier((prev) => Math.min(maxHintTier, prev + 1) as 0 | 1 | 2 | 3);
    }
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    const start = el.selectionStart;
    const end = el.selectionEnd;

    if (e.key === 'Tab') {
      e.preventDefault();
      const next = code.slice(0, start) + '  ' + code.slice(end);
      setCode(next);
      setTimeout(() => {
        el.selectionStart = el.selectionEnd = start + 2;
      }, 0);
      return;
    }

    if (e.key === 'Enter') {
      const lineStart = code.lastIndexOf('\n', start - 1) + 1;
      const currentLine = code.slice(lineStart, start);
      const indentMatch = currentLine.match(/^(\s*)/);
      const baseIndent = indentMatch ? indentMatch[1] : '';
      const extraIndent = currentLine.trimEnd().endsWith(':') ? '  ' : '';
      if (baseIndent || extraIndent) {
        e.preventDefault();
        const insert = '\n' + baseIndent + extraIndent;
        const next = code.slice(0, start) + insert + code.slice(end);
        setCode(next);
        setTimeout(() => {
          el.selectionStart = el.selectionEnd = start + insert.length;
        }, 0);
      }
    }
  };

  const isLastInPart = currentIdx >= maxIdx;
  const nextLevelLockReason = !isLastInPart
    ? classroom.getLevelLockReason(level.id + 1)
    : null;
  const partLevels = CONCEPT_LEVELS.slice(minIdx, maxIdx + 1);
  const codeLines = code.split('\n');

  return (
    <div className="flex flex-col w-full max-w-7xl mx-auto">
      {/* Classroom Layer Bar */}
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

      {/* 9-Concept Gamified Mastery Badge Bar */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 mb-3 overflow-x-auto">
        <div className="flex items-center justify-between gap-2 mb-2 px-1 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400">
              9 Core Coding Concepts
            </span>
            {partLabel && (
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                {partLabel}
              </span>
            )}
            {/* 3-Tier Typing Mode Switcher: Guided | Min-Adv | Super Adv */}
            <div className="flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-800">
              {(
                [
                  {
                    id: 'standard' as TypingMode,
                    label: 'Guided',
                    title: 'Guided Mode: Clickable command helper chips enabled',
                    activeClass: 'bg-indigo-600 text-white',
                  },
                  {
                    id: 'min_adv' as TypingMode,
                    label: '⌨️ Min-Adv',
                    title: 'Min-Adv Mode: Commands displayed as read-only reference — type them manually (no clicking or paste)',
                    activeClass: 'bg-amber-400 text-amber-950',
                  },
                  {
                    id: 'super_adv' as TypingMode,
                    label: '🔥 Super Adv',
                    title: 'Super Adv Mode: Commands completely hidden — pure from-memory typing (no paste)',
                    activeClass: 'bg-orange-500 text-orange-950',
                  },
                ]
              ).map((modeOpt) => (
                <button
                  key={modeOpt.id}
                  type="button"
                  onClick={() => selectTypingMode(modeOpt.id)}
                  title={modeOpt.title}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider transition ${
                    typingMode === modeOpt.id
                      ? `${modeOpt.activeClass} shadow`
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {modeOpt.label}
                </button>
              ))}
            </div>
          </div>
          <span className="text-[11px] font-bold text-slate-400">
            Mastered:{' '}
            <strong className="text-amber-400">
              {
                CONCEPT_BADGES.filter((b) =>
                  CONCEPT_LEVELS.filter((l) => l.concept === b.key).every(
                    (l) => (classroom.progressByLevel[l.id]?.bestStars || 0) >= 2
                  )
                ).length
              }
              /9
            </strong>
          </span>
        </div>

        <div className="flex items-center gap-2 min-w-max">
          {CONCEPT_BADGES.map((badge) => {
            const related = CONCEPT_LEVELS.filter((l) => l.concept === badge.key);
            const cleared = related.filter(
              (l) => (classroom.progressByLevel[l.id]?.bestStars || 0) >= 1
            ).length;
            const mastered = related.every(
              (l) => (classroom.progressByLevel[l.id]?.bestStars || 0) >= 2
            );
            const isCurrent = level.concept === badge.key;
            const firstLevel = related[0];
            const inCurrentPart =
              firstLevel && firstLevel.id - 1 >= minIdx && firstLevel.id - 1 <= maxIdx;
            const canJump =
              inCurrentPart && classroom.canAccessLevel(firstLevel.id);

            return (
              <button
                key={badge.key}
                type="button"
                disabled={!canJump}
                onClick={() => canJump && setCurrentIdx(firstLevel.id - 1)}
                title={`${badge.label}: ${badge.tagline} (${cleared}/${related.length})`}
                className={`px-2.5 py-1.5 rounded-xl border text-left flex items-center gap-2 transition ${
                  mastered
                    ? 'bg-amber-400/20 border-amber-400/60 text-amber-200 shadow-md shadow-amber-500/10'
                    : isCurrent
                    ? 'bg-indigo-600/30 border-indigo-400 text-white'
                    : cleared > 0
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                    : 'bg-slate-950/70 border-slate-800 text-slate-400'
                } ${canJump ? 'hover:border-indigo-400 cursor-pointer' : 'opacity-65 cursor-default'}`}
              >
                <span className="text-base leading-none">{badge.icon}</span>
                <div>
                  <div className="text-[11px] font-black leading-tight flex items-center gap-1">
                    {badge.label}
                    {mastered && <span className="text-amber-400">✓</span>}
                  </div>
                  <div className="text-[9px] font-mono opacity-75">
                    {cleared}/{related.length} cleared
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split-Screen Game Arena */}
      <div className="grid grid-cols-1 lg:grid-cols-12 bg-slate-950 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl relative min-h-[650px]">
        {/* LEVEL SELECTOR MODAL */}
        {showLevelModal && (
          <div className="absolute inset-0 bg-slate-950/95 backdrop-blur-xl z-[200] p-6 flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
              <div>
                <h3 className="text-2xl font-black text-white">Concept Quest — Mission Map</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Each of the 9 concepts has 5 progressive challenges (45 total). Earn ★★+ on all 5 to claim the Concept Badge!
                </p>
              </div>
              <button
                onClick={() => setShowLevelModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold hover:bg-slate-700"
              >
                ✕ Close
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 overflow-y-auto pr-1">
              {partLevels.map((lvl) => {
                const lockReason = classroom.getLevelLockReason(lvl.id);
                const unlocked = lockReason === null;
                const rec = classroom.progressByLevel[lvl.id];
                const best = rec?.bestStars || 0;
                const isActive = lvl.id === level.id;
                return (
                  <button
                    key={lvl.id}
                    disabled={!unlocked}
                    title={lockReason || `${lvl.conceptLabel}: ${lvl.title}`}
                    onClick={() => {
                      setCurrentIdx(lvl.id - 1);
                      setShowLevelModal(false);
                    }}
                    className={`p-3 rounded-2xl border text-left flex flex-col justify-between h-28 transition ${
                      isActive
                        ? 'bg-indigo-600/30 border-indigo-400'
                        : unlocked
                        ? 'bg-slate-900 border-slate-800 hover:border-indigo-500/60'
                        : 'bg-slate-950 border-slate-900 opacity-45 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-[10px] font-mono font-black text-slate-400">
                        LVL {lvl.id}
                      </span>
                      {unlocked ? (
                        <span className="text-[11px] tracking-tighter">
                          {[1, 2, 3].map((s) => (
                            <span
                              key={s}
                              className={best >= s ? 'text-amber-400' : 'text-slate-700'}
                            >
                              ★
                            </span>
                          ))}
                        </span>
                      ) : (
                        <span className="text-xs">🔒</span>
                      )}
                    </div>
                    <div>
                      <div className="text-xs font-black text-white leading-tight line-clamp-2">
                        {lvl.title}
                      </div>
                      <span className="text-[9px] font-bold text-indigo-400 uppercase mt-1 block">
                        {lvl.conceptLabel}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* LEFT COLUMN: WORLD CANVAS + MISSION BRIEF */}
        <div className="lg:col-span-7 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-800">
          {/* Mission Top Bar */}
          <div className="p-4 bg-slate-900/80 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-lg bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 text-[10px] font-black uppercase tracking-wider">
                  Concept: {level.conceptLabel}
                </span>
                <div className="flex items-center bg-slate-950 rounded-lg border border-slate-800 px-1.5 py-0.5">
                  <button
                    onClick={() => setCurrentIdx((i) => Math.max(minIdx, i - 1))}
                    disabled={currentIdx <= minIdx}
                    className="px-1.5 text-xs font-bold text-slate-400 hover:text-white disabled:opacity-30"
                  >
                    ◄
                  </button>
                  <button
                    onClick={() => setShowLevelModal(true)}
                    className="px-2 text-[10px] font-black uppercase tracking-wider text-slate-200 hover:text-indigo-400"
                  >
                    Level {level.id}/{maxIdx + 1} ▾
                  </button>
                  <button
                    onClick={() => setCurrentIdx((i) => Math.min(maxIdx, i + 1))}
                    disabled={isLastInPart || nextLevelLockReason !== null}
                    title={nextLevelLockReason || 'Next Level'}
                    className="px-1.5 text-xs font-bold text-slate-400 hover:text-white disabled:opacity-30"
                  >
                    ►
                  </button>
                </div>
              </div>
              <h2 className="text-xl font-black text-white mt-1">{level.title}</h2>
            </div>

            {/* Best Stars on Current Level */}
            <div className="flex items-center gap-1 bg-slate-950/70 px-3 py-1.5 rounded-xl border border-slate-800">
              {[1, 2, 3].map((s) => (
                <span
                  key={s}
                  className={`text-xl ${
                    (classroom.progressByLevel[level.id]?.bestStars || 0) >= s
                      ? 'text-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.5)]'
                      : 'text-slate-800'
                  }`}
                >
                  ★
                </span>
              ))}
            </div>
          </div>

          {/* 2D Animated River-Bridge Stage */}
          <div className="flex-1 min-h-[340px]">
            <ConceptWorldCanvas level={level} snapshot={snapshot} isRunning={isRunning} />
          </div>

          {/* Mission Prompt + Graduated 3-Tier Hint Drawer */}
          <div className="p-4 bg-slate-900/90 border-t border-slate-800 space-y-2.5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <span className="text-lg shrink-0">🎯</span>
                <p className="text-xs md:text-sm text-slate-200 font-medium leading-relaxed">
                  {level.mission}
                </p>
              </div>
              <button
                type="button"
                onClick={handleRequestHint}
                disabled={hintTier >= maxHintTier}
                className="shrink-0 px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-40 border border-amber-500/40 text-amber-300 text-[11px] font-black transition"
              >
                💡 {hintTier === 0 ? 'Hint' : `Hint ${hintTier}/${maxHintTier}`}
              </button>
            </div>

            {hintTier > 0 && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-100 space-y-1">
                <div className="text-[10px] font-black uppercase tracking-widest text-amber-400">
                  {hintTier === 1
                    ? 'Hint 1 · Nudge'
                    : hintTier === 2
                    ? `Hint 2 · ${level.conceptLabel} Tip`
                    : 'Hint 3 · Super Hint (Worked Pattern)'}
                </div>
                <pre className="whitespace-pre-wrap font-sans leading-relaxed">
                  {level.hints[hintTier - 1]}
                </pre>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: PYTHON CODE EDITOR + HELPER TOKENS + CONTROLS */}
        <div className="lg:col-span-5 flex flex-col bg-slate-950 relative">
          {/* Victory / Star Result Modal */}
          {resultModal && (
            <div className="absolute inset-0 bg-slate-950/95 backdrop-blur-xl z-[100] flex flex-col items-center justify-center p-8 text-center">
              <div className="text-5xl mb-3">{resultModal.badgeEarned ? '🏅' : '🏆'}</div>
              <h3 className="text-2xl font-black text-white">
                {resultModal.badgeEarned
                  ? `${resultModal.badgeEarned} Mastered!`
                  : 'Challenge Complete!'}
              </h3>
              <div className="flex items-center gap-2 flex-wrap justify-center mt-2 mb-4">
                <p className="text-[11px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 rounded-full">
                  {resultModal.stars === 3
                    ? '100% · Optimal 3 Stars'
                    : resultModal.stars === 2
                    ? '80% · Concept Verified'
                    : '30% · Solved'}
                </p>
                {resultModal.solvedMode === 'min_adv' && (
                  <span className="text-[11px] font-black uppercase tracking-widest text-amber-300 bg-amber-500/15 border border-amber-400/40 px-3 py-1 rounded-full">
                    ⌨️ Min-Adv Clear
                  </span>
                )}
                {resultModal.solvedMode === 'super_adv' && (
                  <span className="text-[11px] font-black uppercase tracking-widest text-orange-300 bg-orange-500/15 border border-orange-400/40 px-3 py-1 rounded-full">
                    🔥 Super Adv Clear
                  </span>
                )}
              </div>

              <div className="flex gap-3 mb-4">
                {[1, 2, 3].map((s) => (
                  <span
                    key={s}
                    className={`text-4xl ${
                      resultModal.stars >= s
                        ? 'text-amber-400 drop-shadow-[0_0_12px_rgba(251,191,36,0.6)]'
                        : 'text-slate-800'
                    }`}
                  >
                    ★
                  </span>
                ))}
              </div>

              <p className="text-xs text-slate-300 max-w-xs leading-relaxed mb-5">
                {resultModal.feedback}
              </p>

              {nextLevelLockReason && !isLastInPart && (
                <div className="mb-4 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-bold max-w-xs">
                  🔒 {nextLevelLockReason}
                </div>
              )}

              <div className="w-full max-w-xs space-y-2.5">
                <button
                  disabled={!isLastInPart && nextLevelLockReason !== null}
                  onClick={() => {
                    if (!isLastInPart) setCurrentIdx((i) => i + 1);
                    else toast.success(partLabel ? `${partLabel} Complete!` : 'All 45 Concept Quest Levels Complete!');
                  }}
                  className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-black rounded-2xl uppercase tracking-wider text-xs shadow-lg shadow-emerald-500/25 transition"
                >
                  {!isLastInPart
                    ? nextLevelLockReason
                      ? 'Next Level Locked'
                      : 'Next Challenge →'
                    : '✓ Part Complete!'}
                </button>
                <button
                  onClick={() => setResultModal(null)}
                  className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs"
                >
                  {resultModal.stars < 3 ? 'Improve for ★★★' : 'Review My Code'}
                </button>
              </div>
            </div>
          )}

          {/* Editor Header */}
          <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              <span className="ml-2 font-mono text-[11px] font-bold text-slate-400">
                kibo_level_{level.id}.py
              </span>
              {typingMode === 'min_adv' && (
                <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[9px] font-black uppercase tracking-wider">
                  Min-Adv · Type Only
                </span>
              )}
              {typingMode === 'super_adv' && (
                <span className="px-2 py-0.5 rounded bg-orange-500/20 border border-orange-400/40 text-orange-300 text-[9px] font-black uppercase tracking-wider">
                  Super Adv · Blind
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono text-slate-500">
                Par: ≤ {level.parStatements} lines
              </span>
              <button
                type="button"
                onClick={() => setFastMode((v) => !v)}
                className={`px-2 py-0.5 rounded text-[10px] font-black border ${
                  fastMode
                    ? 'bg-indigo-600/30 border-indigo-400 text-indigo-200'
                    : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}
                title="Toggle playback speed"
              >
                {fastMode ? '2× Fast' : '1× Normal'}
              </button>
            </div>
          </div>

          {/* Code Input Area with Line Numbers + Active Line Highlight */}
          <div className="flex-1 flex relative overflow-hidden min-h-[260px]">
            <div className="w-10 bg-slate-900/60 border-r border-slate-800 pt-4 text-right pr-2 font-mono text-xs select-none">
              {Array.from({ length: Math.max(codeLines.length, 12) }).map((_, i) => {
                const ln = i + 1;
                const isActive = activeLine === ln;
                const isErr = errorLine === ln;
                return (
                  <div
                    key={ln}
                    className={`h-6 leading-6 ${
                      isErr
                        ? 'text-rose-400 font-black'
                        : isActive
                        ? 'text-emerald-400 font-black'
                        : 'text-slate-600'
                    }`}
                  >
                    {isActive ? '▶' : ln}
                  </div>
                );
              })}
            </div>

            <textarea
              ref={textareaRef}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={handleEditorKeyDown}
              onPaste={(e) => {
                if (isTypeOnlyMode) {
                  e.preventDefault();
                  toast.error(
                    `${typingMode === 'super_adv' ? '🔥 Super Adv' : '⌨️ Min-Adv'}: Paste is disabled — type the code yourself!`
                  );
                }
              }}
              onDrop={(e) => {
                if (isTypeOnlyMode) {
                  e.preventDefault();
                  toast.error(
                    `${typingMode === 'super_adv' ? '🔥 Super Adv' : '⌨️ Min-Adv'}: Drag-and-drop is disabled — type the code yourself!`
                  );
                }
              }}
              disabled={isRunning}
              spellCheck={false}
              placeholder={
                typingMode === 'super_adv'
                  ? '# Super Adv Mode — type your Python solution from memory (Tab to indent)...'
                  : typingMode === 'min_adv'
                  ? '# Min-Adv Mode — look at the reference commands below and type them manually...'
                  : '# Write Python commands for Kibo...'
              }
              className="flex-1 bg-transparent text-indigo-100 font-mono text-sm leading-6 p-4 focus:outline-none resize-none"
            />
          </div>

          {/* Inline Kid-Friendly Error Box */}
          {errorMsg && (
            <div className="mx-4 mb-3 p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200">
              <div className="font-black uppercase text-[10px] text-rose-400 mb-0.5">
                Check Your Code
              </div>
              {errorMsg}
            </div>
          )}

          {/* Bottom Command Panel — Adapts to Guided / Min-Adv / Super Adv */}
          {typingMode === 'super_adv' ? (
            <div className="px-4 py-3 bg-orange-500/10 border-t border-orange-500/30 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-orange-200 font-bold">
                <span>🔥</span>
                <span>
                  <strong className="text-orange-300">Super Adv Mode:</strong> Command hints hidden — pure from-memory typing (paste locked).
                </span>
              </div>
              <span className="text-[10px] font-mono text-orange-300/80 shrink-0">Tab = Indent</span>
            </div>
          ) : typingMode === 'min_adv' ? (
            <div className="px-4 py-3 bg-amber-500/5 border-t border-amber-500/30">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[9px] font-black uppercase tracking-widest text-amber-400">
                  ⌨️ Min-Adv Reference — Type These Manually (Click &amp; Paste Locked)
                </span>
                <span className="text-[10px] font-mono text-amber-300/75">Tab = Indent</span>
              </div>
              <div className="flex flex-wrap gap-1.5 select-none">
                {level.allowedTokens.map((tok) => (
                  <span
                    key={tok}
                    onClick={() =>
                      toast('⌨️ Min-Adv Mode: Look at the command and type it yourself!', {
                        id: 'min-adv-nudge',
                      })
                    }
                    title="Read-only reference — type this command in the editor"
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-dashed border-amber-500/40 text-amber-200/90 font-mono text-xs font-bold cursor-not-allowed flex items-center gap-1.5"
                  >
                    <span className="text-[10px] opacity-60">🔒</span>
                    <span>{tok.replace(/\n\s*/g, ' ↵')}</span>
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="px-4 py-3 bg-slate-900/80 border-t border-slate-800">
              <div className="text-[9px] font-black uppercase tracking-widest text-slate-500 mb-2">
                Tap to Insert Command
              </div>
              <div className="flex flex-wrap gap-1.5">
                {level.allowedTokens.map((tok) => (
                  <button
                    key={tok}
                    type="button"
                    disabled={isRunning}
                    onClick={() => insertToken(tok)}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-indigo-600/30 border border-slate-700 hover:border-indigo-400 text-indigo-200 font-mono text-xs font-bold transition active:scale-95"
                  >
                    {tok.replace(/\n\s*/g, ' ↵')}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={isRunning}
                  onClick={() => insertToken('  ')}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-mono text-xs font-bold"
                  title="Insert 2-space indent"
                >
                  ⇥ Indent
                </button>
              </div>
            </div>
          )}

          {/* RUN & RESET Bar */}
          <div className="p-4 bg-slate-900 border-t border-slate-800 flex items-center gap-3">
            <button
              type="button"
              onClick={handleRun}
              disabled={isRunning}
              className="flex-1 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-black uppercase tracking-widest text-xs shadow-xl shadow-emerald-500/20 flex items-center justify-center gap-2 transition active:scale-95"
            >
              <span>▶</span>
              <span>{isRunning ? 'Running...' : 'Run Code'}</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-black text-xs uppercase transition"
              title="Reset world state"
            >
              ↺ Reset
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConceptQuest;
