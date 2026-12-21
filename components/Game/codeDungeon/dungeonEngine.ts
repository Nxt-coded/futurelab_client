export type CodeLang = 'python' | 'javascript';

/**
 * Tile codes for 10x7 top-down dungeon grid:
 * 0 = Solid stone wall (recessed dungeon rock)
 * 1 = Mossy stone corridor floor (walkable)
 * 2 = Wall-edge Spike Trap (walking onto it damages hero & fails!)
 */
export type DungeonTile = 0 | 1 | 2;

export interface DungeonGem {
  id: string;
  x: number;
  y: number;
  collected?: boolean;
}

export interface DungeonEnemy {
  id: string;
  name: string;
  kind: 'goblin' | 'ogre' | 'door' | 'cupboard';
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  password?: string; // If set, hero.say(password) unlocks/opens it!
}

export interface GearMethodDoc {
  method: string;
  insertTextPy: string;
  insertTextJs: string;
  description: string;
  gearIcon: string;
  gearName: string;
}

export interface DungeonLevel {
  id: number;
  title: string;
  concept: string;
  campaignAct: string;
  introSpeech: string;
  map: DungeonTile[][]; // [y][x]
  start: { x: number; y: number };
  gems: DungeonGem[];
  enemies: DungeonEnemy[];
  torches: { x: number; y: number }[];
  starterCodePy: string;
  starterCodeJs: string;
  methods: GearMethodDoc[];
  parLines: number;
  goals: {
    collectAllGems: boolean;
    defeatAllEnemies: boolean;
    avoidSpikes: boolean;
    underLines?: number;
  };
  hints: [string, string, string];
  learnGuide: {
    summary: string;
    objective: string;
    outcome: string;
    examplePy: string;
  };
  referenceSolutionPy: string;
  referenceSolutionJs: string;
}

export interface DungeonFrame {
  stepIndex: number;
  heroX: number;
  heroY: number;
  heroFacing: 'right' | 'left';
  heroHp: number;
  maxHp: number;
  heroAction: 'idle' | 'walk' | 'attack' | 'say' | 'hurt' | 'win';
  speech?: string;
  attackTarget?: { x: number; y: number };
  sfx?: 'step' | 'sword' | 'gem' | 'hurt' | 'door' | 'ogre_down' | 'say' | 'win';
  gems: DungeonGem[];
  enemies: DungeonEnemy[];
  trail: { x: number; y: number }[];
  activeLine: number | null;
  completedLines: number[];
  goalsMet: {
    gems: boolean;
    enemies: boolean;
    spikes: boolean;
    allPassed: boolean;
  };
  logMessage?: string;
}

export interface DungeonRunResult {
  won: boolean;
  syntaxError?: { line: number; message: string };
  reason: 'win' | 'spike' | 'wall' | 'combat_fail' | 'incomplete' | 'syntax_error' | 'loop_limit';
  message: string;
  codeLinesUsed: number;
  frames: DungeonFrame[];
}

// ── Lightweight Line-Numbered Python + JavaScript AST Parser ────────────────
type Stmt =
  | { type: 'move'; dir: 'right' | 'left' | 'up' | 'down'; stepsExpr: string; line: number }
  | { type: 'attack'; targetExpr: string; line: number }
  | { type: 'say'; msgExpr: string; line: number }
  | { type: 'assign'; varName: string; rhs: string; line: number }
  | { type: 'while_true'; body: Stmt[]; line: number }
  | { type: 'if_var'; varName: string; body: Stmt[]; line: number };

interface ParseResult {
  stmts: Stmt[];
  codeLinesUsed: number;
  error?: { line: number; message: string };
}

function stripLineComment(raw: string, lang: CodeLang): string {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    if (!inSingle && !inDouble) {
      if (lang === 'python' && ch === '#') return raw.slice(0, i);
      if (lang === 'javascript' && ch === '/' && raw[i + 1] === '/') return raw.slice(0, i);
    }
  }
  return raw;
}

function parseSingleAction(trimmed: string, lineNum: number): Stmt | null {
  const clean = trimmed.replace(/;+$/, '').trim();

  // Variable assignment: `enemy1 = "Kratt"` or `let enemy = hero.findNearestEnemy()`
  const assignMatch = clean.match(/^(?:(?:let|const|var)\s+)?([a-zA-Z_]\w*)\s*=\s*(.+)$/);
  if (assignMatch) {
    return {
      type: 'assign',
      varName: assignMatch[1],
      rhs: assignMatch[2].trim(),
      line: lineNum,
    };
  }

  // Movement methods: hero.moveRight(2) / self.moveDown()
  const moveMatch = clean.match(/^(?:hero|self)\.(moveRight|moveLeft|moveUp|moveDown)\(([^)]*)\)$/);
  if (moveMatch) {
    const mapDir: Record<string, 'right' | 'left' | 'up' | 'down'> = {
      moveRight: 'right',
      moveLeft: 'left',
      moveUp: 'up',
      moveDown: 'down',
    };
    return {
      type: 'move',
      dir: mapDir[moveMatch[1]],
      stepsExpr: moveMatch[2].trim() || '1',
      line: lineNum,
    };
  }

  // Attack method: hero.attack("Brak") or hero.attack(enemy)
  const attackMatch = clean.match(/^(?:hero|self)\.attack\(([^)]+)\)$/);
  if (attackMatch) {
    return {
      type: 'attack',
      targetExpr: attackMatch[1].trim(),
      line: lineNum,
    };
  }

  // Say method: hero.say("Hush")
  const sayMatch = clean.match(/^(?:hero|self)\.say\(([^)]+)\)$/);
  if (sayMatch) {
    return {
      type: 'say',
      msgExpr: sayMatch[1].trim(),
      line: lineNum,
    };
  }

  return null;
}

export function parseDungeonCode(code: string, lang: CodeLang): ParseResult {
  const rawLines = code.replace(/\r\n/g, '\n').split('\n');
  let codeLinesUsed = 0;

  if (lang === 'python') {
    const items: { indent: number; text: string; line: number }[] = [];
    for (let i = 0; i < rawLines.length; i++) {
      const stripped = stripLineComment(rawLines[i], 'python');
      const trimmed = stripped.trim();
      if (!trimmed) continue;
      codeLinesUsed++;
      const indent = stripped.length - stripped.trimStart().length;
      items.push({ indent, text: trimmed, line: i + 1 });
    }

    let cursor = 0;
    const parseBlock = (minIndent: number): { stmts: Stmt[]; error?: { line: number; message: string } } => {
      const stmts: Stmt[] = [];
      while (cursor < items.length) {
        const cur = items[cursor];
        if (cur.indent < minIndent) break;

        if (/^while\s+True\s*:$/.test(cur.text)) {
          cursor++;
          const bodyRes = parseBlock(cur.indent + 1);
          if (bodyRes.error) return bodyRes;
          if (bodyRes.stmts.length === 0) {
            return {
              stmts: [],
              error: {
                line: cur.line,
                message: `Line ${cur.line}: Indent at least one command inside "while True:"!`,
              },
            };
          }
          stmts.push({ type: 'while_true', body: bodyRes.stmts, line: cur.line });
          continue;
        }

        const ifMatch = cur.text.match(/^if\s+([a-zA-Z_]\w*)\s*:$/);
        if (ifMatch) {
          cursor++;
          const bodyRes = parseBlock(cur.indent + 1);
          if (bodyRes.error) return bodyRes;
          if (bodyRes.stmts.length === 0) {
            return {
              stmts: [],
              error: {
                line: cur.line,
                message: `Line ${cur.line}: Indent a command inside "if ${ifMatch[1]}:"!`,
              },
            };
          }
          stmts.push({ type: 'if_var', varName: ifMatch[1], body: bodyRes.stmts, line: cur.line });
          continue;
        }

        const action = parseSingleAction(cur.text, cur.line);
        if (!action) {
          return {
            stmts: [],
            error: {
              line: cur.line,
              message: `Line ${cur.line}: Unknown command "${cur.text}". Check spelling & parentheses!`,
            },
          };
        }
        stmts.push(action);
        cursor++;
      }
      return { stmts };
    };

    const res = parseBlock(0);
    return { stmts: res.stmts, codeLinesUsed, error: res.error };
  }

  // JavaScript brace-based parser
  const lines: { text: string; line: number }[] = [];
  for (let i = 0; i < rawLines.length; i++) {
    const trimmed = stripLineComment(rawLines[i], 'javascript').trim();
    if (!trimmed) continue;
    if (trimmed !== '}') codeLinesUsed++;
    lines.push({ text: trimmed, line: i + 1 });
  }

  let cursor = 0;
  const parseJsBlock = (expectCloseBrace: boolean): { stmts: Stmt[]; error?: { line: number; message: string } } => {
    const stmts: Stmt[] = [];
    while (cursor < lines.length) {
      const cur = lines[cursor];
      if (cur.text === '}') {
        if (expectCloseBrace) {
          cursor++;
          return { stmts };
        }
        return { stmts: [], error: { line: cur.line, message: `Line ${cur.line}: Unexpected "}"` } };
      }

      if (/^while\s*\(\s*true\s*\)\s*\{$/.test(cur.text)) {
        cursor++;
        const bodyRes = parseJsBlock(true);
        if (bodyRes.error) return bodyRes;
        stmts.push({ type: 'while_true', body: bodyRes.stmts, line: cur.line });
        continue;
      }

      const ifMatch = cur.text.match(/^if\s*\(\s*([a-zA-Z_]\w*)\s*\)\s*\{$/);
      if (ifMatch) {
        cursor++;
        const bodyRes = parseJsBlock(true);
        if (bodyRes.error) return bodyRes;
        stmts.push({ type: 'if_var', varName: ifMatch[1], body: bodyRes.stmts, line: cur.line });
        continue;
      }

      const action = parseSingleAction(cur.text, cur.line);
      if (!action) {
        return {
          stmts: [],
          error: {
            line: cur.line,
            message: `Line ${cur.line}: Unknown command "${cur.text}". Check spelling & parentheses!`,
          },
        };
      }
      stmts.push(action);
      cursor++;
    }
    if (expectCloseBrace) {
      return { stmts: [], error: { line: lines[lines.length - 1]?.line || 1, message: 'Missing closing "}" brace!' } };
    }
    return { stmts };
  };

  const res = parseJsBlock(false);
  return { stmts: res.stmts, codeLinesUsed, error: res.error };
}

// ── Dungeon Real-Time Frame Simulator ───────────────────────────────────────
export function runDungeonSimulation(
  level: DungeonLevel,
  code: string,
  lang: CodeLang
): DungeonRunResult {
  const parsed = parseDungeonCode(code, lang);
  const cloneGems = (gs: DungeonGem[]) => gs.map((g) => ({ ...g }));
  const cloneEnemies = (es: DungeonEnemy[]) => es.map((e) => ({ ...e }));

  const initialGems = cloneGems(level.gems);
  const initialEnemies = cloneEnemies(level.enemies);

  const makeGoals = (gs: DungeonGem[], es: DungeonEnemy[], hitSpike: boolean) => {
    const gemsOk = !level.goals.collectAllGems || gs.every((g) => g.collected);
    const enemiesOk =
      !level.goals.defeatAllEnemies ||
      es.filter((e) => e.kind === 'goblin' || e.kind === 'ogre').every((e) => e.hp <= 0);
    const spikesOk = !hitSpike;
    return {
      gems: gemsOk,
      enemies: enemiesOk,
      spikes: spikesOk,
      allPassed: gemsOk && enemiesOk && spikesOk,
    };
  };

  const startFrame: DungeonFrame = {
    stepIndex: 0,
    heroX: level.start.x,
    heroY: level.start.y,
    heroFacing: 'right',
    heroHp: 100,
    maxHp: 100,
    heroAction: 'idle',
    gems: cloneGems(initialGems),
    enemies: cloneEnemies(initialEnemies),
    trail: [{ x: level.start.x, y: level.start.y }],
    activeLine: null,
    completedLines: [],
    goalsMet: makeGoals(initialGems, initialEnemies, false),
  };

  if (parsed.error) {
    return {
      won: false,
      syntaxError: parsed.error,
      reason: 'syntax_error',
      message: parsed.error.message,
      codeLinesUsed: parsed.codeLinesUsed,
      frames: [startFrame],
    };
  }

  if (parsed.stmts.length === 0) {
    return {
      won: false,
      reason: 'incomplete',
      message: 'Type your hero commands in the scroll editor, then press RUN!',
      codeLinesUsed: 0,
      frames: [startFrame],
    };
  }

  let heroX = level.start.x;
  let heroY = level.start.y;
  let heroFacing: 'right' | 'left' = 'right';
  let heroHp = 100;
  let hitSpike = false;
  const gems = cloneGems(initialGems);
  const enemies = cloneEnemies(initialEnemies);
  const trail: { x: number; y: number }[] = [{ x: heroX, y: heroY }];
  const completedLines = new Set<number>();
  const frames: DungeonFrame[] = [startFrame];
  const vars: Record<string, string | null> = {};

  let totalSteps = 0;
  const MAX_STEPS = 75;
  let aborted: { reason: DungeonRunResult['reason']; message: string } | null = null;

  const pushFrame = (
    patch: Partial<DungeonFrame> & { activeLine: number | null }
  ) => {
    frames.push({
      stepIndex: frames.length,
      heroX,
      heroY,
      heroFacing,
      heroHp,
      maxHp: 100,
      heroAction: patch.heroAction || 'idle',
      speech: patch.speech,
      attackTarget: patch.attackTarget,
      sfx: patch.sfx,
      gems: cloneGems(gems),
      enemies: cloneEnemies(enemies),
      trail: trail.map((t) => ({ ...t })),
      activeLine: patch.activeLine,
      completedLines: Array.from(completedLines),
      goalsMet: makeGoals(gems, enemies, hitSpike),
      logMessage: patch.logMessage,
    });
  };

  const resolveString = (expr: string): string | null => {
    const trimmed = expr.trim();
    if (
      (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'"))
    ) {
      return trimmed.slice(1, -1);
    }
    if (Object.prototype.hasOwnProperty.call(vars, trimmed)) {
      return vars[trimmed];
    }
    return null;
  };

  const findNearestLivingEnemy = (): DungeonEnemy | null => {
    const alive = enemies.filter((e) => e.hp > 0);
    if (alive.length === 0) return null;
    alive.sort(
      (a, b) =>
        Math.abs(a.x - heroX) +
        Math.abs(a.y - heroY) -
        (Math.abs(b.x - heroX) + Math.abs(b.y - heroY))
    );
    return alive[0];
  };

  const isBlockingEnemy = (x: number, y: number) =>
    enemies.find((e) => e.hp > 0 && e.x === x && e.y === y);

  const checkWinNow = () => makeGoals(gems, enemies, hitSpike).allPassed;

  const executeList = (stmts: Stmt[]) => {
    for (const st of stmts) {
      if (aborted || checkWinNow()) return;
      if (totalSteps >= MAX_STEPS) {
        aborted = {
          reason: 'loop_limit',
          message: 'Your loop ran out of energy before finishing all dungeon goals!',
        };
        return;
      }

      if (st.type === 'assign') {
        totalSteps++;
        if (/^(?:hero|self)\.findNearestEnemy\(\)$/.test(st.rhs)) {
          const nearest = findNearestLivingEnemy();
          vars[st.varName] = nearest ? nearest.name : null;
          pushFrame({
            activeLine: st.line,
            heroAction: 'idle',
            speech: nearest ? `Spotted ${nearest.name}!` : 'No enemies left!',
            logMessage: `${st.varName} = ${nearest ? `"${nearest.name}"` : 'None'}`,
          });
        } else {
          vars[st.varName] = resolveString(st.rhs);
          pushFrame({
            activeLine: st.line,
            heroAction: 'idle',
            logMessage: `${st.varName} = "${vars[st.varName] ?? ''}"`,
          });
        }
        completedLines.add(st.line);
      } else if (st.type === 'move') {
        const count = Math.max(1, Math.min(8, parseInt(st.stepsExpr, 10) || 1));
        const dx = st.dir === 'right' ? 1 : st.dir === 'left' ? -1 : 0;
        const dy = st.dir === 'down' ? 1 : st.dir === 'up' ? -1 : 0;
        if (st.dir === 'right') heroFacing = 'right';
        if (st.dir === 'left') heroFacing = 'left';

        for (let i = 0; i < count; i++) {
          if (aborted || checkWinNow()) return;
          totalSteps++;
          const nx = heroX + dx;
          const ny = heroY + dy;
          const row = level.map[ny];
          const tile = row ? row[nx] : 0;

          if (tile === 0 || tile === undefined) {
            heroHp = Math.max(20, heroHp - 15);
            pushFrame({
              activeLine: st.line,
              heroAction: 'hurt',
              speech: 'Oof! Solid stone wall!',
              sfx: 'hurt',
              logMessage: 'Bumped into a dungeon wall!',
            });
            aborted = {
              reason: 'wall',
              message: `Line ${st.line}: Your hero bumped into a solid stone wall! Check your direction & steps.`,
            };
            return;
          }

          if (tile === 2) {
            heroX = nx;
            heroY = ny;
            hitSpike = true;
            heroHp = 0;
            trail.push({ x: heroX, y: heroY });
            pushFrame({
              activeLine: st.line,
              heroAction: 'hurt',
              speech: 'OUCH! Spikes!',
              sfx: 'hurt',
              logMessage: 'Hit dungeon spike trap!',
            });
            aborted = {
              reason: 'spike',
              message: `Line ${st.line}: Ouch! You stepped onto dungeon spikes! Stay in the stone corridor.`,
            };
            return;
          }

          const blocker = isBlockingEnemy(nx, ny);
          if (blocker) {
            heroHp = Math.max(10, heroHp - 25);
            pushFrame({
              activeLine: st.line,
              heroAction: 'hurt',
              speech:
                blocker.kind === 'door' && blocker.password
                  ? `Locked! Try hero.say("${blocker.password}")!`
                  : `${blocker.name} blocks the way!`,
              sfx: 'hurt',
              logMessage: `Blocked by ${blocker.name}`,
            });
            aborted = {
              reason: 'combat_fail',
              message:
                blocker.kind === 'door' && blocker.password
                  ? `The door is sealed! Use hero.say("${blocker.password}") to unlock it!`
                  : `${blocker.name} is blocking the corridor! Defeat it with hero.attack("${blocker.name}") first!`,
            };
            return;
          }

          heroX = nx;
          heroY = ny;
          trail.push({ x: heroX, y: heroY });

          let pickedGem = false;
          for (const g of gems) {
            if (!g.collected && g.x === heroX && g.y === heroY) {
              g.collected = true;
              pickedGem = true;
            }
          }

          pushFrame({
            activeLine: st.line,
            heroAction: 'walk',
            sfx: pickedGem ? 'gem' : 'step',
            speech: pickedGem ? 'Got a Gem! 💎' : undefined,
            logMessage: pickedGem ? 'Collected a Crystal Gem!' : `Moved ${st.dir}`,
          });
        }
        completedLines.add(st.line);
      } else if (st.type === 'attack') {
        totalSteps++;
        const targetName = resolveString(st.targetExpr);
        const target = targetName
          ? enemies.find(
              (e) => e.hp > 0 && e.name.toLowerCase() === targetName.toLowerCase()
            )
          : null;

        if (!target) {
          pushFrame({
            activeLine: st.line,
            heroAction: 'say',
            speech: `Can't find "${targetName || st.targetExpr}"!`,
            logMessage: `Target "${targetName || st.targetExpr}" not found`,
          });
          aborted = {
            reason: 'combat_fail',
            message: `Line ${st.line}: No enemy named "${targetName || st.targetExpr}" is alive! Check spelling & quotes.`,
          };
          return;
        }

        // Auto-approach adjacent tile if within 2 tiles in corridor, or strike from range 2
        if (target.x < heroX) heroFacing = 'left';
        else if (target.x > heroX) heroFacing = 'right';

        target.hp = Math.max(0, target.hp - 1);
        const defeated = target.hp <= 0;

        pushFrame({
          activeLine: st.line,
          heroAction: 'attack',
          attackTarget: { x: target.x, y: target.y },
          sfx: defeated ? 'ogre_down' : 'sword',
          speech: defeated
            ? target.kind === 'door' || target.kind === 'cupboard'
              ? `${target.name} smashed open!`
              : `${target.name} defeated!`
            : `Hit ${target.name}! (${target.hp}/${target.maxHp} HP left)`,
          logMessage: `Attacked ${target.name}`,
        });
        completedLines.add(st.line);
      } else if (st.type === 'say') {
        totalSteps++;
        const msg = resolveString(st.msgExpr) ?? st.msgExpr;
        let unlockedDoor = false;
        for (const e of enemies) {
          if (
            e.hp > 0 &&
            e.password &&
            msg.trim().toLowerCase() === e.password.toLowerCase()
          ) {
            e.hp = 0;
            unlockedDoor = true;
          }
        }
        pushFrame({
          activeLine: st.line,
          heroAction: 'say',
          speech: `"${msg}"`,
          sfx: unlockedDoor ? 'door' : 'say',
          logMessage: unlockedDoor
            ? `Password "${msg}" unlocked the gate!`
            : `Hero said: "${msg}"`,
        });
        completedLines.add(st.line);
      } else if (st.type === 'while_true') {
        let guard = 0;
        while (!aborted && !checkWinNow() && totalSteps < MAX_STEPS) {
          guard++;
          if (guard > 28) {
            aborted = {
              reason: 'loop_limit',
              message: 'Loop ran too many times without finishing the dungeon goals!',
            };
            return;
          }
          const prevSteps = totalSteps;
          executeList(st.body);
          if (totalSteps === prevSteps) {
            aborted = {
              reason: 'loop_limit',
              message: 'Your while loop has no active steps!',
            };
            return;
          }
        }
        completedLines.add(st.line);
      } else if (st.type === 'if_var') {
        const val = vars[st.varName];
        if (val) {
          executeList(st.body);
        }
        completedLines.add(st.line);
      }
    }
  };

  executeList(parsed.stmts);

  if (aborted) {
    return {
      won: false,
      reason: aborted.reason,
      message: aborted.message,
      codeLinesUsed: parsed.codeLinesUsed,
      frames,
    };
  }

  if (checkWinNow()) {
    pushFrame({
      activeLine: null,
      heroAction: 'win',
      speech: 'Victory! ⚔️💎',
      sfx: 'win',
      logMessage: 'All Dungeon Goals Complete!',
    });
    return {
      won: true,
      reason: 'win',
      message: 'GOALS: SUCCESS! You conquered this dungeon chamber!',
      codeLinesUsed: parsed.codeLinesUsed,
      frames,
    };
  }

  return {
    won: false,
    reason: 'incomplete',
    message: 'Almost there! Keep coding until every Dungeon Goal turns green!',
    codeLinesUsed: parsed.codeLinesUsed,
    frames,
  };
}
