import { BugTestCase } from './bugHospitalEngine';

export type GadgetTheme =
  | 'atm'
  | 'traffic'
  | 'rocket'
  | 'cashier'
  | 'thermometer'
  | 'vault'
  | 'scoreboard'
  | 'battery'
  | 'scanner'
  | 'coaster'
  | 'playlist'
  | 'triage';

export interface BugHospitalCase {
  id: number;
  patientName: string;
  patientIcon: string;
  gadget: GadgetTheme;
  bugType: string;
  severity: 'LOW' | 'MEDIUM' | 'CRITICAL';
  symptom: string;
  mission: string;
  buggyCode: string;
  referenceSolution: string;
  maxSurgicalEdits: number;
  hints: [string, string, string];
  testCases: BugTestCase[];
}

export function countLineEdits(buggyCode: string, fixedCode: string): number {
  const orig = buggyCode.split('\n').map((l) => l.trimEnd());
  const next = fixedCode.split('\n').map((l) => l.trimEnd());
  const maxLen = Math.max(orig.length, next.length);
  let diffs = 0;
  for (let i = 0; i < maxLen; i++) {
    if ((orig[i] ?? '') !== (next[i] ?? '')) diffs++;
  }
  return diffs;
}

export const BUG_HOSPITAL_CASES: BugHospitalCase[] = [
  {
    id: 1,
    patientName: 'ATM Cash Dispenser',
    patientIcon: '🏧',
    gadget: 'atm',
    bugType: 'Wrong Math Operator',
    severity: 'CRITICAL',
    symptom: 'Every time someone withdraws cash, their bank balance GOES UP instead of down!',
    mission: 'Fix the withdrawal math inside withdraw(balance, amount) in 1 surgical edit.',
    buggyCode: 'def withdraw(balance, amount):\n  new_balance = balance + amount\n  return new_balance',
    referenceSolution: 'def withdraw(balance, amount):\n  new_balance = balance - amount\n  return new_balance',
    maxSurgicalEdits: 1,
    hints: [
      'When you withdraw money from an ATM, should the bank add (+) or subtract (-)?',
      'Look at line 2: balance + amount is adding the withdrawal!',
      'Change line 2 to:\n  new_balance = balance - amount',
    ],
    testCases: [
      { label: 'Withdraw ₦1,500', callExpr: 'withdraw(5000, 1500)', expectedOutput: '3500' },
      { label: 'Withdraw ₦200', callExpr: 'withdraw(1000, 200)', expectedOutput: '800' },
      { label: 'Empty Account', callExpr: 'withdraw(500, 500)', expectedOutput: '0' },
    ],
  },
  {
    id: 2,
    patientName: 'City Traffic Light',
    patientIcon: '🚦',
    gadget: 'traffic',
    bugType: 'Flipped Condition',
    severity: 'CRITICAL',
    symptom: 'Cars stop on GREEN and speed straight through RED lights!',
    mission: 'Swap the buggy signal outputs inside traffic_action(color) so green means GO and red means STOP.',
    buggyCode: 'def traffic_action(color):\n  if color == "green":\n    return "STOP"\n  else:\n    return "GO"',
    referenceSolution: 'def traffic_action(color):\n  if color == "green":\n    return "GO"\n  else:\n    return "STOP"',
    maxSurgicalEdits: 2,
    hints: [
      'Line 3 returns "STOP" when color == "green" — completely backwards!',
      'Return "GO" for green and "STOP" in the else branch.',
      'Lines 3 & 5 should be:\n    return "GO"\n  else:\n    return "STOP"',
    ],
    testCases: [
      { label: 'Green Light', callExpr: 'traffic_action("green")', expectedOutput: 'GO' },
      { label: 'Red Light', callExpr: 'traffic_action("red")', expectedOutput: 'STOP' },
    ],
  },
  {
    id: 3,
    patientName: 'Rocket Launchpad',
    patientIcon: '🚀',
    gadget: 'rocket',
    bugType: 'Off-By-One Loop',
    severity: 'MEDIUM',
    symptom: 'Countdown stops at 2 and the rocket engines never ignite!',
    mission: 'Fix the range() stop value on line 1 so the rocket counts 3, 2, 1 and prints LIFTOFF!',
    buggyCode: 'for n in range(3, 1, -1):\n  print(n)\nprint("LIFTOFF")',
    referenceSolution: 'for n in range(3, 0, -1):\n  print(n)\nprint("LIFTOFF")',
    maxSurgicalEdits: 1,
    hints: [
      'In Python, range(start, stop, step) stops BEFORE reaching stop!',
      'range(3, 1, -1) only prints 3 and 2. Change stop from 1 to 0.',
      'Fix line 1:\nfor n in range(3, 0, -1):',
    ],
    testCases: [
      { label: 'Ignition Sequence', expectedOutput: '3\n2\n1\nLIFTOFF' },
    ],
  },
  {
    id: 4,
    patientName: 'School Tuckshop Register',
    patientIcon: '🍕',
    gadget: 'cashier',
    bugType: 'Add vs Multiply',
    severity: 'LOW',
    symptom: 'Buying 4 meat pies at ₦300 charges ₦304 instead of ₦1,200!',
    mission: 'Fix calc_bill(price, qty) in 1 edit so it multiplies price by quantity.',
    buggyCode: 'def calc_bill(price, qty):\n  total = price + qty\n  return total',
    referenceSolution: 'def calc_bill(price, qty):\n  total = price * qty\n  return total',
    maxSurgicalEdits: 1,
    hints: [
      'Adding price + qty treats 4 pies as +4 naira!',
      'Use * to multiply price by qty on line 2.',
      'Fix line 2:\n  total = price * qty',
    ],
    testCases: [
      { label: '4 Pies @ ₦300', callExpr: 'calc_bill(300, 4)', expectedOutput: '1200' },
      { label: '3 Juices @ ₦250', callExpr: 'calc_bill(250, 3)', expectedOutput: '750' },
    ],
  },
  {
    id: 5,
    patientName: 'Digital Fever Scanner',
    patientIcon: '🌡️',
    gadget: 'thermometer',
    bugType: 'Reversed Comparison',
    severity: 'CRITICAL',
    symptom: 'Healthy students (36°C) trigger a FEVER alarm while 39°C patients are cleared!',
    mission: 'Flip the comparison operator on line 2 in 1 surgical edit.',
    buggyCode: 'def check_temp(temp):\n  if temp < 38:\n    return "FEVER"\n  return "NORMAL"',
    referenceSolution: 'def check_temp(temp):\n  if temp >= 38:\n    return "FEVER"\n  return "NORMAL"',
    maxSurgicalEdits: 1,
    hints: [
      'A fever is 38°C or HIGHER, not lower than 38°C!',
      'Change < to >= on line 2 (so 38°C itself counts as FEVER too!).',
      'Fix line 2:\n  if temp >= 38:',
    ],
    testCases: [
      { label: 'Healthy 36°C', callExpr: 'check_temp(36)', expectedOutput: 'NORMAL' },
      { label: 'Borderline 38°C', callExpr: 'check_temp(38)', expectedOutput: 'FEVER' },
      { label: 'High 40°C', callExpr: 'check_temp(40)', expectedOutput: 'FEVER' },
    ],
  },
  {
    id: 6,
    patientName: 'Secret Lab Vault',
    patientIcon: '🔐',
    gadget: 'vault',
    bugType: 'Boolean "or" vs "and"',
    severity: 'CRITICAL',
    symptom: 'Intruders get inside with ONLY a badge or ONLY a PIN — the vault must require BOTH!',
    mission: 'Fix the boolean operator on line 2 in 1 edit so BOTH has_badge and has_pin must be True.',
    buggyCode: 'def open_vault(has_badge, has_pin):\n  if has_badge or has_pin:\n    return "OPEN"\n  return "DENIED"',
    referenceSolution: 'def open_vault(has_badge, has_pin):\n  if has_badge and has_pin:\n    return "OPEN"\n  return "DENIED"',
    maxSurgicalEdits: 1,
    hints: [
      '"or" passes if just ONE condition is True.',
      'Replace "or" with "and" on line 2 so BOTH are required.',
      'Fix line 2:\n  if has_badge and has_pin:',
    ],
    testCases: [
      { label: 'Both Valid', callExpr: 'open_vault(True, True)', expectedOutput: 'OPEN' },
      { label: 'Badge Only (Intruder)', callExpr: 'open_vault(True, False)', expectedOutput: 'DENIED' },
      { label: 'PIN Only (Intruder)', callExpr: 'open_vault(False, True)', expectedOutput: 'DENIED' },
    ],
  },
  {
    id: 7,
    patientName: 'Stadium Scoreboard',
    patientIcon: '⚽',
    gadget: 'scoreboard',
    bugType: 'Array Index Off-By-1',
    severity: 'MEDIUM',
    symptom: 'The scoreboard displays the AWAY team score as the HOME team score!',
    mission: 'Fix first_goal(scores) in 1 edit so it returns the FIRST element (index 0).',
    buggyCode: 'def home_score(scores):\n  return scores[1]',
    referenceSolution: 'def home_score(scores):\n  return scores[0]',
    maxSurgicalEdits: 1,
    hints: [
      'Python lists always start counting at index 0, not 1!',
      'Change scores[1] to scores[0] on line 2.',
      'Fix line 2:\n  return scores[0]',
    ],
    testCases: [
      { label: 'Match 3–1', callExpr: 'home_score([3, 1])', expectedOutput: '3' },
      { label: 'Match 5–0', callExpr: 'home_score([5, 0])', expectedOutput: '5' },
    ],
  },
  {
    id: 8,
    patientName: 'Solar Power Bank',
    patientIcon: '🔋',
    gadget: 'battery',
    bugType: 'Loop Count Shortfall',
    severity: 'MEDIUM',
    symptom: 'Charging for 5 hours adds 10% per hour, but the gauge stops at 30% instead of 50%!',
    mission: 'Fix the loop on line 3 in 1 edit so it runs for the full "hours" passed in.',
    buggyCode: 'def charge_battery(hours):\n  level = 0\n  for h in range(3):\n    level += 10\n  return level',
    referenceSolution: 'def charge_battery(hours):\n  level = 0\n  for h in range(hours):\n    level += 10\n  return level',
    maxSurgicalEdits: 1,
    hints: [
      'Line 3 hardcoded range(3) instead of using the "hours" parameter!',
      'Change range(3) to range(hours).',
      'Fix line 3:\n  for h in range(hours):',
    ],
    testCases: [
      { label: '5 Hours Sun', callExpr: 'charge_battery(5)', expectedOutput: '50' },
      { label: '8 Hours Sun', callExpr: 'charge_battery(8)', expectedOutput: '80' },
      { label: '2 Hours Sun', callExpr: 'charge_battery(2)', expectedOutput: '20' },
    ],
  },
  {
    id: 9,
    patientName: 'XP Booster Scanner',
    patientIcon: '🧬',
    gadget: 'scanner',
    bugType: 'Missing Return',
    severity: 'MEDIUM',
    symptom: 'The XP booster calculates the doubled score, then throws it away and outputs None!',
    mission: 'Add the missing return statement in 1 edit so double_xp(xp) sends the answer back.',
    buggyCode: 'def double_xp(xp):\n  boosted = xp * 2',
    referenceSolution: 'def double_xp(xp):\n  boosted = xp * 2\n  return boosted',
    maxSurgicalEdits: 1,
    hints: [
      'A function without a return statement always returns None in Python.',
      'Add "  return boosted" on line 3.',
      'Add line 3:\n  return boosted',
    ],
    testCases: [
      { label: '100 XP -> 200', callExpr: 'double_xp(100)', expectedOutput: '200' },
      { label: '45 XP -> 90', callExpr: 'double_xp(45)', expectedOutput: '90' },
    ],
  },
  {
    id: 10,
    patientName: 'Rollercoaster Gate',
    patientIcon: '🎢',
    gadget: 'coaster',
    bugType: 'Boundary Operator (> vs >=)',
    severity: 'LOW',
    symptom: 'Kids who are EXACTLY 120 cm tall are getting turned away at the gate!',
    mission: 'Fix the boundary check on line 2 in 1 edit so 120 cm riders are allowed to RIDE.',
    buggyCode: 'def can_ride(height):\n  if height > 120:\n    return "RIDE"\n  return "WAIT"',
    referenceSolution: 'def can_ride(height):\n  if height >= 120:\n    return "RIDE"\n  return "WAIT"',
    maxSurgicalEdits: 1,
    hints: [
      '120 > 120 is False! Use greater-than-or-equal (>=).',
      'Change > to >= on line 2.',
      'Fix line 2:\n  if height >= 120:',
    ],
    testCases: [
      { label: 'Rider 110cm', callExpr: 'can_ride(110)', expectedOutput: 'WAIT' },
      { label: 'Exact 120cm', callExpr: 'can_ride(120)', expectedOutput: 'RIDE' },
      { label: 'Rider 145cm', callExpr: 'can_ride(145)', expectedOutput: 'RIDE' },
    ],
  },
  {
    id: 11,
    patientName: 'Hit Song Counter',
    patientIcon: '🎵',
    gadget: 'playlist',
    bugType: 'Reset Inside Loop',
    severity: 'MEDIUM',
    symptom: 'Even when 3 songs are 5-star hits, the counter resets to 0 every step and reports 1!',
    mission: 'Move "hits = 0" BEFORE the for-loop so it does not wipe the counter each iteration.',
    buggyCode: 'def count_hits(ratings):\n  for r in ratings:\n    hits = 0\n    if r >= 4:\n      hits += 1\n  return hits',
    referenceSolution: 'def count_hits(ratings):\n  hits = 0\n  for r in ratings:\n    if r >= 4:\n      hits += 1\n  return hits',
    maxSurgicalEdits: 2,
    hints: [
      'Look at line 3: hits = 0 is INSIDE the loop, erasing your count on every song!',
      'Move hits = 0 above "for r in ratings:" (indented 2 spaces).',
      'Fixed lines 2–3:\n  hits = 0\n  for r in ratings:',
    ],
    testCases: [
      { label: '3 Hits in [5, 2, 4, 5]', callExpr: 'count_hits([5, 2, 4, 5])', expectedOutput: '3' },
      { label: '1 Hit in [1, 4, 2]', callExpr: 'count_hits([1, 4, 2])', expectedOutput: '1' },
    ],
  },
  {
    id: 12,
    patientName: 'ER Triage Chief Monitor',
    patientIcon: '🏥',
    gadget: 'triage',
    bugType: 'Wrong Elif Priority Order',
    severity: 'CRITICAL',
    symptom: 'Critical 41°C patients match "temp >= 37" FIRST and get sent to the MILD waiting room!',
    mission: 'Reorder the if/elif thresholds so the highest emergency (temp >= 39 -> URGENT) is checked FIRST!',
    buggyCode: 'def triage(temp):\n  if temp >= 37:\n    return "MILD"\n  elif temp >= 39:\n    return "URGENT"\n  else:\n    return "OK"',
    referenceSolution: 'def triage(temp):\n  if temp >= 39:\n    return "URGENT"\n  elif temp >= 37:\n    return "MILD"\n  else:\n    return "OK"',
    maxSurgicalEdits: 4,
    hints: [
      'Python checks if/elif from top to bottom and stops at the FIRST True branch!',
      'Because 41 >= 37 is True, it never reaches elif temp >= 39. Check temp >= 39 FIRST!',
      'Fixed order:\n  if temp >= 39:\n    return "URGENT"\n  elif temp >= 37:\n    return "MILD"',
    ],
    testCases: [
      { label: 'Critical 41°C', callExpr: 'triage(41)', expectedOutput: 'URGENT' },
      { label: 'Mild 38°C', callExpr: 'triage(38)', expectedOutput: 'MILD' },
      { label: 'Healthy 36°C', callExpr: 'triage(36)', expectedOutput: 'OK' },
    ],
  },
];
