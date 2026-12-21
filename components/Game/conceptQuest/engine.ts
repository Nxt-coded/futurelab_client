/**
 * FutureLab Concept Quest — Deterministic Python-Subset Interpreter & AST Concept Verifier
 *
 * Authentically parses and executes all 9 core coding concepts offline in <1ms:
 * 1. Objects (bot.move(), bridge.open(), parcel.weight, bridge.is_open)
 * 2. Variables (steps = 4, target = parcels[0])
 * 3. Loops (for i in range(n):, for p in parcels:)
 * 4. Array Indexing (parcels[0], bridges[i])
 * 5. Functions (def name(params):)
 * 6. Comparisons (==, !=, >, <, >=, <=)
 * 7. Boolean Logic (and, or, not)
 * 8. Return Values (return expr)
 * 9. Triggering Events (on_pad("switch", fn), on_click("bridge", fn), on_key("space", fn))
 */

export type ConceptKey =
  | 'objects'
  | 'variables'
  | 'loops'
  | 'array_indexing'
  | 'functions'
  | 'comparisons'
  | 'boolean_logic'
  | 'return_values'
  | 'events';

export type Direction = 'N' | 'E' | 'S' | 'W';
export type TileKind = 'grass' | 'road' | 'water' | 'wall' | 'goal';

export interface WorldParcel {
  id: string;
  x: number;
  y: number;
  weight: number;
  collected?: boolean;
}

export interface WorldBridge {
  id: string;
  x: number;
  y: number;
  is_open: boolean;
}

export interface WorldHazard {
  id: string;
  x: number;
  y: number;
  active: boolean;
}

export interface WorldPad {
  id: string;
  name: string;
  x: number;
  y: number;
  triggered?: boolean;
}

export interface ConceptLevelDef {
  id: number;
  concept: ConceptKey;
  conceptLabel: string;
  part: 1 | 2 | 3;
  title: string;
  mission: string;
  gridSize: [number, number]; // [width, height]
  tiles: TileKind[][];        // [y][x]
  start: { x: number; y: number; dir: Direction };
  battery?: number;
  parcels: WorldParcel[];
  bridges?: WorldBridge[];
  hazards?: WorldHazard[];
  pads?: WorldPad[];
  goalPos?: [number, number]; // Optional final destination tile
  collectRule?: 'all' | 'light_only'; // light_only => collect only weight <= maxCollectWeight
  maxCollectWeight?: number;
  requireEventTrigger?: boolean;
  starterCode: string;
  allowedTokens: string[];
  parStatements: number;
  hints: [string, string, string]; // Tier 1 nudge, Tier 2 concept, Tier 3 super hint
  referenceSolution: string;
}

export interface SimSnapshot {
  botX: number;
  botY: number;
  botDir: Direction;
  battery: number;
  parcels: WorldParcel[];
  bridges: WorldBridge[];
  hazards: WorldHazard[];
  pads: WorldPad[];
  logs: string[];
}

export interface TraceFrame {
  line: number;
  action: string;
  snapshot: SimSnapshot;
}

export interface ExecutionResult {
  passed: boolean;
  error: string | null;
  errorLine: number | null;
  frames: TraceFrame[];
  finalSnapshot: SimSnapshot;
  detectedConcepts: ConceptKey[];
  statementCount: number;
  eventsTriggered: number;
  interactiveEventPending?: {
    eventType: 'click' | 'key';
    target: string;
    handlerName: string;
  };
}

// ─── AST Node Types ─────────────────────────────────────────────────────────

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
  | { kind: 'def'; name: string; params: string[]; body: Stmt[]; line: number }
  | { kind: 'return'; value: Expr | null; line: number };

// ─── Tokenizer & Expression Parser ──────────────────────────────────────────

interface Token {
  type: 'num' | 'str' | 'ident' | 'op' | 'punct' | 'eof';
  value: string;
}

function tokenizeExpr(src: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let str = '';
      i++;
      while (i < src.length && src[i] !== quote) {
        str += src[i++];
      }
      if (i >= src.length) throw new Error(`Unterminated string starting with ${quote}`);
      i++;
      tokens.push({ type: 'str', value: str });
      continue;
    }
    if (/\d/.test(ch)) {
      let num = '';
      while (i < src.length && /[\d.]/.test(src[i])) num += src[i++];
      tokens.push({ type: 'num', value: num });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let id = '';
      while (i < src.length && /[a-zA-Z0-9_]/.test(src[i])) id += src[i++];
      if (id === 'and' || id === 'or' || id === 'not') {
        tokens.push({ type: 'op', value: id });
      } else {
        tokens.push({ type: 'ident', value: id });
      }
      continue;
    }
    const two = src.slice(i, i + 2);
    if (['==', '!=', '>=', '<='].includes(two)) {
      tokens.push({ type: 'op', value: two });
      i += 2;
      continue;
    }
    if ('+-*/><'.includes(ch)) {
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

function parseExpression(src: string, concepts: Set<ConceptKey>): Expr {
  const tokens = tokenizeExpr(src);
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];
  const expect = (type: Token['type'], value?: string) => {
    const t = peek();
    if (t.type !== type || (value !== undefined && t.value !== value)) {
      throw new Error(`Expected "${value ?? type}" but found "${t.value || 'end of line'}"`);
    }
    return consume();
  };

  function parseOr(): Expr {
    let left = parseAnd();
    while (peek().type === 'op' && peek().value === 'or') {
      consume();
      concepts.add('boolean_logic');
      left = { kind: 'binary', op: 'or', left, right: parseAnd() };
    }
    return left;
  }

  function parseAnd(): Expr {
    let left = parseNot();
    while (peek().type === 'op' && peek().value === 'and') {
      consume();
      concepts.add('boolean_logic');
      left = { kind: 'binary', op: 'and', left, right: parseNot() };
    }
    return left;
  }

  function parseNot(): Expr {
    if (peek().type === 'op' && peek().value === 'not') {
      consume();
      concepts.add('boolean_logic');
      return { kind: 'unary', op: 'not', operand: parseNot() };
    }
    return parseComparison();
  }

  function parseComparison(): Expr {
    let left = parseAddSub();
    while (peek().type === 'op' && ['==', '!=', '>', '<', '>=', '<='].includes(peek().value)) {
      const op = consume().value;
      concepts.add('comparisons');
      left = { kind: 'binary', op, left, right: parseAddSub() };
    }
    return left;
  }

  function parseAddSub(): Expr {
    let left = parseMulDiv();
    while (peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value;
      left = { kind: 'binary', op, left, right: parseMulDiv() };
    }
    return left;
  }

  function parseMulDiv(): Expr {
    let left = parseUnary();
    while (peek().type === 'op' && (peek().value === '*' || peek().value === '/')) {
      const op = consume().value;
      left = { kind: 'binary', op, left, right: parseUnary() };
    }
    return left;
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
        const index = parseOr();
        expect('punct', ']');
        concepts.add('array_indexing');
        expr = { kind: 'index', target: expr, index };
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
      if (t.value === 'True' || t.value === 'true') return { kind: 'bool', value: true };
      if (t.value === 'False' || t.value === 'false') return { kind: 'bool', value: false };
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
    throw new Error(`Unexpected token "${t.value || 'end of expression'}"`);
  }

  const res = parseOr();
  if (peek().type !== 'eof') {
    throw new Error(`Unexpected extra text "${peek().value}"`);
  }
  return res;
}

// ─── Indentation-Based Python Statement Parser ──────────────────────────────

interface RawLine {
  lineNum: number;
  indent: number;
  text: string;
}

function stripComment(line: string): string {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === "'" && !inDouble) inSingle = !inSingle;
    else if (c === '"' && !inSingle) inDouble = !inDouble;
    else if (c === '#' && !inSingle && !inDouble) return line.slice(0, i);
  }
  return line;
}

function parseProgram(code: string): { stmts: Stmt[]; concepts: Set<ConceptKey>; statementCount: number } {
  const concepts = new Set<ConceptKey>();
  const rawLines: RawLine[] = [];

  code.split('\n').forEach((raw, idx) => {
    const cleaned = stripComment(raw.replace(/\t/g, '  '));
    const trimmed = cleaned.trim();
    if (!trimmed) return;
    const indent = cleaned.length - cleaned.trimStart().length;
    rawLines.push({ lineNum: idx + 1, indent, text: trimmed });
  });

  let statementCount = 0;

  function parseBlock(startIdx: number, expectedIndent: number): { stmts: Stmt[]; nextIdx: number } {
    const stmts: Stmt[] = [];
    let i = startIdx;

    while (i < rawLines.length) {
      const cur = rawLines[i];
      if (cur.indent < expectedIndent) break;
      if (cur.indent > expectedIndent) {
        throw Object.assign(
          new Error(`Line ${cur.lineNum}: Unexpected indentation. Align it with the lines above.`),
          { lineNum: cur.lineNum }
        );
      }

      const text = cur.text;
      statementCount++;

      // def name(params):
      const defMatch = text.match(/^def\s+([a-zA-Z_]\w*)\s*\(([^)]*)\)\s*:\s*$/);
      if (defMatch) {
        concepts.add('functions');
        const name = defMatch[1];
        const params = defMatch[2]
          .split(',')
          .map((p) => p.trim())
          .filter(Boolean);
        if (i + 1 >= rawLines.length || rawLines[i + 1].indent <= cur.indent) {
          throw Object.assign(
            new Error(`Line ${cur.lineNum}: Function "${name}" needs an indented body on the next line.`),
            { lineNum: cur.lineNum }
          );
        }
        const sub = parseBlock(i + 1, rawLines[i + 1].indent);
        stmts.push({ kind: 'def', name, params, body: sub.stmts, line: cur.lineNum });
        i = sub.nextIdx;
        continue;
      }
      if (/^def\s+/.test(text) && !text.endsWith(':')) {
        throw Object.assign(
          new Error(`Line ${cur.lineNum}: Don't forget the ":" at the end of your def line!`),
          { lineNum: cur.lineNum }
        );
      }

      // for x in range(...):
      const forRangeMatch = text.match(/^for\s+([a-zA-Z_]\w*)\s+in\s+range\((.+)\)\s*:\s*$/);
      if (forRangeMatch) {
        concepts.add('loops');
        const varName = forRangeMatch[1];
        const countExpr = parseExpression(forRangeMatch[2], concepts);
        if (i + 1 >= rawLines.length || rawLines[i + 1].indent <= cur.indent) {
          throw Object.assign(
            new Error(`Line ${cur.lineNum}: Indent the commands inside your for-loop.`),
            { lineNum: cur.lineNum }
          );
        }
        const sub = parseBlock(i + 1, rawLines[i + 1].indent);
        stmts.push({ kind: 'for_range', varName, countExpr, body: sub.stmts, line: cur.lineNum });
        i = sub.nextIdx;
        continue;
      }

      // for item in collection:
      const forInMatch = text.match(/^for\s+([a-zA-Z_]\w*)\s+in\s+(.+)\s*:\s*$/);
      if (forInMatch) {
        concepts.add('loops');
        const varName = forInMatch[1];
        const iterExpr = parseExpression(forInMatch[2], concepts);
        if (i + 1 >= rawLines.length || rawLines[i + 1].indent <= cur.indent) {
          throw Object.assign(
            new Error(`Line ${cur.lineNum}: Indent the commands inside your for-loop.`),
            { lineNum: cur.lineNum }
          );
        }
        const sub = parseBlock(i + 1, rawLines[i + 1].indent);
        stmts.push({ kind: 'for_in', varName, iterExpr, body: sub.stmts, line: cur.lineNum });
        i = sub.nextIdx;
        continue;
      }
      if (/^for\s+/.test(text) && !text.endsWith(':')) {
        throw Object.assign(
          new Error(`Line ${cur.lineNum}: Don't forget the ":" at the end of your for-loop!`),
          { lineNum: cur.lineNum }
        );
      }

      // if / elif / else
      const ifMatch = text.match(/^if\s+(.+)\s*:\s*$/);
      if (ifMatch) {
        const branches: { test: Expr | null; body: Stmt[] }[] = [];
        const testExpr = parseExpression(ifMatch[1], concepts);
        if (i + 1 >= rawLines.length || rawLines[i + 1].indent <= cur.indent) {
          throw Object.assign(
            new Error(`Line ${cur.lineNum}: Indent the commands inside your if-statement.`),
            { lineNum: cur.lineNum }
          );
        }
        let sub = parseBlock(i + 1, rawLines[i + 1].indent);
        branches.push({ test: testExpr, body: sub.stmts });
        i = sub.nextIdx;

        while (i < rawLines.length && rawLines[i].indent === cur.indent) {
          const nextText = rawLines[i].text;
          const elifMatch = nextText.match(/^elif\s+(.+)\s*:\s*$/);
          if (elifMatch) {
            statementCount++;
            const elifExpr = parseExpression(elifMatch[1], concepts);
            const elifLine = rawLines[i].lineNum;
            if (i + 1 >= rawLines.length || rawLines[i + 1].indent <= cur.indent) {
              throw Object.assign(
                new Error(`Line ${elifLine}: Indent the commands inside your elif block.`),
                { lineNum: elifLine }
              );
            }
            sub = parseBlock(i + 1, rawLines[i + 1].indent);
            branches.push({ test: elifExpr, body: sub.stmts });
            i = sub.nextIdx;
            continue;
          }
          if (/^else\s*:\s*$/.test(nextText)) {
            statementCount++;
            const elseLine = rawLines[i].lineNum;
            if (i + 1 >= rawLines.length || rawLines[i + 1].indent <= cur.indent) {
              throw Object.assign(
                new Error(`Line ${elseLine}: Indent the commands inside your else block.`),
                { lineNum: elseLine }
              );
            }
            sub = parseBlock(i + 1, rawLines[i + 1].indent);
            branches.push({ test: null, body: sub.stmts });
            i = sub.nextIdx;
            break;
          }
          break;
        }
        stmts.push({ kind: 'if', branches, line: cur.lineNum });
        continue;
      }
      if (/^if\s+/.test(text) && !text.endsWith(':')) {
        throw Object.assign(
          new Error(`Line ${cur.lineNum}: Don't forget the ":" at the end of your if-statement!`),
          { lineNum: cur.lineNum }
        );
      }

      // return [expr]
      const retMatch = text.match(/^return(?:\s+(.+))?$/);
      if (retMatch) {
        concepts.add('return_values');
        const value = retMatch[1] ? parseExpression(retMatch[1], concepts) : null;
        stmts.push({ kind: 'return', value, line: cur.lineNum });
        i++;
        continue;
      }

      // Assignment: name = expr (not ==)
      const assignMatch = text.match(/^([a-zA-Z_]\w*)\s*=(?!=)\s*(.+)$/);
      if (assignMatch) {
        concepts.add('variables');
        const name = assignMatch[1];
        const value = parseExpression(assignMatch[2], concepts);
        stmts.push({ kind: 'assign', name, value, line: cur.lineNum });
        i++;
        continue;
      }

      // Expression statement (support semicolon separation for accurate statement counting)
      const parts = text.split(';').map((p) => p.trim()).filter(Boolean);
      if (parts.length > 1) statementCount += parts.length - 1;
      for (const part of parts) {
        try {
          const expr = parseExpression(part, concepts);
          stmts.push({ kind: 'expr', expr, line: cur.lineNum });
        } catch (err: any) {
          throw Object.assign(new Error(`Line ${cur.lineNum}: ${err.message}`), {
            lineNum: cur.lineNum,
          });
        }
      }
      i++;
    }

    return { stmts, nextIdx: i };
  }

  const rootIndent = rawLines.length > 0 ? rawLines[0].indent : 0;
  const { stmts } = parseBlock(0, rootIndent);
  return { stmts, concepts, statementCount };
}

// ─── World Simulation Runtime ───────────────────────────────────────────────

class ReturnSignal {
  value: any;
  constructor(value: any) {
    this.value = value;
  }
}

interface UserFunction {
  __fn: true;
  name: string;
  params: string[];
  body: Stmt[];
  closure: Record<string, any>;
}

const DIR_DELTAS: Record<Direction, [number, number]> = {
  N: [0, -1],
  E: [1, 0],
  S: [0, 1],
  W: [-1, 0],
};

const DIR_ORDER: Direction[] = ['N', 'E', 'S', 'W'];

export function runConceptLevel(
  level: ConceptLevelDef,
  code: string,
  options?: { simulateClickTarget?: string; simulateKey?: string }
): ExecutionResult {
  const state = {
    botX: level.start.x,
    botY: level.start.y,
    botDir: level.start.dir as Direction,
    battery: level.battery ?? 5,
    parcels: level.parcels.map((p) => ({ ...p, collected: false })),
    bridges: (level.bridges || []).map((b) => ({ ...b })),
    hazards: (level.hazards || []).map((h) => ({ ...h })),
    pads: (level.pads || []).map((p) => ({ ...p, triggered: false })),
    logs: [] as string[],
  };

  const cloneSnapshot = (): SimSnapshot => ({
    botX: state.botX,
    botY: state.botY,
    botDir: state.botDir,
    battery: state.battery,
    parcels: state.parcels.map((p) => ({ ...p })),
    bridges: state.bridges.map((b) => ({ ...b })),
    hazards: state.hazards.map((h) => ({ ...h })),
    pads: state.pads.map((p) => ({ ...p })),
    logs: [...state.logs],
  });

  const frames: TraceFrame[] = [];
  let stepsExecuted = 0;
  const MAX_STEPS = 250;
  let eventsTriggered = 0;
  const padHandlers: Record<string, UserFunction> = {};
  const clickHandlers: Record<string, UserFunction> = {};
  const keyHandlers: Record<string, UserFunction> = {};
  let interactiveEventPending: ExecutionResult['interactiveEventPending'];

  let parsed: { stmts: Stmt[]; concepts: Set<ConceptKey>; statementCount: number };
  try {
    parsed = parseProgram(code);
  } catch (err: any) {
    return {
      passed: false,
      error: err.message || 'Syntax error',
      errorLine: err.lineNum || null,
      frames,
      finalSnapshot: cloneSnapshot(),
      detectedConcepts: [],
      statementCount: 0,
      eventsTriggered: 0,
    };
  }

  const pushFrame = (line: number, action: string) => {
    stepsExecuted++;
    if (stepsExecuted > MAX_STEPS) {
      throw Object.assign(
        new Error('Too many steps! Check your loop so Kibo does not run forever.'),
        { lineNum: line }
      );
    }
    frames.push({ line, action, snapshot: cloneSnapshot() });
  };

  const isWalkable = (x: number, y: number): { ok: boolean; reason?: string } => {
    if (x < 0 || y < 0 || x >= level.gridSize[0] || y >= level.gridSize[1]) {
      return { ok: false, reason: 'Kibo went off the map edge!' };
    }
    const tile = level.tiles[y]?.[x];
    if (tile === 'wall') return { ok: false, reason: 'Bonk! Kibo bumped into a wall.' };
    if (tile === 'water') {
      const bridge = state.bridges.find((b) => b.x === x && b.y === y);
      if (!bridge || !bridge.is_open) {
        return { ok: false, reason: 'Splash! The river bridge is closed — open it first!' };
      }
    }
    const hazard = state.hazards.find((h) => h.x === x && h.y === y && h.active);
    if (hazard) {
      return { ok: false, reason: 'Zap! Kibo walked into an active hazard.' };
    }
    return { ok: true };
  };

  // Expose live world objects to Python code
  const makeBridgeObj = (b: WorldBridge) => ({
    id: b.id,
    x: b.x,
    y: b.y,
    get is_open() {
      return b.is_open;
    },
    open: (_args: any[], line: number) => {
      b.is_open = true;
      pushFrame(line, `bridge.${b.id}.open()`);
      return true;
    },
    close: (_args: any[], line: number) => {
      b.is_open = false;
      pushFrame(line, `bridge.${b.id}.close()`);
      return true;
    },
  });

  const makeHazardObj = (h: WorldHazard) => ({
    id: h.id,
    x: h.x,
    y: h.y,
    get active() {
      return h.active;
    },
    disable: (_args: any[], line: number) => {
      h.active = false;
      pushFrame(line, `hazard.${h.id}.disable()`);
      return true;
    },
  });

  const makeParcelObj = (p: WorldParcel) => ({
    id: p.id,
    x: p.x,
    y: p.y,
    weight: p.weight,
    get collected() {
      return Boolean(p.collected);
    },
  });

  const bridgeObjects = state.bridges.map(makeBridgeObj);
  const hazardObjects = state.hazards.map(makeHazardObj);
  const parcelObjects = state.parcels.map(makeParcelObj);

  const invokeUserFn = (fn: UserFunction, argVals: any[], callLine: number): any => {
    const fnScope: Record<string, any> = Object.create(fn.closure);
    fn.params.forEach((p, idx) => {
      fnScope[p] = argVals[idx];
    });
    try {
      execBlock(fn.body, fnScope);
    } catch (sig) {
      if (sig instanceof ReturnSignal) {
        return sig.value;
      }
      throw sig;
    }
    return null;
  };

  const botObj = {
    get x() {
      return state.botX;
    },
    get y() {
      return state.botY;
    },
    get battery() {
      return state.battery;
    },
    move: (args: any[], line: number) => {
      const count = args.length > 0 ? Number(args[0]) : 1;
      if (isNaN(count) || count < 0 || count > 20) {
        throw Object.assign(new Error(`Line ${line}: move() needs a step count between 0 and 20.`), {
          lineNum: line,
        });
      }
      const [dx, dy] = DIR_DELTAS[state.botDir];
      for (let s = 0; s < Math.floor(count); s++) {
        const nx = state.botX + dx;
        const ny = state.botY + dy;
        const check = isWalkable(nx, ny);
        if (!check.ok) {
          throw Object.assign(new Error(`Line ${line}: ${check.reason}`), { lineNum: line });
        }
        state.botX = nx;
        state.botY = ny;
        pushFrame(line, `bot.move(1) -> (${nx},${ny})`);

        // Check pressure pad events!
        const pad = state.pads.find((p) => p.x === nx && p.y === ny);
        if (pad && !pad.triggered) {
          pad.triggered = true;
          const handler = padHandlers[pad.name];
          if (handler) {
            eventsTriggered++;
            state.logs.push(`Event triggered: on_pad("${pad.name}")`);
            pushFrame(line, `event:on_pad:${pad.name}`);
            invokeUserFn(handler, [], line);
          }
        }
      }
      return true;
    },
    boost: (args: any[], line: number) => {
      const count = args.length > 0 ? Number(args[0]) : 1;
      state.battery = Math.max(0, state.battery - 1);
      return botObj.move([count], line);
    },
    turn_left: (_args: any[], line: number) => {
      const idx = DIR_ORDER.indexOf(state.botDir);
      state.botDir = DIR_ORDER[(idx + 3) % 4];
      pushFrame(line, `bot.turn_left() -> ${state.botDir}`);
      return true;
    },
    turn_right: (_args: any[], line: number) => {
      const idx = DIR_ORDER.indexOf(state.botDir);
      state.botDir = DIR_ORDER[(idx + 1) % 4];
      pushFrame(line, `bot.turn_right() -> ${state.botDir}`);
      return true;
    },
    turn_to: (args: any[], line: number) => {
      const target = args[0];
      if (!target || typeof target.x !== 'number' || typeof target.y !== 'number') {
        throw Object.assign(
          new Error(`Line ${line}: turn_to() expects a world object like parcels[0] or bridge.`),
          { lineNum: line }
        );
      }
      const dx = target.x - state.botX;
      const dy = target.y - state.botY;
      if (Math.abs(dx) >= Math.abs(dy)) {
        state.botDir = dx >= 0 ? 'E' : 'W';
      } else {
        state.botDir = dy >= 0 ? 'S' : 'N';
      }
      pushFrame(line, `bot.turn_to -> ${state.botDir}`);
      return true;
    },
    collect: (_args: any[], line: number) => {
      const found = state.parcels.find(
        (p) => !p.collected && p.x === state.botX && p.y === state.botY
      );
      if (!found) {
        throw Object.assign(
          new Error(`Line ${line}: No parcel right under Kibo at (${state.botX}, ${state.botY})!`),
          { lineNum: line }
        );
      }
      if (
        level.collectRule === 'light_only' &&
        level.maxCollectWeight !== undefined &&
        found.weight > level.maxCollectWeight
      ) {
        throw Object.assign(
          new Error(
            `Line ${line}: Parcel (${found.weight}kg) is too heavy! Only collect parcels <= ${level.maxCollectWeight}kg.`
          ),
          { lineNum: line }
        );
      }
      found.collected = true;
      pushFrame(line, `bot.collect(${found.id})`);
      return true;
    },
    distance_to: (args: any[], line: number) => {
      const target = args[0];
      if (!target || typeof target.x !== 'number' || typeof target.y !== 'number') {
        throw Object.assign(new Error(`Line ${line}: distance_to() needs a parcel or object.`), {
          lineNum: line,
        });
      }
      return Math.abs(target.x - state.botX) + Math.abs(target.y - state.botY);
    },
    path_clear: () => {
      const [dx, dy] = DIR_DELTAS[state.botDir];
      return isWalkable(state.botX + dx, state.botY + dy).ok;
    },
    parcel_here: () => {
      return state.parcels.some((p) => !p.collected && p.x === state.botX && p.y === state.botY);
    },
  };

  const globalScope: Record<string, any> = {
    bot: botObj,
    kibo: botObj,
    parcels: parcelObjects,
    parcel: parcelObjects[0] || null,
    bridges: bridgeObjects,
    bridge: bridgeObjects[0] || null,
    hazards: hazardObjects,
    hazard: hazardObjects[0] || null,
    len: (args: any[]) => (Array.isArray(args[0]) ? args[0].length : 0),
    print: (args: any[], line: number) => {
      state.logs.push(args.map((a) => String(a)).join(' '));
      pushFrame(line, `print`);
    },
    on_pad: (args: any[], line: number) => {
      parsed.concepts.add('events');
      const padName = String(args[0] || '');
      const fn = args[1];
      if (!fn || !fn.__fn) {
        throw Object.assign(
          new Error(`Line ${line}: on_pad("${padName}", handler) needs a function name as its 2nd argument.`),
          { lineNum: line }
        );
      }
      padHandlers[padName] = fn;
      state.logs.push(`Registered event: on_pad("${padName}") -> ${fn.name}()`);
      pushFrame(line, `register:on_pad:${padName}`);
    },
    on_click: (args: any[], line: number) => {
      parsed.concepts.add('events');
      const target = String(args[0] || '');
      const fn = args[1];
      if (!fn || !fn.__fn) {
        throw Object.assign(
          new Error(`Line ${line}: on_click("${target}", handler) needs a function name as its 2nd argument.`),
          { lineNum: line }
        );
      }
      clickHandlers[target] = fn;
      state.logs.push(`Registered event: on_click("${target}") -> ${fn.name}()`);
      pushFrame(line, `register:on_click:${target}`);
      if (options?.simulateClickTarget === target) {
        eventsTriggered++;
        state.logs.push(`Clicked "${target}" -> running ${fn.name}()`);
        invokeUserFn(fn, [], line);
      } else {
        interactiveEventPending = { eventType: 'click', target, handlerName: fn.name };
      }
    },
    on_key: (args: any[], line: number) => {
      parsed.concepts.add('events');
      const key = String(args[0] || '');
      const fn = args[1];
      if (!fn || !fn.__fn) {
        throw Object.assign(
          new Error(`Line ${line}: on_key("${key}", handler) needs a function name as its 2nd argument.`),
          { lineNum: line }
        );
      }
      keyHandlers[key] = fn;
      state.logs.push(`Registered event: on_key("${key}") -> ${fn.name}()`);
      pushFrame(line, `register:on_key:${key}`);
      if (options?.simulateKey === key) {
        eventsTriggered++;
        invokeUserFn(fn, [], line);
      } else {
        interactiveEventPending = { eventType: 'key', target: key, handlerName: fn.name };
      }
    },
  };

  function evalExpr(expr: Expr, scope: Record<string, any>, line: number): any {
    switch (expr.kind) {
      case 'num':
      case 'str':
      case 'bool':
        return expr.value;
      case 'ident':
        if (expr.name in scope) return scope[expr.name];
        throw Object.assign(
          new Error(`Line ${line}: Unknown name "${expr.name}". Did you spell it right or define it first?`),
          { lineNum: line }
        );
      case 'list':
        return expr.items.map((it) => evalExpr(it, scope, line));
      case 'index': {
        const target = evalExpr(expr.target, scope, line);
        const idx = Number(evalExpr(expr.index, scope, line));
        if (!Array.isArray(target)) {
          throw Object.assign(new Error(`Line ${line}: Cannot index a non-list value.`), {
            lineNum: line,
          });
        }
        if (idx < 0 || idx >= target.length || isNaN(idx)) {
          throw Object.assign(
            new Error(`Line ${line}: Index [${idx}] is out of range (list has ${target.length} items).`),
            { lineNum: line }
          );
        }
        return target[idx];
      }
      case 'member': {
        const obj = evalExpr(expr.target, scope, line);
        if (obj == null || !(expr.prop in obj)) {
          throw Object.assign(
            new Error(`Line ${line}: Object does not have property or command ".${expr.prop}".`),
            { lineNum: line }
          );
        }
        return obj[expr.prop];
      }
      case 'unary': {
        const val = evalExpr(expr.operand, scope, line);
        if (expr.op === 'not') return !val;
        if (expr.op === '-') return -Number(val);
        return val;
      }
      case 'binary': {
        if (expr.op === 'and') {
          return Boolean(evalExpr(expr.left, scope, line)) && Boolean(evalExpr(expr.right, scope, line));
        }
        if (expr.op === 'or') {
          return Boolean(evalExpr(expr.left, scope, line)) || Boolean(evalExpr(expr.right, scope, line));
        }
        const l = evalExpr(expr.left, scope, line);
        const r = evalExpr(expr.right, scope, line);
        switch (expr.op) {
          case '+': return l + r;
          case '-': return Number(l) - Number(r);
          case '*': return Number(l) * Number(r);
          case '/': return Number(r) === 0 ? 0 : Number(l) / Number(r);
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
        const callee = evalExpr(expr.callee, scope, line);
        const argVals = expr.args.map((a) => evalExpr(a, scope, line));
        if (typeof callee === 'function') {
          return callee(argVals, line);
        }
        if (callee && callee.__fn) {
          return invokeUserFn(callee, argVals, line);
        }
        throw Object.assign(new Error(`Line ${line}: That is not a callable function.`), {
          lineNum: line,
        });
      }
    }
  }

  function execBlock(stmts: Stmt[], scope: Record<string, any>) {
    for (const stmt of stmts) {
      if (stmt.kind === 'def') {
        scope[stmt.name] = {
          __fn: true,
          name: stmt.name,
          params: stmt.params,
          body: stmt.body,
          closure: scope,
        } as UserFunction;
      } else if (stmt.kind === 'assign') {
        scope[stmt.name] = evalExpr(stmt.value, scope, stmt.line);
      } else if (stmt.kind === 'expr') {
        evalExpr(stmt.expr, scope, stmt.line);
      } else if (stmt.kind === 'return') {
        const val = stmt.value ? evalExpr(stmt.value, scope, stmt.line) : null;
        throw new ReturnSignal(val);
      } else if (stmt.kind === 'for_range') {
        const n = Number(evalExpr(stmt.countExpr, scope, stmt.line));
        if (isNaN(n) || n < 0 || n > 50) {
          throw Object.assign(
            new Error(`Line ${stmt.line}: range() count must be between 0 and 50.`),
            { lineNum: stmt.line }
          );
        }
        for (let k = 0; k < Math.floor(n); k++) {
          scope[stmt.varName] = k;
          execBlock(stmt.body, scope);
        }
      } else if (stmt.kind === 'for_in') {
        const listVal = evalExpr(stmt.iterExpr, scope, stmt.line);
        if (!Array.isArray(listVal)) {
          throw Object.assign(
            new Error(`Line ${stmt.line}: You can only loop over a list like "parcels" or "bridges".`),
            { lineNum: stmt.line }
          );
        }
        for (const item of listVal) {
          scope[stmt.varName] = item;
          execBlock(stmt.body, scope);
        }
      } else if (stmt.kind === 'if') {
        for (const br of stmt.branches) {
          if (br.test === null || Boolean(evalExpr(br.test, scope, stmt.line))) {
            execBlock(br.body, scope);
            break;
          }
        }
      }
    }
  }

  try {
    execBlock(parsed.stmts, globalScope);
  } catch (err: any) {
    return {
      passed: false,
      error: err.message || 'Runtime error',
      errorLine: err.lineNum || null,
      frames,
      finalSnapshot: cloneSnapshot(),
      detectedConcepts: Array.from(parsed.concepts),
      statementCount: parsed.statementCount,
      eventsTriggered,
      interactiveEventPending,
    };
  }

  // Evaluate level win conditions
  const requiredParcels =
    level.collectRule === 'light_only' && level.maxCollectWeight !== undefined
      ? state.parcels.filter((p) => p.weight <= level.maxCollectWeight!)
      : state.parcels;

  const allParcelsCollected = requiredParcels.every((p) => p.collected);
  const goalReached =
    !level.goalPos || (state.botX === level.goalPos[0] && state.botY === level.goalPos[1]);
  const eventsOk = !level.requireEventTrigger || eventsTriggered > 0;

  let failReason: string | null = null;
  if (!allParcelsCollected) {
    const standingOnParcel = requiredParcels.some(
      (p) => !p.collected && p.x === state.botX && p.y === state.botY
    );
    failReason = standingOnParcel
      ? 'Kibo reached the parcel! Add bot.collect() on the next line to pick it up.'
      : 'Some required parcels have not been collected yet!';
  } else if (!goalReached) {
    failReason = `Almost there! Bring Kibo to the green finish pad at (${level.goalPos![0]}, ${level.goalPos![1]}).`;
  } else if (!eventsOk) {
    failReason = 'Register and trigger your event handler to complete this mission!';
  }

  return {
    passed: allParcelsCollected && goalReached && eventsOk,
    error: failReason,
    errorLine: null,
    frames,
    finalSnapshot: cloneSnapshot(),
    detectedConcepts: Array.from(parsed.concepts),
    statementCount: parsed.statementCount,
    eventsTriggered,
    interactiveEventPending,
  };
}
