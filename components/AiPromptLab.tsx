import React, { useState, useEffect } from 'react';
import Editor, { loader } from '@monaco-editor/react';
import toast from 'react-hot-toast';
import { loadScopedJson, saveScopedJson, reportAdvanceCodingActivity } from '../utils/advanceCodingHelper';

loader.config({ paths: { vs: '/monaco/min/vs' } });

interface AiStage {
  id: string;
  level: string;
  title: string;
  concept: string;
  explanation: string;
  promptTask: string;
  defaultSystem: string;
  defaultUser: string;
  starterCode: string;
  solutionCode: string;
  validate: (code: string) => Promise<{ pass: boolean; detail: string; output: any }>;
}

const AI_STAGES: AiStage[] = [
  {
    id: 'system-prompt',
    level: 'Stage 01 · System vs User Prompts',
    title: 'Shaping AI Persona & Rules with System Prompts',
    concept: 'systemInstruction + userPrompt + temperature',
    explanation:
      'The System Prompt sets the AI’s role, tone, and constraints (e.g., "Explain to a 14-year-old student in 2 sentences"). The User Prompt is the specific question.',
    promptTask:
      'Complete `buildPayload(topic)` so it returns `{ model: "gemini-2.5-flash", systemInstruction: "You are a FutureLab coding tutor.", prompt: "Explain " + topic, temperature: 0.3 }`.',
    defaultSystem: 'You are a friendly FutureLab coding mentor for Nigerian secondary students.',
    defaultUser: 'Explain what an API endpoint is in simple words.',
    starterCode: `function buildPayload(topic) {\n  return {\n    model: "",\n    systemInstruction: "",\n    prompt: "",\n    temperature: 1,\n  };\n}`,
    solutionCode: `function buildPayload(topic) {\n  return {\n    model: "gemini-2.5-flash",\n    systemInstruction: "You are a FutureLab coding tutor.",\n    prompt: "Explain " + topic,\n    temperature: 0.3,\n  };\n}`,
    validate: async (code) => {
      const fn = new Function(`${code}\nreturn buildPayload;`)();
      const out = fn('Recursion');
      const pass =
        out?.model === 'gemini-2.5-flash' &&
        typeof out?.systemInstruction === 'string' &&
        out.systemInstruction.length > 5 &&
        out?.prompt === 'Explain Recursion' &&
        out?.temperature === 0.3;
      return {
        pass,
        output: out,
        detail: pass
          ? 'Structured AI request payload verified!'
          : 'Check model, systemInstruction, prompt ("Explain Recursion"), and temperature (0.3).',
      };
    },
  },
  {
    id: 'json-output',
    level: 'Stage 02 · Structured JSON Output',
    title: 'Parsing & Validating AI JSON Responses',
    concept: 'JSON.parse() + responseMimeType: "application/json"',
    explanation:
      'Apps cannot reliably parse free-form paragraphs. Asking the model for strict JSON lets your React UI render flashcards, quizzes, or summaries directly.',
    promptTask:
      'Complete `parseQuizResponse(rawText)` to strip optional ```json fences, run `JSON.parse()`, and return `{ question, answer }` safely (or `{ error: "Invalid JSON" }` on failure).',
    defaultSystem: 'Always respond with valid JSON containing keys: summary, keyPoints (array).',
    defaultUser: 'Summarize how HTTP status codes 200, 404, and 500 work.',
    starterCode: `function parseQuizResponse(rawText) {\n  try {\n    const clean = rawText.replace(/\`\`\`json|\`\`\`/g, "").trim();\n    // Parse clean JSON and return it\n  } catch (err) {\n    return { error: "Invalid JSON" };\n  }\n}`,
    solutionCode: `function parseQuizResponse(rawText) {\n  try {\n    const clean = rawText.replace(/\`\`\`json|\`\`\`/g, "").trim();\n    return JSON.parse(clean);\n  } catch (err) {\n    return { error: "Invalid JSON" };\n  }\n}`,
    validate: async (code) => {
      const fn = new Function(`${code}\nreturn parseQuizResponse;`)();
      const ok1 = fn('```json\n{"question":"2+2?","answer":"4"}\n```');
      const bad = fn('not json');
      const pass = ok1?.question === '2+2?' && ok1?.answer === '4' && bad?.error === 'Invalid JSON';
      return {
        pass,
        output: { validParsed: ok1, invalidFallback: bad },
        detail: pass
          ? 'AI JSON fence stripping & error fallback verified!'
          : 'Ensure parseQuizResponse parses fenced JSON and returns { error: "Invalid JSON" } on bad input.',
      };
    },
  },
];

interface AiPromptLabProps {
  onBack: () => void;
}

const AiPromptLab: React.FC<AiPromptLabProps> = ({ onBack }) => {
  const [stageIdx, setStageIdx] = useState(0);
  const stage = AI_STAGES[stageIdx];

  const [systemPrompt, setSystemPrompt] = useState(stage.defaultSystem);
  const [userPrompt, setUserPrompt] = useState(stage.defaultUser);
  const [temperature, setTemperature] = useState(0.3);
  const [simResponse, setSimResponse] = useState<string | null>(null);

  const [codeMap, setCodeMap] = useState<Record<string, string>>(() => ({
    ...Object.fromEntries(AI_STAGES.map((s) => [s.id, s.starterCode])),
    ...loadScopedJson<Record<string, string>>('ai_code', {}),
  }));
  const [passed, setPassed] = useState<Record<string, boolean>>(() =>
    loadScopedJson('ai_passed', {})
  );
  const [codeResult, setCodeResult] = useState<{ pass: boolean; detail: string; output: any } | null>(null);

  useEffect(() => {
    saveScopedJson('ai_code', codeMap);
  }, [codeMap]);

  useEffect(() => {
    saveScopedJson('ai_passed', passed);
  }, [passed]);

  const code = codeMap[stage.id] ?? stage.starterCode;
  const passedCount = AI_STAGES.filter((s) => passed[s.id]).length;

  const runPromptPreview = () => {
    const wantsJson = /json/i.test(systemPrompt) || /json/i.test(userPrompt);
    const simulated = wantsJson
      ? JSON.stringify(
          {
            summary: `Response tuned at temperature=${temperature} for: "${userPrompt}"`,
            keyPoints: ['200 OK: Request succeeded', '404 Not Found: Missing resource', '500: Server error'],
          },
          null,
          2
        )
      : `[Tutor @ temp=${temperature}]: Great question! "${userPrompt}" — Think of an API endpoint like a restaurant counter: you send an order (request) to a specific window (/api/students) and receive your meal (JSON response).`;
    setSimResponse(simulated);
  };

  const runCodeTest = async () => {
    try {
      const res = await stage.validate(code);
      setCodeResult(res);
      if (res.pass) {
        setPassed((p) => ({ ...p, [stage.id]: true }));
        toast.success('AI Integration check passed!');
        reportAdvanceCodingActivity({
          dedupeKey: `ai_${stage.id}`,
          title: `AI Integration: ${stage.title}`,
          category: 'AI Engineering',
          points: 25,
        }).then((ok) => {
          if (ok) toast.success('+25 XP earned!');
        });
      } else {
        toast.error('Check failed — inspect output below.');
      }
    } catch (e: any) {
      setCodeResult({ pass: false, detail: e?.message || String(e), output: null });
    }
  };

  return (
    <div className="flex flex-col lg:h-[calc(100vh-6rem)] min-h-[620px] bg-[#0A0E17] text-slate-100 rounded-2xl border border-white/10 overflow-hidden shadow-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#070A11] border-b border-white/10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-bold text-slate-300 border border-slate-700"
          >
            ← Back
          </button>
          <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-300 font-mono text-xs font-black">
            AI
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-black text-white tracking-tight">
              AI Prompt Engineering &amp; API Integration Lab
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              System prompts, temperature tuning, structured JSON outputs &amp; JS integration
            </p>
          </div>
        </div>
        <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] font-mono font-bold">
          {passedCount}/{AI_STAGES.length} Labs Passed
        </span>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
        {/* LEFT: Lesson + Interactive Prompt Playground */}
        <div className="lg:col-span-6 border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col min-h-0 overflow-y-auto bg-[#0C111C] p-5 space-y-5">
          <div className="flex items-center gap-1.5">
            {AI_STAGES.map((st, i) => (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  setStageIdx(i);
                  setSystemPrompt(st.defaultSystem);
                  setUserPrompt(st.defaultUser);
                  setSimResponse(null);
                  setCodeResult(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-mono font-bold border transition ${
                  i === stageIdx
                    ? 'bg-indigo-500/20 border-indigo-400 text-indigo-200'
                    : passed[st.id]
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                    : 'bg-white/[0.03] border-white/10 text-slate-400'
                }`}
              >
                {passed[st.id] ? '✓ ' : ''}0{i + 1}
              </button>
            ))}
          </div>

          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-indigo-300">{stage.level}</div>
            <h2 className="text-xl font-bold text-white mt-1">{stage.title}</h2>
            <p className="text-sm text-slate-200 mt-2 leading-relaxed">{stage.explanation}</p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#070A11] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-widest text-indigo-300">
                Interactive Prompt Sandbox
              </span>
              <span className="text-[10px] font-mono text-slate-400">temp: {temperature}</span>
            </div>
            <div>
              <label className="text-[10px] font-mono text-slate-400 block mb-1">System Instruction</label>
              <input
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-[#05070C] border border-white/10 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[10px] font-mono text-slate-400 block mb-1">User Prompt</label>
              <input
                value={userPrompt}
                onChange={(e) => setUserPrompt(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-[#05070C] border border-white/10 text-xs text-white"
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={temperature}
                onChange={(e) => setTemperature(Number(e.target.value))}
                className="flex-1"
              />
              <button
                type="button"
                onClick={runPromptPreview}
                className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white"
              >
                Test Prompt
              </button>
            </div>
            {simResponse && (
              <pre className="p-3 rounded-lg bg-[#05070C] border border-indigo-500/30 text-xs sm:text-sm font-mono text-emerald-300 whitespace-pre-wrap leading-relaxed">
                {simResponse}
              </pre>
            )}
          </div>
        </div>

        {/* RIGHT: Code Integration Exercise */}
        <div className="lg:col-span-6 flex flex-col min-h-0 overflow-hidden bg-[#06090F]">
          <div className="shrink-0 p-4 border-b border-white/10 bg-[#0A0F1A] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-indigo-300">
                API Integration Exercise
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCodeMap((p) => ({ ...p, [stage.id]: stage.solutionCode }))}
                  className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/10 border border-white/10 text-[10px] font-mono text-amber-300"
                >
                  Solution
                </button>
                <button
                  type="button"
                  onClick={runCodeTest}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-black text-white transition"
                >
                  ▶ Run &amp; Verify
                </button>
              </div>
            </div>
            <p className="text-sm text-slate-200 leading-relaxed">{stage.promptTask}</p>
          </div>

          <div className="flex-1 min-h-[200px]">
            <Editor
              height="100%"
              language="javascript"
              theme="vs-dark"
              value={code}
              onChange={(v) => setCodeMap((p) => ({ ...p, [stage.id]: v ?? '' }))}
              options={{ minimap: { enabled: false }, fontSize: 13, automaticLayout: true, scrollBeyondLastLine: false }}
            />
          </div>

          <div className="h-44 shrink-0 border-t border-white/10 bg-[#080C15] p-3.5 overflow-y-auto space-y-2">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              Integration Test Output
            </div>
            {!codeResult ? (
              <div className="text-xs sm:text-sm font-mono text-slate-500">Click "Run &amp; Verify" to test your JS integration.</div>
            ) : (
              <>
                <div
                  className={`p-3 rounded-lg border text-xs sm:text-sm font-mono ${
                    codeResult.pass
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                  }`}
                >
                  {codeResult.pass ? '✓ ' : '✗ '}
                  {codeResult.detail}
                </div>
                {codeResult.output && (
                  <pre className="p-2.5 rounded-lg bg-[#05070C] border border-white/10 text-[11px] font-mono text-cyan-300 overflow-x-auto">
                    {JSON.stringify(codeResult.output, null, 2)}
                  </pre>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AiPromptLab;
