import { RESCUE_CASES_WARD_2_3 } from './htmlRescueCasesWard2_3';
import { RESCUE_CASES_WARD_4_5 } from './htmlRescueCasesWard4_5';

export interface RescueWard {
  id: number;
  title: string;
  shortTitle: string;
  icon: string;
  range: [number, number];
}

export const RESCUE_WARDS: RescueWard[] = [
  { id: 1, title: 'Ward 1 · Tag Emergencies', shortTitle: 'Ward 1 (1–10)', icon: '🚑', range: [1, 10] },
  { id: 2, title: 'Ward 2 · Text, Links & Media', shortTitle: 'Ward 2 (11–20)', icon: '📰', range: [11, 20] },
  { id: 3, title: 'Ward 3 · Forms & Input Security', shortTitle: 'Ward 3 (21–30)', icon: '🔐', range: [21, 30] },
  { id: 4, title: 'Ward 4 · Tables, Lists & Data', shortTitle: 'Ward 4 (31–40)', icon: '📊', range: [31, 40] },
  { id: 5, title: 'Ward 5 · Semantic HTML5 & SVG Pro', shortTitle: 'Ward 5 (41–50)', icon: '🏛️', range: [41, 50] },
];

export interface RescueCheckRule {
  id: string;
  label: string;
  /** CSS selector checked via DOMParser */
  selector?: string;
  minCount?: number;
  maxCount?: number;
  attr?: string;
  attrRegex?: RegExp;
  attrNotEquals?: string;
  textNonEmpty?: boolean;
  /** Raw HTML checks (catch bugs before DOMParser auto-repairs them) */
  rawRegex?: RegExp;
  rawForbidRegex?: RegExp;
  /** Checks that opening and closing counts of this tag match and >= 1 */
  balancedTag?: string;
}

export interface HtmlRescueLevel {
  id: number;
  wardId?: number;
  title: string;
  siteName: string;
  urlSlug: string;
  icon: string;
  bugType: string;
  severity: 'Minor' | 'Major' | 'Critical';
  symptom: string;
  missionNote: string;
  maxEdits: number;
  quickChips?: string[];
  buggyHtml: string;
  targetHtml: string;
  extraCss?: string;
  checks: RescueCheckRule[];
  hints: [string, string, string];
  referenceSolution: string;
}

export interface RescueCheckResult {
  id: string;
  label: string;
  passed: boolean;
}

export interface RescueEvalResult {
  passed: boolean;
  passedCount: number;
  totalCount: number;
  editCount: number;
  withinBudget: boolean;
  checks: RescueCheckResult[];
}

// Crisp offline inline SVG robot badge (no external network needed)
const ROBOT_SVG_DATA_URI =
  "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120' viewBox='0 0 120 120'%3E%3Crect width='120' height='120' rx='24' fill='%231e293b'/%3E%3Crect x='26' y='34' width='68' height='54' rx='14' fill='%236366f1'/%3E%3Ccircle cx='48' cy='58' r='8' fill='%2338bdf8'/%3E%3Ccircle cx='72' cy='58' r='8' fill='%2338bdf8'/%3E%3Crect x='44' y='74' width='32' height='6' rx='3' fill='%23e2e8f0'/%3E%3Cline x1='60' y1='16' x2='60' y2='34' stroke='%2394a3b8' stroke-width='4'/%3E%3Ccircle cx='60' cy='14' r='5' fill='%2322c55e'/%3E%3C/svg%3E";

const RESCUE_CASES_WARD_1: HtmlRescueLevel[] = [
  {
    id: 1,
    wardId: 1,
    title: 'The Giant Newspaper',
    siteName: 'Lagos Daily Tech',
    urlSlug: 'lagos-daily-tech',
    icon: '📰',
    bugType: 'Unclosed Heading Tag',
    severity: 'Minor',
    symptom: 'The entire news story is stuck in GIANT headline size because <h1> was never closed!',
    missionNote: 'Close the <h1> after the headline and wrap the story sentence in <p>...</p>.',
    maxEdits: 2,
    buggyHtml: `<article class="news-card">
  <h1>Lagos Robotics Cup Opens Today
  Young builders from 20 schools are competing with autonomous bots.
</article>`,
    targetHtml: `<article class="news-card">
  <h1>Lagos Robotics Cup Opens Today</h1>
  <p>Young builders from 20 schools are competing with autonomous bots.</p>
</article>`,
    checks: [
      { id: 'c1', label: 'Close the <h1> tag properly (<h1>...</h1>)', balancedTag: 'h1' },
      { id: 'c2', label: 'Wrap the story text inside a <p> paragraph', selector: 'article p', minCount: 1, textNonEmpty: true },
      { id: 'c3', label: 'Keep the headline short inside <h1> (not the whole story)', rawRegex: /<h1>[^<]{5,55}<\/h1>/i },
    ],
    hints: [
      'Look at line 2: <h1> was opened, but there is no </h1> closing tag!',
      'Add </h1> at the end of line 2, then wrap line 3 inside <p> and </p>.',
      `Exact fix:\n  <h1>Lagos Robotics Cup Opens Today</h1>\n  <p>Young builders from 20 schools are competing with autonomous bots.</p>`,
    ],
    referenceSolution: `<article class="news-card">
  <h1>Lagos Robotics Cup Opens Today</h1>
  <p>Young builders from 20 schools are competing with autonomous bots.</p>
</article>`,
  },
  {
    id: 2,
    title: 'All-Bold Warning Banner',
    siteName: 'RoboLab Safety',
    urlSlug: 'robolab-safety',
    icon: '⚠️',
    bugType: 'Unclosed Inline Tag',
    severity: 'Minor',
    symptom: 'Only the word "CAUTION:" should be bold — right now the entire paragraph is shouting in bold!',
    missionNote: 'Add the missing </strong> closing tag right after "CAUTION:" so the rest of the sentence returns to normal weight.',
    maxEdits: 1,
    buggyHtml: `<div class="alert-box">
  <h2>Lab Safety Rule</h2>
  <p><strong>CAUTION: Always turn off the battery switch before rewiring the motor sensors.</p>
</div>`,
    targetHtml: `<div class="alert-box">
  <h2>Lab Safety Rule</h2>
  <p><strong>CAUTION:</strong> Always turn off the battery switch before rewiring the motor sensors.</p>
</div>`,
    checks: [
      { id: 'c1', label: 'Close the <strong> tag (<strong>...</strong>)', balancedTag: 'strong' },
      { id: 'c2', label: 'Only bold the short warning label ("CAUTION:")', rawRegex: /<strong>\s*CAUTION:?\s*<\/strong>/i },
      { id: 'c3', label: 'Keep the full safety sentence inside <p>', selector: 'p', minCount: 1, textNonEmpty: true },
    ],
    hints: [
      'Check line 3: <strong> starts before CAUTION:, but never closes.',
      'Insert </strong> right after CAUTION: on line 3.',
      'Exact line 3:\n  <p><strong>CAUTION:</strong> Always turn off the battery switch before rewiring the motor sensors.</p>',
    ],
    referenceSolution: `<div class="alert-box">
  <h2>Lab Safety Rule</h2>
  <p><strong>CAUTION:</strong> Always turn off the battery switch before rewiring the motor sensors.</p>
</div>`,
  },
  {
    id: 3,
    title: 'The Dead Portal Link',
    siteName: 'FutureLab Portal',
    urlSlug: 'portal-links',
    icon: '🔗',
    bugType: 'Wrong HTML Attribute',
    severity: 'Major',
    symptom: 'Students click "Start Coding Mission" and nothing happens — the link is completely dead!',
    missionNote: 'Fix the broken attribute name on the <a> tag so it uses href="..." instead of link="...".',
    maxEdits: 1,
    buggyHtml: `<section class="portal-card">
  <h2>Ready to Build?</h2>
  <p>Launch your next interactive Python challenge now.</p>
  <a link="#missions" class="portal-link">Start Coding Mission →</a>
</section>`,
    targetHtml: `<section class="portal-card">
  <h2>Ready to Build?</h2>
  <p>Launch your next interactive Python challenge now.</p>
  <a href="#missions" class="portal-link">Start Coding Mission →</a>
</section>`,
    checks: [
      { id: 'c1', label: 'Use valid href attribute on the <a> tag', selector: 'a[href]', minCount: 1, attr: 'href', attrRegex: /^#.+|^https?:\/\//i },
      { id: 'c2', label: 'Remove the invalid link="..." attribute', rawForbidRegex: /\blink\s*=/i },
      { id: 'c3', label: 'Keep the link text inside <a>...</a>', selector: 'a', minCount: 1, textNonEmpty: true },
    ],
    hints: [
      'HTML anchor tags <a> do not recognize an attribute called link="...".',
      'Replace link="#missions" with href="#missions" on line 4.',
      'Exact line 4:\n  <a href="#missions" class="portal-link">Start Coding Mission →</a>',
    ],
    referenceSolution: `<section class="portal-card">
  <h2>Ready to Build?</h2>
  <p>Launch your next interactive Python challenge now.</p>
  <a href="#missions" class="portal-link">Start Coding Mission →</a>
</section>`,
  },
  {
    id: 4,
    title: 'Missing Robot Avatar',
    siteName: 'Kibo Profile',
    urlSlug: 'kibo-profile',
    icon: '🤖',
    bugType: 'Broken <img> & Accessibility',
    severity: 'Major',
    symptom: 'Kibo the courier bot avatar is broken and invisible, AND screen readers have no alt description!',
    missionNote: 'Change source="..." to src="..." and add a helpful alt="Kibo Robot" attribute on the <img> tag.',
    maxEdits: 1,
    buggyHtml: `<div class="profile-row">
  <img source="${ROBOT_SVG_DATA_URI}" width="88" height="88" />
  <div>
    <h2>Kibo Bot #07</h2>
    <p>Autonomous parcel courier &amp; bridge builder.</p>
  </div>
</div>`,
    targetHtml: `<div class="profile-row">
  <img src="${ROBOT_SVG_DATA_URI}" alt="Kibo Robot" width="88" height="88" />
  <div>
    <h2>Kibo Bot #07</h2>
    <p>Autonomous parcel courier &amp; bridge builder.</p>
  </div>
</div>`,
    checks: [
      { id: 'c1', label: 'Use src="..." (not source="...") on <img>', selector: 'img[src]', minCount: 1, attr: 'src', attrRegex: /^data:image\/svg\+xml/i },
      { id: 'c2', label: 'Remove the broken source="..." attribute', rawForbidRegex: /\bsource\s*=/i },
      { id: 'c3', label: 'Add a descriptive alt="..." attribute for accessibility', selector: 'img[alt]', minCount: 1, attr: 'alt', attrRegex: /\S{3,}/ },
    ],
    hints: [
      'In HTML, images use src (short for source), never the full word source.',
      'Change source= to src= and add alt="Kibo Robot" inside the <img> tag.',
      'Change line 2 to start with: <img src="data:image/svg+xml..." alt="Kibo Robot" width="88" height="88" />',
    ],
    referenceSolution: `<div class="profile-row">
  <img src="${ROBOT_SVG_DATA_URI}" alt="Kibo Robot" width="88" height="88" />
  <div>
    <h2>Kibo Bot #07</h2>
    <p>Autonomous parcel courier &amp; bridge builder.</p>
  </div>
</div>`,
  },
  {
    id: 5,
    title: 'Broken Checklist Container',
    siteName: 'Rocket Pre-Flight',
    urlSlug: 'rocket-checklist',
    icon: '🚀',
    bugType: 'Invalid List Nesting',
    severity: 'Major',
    symptom: 'The pre-flight checklist items are sitting inside a <div> instead of a real <ul> bullet list!',
    missionNote: 'Change the outer <div class="checklist">...</div> to a proper <ul class="checklist">...</ul>.',
    maxEdits: 2,
    buggyHtml: `<section>
  <h2>Pre-Flight Checklist</h2>
  <div class="checklist">
    <li>Check solar battery charge</li>
    <li>Calibrate compass sensor</li>
    <li>Verify launch pad clearance</li>
  </div>
</section>`,
    targetHtml: `<section>
  <h2>Pre-Flight Checklist</h2>
  <ul class="checklist">
    <li>Check solar battery charge</li>
    <li>Calibrate compass sensor</li>
    <li>Verify launch pad clearance</li>
  </ul>
</section>`,
    checks: [
      { id: 'c1', label: 'Wrap the list items inside a <ul> element', selector: 'ul', minCount: 1, balancedTag: 'ul' },
      { id: 'c2', label: 'All 3 <li> items must be direct children of <ul>', selector: 'ul > li', minCount: 3 },
      { id: 'c3', label: 'No stray <div> wrapping <li> items', rawForbidRegex: /<div[^>]*>\s*<li>/i },
    ],
    hints: [
      '<li> elements must always live directly inside <ul> (unordered list) or <ol> (ordered list).',
      'Change <div class="checklist"> on line 3 to <ul class="checklist">, and </div> on line 7 to </ul>.',
      'Replace <div class="checklist"> with <ul class="checklist"> and closing </div> with </ul>.',
    ],
    referenceSolution: `<section>
  <h2>Pre-Flight Checklist</h2>
  <ul class="checklist">
    <li>Check solar battery charge</li>
    <li>Calibrate compass sensor</li>
    <li>Verify launch pad clearance</li>
  </ul>
</section>`,
  },
  {
    id: 6,
    title: 'Glitched Scoreboard Table',
    siteName: 'Coding League Table',
    urlSlug: 'league-table',
    icon: '🏆',
    bugType: 'Wrong Table Header Tags',
    severity: 'Major',
    symptom: 'The table header row looks like regular cells because it used <td> instead of <th> inside <thead>!',
    missionNote: 'Replace the 3 <td>...</td> cells in the top header row with <th>...</th> header cells.',
    maxEdits: 3,
    buggyHtml: `<table>
  <thead>
    <tr>
      <td>Team</td>
      <td>Mission</td>
      <td>Stars</td>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Team Alpha</td>
      <td>Web Craft</td>
      <td>★★★</td>
    </tr>
  </tbody>
</table>`,
    targetHtml: `<table>
  <thead>
    <tr>
      <th>Team</th>
      <th>Mission</th>
      <th>Stars</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Team Alpha</td>
      <td>Web Craft</td>
      <td>★★★</td>
    </tr>
  </tbody>
</table>`,
    checks: [
      { id: 'c1', label: 'Use 3 <th> header cells inside <thead>', selector: 'thead th', minCount: 3 },
      { id: 'c2', label: 'No <td> cells remaining inside <thead>', selector: 'thead td', maxCount: 0 },
      { id: 'c3', label: 'Keep 3 <td> data cells inside <tbody>', selector: 'tbody td', minCount: 3 },
    ],
    hints: [
      'Table header cells use <th> (Table Header), while data cells use <td> (Table Data).',
      'Look inside <thead> (lines 4–6): change all three <td>...</td> tags to <th>...</th>.',
      'Lines 4–6 should be:\n      <th>Team</th>\n      <th>Mission</th>\n      <th>Stars</th>',
    ],
    referenceSolution: `<table>
  <thead>
    <tr>
      <th>Team</th>
      <th>Mission</th>
      <th>Stars</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Team Alpha</td>
      <td>Web Craft</td>
      <td>★★★</td>
    </tr>
  </tbody>
</table>`,
  },
  {
    id: 7,
    title: 'Exposed Secret Password!',
    siteName: 'Vault Login',
    urlSlug: 'vault-login',
    icon: '🔐',
    bugType: 'Form Security Bug',
    severity: 'Critical',
    symptom: 'Anyone looking over the student’s shoulder can read their secret password in plain text!',
    missionNote: 'Fix the password input so it uses type="password" (to mask characters as dots) and add the required attribute.',
    maxEdits: 1,
    buggyHtml: `<form class="vault-form">
  <h2>FutureVault Login</h2>
  <label>Username</label>
  <input type="text" value="ada_coder" required />
  <label>Secret Password</label>
  <input type="text" value="SolarBot2026" />
  <button type="submit">Unlock Vault</button>
</form>`,
    targetHtml: `<form class="vault-form">
  <h2>FutureVault Login</h2>
  <label>Username</label>
  <input type="text" value="ada_coder" required />
  <label>Secret Password</label>
  <input type="password" value="SolarBot2026" required />
  <button type="submit">Unlock Vault</button>
</form>`,
    checks: [
      { id: 'c1', label: 'Change password input to type="password"', selector: 'input[type="password"]', minCount: 1 },
      { id: 'c2', label: 'Mark the password input as required', selector: 'input[type="password"][required]', minCount: 1 },
      { id: 'c3', label: 'Keep the Username input as type="text"', selector: 'input[type="text"]', minCount: 1, maxCount: 1 },
    ],
    hints: [
      'Look at line 6: the Secret Password field currently has type="text"!',
      'Change type="text" on line 6 to type="password" and add required before />.',
      'Exact line 6:\n  <input type="password" value="SolarBot2026" required />',
    ],
    referenceSolution: `<form class="vault-form">
  <h2>FutureVault Login</h2>
  <label>Username</label>
  <input type="text" value="ada_coder" required />
  <label>Secret Password</label>
  <input type="password" value="SolarBot2026" required />
  <button type="submit">Unlock Vault</button>
</form>`,
  },
  {
    id: 8,
    title: 'Broken SVG Vector Flag',
    siteName: 'Vector Graphics Lab',
    urlSlug: 'svg-flag-fix',
    icon: '🇳🇬',
    bugType: 'Overlapping SVG Coordinates',
    severity: 'Major',
    symptom: 'The Nigerian flag looks like one solid green block because all 3 stripes are stacked at x="0"!',
    missionNote: 'Each stripe is width="80". Move the white stripe to x="80" and the right green stripe to x="160".',
    maxEdits: 2,
    buggyHtml: `<div class="flag-box">
  <h2>Nigerian Flag (SVG)</h2>
  <svg width="240" height="130" viewBox="0 0 240 130">
    <rect x="0" y="0" width="80" height="130" fill="#16a34a" />
    <rect x="0" y="0" width="80" height="130" fill="#ffffff" />
    <rect x="0" y="0" width="80" height="130" fill="#16a34a" />
  </svg>
</div>`,
    targetHtml: `<div class="flag-box">
  <h2>Nigerian Flag (SVG)</h2>
  <svg width="240" height="130" viewBox="0 0 240 130">
    <rect x="0" y="0" width="80" height="130" fill="#16a34a" />
    <rect x="80" y="0" width="80" height="130" fill="#ffffff" />
    <rect x="160" y="0" width="80" height="130" fill="#16a34a" />
  </svg>
</div>`,
    checks: [
      { id: 'c1', label: 'Left green stripe at x="0"', selector: 'svg rect[x="0"]', minCount: 1 },
      { id: 'c2', label: 'Center white stripe moved to x="80"', selector: 'svg rect[x="80"][fill="#ffffff"]', minCount: 1 },
      { id: 'c3', label: 'Right green stripe moved to x="160"', selector: 'svg rect[x="160"]', minCount: 1 },
    ],
    hints: [
      'In SVG, x sets the horizontal starting pixel. Right now all 3 <rect> elements have x="0" so they paint on top of each other!',
      'Keep stripe 1 at x="0", change stripe 2 (white) to x="80", and stripe 3 (green) to x="160".',
      'Lines 5–6:\n    <rect x="80" y="0" width="80" height="130" fill="#ffffff" />\n    <rect x="160" y="0" width="80" height="130" fill="#16a34a" />',
    ],
    referenceSolution: `<div class="flag-box">
  <h2>Nigerian Flag (SVG)</h2>
  <svg width="240" height="130" viewBox="0 0 240 130">
    <rect x="0" y="0" width="80" height="130" fill="#16a34a" />
    <rect x="80" y="0" width="80" height="130" fill="#ffffff" />
    <rect x="160" y="0" width="80" height="130" fill="#16a34a" />
  </svg>
</div>`,
  },
  {
    id: 9,
    title: 'Stuck FAQ Accordion',
    siteName: 'Help Center FAQ',
    urlSlug: 'help-faq',
    icon: '❓',
    bugType: 'Missing <summary> Tag',
    severity: 'Major',
    symptom: 'The collapsible FAQ only shows the generic word "Details" instead of the actual question!',
    missionNote: 'Replace the <h3>...</h3> tag inside <details> with a proper <summary>...</summary> tag.',
    maxEdits: 1,
    buggyHtml: `<section>
  <h2>Robotics Club FAQ</h2>
  <details open>
    <h3>Do I need a laptop to join?</h3>
    <p>No! FutureLab provides offline coding stations for every student.</p>
  </details>
</section>`,
    targetHtml: `<section>
  <h2>Robotics Club FAQ</h2>
  <details open>
    <summary>Do I need a laptop to join?</summary>
    <p>No! FutureLab provides offline coding stations for every student.</p>
  </details>
</section>`,
    checks: [
      { id: 'c1', label: 'Place a <summary> tag directly inside <details>', selector: 'details > summary', minCount: 1, textNonEmpty: true },
      { id: 'c2', label: 'Remove the <h3> tag from inside <details>', selector: 'details h3', maxCount: 0 },
      { id: 'c3', label: 'Close <summary> properly', balancedTag: 'summary' },
    ],
    hints: [
      'A <details> accordion looks for a <summary> child to display as its clickable title.',
      'Change <h3> and </h3> on line 4 to <summary> and </summary>.',
      'Exact line 4:\n    <summary>Do I need a laptop to join?</summary>',
    ],
    referenceSolution: `<section>
  <h2>Robotics Club FAQ</h2>
  <details open>
    <summary>Do I need a laptop to join?</summary>
    <p>No! FutureLab provides offline coding stations for every student.</p>
  </details>
</section>`,
  },
  {
    id: 10,
    title: 'Broken Jump Link & Fake Button',
    siteName: 'CodeCamp Launch',
    urlSlug: 'codecamp-launch',
    icon: '⚡',
    bugType: 'Anchor Mismatch & Semantics',
    severity: 'Critical',
    symptom: 'Two bugs! The "See Pricing" jump link points to #cost (which doesn’t exist), and the Enroll button is a non-accessible <div>!',
    missionNote: 'Point the anchor link to href="#pricing", and change <div class="cta">Enroll Now</div> into a real <button class="cta">Enroll Now</button>.',
    maxEdits: 2,
    buggyHtml: `<header class="hero-bar">
  <h2>Summer CodeCamp 2026</h2>
  <a href="#cost" class="portal-link">Jump to Pricing ↓</a>
</header>
<section id="pricing" class="portal-card">
  <h3>Student Pass — Free</h3>
  <p>Includes 24 HTML briefs &amp; Python robotics labs.</p>
  <div class="cta">Enroll Now</div>
</section>`,
    targetHtml: `<header class="hero-bar">
  <h2>Summer CodeCamp 2026</h2>
  <a href="#pricing" class="portal-link">Jump to Pricing ↓</a>
</header>
<section id="pricing" class="portal-card">
  <h3>Student Pass — Free</h3>
  <p>Includes 24 HTML briefs &amp; Python robotics labs.</p>
  <button class="cta">Enroll Now</button>
</section>`,
    checks: [
      { id: 'c1', label: 'Fix anchor link to match id="pricing" (href="#pricing")', selector: 'a[href="#pricing"]', minCount: 1 },
      { id: 'c2', label: 'Replace fake <div class="cta"> with a real <button>', selector: 'button.cta', minCount: 1, textNonEmpty: true },
      { id: 'c3', label: 'No fake <div class="cta"> remaining', selector: 'div.cta', maxCount: 0 },
    ],
    hints: [
      'Check line 3: the section below has id="pricing", so the link needs href="#pricing".',
      'Check line 8: change <div class="cta">Enroll Now</div> to <button class="cta">Enroll Now</button>.',
      'Line 3: <a href="#pricing" class="portal-link">Jump to Pricing ↓</a>\nLine 8: <button class="cta">Enroll Now</button>',
    ],
    referenceSolution: `<header class="hero-bar">
  <h2>Summer CodeCamp 2026</h2>
  <a href="#pricing" class="portal-link">Jump to Pricing ↓</a>
</header>
<section id="pricing" class="portal-card">
  <h3>Student Pass — Free</h3>
  <p>Includes 24 HTML briefs &amp; Python robotics labs.</p>
  <button class="cta">Enroll Now</button>
</section>`,
  },
];

export const HTML_RESCUE_LEVELS: HtmlRescueLevel[] = [
  ...RESCUE_CASES_WARD_1.map((c) => ({ ...c, wardId: 1 })),
  ...RESCUE_CASES_WARD_2_3,
  ...RESCUE_CASES_WARD_4_5,
];

function stripHtmlComments(src: string): string {
  return src.replace(/<!--[\s\S]*?-->/g, '');
}

function isTagBalanced(rawHtml: string, tag: string): boolean {
  const clean = stripHtmlComments(rawHtml);
  const openRe = new RegExp(`<${tag}(?:\\s[^>]*)?>`, 'gi');
  const closeRe = new RegExp(`</${tag}\\s*>`, 'gi');
  const opens = (clean.match(openRe) || []).length;
  const closes = (clean.match(closeRe) || []).length;
  return opens >= 1 && opens === closes;
}

export function countHtmlLineEdits(buggyHtml: string, studentHtml: string): number {
  const orig = buggyHtml.replace(/\r\n/g, '\n').split('\n');
  const curr = studentHtml.replace(/\r\n/g, '\n').split('\n');
  const maxLen = Math.max(orig.length, curr.length);
  let diffs = 0;
  for (let i = 0; i < maxLen; i++) {
    if ((orig[i] ?? '').trim() !== (curr[i] ?? '').trim()) diffs++;
  }
  return diffs;
}

export function evaluateHtmlRescue(
  studentHtml: string,
  level: HtmlRescueLevel
): RescueEvalResult {
  const cleanRaw = stripHtmlComments(studentHtml);
  const parser = typeof DOMParser !== 'undefined' ? new DOMParser() : null;
  const doc = parser ? parser.parseFromString(cleanRaw, 'text/html') : null;

  const results: RescueCheckResult[] = level.checks.map((rule) => {
    let passed = true;

    if (rule.balancedTag) {
      passed = passed && isTagBalanced(cleanRaw, rule.balancedTag);
    }

    if (rule.rawRegex) {
      passed = passed && rule.rawRegex.test(cleanRaw);
    }

    if (rule.rawForbidRegex) {
      passed = passed && !rule.rawForbidRegex.test(cleanRaw);
    }

    if (rule.selector && doc) {
      const nodes = Array.from(doc.querySelectorAll(rule.selector));
      if (rule.minCount !== undefined && nodes.length < rule.minCount) {
        passed = false;
      }
      if (rule.maxCount !== undefined && nodes.length > rule.maxCount) {
        passed = false;
      }
      if (passed && rule.textNonEmpty) {
        passed = nodes.some((n) => (n.textContent || '').trim().length > 0);
      }
      if (passed && rule.attr) {
        passed = nodes.some((n) => {
          const val = n.getAttribute(rule.attr!);
          if (val === null) return false;
          if (rule.attrRegex && !rule.attrRegex.test(val)) return false;
          if (rule.attrNotEquals !== undefined && val === rule.attrNotEquals) return false;
          return true;
        });
      }
    }

    return { id: rule.id, label: rule.label, passed };
  });

  const passedCount = results.filter((r) => r.passed).length;
  const editCount = countHtmlLineEdits(level.buggyHtml, studentHtml);
  return {
    passed: passedCount === results.length,
    passedCount,
    totalCount: results.length,
    editCount,
    withinBudget: editCount <= level.maxEdits,
    checks: results,
  };
}

export const RESCUE_DARK_CSS = `
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 20px;
    font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    background: radial-gradient(circle at top left, #131c31 0%, #0b1120 100%);
    color: #e2e8f0;
    line-height: 1.55;
    font-size: 14px;
    min-height: 100vh;
  }
  h1 { font-size: 25px; font-weight: 900; margin: 0 0 10px; color: #f8fafc; line-height: 1.2; letter-spacing: -0.02em; }
  h2 { font-size: 18px; font-weight: 800; margin: 0 0 8px; color: #f8fafc; letter-spacing: -0.01em; }
  h3 { font-size: 15px; font-weight: 700; margin: 0 0 6px; color: #cbd5e1; }
  p { margin: 0 0 10px; color: #94a3b8; font-size: 14px; }
  strong { color: #fbbf24; font-weight: 800; }
  a { color: #64748b; text-decoration: none; }
  a[href] {
    display: inline-block;
    color: #38bdf8;
    text-decoration: underline;
    font-weight: 700;
    cursor: pointer;
  }
  a[href].portal-link {
    background: #4f46e5;
    color: #ffffff;
    text-decoration: none;
    padding: 9px 18px;
    border-radius: 10px;
    font-size: 13px;
    box-shadow: 0 4px 14px rgba(79, 70, 229, 0.35);
  }
  .news-card, .alert-box, .portal-card, .flag-box {
    background: #162033;
    border: 1px solid #26354d;
    border-radius: 16px;
    padding: 18px 20px;
    box-shadow: 0 10px 26px rgba(2, 6, 23, 0.45);
  }
  .news-card { border-top: 3px solid #6366f1; }
  .alert-box { border-left: 4px solid #f59e0b; background: #1c1e2e; border-color: rgba(245, 158, 11, 0.3); }
  .hero-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: #162033;
    border: 1px solid #26354d;
    border-radius: 14px;
    padding: 12px 16px;
    margin-bottom: 12px;
  }
  .profile-row {
    display: flex;
    align-items: center;
    gap: 16px;
    background: #162033;
    border: 1px solid #26354d;
    border-radius: 16px;
    padding: 16px;
    box-shadow: 0 10px 24px rgba(2, 6, 23, 0.4);
  }
  img { border-radius: 14px; background: #0f172a; border: 1.5px solid #334155; }
  ul.checklist {
    background: #162033;
    border: 1px solid rgba(16, 185, 129, 0.35);
    border-left: 4px solid #10b981;
    border-radius: 14px;
    padding: 14px 18px 14px 36px;
    margin: 0;
  }
  ul.checklist li { margin-bottom: 6px; color: #e2e8f0; font-weight: 500; }
  div.checklist {
    background: rgba(244, 63, 94, 0.08);
    border: 1.5px dashed #fb7185;
    border-radius: 14px;
    padding: 14px;
    color: #fda4af;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    background: #162033;
    border-radius: 14px;
    overflow: hidden;
    border: 1px solid #26354d;
  }
  th {
    background: #4338ca;
    color: #ffffff;
    text-transform: uppercase;
    font-size: 11px;
    letter-spacing: 0.06em;
    padding: 11px 14px;
    text-align: left;
  }
  td {
    padding: 11px 14px;
    border-top: 1px solid #26354d;
    color: #cbd5e1;
    font-weight: 500;
  }
  .vault-form {
    background: #162033;
    border: 1px solid #26354d;
    border-radius: 16px;
    padding: 18px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  label { font-size: 12px; font-weight: 700; color: #94a3b8; }
  input {
    background: #0b1120;
    border: 1.5px solid #334155;
    border-radius: 10px;
    padding: 8px 12px;
    color: #f8fafc;
    font-size: 14px;
    font-weight: 600;
  }
  button {
    background: #10b981;
    color: #022c22;
    border: none;
    border-radius: 10px;
    padding: 10px 18px;
    font-weight: 800;
    cursor: pointer;
    margin-top: 4px;
    font-size: 13px;
  }
  div.cta {
    display: inline-block;
    color: #fda4af;
    background: rgba(244, 63, 94, 0.1);
    border: 1.5px dashed #fb7185;
    padding: 7px 14px;
    border-radius: 8px;
    font-size: 13px;
    font-weight: 600;
  }
  details {
    background: #162033;
    border: 1px solid #26354d;
    border-radius: 14px;
    padding: 14px 16px;
  }
  summary {
    font-weight: 800;
    color: #38bdf8;
    cursor: pointer;
    margin-bottom: 6px;
  }
  svg {
    border-radius: 10px;
    border: 1px solid #334155;
  }
  ol { padding-left: 26px; margin: 6px 0; color: #e2e8f0; }
  ol li { margin-bottom: 6px; }
  blockquote { margin: 10px 0; padding: 12px 16px; border-left: 4px solid #6366f1; background: #0f172a; border-radius: 0 10px 10px 0; font-style: italic; color: #e2e8f0; }
  cite { display: block; font-size: 12px; color: #38bdf8; font-weight: 700; margin-top: 4px; }
  mark { background: #facc15; color: #0f172a; padding: 2px 6px; border-radius: 5px; font-weight: 800; }
  pre { background: #090e1a; border: 1px solid #26354d; border-radius: 10px; padding: 12px 14px; overflow-x: auto; margin: 8px 0; }
  code { font-family: ui-monospace, monospace; color: #34d399; font-size: 13px; }
  figure { margin: 0; background: #162033; border: 1px solid #26354d; border-radius: 14px; padding: 14px; }
  figcaption { font-size: 12px; color: #94a3b8; margin-top: 8px; font-weight: 600; }
  textarea, select { background: #0b1120; border: 1.5px solid #334155; border-radius: 10px; padding: 8px 12px; color: #f8fafc; font-size: 13px; width: 100%; }
  fieldset { border: 1.5px solid #334155; border-radius: 12px; padding: 12px 14px; display: flex; flex-direction: column; gap: 6px; }
  legend { padding: 0 8px; font-weight: 800; color: #38bdf8; font-size: 12px; }
  caption { caption-side: top; text-align: left; font-weight: 800; color: #f8fafc; margin-bottom: 8px; font-size: 15px; }
  tfoot th, tfoot td { background: #1e293b; border-top: 2px solid #4f46e5; color: #fde047; }
  dl { margin: 6px 0; }
  dt { font-weight: 800; color: #38bdf8; margin-top: 6px; }
  dd { margin: 2px 0 6px 14px; color: #cbd5e1; }
  progress, meter { width: 100%; height: 20px; margin-top: 6px; }
  nav { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
  header, main, footer { background: #162033; border: 1px solid #26354d; border-radius: 12px; padding: 12px 16px; margin-bottom: 8px; }
  footer { font-size: 12px; color: #94a3b8; }
  time { color: #38bdf8; font-weight: 700; }
`;

export const RESCUE_LIGHT_CSS = `
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 20px;
    font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    background: #e2e8f0;
    color: #1e293b;
    line-height: 1.55;
    font-size: 14px;
    min-height: 100vh;
  }
  h1 { font-size: 25px; font-weight: 900; margin: 0 0 10px; color: #0f172a; line-height: 1.2; letter-spacing: -0.02em; }
  h2 { font-size: 18px; font-weight: 800; margin: 0 0 8px; color: #0f172a; letter-spacing: -0.01em; }
  h3 { font-size: 15px; font-weight: 700; margin: 0 0 6px; color: #334155; }
  p { margin: 0 0 10px; color: #475569; font-size: 14px; }
  strong { color: #b45309; font-weight: 800; }
  a { color: #94a3b8; text-decoration: none; }
  a[href] { display: inline-block; color: #4f46e5; text-decoration: underline; font-weight: 700; cursor: pointer; }
  a[href].portal-link { background: #4f46e5; color: #ffffff; text-decoration: none; padding: 9px 18px; border-radius: 10px; font-size: 13px; }
  .news-card, .alert-box, .portal-card, .flag-box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 16px; padding: 18px 20px; }
  .news-card { border-top: 3px solid #4f46e5; }
  .alert-box { border-left: 4px solid #f59e0b; background: #fef3c7; border-color: #fde68a; }
  .hero-bar { display: flex; align-items: center; justify-content: space-between; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 14px; padding: 12px 16px; margin-bottom: 12px; }
  .profile-row { display: flex; align-items: center; gap: 16px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 16px; padding: 16px; }
  img { border-radius: 14px; background: #e2e8f0; border: 1.5px solid #cbd5e1; }
  ul.checklist { background: #f8fafc; border: 1px solid #bbf7d0; border-left: 4px solid #10b981; border-radius: 14px; padding: 14px 18px 14px 36px; margin: 0; }
  ul.checklist li { margin-bottom: 6px; color: #1e293b; font-weight: 500; }
  div.checklist { background: #ffe4e6; border: 1.5px dashed #fb7185; border-radius: 14px; padding: 14px; color: #9f1239; }
  table { width: 100%; border-collapse: collapse; background: #f8fafc; border-radius: 14px; overflow: hidden; border: 1px solid #cbd5e1; }
  th { background: #4f46e5; color: #ffffff; text-transform: uppercase; font-size: 11px; letter-spacing: 0.06em; padding: 11px 14px; text-align: left; }
  td { padding: 11px 14px; border-top: 1px solid #cbd5e1; color: #334155; font-weight: 500; }
  .vault-form { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 16px; padding: 18px; display: flex; flex-direction: column; gap: 8px; }
  label { font-size: 12px; font-weight: 700; color: #475569; }
  input { background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 10px; padding: 8px 12px; color: #0f172a; font-size: 14px; font-weight: 600; }
  button { background: #10b981; color: #ffffff; border: none; border-radius: 10px; padding: 10px 18px; font-weight: 800; cursor: pointer; margin-top: 4px; font-size: 13px; }
  div.cta { display: inline-block; color: #9f1239; background: #ffe4e6; border: 1.5px dashed #fb7185; padding: 7px 14px; border-radius: 8px; font-size: 13px; font-weight: 600; }
  details { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 14px; padding: 14px 16px; }
  summary { font-weight: 800; color: #4f46e5; cursor: pointer; margin-bottom: 6px; }
  svg { border-radius: 10px; border: 1px solid #cbd5e1; }
`;

export const RESCUE_BASE_CSS = RESCUE_DARK_CSS;

export function getRescuePreviewCss(theme: 'dark' | 'light'): string {
  return theme === 'light' ? RESCUE_LIGHT_CSS : RESCUE_DARK_CSS;
}
