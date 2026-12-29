import React, { useState, useEffect, useMemo, useRef } from 'react';
import Editor, { loader } from '@monaco-editor/react';
import toast from 'react-hot-toast';
import { transpileJSX } from '../utils/mernSandboxRuntime';
import { loadScopedJson, saveScopedJson, reportAdvanceCodingActivity } from '../utils/advanceCodingHelper';
import { UI_STAGE_GROUPS } from '../constants/uiCloneStages';

loader.config({ paths: { vs: '/monaco/min/vs' } });

function compileTargetComponent(jsxCode: string): React.FC | null {
  try {
    const js = transpileJSX(jsxCode);
    const Comp = new Function(
      'React',
      'useState',
      'useEffect',
      'useMemo',
      'useRef',
      `${js}\nreturn TargetUI;`
    )(React, useState, useEffect, useMemo, useRef);
    return typeof Comp === 'function' ? Comp : null;
  } catch {
    return null;
  }
}

interface UiCloneStudioProps {
  onBack: () => void;
}

const UiCloneStudio: React.FC<UiCloneStudioProps> = ({ onBack }) => {
  const [stageIdx, setStageIdx] = useState(0);
  const [challengeIdx, setChallengeIdx] = useState(0);
  const [codeMap, setCodeMap] = useState<Record<string, string>>(() =>
    loadScopedJson<Record<string, string>>('uiclone_code_v2', {})
  );
  const [passed, setPassed] = useState<Record<string, boolean>>(() =>
    loadScopedJson('uiclone_passed_v2', {})
  );
  const [RenderedComp, setRenderedComp] = useState<React.FC | null>(null);
  const [TargetRefComp, setTargetRefComp] = useState<React.FC | null>(null);
  const [checkMsg, setCheckMsg] = useState<{ pass: boolean; detail: string } | null>(null);

  useEffect(() => {
    saveScopedJson('uiclone_code_v2', codeMap);
  }, [codeMap]);

  useEffect(() => {
    saveScopedJson('uiclone_passed_v2', passed);
  }, [passed]);

  const stageGroup = UI_STAGE_GROUPS[stageIdx];
  const ch = stageGroup.challenges[challengeIdx];
  const code = codeMap[ch.id] ?? ch.starterCode;

  const totalChallenges = UI_STAGE_GROUPS.reduce((sum, g) => sum + g.challenges.length, 0);
  const totalPassed = UI_STAGE_GROUPS.reduce(
    (sum, g) => sum + g.challenges.filter((c) => passed[c.id]).length,
    0
  );

  // Compile interactive Target Reference UI whenever challenge changes
  useEffect(() => {
    const comp = compileTargetComponent(ch.solutionCode);
    setTargetRefComp(() => comp);
  }, [ch.id, ch.solutionCode]);

  // Compile student's Live Output whenever code changes
  useEffect(() => {
    const comp = compileTargetComponent(code);
    if (comp) setRenderedComp(() => comp);
  }, [code]);

  const verifyLayout = () => {
    const res = ch.check(code);
    setCheckMsg(res);
    if (res.pass) {
      setPassed((p) => ({ ...p, [ch.id]: true }));
      toast.success('Stage challenge passed!');
      reportAdvanceCodingActivity({
        dedupeKey: `uiclone_${ch.id}`,
        title: `UI Studio (${stageGroup.label}): ${ch.title}`,
        category: 'React & CSS',
        points: 20,
      }).then((ok) => {
        if (ok) toast.success('+20 XP earned!');
      });
    } else {
      toast.error('Layout check did not match target yet.');
    }
  };

  return (
    <div className="flex flex-col lg:h-[calc(100vh-6rem)] min-h-[640px] bg-[#0A0E17] text-slate-100 rounded-2xl border border-white/10 overflow-hidden shadow-2xl">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#070A11] border-b border-white/10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-bold text-slate-300 border border-slate-700"
          >
            ← Back
          </button>
          <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-300 font-mono text-xs font-black">
            CSS
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-black text-white tracking-tight">
              CSS Grid, Flexbox &amp; React Hooks UI Studio
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              {UI_STAGE_GROUPS.length} Stages · {totalChallenges} Interactive Challenges (Simple Layouts → React Hooks Dashboards)
            </p>
          </div>
        </div>
        <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] font-mono font-bold">
          {totalPassed}/{totalChallenges} Challenges Passed
        </span>
      </div>

      {/* Stage Tabs Bar */}
      <div className="px-4 py-2 bg-[#080C15] border-b border-white/10 flex items-center gap-2 overflow-x-auto">
        {UI_STAGE_GROUPS.map((g, sIdx) => {
          const stageDoneCount = g.challenges.filter((c) => passed[c.id]).length;
          const isActive = sIdx === stageIdx;
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                setStageIdx(sIdx);
                setChallengeIdx(0);
                setCheckMsg(null);
              }}
              className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-mono border transition flex items-center gap-2 ${
                isActive
                  ? 'bg-sky-500/20 border-sky-400 text-sky-200 font-bold'
                  : 'bg-white/[0.02] border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              <span>{g.label}: {g.title}</span>
              <span className="px-1.5 py-0.5 rounded bg-black/40 text-[10px] text-emerald-300">
                {stageDoneCount}/{g.challenges.length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Split Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
        {/* LEFT: Challenge Pills + Target Reference + Live Output */}
        <div className="lg:col-span-6 border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col min-h-0 overflow-y-auto bg-[#0C111C] p-4 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {stageGroup.challenges.map((u, i) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    setChallengeIdx(i);
                    setCheckMsg(null);
                  }}
                  className={`shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold border transition ${
                    i === challengeIdx
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                      : passed[u.id]
                      ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                      : 'bg-white/[0.03] border-white/10 text-slate-400'
                  }`}
                >
                  {passed[u.id] ? '✓ ' : ''}0{i + 1}
                </button>
              ))}
            </div>
            <span className="text-[10px] font-mono text-slate-500">{stageGroup.subtitle}</span>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-wider">
              <span className="text-amber-300">{ch.tier}</span>
              <span className="text-slate-600">•</span>
              <span className="text-sky-300">{ch.concept}</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white">{ch.title}</h2>
            <p className="text-sm text-slate-200 leading-relaxed">{ch.brief}</p>
          </div>

          <div className="rounded-xl border border-emerald-500/25 bg-[#070A11] p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-300">
                Target Reference UI
              </span>
              <span className="text-[10px] font-mono text-slate-400">Interactive Preview</span>
            </div>
            {TargetRefComp ? <TargetRefComp key={`ref-${ch.id}`} /> : null}
          </div>

          <div className="rounded-xl border border-sky-500/25 bg-[#070A11] p-3.5 space-y-2">
            <div className="text-[10px] font-mono uppercase tracking-widest text-sky-300">
              Your Live Output
            </div>
            {RenderedComp ? (
              <RenderedComp key={`live-${ch.id}`} />
            ) : (
              <div className="text-xs text-slate-500">Fix JSX syntax to preview.</div>
            )}
          </div>
        </div>

        {/* RIGHT: JSX + Tailwind + Hooks Editor (Word Wrapped!) */}
        <div className="lg:col-span-6 flex flex-col min-h-0 overflow-hidden bg-[#06090F]">
          <div className="shrink-0 px-4 py-2.5 border-b border-white/10 bg-[#0A0F1A] flex items-center justify-between">
            <span className="text-xs font-mono text-slate-300">TargetUI.jsx (Word Wrap ON · Hooks Enabled)</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setCodeMap((p) => {
                    const next = { ...p };
                    delete next[ch.id];
                    return next;
                  });
                  setCheckMsg(null);
                }}
                className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/10 border border-white/10 text-[10px] font-mono text-slate-300"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setCodeMap((p) => ({ ...p, [ch.id]: ch.solutionCode }))}
                className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/10 border border-white/10 text-[10px] font-mono text-amber-300"
              >
                Load Solution
              </button>
              <button
                type="button"
                onClick={verifyLayout}
                className="px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-black text-white transition"
              >
                ✓ Verify Stage
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-[220px]">
            <Editor
              height="100%"
              language="javascript"
              theme="vs-dark"
              value={code}
              onChange={(v) => setCodeMap((p) => ({ ...p, [ch.id]: v ?? '' }))}
              options={{
                minimap: { enabled: false },
                fontSize: 13,
                wordWrap: 'on',
                wrappingIndent: 'indent',
                automaticLayout: true,
                scrollBeyondLastLine: false,
                padding: { top: 10 },
              }}
            />
          </div>

          <div className="h-32 shrink-0 border-t border-white/10 bg-[#080C15] p-3.5 flex flex-col justify-between">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                Layout &amp; Hooks Verification
              </div>
              {!checkMsg ? (
                <div className="text-xs sm:text-sm font-mono text-slate-500">
                  Edit TargetUI.jsx above, then click "Verify Stage".
                </div>
              ) : (
                <div
                  className={`p-3 rounded-lg border text-xs sm:text-sm font-mono ${
                    checkMsg.pass
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                  }`}
                >
                  {checkMsg.pass ? '✓ ' : '✗ '}
                  {checkMsg.detail}
                </div>
              )}
            </div>
            {checkMsg?.pass && (
              <div className="flex justify-end">
                {challengeIdx < stageGroup.challenges.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setChallengeIdx((i) => i + 1);
                      setCheckMsg(null);
                    }}
                    className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-[11px] font-bold text-white"
                  >
                    Next Challenge →
                  </button>
                ) : stageIdx < UI_STAGE_GROUPS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setStageIdx((s) => s + 1);
                      setChallengeIdx(0);
                      setCheckMsg(null);
                    }}
                    className="px-3 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-[11px] font-bold text-white"
                  >
                    Next Stage ({UI_STAGE_GROUPS[stageIdx + 1].label}) →
                  </button>
                ) : null}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UiCloneStudio;
