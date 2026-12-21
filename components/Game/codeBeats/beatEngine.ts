import { DrumTrack } from './audioSynth';

export const BEAT_STEPS = 8;

export interface BeatGrid {
  bpm: number;
  kick: boolean[];
  snare: boolean[];
  hihat: boolean[];
  shaker: boolean[];
  conga: boolean[];
  synth: (string | null)[];
}

export type BeatConcept = 'objects' | 'loops' | 'comparisons' | 'arrays' | 'variables' | 'functions';

export interface BeatExecResult {
  ok: boolean;
  error: string | null;
  errorLine: number | null;
  grid: BeatGrid;
  detectedConcepts: BeatConcept[];
  statementCount: number;
}

export function createEmptyBeatGrid(bpm = 110): BeatGrid {
  return {
    bpm,
    kick: Array(BEAT_STEPS).fill(false),
    snare: Array(BEAT_STEPS).fill(false),
    hihat: Array(BEAT_STEPS).fill(false),
    shaker: Array(BEAT_STEPS).fill(false),
    conga: Array(BEAT_STEPS).fill(false),
    synth: Array(BEAT_STEPS).fill(null),
  };
}

// ─── Expression & Python-Subset Beat Parser ─────────────────────────────────

type Expr =
  | { kind: 'num'; value: number }
  | { kind: 'str'; value: string }
  | { kind: 'bool'; value: boolean }
  | { kind: 'ident'; name: string }
  | { kind: 'list'; items: Expr[] }
  | { kind: 'index'; target: Expr; index: Expr }
  | { kind: 'member'; target: Expr; prop: string }
  | { kind: 'call'; callee: Expr; args: Expr[] }
  | { kind: 'unary'; op: 'not' | '-'; operand: Expr }
  | { kind: 'binary'; op: string; left: Expr; right: Expr };

type Stmt =
  | { kind: 'assign'; name: string; value: Expr; line: number }
  | { kind: 'expr'; expr: Expr; line: number }
  | { kind: 'for_range'; varName: string; countExpr: Expr; body: Stmt[]; line: number }
  | { kind: 'for_in'; varName: string; iterExpr: Expr; body: Stmt[]; line: number }
  | { kind: 'if'; branches: { test: Expr | null; body: Stmt[] }[]; line: number }
  | { kind: 'def'; name: string; params: string[]; body: Stmt[]; line: number };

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
      if (i >= src.length) throw new Error('Unterminated string');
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

function parseExpr(src: string, concepts: Set<BeatConcept>): Expr {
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
      concepts.add('comparisons');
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
    while (peek().type === 'op' && (peek().value === '*' || peek().value === '/' || peek().value === '%')) {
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
      if (peek().type === 'punct' && peek().value === '.') {
        consume();
        const prop = expect('ident').value;
        concepts.add('objects');
        expr = { kind: 'member', target: expr, prop };
      } else if (peek().type === 'punct' && peek().value === '[') {
        consume();
        const idx = parseOr();
        expect('punct', ']');
        concepts.add('arrays');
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
      concepts.add('arrays');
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
    throw new Error(`Unexpected token "${t.value || 'end'}"`);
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

export function runBeatCode(code: string, defaultBpm = 110): BeatExecResult {
  const grid = createEmptyBeatGrid(defaultBpm);
  const concepts = new Set<BeatConcept>();
  let statementCount = 0;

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
        throw Object.assign(new Error(`Line ${cur.lineNum}: Check your indentation.`), {
          lineNum: cur.lineNum,
        });
      }
      const text = cur.text;
      statementCount++;

      const defM = text.match(/^def\s+([a-zA-Z_]\w*)\s*\(([^)]*)\)\s*:\s*$/);
      if (defM) {
        concepts.add('functions');
        const params = defM[2].split(',').map((p) => p.trim()).filter(Boolean);
        if (i + 1 >= rawLines.length || rawLines[i + 1].indent <= cur.indent) {
          throw Object.assign(new Error(`Line ${cur.lineNum}: Indent lines inside def ${defM[1]}():`), {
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
        concepts.add('loops');
        const countExpr = parseExpr(frM[2], concepts);
        if (i + 1 >= rawLines.length || rawLines[i + 1].indent <= cur.indent) {
          throw Object.assign(new Error(`Line ${cur.lineNum}: Indent commands inside your for-loop.`), {
            lineNum: cur.lineNum,
          });
        }
        const sub = parseBlock(i + 1, rawLines[i + 1].indent);
        stmts.push({ kind: 'for_range', varName: frM[1], countExpr, body: sub.stmts, line: cur.lineNum });
        i = sub.next;
        continue;
      }

      const fiM = text.match(/^for\s+([a-zA-Z_]\w*)\s+in\s+(.+)\s*:\s*$/);
      if (fiM) {
        concepts.add('loops');
        const iterExpr = parseExpr(fiM[2], concepts);
        if (i + 1 >= rawLines.length || rawLines[i + 1].indent <= cur.indent) {
          throw Object.assign(new Error(`Line ${cur.lineNum}: Indent commands inside your for-loop.`), {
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
        const testExpr = parseExpr(ifM[1], concepts);
        if (i + 1 >= rawLines.length || rawLines[i + 1].indent <= cur.indent) {
          throw Object.assign(new Error(`Line ${cur.lineNum}: Indent commands inside your if block.`), {
            lineNum: cur.lineNum,
          });
        }
        let sub = parseBlock(i + 1, rawLines[i + 1].indent);
        branches.push({ test: testExpr, body: sub.stmts });
        i = sub.next;

        while (i < rawLines.length && rawLines[i].indent === cur.indent) {
          const nt = rawLines[i].text;
          const elifM = nt.match(/^elif\s+(.+)\s*:\s*$/);
          if (elifM) {
            statementCount++;
            sub = parseBlock(i + 1, rawLines[i + 1].indent);
            branches.push({ test: parseExpr(elifM[1], concepts), body: sub.stmts });
            i = sub.next;
            continue;
          }
          if (/^else\s*:\s*$/.test(nt)) {
            statementCount++;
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

      const assignM = text.match(/^([a-zA-Z_]\w*)\s*=(?!=)\s*(.+)$/);
      if (assignM) {
        concepts.add('variables');
        stmts.push({
          kind: 'assign',
          name: assignM[1],
          value: parseExpr(assignM[2], concepts),
          line: cur.lineNum,
        });
        i++;
        continue;
      }

      const expr = parseExpr(text, concepts);
      stmts.push({ kind: 'expr', expr, line: cur.lineNum });
      i++;
    }
    return { stmts, next: i };
  }

  let stmts: Stmt[];
  try {
    const rootIndent = rawLines.length > 0 ? rawLines[0].indent : 0;
    stmts = parseBlock(0, rootIndent).stmts;
  } catch (err: any) {
    return {
      ok: false,
      error: err.message || 'Syntax error',
      errorLine: err.lineNum || null,
      grid,
      detectedConcepts: Array.from(concepts),
      statementCount,
    };
  }

  const placeDrum = (track: DrumTrack, args: any[], line: number) => {
    const step = Math.floor(Number(args[0]));
    if (isNaN(step) || step < 0 || step >= BEAT_STEPS) {
      throw Object.assign(new Error(`Line ${line}: Step must be between 0 and ${BEAT_STEPS - 1}.`), {
        lineNum: line,
      });
    }
    grid[track][step] = true;
  };

  const scope: Record<string, any> = {
    drums: {
      kick: (args: any[], line: number) => placeDrum('kick', args, line),
      snare: (args: any[], line: number) => placeDrum('snare', args, line),
      hihat: (args: any[], line: number) => placeDrum('hihat', args, line),
      shaker: (args: any[], line: number) => placeDrum('shaker', args, line),
      conga: (args: any[], line: number) => placeDrum('conga', args, line),
    },
    synth: {
      play: (args: any[], line: number) => {
        const note = String(args[0] || 'C4').toUpperCase();
        const step = Math.floor(Number(args[1]));
        if (isNaN(step) || step < 0 || step >= BEAT_STEPS) {
          throw Object.assign(
            new Error(`Line ${line}: synth.play(note, step) needs step 0..${BEAT_STEPS - 1}.`),
            { lineNum: line }
          );
        }
        grid.synth[step] = note;
      },
    },
    tempo: (args: any[], line: number) => {
      const bpm = Math.floor(Number(args[0]));
      if (isNaN(bpm) || bpm < 60 || bpm > 180) {
        throw Object.assign(new Error(`Line ${line}: tempo() must be between 60 and 180 BPM.`), {
          lineNum: line,
        });
      }
      grid.bpm = bpm;
    },
    len: (args: any[]) => (Array.isArray(args[0]) ? args[0].length : 0),
  };

  let ops = 0;
  function evalExpr(expr: Expr, env: Record<string, any>, line: number): any {
    if (++ops > 800) throw Object.assign(new Error('Too many loop steps!'), { lineNum: line });
    switch (expr.kind) {
      case 'num':
      case 'str':
      case 'bool':
        return expr.value;
      case 'ident':
        if (expr.name in env) return env[expr.name];
        throw Object.assign(new Error(`Line ${line}: Unknown name "${expr.name}".`), { lineNum: line });
      case 'list':
        return expr.items.map((x) => evalExpr(x, env, line));
      case 'index': {
        const arr = evalExpr(expr.target, env, line);
        const idx = Number(evalExpr(expr.index, env, line));
        if (!Array.isArray(arr) || idx < 0 || idx >= arr.length) {
          throw Object.assign(new Error(`Line ${line}: Invalid list index [${idx}].`), { lineNum: line });
        }
        return arr[idx];
      }
      case 'member': {
        const obj = evalExpr(expr.target, env, line);
        if (obj == null || !(expr.prop in obj)) {
          throw Object.assign(new Error(`Line ${line}: Unknown command ".${expr.prop}".`), { lineNum: line });
        }
        return obj[expr.prop];
      }
      case 'unary': {
        const v = evalExpr(expr.operand, env, line);
        return expr.op === 'not' ? !v : -Number(v);
      }
      case 'binary': {
        if (expr.op === 'and') return Boolean(evalExpr(expr.left, env, line)) && Boolean(evalExpr(expr.right, env, line));
        if (expr.op === 'or') return Boolean(evalExpr(expr.left, env, line)) || Boolean(evalExpr(expr.right, env, line));
        const l = evalExpr(expr.left, env, line);
        const r = evalExpr(expr.right, env, line);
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
        const fn = evalExpr(expr.callee, env, line);
        const args = expr.args.map((a) => evalExpr(a, env, line));
        if (typeof fn === 'function') return fn(args, line);
        if (fn && fn.__fn) {
          const fnEnv = Object.create(fn.closure);
          fn.params.forEach((p: string, idx: number) => {
            fnEnv[p] = args[idx];
          });
          execBlock(fn.body, fnEnv);
          return null;
        }
        throw Object.assign(new Error(`Line ${line}: Not a callable function.`), { lineNum: line });
      }
    }
  }

  function execBlock(block: Stmt[], env: Record<string, any>) {
    for (const s of block) {
      if (s.kind === 'def') {
        env[s.name] = { __fn: true, params: s.params, body: s.body, closure: env };
      } else if (s.kind === 'assign') {
        env[s.name] = evalExpr(s.value, env, s.line);
      } else if (s.kind === 'expr') {
        evalExpr(s.expr, env, s.line);
      } else if (s.kind === 'for_range') {
        const n = Math.min(32, Math.max(0, Math.floor(Number(evalExpr(s.countExpr, env, s.line)))));
        for (let k = 0; k < n; k++) {
          env[s.varName] = k;
          execBlock(s.body, env);
        }
      } else if (s.kind === 'for_in') {
        const arr = evalExpr(s.iterExpr, env, s.line);
        if (!Array.isArray(arr)) {
          throw Object.assign(new Error(`Line ${s.line}: Can only loop over a list.`), { lineNum: s.line });
        }
        for (const item of arr) {
          env[s.varName] = item;
          execBlock(s.body, env);
        }
      } else if (s.kind === 'if') {
        for (const br of s.branches) {
          if (br.test === null || Boolean(evalExpr(br.test, env, s.line))) {
            execBlock(br.body, env);
            break;
          }
        }
      }
    }
  }

  try {
    execBlock(stmts, scope);
  } catch (err: any) {
    return {
      ok: false,
      error: err.message || 'Runtime error',
      errorLine: err.lineNum || null,
      grid,
      detectedConcepts: Array.from(concepts),
      statementCount,
    };
  }

  return {
    ok: true,
    error: null,
    errorLine: null,
    grid,
    detectedConcepts: Array.from(concepts),
    statementCount,
  };
}

export function compareBeatGrids(
  actual: BeatGrid,
  target: BeatGrid,
  checkTempo = false
): { matched: boolean; mismatchNote: string | null } {
  const tracks: DrumTrack[] = ['kick', 'snare', 'hihat', 'shaker', 'conga'];
  for (const t of tracks) {
    for (let i = 0; i < BEAT_STEPS; i++) {
      if (actual[t][i] !== target[t][i]) {
        return {
          matched: false,
          mismatchNote: actual[t][i]
            ? `Extra ${t} hit on step ${i} — check the glowing target dots!`
            : `Missing ${t} hit on step ${i} — match the glowing target dots!`,
        };
      }
    }
  }
  for (let i = 0; i < BEAT_STEPS; i++) {
    if ((actual.synth[i] || null) !== (target.synth[i] || null)) {
      return {
        matched: false,
        mismatchNote: target.synth[i]
          ? `Synth step ${i} needs note "${target.synth[i]}"!`
          : `Remove the extra synth note on step ${i}.`,
      };
    }
  }
  if (checkTempo && actual.bpm !== target.bpm) {
    return {
      matched: false,
      mismatchNote: `Set tempo(${target.bpm}) to match the target speed (${target.bpm} BPM)!`,
    };
  }
  return { matched: true, mismatchNote: null };
}
