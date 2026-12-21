export interface LearningCurve {
  id: number;
  title: string;
  shortTitle: string;
  icon: string;
  levelStart: number;
  levelEnd: number;
  accentBg: string;
  accentBorder: string;
  accentText: string;
  kidAnalogy: string;
  explanation: string;
  blockPreview: { label: string; color: string; indent?: number }[];
  realCodeSample: string;
  objectives: string[];
  expectedOutcomes: string[];
}

export const LEARNING_CURVES: LearningCurve[] = [
  {
    id: 1,
    title: 'Sequencing & Spatial Thinking',
    shortTitle: 'Curve 1 · Sequencing',
    icon: '🧭',
    levelStart: 1,
    levelEnd: 5,
    accentBg: 'bg-teal-500/15',
    accentBorder: 'border-teal-400/40',
    accentText: 'text-teal-300',
    kidAnalogy:
      'Just like following a pancake recipe step by step — if you flip the pancake before pouring the batter, it makes a mess!',
    explanation:
      'Computers are super fast, but they only do EXACTLY what you tell them in the exact order you snap your blocks. Putting commands in the right order is called Sequencing!',
    blockPreview: [
      { label: 'when run', color: '#f5a623', indent: 0 },
      { label: 'move forward', color: '#00b0bd', indent: 0 },
      { label: 'turn left ↺', color: '#00b0bd', indent: 0 },
      { label: 'move forward', color: '#00b0bd', indent: 0 },
    ],
    realCodeSample: `moveForward();\nturnLeft();\nmoveForward();`,
    objectives: [
      'Snap action blocks in exact step-by-step order under "when run".',
      'Think from your character’s point of view to choose Left ↺ vs Right ↻.',
      'Navigate around boulders and steer safely past hungry Chomper traps.',
    ],
    expectedOutcomes: [
      'Understand that programs execute sequentially from top to bottom.',
      'Translate a visual path on a grid into accurate step-by-step instructions.',
      'Spot and fix wrong-order bugs by stepping through commands one by one.',
    ],
  },
  {
    id: 2,
    title: 'Counted Loops & Pattern Recognition',
    shortTitle: 'Curve 2 · Repeat Loops',
    icon: '🔁',
    levelStart: 6,
    levelEnd: 10,
    accentBg: 'bg-pink-500/15',
    accentBorder: 'border-pink-400/40',
    accentText: 'text-pink-300',
    kidAnalogy:
      'Instead of saying "jump, jump, jump, jump, jump", a smart coder simply says "jump 5 times!"',
    explanation:
      'Great programmers are playfully lazy — they never write the same block over and over! A Counted Loop ("repeat N times") repeats whatever blocks you place inside its pink mouth, turning long clumsy code into short, neat patterns.',
    blockPreview: [
      { label: 'when run', color: '#f5a623', indent: 0 },
      { label: 'repeat 4 times  do', color: '#ea4c89', indent: 0 },
      { label: 'move forward', color: '#00b0bd', indent: 1 },
      { label: 'turn right ↻', color: '#00b0bd', indent: 1 },
    ],
    realCodeSample: `for (let i = 0; i < 4; i++) {\n  moveForward();\n  turnRight();\n}`,
    objectives: [
      'Spot repeating patterns inside straight lanes, corners, and staircases.',
      'Compress repetitive blocks using the pink "repeat [N] times" block.',
      'Combine multiple blocks inside a single loop body to build complex shapes.',
    ],
    expectedOutcomes: [
      'Apply the DRY ("Don’t Repeat Yourself") principle to write shorter, cleaner code.',
      'Decompose staircase and square paths into a single repeating unit.',
      'Connect visual repeat blocks to real JavaScript/Python "for" loops.',
    ],
  },
  {
    id: 3,
    title: 'Conditional Loops (Repeat Until)',
    shortTitle: 'Curve 3 · While Loops',
    icon: '🔄',
    levelStart: 11,
    levelEnd: 15,
    accentBg: 'bg-fuchsia-500/15',
    accentBorder: 'border-fuchsia-400/40',
    accentText: 'text-fuchsia-300',
    kidAnalogy:
      'When walking to your front door, you don’t count 17 exact footsteps — you simply keep walking UNTIL you reach the door!',
    explanation:
      'What if you don’t know how far away the Sunflower is? The "repeat until 🌻" loop checks a goal condition before every step and automatically stops the instant your hero lands on top of the Sunflower!',
    blockPreview: [
      { label: 'when run', color: '#f5a623', indent: 0 },
      { label: 'repeat until 🌻  do', color: '#ea4c89', indent: 0 },
      { label: 'move forward', color: '#00b0bd', indent: 1 },
    ],
    realCodeSample: `while (!atSunflower()) {\n  moveForward();\n}`,
    objectives: [
      'Replace fixed step counts with goal-driven "repeat until 🌻" loops.',
      'Solve zig-zags and multi-step staircases of any length with one compact loop.',
      'Understand loop termination — why loops need movement to avoid running forever.',
    ],
    expectedOutcomes: [
      'Write flexible programs that work regardless of path length.',
      'Explain the difference between a counted "for" loop and a conditional "while" loop.',
      'Recognize and prevent infinite loops when writing repetitive code.',
    ],
  },
  {
    id: 4,
    title: 'Smart Sensors & Conditionals (If)',
    shortTitle: 'Curve 4 · Smart Sensors',
    icon: '📡',
    levelStart: 16,
    levelEnd: 20,
    accentBg: 'bg-sky-500/15',
    accentBorder: 'border-sky-400/40',
    accentText: 'text-sky-300',
    kidAnalogy:
      'Like an automatic sliding door at a mall: IF it senses someone standing ahead, it opens!',
    explanation:
      'Real robots use sensors to look around before deciding what to do! The blue "if path [ahead / left / right]" block lets your hero inspect neighboring tiles and ONLY turn when an actual path opens up.',
    blockPreview: [
      { label: 'repeat until 🌻  do', color: '#ea4c89', indent: 0 },
      { label: 'move forward', color: '#00b0bd', indent: 1 },
      { label: 'if path to the left  do', color: '#1d9bf0', indent: 1 },
      { label: 'turn left ↺', color: '#00b0bd', indent: 2 },
    ],
    realCodeSample: `while (!atSunflower()) {\n  moveForward();\n  if (isPathLeft()) {\n    turnLeft();\n  }\n}`,
    objectives: [
      'Use "if path to the left" and "if path to the right" sensors inside a loop.',
      'Combine two independent sensors so one program handles both left and right bends.',
      'Predict how sensor checks evaluate to True or False at every single tile.',
    ],
    expectedOutcomes: [
      'Build reactive programs that adapt automatically to changing maze layouts.',
      'Master Boolean True/False decision-making with "if" statements.',
      'Design reusable sensor rules that solve entire spirals in just 5–7 blocks.',
    ],
  },
  {
    id: 5,
    title: 'Branching Decisions (If / Else)',
    shortTitle: 'Curve 5 · If / Else',
    icon: '🔀',
    levelStart: 21,
    levelEnd: 25,
    accentBg: 'bg-indigo-500/15',
    accentBorder: 'border-indigo-400/40',
    accentText: 'text-indigo-300',
    kidAnalogy:
      'IF it is raining outside, take an umbrella — ELSE, wear your sunglasses! One of the two ALWAYS happens.',
    explanation:
      'Sometimes a simple "if" isn’t enough — you want a Plan A AND a Plan B! The blue "if path / do / else" block guarantees your hero either moves forward along an open lane (skipping Chomper side-traps!) OR safely turns when a wall blocks the way.',
    blockPreview: [
      { label: 'repeat until 🌻  do', color: '#ea4c89', indent: 0 },
      { label: 'if path ahead  do', color: '#1d9bf0', indent: 1 },
      { label: 'move forward', color: '#00b0bd', indent: 2 },
      { label: 'else', color: '#1d9bf0', indent: 1 },
      { label: 'turn right ↻', color: '#00b0bd', indent: 2 },
    ],
    realCodeSample: `while (!atSunflower()) {\n  if (isPathForward()) {\n    moveForward();\n  } else {\n    turnRight();\n  }\n}`,
    objectives: [
      'Use the two-branch "if / else" block to choose between moving and turning.',
      'Outsmart Chomper dead-ends by prioritizing straight open paths first.',
      'Solve multi-corridor traps and spirals in an ultra-clean 5-block solution.',
    ],
    expectedOutcomes: [
      'Construct mutually exclusive Plan A / Plan B branches using if/else logic.',
      'Reason about edge cases like false-turn traps and dead-end hazards.',
      'Optimize code to hit par block budgets using clean conditional branching.',
    ],
  },
  {
    id: 6,
    title: 'Master Algorithms & Nested Logic',
    shortTitle: 'Curve 6 · Algorithms',
    icon: '🧠',
    levelStart: 26,
    levelEnd: 30,
    accentBg: 'bg-amber-500/15',
    accentBorder: 'border-amber-400/40',
    accentText: 'text-amber-300',
    kidAnalogy:
      'Like a GPS navigator inside a self-driving car: one smart set of rules can find the destination on ANY map!',
    explanation:
      'An Algorithm is a master strategy that solves an entire family of puzzles — not just one! By nesting an "if / else" INSIDE another "else", your hero can move forward when clear, check left when blocked, and automatically turn right otherwise — conquering any twisting labyrinth!',
    blockPreview: [
      { label: 'repeat until 🌻  do', color: '#ea4c89', indent: 0 },
      { label: 'if path ahead  do', color: '#1d9bf0', indent: 1 },
      { label: 'move forward', color: '#00b0bd', indent: 2 },
      { label: 'else  →  if path left { turn left } else { turn right }', color: '#1d9bf0', indent: 1 },
    ],
    realCodeSample: `while (!atSunflower()) {\n  if (isPathForward()) {\n    moveForward();\n  } else if (isPathLeft()) {\n    turnLeft();\n  } else {\n    turnRight();\n  }\n}`,
    objectives: [
      'Nest one "if / else" block cleanly inside another "else" branch.',
      'Design a general-purpose autonomous maze-solving algorithm.',
      'Test a single compact 7-block algorithm across complex Chomper labyrinths.',
    ],
    expectedOutcomes: [
      'Understand what an Algorithm is and why general solutions beat hardcoding.',
      'Build multi-level nested decision trees (if / else-if / else).',
      'Think like a real software engineer ready to graduate from Blocks to Python & JS!',
    ],
  },
];

export function getCurveForLevel(levelId: number): LearningCurve {
  return (
    LEARNING_CURVES.find((c) => levelId >= c.levelStart && levelId <= c.levelEnd) ||
    LEARNING_CURVES[0]
  );
}
