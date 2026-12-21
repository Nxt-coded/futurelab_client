import React, { useState, useEffect, useMemo, useRef } from 'react';
import DOMPurify from 'dompurify';
import confetti from 'canvas-confetti';
import toast from 'react-hot-toast';
import { useClassroomCourse } from '../../hooks/useClassroomCourse';
import ClassroomHeaderBar from '../Classroom/ClassroomHeaderBar';
import {
  HTML_RESCUE_LEVELS,
  RESCUE_BASE_CSS,
  evaluateHtmlRescue,
} from './webCraft/htmlRescueLevels';

const SANITIZE_RESCUE_CONFIG = {
  ALLOWED_TAGS: [
    'h1', 'h2', 'h3', 'h4', 'p', 'br', 'hr', 'strong', 'em', 'b', 'i', 'span',
    'div', 'section', 'article', 'header', 'footer', 'main', 'nav', 'aside',
    'ul', 'ol', 'li', 'a', 'img', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
    'form', 'label', 'input', 'button', 'details', 'summary',
    'svg', 'rect', 'circle', 'line', 'polygon', 'text',
  ],
  ALLOWED_ATTR: [
    'href', 'src', 'source', 'link', 'alt', 'title', 'type', 'value', 'required',
    'class', 'id', 'open', 'width', 'height', 'viewBox', 'x', 'y', 'fill',
    'stroke', 'stroke-width', 'rx', 'cx', 'cy', 'r',
  ],
  ALLOW_DATA_ATTR: false,
  ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto):|#|data:image\/svg\+xml)/i,
};

function buildSafeSrcDoc(rawHtml: string): string {
  const safeBody = DOMPurify.sanitize(rawHtml, SANITIZE_RESCUE_CONFIG);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>${RESCUE_BASE_CSS}</style>
</head>
<body>${safeBody}</body>
</html>`;
}

const HtmlSiteRescue: React.FC = () => {
  const classroom = useClassroomCourse('htmlrescue', HTML_RESCUE_LEVELS.length);
  const [currentIdx, setCurrentIdx] = useState(0);
  const level = HTML_RESCUE_LEVELS[currentIdx];

  const [code, setCode] = useState(level.buggyHtml);
  const [previewMode, setPreviewMode] = useState<'yours' | 'target' | 'split'>('yours');
  const [hintTier, setHintTier] = useState<0 | 1 | 2 | 3>(0);
  const [showCaseModal, setShowCaseModal] = useState(false);
  const [resultModal, setResultModal] = useState<{
    stars: 2 | 3;
    feedback: string;
  } | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const startTimeRef = useRef<number>(Date.now());

  useEffect(() => {
    setCode(level.buggyHtml);
    setHintTier(0);
    setResultModal(null);
    setPreviewMode('yours');
    startTimeRef.current = Date.now();
  }, [currentIdx, level]);

  const evaluation = useMemo(() => evaluateHtmlRescue(code, level), [code, level]);

  const studentSrcDoc = useMemo(() => buildSafeSrcDoc(code), [code]);
  const targetSrcDoc = useMemo(() => buildSafeSrcDoc(level.targetHtml), [level.targetHtml]);

  const modifiedLines = useMemo(() => {
    const orig = level.buggyHtml.split('\n');
    const curr = code.split('\n');
    const set = new Set<number>();
    curr.forEach((line, idx) => {
      if ((orig[idx] ?? '').trim() !== line.trim()) set.add(idx);
    });
    return set;
  }, [code, level.buggyHtml]);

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

  const handleVerifyRepair = async () => {
    const elapsedSec = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));

    if (!evaluation.passed) {
      toast.error(
        `Still broken! ${evaluation.passedCount}/${evaluation.totalCount} repair checks passing.`
      );
      await classroom.recordAttempt({
        levelNumber: level.id,
        levelTitle: level.title,
        concept: level.bugType,
        passed: false,
        code,
        statementCount: evaluation.editCount,
        parStatements: level.maxEdits,
        requiresConcept: false,
        usedTargetConcept: true,
        hintsUsed: hintTier,
        timeSpentSec: elapsedSec,
        error: `${evaluation.passedCount}/${evaluation.totalCount} HTML rescue checks passed`,
      });
      startTimeRef.current = Date.now();
      return;
    }

    const earnedStars: 2 | 3 = evaluation.withinBudget ? 3 : 2;
    const feedback =
      earnedStars === 3
        ? `Surgical repair! Fixed in ${evaluation.editCount}/${level.maxEdits} line edits for ★★★!`
        : `Website rescued! Fixed in ${evaluation.editCount} edits (budget was ${level.maxEdits} for ★★★).`;

    if (earnedStars === 3) {
      confetti({ particleCount: 70, spread: 60, origin: { y: 0.65 } });
    }
    setResultModal({ stars: earnedStars, feedback });

    await classroom.recordAttempt({
      levelNumber: level.id,
      levelTitle: level.title,
      concept: level.bugType,
      passed: true,
      code,
      statementCount: evaluation.editCount,
      parStatements: level.maxEdits,
      twoStarMaxStatements: level.maxEdits + 4,
      requiresConcept: false,
      usedTargetConcept: true,
      hintsUsed: hintTier,
      timeSpentSec: elapsedSec,
    });
    startTimeRef.current = Date.now();
  };

  const isLast = currentIdx >= HTML_RESCUE_LEVELS.length - 1;
  const nextLock = !isLast ? classroom.getLevelLockReason(level.id + 1) : null;
  const maxHintTier: 2 | 3 = classroom.pacing.superHintsEnabled ? 3 : 2;
  const rescuedCount = HTML_RESCUE_LEVELS.filter(
    (l) => (classroom.progressByLevel[l.id]?.bestStars || 0) > 0
  ).length;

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

      {/* Single Calm Dark-Slate Rescue Workbench */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl relative">
        {/* Clean Integrated Top Bar */}
        <div className="px-6 py-4 bg-slate-950/75 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🔧</span>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg font-black text-white leading-tight">HTML Site Rescue</h1>
              <span className="text-xs font-bold text-slate-500">·</span>
              <span className="text-xs font-bold text-emerald-400">
                {rescuedCount}/{HTML_RESCUE_LEVELS.length} Rescued
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-slate-900 rounded-xl border border-slate-800 p-0.5">
              <button
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                disabled={currentIdx === 0}
                className="px-2 py-1 text-xs font-bold text-slate-400 hover:text-white disabled:opacity-30"
              >
                ◄
              </button>
              <button
                onClick={() => setShowCaseModal(true)}
                className="px-2.5 py-1 text-xs font-bold text-white hover:text-indigo-300"
              >
                Case {level.id}/{HTML_RESCUE_LEVELS.length} ▾
              </button>
              <button
                onClick={() => setCurrentIdx((i) => Math.min(HTML_RESCUE_LEVELS.length - 1, i + 1))}
                disabled={isLast || nextLock !== null}
                className="px-2 py-1 text-xs font-bold text-slate-400 hover:text-white disabled:opacity-30"
              >
                ►
              </button>
            </div>
          </div>
        </div>

        {/* Case Selector Modal */}
        {showCaseModal && (
          <div className="absolute inset-0 bg-slate-950 z-[200] p-6 flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
              <div>
                <h3 className="text-xl font-black text-white">Select a Broken Website</h3>
                <p className="text-xs text-slate-400">
                  Compare the broken live webpage to the Target Blueprint and fix the HTML bug!
                </p>
              </div>
              <button
                onClick={() => setShowCaseModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold"
              >
                ✕ Close
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 overflow-y-auto pr-1">
              {HTML_RESCUE_LEVELS.map((l, idx) => {
                const lock = classroom.getLevelLockReason(l.id);
                const unlocked = lock === null;
                const best = classroom.progressByLevel[l.id]?.bestStars || 0;
                return (
                  <button
                    key={l.id}
                    disabled={!unlocked}
                    onClick={() => {
                      setCurrentIdx(idx);
                      setShowCaseModal(false);
                    }}
                    className={`p-4 rounded-2xl border text-left flex flex-col justify-between h-28 transition ${
                      idx === currentIdx
                        ? 'bg-indigo-600/20 border-indigo-400'
                        : unlocked
                        ? 'bg-slate-900 border-slate-800 hover:border-slate-600'
                        : 'bg-slate-950 border-slate-900 opacity-40 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-2xl">{l.icon}</span>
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
                        {l.id}. {l.title}
                      </div>
                      <span className="text-[10px] text-slate-400 block">{l.bugType}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Main 2-Column Layout: Inspect & Compare (Left) -> Surgical Patch (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[590px]">
          {/* LEFT: Symptom + Visual Preview Toggle + Repair Checklist */}
          <div className="lg:col-span-6 p-5 flex flex-col gap-4 border-b lg:border-b-0 lg:border-r border-slate-800">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="text-2xl">{level.icon}</span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-rose-400">
                        {level.bugType}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          level.severity === 'Critical'
                            ? 'bg-rose-500/15 text-rose-300'
                            : level.severity === 'Major'
                            ? 'bg-amber-500/15 text-amber-300'
                            : 'bg-sky-500/15 text-sky-300'
                        }`}
                      >
                        {level.severity}
                      </span>
                    </div>
                    <h2 className="text-lg font-black text-white leading-tight">
                      Case #{level.id}: {level.title}
                    </h2>
                  </div>
                </div>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3].map((s) => (
                    <span
                      key={s}
                      className={`text-lg ${
                        (classroom.progressByLevel[level.id]?.bestStars || 0) >= s
                          ? 'text-amber-400'
                          : 'text-slate-700'
                      }`}
                    >
                      ★
                    </span>
                  ))}
                </div>
              </div>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed">{level.symptom}</p>
            </div>

            {/* Live Webpage vs Target Blueprint Switcher */}
            <div className="rounded-2xl border border-slate-800 bg-slate-950 overflow-hidden">
              <div className="px-3.5 py-2 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-mono text-slate-400">
                  https://{level.urlSlug}.futurelab.site
                </span>
                <div className="flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setPreviewMode('yours')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                      previewMode === 'yours'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Live Page
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('target')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                      previewMode === 'target'
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Target Blueprint
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('split')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                      previewMode === 'split'
                        ? 'bg-slate-700 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Compare
                  </button>
                </div>
              </div>

              {previewMode === 'split' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-800">
                  <div>
                    <div className="px-3 py-1 bg-slate-900/50 text-[10px] font-bold uppercase tracking-wider text-indigo-300 border-b border-slate-800">
                      Your Live Page
                    </div>
                    <iframe
                      title="Your Live Webpage"
                      srcDoc={studentSrcDoc}
                      sandbox="allow-forms"
                      className="w-full h-[215px] bg-slate-950 border-0"
                    />
                  </div>
                  <div>
                    <div className="px-3 py-1 bg-slate-900/50 text-[10px] font-bold uppercase tracking-wider text-emerald-300 border-b border-slate-800">
                      Target Blueprint
                    </div>
                    <iframe
                      title="Target Blueprint"
                      srcDoc={targetSrcDoc}
                      sandbox="allow-forms"
                      className="w-full h-[215px] bg-slate-950 border-0"
                    />
                  </div>
                </div>
              ) : (
                <iframe
                  title={previewMode === 'target' ? 'Target Blueprint' : 'Your Live Webpage'}
                  srcDoc={previewMode === 'target' ? targetSrcDoc : studentSrcDoc}
                  sandbox="allow-forms"
                  className="w-full h-[230px] bg-slate-950 border-0"
                />
              )}
            </div>

            {/* Live Repair Diagnostic Checklist */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] font-bold text-slate-400">Repair Diagnostics</span>
                <span className="text-[11px] font-bold text-slate-400">
                  <strong className={evaluation.passed ? 'text-emerald-400' : 'text-white'}>
                    {evaluation.passedCount}/{evaluation.totalCount}
                  </strong>{' '}
                  fixed
                </span>
              </div>
              {evaluation.checks.map((chk) => (
                <div
                  key={chk.id}
                  className={`px-3 py-2 rounded-xl border text-xs flex items-center gap-2.5 transition ${
                    chk.passed
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                      : 'bg-slate-950/70 border-slate-800 text-slate-300'
                  }`}
                >
                  <span className="text-sm shrink-0">{chk.passed ? '✅' : '❌'}</span>
                  <span className="font-medium">{chk.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT: Clean Surgical HTML Patch Editor */}
          <div className="lg:col-span-6 flex flex-col bg-slate-950/60 relative">
            {/* Victory Overlay */}
            {resultModal && (
              <div className="absolute inset-0 bg-slate-950 z-[100] flex flex-col items-center justify-center p-8 text-center">
                <div className="text-5xl mb-3">🩺✨</div>
                <h3 className="text-2xl font-black text-white">Website Rescued!</h3>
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
                <p className="text-sm text-slate-300 max-w-xs mb-6 leading-relaxed">
                  {resultModal.feedback}
                </p>
                <div className="w-full max-w-xs space-y-2.5">
                  <button
                    disabled={!isLast && nextLock !== null}
                    onClick={() => {
                      if (!isLast) setCurrentIdx((i) => i + 1);
                      else {
                        toast.success('All 10 broken websites rescued! Certified HTML Debugger!');
                        setResultModal(null);
                      }
                    }}
                    className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-black rounded-2xl text-sm"
                  >
                    {isLast ? '🏆 All Cases Complete' : nextLock ? '🔒 Next Case Locked' : 'Next Broken Site →'}
                  </button>
                  <button
                    onClick={() => setResultModal(null)}
                    className="w-full py-2 text-slate-400 hover:text-white font-bold text-xs"
                  >
                    Inspect My Patch
                  </button>
                </div>
              </div>
            )}

            {/* Editor Header */}
            <div className="px-5 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-slate-300">
                  {level.urlSlug}.html
                </span>
                <span className="text-[11px] text-slate-500">· {level.missionNote}</span>
              </div>
              <span
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold shrink-0 ${
                  evaluation.withinBudget
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                }`}
              >
                Edits: {evaluation.editCount}/{level.maxEdits} (3★)
              </span>
            </div>

            {/* HTML Code Editor with Modified-Line Markers */}
            <div className="flex-1 flex overflow-hidden p-2 min-h-[280px]">
              <div className="w-12 pt-3 text-right pr-3 font-mono text-xs select-none">
                {Array.from({ length: Math.max(code.split('\n').length, 12) }).map((_, i) => {
                  const isMod = modifiedLines.has(i);
                  return (
                    <div
                      key={i}
                      className={`h-6 leading-6 flex items-center justify-end gap-1 ${
                        isMod ? 'text-amber-400 font-bold' : 'text-slate-600'
                      }`}
                    >
                      {isMod && <span className="text-[10px]">✎</span>}
                      <span>{i + 1}</span>
                    </div>
                  );
                })}
              </div>
              <textarea
                ref={textareaRef}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={handleKeyDown}
                spellCheck={false}
                className="flex-1 bg-transparent text-indigo-100 font-mono text-sm leading-6 p-3 pl-1 focus:outline-none resize-none"
              />
            </div>

            {/* Inline Hint */}
            {hintTier > 0 && (
              <div className="mx-5 mb-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-100">
                <div className="text-[10px] font-black uppercase tracking-wider text-amber-400 mb-1">
                  Diagnostic Hint {hintTier} of {maxHintTier}
                </div>
                <pre className="whitespace-pre-wrap font-sans leading-relaxed">
                  {level.hints[hintTier - 1]}
                </pre>
              </div>
            )}

            {/* Footer Controls */}
            <div className="p-5 border-t border-slate-800 bg-slate-900/50 space-y-3">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  disabled={hintTier >= maxHintTier}
                  onClick={() => setHintTier((t) => Math.min(maxHintTier, t + 1) as 0 | 1 | 2 | 3)}
                  className="text-xs font-bold text-amber-300 hover:text-amber-200 disabled:opacity-40"
                >
                  💡 {hintTier === 0 ? 'Need a Hint?' : `Next Hint (${hintTier}/${maxHintTier})`}
                </button>
                <button
                  type="button"
                  onClick={() => setCode(level.buggyHtml)}
                  className="text-xs font-bold text-slate-400 hover:text-white"
                >
                  ↺ Restore Broken HTML
                </button>
              </div>

              <button
                type="button"
                onClick={handleVerifyRepair}
                className={`w-full py-3.5 rounded-2xl font-black text-sm shadow-lg transition flex items-center justify-center gap-2 ${
                  evaluation.passed
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/20'
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/20'
                }`}
              >
                <span>🔧</span>
                <span>
                  {evaluation.passed
                    ? evaluation.withinBudget
                      ? 'Verify Repair (★★★ Ready!)'
                      : 'Verify Repair (★★ Ready!)'
                    : `Verify Repair (${evaluation.passedCount}/${evaluation.totalCount} Fixed)`}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HtmlSiteRescue;
