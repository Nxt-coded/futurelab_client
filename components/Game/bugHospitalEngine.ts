/**
 * Bug Hospital — Standalone Python-Subset Diagnostic Sandbox & Multi-Case Test Runner
 * Runs real Python snippets (variables, arithmetic, strings, lists, indexing, for loops,
 * if/elif/else, functions, return values, print()) 100% offline in <1ms.
 */

export interface TestCaseResult {
  label: string;
  inputsDisplay: string;
  expected: string;
  actual: string;
  passed: boolean;
  error?: string;
}

export interface DiagnosticRunResult {
  allPassed: boolean;
  passedCount: number;
  totalCount: number;
  syntaxError: string | null;
  errorLine: number | null;
  cases: TestCaseResult[];
}

export interface BugTestCase {
  label: string;
  presetVars?: Record<string, any>; // Variables injected before running user code
  callExpr?: string;                // Optional function call e.g. "double_xp(100)"
  expectedOutput: string;           // Expected stdout OR stringified return value
}

// ─── Tokenizer & Expression Parser ──────────────────────────────────────────

type Expr =
  | { kind: 'num'; value: number }
  | { kind: 'str'; value: string }
  | { kind: 'bool'; value: boolean }
  | { kind: 'none' }
  | { kind: 'ident'; name: string }
  | { kind: 'list'; items: Expr[] }
  | { kind: 'index'; target: Expr; index: Expr }
  | { kind: 'call'; callee: Expr; args: Expr[] }
  | { kind: 'unary'; op: 'not' | '-'; operand: Expr }
  | { kind: 'binary'; op: string; left: Expr; right: Expr };

type Stmt =
  | { kind: 'assign'; name: string; value: Expr; line: number }
  | { kind: 'aug_assign'; name: string; op: '+' | '-' | '*'; value: Expr; line: number }
  | { kind: 'expr'; expr: Expr; line: number }
  | { kind: 'for_range'; varName: string; args: Expr[]; body: Stmt[]; line: number }
  | { kind: 'for_in'; varName: string; iterExpr: Expr; body: Stmt[]; line: number }
  | { kind: 'if'; branches: { test: Expr | null; body: Stmt[] }[]; line: number }
  | { kind: 'def'; name: string; params: string[]; body: Stmt[]; line: number }
  | { kind: 'return'; value: Expr | null; line: number };

interface Token {
  type: 'num' | 'str' | 'ident' | 'op' | 'punct' | 'eof';
  value: string;
}

function tokenize(src: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const q = ch;
      let s = '';
      i++;
      while (i < src.length && src[i] !== q) s += src[i++];
      if (i >= src.length) throw new Error('Unterminated string quote');
      i++;
      tokens.push({ type: 'str', value: s });
      continue;
    }
    if (/\d/.test(ch)) {
      let n = '';
      while (i < src.length && /[\d.]/.test(src[i])) n += src[i++];
      tokens.push({ type: 'num', value: n });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let id = '';
      while (i < src.length && /[a-zA-Z0-9_]/.test(src[i])) id += src[i++];
      if (id === 'and' || id === 'or' || id === 'not') tokens.push({ type: 'op', value: id });
      else tokens.push({ type: 'ident', value: id });
      continue;
    }
    const two = src.slice(i, i + 2);
    if (['==', '!=', '>=', '<='].includes(two)) {
      tokens.push({ type: 'op', value: two });
      i += 2;
      continue;
    }
    if ('+-*/%><'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if ('()[],.:'.includes(ch)) {
      tokens.push({ type: 'punct', value: ch });
      i++;
      continue;
    }
    throw new Error(`Unexpected symbol "${ch}"`);
  }
  tokens.push({ type: 'eof', value: '' });
  return tokens;
}

function parseExpr(src: string): Expr {
  const tokens = tokenize(src);
  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];
  const expect = (type: Token['type'], val?: string) => {
    const t = peek();
    if (t.type !== type || (val !== undefined && t.value !== val)) {
      throw new Error(`Expected "${val ?? type}" near "${t.value || 'end'}"`);
    }
    return consume();
  };

  function parseOr(): Expr {
    let l = parseAnd();
    while (peek().type === 'op' && peek().value === 'or') {
      consume();
      l = { kind: 'binary', op: 'or', left: l, right: parseAnd() };
    }
    return l;
  }
  function parseAnd(): Expr {
    let l = parseNot();
    while (peek().type === 'op' && peek().value === 'and') {
      consume();
      l = { kind: 'binary', op: 'and', left: l, right: parseNot() };
    }
    return l;
  }
  function parseNot(): Expr {
    if (peek().type === 'op' && peek().value === 'not') {
      consume();
      return { kind: 'unary', op: 'not', operand: parseNot() };
    }
    return parseCmp();
  }
  function parseCmp(): Expr {
    let l = parseAdd();
    while (peek().type === 'op' && ['==', '!=', '>', '<', '>=', '<='].includes(peek().value)) {
      const op = consume().value;
      l = { kind: 'binary', op, left: l, right: parseAdd() };
    }
    return l;
  }
  function parseAdd(): Expr {
    let l = parseMul();
    while (peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value;
      l = { kind: 'binary', op, left: l, right: parseMul() };
    }
    return l;
  }
  function parseMul(): Expr {
    let l = parseUnary();
    while (peek().type === 'op' && ['*', '/', '%'].includes(peek().value)) {
      const op = consume().value;
      l = { kind: 'binary', op, left: l, right: parseUnary() };
    }
    return l;
  }
  function parseUnary(): Expr {
    if (peek().type === 'op' && peek().value === '-') {
      consume();
      return { kind: 'unary', op: '-', operand: parseUnary() };
    }
    return parsePostfix();
  }
  function parsePostfix(): Expr {
    let expr = parsePrimary();
    while (true) {
      if (peek().type === 'punct' && peek().value === '[') {
        consume();
        const idx = parseOr();
        expect('punct', ']');
        expr = { kind: 'index', target: expr, index: idx };
      } else if (peek().type === 'punct' && peek().value === '(') {
        consume();
        const args: Expr[] = [];
        if (!(peek().type === 'punct' && peek().value === ')')) {
          args.push(parseOr());
          while (peek().type === 'punct' && peek().value === ',') {
            consume();
            args.push(parseOr());
          }
        }
        expect('punct', ')');
        expr = { kind: 'call', callee: expr, args };
      } else {
        break;
      }
    }
    return expr;
  }
  function parsePrimary(): Expr {
    const t = peek();
    if (t.type === 'num') {
      consume();
      return { kind: 'num', value: Number(t.value) };
    }
    if (t.type === 'str') {
      consume();
      return { kind: 'str', value: t.value };
    }
    if (t.type === 'ident') {
      consume();
      if (t.value === 'True') return { kind: 'bool', value: true };
      if (t.value === 'False') return { kind: 'bool', value: false };
      if (t.value === 'None') return { kind: 'none' };
      return { kind: 'ident', name: t.value };
    }
    if (t.type === 'punct' && t.value === '(') {
      consume();
      const inner = parseOr();
      expect('punct', ')');
      return inner;
    }
    if (t.type === 'punct' && t.value === '[') {
      consume();
      const items: Expr[] = [];
      if (!(peek().type === 'punct' && peek().value === ']')) {
        items.push(parseOr());
        while (peek().type === 'punct' && peek().value === ',') {
          consume();
          items.push(parseOr());
        }
      }
      expect('punct', ']');
      return { kind: 'list', items };
    }
    throw new Error(`Unexpected token "${t.value || 'end of line'}"`);
  }

  const out = parseOr();
  if (peek().type !== 'eof') throw new Error(`Unexpected "${peek().value}"`);
  return out;
}

function stripComment(line: string): string {
  let inS = false;
  let inD = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === "'" && !inD) inS = !inS;
    else if (c === '"' && !inS) inD = !inD;
    else if (c === '#' && !inS && !inD) return line.slice(0, i);
  }
  return line;
}

function parseProgram(code: string): Stmt[] {
  const rawLines: { lineNum: number; indent: number; text: string }[] = [];
  code.split('\n').forEach((raw, idx) => {
    const cleaned = stripComment(raw.replace(/\t/g, '  '));
    const trimmed = cleaned.trim();
    if (!trimmed) return;
    rawLines.push({
      lineNum: idx + 1,
      indent: cleaned.length - cleaned.trimStart().length,
      text: trimmed,
    });
  });

  function parseBlock(start: number, expectedIndent: number): { stmts: Stmt[]; next: number } {
    const stmts: Stmt[] = [];
    let i = start;
    while (i < rawLines.length) {
      const cur = rawLines[i];
      if (cur.indent < expectedIndent) break;
      if (cur.indent > expectedIndent) {
        throw Object.assign(new Error(`Line ${cur.lineNum}: Unexpected indentation.`), {
          lineNum: cur.lineNum,
        });
      }
      const text = cur.text;

      const defM = text.match(/^def\s+([a-zA-Z_]\w*)\s*\(([^)]*)\)\s*:\s*$/);
      if (defM) {
        const params = defM[2].split(',').map((p) => p.trim()).filter(Boolean);
        if (i + 1 >= rawLines.length || rawLines[i + 1].indent <= cur.indent) {
          throw Object.assign(new Error(`Line ${cur.lineNum}: Function "${defM[1]}" needs an indented body.`), {
            lineNum: cur.lineNum,
          });
        }
        const sub = parseBlock(i + 1, rawLines[i + 1].indent);
        stmts.push({ kind: 'def', name: defM[1], params, body: sub.stmts, line: cur.lineNum });
        i = sub.next;
        continue;
      }

      const frM = text.match(/^for\s+([a-zA-Z_]\w*)\s+in\s+range\((.+)\)\s*:\s*$/);
      if (frM) {
        const argParts = frM[2].split(',').map((s) => parseExpr(s.trim()));
        if (i + 1 >= rawLines.length || rawLines[i + 1].indent <= cur.indent) {
          throw Object.assign(new Error(`Line ${cur.lineNum}: Indent lines inside your for-loop.`), {
            lineNum: cur.lineNum,
          });
        }
        const sub = parseBlock(i + 1, rawLines[i + 1].indent);
        stmts.push({ kind: 'for_range', varName: frM[1], args: argParts, body: sub.stmts, line: cur.lineNum });
        i = sub.next;
        continue;
      }

      const fiM = text.match(/^for\s+([a-zA-Z_]\w*)\s+in\s+(.+)\s*:\s*$/);
      if (fiM) {
        const iterExpr = parseExpr(fiM[2]);
        if (i + 1 >= rawLines.length || rawLines[i + 1].indent <= cur.indent) {
          throw Object.assign(new Error(`Line ${cur.lineNum}: Indent lines inside your for-loop.`), {
            lineNum: cur.lineNum,
          });
        }
        const sub = parseBlock(i + 1, rawLines[i + 1].indent);
        stmts.push({ kind: 'for_in', varName: fiM[1], iterExpr, body: sub.stmts, line: cur.lineNum });
        i = sub.next;
        continue;
      }

      const ifM = text.match(/^if\s+(.+)\s*:\s*$/);
      if (ifM) {
        const branches: { test: Expr | null; body: Stmt[] }[] = [];
        if (i + 1 >= rawLines.length || rawLines[i + 1].indent <= cur.indent) {
          throw Object.assign(new Error(`Line ${cur.lineNum}: Indent lines inside your if block.`), {
            lineNum: cur.lineNum,
          });
        }
        let sub = parseBlock(i + 1, rawLines[i + 1].indent);
        branches.push({ test: parseExpr(ifM[1]), body: sub.stmts });
        i = sub.next;

        while (i < rawLines.length && rawLines[i].indent === cur.indent) {
          const nt = rawLines[i].text;
          const elifM = nt.match(/^elif\s+(.+)\s*:\s*$/);
          if (elifM) {
            sub = parseBlock(i + 1, rawLines[i + 1].indent);
            branches.push({ test: parseExpr(elifM[1]), body: sub.stmts });
            i = sub.next;
            continue;
          }
          if (/^else\s*:\s*$/.test(nt)) {
            sub = parseBlock(i + 1, rawLines[i + 1].indent);
            branches.push({ test: null, body: sub.stmts });
            i = sub.next;
            break;
          }
          break;
        }
        stmts.push({ kind: 'if', branches, line: cur.lineNum });
        continue;
      }

      const retM = text.match(/^return(?:\s+(.+))?$/);
      if (retM) {
        stmts.push({ kind: 'return', value: retM[1] ? parseExpr(retM[1]) : null, line: cur.lineNum });
        i++;
        continue;
      }

      const augM = text.match(/^([a-zA-Z_]\w*)\s*(\+=|-=|\*=)\s*(.+)$/);
      if (augM) {
        stmts.push({
          kind: 'aug_assign',
          name: augM[1],
          op: augM[2][0] as '+' | '-' | '*',
          value: parseExpr(augM[3]),
          line: cur.lineNum,
        });
        i++;
        continue;
      }

      const assignM = text.match(/^([a-zA-Z_]\w*)\s*=(?!=)\s*(.+)$/);
      if (assignM) {
        stmts.push({ kind: 'assign', name: assignM[1], value: parseExpr(assignM[2]), line: cur.lineNum });
        i++;
        continue;
      }

      stmts.push({ kind: 'expr', expr: parseExpr(text), line: cur.lineNum });
      i++;
    }
    return { stmts, next: i };
  }

  const rootIndent = rawLines.length > 0 ? rawLines[0].indent : 0;
  return parseBlock(0, rootIndent).stmts;
}

class ReturnSig {
  val: any;
  constructor(val: any) {
    this.val = val;
  }
}

function pyStr(v: any): string {
  if (v === null || v === undefined) return 'None';
  if (v === true) return 'True';
  if (v === false) return 'False';
  if (Array.isArray(v)) return `[${v.map(pyStr).join(', ')}]`;
  return String(v);
}

function executeSnippet(stmts: Stmt[], presetVars: Record<string, any> = {}, callExpr?: string) {
  const stdout: string[] = [];
  let ops = 0;

  const env: Record<string, any> = {
    ...presetVars,
    print: (args: any[]) => {
      stdout.push(args.map(pyStr).join(' '));
      return null;
    },
    len: (args: any[]) => {
      const x = args[0];
      return Array.isArray(x) || typeof x === 'string' ? x.length : 0;
    },
    abs: (args: any[]) => Math.abs(Number(args[0])),
    str: (args: any[]) => pyStr(args[0]),
    int: (args: any[]) => parseInt(String(args[0]), 10),
  };

  function evalExpr(expr: Expr, scope: Record<string, any>, line: number): any {
    if (++ops > 1000) throw Object.assign(new Error('Infinite loop detected!'), { lineNum: line });
    switch (expr.kind) {
      case 'num':
      case 'str':
      case 'bool':
        return expr.value;
      case 'none':
        return null;
      case 'ident':
        if (expr.name in scope) return scope[expr.name];
        throw Object.assign(new Error(`Line ${line}: Unknown variable "${expr.name}".`), { lineNum: line });
      case 'list':
        return expr.items.map((x) => evalExpr(x, scope, line));
      case 'index': {
        const arr = evalExpr(expr.target, scope, line);
        let idx = Number(evalExpr(expr.index, scope, line));
        if (Array.isArray(arr) || typeof arr === 'string') {
          if (idx < 0) idx = arr.length + idx;
          if (idx < 0 || idx >= arr.length) {
            throw Object.assign(new Error(`Line ${line}: Index [${idx}] out of range.`), { lineNum: line });
          }
          return arr[idx];
        }
        throw Object.assign(new Error(`Line ${line}: Cannot index that value.`), { lineNum: line });
      }
      case 'unary': {
        const v = evalExpr(expr.operand, scope, line);
        return expr.op === 'not' ? !v : -Number(v);
      }
      case 'binary': {
        if (expr.op === 'and') return Boolean(evalExpr(expr.left, scope, line)) && Boolean(evalExpr(expr.right, scope, line));
        if (expr.op === 'or') return Boolean(evalExpr(expr.left, scope, line)) || Boolean(evalExpr(expr.right, scope, line));
        const l = evalExpr(expr.left, scope, line);
        const r = evalExpr(expr.right, scope, line);
        switch (expr.op) {
          case '+': return l + r;
          case '-': return Number(l) - Number(r);
          case '*': return Number(l) * Number(r);
          case '/': return Number(r) === 0 ? 0 : Number(l) / Number(r);
          case '%': return Number(r) === 0 ? 0 : Number(l) % Number(r);
          case '==': return l === r;
          case '!=': return l !== r;
          case '>': return l > r;
          case '<': return l < r;
          case '>=': return l >= r;
          case '<=': return l <= r;
          default: return false;
        }
      }
      case 'call': {
        const fn = evalExpr(expr.callee, scope, line);
        const args = expr.args.map((a) => evalExpr(a, scope, line));
        if (typeof fn === 'function') return fn(args);
        if (fn && fn.__fn) {
          const fnScope = Object.create(fn.closure);
          fn.params.forEach((p: string, idx: number) => {
            fnScope[p] = args[idx];
          });
          try {
            execBlock(fn.body, fnScope);
          } catch (sig) {
            if (sig instanceof ReturnSig) return sig.val;
            throw sig;
          }
          return null;
        }
        throw Object.assign(new Error(`Line ${line}: Not callable.`), { lineNum: line });
      }
    }
  }

  function execBlock(block: Stmt[], scope: Record<string, any>) {
    for (const s of block) {
      if (s.kind === 'def') {
        scope[s.name] = { __fn: true, params: s.params, body: s.body, closure: scope };
      } else if (s.kind === 'assign') {
        scope[s.name] = evalExpr(s.value, scope, s.line);
      } else if (s.kind === 'aug_assign') {
        const prev = scope[s.name] ?? 0;
        const rhs = evalExpr(s.value, scope, s.line);
        scope[s.name] = s.op === '+' ? prev + rhs : s.op === '-' ? prev - rhs : prev * rhs;
      } else if (s.kind === 'expr') {
        evalExpr(s.expr, scope, s.line);
      } else if (s.kind === 'return') {
        throw new ReturnSig(s.value ? evalExpr(s.value, scope, s.line) : null);
      } else if (s.kind === 'for_range') {
        const vals = s.args.map((a) => Number(evalExpr(a, scope, s.line)));
        const start = vals.length >= 2 ? vals[0] : 0;
        const stop = vals.length >= 2 ? vals[1] : vals[0];
        const step = vals.length >= 3 ? vals[2] : 1;
        if (step === 0) throw Object.assign(new Error(`Line ${s.line}: range() step cannot be 0.`), { lineNum: s.line });
        let guard = 0;
        for (let k = start; step > 0 ? k < stop : k > stop; k += step) {
          if (++guard > 200) throw Object.assign(new Error('Loop ran too many times!'), { lineNum: s.line });
          scope[s.varName] = k;
          execBlock(s.body, scope);
        }
      } else if (s.kind === 'for_in') {
        const arr = evalExpr(s.iterExpr, scope, s.line);
        if (!Array.isArray(arr)) throw Object.assign(new Error(`Line ${s.line}: Can only loop over a list.`), { lineNum: s.line });
        for (const item of arr) {
          scope[s.varName] = item;
          execBlock(s.body, scope);
        }
      } else if (s.kind === 'if') {
        for (const br of s.branches) {
          if (br.test === null || Boolean(evalExpr(br.test, scope, s.line))) {
            execBlock(br.body, scope);
            break;
          }
        }
      }
    }
  }

  execBlock(stmts, env);

  if (callExpr) {
    const retVal = evalExpr(parseExpr(callExpr), env, 1);
    return stdout.length > 0 ? stdout.join('\n') : pyStr(retVal);
  }
  return stdout.join('\n');
}

export function runBugDiagnostics(code: string, testCases: BugTestCase[]): DiagnosticRunResult {
  let stmts: Stmt[];
  try {
    stmts = parseProgram(code);
  } catch (err: any) {
    return {
      allPassed: false,
      passedCount: 0,
      totalCount: testCases.length,
      syntaxError: err.message || 'Syntax error',
      errorLine: err.lineNum || null,
      cases: testCases.map((tc) => ({
        label: tc.label,
        inputsDisplay: tc.callExpr || Object.entries(tc.presetVars || {}).map(([k, v]) => `${k}=${pyStr(v)}`).join(', '),
        expected: tc.expectedOutput,
        actual: 'Syntax Error',
        passed: false,
        error: err.message,
      })),
    };
  }

  const results: TestCaseResult[] = testCases.map((tc) => {
    const inputsDisplay =
      tc.callExpr ||
      Object.entries(tc.presetVars || {})
        .map(([k, v]) => `${k} = ${pyStr(v)}`)
        .join(', ');
    try {
      const actual = executeSnippet(stmts, tc.presetVars || {}, tc.callExpr).trim();
      const expected = tc.expectedOutput.trim();
      return {
        label: tc.label,
        inputsDisplay,
        expected,
        actual: actual || '(no output)',
        passed: actual === expected,
      };
    } catch (err: any) {
      return {
        label: tc.label,
        inputsDisplay,
        expected: tc.expectedOutput,
        actual: 'Crash',
        passed: false,
        error: err.message || 'Runtime crash',
      };
    }
  });

  const passedCount = results.filter((r) => r.passed).length;
  return {
    allPassed: passedCount === results.length && results.length > 0,
    passedCount,
    totalCount: results.length,
    syntaxError: null,
    errorLine: null,
    cases: results,
  };
}
