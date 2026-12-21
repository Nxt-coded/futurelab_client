import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import toast from 'react-hot-toast';
import { useClassroomCourse } from '../../hooks/useClassroomCourse';
import ClassroomHeaderBar from '../Classroom/ClassroomHeaderBar';
import { DrumTrack, beatAudioSynth } from './codeBeats/audioSynth';
import {
  BEAT_STEPS,
  BeatGrid,
  compareBeatGrids,
  createEmptyBeatGrid,
  runBeatCode,
} from './codeBeats/beatEngine';
import { BEAT_LEVELS, FREE_JAM_STARTER } from './codeBeats/beatLevels';

const DRUM_ROWS: { key: DrumTrack; label: string; icon: string; activeBg: string }[] = [
  { key: 'kick', label: 'Kick', icon: '🥁', activeBg: 'bg-rose-500 border-rose-300 shadow-rose-500/40' },
  { key: 'snare', label: 'Snare', icon: '💥', activeBg: 'bg-amber-400 border-amber-200 shadow-amber-400/40' },
  { key: 'hihat', label: 'Hi-Hat', icon: '✨', activeBg: 'bg-cyan-400 border-cyan-200 shadow-cyan-400/40' },
  { key: 'shaker', label: 'Shaker', icon: '🪇', activeBg: 'bg-emerald-400 border-emerald-200 shadow-emerald-400/40' },
  { key: 'conga', label: 'Conga', icon: '🪘', activeBg: 'bg-orange-500 border-orange-300 shadow-orange-500/40' },
];

const CodeBeats: React.FC = () => {
  const classroom = useClassroomCourse('codebeats', BEAT_LEVELS.length);
  const [studioMode, setStudioMode] = useState<'missions' | 'freejam'>('missions');
  const [currentIdx, setCurrentIdx] = useState(0);
  const level = BEAT_LEVELS[currentIdx];

  const [code, setCode] = useState(level.starterCode);
  const [grid, setGrid] = useState<BeatGrid>(() => createEmptyBeatGrid(110));
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPreviewingTarget, setIsPreviewingTarget] = useState(false);
  const [playheadStep, setPlayheadStep] = useState<number>(-1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hintTier, setHintTier] = useState<0 | 1 | 2 | 3>(0);
  const [resultModal, setResultModal] = useState<{
    stars: 1 | 2 | 3;
    feedback: string;
  } | null>(null);

  const timerRef = useRef<number | null>(null);
  const levelStartRef = useRef<number>(Date.now());
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const stopPlayback = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsPlaying(false);
    setIsPreviewingTarget(false);
    setPlayheadStep(-1);
  };

  useEffect(() => {
    stopPlayback();
    if (studioMode === 'freejam') {
      setCode(FREE_JAM_STARTER);
      const parsed = runBeatCode(FREE_JAM_STARTER);
      setGrid(parsed.grid);
      setErrorMsg(null);
      setResultModal(null);
    } else {
      setCode(level.starterCode);
      setGrid(createEmptyBeatGrid(level.targetGrid.bpm));
      setErrorMsg(null);
      setHintTier(0);
      setResultModal(null);
      levelStartRef.current = Date.now();
    }
    return () => stopPlayback();
  }, [currentIdx, level, studioMode]);

  const playGridLoop = (targetToPlay: BeatGrid, loops = 2, preview = false) => {
    stopPlayback();
    setIsPlaying(true);
    setIsPreviewingTarget(preview);
    const stepMs = Math.round((60 / Math.max(60, targetToPlay.bpm)) * 500); // 8th-note steps
    let step = 0;
    const totalTicks = loops > 0 ? loops * BEAT_STEPS : Infinity;

    const triggerStep = (idx: number) => {
      const col = idx % BEAT_STEPS;
      setPlayheadStep(col);
      DRUM_ROWS.forEach((row) => {
        if (targetToPlay[row.key][col]) beatAudioSynth.playDrum(row.key);
      });
      const note = targetToPlay.synth[col];
      if (note) beatAudioSynth.playNote(note);
    };

    triggerStep(0);
    step = 1;

    timerRef.current = window.setInterval(() => {
      if (step >= totalTicks) {
        stopPlayback();
        return;
      }
      triggerStep(step);
      step++;
    }, stepMs);
  };

  const insertToken = (tok: string) => {
    const el = textareaRef.current;
    if (!el) {
      setCode((c) => `${c.trimEnd()}\n${tok}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const before = code.slice(0, start);
    const after = code.slice(end);
    const prefix = before.length > 0 && !before.endsWith('\n') && !before.endsWith(' ') ? '\n' : '';
    setCode(before + prefix + tok + after);
    setTimeout(() => {
      el.focus();
      const caret = start + prefix.length + tok.length;
      el.setSelectionRange(caret, caret);
    }, 0);
  };

  const handleRunAndPlay = async () => {
    setErrorMsg(null);
    setResultModal(null);
    const res = runBeatCode(code, studioMode === 'missions' ? level.targetGrid.bpm : 114);

    if (!res.ok) {
      setErrorMsg(res.error || 'Check your Python beat syntax!');
      return;
    }

    setGrid(res.grid);
    playGridLoop(res.grid, studioMode === 'freejam' ? 0 : 2, false);

    if (studioMode === 'freejam') {
      toast.success(`Groove live at ${res.grid.bpm} BPM!`, { icon: '🥁' });
      return;
    }

    // Check against target beat grid
    const cmp = compareBeatGrids(res.grid, level.targetGrid, Boolean(level.checkTempo));
    const elapsedSec = Math.max(1, Math.round((Date.now() - levelStartRef.current) / 1000));
    const usedConcept = res.detectedConcepts.includes(level.concept);

    if (!cmp.matched) {
      setErrorMsg(cmp.mismatchNote || 'Almost! Match every glowing target circle on the sequencer.');
      await classroom.recordAttempt({
        levelNumber: level.id,
        levelTitle: level.title,
        concept: level.conceptLabel,
        passed: false,
        code,
        statementCount: res.statementCount,
        parStatements: level.parStatements,
        requiresConcept: true,
        usedTargetConcept: usedConcept,
        hintsUsed: hintTier,
        timeSpentSec: elapsedSec,
        error: cmp.mismatchNote || 'Beat mismatch',
      });
      levelStartRef.current = Date.now();
      return;
    }

    let earnedStars: 1 | 2 | 3 = 1;
    let feedback = `Groove matched! Use ${level.conceptLabel} to earn ★★ or ★★★.`;
    if (usedConcept && res.statementCount <= level.parStatements) {
      earnedStars = 3;
      feedback = `Studio Platinum! Clean ${level.conceptLabel} beat in ${res.statementCount} statements!`;
      confetti({ particleCount: 70, spread: 65, origin: { y: 0.65 } });
    } else if (usedConcept) {
      earnedStars = 2;
      feedback = `Nice ${level.conceptLabel} groove! Trim to ≤ ${level.parStatements} lines for ★★★.`;
    }

    setResultModal({ stars: earnedStars, feedback });

    await classroom.recordAttempt({
      levelNumber: level.id,
      levelTitle: level.title,
      concept: level.conceptLabel,
      passed: true,
      code,
      statementCount: res.statementCount,
      parStatements: level.parStatements,
      requiresConcept: true,
      usedTargetConcept: usedConcept,
      hintsUsed: hintTier,
      timeSpentSec: elapsedSec,
    });
    levelStartRef.current = Date.now();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    if (e.key === 'Tab') {
      e.preventDefault();
      setCode(code.slice(0, start) + '  ' + code.slice(end));
      setTimeout(() => {
        el.selectionStart = el.selectionEnd = start + 2;
      }, 0);
    }
  };

  const isLast = currentIdx >= BEAT_LEVELS.length - 1;
  const nextLock = !isLast ? classroom.getLevelLockReason(level.id + 1) : null;
  const maxHintTier: 2 | 3 = classroom.pacing.superHintsEnabled ? 3 : 2;

  return (
    <div className="flex flex-col w-full max-w-7xl mx-auto">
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

      {/* Top Studio Header */}
      <div className="bg-slate-900/90 border border-fuchsia-500/30 rounded-2xl px-4 py-3 mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-fuchsia-500 to-indigo-600 flex items-center justify-center text-xl shadow-lg">
            🥁
          </div>
          <div>
            <h1 className="text-base font-black text-white tracking-tight">
              Code Beats — Python Rhythm &amp; Afrobeats Studio
            </h1>
            <p className="text-xs text-slate-400">
              Code loops, arrays, and functions to produce real beats offline in your browser!
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 bg-slate-950 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setStudioMode('missions')}
            className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase transition ${
              studioMode === 'missions'
                ? 'bg-fuchsia-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            🎯 10 Studio Missions
          </button>
          <button
            onClick={() => setStudioMode('freejam')}
            className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase transition ${
              studioMode === 'freejam'
                ? 'bg-emerald-500 text-emerald-950 shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            🎹 Free Jam Studio
          </button>
        </div>
      </div>

      {/* Main Split DAW Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 bg-slate-950 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl relative min-h-[620px]">
        {/* LEFT: Live 8-Step Neon Sequencer */}
        <div className="lg:col-span-7 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-800">
          {/* Mission / BPM Bar */}
          <div className="p-4 bg-slate-900/80 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
            {studioMode === 'missions' ? (
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-fuchsia-500/20 border border-fuchsia-500/40 text-fuchsia-300 text-[10px] font-black uppercase">
                    {level.conceptLabel}
                  </span>
                  <div className="flex items-center bg-slate-950 rounded-lg border border-slate-800 px-1.5 py-0.5">
                    <button
                      onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                      disabled={currentIdx === 0}
                      className="px-1.5 text-xs font-bold text-slate-400 hover:text-white disabled:opacity-30"
                    >
                      ◄
                    </button>
                    <span className="px-2 text-[10px] font-black uppercase text-slate-200">
                      Track {level.id}/{BEAT_LEVELS.length}
                    </span>
                    <button
                      onClick={() => setCurrentIdx((i) => Math.min(BEAT_LEVELS.length - 1, i + 1))}
                      disabled={isLast || nextLock !== null}
                      title={nextLock || 'Next Track'}
                      className="px-1.5 text-xs font-bold text-slate-400 hover:text-white disabled:opacity-30"
                    >
                      ►
                    </button>
                  </div>
                </div>
                <h2 className="text-xl font-black text-white mt-1">{level.title}</h2>
              </div>
            ) : (
              <div>
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-black uppercase">
                  Open Sandbox
                </span>
                <h2 className="text-xl font-black text-white mt-1">Free Afrobeats Jam</h2>
              </div>
            )}

            <div className="flex items-center gap-2">
              <span className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs font-black text-cyan-300">
                {grid.bpm} BPM
              </span>
              {studioMode === 'missions' && (
                <button
                  type="button"
                  onClick={() =>
                    isPreviewingTarget
                      ? stopPlayback()
                      : playGridLoop(level.targetGrid, 2, true)
                  }
                  className={`px-3 py-1.5 rounded-xl text-xs font-black border transition ${
                    isPreviewingTarget
                      ? 'bg-amber-400 text-amber-950 border-amber-200'
                      : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border-amber-500/30'
                  }`}
                >
                  {isPreviewingTarget ? '⏹ Stop Preview' : '🎧 Preview Target'}
                </button>
              )}
            </div>
          </div>

          {/* 8-Step DAW Matrix */}
          <div className="flex-1 p-5 flex flex-col justify-center bg-gradient-to-b from-slate-900/50 to-slate-950">
            {/* Step Numbers Header */}
            <div className="grid grid-cols-10 gap-2 mb-2 items-center">
              <div className="col-span-2 text-[10px] font-black uppercase tracking-widest text-slate-500">
                Instrument
              </div>
              {Array.from({ length: BEAT_STEPS }).map((_, step) => (
                <div
                  key={step}
                  className={`text-center font-mono text-xs font-black py-1 rounded-lg transition ${
                    playheadStep === step
                      ? 'bg-cyan-500/30 text-cyan-200 ring-1 ring-cyan-400'
                      : 'text-slate-500'
                  }`}
                >
                  {step}
                </div>
              ))}
            </div>

            {/* Drum Tracks */}
            <div className="space-y-2.5">
              {DRUM_ROWS.map((row) => (
                <div key={row.key} className="grid grid-cols-10 gap-2 items-center">
                  <button
                    type="button"
                    onClick={() => beatAudioSynth.playDrum(row.key)}
                    title={`Click to audition ${row.label}`}
                    className="col-span-2 flex items-center gap-2 px-2.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-left transition"
                  >
                    <span className="text-base">{row.icon}</span>
                    <span className="text-xs font-black text-slate-200 truncate">{row.label}</span>
                  </button>

                  {Array.from({ length: BEAT_STEPS }).map((_, step) => {
                    const isOn = grid[row.key][step];
                    const isTarget =
                      studioMode === 'missions' && level.targetGrid[row.key][step];
                    const isHead = playheadStep === step;

                    return (
                      <div
                        key={step}
                        className={`h-11 rounded-xl border-2 flex items-center justify-center transition-all relative ${
                          isOn
                            ? `${row.activeBg} shadow-lg ${isHead ? 'scale-110 brightness-125' : ''}`
                            : isHead
                            ? 'bg-cyan-500/10 border-cyan-500/40'
                            : 'bg-slate-900/80 border-slate-800'
                        }`}
                      >
                        {isTarget && !isOn && (
                          <div
                            className="w-4 h-4 rounded-full border-2 border-dashed border-amber-300/90 animate-pulse"
                            title={`Target ${row.label} hit on step ${step}`}
                          />
                        )}
                        {isOn && <div className="w-2.5 h-2.5 rounded-full bg-white/90" />}
                      </div>
                    );
                  })}
                </div>
              ))}

              {/* Synth / Kalimba Melody Row */}
              <div className="grid grid-cols-10 gap-2 items-center">
                <button
                  type="button"
                  onClick={() => beatAudioSynth.playNote('C4')}
                  className="col-span-2 flex items-center gap-2 px-2.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-left transition"
                >
                  <span className="text-base">🎹</span>
                  <span className="text-xs font-black text-slate-200 truncate">Synth</span>
                </button>
                {Array.from({ length: BEAT_STEPS }).map((_, step) => {
                  const note = grid.synth[step];
                  const targetNote =
                    studioMode === 'missions' ? level.targetGrid.synth[step] : null;
                  const isHead = playheadStep === step;

                  return (
                    <div
                      key={step}
                      className={`h-11 rounded-xl border-2 flex items-center justify-center font-mono text-[11px] font-black transition-all ${
                        note
                          ? `bg-indigo-500 border-indigo-300 text-white shadow-lg shadow-indigo-500/40 ${
                              isHead ? 'scale-110 brightness-125' : ''
                            }`
                          : isHead
                          ? 'bg-cyan-500/10 border-cyan-500/40 text-slate-500'
                          : 'bg-slate-900/80 border-slate-800 text-slate-500'
                      }`}
                    >
                      {note ? (
                        note
                      ) : targetNote ? (
                        <span className="text-amber-300/80 text-[10px] border border-dashed border-amber-400/60 px-1 rounded">
                          {targetNote}
                        </span>
                      ) : (
                        ''
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {studioMode === 'missions' && (
              <div className="mt-4 flex items-center gap-4 text-[11px] text-slate-400 justify-center">
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full border-2 border-dashed border-amber-300 inline-block" />
                  Target Beat to Match
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-rose-500 inline-block" />
                  Your Coded Beat
                </span>
              </div>
            )}
          </div>

          {/* Mission Prompt & Hints */}
          {studioMode === 'missions' && (
            <div className="p-4 bg-slate-900/90 border-t border-slate-800 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs md:text-sm text-slate-200 font-medium">
                  🎧 {level.mission}
                </p>
                <button
                  type="button"
                  disabled={hintTier >= maxHintTier}
                  onClick={() =>
                    setHintTier((h) => Math.min(maxHintTier, h + 1) as 0 | 1 | 2 | 3)
                  }
                  className="shrink-0 px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-40 border border-amber-500/40 text-amber-300 text-[11px] font-black"
                >
                  💡 {hintTier === 0 ? 'Hint' : `Hint ${hintTier}/${maxHintTier}`}
                </button>
              </div>
              {hintTier > 0 && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-100">
                  <pre className="whitespace-pre-wrap font-sans">{level.hints[hintTier - 1]}</pre>
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT: Python Beat Script Editor */}
        <div className="lg:col-span-5 flex flex-col bg-slate-950 relative">
          {/* Victory Modal */}
          {resultModal && studioMode === 'missions' && (
            <div className="absolute inset-0 bg-slate-950/95 backdrop-blur-xl z-[100] flex flex-col items-center justify-center p-8 text-center">
              <div className="text-5xl mb-3">🎵</div>
              <h3 className="text-2xl font-black text-white">Track Mastered!</h3>
              <div className="flex gap-3 my-4">
                {[1, 2, 3].map((s) => (
                  <span
                    key={s}
                    className={`text-4xl ${resultModal.stars >= s ? 'text-amber-400' : 'text-slate-800'}`}
                  >
                    ★
                  </span>
                ))}
              </div>
              <p className="text-xs text-slate-300 max-w-xs mb-6 leading-relaxed">
                {resultModal.feedback}
              </p>
              <div className="w-full max-w-xs space-y-2.5">
                <button
                  disabled={!isLast && nextLock !== null}
                  onClick={() => {
                    if (!isLast) setCurrentIdx((i) => i + 1);
                    else {
                      toast.success('All 10 Studio Missions cleared! Opening Free Jam Studio!');
                      setStudioMode('freejam');
                    }
                  }}
                  className="w-full py-3.5 bg-fuchsia-600 hover:bg-fuchsia-500 disabled:opacity-40 text-white font-black rounded-2xl uppercase tracking-wider text-xs"
                >
                  {isLast ? '🎹 Enter Free Jam Studio' : nextLock ? '🔒 Locked' : 'Next Track →'}
                </button>
                <button
                  onClick={() => setResultModal(null)}
                  className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs"
                >
                  Keep Jamming
                </button>
              </div>
            </div>
          )}

          <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
            <span className="font-mono text-[11px] font-bold text-fuchsia-300">
              {studioMode === 'freejam' ? 'my_afrobeat.py' : `track_${level.id}.py`}
            </span>
            {studioMode === 'missions' && (
              <span className="text-[10px] font-mono text-slate-500">
                Par: ≤ {level.parStatements} lines
              </span>
            )}
          </div>

          <textarea
            ref={textareaRef}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            placeholder="# Code your Python beat..."
            className="flex-1 min-h-[260px] bg-transparent text-indigo-100 font-mono text-sm leading-6 p-4 focus:outline-none resize-none"
          />

          {errorMsg && (
            <div className="mx-4 mb-3 p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200">
              <div className="font-black uppercase text-[10px] text-rose-400 mb-0.5">
                Studio Monitor
              </div>
              {errorMsg}
            </div>
          )}

          {/* Quick-Insert Chips */}
          <div className="px-4 py-3 bg-slate-900/80 border-t border-slate-800">
            <div className="text-[9px] font-black uppercase tracking-widest text-slate-500 mb-2">
              Tap to Insert Sound Command
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(studioMode === 'missions'
                ? level.allowedTokens
                : [
                    'drums.kick(0)',
                    'drums.snare(4)',
                    'drums.hihat(i)',
                    'drums.shaker(i)',
                    'drums.conga(2)',
                    'synth.play("C4", 0)',
                    'tempo(118)',
                  ]
              ).map((tok) => (
                <button
                  key={tok}
                  type="button"
                  onClick={() => insertToken(tok)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-fuchsia-600/30 border border-slate-700 hover:border-fuchsia-400 text-fuchsia-200 font-mono text-xs font-bold transition"
                >
                  {tok.replace(/\n\s*/g, ' ↵')}
                </button>
              ))}
            </div>
          </div>

          {/* Play / Stop Controls */}
          <div className="p-4 bg-slate-900 border-t border-slate-800 flex items-center gap-3">
            <button
              type="button"
              onClick={handleRunAndPlay}
              className="flex-1 py-3.5 rounded-2xl bg-gradient-to-r from-fuchsia-600 to-indigo-600 hover:from-fuchsia-500 hover:to-indigo-500 text-white font-black uppercase tracking-widest text-xs shadow-xl flex items-center justify-center gap-2 transition active:scale-95"
            >
              <span>▶</span>
              <span>{studioMode === 'freejam' ? 'Run & Loop Groove' : 'Run & Check Beat'}</span>
            </button>
            <button
              type="button"
              onClick={stopPlayback}
              disabled={!isPlaying}
              className="px-4 py-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-slate-200 font-black text-xs uppercase"
            >
              ⏹ Stop
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CodeBeats;
