import { ConceptKey, ConceptLevelDef } from './engine';
import { LEVELS_PART_1 } from './levelsPart1';
import { LEVELS_PART_2 } from './levelsPart2';
import { LEVELS_PART_3 } from './levelsPart3';

export const CONCEPT_BADGES: {
  key: ConceptKey;
  label: string;
  icon: string;
  part: 1 | 2 | 3;
  tagline: string;
}[] = [
  { key: 'objects', label: 'Objects', icon: '🤖', part: 1, tagline: 'Command world objects with dot syntax' },
  { key: 'variables', label: 'Variables', icon: '📦', part: 1, tagline: 'Store and reuse values cleanly' },
  { key: 'loops', label: 'Loops', icon: '🔁', part: 1, tagline: 'Repeat actions without copy-pasting' },
  { key: 'array_indexing', label: 'Array Indexing', icon: '📋', part: 2, tagline: 'Pick items from lists with [0], [1]' },
  { key: 'functions', label: 'Functions', icon: '🧩', part: 2, tagline: 'Build reusable named commands' },
  { key: 'return_values', label: 'Return Values', icon: '↩️', part: 2, tagline: 'Compute and send answers back' },
  { key: 'comparisons', label: 'Comparisons', icon: '⚖️', part: 3, tagline: 'Compare weights & values (>, <=, ==)' },
  { key: 'boolean_logic', label: 'Boolean Logic', icon: '⚡', part: 3, tagline: 'Combine checks with and, or, not' },
  { key: 'events', label: 'Events', icon: '🎯', part: 3, tagline: 'React live to pads & triggers' },
];

export const CONCEPT_LEVELS: ConceptLevelDef[] = [
  ...LEVELS_PART_1,
  ...LEVELS_PART_2,
  ...LEVELS_PART_3,
];
