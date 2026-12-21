import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import toast from 'react-hot-toast';
import { useClassroomCourse } from '../../hooks/useClassroomCourse';
import ClassroomHeaderBar from '../Classroom/ClassroomHeaderBar';
import { DiagnosticRunResult, runBugDiagnostics } from './bugHospitalEngine';
import { BUG_HOSPITAL_CASES, countLineEdits } from './bugHospitalLevels';
import BugERMonitor from './BugERMonitor';

const BugHospital: React.FC = () => {
  const classroom = useClassroomCourse('bughospital', BUG_HOSPITAL_CASES.length);
  const [currentIdx, setCurrentIdx] = useState(0);
  const bugCase = BUG_HOSPITAL_CASES[currentIdx];

  const [code, setCode] = useState(bugCase.buggyCode);
  const [diagnostic, setDiagnostic] = useState<DiagnosticRunResult | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [hintTier, setHintTier] = useState<0 | 1 | 2 | 3>(0);
  const [showWardModal, setShowWardModal] = useState(false);
  const [resultModal, setResultModal] = useState<{
    stars: 1 | 2 | 3;
    rank: string;
    edits: number;
    feedback: string;
  } | null>(null);

  const levelStartRef = useRef<number>(Date.now());

  useEffect(() => {
    setCode(bugCase.buggyCode);
    setDiagnostic(runBugDiagnostics(bugCase.buggyCode, bugCase.testCases));
    setHintTier(0);
    setResultModal(null);
    levelStartRef.current = Date.now();
  }, [currentIdx, bugCase]);

  const currentEdits = countLineEdits(bugCase.buggyCode, code);
  const origLines = bugCase.buggyCode.split('\n');
  const curLines = code.split('\n');

  const handleRestoreBuggy = () => {
    setCode(bugCase.buggyCode);
    setDiagnostic(runBugDiagnostics(bugCase.buggyCode, bugCase.testCases));
    setResultModal(null);
    toast('Code reset to original.', { icon: '↺' });
  };

  const handleRunDiagnostics = async () => {
    if (isScanning) return;
    setIsScanning(true);
    setResultModal(null);

    await new Promise((r) => setTimeout(r, 200));
    const res = runBugDiagnostics(code, bugCase.testCases);
    setDiagnostic(res);
    setIsScanning(false);

    const elapsedSec = Math.max(1, Math.round((Date.now() - levelStartRef.current) / 1000));
    const edits = countLineEdits(bugCase.buggyCode, code);

    if (!res.allPassed) {
      await classroom.recordAttempt({
        levelNumber: bugCase.id,
        levelTitle: bugCase.patientName,
        concept: bugCase.bugType,
        passed: false,
        code,
        statementCount: edits,
        parStatements: bugCase.maxSurgicalEdits,
        requiresConcept: false,
        usedTargetConcept: true,
        hintsUsed: hintTier,
        timeSpentSec: elapsedSec,
        error: res.syntaxError || `${res.passedCount}/${res.totalCount} checks passed`,
      });
      levelStartRef.current = Date.now();
      return;
    }

    let earnedStars: 1 | 2 | 3 = 1;
    let rank = 'Junior Fixer';
    let feedback = `Fixed! Try solving it in ≤ ${bugCase.maxSurgicalEdits} edit${bugCase.maxSurgicalEdits === 1 ? '' : 's'} for ★★★.`;

    if (edits <= bugCase.maxSurgicalEdits) {
      earnedStars = 3;
      rank = 'Chief Surgeon';
      feedback = `Clean fix! You repaired ${bugCase.patientName} in just ${edits} edit${edits === 1 ? '' : 's'}!`;
      confetti({ particleCount: 70, spread: 60, origin: { y: 0.65 } });
    } else if (edits <= bugCase.maxSurgicalEdits + 2) {
      earnedStars = 2;
      rank = 'Code Doctor';
      feedback = `Nice fix in ${edits} edits! Try ≤ ${bugCase.maxSurgicalEdits} edit${bugCase.maxSurgicalEdits === 1 ? '' : 's'} for ★★★.`;
    }

    setResultModal({ stars: earnedStars, rank, edits, feedback });

    await classroom.recordAttempt({
      levelNumber: bugCase.id,
      levelTitle: bugCase.patientName,
      concept: bugCase.bugType,
      passed: true,
      code,
      statementCount: edits,
      parStatements: bugCase.maxSurgicalEdits,
      twoStarMaxStatements: bugCase.maxSurgicalEdits + 2,
      requiresConcept: false,
      usedTargetConcept: true,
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

  const maxHintTier: 2 | 3 = classroom.pacing.superHintsEnabled ? 3 : 2;
  const isLast = currentIdx >= BUG_HOSPITAL_CASES.length - 1;
  const nextLockReason = !isLast ? classroom.getLevelLockReason(bugCase.id + 1) : null;
  const healedCount = BUG_HOSPITAL_CASES.filter(
    (c) => (classroom.progressByLevel[c.id]?.bestStars || 0) > 0
  ).length;

  return (
    <div className="flex flex-col w-full max-w-6xl mx-auto">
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

      {/* Single Clean Workspace Card (No Extra Stacked Banners!) */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl relative">
        {/* Compact Integrated Top Bar */}
        <div className="px-6 py-4 bg-slate-950/70 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🏥</span>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-black text-white leading-tight">Bug Hospital</h1>
                <span className="text-xs font-bold text-slate-500">·</span>
                <span className="text-xs font-bold text-emerald-400">
                  {healedCount}/{BUG_HOSPITAL_CASES.length} Fixed
                </span>
              </div>
            </div>
          </div>

          {/* Simple Case Navigator */}
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-slate-900 rounded-xl border border-slate-800 p-1">
              <button
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                disabled={currentIdx === 0}
                className="px-2.5 py-1 text-xs font-bold text-slate-400 hover:text-white disabled:opacity-30"
              >
                ◄
              </button>
              <button
                onClick={() => setShowWardModal(true)}
                className="px-3 py-1 text-xs font-black text-white hover:text-cyan-300 transition"
              >
                Case {bugCase.id} of {BUG_HOSPITAL_CASES.length} ▾
              </button>
              <button
                onClick={() => setCurrentIdx((i) => Math.min(BUG_HOSPITAL_CASES.length - 1, i + 1))}
                disabled={isLast || nextLockReason !== null}
                className="px-2.5 py-1 text-xs font-bold text-slate-400 hover:text-white disabled:opacity-30"
              >
                ►
              </button>
            </div>

            <div className="flex items-center gap-0.5 bg-slate-900 px-2.5 py-1.5 rounded-xl border border-slate-800">
              {[1, 2, 3].map((s) => (
                <span
                  key={s}
                  className={`text-base ${
                    (classroom.progressByLevel[bugCase.id]?.bestStars || 0) >= s
                      ? 'text-amber-400'
                      : 'text-slate-700'
                  }`}
                >
                  ★
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Case Picker Modal */}
        {showWardModal && (
          <div className="absolute inset-0 bg-slate-950/95 backdrop-blur-xl z-[200] p-6 flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
              <div>
                <h3 className="text-xl font-black text-white">Choose a Broken Machine</h3>
                <p className="text-xs text-slate-400">Pick any unlocked case to debug.</p>
              </div>
              <button
                onClick={() => setShowWardModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold"
              >
                ✕ Close
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 overflow-y-auto pr-1">
              {BUG_HOSPITAL_CASES.map((c, idx) => {
                const lock = classroom.getLevelLockReason(c.id);
                const unlocked = lock === null;
                const best = classroom.progressByLevel[c.id]?.bestStars || 0;
                return (
                  <button
                    key={c.id}
                    disabled={!unlocked}
                    onClick={() => {
                      setCurrentIdx(idx);
                      setShowWardModal(false);
                    }}
                    className={`p-4 rounded-2xl border text-left flex flex-col justify-between h-28 transition ${
                      idx === currentIdx
                        ? 'bg-cyan-500/15 border-cyan-400'
                        : unlocked
                        ? 'bg-slate-900 border-slate-800 hover:border-slate-600'
                        : 'bg-slate-950 border-slate-900 opacity-40 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-2xl">{c.patientIcon}</span>
                      {unlocked ? (
                        <span className="text-xs">
                          {[1, 2, 3].map((s) => (
                            <span key={s} className={best >= s ? 'text-amber-400' : 'text-slate-700'}>
                              ★
                            </span>
                          ))}
                        </span>
                      ) : (
                        <span>🔒</span>
                      )}
                    </div>
                    <div>
                      <div className="text-xs font-black text-white line-clamp-1">
                        {c.id}. {c.patientName}
                      </div>
                      <span className="text-[10px] text-slate-400 block">{c.bugType}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Clean 2-Column Body: Left = The Problem, Right = Fix the Code */}
        <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
          {/* LEFT: Clear Problem Statement + Visual Gadget + Checks */}
          <div className="lg:col-span-6 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-800">
            <div className="px-6 pt-5 pb-2">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">{bugCase.patientIcon}</span>
                <h2 className="text-xl font-black text-white">{bugCase.patientName}</h2>
              </div>
              <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                {bugCase.symptom}{' '}
                <span className="text-cyan-300 font-semibold">{bugCase.mission}</span>
              </p>
            </div>

            <BugERMonitor bugCase={bugCase} diagnostic={diagnostic} isScanning={isScanning} />
          </div>

          {/* RIGHT: Clean Code Surgery Panel */}
          <div className="lg:col-span-6 flex flex-col bg-slate-950/60 relative">
            {/* Victory Overlay */}
            {resultModal && (
              <div className="absolute inset-0 bg-slate-950/95 backdrop-blur-xl z-[100] flex flex-col items-center justify-center p-8 text-center">
                <div className="text-5xl mb-3">✅</div>
                <h3 className="text-2xl font-black text-white">Machine Fixed!</h3>
                <span className="mt-2 mb-4 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-xs font-black">
                  {resultModal.rank} · {resultModal.edits} edit{resultModal.edits === 1 ? '' : 's'}
                </span>
                <div className="flex gap-3 mb-4">
                  {[1, 2, 3].map((s) => (
                    <span
                      key={s}
                      className={`text-4xl ${resultModal.stars >= s ? 'text-amber-400' : 'text-slate-800'}`}
                    >
                      ★
                    </span>
                  ))}
                </div>
                <p className="text-sm text-slate-300 max-w-xs leading-relaxed mb-6">
                  {resultModal.feedback}
                </p>
                <div className="w-full max-w-xs space-y-2.5">
                  <button
                    disabled={!isLast && nextLockReason !== null}
                    onClick={() => {
                      if (!isLast) setCurrentIdx((i) => i + 1);
                      else toast.success('All 12 machines fixed! Chief Surgeon Certified!');
                    }}
                    className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-black rounded-2xl text-sm"
                  >
                    {isLast ? '✓ All Cases Done!' : nextLockReason ? '🔒 Next Case Locked' : 'Next Case →'}
                  </button>
                  <button
                    onClick={() => setResultModal(null)}
                    className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs"
                  >
                    {resultModal.stars < 3 ? 'Try Again for ★★★' : 'See My Code'}
                  </button>
                </div>
              </div>
            )}

            {/* Simple Step Header */}
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-black text-white">✏️ Fix the Code</span>
                <span className="text-xs text-slate-500">({bugCase.bugType})</span>
              </div>
              <span
                className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                  currentEdits === 0
                    ? 'bg-slate-800 text-slate-400'
                    : currentEdits <= bugCase.maxSurgicalEdits
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-amber-500/15 text-amber-300'
                }`}
              >
                {currentEdits} / {bugCase.maxSurgicalEdits} edit{bugCase.maxSurgicalEdits === 1 ? '' : 's'}
              </span>
            </div>

            {/* Clean Large-Font Code Editor */}
            <div className="flex-1 flex relative overflow-hidden p-2">
              <div className="w-10 pt-4 text-right pr-3 font-mono text-sm select-none">
                {Array.from({ length: Math.max(curLines.length, 8) }).map((_, i) => {
                  const ln = i + 1;
                  const modified =
                    (curLines[i] ?? '').trimEnd() !== (origLines[i] ?? '').trimEnd();
                  const isErr = diagnostic?.errorLine === ln;
                  return (
                    <div
                      key={ln}
                      className={`h-7 leading-7 ${
                        isErr
                          ? 'text-rose-400 font-black'
                          : modified
                          ? 'text-emerald-400 font-black'
                          : 'text-slate-600'
                      }`}
                    >
                      {modified ? '✎' : ln}
                    </div>
                  );
                })}
              </div>
              <textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isScanning}
                spellCheck={false}
                className="flex-1 bg-transparent text-cyan-100 font-mono text-base leading-7 p-4 pl-2 focus:outline-none resize-none"
              />
            </div>

            {/* Syntax Error or Inline Hint Box (Right where user is looking!) */}
            {diagnostic?.syntaxError && (
              <div className="mx-5 mb-3 p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs text-rose-200 font-medium">
                ⚠️ {diagnostic.syntaxError}
              </div>
            )}

            {hintTier > 0 && (
              <div className="mx-5 mb-3 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-100 space-y-1">
                <div className="text-[10px] font-black uppercase tracking-wider text-amber-400">
                  Hint {hintTier} of {maxHintTier}
                </div>
                <pre className="whitespace-pre-wrap font-sans leading-relaxed">
                  {bugCase.hints[hintTier - 1]}
                </pre>
              </div>
            )}

            {/* Clean Footer Controls */}
            <div className="p-5 border-t border-slate-800 space-y-3 bg-slate-900/50">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  disabled={hintTier >= maxHintTier}
                  onClick={() => setHintTier((t) => Math.min(maxHintTier, t + 1) as 0 | 1 | 2 | 3)}
                  className="text-xs font-bold text-amber-300 hover:text-amber-200 disabled:opacity-40 flex items-center gap-1.5"
                >
                  <span>💡</span>
                  <span>{hintTier === 0 ? 'Need a Hint?' : `Next Hint (${hintTier}/${maxHintTier})`}</span>
                </button>
                <button
                  type="button"
                  onClick={handleRestoreBuggy}
                  className="text-xs font-bold text-slate-400 hover:text-white flex items-center gap-1"
                >
                  <span>↺</span>
                  <span>Reset Code</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleRunDiagnostics}
                disabled={isScanning}
                className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-black text-sm shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition active:scale-[0.99]"
              >
                <span>▶</span>
                <span>{isScanning ? 'Testing...' : 'Test My Fix'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BugHospital;
