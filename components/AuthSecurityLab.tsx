import React, { useState, useEffect } from 'react';
import Editor, { loader } from '@monaco-editor/react';
import toast from 'react-hot-toast';
import { loadScopedJson, saveScopedJson, reportAdvanceCodingActivity } from '../utils/advanceCodingHelper';

loader.config({ paths: { vs: '/monaco/min/vs' } });

interface AuthStage {
  id: string;
  level: string;
  title: string;
  objective: string;
  standsFor: string;
  represents: string;
  explanation: string;
  prompt: string;
  starterCode: string;
  solutionCode: string;
  validate: (code: string) => { pass: boolean; detail: string; status: number; response: any };
}

const AUTH_STAGES: AuthStage[] = [
  {
    id: 'hash-password',
    level: 'Stage 01 · Password Security',
    title: 'Why We Hash Passwords (Salt + Hash)',
    objective: 'Never store plain-text passwords in MongoDB; convert them into one-way salted hashes before saving.',
    standsFor: 'One-Way Cryptographic Hash + Random Salt',
    represents:
      'Turning "secret123" into an irreversible fingerprint like "$2b$10$9k..." so even if a database leaks, attackers cannot read user passwords.',
    explanation:
      'A hash function is one-way (you cannot reverse it). Adding a unique random salt ensures two users with the same password get completely different hashes.',
    prompt:
      'Complete `registerUser(email, password)` so it rejects passwords shorter than 6 characters (`{ error: "Too short" }`) and returns `{ email, passwordHash: "hashed_" + password }` instead of plain `password`.',
    starterCode: `function registerUser(email, password) {\n  // 1. If password.length < 6, return { error: "Too short" }\n  // 2. Return { email, passwordHash: "hashed_" + password } (never return raw password!)\n  return { email, password };\n}`,
    solutionCode: `function registerUser(email, password) {\n  if (!password || password.length < 6) {\n    return { error: "Too short" };\n  }\n  return { email, passwordHash: "hashed_" + password };\n}`,
    validate: (code) => {
      const fn = new Function(`${code}\nreturn registerUser;`)();
      const bad = fn('ada@futurelab.ng', '123');
      const good = fn('ada@futurelab.ng', 'secure99');
      const pass =
        bad?.error === 'Too short' &&
        typeof good?.passwordHash === 'string' &&
        good.passwordHash.includes('hashed_') &&
        !('password' in good);
      return {
        pass,
        status: pass ? 201 : 400,
        response: pass ? good : bad,
        detail: pass
          ? 'Short password rejected & valid password hashed without exposing plain text!'
          : 'Ensure <6 chars returns { error: "Too short" } and valid returns { email, passwordHash } without raw password.',
      };
    },
  },
  {
    id: 'jwt-middleware',
    level: 'Stage 02 · JWT Auth Middleware',
    title: 'Protecting Express Routes with Bearer Tokens',
    objective: 'Inspect the `Authorization: Bearer <token>` header and return HTTP 401 when missing or invalid.',
    standsFor: 'JWT = JSON Web Token (Header . Payload . Signature)',
    represents:
      'A tamper-proof digital boarding pass issued at login and checked by middleware on every protected route.',
    explanation:
      'Express middleware checks `req.headers.authorization`. If it does not start with `"Bearer "`, block the request immediately with `res.status(401)`. Otherwise attach `req.user` and call `next()`.',
    prompt:
      'Complete `authMiddleware(req, res, next)` so it checks `req.headers.authorization`. If missing or not starting with `"Bearer "`, call `res.status(401).json({ error: "Unauthorized" })`. Otherwise set `req.user = { role: "student" }` and call `next()`.',
    starterCode: `function authMiddleware(req, res, next) {\n  const auth = req.headers?.authorization || "";\n  // Check if auth starts with "Bearer " and has a token\n  // On failure: return res.status(401).json({ error: "Unauthorized" });\n  // On success: req.user = { role: "student" }; next();\n}`,
    solutionCode: `function authMiddleware(req, res, next) {\n  const auth = req.headers?.authorization || "";\n  if (!auth.startsWith("Bearer ") || auth.length <= 7) {\n    return res.status(401).json({ error: "Unauthorized" });\n  }\n  req.user = { role: "student" };\n  next();\n}`,
    validate: (code) => {
      const fn = new Function(`${code}\nreturn authMiddleware;`)();
      const makeRes = () => {
        const out: any = { code: 200, body: null };
        out.status = (c: number) => {
          out.code = c;
          return out;
        };
        out.json = (b: any) => {
          out.body = b;
          return out;
        };
        return out;
      };
      let nextCalled = false;
      const r1 = makeRes();
      fn({ headers: {} }, r1, () => {
        nextCalled = true;
      });
      const req2: any = { headers: { authorization: 'Bearer fl_token_123' } };
      const r2 = makeRes();
      fn(req2, r2, () => {
        nextCalled = true;
      });
      const pass = r1.code === 401 && r1.body?.error === 'Unauthorized' && nextCalled && req2.user?.role === 'student';
      return {
        pass,
        status: pass ? 200 : r1.code,
        response: pass ? { protectedData: 'Access granted', user: req2.user } : r1.body,
        detail: pass
          ? 'Unauthenticated requests blocked (401) and valid Bearer token passed to next()!'
          : 'Return 401 JSON when Bearer token is missing, and set req.user + call next() when valid.',
      };
    },
  },
  {
    id: 'rbac-guard',
    level: 'Stage 03 · Role-Based Access (RBAC)',
    title: 'Blocking Non-Admin Users (403 Forbidden)',
    objective: 'Distinguish between 401 Unauthorized (not logged in) and 403 Forbidden (logged in, but wrong role).',
    standsFor: 'RBAC = Role-Based Access Control',
    represents:
      'A student can log into the building (200), but only an instructor or admin can enter the Staff Room (403 if student).',
    explanation:
      'After authentication confirms who the user is, authorization checks `req.user.role`. If `req.user.role !== "admin"`, return HTTP 403.',
    prompt:
      'Complete `requireAdmin(req, res, next)` so it returns `res.status(403).json({ error: "Admin only" })` unless `req.user?.role === "admin"`, otherwise calls `next()`.',
    starterCode: `function requireAdmin(req, res, next) {\n  // If req.user?.role !== "admin", return 403 JSON\n  // Otherwise call next()\n}`,
    solutionCode: `function requireAdmin(req, res, next) {\n  if (req.user?.role !== "admin") {\n    return res.status(403).json({ error: "Admin only" });\n  }\n  next();\n}`,
    validate: (code) => {
      const fn = new Function(`${code}\nreturn requireAdmin;`)();
      const makeRes = () => {
        const out: any = { code: 200, body: null };
        out.status = (c: number) => {
          out.code = c;
          return out;
        };
        out.json = (b: any) => {
          out.body = b;
          return out;
        };
        return out;
      };
      let studentNext = false;
      let adminNext = false;
      const rStudent = makeRes();
      fn({ user: { role: 'student' } }, rStudent, () => {
        studentNext = true;
      });
      const rAdmin = makeRes();
      fn({ user: { role: 'admin' } }, rAdmin, () => {
        adminNext = true;
      });
      const pass = rStudent.code === 403 && !studentNext && Boolean(adminNext);
      return {
        pass,
        status: pass ? 200 : rStudent.code,
        response: pass ? { adminAccess: true } : rStudent.body,
        detail: pass
          ? 'Student blocked with 403 Forbidden; Admin allowed through!'
          : 'Check req.user?.role !== "admin" -> return 403, otherwise next().',
      };
    },
  },
];

const SAMPLE_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1XzQwMiIsIm5hbWUiOiJBbWFyYSBPZ2EiLCJyb2xlIjoic3R1ZGVudCJ9.fL_s1gnAtur3_v3r1f13d';

interface AuthSecurityLabProps {
  onBack: () => void;
}

const AuthSecurityLab: React.FC<AuthSecurityLabProps> = ({ onBack }) => {
  const [stageIdx, setStageIdx] = useState(0);
  const [codeByStage, setCodeByStage] = useState<Record<string, string>>(() => ({
    ...Object.fromEntries(AUTH_STAGES.map((s) => [s.id, s.starterCode])),
    ...loadScopedJson<Record<string, string>>('auth_code', {}),
  }));
  const [passed, setPassed] = useState<Record<string, boolean>>(() =>
    loadScopedJson('auth_passed', {})
  );
  const [jwtToken, setJwtToken] = useState(SAMPLE_JWT);
  const [testResult, setTestResult] = useState<{ pass: boolean; detail: string; status: number; response: any } | null>(
    null
  );

  useEffect(() => {
    saveScopedJson('auth_code', codeByStage);
  }, [codeByStage]);

  useEffect(() => {
    saveScopedJson('auth_passed', passed);
  }, [passed]);

  const stage = AUTH_STAGES[stageIdx];
  const code = codeByStage[stage.id] ?? stage.starterCode;
  const passedCount = AUTH_STAGES.filter((s) => passed[s.id]).length;

  const decodePart = (part: string) => {
    try {
      const norm = part.replace(/-/g, '+').replace(/_/g, '/');
      return JSON.stringify(JSON.parse(atob(norm)), null, 2);
    } catch {
      return 'Invalid Base64URL segment';
    }
  };
  const jwtParts = jwtToken.split('.');

  const runCheck = () => {
    try {
      const res = stage.validate(code);
      setTestResult(res);
      if (res.pass) {
        setPassed((p) => ({ ...p, [stage.id]: true }));
        toast.success('Security check passed!');
        reportAdvanceCodingActivity({
          dedupeKey: `auth_${stage.id}`,
          title: `Auth Security: ${stage.title}`,
          category: 'Security & Auth',
          points: 25,
        }).then((ok) => {
          if (ok) toast.success('+25 XP earned!');
        });
      } else {
        toast.error('Security test failed — check details below.');
      }
    } catch (err: any) {
      setTestResult({ pass: false, status: 500, response: { error: err?.message }, detail: err?.message || 'Error' });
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
          <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-300 font-mono text-xs font-black">
            JWT
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-black text-white tracking-tight">
              REST API &amp; Auth Security Lab
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Password hashing, JWT inspection, Bearer middleware &amp; Role-Based Access Control
            </p>
          </div>
        </div>
        <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] font-mono font-bold">
          {passedCount}/{AUTH_STAGES.length} Security Labs Passed
        </span>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
        {/* LEFT: Lesson + Interactive JWT Inspector */}
        <div className="lg:col-span-6 border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col min-h-0 overflow-hidden bg-[#0C111C]">
          <div className="p-3 border-b border-white/10 bg-[#080C15] flex items-center gap-1.5">
            {AUTH_STAGES.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  setStageIdx(idx);
                  setTestResult(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-mono font-bold border transition ${
                  idx === stageIdx
                    ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                    : passed[st.id]
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                    : 'bg-white/[0.03] border-white/10 text-slate-400'
                }`}
              >
                {passed[st.id] ? '✓ ' : ''}0{idx + 1}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-rose-300">{stage.level}</div>
              <h2 className="text-xl font-bold text-white mt-1">{stage.title}</h2>
              <p className="text-sm text-slate-200 mt-2 leading-relaxed">{stage.objective}</p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#080C15] p-4 space-y-3 text-sm leading-relaxed">
              <div className="text-sky-300 font-semibold">
                Stands For: <span className="text-slate-200 font-normal">{stage.standsFor}</span>
              </div>
              <div className="text-purple-300 font-semibold">
                Represents: <span className="text-slate-200 font-normal">{stage.represents}</span>
              </div>
              <p className="text-slate-200 leading-relaxed">{stage.explanation}</p>
            </div>

            {/* Interactive JWT Decoder */}
            <div className="rounded-xl border border-white/10 bg-[#070A11] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-widest text-amber-300">
                  Live JWT Token Inspector
                </span>
                <button
                  type="button"
                  onClick={() => setJwtToken(SAMPLE_JWT)}
                  className="text-[10px] font-mono text-slate-400 hover:text-white"
                >
                  Reset Sample
                </button>
              </div>
              <textarea
                rows={2}
                value={jwtToken}
                onChange={(e) => setJwtToken(e.target.value)}
                className="w-full p-2.5 rounded-lg bg-[#05070C] border border-white/10 text-[11px] font-mono text-amber-300"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="rounded-lg bg-[#05070C] border border-rose-500/20 p-2.5">
                  <div className="text-[10px] font-mono text-rose-300 mb-1">HEADER</div>
                  <pre className="text-[10px] font-mono text-slate-300 overflow-x-auto">
                    {decodePart(jwtParts[0] || '')}
                  </pre>
                </div>
                <div className="rounded-lg bg-[#05070C] border border-purple-500/20 p-2.5">
                  <div className="text-[10px] font-mono text-purple-300 mb-1">PAYLOAD (Claims)</div>
                  <pre className="text-[10px] font-mono text-slate-300 overflow-x-auto">
                    {decodePart(jwtParts[1] || '')}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Code Editor + Security Test Output */}
        <div className="lg:col-span-6 flex flex-col min-h-0 overflow-hidden bg-[#06090F]">
          <div className="shrink-0 p-4 border-b border-white/10 bg-[#0A0F1A] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-rose-300">
                Security Middleware Challenge
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCodeByStage((p) => ({ ...p, [stage.id]: stage.solutionCode }))}
                  className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/10 border border-white/10 text-[10px] font-mono text-amber-300"
                >
                  Load Solution
                </button>
                <button
                  type="button"
                  onClick={runCheck}
                  className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-black text-white transition"
                >
                  ▶ Test Security
                </button>
              </div>
            </div>
            <p className="text-sm text-slate-200 leading-relaxed">{stage.prompt}</p>
          </div>

          <div className="flex-1 min-h-[200px]">
            <Editor
              height="100%"
              language="javascript"
              theme="vs-dark"
              value={code}
              onChange={(v) => setCodeByStage((p) => ({ ...p, [stage.id]: v ?? '' }))}
              options={{ minimap: { enabled: false }, fontSize: 13, automaticLayout: true, scrollBeyondLastLine: false }}
            />
          </div>

          <div className="h-48 shrink-0 border-t border-white/10 bg-[#080C15] p-3.5 overflow-y-auto space-y-2">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              Security Verification Result
            </div>
            {!testResult ? (
              <div className="text-xs sm:text-sm font-mono text-slate-500">Click "Test Security" to verify your implementation.</div>
            ) : (
              <>
                <div
                  className={`p-3 rounded-lg border text-xs sm:text-sm font-mono ${
                    testResult.pass
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                  }`}
                >
                  {testResult.pass ? '✓ ' : '✗ '}HTTP {testResult.status} — {testResult.detail}
                </div>
                <pre className="p-2.5 rounded-lg bg-[#05070C] border border-white/10 text-[11px] font-mono text-cyan-300 overflow-x-auto">
                  {JSON.stringify(testResult.response, null, 2)}
                </pre>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthSecurityLab;
