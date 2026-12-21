import { GARDEN_LEVELS_PART2 } from './gardenLevelsPart2';

export type Direction = 0 | 1 | 2 | 3; // 0: North (Up), 1: East (Right), 2: South (Down), 3: West (Left)

/**
 * Tile legend:
 * 0 = Lush grass lawn (unwalkable)
 * 1 = Stone-bordered dirt path (walkable)
 * 2 = Purple Chomper hazard (walkable trap — chomps hero on entry!)
 * 3 = Cute Garden Wallnut boulder (decorative obstacle on grass)
 * 4 = Grumpy Garden Squash bush (decorative obstacle on grass)
 */
export type TileCode = 0 | 1 | 2 | 3 | 4;

export type GardenBlockType =
  | 'gq_move_forward'
  | 'gq_turn_left'
  | 'gq_turn_right'
  | 'gq_repeat_times'
  | 'gq_repeat_until'
  | 'gq_if_path'
  | 'gq_if_else_path';

export interface GardenAstNode {
  blockId: string;
  kind:
    | 'move_forward'
    | 'turn'
    | 'repeat_times'
    | 'repeat_until'
    | 'if_path'
    | 'if_else_path';
  dir?: 'LEFT' | 'RIGHT';
  sensorDir?: 'FORWARD' | 'LEFT' | 'RIGHT';
  times?: number;
  doBranch?: GardenAstNode[];
  elseBranch?: GardenAstNode[];
}

export interface GardenLevel {
  id: number;
  curveId: number; // 1..6 Learning Curve ID
  title: string;
  stageLabel: string;
  concept: string;
  specialLesson: string;
  instruction: string;
  map: TileCode[][]; // 8x8 grid [y][x]
  start: { x: number; y: number; dir: Direction };
  goal: { x: number; y: number };
  toolboxBlocks: GardenBlockType[];
  maxBlocks: number; // Includes the 'when run' hat block
  hints: [string, string, string];
  referenceAst: GardenAstNode[];
}

export interface TraceFrame {
  x: number;
  y: number;
  dir: Direction;
  blockId: string;
  action: 'start' | 'move' | 'turn_left' | 'turn_right' | 'bump' | 'chomp' | 'win' | 'loop_limit' | 'incomplete';
  message?: string;
}

export interface ExecutionResult {
  won: boolean;
  reason: 'win' | 'bump' | 'chomp' | 'loop_limit' | 'incomplete' | 'empty';
  message: string;
  frames: TraceFrame[];
}

const DX: Record<Direction, number> = { 0: 0, 1: 1, 2: 0, 3: -1 };
const DY: Record<Direction, number> = { 0: -1, 1: 0, 2: 1, 3: 0 };

function tileAt(map: TileCode[][], x: number, y: number): TileCode {
  if (y < 0 || y >= map.length || x < 0 || x >= map[0].length) return 0;
  return map[y][x];
}

export function isPathInDir(
  map: TileCode[][],
  x: number,
  y: number,
  facing: Direction,
  rel: 'FORWARD' | 'LEFT' | 'RIGHT'
): boolean {
  let checkDir: Direction = facing;
  if (rel === 'LEFT') checkDir = ((facing + 3) % 4) as Direction;
  if (rel === 'RIGHT') checkDir = ((facing + 1) % 4) as Direction;
  const nx = x + DX[checkDir];
  const ny = y + DY[checkDir];
  const t = tileAt(map, nx, ny);
  return t === 1 || t === 2;
}

export function executeGardenProgram(
  level: GardenLevel,
  ast: GardenAstNode[]
): ExecutionResult {
  let x = level.start.x;
  let y = level.start.y;
  let dir: Direction = level.start.dir;
  const frames: TraceFrame[] = [
    { x, y, dir, blockId: 'when_run', action: 'start' },
  ];

  if (ast.length === 0) {
    return {
      won: false,
      reason: 'empty',
      message: 'Snap blocks under "when run" first, then click Run!',
      frames,
    };
  }

  let steps = 0;
  const MAX_STEPS = 160;
  let finished: ExecutionResult | null = null;
  let insideRepeatUntil = 0;

  const atGoal = () => x === level.goal.x && y === level.goal.y;

  const runList = (nodes: GardenAstNode[]) => {
    for (const node of nodes) {
      if (finished) return;
      if (insideRepeatUntil > 0 && atGoal()) return;
      if (steps >= MAX_STEPS) {
        frames.push({
          x,
          y,
          dir,
          blockId: node.blockId,
          action: 'loop_limit',
          message: 'Whoa! Infinite loop detected — check your turns inside repeat until!',
        });
        finished = {
          won: false,
          reason: 'loop_limit',
          message: 'Your blocks looped forever! Make sure your character moves toward the Sunflower.',
          frames,
        };
        return;
      }

      if (node.kind === 'move_forward') {
        steps++;
        const nx = x + DX[dir];
        const ny = y + DY[dir];
        const nextTile = tileAt(level.map, nx, ny);

        if (nextTile === 1) {
          x = nx;
          y = ny;
          frames.push({ x, y, dir, blockId: node.blockId, action: 'move' });
          if (insideRepeatUntil > 0 && atGoal()) {
            return;
          }
        } else if (nextTile === 2) {
          x = nx;
          y = ny;
          frames.push({
            x,
            y,
            dir,
            blockId: node.blockId,
            action: 'chomp',
            message: 'CHOMP! Watch out for the hungry Snapdragon plant!',
          });
          finished = {
            won: false,
            reason: 'chomp',
            message: 'CHOMP! A purple Snapdragon got you! Steer clear of the dead-end traps.',
            frames,
          };
          return;
        } else {
          frames.push({
            x,
            y,
            dir,
            blockId: node.blockId,
            action: 'bump',
            message: 'Bonk! Stay on the stone dirt path!',
          });
          finished = {
            won: false,
            reason: 'bump',
            message: 'Bonk! You stepped off the dirt path. Check which direction you are facing!',
            frames,
          };
          return;
        }
      } else if (node.kind === 'turn') {
        steps++;
        if (node.dir === 'LEFT') {
          dir = ((dir + 3) % 4) as Direction;
          frames.push({ x, y, dir, blockId: node.blockId, action: 'turn_left' });
        } else {
          dir = ((dir + 1) % 4) as Direction;
          frames.push({ x, y, dir, blockId: node.blockId, action: 'turn_right' });
        }
      } else if (node.kind === 'repeat_times') {
        const count = Math.max(1, Math.min(20, node.times ?? 3));
        for (let i = 0; i < count; i++) {
          if (finished || (insideRepeatUntil > 0 && atGoal())) return;
          runList(node.doBranch || []);
        }
      } else if (node.kind === 'repeat_until') {
        insideRepeatUntil++;
        let guard = 0;
        while (!atGoal() && !finished) {
          guard++;
          if (guard > 110) {
            frames.push({
              x,
              y,
              dir,
              blockId: node.blockId,
              action: 'loop_limit',
              message: 'Loop ran too long! Check your blocks inside repeat until.',
            });
            finished = {
              won: false,
              reason: 'loop_limit',
              message: 'Loop ran too long! Make sure there are movement blocks inside repeat until.',
              frames,
            };
            insideRepeatUntil--;
            return;
          }
          const prevSteps = steps;
          runList(node.doBranch || []);
          if (steps === prevSteps && !finished) {
            finished = {
              won: false,
              reason: 'loop_limit',
              message: 'Your repeat until loop is empty or did nothing — put move/turn blocks inside!',
              frames,
            };
            insideRepeatUntil--;
            return;
          }
        }
        insideRepeatUntil--;
      } else if (node.kind === 'if_path') {
        steps++;
        const sensor = node.sensorDir || 'FORWARD';
        if (isPathInDir(level.map, x, y, dir, sensor)) {
          runList(node.doBranch || []);
        }
      } else if (node.kind === 'if_else_path') {
        steps++;
        const sensor = node.sensorDir || 'FORWARD';
        if (isPathInDir(level.map, x, y, dir, sensor)) {
          runList(node.doBranch || []);
        } else {
          runList(node.elseBranch || []);
        }
      }
    }
  };

  runList(ast);

  if (finished) return finished;
  if (atGoal()) {
    const lastBlockId = frames[frames.length - 1]?.blockId || 'when_run';
    if (frames.length > 1) {
      frames[frames.length - 1] = {
        ...frames[frames.length - 1],
        action: 'win',
        message: 'You landed right on top of the Golden Sunflower!',
      };
    } else {
      frames.push({
        x,
        y,
        dir,
        blockId: lastBlockId,
        action: 'win',
        message: 'You landed right on top of the Golden Sunflower!',
      });
    }
    return {
      won: true,
      reason: 'win',
      message: 'Awesome! Your hero landed right on top of the Golden Sunflower!',
      frames,
    };
  }
  frames.push({
    x,
    y,
    dir,
    blockId: 'when_run',
    action: 'incomplete',
    message: 'Not on the Sunflower box yet! Guide your hero right onto the Sunflower tile.',
  });
  return {
    won: false,
    reason: 'incomplete',
    message: 'Almost there! Your hero needs to finish right on top of the Golden Sunflower box.',
    frames,
  };
}

export function countAstBlocks(ast: GardenAstNode[]): number {
  let total = 0;
  for (const n of ast) {
    total += 1;
    if (n.doBranch) total += countAstBlocks(n.doBranch);
    if (n.elseBranch) total += countAstBlocks(n.elseBranch);
  }
  return total;
}

export function astToCode(ast: GardenAstNode[], lang: 'js' | 'python'): string {
  const indent = (depth: number) => '  '.repeat(depth);

  const renderJs = (nodes: GardenAstNode[], depth: number): string =>
    nodes
      .map((n) => {
        const pad = indent(depth);
        if (n.kind === 'move_forward') return `${pad}moveForward();`;
        if (n.kind === 'turn') return `${pad}${n.dir === 'LEFT' ? 'turnLeft()' : 'turnRight()'};`;
        if (n.kind === 'repeat_times') {
          const body = renderJs(n.doBranch || [], depth + 1);
          return `${pad}for (let i = 0; i < ${n.times ?? 3}; i++) {\n${body}\n${pad}}`;
        }
        if (n.kind === 'repeat_until') {
          const body = renderJs(n.doBranch || [], depth + 1);
          return `${pad}while (!atSunflower()) {\n${body}\n${pad}}`;
        }
        if (n.kind === 'if_path') {
          const fn =
            n.sensorDir === 'LEFT'
              ? 'isPathLeft()'
              : n.sensorDir === 'RIGHT'
              ? 'isPathRight()'
              : 'isPathForward()';
          const body = renderJs(n.doBranch || [], depth + 1);
          return `${pad}if (${fn}) {\n${body}\n${pad}}`;
        }
        if (n.kind === 'if_else_path') {
          const fn =
            n.sensorDir === 'LEFT'
              ? 'isPathLeft()'
              : n.sensorDir === 'RIGHT'
              ? 'isPathRight()'
              : 'isPathForward()';
          const doBody = renderJs(n.doBranch || [], depth + 1);
          const elseBody = renderJs(n.elseBranch || [], depth + 1);
          return `${pad}if (${fn}) {\n${doBody}\n${pad}} else {\n${elseBody}\n${pad}}`;
        }
        return '';
      })
      .filter(Boolean)
      .join('\n');

  const renderPy = (nodes: GardenAstNode[], depth: number): string =>
    nodes
      .map((n) => {
        const pad = indent(depth);
        if (n.kind === 'move_forward') return `${pad}move_forward()`;
        if (n.kind === 'turn') return `${pad}${n.dir === 'LEFT' ? 'turn_left()' : 'turn_right()'}`;
        if (n.kind === 'repeat_times') {
          const body = renderPy(n.doBranch || [], depth + 1) || `${indent(depth + 1)}pass`;
          return `${pad}for _ in range(${n.times ?? 3}):\n${body}`;
        }
        if (n.kind === 'repeat_until') {
          const body = renderPy(n.doBranch || [], depth + 1) || `${indent(depth + 1)}pass`;
          return `${pad}while not at_sunflower():\n${body}`;
        }
        if (n.kind === 'if_path') {
          const fn =
            n.sensorDir === 'LEFT'
              ? 'is_path_left()'
              : n.sensorDir === 'RIGHT'
              ? 'is_path_right()'
              : 'is_path_forward()';
          const body = renderPy(n.doBranch || [], depth + 1) || `${indent(depth + 1)}pass`;
          return `${pad}if ${fn}:\n${body}`;
        }
        if (n.kind === 'if_else_path') {
          const fn =
            n.sensorDir === 'LEFT'
              ? 'is_path_left()'
              : n.sensorDir === 'RIGHT'
              ? 'is_path_right()'
              : 'is_path_forward()';
          const doBody = renderPy(n.doBranch || [], depth + 1) || `${indent(depth + 1)}pass`;
          const elseBody = renderPy(n.elseBranch || [], depth + 1) || `${indent(depth + 1)}pass`;
          return `${pad}if ${fn}:\n${doBody}\n${pad}else:\n${elseBody}`;
        }
        return '';
      })
      .filter(Boolean)
      .join('\n');

  if (ast.length === 0) {
    return lang === 'js'
      ? '// Snap blocks under "when run" to see live JavaScript code!'
      : '# Snap blocks under "when run" to see live Python code!';
  }
  return lang === 'js' ? renderJs(ast, 0) : renderPy(ast, 0);
}

// ── CURVES 1, 2 & 3 (Levels 1–15) ──────────────────────────────────────────
const GARDEN_LEVELS_PART1: GardenLevel[] = [
  // ── CURVE 1: SEQUENCING & SPATIAL THINKING (Levels 1–5) ──────────────────
  {
    id: 1,
    curveId: 1,
    title: 'Sunny Meadow Walk',
    stageLabel: 'Curve 1 · Sequencing',
    concept: 'Exact Step Order',
    specialLesson: 'Ordering exact step-by-step commands under "when run"',
    instruction: 'Snap 3 "move forward" blocks under "when run" to land right on top of the Golden Sunflower!',
    map: [
      [3, 0, 0, 4, 0, 0, 0, 3],
      [0, 0, 0, 0, 0, 3, 0, 0],
      [0, 3, 0, 0, 0, 0, 0, 4],
      [0, 0, 1, 1, 1, 1, 0, 0],
      [4, 0, 0, 3, 0, 0, 0, 0],
      [0, 0, 4, 0, 0, 4, 0, 3],
      [0, 3, 0, 0, 0, 0, 0, 0],
      [3, 0, 0, 4, 0, 0, 3, 0],
    ],
    start: { x: 2, y: 3, dir: 1 },
    goal: { x: 5, y: 3 },
    toolboxBlocks: ['gq_move_forward'],
    maxBlocks: 4,
    hints: [
      'Count how many steps it takes to land right on top of the Sunflower (3 steps).',
      'Drag 3 "move forward" blocks and snap them under the orange "when run" block.',
      'Solution: when run -> move forward -> move forward -> move forward.',
    ],
    referenceAst: [
      { blockId: 'r1', kind: 'move_forward' },
      { blockId: 'r2', kind: 'move_forward' },
      { blockId: 'r3', kind: 'move_forward' },
    ],
  },
  {
    id: 2,
    curveId: 1,
    title: 'Turn Around the Boulder',
    stageLabel: 'Curve 1 · Sequencing',
    concept: 'Left Turn ↺',
    specialLesson: 'Changing direction with a 90° left turn',
    instruction: 'Walk forward 2 tiles, turn left ↺, and walk 2 more tiles onto the Sunflower!',
    map: [
      [3, 0, 0, 0, 4, 0, 0, 3],
      [0, 0, 3, 0, 0, 0, 4, 0],
      [0, 0, 0, 0, 1, 0, 0, 0],
      [4, 0, 3, 0, 1, 0, 3, 0],
      [0, 0, 1, 1, 1, 0, 0, 4],
      [0, 4, 0, 0, 0, 0, 3, 0],
      [3, 0, 0, 4, 0, 0, 0, 0],
      [0, 0, 3, 0, 0, 4, 0, 3],
    ],
    start: { x: 2, y: 4, dir: 1 },
    goal: { x: 4, y: 2 },
    toolboxBlocks: ['gq_move_forward', 'gq_turn_left', 'gq_turn_right'],
    maxBlocks: 6,
    hints: [
      'First move forward 2 times to reach the corner.',
      'At the corner, snap a "turn left ↺" block, then move forward 2 more times.',
      'Solution: move forward ×2 -> turn left -> move forward ×2.',
    ],
    referenceAst: [
      { blockId: 'r1', kind: 'move_forward' },
      { blockId: 'r2', kind: 'move_forward' },
      { blockId: 'r3', kind: 'turn', dir: 'LEFT' },
      { blockId: 'r4', kind: 'move_forward' },
      { blockId: 'r5', kind: 'move_forward' },
    ],
  },
  {
    id: 3,
    curveId: 1,
    title: 'Hero Perspective Turn',
    stageLabel: 'Curve 1 · Sequencing',
    concept: 'Spatial Orientation',
    specialLesson: 'Thinking from your hero’s perspective when facing South',
    instruction: 'Your hero starts facing DOWN! Look carefully — which way is RIGHT from your hero’s point of view?',
    map: [
      [3, 0, 4, 0, 0, 3, 0, 3],
      [0, 0, 0, 0, 0, 1, 0, 4],
      [4, 0, 3, 0, 0, 1, 0, 0],
      [0, 0, 1, 1, 1, 1, 0, 3],
      [0, 4, 0, 3, 0, 0, 0, 0],
      [3, 0, 0, 0, 4, 0, 3, 0],
      [0, 3, 0, 0, 0, 0, 0, 4],
      [0, 0, 4, 0, 3, 0, 0, 3],
    ],
    start: { x: 5, y: 1, dir: 2 },
    goal: { x: 2, y: 3 },
    toolboxBlocks: ['gq_move_forward', 'gq_turn_left', 'gq_turn_right'],
    maxBlocks: 7,
    hints: [
      'Imagine standing in your hero’s shoes facing downward — turning RIGHT points to the left side of the screen!',
      'Move forward 2 times, turn RIGHT ↻, then move forward 3 times!',
      'Solution: move ×2 -> turn right -> move ×3.',
    ],
    referenceAst: [
      { blockId: 'r1', kind: 'move_forward' },
      { blockId: 'r2', kind: 'move_forward' },
      { blockId: 'r3', kind: 'turn', dir: 'RIGHT' },
      { blockId: 'r4', kind: 'move_forward' },
      { blockId: 'r5', kind: 'move_forward' },
      { blockId: 'r6', kind: 'move_forward' },
    ],
  },
  {
    id: 4,
    curveId: 1,
    title: 'Dodge the Chomper',
    stageLabel: 'Curve 1 · Sequencing',
    concept: 'Obstacle Detour',
    specialLesson: 'Planning a safe detour around a Chomper hazard',
    instruction: 'Watch out! A hungry purple Chomper blocks the straight lane — turn right around it!',
    map: [
      [3, 0, 4, 0, 0, 0, 3, 0],
      [0, 0, 0, 0, 3, 0, 0, 4],
      [0, 1, 1, 1, 2, 0, 0, 0],
      [4, 0, 0, 1, 0, 3, 0, 0],
      [0, 3, 0, 1, 1, 1, 0, 4],
      [0, 0, 4, 0, 0, 0, 0, 0],
      [3, 0, 0, 0, 4, 0, 3, 0],
      [0, 4, 0, 3, 0, 0, 0, 3],
    ],
    start: { x: 1, y: 2, dir: 1 },
    goal: { x: 5, y: 4 },
    toolboxBlocks: ['gq_move_forward', 'gq_turn_left', 'gq_turn_right'],
    maxBlocks: 9,
    hints: [
      'Move forward 2 times — stop right BEFORE the purple Chomper!',
      'Turn right, move down 2 steps, then turn left and move forward 2 steps.',
      'Solution: move ×2 -> turn right -> move ×2 -> turn left -> move ×2.',
    ],
    referenceAst: [
      { blockId: 'r1', kind: 'move_forward' },
      { blockId: 'r2', kind: 'move_forward' },
      { blockId: 'r3', kind: 'turn', dir: 'RIGHT' },
      { blockId: 'r4', kind: 'move_forward' },
      { blockId: 'r5', kind: 'move_forward' },
      { blockId: 'r6', kind: 'turn', dir: 'LEFT' },
      { blockId: 'r7', kind: 'move_forward' },
      { blockId: 'r8', kind: 'move_forward' },
    ],
  },
  {
    id: 5,
    curveId: 1,
    title: 'The U-Turn Garden',
    stageLabel: 'Curve 1 · Sequencing',
    concept: 'Multi-Turn Sequence',
    specialLesson: 'Completing a full 180° U-turn sequence around a barrier',
    instruction: 'Sequencing Mastery! Guide your hero in a full U-turn around the grumpy Squashes to the Sunflower.',
    map: [
      [3, 0, 4, 0, 0, 3, 0, 4],
      [0, 0, 0, 3, 0, 0, 0, 0],
      [4, 0, 1, 1, 1, 0, 3, 0],
      [0, 0, 4, 4, 1, 0, 0, 4],
      [0, 3, 1, 1, 1, 0, 3, 0],
      [0, 0, 0, 0, 0, 4, 0, 0],
      [3, 0, 4, 0, 3, 0, 0, 3],
      [0, 0, 0, 4, 0, 0, 3, 0],
    ],
    start: { x: 2, y: 2, dir: 1 },
    goal: { x: 2, y: 4 },
    toolboxBlocks: ['gq_move_forward', 'gq_turn_left', 'gq_turn_right'],
    maxBlocks: 9,
    hints: [
      'Walk East 2 steps, turn right, walk South 2 steps, turn right again, then walk West 2 steps!',
      'Notice two right turns in a row flip your direction by 180°!',
      'Solution: move ×2 -> turn right -> move ×2 -> turn right -> move ×2.',
    ],
    referenceAst: [
      { blockId: 'r1', kind: 'move_forward' },
      { blockId: 'r2', kind: 'move_forward' },
      { blockId: 'r3', kind: 'turn', dir: 'RIGHT' },
      { blockId: 'r4', kind: 'move_forward' },
      { blockId: 'r5', kind: 'move_forward' },
      { blockId: 'r6', kind: 'turn', dir: 'RIGHT' },
      { blockId: 'r7', kind: 'move_forward' },
      { blockId: 'r8', kind: 'move_forward' },
    ],
  },

  // ── CURVE 2: COUNTED LOOPS & PATTERNS (Levels 6–10) ──────────────────────
  {
    id: 6,
    curveId: 2,
    title: 'Garden Express',
    stageLabel: 'Curve 2 · Repeat Loops',
    concept: 'Repeat N Times',
    specialLesson: 'Compressing 5 identical blocks into ONE repeat loop (DRY)',
    instruction: 'Use the pink "repeat 5 times" loop with ONE "move forward" block to cross in just 3 blocks!',
    map: [
      [3, 0, 0, 4, 0, 0, 3, 0],
      [0, 4, 0, 0, 3, 0, 0, 4],
      [0, 0, 0, 0, 0, 0, 0, 0],
      [0, 1, 1, 1, 1, 1, 1, 0],
      [4, 0, 3, 0, 0, 4, 0, 0],
      [0, 0, 0, 4, 0, 0, 3, 0],
      [3, 0, 4, 0, 3, 0, 0, 4],
      [0, 0, 0, 0, 0, 4, 0, 3],
    ],
    start: { x: 1, y: 3, dir: 1 },
    goal: { x: 6, y: 3 },
    toolboxBlocks: ['gq_move_forward', 'gq_repeat_times'],
    maxBlocks: 3,
    hints: [
      'Instead of stacking 5 separate "move forward" blocks, wrap ONE inside a pink repeat loop!',
      'Set the pink "repeat [5] times" dropdown to 5, and snap "move forward" inside its mouth.',
      'Solution (3/3): repeat 5 times { move forward }.',
    ],
    referenceAst: [
      {
        blockId: 'r1',
        kind: 'repeat_times',
        times: 5,
        doBranch: [{ blockId: 'r2', kind: 'move_forward' }],
      },
    ],
  },
  {
    id: 7,
    curveId: 2,
    title: 'The Grand Corner',
    stageLabel: 'Curve 2 · Repeat Loops',
    concept: 'Chained Loops',
    specialLesson: 'Chaining two loops together with a corner turn',
    instruction: 'Combine two pink repeat loops with a right turn to reach the bottom-right Sunflower!',
    map: [
      [3, 0, 4, 0, 0, 0, 4, 3],
      [0, 1, 1, 1, 1, 1, 1, 0],
      [0, 0, 3, 0, 4, 0, 1, 0],
      [4, 0, 0, 0, 0, 0, 1, 3],
      [0, 3, 0, 4, 0, 0, 1, 0],
      [0, 0, 0, 0, 3, 0, 1, 4],
      [3, 0, 4, 0, 0, 0, 1, 0],
      [0, 0, 0, 3, 0, 0, 0, 3],
    ],
    start: { x: 1, y: 1, dir: 1 },
    goal: { x: 6, y: 6 },
    toolboxBlocks: ['gq_move_forward', 'gq_turn_left', 'gq_turn_right', 'gq_repeat_times'],
    maxBlocks: 6,
    hints: [
      'It is 5 steps East to the corner, then a right turn, then 5 steps South.',
      'Use two "repeat 5 times" loops with "turn right" in between!',
      'Solution (6/6): repeat 5 { move forward } -> turn right -> repeat 5 { move forward }.',
    ],
    referenceAst: [
      {
        blockId: 'r1',
        kind: 'repeat_times',
        times: 5,
        doBranch: [{ blockId: 'r2', kind: 'move_forward' }],
      },
      { blockId: 'r3', kind: 'turn', dir: 'RIGHT' },
      {
        blockId: 'r4',
        kind: 'repeat_times',
        times: 5,
        doBranch: [{ blockId: 'r5', kind: 'move_forward' }],
      },
    ],
  },
  {
    id: 8,
    curveId: 2,
    title: 'Nested Loop Perimeter',
    stageLabel: 'Curve 2 · Repeat Loops',
    concept: 'Nested Loops',
    specialLesson: 'Placing a loop INSIDE another loop to trace 3 equal sides',
    instruction: 'Cool trick! Each of the 3 sides is 4 steps long — put a "repeat 4" loop INSIDE a "repeat 3" loop!',
    map: [
      [3, 0, 4, 0, 0, 4, 0, 3],
      [0, 1, 1, 1, 1, 1, 0, 4],
      [4, 0, 3, 0, 4, 1, 0, 0],
      [0, 0, 0, 3, 0, 1, 0, 3],
      [0, 3, 0, 0, 0, 1, 0, 0],
      [0, 1, 1, 1, 1, 1, 0, 4],
      [3, 0, 4, 0, 3, 0, 0, 0],
      [0, 0, 0, 4, 0, 0, 3, 0],
    ],
    start: { x: 1, y: 1, dir: 1 },
    goal: { x: 1, y: 5 },
    toolboxBlocks: ['gq_move_forward', 'gq_turn_left', 'gq_turn_right', 'gq_repeat_times'],
    maxBlocks: 5,
    hints: [
      'Each side is 4 steps forward followed by a right turn — and you do that 3 times!',
      'Put "repeat 4 times { move forward }" AND "turn right" inside an outer "repeat 3 times" loop!',
      'Solution (5/5): repeat 3 { repeat 4 { move forward }; turn right }.',
    ],
    referenceAst: [
      {
        blockId: 'r1',
        kind: 'repeat_times',
        times: 3,
        doBranch: [
          {
            blockId: 'r2',
            kind: 'repeat_times',
            times: 4,
            doBranch: [{ blockId: 'r3', kind: 'move_forward' }],
          },
          { blockId: 'r4', kind: 'turn', dir: 'RIGHT' },
        ],
      },
    ],
  },
  {
    id: 9,
    curveId: 2,
    title: 'Garden Staircase',
    stageLabel: 'Curve 2 · Repeat Loops',
    concept: 'Pattern Loop',
    specialLesson: 'Discovering a 4-block repeating stair unit',
    instruction: 'Spot the repeating stair pattern! Put 4 blocks inside ONE "repeat 3 times" loop.',
    map: [
      [3, 0, 0, 4, 0, 0, 3, 0],
      [0, 1, 1, 0, 3, 0, 0, 4],
      [4, 0, 1, 1, 0, 4, 0, 0],
      [0, 3, 0, 1, 1, 0, 3, 0],
      [0, 0, 4, 0, 1, 0, 0, 4],
      [3, 0, 0, 3, 0, 0, 4, 0],
      [0, 4, 0, 0, 4, 0, 0, 3],
      [0, 0, 3, 0, 0, 3, 0, 0],
    ],
    start: { x: 1, y: 1, dir: 1 },
    goal: { x: 4, y: 4 },
    toolboxBlocks: ['gq_move_forward', 'gq_turn_left', 'gq_turn_right', 'gq_repeat_times'],
    maxBlocks: 6,
    hints: [
      'Each stair step does the exact same 4 actions: move forward, turn right, move forward, turn left!',
      'Put those 4 blocks inside a "repeat 3 times" loop.',
      'Solution (6/6): repeat 3 times { move forward -> turn right -> move forward -> turn left }.',
    ],
    referenceAst: [
      {
        blockId: 'r1',
        kind: 'repeat_times',
        times: 3,
        doBranch: [
          { blockId: 'r2', kind: 'move_forward' },
          { blockId: 'r3', kind: 'turn', dir: 'RIGHT' },
          { blockId: 'r4', kind: 'move_forward' },
          { blockId: 'r5', kind: 'turn', dir: 'LEFT' },
        ],
      },
    ],
  },
  {
    id: 10,
    curveId: 2,
    title: 'Wide-Step Ladder',
    stageLabel: 'Curve 2 · Repeat Loops',
    concept: 'Compound Pattern',
    specialLesson: 'Scaling a repeating loop unit to 2-wide × 1-up steps',
    instruction: 'Each garden ledge goes 2 steps forward and 1 step UP! Repeat that unit 3 times to reach the top!',
    map: [
      [3, 0, 4, 0, 0, 3, 0, 3],
      [0, 0, 0, 4, 0, 0, 0, 4],
      [4, 0, 3, 0, 0, 0, 0, 1],
      [0, 0, 0, 0, 0, 1, 1, 1],
      [0, 3, 0, 1, 1, 1, 0, 3],
      [0, 1, 1, 1, 0, 4, 0, 0],
      [3, 0, 4, 0, 3, 0, 0, 4],
      [0, 0, 0, 0, 0, 4, 0, 3],
    ],
    start: { x: 1, y: 5, dir: 1 },
    goal: { x: 7, y: 2 },
    toolboxBlocks: ['gq_move_forward', 'gq_turn_left', 'gq_turn_right', 'gq_repeat_times'],
    maxBlocks: 7,
    hints: [
      'One ladder step is: move forward, move forward, turn left, move forward, turn right!',
      'Wrap those 5 blocks inside a "repeat 3 times" loop.',
      'Solution (7/7): repeat 3 { move -> move -> turn left -> move -> turn right }.',
    ],
    referenceAst: [
      {
        blockId: 'r1',
        kind: 'repeat_times',
        times: 3,
        doBranch: [
          { blockId: 'r2', kind: 'move_forward' },
          { blockId: 'r3', kind: 'move_forward' },
          { blockId: 'r4', kind: 'turn', dir: 'LEFT' },
          { blockId: 'r5', kind: 'move_forward' },
          { blockId: 'r6', kind: 'turn', dir: 'RIGHT' },
        ],
      },
    ],
  },

  // ── CURVE 3: CONDITIONAL LOOPS — REPEAT UNTIL (Levels 11–15) ─────────────
  {
    id: 11,
    curveId: 3,
    title: 'Repeat Until Sunflower',
    stageLabel: 'Curve 3 · While Loops',
    concept: 'While Loop',
    specialLesson: 'Looping until a goal condition becomes true (no counting!)',
    instruction: 'Meet the pink "repeat until 🌻" block! It walks automatically and stops the moment you land on the Sunflower.',
    map: [
      [3, 0, 4, 0, 0, 3, 0, 4],
      [0, 0, 0, 3, 0, 0, 0, 0],
      [4, 0, 0, 0, 0, 4, 0, 3],
      [0, 1, 1, 1, 1, 1, 1, 1],
      [0, 3, 0, 4, 0, 0, 3, 0],
      [3, 0, 0, 0, 3, 0, 0, 4],
      [0, 4, 0, 0, 0, 4, 0, 0],
      [0, 0, 3, 0, 0, 0, 3, 0],
    ],
    start: { x: 1, y: 3, dir: 1 },
    goal: { x: 7, y: 3 },
    toolboxBlocks: ['gq_move_forward', 'gq_repeat_until'],
    maxBlocks: 3,
    hints: [
      'You do not even need to count the tiles with "repeat until 🌻"!',
      'Snap "repeat until 🌻" under "when run", then put "move forward" inside.',
      'Solution (3/3): repeat until 🌻 { move forward }.',
    ],
    referenceAst: [
      {
        blockId: 'r1',
        kind: 'repeat_until',
        doBranch: [{ blockId: 'r2', kind: 'move_forward' }],
      },
    ],
  },
  {
    id: 12,
    curveId: 3,
    title: 'Endless Zig-Zag',
    stageLabel: 'Curve 3 · While Loops',
    concept: 'Open-Ended Zig-Zag',
    specialLesson: 'Climbing an unknown number of zig-zag stairs with while-loops',
    instruction: 'Climb this tall zig-zag garden using "repeat until 🌻" in just 6 blocks!',
    map: [
      [3, 0, 0, 4, 0, 0, 1, 0],
      [0, 4, 0, 0, 3, 1, 1, 0],
      [0, 0, 3, 0, 1, 1, 0, 4],
      [4, 0, 0, 1, 1, 0, 3, 0],
      [0, 3, 1, 1, 0, 4, 0, 0],
      [0, 1, 1, 0, 3, 0, 0, 3],
      [3, 0, 0, 4, 0, 0, 4, 0],
      [0, 0, 3, 0, 0, 3, 0, 0],
    ],
    start: { x: 1, y: 5, dir: 1 },
    goal: { x: 6, y: 0 },
    toolboxBlocks: ['gq_move_forward', 'gq_turn_left', 'gq_turn_right', 'gq_repeat_until'],
    maxBlocks: 6,
    hints: [
      'Each stair goes: move forward, turn left, move forward, turn right!',
      'Wrap those 4 blocks inside "repeat until 🌻".',
      'Solution (6/6): repeat until 🌻 { move forward -> turn left -> move forward -> turn right }.',
    ],
    referenceAst: [
      {
        blockId: 'r1',
        kind: 'repeat_until',
        doBranch: [
          { blockId: 'r2', kind: 'move_forward' },
          { blockId: 'r3', kind: 'turn', dir: 'LEFT' },
          { blockId: 'r4', kind: 'move_forward' },
          { blockId: 'r5', kind: 'turn', dir: 'RIGHT' },
        ],
      },
    ],
  },
  {
    id: 13,
    curveId: 3,
    title: 'Chomper Canyon Dash',
    stageLabel: 'Curve 3 · While Loops',
    concept: 'Goal-Stop Safety',
    specialLesson: 'How "repeat until 🌻" stops right on the Sunflower before a trap',
    instruction: 'A Chomper waits right BEHIND the Sunflower! Use "repeat until 🌻" so you stop safely ON the Sunflower!',
    map: [
      [3, 0, 4, 0, 0, 3, 0, 4],
      [0, 3, 0, 2, 0, 2, 0, 0],
      [0, 1, 1, 1, 1, 1, 1, 2],
      [4, 0, 2, 0, 2, 0, 3, 0],
      [0, 3, 0, 4, 0, 0, 0, 4],
      [0, 0, 4, 0, 3, 0, 4, 0],
      [3, 0, 0, 0, 0, 3, 0, 0],
      [0, 4, 0, 3, 0, 0, 0, 3],
    ],
    start: { x: 1, y: 2, dir: 1 },
    goal: { x: 6, y: 2 },
    toolboxBlocks: ['gq_move_forward', 'gq_repeat_until'],
    maxBlocks: 3,
    hints: [
      'Notice the Chomper sitting at the very end behind the Sunflower!',
      'With "repeat until 🌻", the loop automatically stops the moment you land on the Sunflower!',
      'Solution (3/3): repeat until 🌻 { move forward }.',
    ],
    referenceAst: [
      {
        blockId: 'r1',
        kind: 'repeat_until',
        doBranch: [{ blockId: 'r2', kind: 'move_forward' }],
      },
    ],
  },
  {
    id: 14,
    curveId: 3,
    title: 'Descending Steps',
    stageLabel: 'Curve 3 · While Loops',
    concept: 'Downward Pattern',
    specialLesson: 'Mirroring a zig-zag loop downward using right-then-left turns',
    instruction: 'Walk down the 5-step garden slope until you reach the Sunflower at the bottom-right!',
    map: [
      [3, 0, 4, 0, 0, 3, 0, 3],
      [0, 1, 1, 0, 4, 0, 0, 4],
      [4, 0, 1, 1, 0, 3, 0, 0],
      [0, 3, 0, 1, 1, 0, 4, 0],
      [0, 0, 4, 0, 1, 1, 0, 3],
      [3, 0, 0, 3, 0, 1, 1, 0],
      [0, 4, 0, 0, 4, 0, 1, 0],
      [0, 0, 3, 0, 0, 3, 0, 3],
    ],
    start: { x: 1, y: 1, dir: 1 },
    goal: { x: 6, y: 6 },
    toolboxBlocks: ['gq_move_forward', 'gq_turn_left', 'gq_turn_right', 'gq_repeat_until'],
    maxBlocks: 6,
    hints: [
      'Each downward stair goes: move forward, turn right, move forward, turn left!',
      'Wrap those 4 blocks inside "repeat until 🌻".',
      'Solution (6/6): repeat until 🌻 { move forward -> turn right -> move forward -> turn left }.',
    ],
    referenceAst: [
      {
        blockId: 'r1',
        kind: 'repeat_until',
        doBranch: [
          { blockId: 'r2', kind: 'move_forward' },
          { blockId: 'r3', kind: 'turn', dir: 'RIGHT' },
          { blockId: 'r4', kind: 'move_forward' },
          { blockId: 'r5', kind: 'turn', dir: 'LEFT' },
        ],
      },
    ],
  },
  {
    id: 15,
    curveId: 3,
    title: 'Twin-Stride Bridge',
    stageLabel: 'Curve 3 · While Loops',
    concept: 'Compound While Loop',
    specialLesson: 'Stopping mid-iteration cleanly on a 2-down × 1-right bridge',
    instruction: 'Facing South: walk 2 steps forward, turn left, 1 step forward, turn right — repeat until the Sunflower!',
    map: [
      [3, 1, 0, 4, 0, 3, 0, 3],
      [0, 1, 0, 0, 3, 0, 0, 4],
      [4, 1, 1, 0, 0, 4, 0, 0],
      [0, 3, 1, 0, 0, 0, 3, 0],
      [0, 0, 1, 1, 0, 0, 0, 4],
      [3, 0, 4, 1, 0, 3, 0, 0],
      [0, 4, 0, 1, 1, 0, 0, 3],
      [0, 0, 3, 0, 0, 4, 0, 0],
    ],
    start: { x: 1, y: 0, dir: 2 },
    goal: { x: 4, y: 6 },
    toolboxBlocks: ['gq_move_forward', 'gq_turn_left', 'gq_turn_right', 'gq_repeat_until'],
    maxBlocks: 7,
    hints: [
      'Notice the hero starts facing DOWN (South): 2 steps forward, turn left (East), 1 step forward, turn right (South)!',
      'Put those 5 blocks inside "repeat until 🌻" — it stops right when you land on the Sunflower!',
      'Solution (7/7): repeat until 🌻 { move -> move -> turn left -> move -> turn right }.',
    ],
    referenceAst: [
      {
        blockId: 'r1',
        kind: 'repeat_until',
        doBranch: [
          { blockId: 'r2', kind: 'move_forward' },
          { blockId: 'r3', kind: 'move_forward' },
          { blockId: 'r4', kind: 'turn', dir: 'LEFT' },
          { blockId: 'r5', kind: 'move_forward' },
          { blockId: 'r6', kind: 'turn', dir: 'RIGHT' },
        ],
      },
    ],
  },
];

export const GARDEN_LEVELS: GardenLevel[] = [
  ...GARDEN_LEVELS_PART1,
  ...GARDEN_LEVELS_PART2,
];
