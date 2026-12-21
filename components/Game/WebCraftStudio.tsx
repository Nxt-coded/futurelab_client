import React, { useState, useEffect, useMemo, useRef } from 'react';
import confetti from 'canvas-confetti';
import toast from 'react-hot-toast';
import { useClassroomCourse } from '../../hooks/useClassroomCourse';
import ClassroomHeaderBar from '../Classroom/ClassroomHeaderBar';
import {
  FREE_WEB_STARTER,
  HTML_MISSIONS,
  evaluateHtmlMission,
} from './webCraft/htmlCraftEngine';
import { HTML_PRO_MISSIONS } from './webCraft/htmlProMissions';
import MiniBrowserPreview, { buildDownloadableHtml } from './webCraft/MiniBrowserPreview';

type TypingMode = 'standard' | 'min_adv' | 'super_adv';

const ALL_HTML_MISSIONS = [...HTML_MISSIONS, ...HTML_PRO_MISSIONS];

interface WebCraftStudioProps {
  levelRange?: [number, number];
  partLabel?: string;
}

const WebCraftStudio: React.FC<WebCraftStudioProps> = ({ levelRange, partLabel }) => {
  const classroom = useClassroomCourse('webcraft', ALL_HTML_MISSIONS.length);
  const minIdx = levelRange ? Math.max(0, levelRange[0] - 1) : 0;
  const maxIdx = levelRange
    ? Math.min(ALL_HTML_MISSIONS.length - 1, levelRange[1] - 1)
    : ALL_HTML_MISSIONS.length - 1;

  const [studioTab, setStudioTab] = useState<'missions' | 'free'>('missions');
  const [currentIdx, setCurrentIdx] = useState(minIdx);
  const mission = ALL_HTML_MISSIONS[currentIdx];

  const typingModeKey = `fl_webcraft_typing_mode_${classroom.userInfo.id}`;
  const [typingMode, setTypingMode] = useState<TypingMode>(() => {
    const saved = localStorage.getItem(typingModeKey);
    return saved === 'min_adv' || saved === 'super_adv' ? saved : 'standard';
  });
  const isTypeOnly = typingMode !== 'standard';

  const [code, setCode] = useState<string>(() =>
    typingMode !== 'standard' ? '' : mission.starterCode
  );
  const [cssCode, setCssCode] = useState<string>(() => mission.starterCss || '');
  const [activeFile, setActiveFile] = useState<'html' | 'css'>('html');
  const [hintTier, setHintTier] = useState<0 | 1 | 2 | 3>(0);
  const [showBriefModal, setShowBriefModal] = useState(false);
  const [resultModal, setResultModal] = useState<{
    stars: 2 | 3;
    feedback: string;
  } | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const missionStartRef = useRef<number>(Date.now());

  useEffect(() => {
    if (studioTab === 'free') {
      setCode(FREE_WEB_STARTER);
      setCssCode('/* Add your custom CSS styling here! */\n');
      setActiveFile('html');
      setResultModal(null);
    } else {
      setCode(isTypeOnly ? '' : mission.starterCode);
      setCssCode(isTypeOnly ? '' : mission.starterCss || '');
      setActiveFile('html');
      setHintTier(0);
      setResultModal(null);
      missionStartRef.current = Date.now();
    }
  }, [currentIdx, mission, studioTab]);

  const showCssTab = studioTab === 'free' || Boolean(mission.enableCss);

  // Real-time DOM + CSS evaluation as the student types!
  const evaluation = useMemo(
    () => evaluateHtmlMission(code, mission, showCssTab ? cssCode : ''),
    [code, cssCode, mission, showCssTab]
  );

  const selectTypingMode = (next: TypingMode) => {
    setTypingMode(next);
    localStorage.setItem(typingModeKey, next);
    if (next === 'standard') {
      if (!code.trim() && studioTab === 'missions') setCode(mission.starterCode);
      if (!cssCode.trim() && studioTab === 'missions' && mission.starterCss) {
        setCssCode(mission.starterCss);
      }
    } else {
      if (studioTab === 'missions' && code.trim() === mission.starterCode.trim()) setCode('');
      if (studioTab === 'missions' && cssCode.trim() === (mission.starterCss || '').trim()) {
        setCssCode('');
      }
      if (hintTier === 3) setHintTier(2);
    }
  };

  const activeEditorValue = activeFile === 'css' ? cssCode : code;
  const setActiveEditorValue = (val: string) => {
    if (activeFile === 'css') setCssCode(val);
    else setCode(val);
  };

  const insertTag = (snippet: string) => {
    if (isTypeOnly) return;
    const el = textareaRef.current;
    if (!el) {
      setActiveEditorValue(`${activeEditorValue.trimEnd()}\n${snippet}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const before = activeEditorValue.slice(0, start);
    const after = activeEditorValue.slice(end);
    const prefix = before.length > 0 && !before.endsWith('\n') && !before.endsWith(' ') ? '\n' : '';
    setActiveEditorValue(before + prefix + snippet + after);
    setTimeout(() => {
      el.focus();
      const caret = start + prefix.length + snippet.length;
      el.setSelectionRange(caret, caret);
    }, 0);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    if (e.key === 'Tab') {
      e.preventDefault();
      setActiveEditorValue(activeEditorValue.slice(0, start) + '  ' + activeEditorValue.slice(end));
      setTimeout(() => {
        el.selectionStart = el.selectionEnd = start + 2;
      }, 0);
    }
  };

  const handleShipPage = async () => {
    const elapsedSec = Math.max(1, Math.round((Date.now() - missionStartRef.current) / 1000));
    const lineCount = code.split('\n').filter((l) => l.trim()).length;

    if (!evaluation.corePassed) {
      toast.error(
        `Complete all ${evaluation.totalCoreCount} core checklist items before shipping!`
      );
      await classroom.recordAttempt({
        levelNumber: mission.id,
        levelTitle: mission.title,
        concept: mission.conceptLabel,
        passed: false,
        code,
        statementCount: lineCount,
        parStatements: 10,
        requiresConcept: false,
        usedTargetConcept: true,
        hintsUsed: hintTier,
        timeSpentSec: elapsedSec,
        error: `${evaluation.passedCoreCount}/${evaluation.totalCoreCount} core HTML checks passed`,
      });
      missionStartRef.current = Date.now();
      return;
    }

    const earnedStars: 2 | 3 = evaluation.allPassed ? 3 : 2;
    const feedback =
      earnedStars === 3
        ? `Client thrilled! You hit every requirement AND the bonus polish check for ★★★!`
        : `Client approved your webpage! Hit the bonus check next time for ★★★.`;

    if (earnedStars === 3) {
      confetti({ particleCount: 70, spread: 60, origin: { y: 0.65 } });
    }
    setResultModal({ stars: earnedStars, feedback });

    await classroom.recordAttempt({
      levelNumber: mission.id,
      levelTitle: mission.title,
      concept: mission.conceptLabel,
      passed: true,
      code,
      statementCount: earnedStars === 3 ? 1 : 5,
      parStatements: 2,
      twoStarMaxStatements: 8,
      requiresConcept: false,
      usedTargetConcept: true,
      hintsUsed: hintTier,
      timeSpentSec: elapsedSec,
    });
    missionStartRef.current = Date.now();
  };

  const handleDownloadHtml = () => {
    const pageTitle = studioTab === 'free' ? 'My FutureLab Webpage' : mission.clientName;
    const htmlDoc = buildDownloadableHtml(code, pageTitle, showCssTab ? cssCode : '');
    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${studioTab === 'free' ? 'my-webpage' : mission.urlSlug}.html`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Webpage downloaded as .html — double-click it to open in any browser!');
  };

  const partMissions = ALL_HTML_MISSIONS.slice(minIdx, maxIdx + 1);
  const isLast = currentIdx >= maxIdx;
  const nextLock = !isLast ? classroom.getLevelLockReason(mission.id + 1) : null;
  const maxHintTier: 2 | 3 = !isTypeOnly && classroom.pacing.superHintsEnabled ? 3 : 2;
  const shippedCount = partMissions.filter(
    (m) => (classroom.progressByLevel[m.id]?.bestStars || 0) > 0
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

      {/* Single Clean Studio Container */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl relative">
        {/* Clean Integrated Top Bar */}
        <div className="px-6 py-4 bg-slate-950/75 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🌐</span>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg font-black text-white leading-tight">Web Craft Studio</h1>
                {partLabel && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/30 text-indigo-300">
                    {partLabel}
                  </span>
                )}
                <span className="text-xs font-bold text-slate-500">·</span>
                <span className="text-xs font-bold text-indigo-400">
                  {shippedCount}/{partMissions.length} Shipped
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Mode Switcher */}
            <div className="flex items-center bg-slate-900 p-0.5 rounded-xl border border-slate-800">
              <button
                onClick={() => setStudioTab('missions')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                  studioTab === 'missions' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Client Briefs
              </button>
              <button
                onClick={() => setStudioTab('free')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                  studioTab === 'free' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                ✨ Free Build
              </button>
            </div>

            {studioTab === 'missions' && (
              <div className="flex items-center bg-slate-900 rounded-xl border border-slate-800 p-0.5">
                <button
                  onClick={() => setCurrentIdx((i) => Math.max(minIdx, i - 1))}
                  disabled={currentIdx <= minIdx}
                  className="px-2 py-1 text-xs font-bold text-slate-400 hover:text-white disabled:opacity-30"
                >
                  ◄
                </button>
                <button
                  onClick={() => setShowBriefModal(true)}
                  className="px-2.5 py-1 text-xs font-bold text-white hover:text-indigo-300"
                >
                  Brief {mission.id}/{maxIdx + 1} ▾
                </button>
                <button
                  onClick={() => setCurrentIdx((i) => Math.min(maxIdx, i + 1))}
                  disabled={isLast || nextLock !== null}
                  className="px-2 py-1 text-xs font-bold text-slate-400 hover:text-white disabled:opacity-30"
                >
                  ►
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleDownloadHtml}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 transition"
              title="Download your HTML webpage file"
            >
              ⬇ Download .html
            </button>
          </div>
        </div>

        {/* Client Brief Picker Modal */}
        {showBriefModal && (
          <div className="absolute inset-0 bg-slate-950 z-[200] p-6 flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
              <div>
                <h3 className="text-xl font-black text-white">Select a Client Brief</h3>
                <p className="text-xs text-slate-400">
                  {partLabel
                    ? `${partLabel} · ${partMissions.length} real-world client briefs.`
                    : `Build ${partMissions.length} real webpages from Headlines to Interactive HTML5 & CSS Layouts.`}
                </p>
              </div>
              <button
                onClick={() => setShowBriefModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold"
              >
                ✕ Close
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 overflow-y-auto pr-1">
              {partMissions.map((m) => {
                const idx = m.id - 1;
                const lock = classroom.getLevelLockReason(m.id);
                const unlocked = lock === null;
                const best = classroom.progressByLevel[m.id]?.bestStars || 0;
                return (
                  <button
                    key={m.id}
                    disabled={!unlocked}
                    onClick={() => {
                      setCurrentIdx(idx);
                      setShowBriefModal(false);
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
                      <span className="text-2xl">{m.clientIcon}</span>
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
                        {m.id}. {m.title}
                      </div>
                      <span className="text-[10px] text-slate-400 block">{m.conceptLabel}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Main 2-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[600px]">
          {/* LEFT: Live Mini-Browser + Real-Time Checklist */}
          <div className="lg:col-span-6 p-5 flex flex-col gap-4 border-b lg:border-b-0 lg:border-r border-slate-800">
            {studioTab === 'missions' ? (
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="text-2xl">{mission.clientIcon}</span>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-400">
                        Client: {mission.clientName} · {mission.conceptLabel}
                      </span>
                      <h2 className="text-lg font-black text-white leading-tight">{mission.title}</h2>
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3].map((s) => (
                      <span
                        key={s}
                        className={`text-lg ${
                          (classroom.progressByLevel[mission.id]?.bestStars || 0) >= s
                            ? 'text-amber-400'
                            : 'text-slate-700'
                        }`}
                      >
                        ★
                      </span>
                    ))}
                  </div>
                </div>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">{mission.brief}</p>
              </div>
            ) : (
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
                  Free Sandbox
                </span>
                <h2 className="text-lg font-black text-white">Build Any Webpage You Imagine</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Write HTML5 on the right, inspect the live preview & DOM tree, then download your `.html` file!
                </p>
              </div>
            )}

            <MiniBrowserPreview
              htmlCode={code}
              cssCode={showCssTab ? cssCode : ''}
              urlSlug={studioTab === 'free' ? 'my-webpage' : mission.urlSlug}
              domTree={evaluation.domTree}
            />

            {/* Real-Time Client Checklist */}
            {studioTab === 'missions' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[11px] font-bold text-slate-400">Live Requirements</span>
                  <span className="text-[11px] font-bold text-slate-400">
                    <strong className={evaluation.corePassed ? 'text-emerald-400' : 'text-white'}>
                      {evaluation.passedCoreCount}/{evaluation.totalCoreCount}
                    </strong>{' '}
                    core ready
                  </span>
                </div>
                <div className="space-y-1.5">
                  {evaluation.checks.map((chk) => (
                    <div
                      key={chk.id}
                      className={`px-3 py-2 rounded-xl border text-xs flex items-center gap-2.5 transition ${
                        chk.passed
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                          : chk.isBonus
                          ? 'bg-slate-950/50 border-dashed border-slate-800 text-slate-400'
                          : 'bg-slate-950/70 border-slate-800 text-slate-300'
                      }`}
                    >
                      <span className="text-sm shrink-0">
                        {chk.passed ? '✅' : chk.isBonus ? '☆' : '○'}
                      </span>
                      <span className="font-medium">{chk.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: HTML Code Editor + Guided/Min-Adv/Super-Adv + Ship CTA */}
          <div className="lg:col-span-6 flex flex-col bg-slate-950/60 relative">
            {/* Victory Overlay */}
            {resultModal && studioTab === 'missions' && (
              <div className="absolute inset-0 bg-slate-950/95 backdrop-blur-xl z-[100] flex flex-col items-center justify-center p-8 text-center">
                <div className="text-5xl mb-3">🚀</div>
                <h3 className="text-2xl font-black text-white">Website Shipped!</h3>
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
                        toast.success(
                          `All ${partMissions.length} ${partLabel || 'Web Craft'} briefs shipped! Opening Free Build!`
                        );
                        setStudioTab('free');
                      }
                    }}
                    className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-black rounded-2xl text-sm"
                  >
                    {isLast ? '✨ Open Free Build' : nextLock ? '🔒 Next Brief Locked' : 'Next Client Brief →'}
                  </button>
                  <button
                    onClick={handleDownloadHtml}
                    className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs"
                  >
                    ⬇ Download My Webpage (.html)
                  </button>
                  <button
                    onClick={() => setResultModal(null)}
                    className="w-full py-2 text-slate-400 hover:text-white font-bold text-xs"
                  >
                    Keep Editing
                  </button>
                </div>
              </div>
            )}

            {/* Editor Header (Dual File Tabs: index.html + style.css) + 3-Tier Typing Mode */}
            <div className="px-5 py-3 border-b border-slate-800 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveFile('html')}
                  className={`px-3 py-1 rounded-lg font-mono text-xs font-bold transition ${
                    activeFile === 'html'
                      ? 'bg-indigo-600/25 border border-indigo-500/50 text-indigo-200'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  index.html
                </button>
                {showCssTab && (
                  <button
                    type="button"
                    onClick={() => setActiveFile('css')}
                    className={`px-3 py-1 rounded-lg font-mono text-xs font-bold transition flex items-center gap-1.5 ${
                      activeFile === 'css'
                        ? 'bg-cyan-500/20 border border-cyan-400/50 text-cyan-200'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <span>style.css</span>
                    {mission.enableCss && activeFile !== 'css' && (
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                    )}
                  </button>
                )}
              </div>

              <div className="flex items-center bg-slate-900 p-0.5 rounded-lg border border-slate-800">
                {(
                  [
                    { id: 'standard' as TypingMode, label: 'Guided', active: 'bg-indigo-600 text-white' },
                    { id: 'min_adv' as TypingMode, label: 'Min-Adv', active: 'bg-amber-400 text-amber-950' },
                    { id: 'super_adv' as TypingMode, label: 'Super Adv', active: 'bg-orange-500 text-orange-950' },
                  ]
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => selectTypingMode(m.id)}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase transition ${
                      typingMode === m.id ? m.active : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* HTML / CSS Textarea */}
            <div className="flex-1 flex overflow-hidden p-2 min-h-[260px]">
              <div className="w-10 pt-3 text-right pr-3 font-mono text-xs text-slate-600 select-none">
                {Array.from({ length: Math.max(activeEditorValue.split('\n').length, 12) }).map((_, i) => (
                  <div key={i} className="h-6 leading-6">
                    {i + 1}
                  </div>
                ))}
              </div>
              <textarea
                ref={textareaRef}
                value={activeEditorValue}
                onChange={(e) => setActiveEditorValue(e.target.value)}
                onKeyDown={handleKeyDown}
                onPaste={(e) => {
                  if (isTypeOnly) {
                    e.preventDefault();
                    toast.error('Paste is disabled in Adv Mode — type the code yourself!');
                  }
                }}
                spellCheck={false}
                placeholder={
                  activeFile === 'css'
                    ? '/* Write CSS rules like .card { background: #1e293b; } */'
                    : '<!-- Type your HTML5 code here... -->'
                }
                className="flex-1 bg-transparent text-indigo-100 font-mono text-sm leading-6 p-3 pl-1 focus:outline-none resize-none"
              />
            </div>

            {/* Inline Hint */}
            {studioTab === 'missions' && hintTier > 0 && (
              <div className="mx-5 mb-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-100">
                <div className="text-[10px] font-black uppercase tracking-wider text-amber-400 mb-1">
                  Hint {hintTier} of {maxHintTier}
                </div>
                <pre className="whitespace-pre-wrap font-sans leading-relaxed">
                  {mission.hints[hintTier - 1]}
                </pre>
              </div>
            )}

            {/* Tag Reference / Helper Bar */}
            {typingMode === 'super_adv' ? (
              <div className="px-5 py-2.5 bg-orange-500/10 border-t border-orange-500/25 text-xs text-orange-200 font-semibold">
                🔥 Super Adv Mode — Type pure HTML from memory (tags &amp; paste hidden).
              </div>
            ) : typingMode === 'min_adv' ? (
              <div className="px-5 py-3 bg-amber-500/5 border-t border-amber-500/25">
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400 mb-2">
                  {activeFile === 'css'
                    ? '⌨️ Min-Adv CSS Reference (Type Manually)'
                    : '⌨️ Min-Adv Tag Reference (Type Manually)'}
                </div>
                <div className="flex flex-wrap gap-1.5 select-none">
                  {(activeFile === 'css'
                    ? mission.allowedCssTokens || [
                        'display: flex;',
                        'justify-content: space-between;',
                        'gap: 12px;',
                        'border-radius: 12px;',
                        'padding: 16px;',
                      ]
                    : studioTab === 'missions'
                    ? mission.allowedTokens
                    : ['<h1></h1>', '<p></p>', '<ul><li></li></ul>', '<a href="#"></a>', '<button></button>']
                  ).map((tok) => (
                    <span
                      key={tok}
                      onClick={() => toast('⌨️ Min-Adv: Type this code yourself!', { id: 'html-min-adv' })}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 border border-dashed border-amber-500/40 text-amber-200 font-mono text-xs cursor-not-allowed"
                    >
                      🔒 {tok.length > 36 ? tok.slice(0, 36) + '…' : tok.replace(/\n\s*/g, ' ')}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="px-5 py-3 bg-slate-900/70 border-t border-slate-800">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                  {activeFile === 'css' ? 'Tap to Insert CSS Rule' : 'Tap to Insert HTML Tag'}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(activeFile === 'css'
                    ? mission.allowedCssTokens || [
                        'display: flex;',
                        'justify-content: space-between;',
                        'gap: 12px;',
                        'border-radius: 12px;',
                        'padding: 16px;',
                      ]
                    : studioTab === 'missions'
                    ? mission.allowedTokens
                    : [
                        '<h1>Title</h1>',
                        '<p>Paragraph</p>',
                        '<ul>\n  <li>Item</li>\n</ul>',
                        '<a href="#top">Link</a>',
                        '<button>Click Me</button>',
                        '<details>\n  <summary>More</summary>\n  <p>Hidden text</p>\n</details>',
                      ]
                  ).map((tok) => (
                    <button
                      key={tok}
                      type="button"
                      onClick={() => insertTag(tok)}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-indigo-600/30 border border-slate-700 hover:border-indigo-400 text-indigo-200 font-mono text-xs font-semibold transition"
                    >
                      {tok.length > 34 ? tok.slice(0, 34) + '…' : tok.replace(/\n\s*/g, ' ')}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Footer Controls */}
            <div className="p-5 border-t border-slate-800 bg-slate-900/50 space-y-3">
              {studioTab === 'missions' && (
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
                    onClick={() => {
                      setCode(isTypeOnly ? '' : mission.starterCode);
                      setCssCode(isTypeOnly ? '' : mission.starterCss || '');
                    }}
                    className="text-xs font-bold text-slate-400 hover:text-white"
                  >
                    ↺ Reset Code
                  </button>
                </div>
              )}

              {studioTab === 'missions' ? (
                <button
                  type="button"
                  onClick={handleShipPage}
                  className={`w-full py-3.5 rounded-2xl font-black text-sm shadow-lg transition flex items-center justify-center gap-2 ${
                    evaluation.corePassed
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/20'
                      : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/20'
                  }`}
                >
                  <span>🚀</span>
                  <span>
                    {evaluation.allPassed
                      ? 'Ship Webpage (★★★ Ready!)'
                      : evaluation.corePassed
                      ? 'Ship Webpage (★★ Ready!)'
                      : `Check & Ship (${evaluation.passedCoreCount}/${evaluation.totalCoreCount} Core Ready)`}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleDownloadHtml}
                  className="w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-sm shadow-lg transition"
                >
                  ⬇ Download My Webpage (.html)
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WebCraftStudio;
