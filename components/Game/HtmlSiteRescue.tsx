import React, { useState, useEffect, useMemo, useRef } from 'react';
import DOMPurify from 'dompurify';
import confetti from 'canvas-confetti';
import toast from 'react-hot-toast';
import { useClassroomCourse } from '../../hooks/useClassroomCourse';
import { useTheme } from '../../contexts/ThemeContext';
import ClassroomHeaderBar from '../Classroom/ClassroomHeaderBar';
import {
  HTML_RESCUE_LEVELS,
  RESCUE_WARDS,
  getRescuePreviewCss,
  evaluateHtmlRescue,
} from './webCraft/htmlRescueLevels';

const SANITIZE_RESCUE_CONFIG = {
  ALLOWED_TAGS: [
    'h1', 'h2', 'h3', 'h4', 'p', 'br', 'hr', 'strong', 'em', 'b', 'i', 'span', 'mark', 'time',
    'blockquote', 'cite', 'pre', 'code', 'figure', 'figcaption',
    'div', 'section', 'article', 'header', 'footer', 'main', 'nav', 'aside',
    'ul', 'ol', 'li', 'dl', 'dt', 'dd', 'a', 'img',
    'table', 'caption', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td',
    'form', 'fieldset', 'legend', 'label', 'input', 'textarea', 'select', 'option', 'button',
    'details', 'summary', 'progress', 'meter',
    'svg', 'rect', 'circle', 'line', 'polygon', 'text',
  ],
  ALLOWED_ATTR: [
    'href', 'target', 'rel', 'src', 'source', 'link', 'alt', 'title',
    'type', 'value', 'name', 'placeholder', 'required', 'min', 'max', 'low', 'high', 'optimum', 'rows', 'for', 'percent',
    'colspan', 'rowspan', 'datetime', 'aria-label',
    'class', 'id', 'open', 'width', 'height', 'viewBox', 'x', 'y', 'fill',
    'stroke', 'stroke-width', 'rx', 'cx', 'cy', 'r',
  ],
  ALLOW_DATA_ATTR: false,
  ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto|tel):|#|data:image\/svg\+xml)/i,
};

const QUICK_FIX_CHIPS: Record<number, string[]> = {
  1: ['</h1>', '<p>', '</p>'],
  2: ['</strong>'],
  3: ['href="#missions"'],
  4: ['src=', 'alt="Kibo Robot"'],
  5: ['<ul class="checklist">', '</ul>'],
  6: ['<th>', '</th>'],
  7: ['type="password"', 'required'],
  8: ['x="80"', 'x="160"'],
  9: ['<summary>', '</summary>'],
  10: ['href="#pricing"', '<button class="cta">', '</button>'],
};

function buildSafeSrcDoc(rawHtml: string, theme: 'dark' | 'light'): string {
  const safeBody = DOMPurify.sanitize(rawHtml, SANITIZE_RESCUE_CONFIG);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>${getRescuePreviewCss(theme)}</style>
</head>
<body>${safeBody}</body>
</html>`;
}

/**
 * Lightweight, safe HTML syntax highlighter for the VS Code-style backdrop
 */
function renderHighlightedHtmlLine(line: string): React.ReactNode {
  if (!line) return '\u00A0';
  const tokens: React.ReactNode[] = [];
  const tagRegex = /(<\/?[a-zA-Z][a-zA-Z0-9-]*)([^>]*?)(\/?>)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tagRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(
        <span key={key++} className="text-slate-100">
          {line.slice(lastIndex, match.index)}
        </span>
      );
    }

    const [, openTag, attrs, closeBracket] = match;
    tokens.push(
      <span key={key++} className="text-sky-400 font-semibold">
        {openTag}
      </span>
    );

    if (attrs) {
      const attrRegex = /(\s+[a-zA-Z-:]+)(=)?("[^"]*"|'[^']*')?/g;
      let attrLast = 0;
      let am: RegExpExecArray | null;
      while ((am = attrRegex.exec(attrs)) !== null) {
        if (am.index > attrLast) {
          tokens.push(
            <span key={key++} className="text-slate-300">
              {attrs.slice(attrLast, am.index)}
            </span>
          );
        }
        tokens.push(
          <span key={key++} className="text-amber-300">
            {am[1]}
          </span>
        );
        if (am[2]) {
          tokens.push(
            <span key={key++} className="text-slate-400">
              {am[2]}
            </span>
          );
        }
        if (am[3]) {
          tokens.push(
            <span key={key++} className="text-emerald-300">
              {am[3]}
            </span>
          );
        }
        attrLast = attrRegex.lastIndex;
      }
      if (attrLast < attrs.length) {
        tokens.push(
          <span key={key++} className="text-slate-300">
            {attrs.slice(attrLast)}
          </span>
        );
      }
    }

    tokens.push(
      <span key={key++} className="text-sky-400 font-semibold">
        {closeBracket}
      </span>
    );
    lastIndex = tagRegex.lastIndex;
  }

  if (lastIndex < line.length) {
    tokens.push(
      <span key={key++} className="text-slate-100">
        {line.slice(lastIndex)}
      </span>
    );
  }
  return tokens;
}

const HtmlSiteRescue: React.FC = () => {
  const classroom = useClassroomCourse('htmlrescue', HTML_RESCUE_LEVELS.length);
  const { resolvedTheme } = useTheme();
  const [currentIdx, setCurrentIdx] = useState(0);
  const level = HTML_RESCUE_LEVELS[currentIdx];

  const [code, setCode] = useState(level.buggyHtml);
  const [previewMode, setPreviewMode] = useState<'yours' | 'target' | 'split'>('yours');
  const [hintTier, setHintTier] = useState<0 | 1 | 2 | 3>(0);
  const [showCaseModal, setShowCaseModal] = useState(false);
  const [wardFilter, setWardFilter] = useState<number>(0); // 0 = All 50
  const [resultModal, setResultModal] = useState<{
    stars: 2 | 3;
    feedback: string;
  } | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const startTimeRef = useRef<number>(Date.now());

  useEffect(() => {
    setCode(level.buggyHtml);
    setHintTier(0);
    setResultModal(null);
    setPreviewMode('yours');
    startTimeRef.current = Date.now();
  }, [currentIdx, level]);

  const evaluation = useMemo(() => evaluateHtmlRescue(code, level), [code, level]);
  const healthPercent = Math.round(
    (evaluation.passedCount / Math.max(1, evaluation.totalCount)) * 100
  );

  const studentSrcDoc = useMemo(
    () => buildSafeSrcDoc(code, resolvedTheme),
    [code, resolvedTheme]
  );
  const targetSrcDoc = useMemo(
    () => buildSafeSrcDoc(level.targetHtml, resolvedTheme),
    [level.targetHtml, resolvedTheme]
  );

  const codeLines = useMemo(() => code.split('\n'), [code]);

  const modifiedLines = useMemo(() => {
    const orig = level.buggyHtml.split('\n');
    const set = new Set<number>();
    codeLines.forEach((line, idx) => {
      if ((orig[idx] ?? '').trim() !== line.trim()) set.add(idx);
    });
    return set;
  }, [codeLines, level.buggyHtml]);

  const syncEditorScroll = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (highlightRef.current) {
      highlightRef.current.scrollTop = ta.scrollTop;
      highlightRef.current.scrollLeft = ta.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = ta.scrollTop;
    }
  };

  const insertChip = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      setCode((prev) => `${prev}${snippet}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const next = code.slice(0, start) + snippet + code.slice(end);
    setCode(next);
    setTimeout(() => {
      el.focus();
      const caret = start + snippet.length;
      el.setSelectionRange(caret, caret);
    }, 0);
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

  const handleVerifyRepair = async () => {
    const elapsedSec = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));

    if (!evaluation.passed) {
      toast.error(
        `Site still broken! ${evaluation.passedCount}/${evaluation.totalCount} repairs passing.`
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
        ? `Surgical rescue! Fixed in ${evaluation.editCount}/${level.maxEdits} line edits for ★★★!`
        : `Website back online! Fixed in ${evaluation.editCount} edits (budget was ${level.maxEdits} for ★★★).`;

    if (earnedStars === 3) {
      confetti({ particleCount: 75, spread: 60, origin: { y: 0.65 } });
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
  const chips = level.quickChips || QUICK_FIX_CHIPS[level.id] || [];
  const activeWard =
    RESCUE_WARDS.find((w) => w.id === (level.wardId || 1)) || RESCUE_WARDS[0];

  return (
    <div className="flex flex-col w-full max-w-[1360px] mx-auto">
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

      {/* Sleek Rescue Studio Container */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl relative">
        {/* ── TOP HEADER BAR WITH LIVE SITE HEALTH METER ───────────────────── */}
        <div className="px-6 py-4 bg-slate-950/80 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-xl shadow-lg shadow-emerald-500/20">
              🔧
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-lg font-black text-white leading-none">HTML Site Rescue</h1>
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-bold">
                  {activeWard.icon} {activeWard.shortTitle}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
                  {rescuedCount}/{HTML_RESCUE_LEVELS.length} Sites Online
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Inspect the broken webpage, compare against the Target Blueprint, and patch the HTML.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Live Site Health Meter */}
            <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-slate-900 border border-slate-800">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  evaluation.passed
                    ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                    : healthPercent > 0
                    ? 'bg-amber-400'
                    : 'bg-rose-500 animate-pulse'
                }`}
              />
              <div className="flex flex-col">
                <div className="flex items-center justify-between gap-3 text-[10px] font-black uppercase tracking-wider">
                  <span className="text-slate-400">Site Health</span>
                  <span
                    className={
                      evaluation.passed
                        ? 'text-emerald-400'
                        : healthPercent > 0
                        ? 'text-amber-300'
                        : 'text-rose-400'
                    }
                  >
                    {healthPercent}%
                  </span>
                </div>
                <div className="w-24 h-1.5 rounded-full bg-slate-800 overflow-hidden mt-1">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      evaluation.passed
                        ? 'bg-emerald-400'
                        : healthPercent > 0
                        ? 'bg-amber-400'
                        : 'bg-rose-500'
                    }`}
                    style={{ width: `${Math.max(8, healthPercent)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Case Switcher */}
            <div className="flex items-center bg-slate-900 rounded-xl border border-slate-800 p-1">
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                disabled={currentIdx === 0}
                className="px-2.5 py-1 text-xs font-bold text-slate-400 hover:text-white disabled:opacity-30"
              >
                ◄
              </button>
              <button
                type="button"
                onClick={() => setShowCaseModal(true)}
                className="px-3 py-1 text-xs font-extrabold text-white hover:text-indigo-300"
              >
                Case {level.id}/{HTML_RESCUE_LEVELS.length} ▾
              </button>
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => Math.min(HTML_RESCUE_LEVELS.length - 1, i + 1))}
                disabled={isLast || nextLock !== null}
                className="px-2.5 py-1 text-xs font-bold text-slate-400 hover:text-white disabled:opacity-30"
              >
                ►
              </button>
            </div>
          </div>
        </div>

        {/* ── CASE PICKER MODAL (50 CASES ACROSS 5 WARDS) ──────────────────── */}
        {showCaseModal && (
          <div className="absolute inset-0 bg-slate-950 z-[200] p-6 flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <div>
                <h3 className="text-xl font-black text-white">
                  🔧 50 HTML Site Rescue Cases (5 Wards)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Progress from Tag Emergencies &amp; Forms to Tables, SVG Graphics &amp; Full Semantic Audits.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCaseModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold"
              >
                ✕ Close
              </button>
            </div>

            {/* Ward Filter Tabs */}
            <div className="flex items-center gap-1.5 mb-4 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setWardFilter(0)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 border transition ${
                  wardFilter === 0
                    ? 'bg-indigo-600 border-indigo-400 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                All 50 Cases
              </button>
              {RESCUE_WARDS.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setWardFilter(w.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 border transition flex items-center gap-1.5 ${
                    wardFilter === w.id
                      ? 'bg-indigo-600 border-indigo-400 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <span>{w.icon}</span>
                  <span>{w.shortTitle}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 overflow-y-auto pr-1">
              {HTML_RESCUE_LEVELS.filter((l) => wardFilter === 0 || (l.wardId || 1) === wardFilter).map(
                (l) => {
                  const idx = l.id - 1;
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
                        setShowCaseModal(false);
                      }}
                      className={`p-3.5 rounded-2xl border text-left flex flex-col justify-between h-28 transition ${
                        idx === currentIdx
                          ? 'bg-indigo-600/20 border-indigo-400'
                          : unlocked
                          ? 'bg-slate-900 border-slate-800 hover:border-slate-600'
                          : 'bg-slate-950 border-slate-900 opacity-40 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="text-xl">{l.icon}</span>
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
                        <span className="text-[10px] text-slate-400 block line-clamp-1">{l.bugType}</span>
                      </div>
                    </button>
                  );
                }
              )}
            </div>
          </div>
        )}

        {/* ── MAIN 2-COLUMN WORKBENCH ──────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[610px]">
          {/* LEFT COLUMN: Incident Brief + Realistic Mini-Browser + Diagnostics */}
          <div className="lg:col-span-6 p-6 flex flex-col gap-5 border-b lg:border-b-0 lg:border-r border-slate-800">
            {/* Clean Incident Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center text-2xl shrink-0">
                  {level.icon}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-rose-400">
                      {level.bugType}
                    </span>
                    <span
                      className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${
                        level.severity === 'Critical'
                          ? 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                          : level.severity === 'Major'
                          ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                          : 'bg-sky-500/15 border-sky-500/30 text-sky-300'
                      }`}
                    >
                      {level.severity}
                    </span>
                  </div>
                  <h2 className="text-xl font-black text-white leading-tight mt-0.5">
                    Case #{level.id}: {level.title}
                  </h2>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{level.symptom}</p>
                </div>
              </div>

              <div className="flex items-center gap-0.5 shrink-0 pt-1">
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

            {/* Gleaming Realistic Mini-Browser Window */}
            <div className="rounded-2xl border border-slate-700/80 bg-slate-950 overflow-hidden shadow-xl">
              {/* Realistic Browser Chrome Bar */}
              <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  {/* macOS Window Dots */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
                  </div>
                  {/* Address Bar */}
                  <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-slate-950 border border-slate-800 text-[11px] font-mono truncate flex-1">
                    <span className={evaluation.passed ? 'text-emerald-400' : 'text-rose-400'}>
                      {evaluation.passed ? '🔒' : '⚠️'}
                    </span>
                    <span className="text-slate-400 truncate">
                      https://{level.urlSlug}.futurelab.site
                    </span>
                  </div>
                </div>

                {/* Preview Mode Switcher */}
                <div className="flex items-center bg-slate-950 p-0.5 rounded-xl border border-slate-800 shrink-0">
                  {(
                    [
                      { id: 'yours' as const, label: 'Live Page', active: 'bg-indigo-600 text-white' },
                      { id: 'target' as const, label: 'Target', active: 'bg-emerald-600 text-white' },
                      { id: 'split' as const, label: 'Compare', active: 'bg-slate-700 text-white' },
                    ]
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setPreviewMode(tab.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                        previewMode === tab.id ? tab.active : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Theme-Matched Webpage Viewport */}
              {previewMode === 'split' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-800 bg-slate-950">
                  <div>
                    <div className="px-3 py-1.5 bg-slate-900 text-[10px] font-black uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${evaluation.passed ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                      <span>Your Live Page</span>
                    </div>
                    <iframe
                      key={`live-${resolvedTheme}`}
                      title="Your Live Webpage"
                      srcDoc={studentSrcDoc}
                      sandbox="allow-forms"
                      className="w-full h-[230px] bg-[#0b1120] border-0 block"
                    />
                  </div>
                  <div>
                    <div className="px-3 py-1.5 bg-slate-900 text-[10px] font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                      <span>Target Blueprint</span>
                    </div>
                    <iframe
                      key={`target-${resolvedTheme}`}
                      title="Target Blueprint"
                      srcDoc={targetSrcDoc}
                      sandbox="allow-forms"
                      className="w-full h-[230px] bg-[#0b1120] border-0 block"
                    />
                  </div>
                </div>
              ) : (
                <div className="relative bg-slate-950">
                  {previewMode === 'target' && (
                    <div className="px-3.5 py-1.5 bg-emerald-600 text-white text-[11px] font-bold flex items-center justify-between">
                      <span>✨ Target Blueprint — Make your Live Page look like this!</span>
                      <button
                        type="button"
                        onClick={() => setPreviewMode('yours')}
                        className="underline text-emerald-100 hover:text-white text-[11px]"
                      >
                        Back to Live Page
                      </button>
                    </div>
                  )}
                  <iframe
                    key={`single-${previewMode}-${resolvedTheme}`}
                    title={previewMode === 'target' ? 'Target Blueprint' : 'Your Live Webpage'}
                    srcDoc={previewMode === 'target' ? targetSrcDoc : studentSrcDoc}
                    sandbox="allow-forms"
                    className="w-full h-[245px] bg-[#0b1120] border-0 block"
                  />
                </div>
              )}
            </div>

            {/* Clean Repair Diagnostics Checklist */}
            <div className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Repair Checklist
                </span>
                <span className="text-xs font-bold text-slate-400">
                  <strong className={evaluation.passed ? 'text-emerald-400' : 'text-white'}>
                    {evaluation.passedCount}/{evaluation.totalCount}
                  </strong>{' '}
                  fixed
                </span>
              </div>
              <div className="space-y-2">
                {evaluation.checks.map((chk) => (
                  <div
                    key={chk.id}
                    className={`px-3.5 py-2.5 rounded-xl border text-xs flex items-center gap-3 transition ${
                      chk.passed
                        ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
                        : 'bg-slate-950/60 border-slate-800 text-slate-300'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-black shrink-0 ${
                        chk.passed
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-rose-500/15 text-rose-400'
                      }`}
                    >
                      {chk.passed ? '✓' : '✕'}
                    </span>
                    <span className="font-medium leading-snug">{chk.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: VS Code-Grade Syntax-Highlighted Surgical Editor */}
          <div className="lg:col-span-6 flex flex-col theme-preserve-dark bg-[#0b1120] text-slate-100 relative">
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
                    type="button"
                    disabled={!isLast && nextLock !== null}
                    onClick={() => {
                      if (!isLast) setCurrentIdx((i) => i + 1);
                      else {
                        toast.success('All 50 broken websites rescued! Certified Master HTML Debugger! 🏆');
                        setResultModal(null);
                      }
                    }}
                    className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-black rounded-2xl text-sm shadow-lg"
                  >
                    {isLast ? '🏆 All 50 Cases Complete!' : nextLock ? '🔒 Next Case Locked' : 'Next Broken Site →'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setResultModal(null)}
                    className="w-full py-2 text-slate-400 hover:text-white font-bold text-xs"
                  >
                    Inspect My Patch
                  </button>
                </div>
              </div>
            )}

            {/* Clean VS Code Tab Bar (Zero text wrapping!) */}
            <div className="px-5 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700/80 font-mono text-xs font-bold text-sky-300 whitespace-nowrap flex items-center gap-1.5">
                  <span className="text-orange-400">&lt;/&gt;</span>
                  <span>{level.urlSlug}.html</span>
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`px-3 py-1 rounded-lg border text-[11px] font-extrabold whitespace-nowrap ${
                    evaluation.withinBudget
                      ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                      : 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                  }`}
                >
                  Edits: {evaluation.editCount}/{level.maxEdits} (3★)
                </span>
              </div>
            </div>

            {/* Dedicated Repair Ticket Instruction Strip */}
            <div className="px-5 py-3 bg-indigo-500/10 border-b border-indigo-500/20 flex items-start gap-2.5">
              <span className="text-sm mt-0.5 shrink-0">🎯</span>
              <p className="text-xs text-indigo-100 leading-relaxed font-medium">
                <strong className="text-indigo-300 font-extrabold">Your Fix: </strong>
                {level.missionNote}
              </p>
            </div>

            {/* Syntax-Highlighted HTML Editor with Strictly Aligned Line Numbers (NO wrap desync!) */}
            <div className="flex-1 flex overflow-hidden relative min-h-[270px] bg-[#0b1120]">
              {/* Synced Line Number Gutter */}
              <div
                ref={gutterRef}
                className="w-12 py-4 bg-slate-950/70 border-r border-slate-800/80 overflow-hidden select-none font-mono text-xs shrink-0"
              >
                {Array.from({ length: Math.max(codeLines.length, 12) }).map((_, i) => {
                  const isMod = modifiedLines.has(i);
                  return (
                    <div
                      key={i}
                      className={`h-7 leading-7 pr-2.5 flex items-center justify-end gap-1 ${
                        isMod
                          ? 'text-amber-400 font-bold border-l-2 border-amber-400 bg-amber-400/5'
                          : 'text-slate-600'
                      }`}
                    >
                      {isMod && <span className="text-[10px]">✎</span>}
                      <span>{i + 1}</span>
                    </div>
                  );
                })}
              </div>

              {/* Layered Syntax-Colored Backdrop + Transparent Interactive Textarea */}
              <div className="flex-1 relative overflow-hidden">
                <pre
                  ref={highlightRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 m-0 p-4 font-mono text-[13.5px] leading-7 whitespace-pre overflow-hidden"
                >
                  {codeLines.map((line, i) => (
                    <div
                      key={i}
                      className={`h-7 leading-7 ${
                        modifiedLines.has(i) ? 'bg-amber-400/5 -mx-4 px-4' : ''
                      }`}
                    >
                      {renderHighlightedHtmlLine(line)}
                    </div>
                  ))}
                </pre>

                <textarea
                  ref={textareaRef}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  onScroll={syncEditorScroll}
                  onKeyDown={handleKeyDown}
                  spellCheck={false}
                  wrap="off"
                  className="relative z-10 w-full h-full bg-transparent text-transparent caret-amber-300 selection:bg-indigo-500/40 font-mono text-[13.5px] leading-7 p-4 whitespace-pre overflow-auto focus:outline-none resize-none"
                />
              </div>
            </div>

            {/* Quick-Insert HTML Fix Chips */}
            {chips.length > 0 && (
              <div className="px-5 py-2.5 bg-slate-950/60 border-t border-slate-800/80 flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                  Quick Insert:
                </span>
                {chips.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => insertChip(chip)}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-indigo-600/30 border border-slate-700 hover:border-indigo-400 text-sky-300 font-mono text-xs font-semibold transition"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            )}

            {/* Inline Diagnostic Hint Drawer */}
            {hintTier > 0 && (
              <div className="mx-5 mt-3 p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/35 text-xs text-amber-100">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-black uppercase tracking-wider text-amber-400">
                    💡 Diagnostic Hint {hintTier} of {maxHintTier}
                  </span>
                  <button
                    type="button"
                    onClick={() => setHintTier(0)}
                    className="text-[10px] text-amber-300 hover:text-white font-bold"
                  >
                    Hide
                  </button>
                </div>
                <pre className="whitespace-pre-wrap font-sans leading-relaxed">
                  {level.hints[hintTier - 1]}
                </pre>
              </div>
            )}

            {/* Footer Action Bar */}
            <div className="p-5 border-t border-slate-800 bg-slate-950/75 space-y-3">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  disabled={hintTier >= maxHintTier}
                  onClick={() => setHintTier((t) => Math.min(maxHintTier, t + 1) as 0 | 1 | 2 | 3)}
                  className="text-xs font-bold text-amber-300 hover:text-amber-200 disabled:opacity-40 flex items-center gap-1.5"
                >
                  <span>💡</span>
                  <span>
                    {hintTier === 0 ? 'Need a Hint?' : `Next Hint (${hintTier}/${maxHintTier})`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setCode(level.buggyHtml)}
                  className="text-xs font-bold text-slate-400 hover:text-white transition"
                >
                  ↺ Restore Broken HTML
                </button>
              </div>

              <button
                type="button"
                onClick={handleVerifyRepair}
                className={`w-full py-3.5 rounded-2xl font-black text-sm shadow-lg transition flex items-center justify-center gap-2 ${
                  evaluation.passed
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/25'
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/25'
                }`}
              >
                <span>{evaluation.passed ? '✅' : '🔧'}</span>
                <span>
                  {evaluation.passed
                    ? evaluation.withinBudget
                      ? 'Ship Repaired Site (★★★ Ready!)'
                      : 'Ship Repaired Site (★★ Ready!)'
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
