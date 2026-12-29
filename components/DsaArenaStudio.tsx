import React, { useState, useEffect } from 'react';
import Editor, { loader } from '@monaco-editor/react';
import toast from 'react-hot-toast';
import { loadScopedJson, saveScopedJson, reportAdvanceCodingActivity } from '../utils/advanceCodingHelper';

loader.config({ paths: { vs: '/monaco/min/vs' } });

interface DsaProblem {
  id: string;
  title: string;
  difficulty: 'Easy' | 'Medium';
  pattern: string;
  timeBigO: string;
  spaceBigO: string;
  description: string;
  hint: string;
  fnName: string;
  starterCode: string;
  solutionCode: string;
  cases: { label: string; args: any[]; expected: any }[];
}

const DSA_PROBLEMS: DsaProblem[] = [
  {
    id: 'two-sum',
    title: '01 · Two Sum',
    difficulty: 'Easy',
    pattern: 'Hash Map Lookup',
    timeBigO: 'O(n)',
    spaceBigO: 'O(n)',
    description:
      'Given an array of integers `nums` and an integer `target`, return the indices `[i, j]` of the two numbers such that they add up to `target`.',
    hint: 'Store each visited number’s index in a Map or object: `seen[num] = i`. For each `num`, check if `target - num` is already in `seen`!',
    fnName: 'twoSum',
    starterCode: `function twoSum(nums, target) {\n  const seen = {};\n  // Loop through nums and return [seen[complement], i]\n}`,
    solutionCode: `function twoSum(nums, target) {\n  const seen = {};\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i];\n    if (need in seen) return [seen[need], i];\n    seen[nums[i]] = i;\n  }\n  return [];\n}`,
    cases: [
      { label: 'twoSum([2, 7, 11, 15], 9)', args: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { label: 'twoSum([3, 2, 4], 6)', args: [[3, 2, 4], 6], expected: [1, 2] },
      { label: 'twoSum([3, 3], 6)', args: [[3, 3], 6], expected: [0, 1] },
    ],
  },
  {
    id: 'palindrome',
    title: '02 · Valid Palindrome',
    difficulty: 'Easy',
    pattern: 'Two Pointers',
    timeBigO: 'O(n)',
    spaceBigO: 'O(1)',
    description:
      'Given a string `s`, return `true` if it reads the same forward and backward (case-insensitive, ignoring spaces), otherwise `false`.',
    hint: 'Normalize with `s.toLowerCase().replace(/[^a-z0-9]/g, "")`, then compare left and right pointers moving inward.',
    fnName: 'isPalindrome',
    starterCode: `function isPalindrome(s) {\n  const clean = s.toLowerCase().replace(/[^a-z0-9]/g, "");\n  // Use two pointers (left, right) or compare with reversed\n}`,
    solutionCode: `function isPalindrome(s) {\n  const clean = s.toLowerCase().replace(/[^a-z0-9]/g, "");\n  let l = 0, r = clean.length - 1;\n  while (l < r) {\n    if (clean[l] !== clean[r]) return false;\n    l++; r--;\n  }\n  return true;\n}`,
    cases: [
      { label: 'isPalindrome("Race car")', args: ['Race car'], expected: true },
      { label: 'isPalindrome("FutureLab")', args: ['FutureLab'], expected: false },
      { label: 'isPalindrome("madam")', args: ['madam'], expected: true },
    ],
  },
  {
    id: 'freq-counter',
    title: '03 · Most Frequent Item',
    difficulty: 'Easy',
    pattern: 'Frequency Counter',
    timeBigO: 'O(n)',
    spaceBigO: 'O(n)',
    description:
      'Given an array of strings or numbers `arr`, return the item that appears the most times.',
    hint: 'Count occurrences in `{}` while tracking `bestItem` and `bestCount`.',
    fnName: 'mostFrequent',
    starterCode: `function mostFrequent(arr) {\n  const counts = {};\n  // Count frequencies and return the most common item\n}`,
    solutionCode: `function mostFrequent(arr) {\n  const counts = {};\n  let best = arr[0], max = 0;\n  for (const item of arr) {\n    counts[item] = (counts[item] || 0) + 1;\n    if (counts[item] > max) { max = counts[item]; best = item; }\n  }\n  return best;\n}`,
    cases: [
      { label: 'mostFrequent(["js", "py", "js", "go"])', args: [['js', 'py', 'js', 'go']], expected: 'js' },
      { label: 'mostFrequent([1, 2, 2, 3, 2])', args: [[1, 2, 2, 3, 2]], expected: 2 },
    ],
  },
  {
    id: 'binary-search',
    title: '04 · Binary Search',
    difficulty: 'Medium',
    pattern: 'Divide & Conquer',
    timeBigO: 'O(log n)',
    spaceBigO: 'O(1)',
    description:
      'Given a sorted array `nums` and a `target`, return the index of `target` in `O(log n)` time, or `-1` if not found.',
    hint: 'Maintain `left = 0` and `right = nums.length - 1`. Compute `mid = Math.floor((left + right) / 2)` and halve the search space each step.',
    fnName: 'binarySearch',
    starterCode: `function binarySearch(nums, target) {\n  let left = 0, right = nums.length - 1;\n  // Loop while left <= right\n  return -1;\n}`,
    solutionCode: `function binarySearch(nums, target) {\n  let left = 0, right = nums.length - 1;\n  while (left <= right) {\n    const mid = Math.floor((left + right) / 2);\n    if (nums[mid] === target) return mid;\n    if (nums[mid] < target) left = mid + 1;\n    else right = mid - 1;\n  }\n  return -1;\n}`,
    cases: [
      { label: 'binarySearch([1, 3, 5, 7, 9], 7)', args: [[1, 3, 5, 7, 9], 7], expected: 3 },
      { label: 'binarySearch([1, 3, 5, 7, 9], 4)', args: [[1, 3, 5, 7, 9], 4], expected: -1 },
    ],
  },
  {
    id: 'valid-parens',
    title: '05 · Valid Brackets (Stack)',
    difficulty: 'Medium',
    pattern: 'Stack (LIFO)',
    timeBigO: 'O(n)',
    spaceBigO: 'O(n)',
    description:
      'Given a string `str` containing only `()[]{}`, return `true` if every opening bracket is closed in the correct order.',
    hint: 'Push opening brackets onto a `stack`. On a closing bracket, pop from `stack` and verify it matches.',
    fnName: 'isValidBrackets',
    starterCode: `function isValidBrackets(str) {\n  const stack = [];\n  const pairs = { ")": "(", "]": "[", "}": "{" };\n  // Loop through str\n}`,
    solutionCode: `function isValidBrackets(str) {\n  const stack = [];\n  const pairs = { ")": "(", "]": "[", "}": "{" };\n  for (const ch of str) {\n    if (ch === "(" || ch === "[" || ch === "{") stack.push(ch);\n    else if (stack.pop() !== pairs[ch]) return false;\n  }\n  return stack.length === 0;\n}`,
    cases: [
      { label: 'isValidBrackets("({[]})")', args: ['({[]})'], expected: true },
      { label: 'isValidBrackets("([)]")', args: ['([)]'], expected: false },
      { label: 'isValidBrackets("{[]")', args: ['{[]'], expected: false },
    ],
  },
];

interface DsaArenaStudioProps {
  onBack: () => void;
}

const DsaArenaStudio: React.FC<DsaArenaStudioProps> = ({ onBack }) => {
  const [idx, setIdx] = useState(0);
  const [codeMap, setCodeMap] = useState<Record<string, string>>(() => ({
    ...Object.fromEntries(DSA_PROBLEMS.map((p) => [p.id, p.starterCode])),
    ...loadScopedJson<Record<string, string>>('dsa_code', {}),
  }));
  const [passed, setPassed] = useState<Record<string, boolean>>(() =>
    loadScopedJson('dsa_passed', {})
  );
  const [showHint, setShowHint] = useState(false);
  const [results, setResults] = useState<{ label: string; pass: boolean; actual: any; expected: any }[]>([]);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  useEffect(() => {
    saveScopedJson('dsa_code', codeMap);
  }, [codeMap]);

  useEffect(() => {
    saveScopedJson('dsa_passed', passed);
  }, [passed]);

  const prob = DSA_PROBLEMS[idx];
  const code = codeMap[prob.id] ?? prob.starterCode;
  const solvedCount = DSA_PROBLEMS.filter((p) => passed[p.id]).length;

  const runTests = () => {
    try {
      const fn = new Function(`"use strict";\n${code}\nreturn ${prob.fnName};`)();
      if (typeof fn !== 'function') throw new Error(`Function "${prob.fnName}" not found.`);
      const out = prob.cases.map((c) => {
        const actual = fn(...JSON.parse(JSON.stringify(c.args)));
        const pass = JSON.stringify(actual) === JSON.stringify(c.expected);
        return { label: c.label, pass, actual, expected: c.expected };
      });
      setErrMsg(null);
      setResults(out);
      if (out.every((r) => r.pass)) {
        setPassed((p) => ({ ...p, [prob.id]: true }));
        toast.success(`${prob.title} solved!`);
        reportAdvanceCodingActivity({
          dedupeKey: `dsa_${prob.id}`,
          title: `DSA Arena: ${prob.title}`,
          category: 'Algorithms',
          points: 30,
        }).then((ok) => {
          if (ok) toast.success('+30 XP earned!');
        });
      } else {
        toast.error('Some test cases failed.');
      }
    } catch (e: any) {
      setErrMsg(e?.message || String(e));
      setResults([]);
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
          <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-300 font-mono text-xs font-black">
            O(n)
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-black text-white tracking-tight">
              DSA &amp; Coding Interview Arena
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Algorithmic challenges with Big-O Time/Space complexity &amp; multi-case test suites
            </p>
          </div>
        </div>
        <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] font-mono font-bold">
          {solvedCount}/{DSA_PROBLEMS.length} Problems Solved
        </span>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
        <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col min-h-0 overflow-hidden bg-[#0C111C]">
          <div className="p-3 border-b border-white/10 bg-[#080C15] flex items-center gap-1.5 overflow-x-auto">
            {DSA_PROBLEMS.map((p, i) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setIdx(i);
                  setResults([]);
                  setErrMsg(null);
                  setShowHint(false);
                }}
                className={`shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold border transition ${
                  i === idx
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                    : passed[p.id]
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                    : 'bg-white/[0.03] border-white/10 text-slate-400'
                }`}
              >
                {passed[p.id] ? '✓ ' : ''}0{i + 1}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest">
                <span className="text-cyan-300">{prob.pattern}</span>
                <span className="text-slate-600">•</span>
                <span className={prob.difficulty === 'Easy' ? 'text-emerald-300' : 'text-amber-300'}>
                  {prob.difficulty}
                </span>
              </div>
              <h2 className="text-xl font-bold text-white">{prob.title}</h2>
              <p className="text-sm text-slate-200 leading-relaxed">{prob.description}</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-white/10 bg-[#080C15] p-3">
                <div className="text-[10px] font-mono text-slate-500 uppercase">Target Time</div>
                <div className="text-sm font-mono font-bold text-emerald-300 mt-0.5">{prob.timeBigO}</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#080C15] p-3">
                <div className="text-[10px] font-mono text-slate-500 uppercase">Target Space</div>
                <div className="text-sm font-mono font-bold text-sky-300 mt-0.5">{prob.spaceBigO}</div>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#080C15] p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-wider text-amber-300">Algorithm Hint</span>
                <button
                  type="button"
                  onClick={() => setShowHint((v) => !v)}
                  className="text-[11px] font-mono text-slate-400 hover:text-white"
                >
                  {showHint ? 'Hide' : 'Reveal'}
                </button>
              </div>
              {showHint && <p className="text-sm text-slate-200 leading-relaxed">{prob.hint}</p>}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-col min-h-0 overflow-hidden bg-[#06090F]">
          <div className="shrink-0 px-4 py-2.5 border-b border-white/10 bg-[#0A0F1A] flex items-center justify-between">
            <span className="text-xs font-mono text-slate-300">solution.js — {prob.fnName}()</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCodeMap((p) => ({ ...p, [prob.id]: prob.solutionCode }))}
                className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/10 border border-white/10 text-[10px] font-mono text-amber-300"
              >
                Solution
              </button>
              <button
                type="button"
                onClick={runTests}
                className="px-3.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-black text-white transition"
              >
                ▶ Run All Cases
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-[200px]">
            <Editor
              height="100%"
              language="javascript"
              theme="vs-dark"
              value={code}
              onChange={(v) => setCodeMap((p) => ({ ...p, [prob.id]: v ?? '' }))}
              options={{ minimap: { enabled: false }, fontSize: 13, automaticLayout: true, scrollBeyondLastLine: false }}
            />
          </div>

          <div className="h-52 shrink-0 border-t border-white/10 bg-[#080C15] p-3.5 overflow-y-auto space-y-2">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Test Cases</div>
            {errMsg && (
              <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/40 text-xs font-mono text-rose-300">
                {errMsg}
              </div>
            )}
            {results.length === 0 && !errMsg ? (
              <div className="text-xs sm:text-sm font-mono text-slate-500">Click "Run All Cases" to execute test cases.</div>
            ) : (
              results.map((r, i) => (
                <div
                  key={i}
                  className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs sm:text-sm font-mono ${
                    r.pass
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                  }`}
                >
                  <span>{r.pass ? '✓ ' : '✗ '}{r.label}</span>
                  <span className="text-[11px]">
                    got {JSON.stringify(r.actual)} (expected {JSON.stringify(r.expected)})
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DsaArenaStudio;
