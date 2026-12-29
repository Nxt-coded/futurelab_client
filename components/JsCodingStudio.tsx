import React, { useState, useRef, useEffect } from 'react';
import Editor, { loader } from '@monaco-editor/react';
import toast from 'react-hot-toast';
import { loadScopedJson, saveScopedJson, reportAdvanceCodingActivity } from '../utils/advanceCodingHelper';
import { JS_STAGE_GROUPS } from '../constants/jsCurriculumStages';

loader.config({ paths: { vs: '/monaco/min/vs' } });

const JsMotionVisual: React.FC<{ stageIdx: number }> = ({ stageIdx }) => {
  const labels = [
    ['const / let', 'Block Scope { }', '=== & Loops ✓'],
    ['"  Raw Text  "', '.trim().slice()', '"CLEAN TEXT" ✓'],
    ['[45, 72, 88]', '.filter() → .map()', '[77, 93] ✓'],
    ['"42.75px"', 'parseFloat / Math', '42.75 ✓'],
    ['{ a: 1, b: 2 }', 'Object.keys / Set', '["a","b"] ✓'],
    ['(args) => fn', 'Closure Memory', 'Return Value ✓'],
    ['class Student', 'extends + super()', 'new Lead() ✓'],
    ['Promise / async', 'await + try/catch', 'Safe Result ✓'],
  ];
  const [a, b, c] = labels[stageIdx] || labels[0];
  return (
    <svg viewBox="0 0 680 120" className="w-full h-28 rounded-xl bg-slate-950/90 border border-slate-800">
      <line x1="185" y1="60" x2="495" y2="60" stroke="#334155" strokeWidth="2.5" strokeDasharray="5 4" />
      <rect x="25" y="25" width="160" height="70" rx="12" fill="#0f172a" stroke="#f59e0b" strokeWidth="2" />
      <text x="105" y="64" textAnchor="middle" fill="#fcd34d" fontSize="11" fontWeight="bold">{a}</text>
      <rect x="260" y="25" width="160" height="70" rx="12" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
      <text x="340" y="64" textAnchor="middle" fill="#38bdf8" fontSize="11" fontWeight="bold">{b}</text>
      <rect x="495" y="25" width="160" height="70" rx="12" fill="#064e3b" stroke="#10b981" strokeWidth="2" />
      <text x="575" y="64" textAnchor="middle" fill="#6ee7b7" fontSize="11" fontWeight="bold">{c}</text>
      <circle r="5.5" fill="#38bdf8">
        <animateMotion dur="2.1s" repeatCount="indefinite" path="M 185 60 L 495 60" />
      </circle>
    </svg>
  );
};

interface JsCodingStudioProps {
  onBack: () => void;
}

const JsCodingStudio: React.FC<JsCodingStudioProps> = ({ onBack }) => {
  const [stageIdx, setStageIdx] = useState(0);
  const [challengeIdx, setChallengeIdx] = useState(0);
  const [codeById, setCodeById] = useState<Record<string, string>>(() =>
    loadScopedJson<Record<string, string>>('js_code_v2', {})
  );
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number | null>>(() =>
    loadScopedJson<Record<string, number | null>>('js_quiz_v2', {})
  );
  const [passedIds, setPassedIds] = useState<Record<string, boolean>>(() =>
    loadScopedJson<Record<string, boolean>>('js_passed_v2', {})
  );
  const [consoleLogs, setConsoleLogs] = useState<string[]>([]);
  const [runError, setRunError] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<{ name: string; pass: boolean; detail: string }[]>([]);
  const [showSolution, setShowSolution] = useState(false);

  useEffect(() => {
    saveScopedJson('js_code_v2', codeById);
  }, [codeById]);

  useEffect(() => {
    saveScopedJson('js_quiz_v2', quizAnswers);
  }, [quizAnswers]);

  useEffect(() => {
    saveScopedJson('js_passed_v2', passedIds);
  }, [passedIds]);

  const lessonBodyRef = useRef<HTMLDivElement | null>(null);
  const stageGroup = JS_STAGE_GROUPS[stageIdx];
  const ch = stageGroup.challenges[challengeIdx];
  const code = codeById[ch.id] ?? ch.starterCode;

  const totalChallenges = JS_STAGE_GROUPS.reduce((s, g) => s + g.challenges.length, 0);
  const totalPassed = JS_STAGE_GROUPS.reduce(
    (s, g) => s + g.challenges.filter((c) => passedIds[c.id]).length,
    0
  );

  const selectStage = (sIdx: number) => {
    setStageIdx(sIdx);
    setChallengeIdx(0);
    setConsoleLogs([]);
    setRunError(null);
    setTestResults([]);
    setShowSolution(false);
    requestAnimationFrame(() => {
      lessonBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    });
  };

  const selectChallenge = (cIdx: number) => {
    setChallengeIdx(cIdx);
    setConsoleLogs([]);
    setRunError(null);
    setTestResults([]);
    setShowSolution(false);
  };

  const runAndTestCode = async () => {
    const captured: string[] = [];
    const mockConsole = {
      log: (...args: any[]) =>
        captured.push(args.map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' ')),
      error: (...args: any[]) => captured.push('ERROR: ' + args.map(String).join(' ')),
      warn: (...args: any[]) => captured.push('WARN: ' + args.map(String).join(' ')),
    };

    try {
      const exportMap = ch.returnExports
        .map((n) => `${n}: (typeof ${n} !== 'undefined' ? ${n} : undefined)`)
        .join(', ');
      const wrapped = `"use strict";\n${code}\nreturn { ${exportMap} };`;
      const fn = new Function('console', wrapped);
      const scope: Record<string, any> = fn(mockConsole) || {};

      if (ch.id === 'js-s8-c1' && typeof scope.safeGet === 'function') {
        try {
          scope.__asyncOk = (await scope.safeGet(false)) === 'OK';
          scope.__asyncCatch = (await scope.safeGet(true)) === 'Error caught';
        } catch {
          scope.__asyncOk = false;
          scope.__asyncCatch = false;
        }
      }
      if (ch.id === 'js-s8-c2' && typeof scope.loadPair === 'function') {
        try {
          scope.__pairOut = await scope.loadPair();
        } catch {
          scope.__pairOut = null;
        }
      }

      const results = ch.tests.map((t) => ({ name: t.name, ...t.check(scope, captured) }));
      setConsoleLogs(captured);
      setRunError(null);
      setTestResults(results);

      const allPassed = results.every((r) => r.pass);
      if (allPassed) {
        setPassedIds((prev) => ({ ...prev, [ch.id]: true }));
        toast.success(`${ch.title} passed!`);
        reportAdvanceCodingActivity({
          dedupeKey: `js_${ch.id}`,
          title: `JS (${stageGroup.label}): ${ch.title}`,
          category: 'JavaScript',
          points: 20,
          score: 100,
          type: 'game',
        }).then((awarded) => {
          if (awarded) toast.success('+20 XP earned!');
        });
      } else {
        toast.error('Some tests failed — check results below.');
      }
    } catch (err: any) {
      setConsoleLogs(captured);
      setRunError(err?.message || String(err));
      setTestResults([]);
      toast.error('Syntax or Runtime Error in your JS code');
    }
  };

  return (
    <div className="flex flex-col lg:h-[calc(100vh-6rem)] min-h-[640px] bg-[#0A0E17] text-slate-100 rounded-2xl border border-white/10 overflow-hidden shadow-2xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#070A11] border-b border-white/10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-bold text-slate-300 border border-slate-700"
          >
            ← Back
          </button>
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-sm font-mono font-black text-amber-300">
            JS
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-black text-white tracking-tight">
              JavaScript Coding Studio
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              {JS_STAGE_GROUPS.length} Stages · {totalChallenges} Exercises (Variables, String, Array, Math, Object/Set/Map, Functions, OOP &amp; Async)
            </p>
          </div>
        </div>
        <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] font-mono font-bold">
          {totalPassed}/{totalChallenges} Exercises Passed
        </span>
      </div>

      {/* Stage Selector Bar */}
      <div className="px-4 py-2 bg-[#080C15] border-b border-white/10 flex items-center gap-2 overflow-x-auto">
        {JS_STAGE_GROUPS.map((g, sIdx) => {
          const doneCount = g.challenges.filter((c) => passedIds[c.id]).length;
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => selectStage(sIdx)}
              className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-mono border transition flex items-center gap-2 ${
                sIdx === stageIdx
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200 font-bold'
                  : 'bg-white/[0.02] border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              <span>{g.label}: {g.title}</span>
              <span className="px-1.5 py-0.5 rounded bg-black/40 text-[10px] text-emerald-300">
                {doneCount}/{g.challenges.length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Split Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
        {/* LEFT: Lesson + Concepts + Quiz */}
        <div className="lg:col-span-6 border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col min-h-0 overflow-hidden bg-[#0C111C]">
          <div ref={lessonBodyRef} className="flex-1 overflow-y-auto p-5 space-y-5 scroll-smooth">
            <header className="space-y-2.5">
              <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-amber-300">
                {stageGroup.label} · {stageGroup.subtitle}
              </div>
              <h2 className="text-xl font-bold text-white leading-tight">{stageGroup.title}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="border-l-2 border-indigo-400/80 pl-3">
                  <div className="text-[11px] font-mono uppercase text-indigo-300">Objective</div>
                  <p className="text-sm text-slate-200 leading-relaxed">{stageGroup.objective}</p>
                </div>
                <div className="border-l-2 border-emerald-400/80 pl-3">
                  <div className="text-[11px] font-mono uppercase text-emerald-300">Outcome</div>
                  <p className="text-sm text-slate-200 leading-relaxed">{stageGroup.outcome}</p>
                </div>
              </div>
            </header>

            <section className="rounded-xl border border-white/10 bg-[#070A11] p-3.5 space-y-2">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Concept Flow</div>
              <JsMotionVisual stageIdx={stageIdx} />
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{stageGroup.visualCaption}</p>
            </section>

            <section className="space-y-3">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Detailed Concepts — Stands For, Represents &amp; Examples
              </div>
              {stageGroup.concepts.map((c, i) => (
                <div key={i} className="rounded-xl border border-white/10 bg-[#080C15] p-3.5 space-y-2">
                  <code className="inline-block px-2.5 py-1 rounded bg-white/[0.06] border border-white/10 text-sm font-mono text-amber-300 font-semibold">
                    {c.term}
                  </code>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm">
                    <div className="rounded-lg bg-white/[0.02] border border-white/[0.06] px-3 py-2 text-slate-200 leading-relaxed">
                      <span className="font-mono text-[11px] uppercase text-sky-400 block mb-0.5">Stands For</span>
                      {c.standsFor}
                    </div>
                    <div className="rounded-lg bg-white/[0.02] border border-white/[0.06] px-3 py-2 text-slate-200 leading-relaxed">
                      <span className="font-mono text-[11px] uppercase text-indigo-400 block mb-0.5">Represents</span>
                      {c.represents}
                    </div>
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed">{c.explanation}</p>
                  <pre className="p-3 rounded-lg bg-[#05070C] border border-white/10 text-xs sm:text-sm font-mono text-emerald-300 overflow-x-auto leading-relaxed">
                    {c.example}
                  </pre>
                </div>
              ))}
            </section>

            <section className="rounded-xl border border-white/10 bg-[#080C15] p-4 space-y-2.5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-purple-300">Stage Knowledge Test</div>
              <p className="text-sm font-semibold text-white leading-relaxed">{stageGroup.quiz.question}</p>
              <div className="space-y-2">
                {stageGroup.quiz.options.map((opt, oIdx) => {
                  const picked = quizAnswers[stageGroup.id];
                  const isCorrect = oIdx === stageGroup.quiz.correctIndex;
                  return (
                    <button
                      key={oIdx}
                      type="button"
                      onClick={() => setQuizAnswers((prev) => ({ ...prev, [stageGroup.id]: oIdx }))}
                      className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-sm transition ${
                        picked === undefined || picked === null
                          ? 'bg-white/[0.02] border-white/10 text-slate-200 hover:border-amber-400/50'
                          : isCorrect
                          ? 'bg-emerald-500/15 border-emerald-500/60 text-emerald-200'
                          : picked === oIdx
                          ? 'bg-rose-500/15 border-rose-500/60 text-rose-200'
                          : 'bg-white/[0.01] border-white/5 text-slate-500'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {quizAnswers[stageGroup.id] !== undefined && quizAnswers[stageGroup.id] !== null && (
                <p className="text-sm text-emerald-300 leading-relaxed">{stageGroup.quiz.explanation}</p>
              )}
            </section>
          </div>
        </div>

        {/* RIGHT: Challenge Selector + Monaco Editor (Word Wrapped) + Pinned Console */}
        <div className="lg:col-span-6 flex flex-col min-h-0 overflow-hidden bg-[#06090F]">
          <div className="shrink-0 p-3.5 border-b border-white/10 bg-[#0A0F1A] space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {stageGroup.challenges.map((c, i) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => selectChallenge(i)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border transition ${
                      i === challengeIdx
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : passedIds[c.id]
                        ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                        : 'bg-white/[0.03] border-white/10 text-slate-400'
                    }`}
                  >
                    {passedIds[c.id] ? '✓ ' : ''}0{i + 1}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCodeById((p) => {
                      const next = { ...p };
                      delete next[ch.id];
                      return next;
                    });
                    setTestResults([]);
                    setRunError(null);
                    setConsoleLogs([]);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/10 border border-white/10 text-[10px] font-mono text-slate-300"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => setShowSolution((v) => !v)}
                  className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/10 border border-white/10 text-[10px] font-mono text-amber-300"
                >
                  {showSolution ? 'Hide' : 'Solution'}
                </button>
                <button
                  type="button"
                  onClick={runAndTestCode}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-black text-white transition"
                >
                  ▶ Run &amp; Test
                </button>
              </div>
            </div>
            <div>
              <div className="text-[11px] font-mono uppercase text-amber-300">{ch.title} · {ch.difficulty}</div>
              <p className="text-sm text-slate-200 leading-relaxed mt-1">{ch.prompt}</p>
            </div>
            {showSolution && (
              <div className="space-y-1.5">
                <pre className="p-2.5 rounded-lg bg-[#05070C] border border-white/10 text-[11px] font-mono text-emerald-300 overflow-x-auto">
                  {ch.solutionCode}
                </pre>
                <button
                  type="button"
                  onClick={() => {
                    setCodeById((p) => ({ ...p, [ch.id]: ch.solutionCode }));
                    setShowSolution(false);
                  }}
                  className="px-2.5 py-1 rounded bg-indigo-600 text-[10px] font-bold text-white"
                >
                  Load Solution
                </button>
              </div>
            )}
          </div>

          <div className="flex-1 min-h-[190px]">
            <Editor
              height="100%"
              language="javascript"
              theme="vs-dark"
              value={code}
              onChange={(val) => setCodeById((prev) => ({ ...prev, [ch.id]: val ?? '' }))}
              options={{
                minimap: { enabled: false },
                fontSize: 13,
                wordWrap: 'on',
                wrappingIndent: 'indent',
                lineNumbers: 'on',
                scrollBeyondLastLine: false,
                automaticLayout: true,
                padding: { top: 10 },
              }}
            />
          </div>

          {/* Always-Visible Test Results & Console Output */}
          <div className="h-52 shrink-0 border-t border-white/10 bg-[#080C15] p-3.5 space-y-2.5 overflow-y-auto">
            {runError && (
              <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/40 text-xs font-mono text-rose-300">
                Error: {runError}
              </div>
            )}

            {testResults.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    Automated Tests
                  </span>
                  {passedIds[ch.id] && (
                    challengeIdx < stageGroup.challenges.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => selectChallenge(challengeIdx + 1)}
                        className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-[11px] font-bold text-white"
                      >
                        Next Exercise →
                      </button>
                    ) : stageIdx < JS_STAGE_GROUPS.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => selectStage(stageIdx + 1)}
                        className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-[11px] font-bold text-white"
                      >
                        Next Stage ({JS_STAGE_GROUPS[stageIdx + 1].label}) →
                      </button>
                    ) : null
                  )}
                </div>
                {testResults.map((t, idx) => (
                  <div
                    key={idx}
                    className={`flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg border text-xs font-mono ${
                      t.pass
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                        : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                    }`}
                  >
                    <span>{t.pass ? '✓' : '✗'} {t.name}</span>
                    <span className="text-[11px] opacity-85">{t.detail}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-1">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">Console Output</div>
              {consoleLogs.length === 0 ? (
                <div className="text-xs font-mono text-slate-500">
                  Click "Run &amp; Test" to execute your JavaScript and run automated tests.
                </div>
              ) : (
                consoleLogs.map((line, idx) => (
                  <div key={idx} className="text-xs sm:text-sm font-mono text-sky-300">&gt; {line}</div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default JsCodingStudio;
