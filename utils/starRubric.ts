export type ProgressStatus =
  | 'not_started'
  | 'in_progress'
  | 'stuck'
  | 'needs_improvement'
  | 'completed';

export interface StarEvaluationInput {
  passed: boolean;
  code: string;
  parStatements: number;
  twoStarMaxStatements?: number;
  requiredConcept?: string;
}

export interface StarEvaluationResult {
  stars: 0 | 1 | 2 | 3;
  gradePoints: 0 | 30 | 80 | 100;
  statementCount: number;
  requiresConcept: boolean;
  usedTargetConcept: boolean;
  feedbackMessage: string;
}

export const STAR_TO_GRADE_POINTS: Record<0 | 1 | 2 | 3, 0 | 30 | 80 | 100> = {
  0: 0,
  1: 30,
  2: 80,
  3: 100,
};

export function countExecutableStatements(code: string): number {
  if (!code) return 0;
  let count = 0;
  for (const rawLine of code.split('\n')) {
    const stripped = rawLine
      .replace(/\/\/.*$/, '')
      .replace(/#.*$/, '')
      .trim();
    if (!stripped || stripped === '}' || stripped === '{') continue;
    const parts = stripped
      .split(';')
      .map((p) => p.trim())
      .filter((p) => p && p !== '}' && p !== '{');
    count += parts.length;
  }
  return count;
}

/**
 * Checks whether a student's code uses the target concept for a level
 * (supports both NanoQuest DSL and Python syntax).
 */
export function detectConceptUsage(code: string, concept?: string): {
  requiresConcept: boolean;
  usedTargetConcept: boolean;
  conceptHintLabel: string;
} {
  if (!concept) {
    return { requiresConcept: false, usedTargetConcept: false, conceptHintLabel: '' };
  }
  const normalized = concept.toLowerCase();
  const src = code.toLowerCase();

  if (
    normalized.includes('loop') ||
    normalized.includes('repeat') ||
    normalized.includes('iteration') ||
    normalized.includes('nested')
  ) {
    const used = /\brepeat\s+\d+/i.test(src) || /\bfor\s+\w+\s+in\s+/i.test(src) || /\bwhile\s+/i.test(src);
    return { requiresConcept: true, usedTargetConcept: used, conceptHintLabel: 'a loop (repeat / for)' };
  }

  if (
    normalized.includes('condition') ||
    normalized.includes('sensor') ||
    normalized.includes('branch') ||
    normalized.includes('logic') && normalized.includes('if')
  ) {
    const used = /\bif\s+/i.test(src);
    return { requiresConcept: true, usedTargetConcept: used, conceptHintLabel: 'an if-statement' };
  }

  if (normalized.includes('variable')) {
    const used = /(^|\n)\s*[a-z_]\w*\s*=\s*[^=]/i.test(src);
    return { requiresConcept: true, usedTargetConcept: used, conceptHintLabel: 'a variable' };
  }

  if (normalized.includes('def') || normalized.includes('custom function')) {
    const used = /\bdef\s+[a-z_]\w*\s*\(/i.test(src) || /\bfunction\s+[a-z_]\w*\s*\(/i.test(src);
    return { requiresConcept: true, usedTargetConcept: used, conceptHintLabel: 'a function' };
  }

  return { requiresConcept: false, usedTargetConcept: false, conceptHintLabel: concept };
}

export function evaluateStars(input: StarEvaluationInput): StarEvaluationResult {
  const statementCount = countExecutableStatements(input.code);
  const { requiresConcept, usedTargetConcept, conceptHintLabel } = detectConceptUsage(
    input.code,
    input.requiredConcept
  );

  if (!input.passed) {
    return {
      stars: 0,
      gradePoints: 0,
      statementCount,
      requiresConcept,
      usedTargetConcept,
      feedbackMessage: 'Mission not reached yet — check your steps and try again.',
    };
  }

  const par = Math.max(1, input.parStatements || 999);
  const twoStarMax = Math.max(par, input.twoStarMaxStatements ?? par + 2);

  let stars: 0 | 1 | 2 | 3 = 1;
  let feedbackMessage = 'Optimal solution — 3 Stars!';

  if (requiresConcept) {
    if (usedTargetConcept && statementCount <= par) {
      stars = 3;
      feedbackMessage = `Optimal solution using ${conceptHintLabel} in ${statementCount} lines!`;
    } else if (usedTargetConcept) {
      stars = 2;
      feedbackMessage = `Great use of ${conceptHintLabel}! Trim to ≤ ${par} lines for ★★★.`;
    } else {
      stars = 1;
      feedbackMessage = `Solved! Try using ${conceptHintLabel} to earn ★★ or ★★★.`;
    }
  } else {
    if (statementCount <= par) {
      stars = 3;
      feedbackMessage = `Clean & optimal solution in ${statementCount} lines!`;
    } else if (statementCount <= twoStarMax) {
      stars = 2;
      feedbackMessage = `Nice work! Shorten to ≤ ${par} lines for ★★★.`;
    } else {
      stars = 1;
      feedbackMessage = `Solved in ${statementCount} lines! Aim for ≤ ${par} lines for ★★★.`;
    }
  }

  return {
    stars,
    gradePoints: STAR_TO_GRADE_POINTS[stars],
    statementCount,
    requiresConcept,
    usedTargetConcept,
    feedbackMessage,
  };
}
