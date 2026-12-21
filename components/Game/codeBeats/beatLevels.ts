import { BeatConcept, BeatGrid, runBeatCode } from './beatEngine';

export interface BeatLevelDef {
  id: number;
  title: string;
  concept: BeatConcept;
  conceptLabel: string;
  mission: string;
  checkTempo?: boolean;
  starterCode: string;
  allowedTokens: string[];
  parStatements: number;
  hints: [string, string, string];
  referenceSolution: string;
  targetGrid: BeatGrid;
}

interface RawBeatLevel extends Omit<BeatLevelDef, 'targetGrid'> {}

const RAW_BEAT_LEVELS: RawBeatLevel[] = [
  {
    id: 1,
    title: 'First Heartbeat',
    concept: 'objects',
    conceptLabel: 'Objects',
    mission: 'Place two punchy kick drum hits on steps 0 and 4 using drums.kick().',
    starterCode: '# Place a kick on step 0 and step 4!\ndrums.kick(0)\n',
    allowedTokens: ['drums.kick(0)', 'drums.kick(4)'],
    parStatements: 2,
    hints: [
      'Click "Preview Target" to hear the heartbeat on steps 0 and 4.',
      'Add drums.kick(4) on line 2.',
      'Worked code:\ndrums.kick(0)\ndrums.kick(4)',
    ],
    referenceSolution: 'drums.kick(0)\ndrums.kick(4)',
  },
  {
    id: 2,
    title: 'Classic Backbeat',
    concept: 'objects',
    conceptLabel: 'Objects',
    mission: 'Build a classic pop/hip-hop groove: kick on 0 & 4, snare on 2 & 6!',
    starterCode: 'drums.kick(0)\ndrums.kick(4)\n# Add snare hits on steps 2 and 6!\n',
    allowedTokens: ['drums.kick(0)', 'drums.kick(4)', 'drums.snare(2)', 'drums.snare(6)'],
    parStatements: 4,
    hints: [
      'Look at the glowing target circles in the Snare row on steps 2 and 6.',
      'Add drums.snare(2) and drums.snare(6).',
      'Worked code:\ndrums.kick(0)\ndrums.kick(4)\ndrums.snare(2)\ndrums.snare(6)',
    ],
    referenceSolution: 'drums.kick(0)\ndrums.kick(4)\ndrums.snare(2)\ndrums.snare(6)',
  },
  {
    id: 3,
    title: 'Hi-Hat Loop',
    concept: 'loops',
    conceptLabel: 'Loops',
    mission: 'Instead of writing 8 lines, use a single for-loop to trigger drums.hihat(i) on every step 0–7!',
    starterCode: '# Fill all 8 steps with a 2-line loop!\nfor i in range(8):\n  \n',
    allowedTokens: ['for i in range(8):\n  ', 'drums.hihat(i)'],
    parStatements: 2,
    hints: [
      'range(8) counts i from 0 up to 7 — matching all 8 sequencer steps!',
      'Indent drums.hihat(i) inside for i in range(8):.',
      'Worked code:\nfor i in range(8):\n  drums.hihat(i)',
    ],
    referenceSolution: 'for i in range(8):\n  drums.hihat(i)',
  },
  {
    id: 4,
    title: 'Even & Odd Bounce',
    concept: 'comparisons',
    conceptLabel: 'Modulo & If',
    mission: 'Loop 0–7: play drums.kick(i) on even steps (i % 2 == 0), and drums.shaker(i) on odd steps (else)!',
    starterCode: 'for i in range(8):\n  if i % 2 == 0:\n    drums.kick(i)\n  else:\n    \n',
    allowedTokens: ['if i % 2 == 0:\n    ', 'else:\n    ', 'drums.kick(i)', 'drums.shaker(i)'],
    parStatements: 5,
    hints: [
      'i % 2 == 0 is True for steps 0, 2, 4, 6 and False for steps 1, 3, 5, 7!',
      'Put drums.shaker(i) indented under else:.',
      'Worked code:\nfor i in range(8):\n  if i % 2 == 0:\n    drums.kick(i)\n  else:\n    drums.shaker(i)',
    ],
    referenceSolution:
      'for i in range(8):\n  if i % 2 == 0:\n    drums.kick(i)\n  else:\n    drums.shaker(i)',
  },
  {
    id: 5,
    title: 'Afrobeats Shaker Array',
    concept: 'arrays',
    conceptLabel: 'Arrays & Indexing',
    mission: 'Read the 8-step Afrobeats pattern array [1, 0, 1, 1, 0, 1, 0, 1] with a loop and trigger drums.shaker(i) whenever pattern[i] == 1!',
    starterCode: 'pattern = [1, 0, 1, 1, 0, 1, 0, 1]\nfor i in range(8):\n  \n',
    allowedTokens: ['if pattern[i] == 1:\n    ', 'drums.shaker(i)'],
    parStatements: 4,
    hints: [
      '1 means "hit the shaker", 0 means "rest"!',
      'Inside the loop, write if pattern[i] == 1: followed by drums.shaker(i).',
      'Worked code:\npattern = [1, 0, 1, 1, 0, 1, 0, 1]\nfor i in range(8):\n  if pattern[i] == 1:\n    drums.shaker(i)',
    ],
    referenceSolution:
      'pattern = [1, 0, 1, 1, 0, 1, 0, 1]\nfor i in range(8):\n  if pattern[i] == 1:\n    drums.shaker(i)',
  },
  {
    id: 6,
    title: 'Talking Drum Syncopation',
    concept: 'arrays',
    conceptLabel: 'For-In Lists',
    mission: 'Loop directly over step lists: kick on [0, 3, 6] and conga on [2, 5, 7]!',
    starterCode: 'for s in [0, 3, 6]:\n  drums.kick(s)\n# Now loop over [2, 5, 7] for drums.conga(s)!\n',
    allowedTokens: ['for s in [2, 5, 7]:\n  ', 'drums.conga(s)'],
    parStatements: 4,
    hints: [
      'A list of step numbers like [2, 5, 7] makes syncopated rhythms super readable.',
      'Add for s in [2, 5, 7]: with drums.conga(s) indented underneath.',
      'Worked code:\nfor s in [0, 3, 6]:\n  drums.kick(s)\nfor s in [2, 5, 7]:\n  drums.conga(s)',
    ],
    referenceSolution: 'for s in [0, 3, 6]:\n  drums.kick(s)\nfor s in [2, 5, 7]:\n  drums.conga(s)',
  },
  {
    id: 7,
    title: 'Speed It Up (Tempo Variable)',
    concept: 'variables',
    conceptLabel: 'Variables',
    mission: 'Store speed = 124, call tempo(speed), and drop kick on [0, 4] + hihat on every step!',
    checkTempo: true,
    starterCode: 'speed = 124\ntempo(speed)\n',
    allowedTokens: [
      'for s in [0, 4]:\n  ',
      'drums.kick(s)',
      'for i in range(8):\n  ',
      'drums.hihat(i)',
    ],
    parStatements: 6,
    hints: [
      'tempo(speed) speeds the sequencer up to 124 BPM!',
      'Loop [0, 4] for drums.kick(s) and range(8) for drums.hihat(i).',
      'Worked code:\nspeed = 124\ntempo(speed)\nfor s in [0, 4]:\n  drums.kick(s)\nfor i in range(8):\n  drums.hihat(i)',
    ],
    referenceSolution:
      'speed = 124\ntempo(speed)\nfor s in [0, 4]:\n  drums.kick(s)\nfor i in range(8):\n  drums.hihat(i)',
  },
  {
    id: 8,
    title: 'Chorus Function',
    concept: 'functions',
    conceptLabel: 'Functions',
    mission: 'Package the groove inside def drop_beat(): (kick 0,4 · snare 2,6 · conga 3,7) and call drop_beat()!',
    starterCode: 'def drop_beat():\n  for s in [0, 4]:\n    drums.kick(s)\n  for s in [2, 6]:\n    drums.snare(s)\n  for s in [3, 7]:\n    drums.conga(s)\n\n# Call your chorus function!\n',
    allowedTokens: ['drop_beat()'],
    parStatements: 8,
    hints: [
      'A function only plays when you call it!',
      'Add drop_beat() on the bottom line (not indented).',
      'Add at bottom:\ndrop_beat()',
    ],
    referenceSolution:
      'def drop_beat():\n  for s in [0, 4]:\n    drums.kick(s)\n  for s in [2, 6]:\n    drums.snare(s)\n  for s in [3, 7]:\n    drums.conga(s)\ndrop_beat()',
  },
  {
    id: 9,
    title: 'Kalimba Melody Array',
    concept: 'arrays',
    conceptLabel: 'Note Arrays',
    mission: 'Loop i from 0 to 3 and play notes[i] on step i * 2 using synth.play(notes[i], i * 2)!',
    starterCode: 'notes = ["C4", "E4", "G4", "A4"]\nfor i in range(4):\n  \n',
    allowedTokens: ['synth.play(notes[i], i * 2)'],
    parStatements: 3,
    hints: [
      'When i = 0, 1, 2, 3, i * 2 lands cleanly on steps 0, 2, 4, and 6!',
      'Indent synth.play(notes[i], i * 2) inside the loop.',
      'Worked code:\nnotes = ["C4", "E4", "G4", "A4"]\nfor i in range(4):\n  synth.play(notes[i], i * 2)',
    ],
    referenceSolution: 'notes = ["C4", "E4", "G4", "A4"]\nfor i in range(4):\n  synth.play(notes[i], i * 2)',
  },
  {
    id: 10,
    title: 'Lagos Producer Boss',
    concept: 'functions',
    conceptLabel: 'Full Beat Stack',
    mission: 'Build a complete 4-layer Afrobeats track at 116 BPM inside def afrobeat(): — kick [0,3,6], snare [4], shaker on all 8, and kalimba melody ["C4","G4","A4","E4"]!',
    checkTempo: true,
    starterCode: 'tempo(116)\nnotes = ["C4", "G4", "A4", "E4"]\n\ndef afrobeat():\n  for s in [0, 3, 6]:\n    drums.kick(s)\n  drums.snare(4)\n  for i in range(8):\n    drums.shaker(i)\n  for i in range(4):\n    synth.play(notes[i], i * 2)\n\n# Drop the beat!\n',
    allowedTokens: ['afrobeat()'],
    parStatements: 11,
    hints: [
      'Everything is wired inside def afrobeat(): — call afrobeat() at the bottom to launch the track!',
      'Type afrobeat() with no indentation on the last line.',
      'Add at bottom:\nafrobeat()',
    ],
    referenceSolution:
      'tempo(116)\nnotes = ["C4", "G4", "A4", "E4"]\ndef afrobeat():\n  for s in [0, 3, 6]:\n    drums.kick(s)\n  drums.snare(4)\n  for i in range(8):\n    drums.shaker(i)\n  for i in range(4):\n    synth.play(notes[i], i * 2)\nafrobeat()',
  },
];

export const BEAT_LEVELS: BeatLevelDef[] = RAW_BEAT_LEVELS.map((raw) => {
  const res = runBeatCode(raw.referenceSolution);
  return {
    ...raw,
    targetGrid: res.grid,
  };
});

export const FREE_JAM_STARTER = `# Free Afrobeats Studio — Edit & Loop Your Own Groove!
tempo(114)
notes = ["C4", "E4", "G4", "A4"]
shaker_pat = [1, 1, 0, 1, 1, 0, 1, 1]

for s in [0, 3, 6]:
  drums.kick(s)

drums.snare(4)
drums.conga(2)
drums.conga(7)

for i in range(8):
  if shaker_pat[i] == 1:
    drums.shaker(i)

for i in range(4):
  synth.play(notes[i], i * 2)
`;
