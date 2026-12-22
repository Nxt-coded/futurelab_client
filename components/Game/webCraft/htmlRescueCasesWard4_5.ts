import { HtmlRescueLevel } from './htmlRescueLevels';

/**
 * Ward 4 (Cases 31–40): Tables, Lists & Data Displays
 * Ward 5 (Cases 41–50): Semantic HTML5, SVG & Pro Audits
 */
export const RESCUE_CASES_WARD_4_5: HtmlRescueLevel[] = [
  // ── WARD 4: TABLES, LISTS & DATA DISPLAYS (Cases 31–40) ──────────────────
  {
    id: 31,
    wardId: 4,
    title: 'Missing Table Caption',
    siteName: 'Term Results',
    urlSlug: 'term-results',
    icon: '📊',
    bugType: 'Unattached Table Title',
    severity: 'Minor',
    symptom: 'The table title is floating inside a <p> above the table instead of a semantic <caption> inside <table>!',
    missionNote: 'Move the title inside <table> using <caption>Term 1 Robotics Scores</caption> and remove the <p>.',
    maxEdits: 2,
    quickChips: ['<caption>Term 1 Robotics Scores</caption>'],
    buggyHtml: `<p>Term 1 Robotics Scores</p>
<table>
  <thead>
    <tr><th>Student</th><th>Score</th></tr>
  </thead>
  <tbody>
    <tr><td>Chidi</td><td>98%</td></tr>
  </tbody>
</table>`,
    targetHtml: `<table>
  <caption>Term 1 Robotics Scores</caption>
  <thead>
    <tr><th>Student</th><th>Score</th></tr>
  </thead>
  <tbody>
    <tr><td>Chidi</td><td>98%</td></tr>
  </tbody>
</table>`,
    checks: [
      { id: 'c1', label: 'Add a <caption> inside <table>', selector: 'table > caption', minCount: 1, textNonEmpty: true },
      { id: 'c2', label: 'Remove the loose <p> above the table', selector: 'p', maxCount: 0 },
    ],
    hints: [
      '<caption> belongs as the very first child inside <table>!',
      'Delete line 1 (<p>...) and insert <caption>Term 1 Robotics Scores</caption> right after <table>.',
      'Start with:\n<table>\n  <caption>Term 1 Robotics Scores</caption>',
    ],
    referenceSolution: `<table>
  <caption>Term 1 Robotics Scores</caption>
  <thead>
    <tr><th>Student</th><th>Score</th></tr>
  </thead>
  <tbody>
    <tr><td>Chidi</td><td>98%</td></tr>
  </tbody>
</table>`,
  },
  {
    id: 32,
    wardId: 4,
    title: 'Lopsided Lunch Break Row',
    siteName: 'Camp Timetable',
    urlSlug: 'camp-timetable',
    icon: '🍱',
    bugType: 'Missing colspan Attribute',
    severity: 'Major',
    symptom: 'The "LUNCH BREAK" cell only covers 1 column, leaving an ugly empty gap on the right!',
    missionNote: 'Add colspan="2" to the LUNCH BREAK <td> cell so it stretches across both columns.',
    maxEdits: 1,
    quickChips: ['colspan="2"'],
    buggyHtml: `<table>
  <thead>
    <tr><th>Time</th><th>Activity</th></tr>
  </thead>
  <tbody>
    <tr><td>10:00</td><td>Python Arcade</td></tr>
    <tr><td>LUNCH BREAK</td></tr>
    <tr><td>13:00</td><td>HTML Rescue</td></tr>
  </tbody>
</table>`,
    targetHtml: `<table>
  <thead>
    <tr><th>Time</th><th>Activity</th></tr>
  </thead>
  <tbody>
    <tr><td>10:00</td><td>Python Arcade</td></tr>
    <tr><td colspan="2">LUNCH BREAK</td></tr>
    <tr><td>13:00</td><td>HTML Rescue</td></tr>
  </tbody>
</table>`,
    checks: [
      { id: 'c1', label: 'Stretch LUNCH BREAK across 2 columns with colspan="2"', selector: 'td[colspan="2"]', minCount: 1, textNonEmpty: true },
      { id: 'c2', label: 'Keep all 3 rows inside <tbody>', selector: 'tbody tr', minCount: 3 },
    ],
    hints: [
      'colspan="2" merges one cell across 2 columns!',
      'Change <td>LUNCH BREAK</td> on line 7 to <td colspan="2">LUNCH BREAK</td>.',
      'Line 7:\n    <tr><td colspan="2">LUNCH BREAK</td></tr>',
    ],
    referenceSolution: `<table>
  <thead>
    <tr><th>Time</th><th>Activity</th></tr>
  </thead>
  <tbody>
    <tr><td>10:00</td><td>Python Arcade</td></tr>
    <tr><td colspan="2">LUNCH BREAK</td></tr>
    <tr><td>13:00</td><td>HTML Rescue</td></tr>
  </tbody>
</table>`,
  },
  {
    id: 33,
    wardId: 4,
    title: 'Orphaned Table Rows',
    siteName: 'Sensor Specs',
    urlSlug: 'sensor-specs',
    icon: '📋',
    bugType: 'Missing <table> Wrapper',
    severity: 'Critical',
    symptom: 'The table rows are completely flattened into messy text because the outer <table> wrapper is missing!',
    missionNote: 'Replace <div class="grid">...</div> with <table>...</table>.',
    maxEdits: 2,
    quickChips: ['<table>', '</table>'],
    buggyHtml: `<div class="grid">
  <tr><th>Sensor</th><th>Range</th></tr>
  <tr><td>Ultrasonic</td><td>400 cm</td></tr>
</div>`,
    targetHtml: `<table>
  <tr><th>Sensor</th><th>Range</th></tr>
  <tr><td>Ultrasonic</td><td>400 cm</td></tr>
</table>`,
    checks: [
      { id: 'c1', label: 'Wrap rows inside <table>...</table>', selector: 'table tr', minCount: 2, balancedTag: 'table' },
      { id: 'c2', label: 'Remove the broken <div class="grid">', selector: 'div.grid', maxCount: 0 },
    ],
    hints: [
      'Browsers ignore <tr>, <th>, and <td> tags unless they live inside a <table>!',
      'Change <div class="grid"> to <table> and </div> to </table>.',
      'Replace line 1 with <table> and line 4 with </table>.',
    ],
    referenceSolution: `<table>
  <tr><th>Sensor</th><th>Range</th></tr>
  <tr><td>Ultrasonic</td><td>400 cm</td></tr>
</table>`,
  },
  {
    id: 34,
    wardId: 4,
    title: 'Broken Nested Sub-List',
    siteName: 'Curriculum Tree',
    urlSlug: 'curriculum-tree',
    icon: '🌳',
    bugType: 'Invalid Nested List Placement',
    severity: 'Major',
    symptom: 'The inner <ul> sub-list was placed as a sibling of <li> instead of nested INSIDE its parent <li>!',
    missionNote: 'Move the closing </li> of "Web Track" AFTER the nested </ul>.',
    maxEdits: 3,
    quickChips: ['</li>'],
    buggyHtml: `<ul class="checklist">
  <li>Web Track</li>
  <ul>
    <li>HTML5</li>
    <li>CSS3</li>
  </ul>
</ul>`,
    targetHtml: `<ul class="checklist">
  <li>Web Track
    <ul>
      <li>HTML5</li>
      <li>CSS3</li>
    </ul>
  </li>
</ul>`,
    checks: [
      { id: 'c1', label: 'Nest the inner <ul> directly inside a parent <li>', selector: 'ul > li > ul > li', minCount: 2 },
      { id: 'c2', label: 'No <ul> directly inside <ul> (invalid HTML)', selector: 'ul > ul', maxCount: 0 },
    ],
    hints: [
      'A sub-list <ul> must always sit INSIDE the parent <li>...</li>!',
      'Remove </li> at the end of line 2 and put </li> right after </ul> on line 6.',
      'Lines 2–7:\n  <li>Web Track\n    <ul>\n      <li>HTML5</li>\n      <li>CSS3</li>\n    </ul>\n  </li>',
    ],
    referenceSolution: `<ul class="checklist">
  <li>Web Track
    <ul>
      <li>HTML5</li>
      <li>CSS3</li>
    </ul>
  </li>
</ul>`,
  },
  {
    id: 35,
    wardId: 4,
    title: 'Glitched Coding Glossary',
    siteName: 'Dev Dictionary',
    urlSlug: 'dev-dictionary',
    icon: '📖',
    bugType: 'Wrong Definition List Tags',
    severity: 'Minor',
    symptom: 'The <dl> dictionary used <p> tags instead of <dt> (term) and <dd> (definition)!',
    missionNote: 'Replace the first <p> with <dt> and the second <p> with <dd>.',
    maxEdits: 2,
    quickChips: ['<dt>', '</dt>', '<dd>', '</dd>'],
    buggyHtml: `<section class="portal-card">
  <h2>Coding Glossary</h2>
  <dl>
    <p>Algorithm</p>
    <p>A step-by-step recipe a computer follows to solve a problem.</p>
  </dl>
</section>`,
    targetHtml: `<section class="portal-card">
  <h2>Coding Glossary</h2>
  <dl>
    <dt>Algorithm</dt>
    <dd>A step-by-step recipe a computer follows to solve a problem.</dd>
  </dl>
</section>`,
    checks: [
      { id: 'c1', label: 'Use <dt> for the term inside <dl>', selector: 'dl > dt', minCount: 1, textNonEmpty: true },
      { id: 'c2', label: 'Use <dd> for the definition inside <dl>', selector: 'dl > dd', minCount: 1, textNonEmpty: true },
      { id: 'c3', label: 'No <p> tags remaining inside <dl>', selector: 'dl p', maxCount: 0 },
    ],
    hints: [
      'Inside <dl> (Definition List), <dt> is the Term and <dd> is its Description!',
      'Change line 4 to <dt>Algorithm</dt> and line 5 to <dd>...</dd>.',
      'Lines 4–5:\n    <dt>Algorithm</dt>\n    <dd>A step-by-step recipe a computer follows to solve a problem.</dd>',
    ],
    referenceSolution: `<section class="portal-card">
  <h2>Coding Glossary</h2>
  <dl>
    <dt>Algorithm</dt>
    <dd>A step-by-step recipe a computer follows to solve a problem.</dd>
  </dl>
</section>`,
  },
  {
    id: 36,
    wardId: 4,
    title: 'Broken Download Bar',
    siteName: 'App Updater',
    urlSlug: 'app-updater',
    icon: '⬇️',
    bugType: 'Missing Progress Attributes',
    severity: 'Minor',
    symptom: 'The download bar is spinning endlessly because value="75" and max="100" were misnamed as percent="75"!',
    missionNote: 'Replace percent="75" with value="75" max="100" on the <progress> bar.',
    maxEdits: 1,
    quickChips: ['value="75"', 'max="100"'],
    buggyHtml: `<section class="portal-card">
  <h2>Downloading Offline Pack (75%)</h2>
  <progress percent="75"></progress>
</section>`,
    targetHtml: `<section class="portal-card">
  <h2>Downloading Offline Pack (75%)</h2>
  <progress value="75" max="100"></progress>
</section>`,
    checks: [
      { id: 'c1', label: 'Set value="75" and max="100" on <progress>', selector: 'progress[value="75"][max="100"]', minCount: 1 },
      { id: 'c2', label: 'Remove the invalid percent attribute', rawForbidRegex: /\bpercent\s*=/i },
    ],
    hints: [
      '<progress> uses value="..." and max="..." (never percent="...")!',
      'Change <progress percent="75"></progress> to <progress value="75" max="100"></progress>.',
      'Line 3:\n  <progress value="75" max="100"></progress>',
    ],
    referenceSolution: `<section class="portal-card">
  <h2>Downloading Offline Pack (75%)</h2>
  <progress value="75" max="100"></progress>
</section>`,
  },
  {
    id: 37,
    wardId: 4,
    title: 'Unwarned Low Battery Meter',
    siteName: 'Drone Telemetry',
    urlSlug: 'drone-battery',
    icon: '🔋',
    bugType: 'Missing Meter Thresholds',
    severity: 'Major',
    symptom: 'The drone battery is at 18% but the <meter> doesn’t warn red/amber because min, max, and low thresholds are missing!',
    missionNote: 'Add min="0" max="100" low="25" high="75" optimum="90" to the <meter> tag.',
    maxEdits: 1,
    quickChips: ['min="0" max="100"', 'low="25" high="75" optimum="90"'],
    buggyHtml: `<section class="portal-card">
  <h2>Solar Drone Battery: 18%</h2>
  <meter value="18"></meter>
</section>`,
    targetHtml: `<section class="portal-card">
  <h2>Solar Drone Battery: 18%</h2>
  <meter value="18" min="0" max="100" low="25" high="75" optimum="90"></meter>
</section>`,
    checks: [
      { id: 'c1', label: 'Set min="0" and max="100" on <meter>', selector: 'meter[min="0"][max="100"]', minCount: 1 },
      { id: 'c2', label: 'Set low="25" threshold on <meter>', selector: 'meter[low="25"]', minCount: 1 },
      { id: 'c3', label: 'Set optimum="90" on <meter>', selector: 'meter[optimum="90"]', minCount: 1 },
    ],
    hints: [
      '<meter> colors itself automatically when you tell it min, max, low, high, and optimum!',
      'Update line 3 with min="0" max="100" low="25" high="75" optimum="90".',
      'Line 3:\n  <meter value="18" min="0" max="100" low="25" high="75" optimum="90"></meter>',
    ],
    referenceSolution: `<section class="portal-card">
  <h2>Solar Drone Battery: 18%</h2>
  <meter value="18" min="0" max="100" low="25" high="75" optimum="90"></meter>
</section>`,
  },
  {
    id: 38,
    wardId: 4,
    title: 'Missing Table Footer',
    siteName: 'Club Budget',
    urlSlug: 'club-budget',
    icon: '💰',
    bugType: 'Missing <tfoot> Section',
    severity: 'Minor',
    symptom: 'The "Total" summary row is mixed into <tbody> instead of its own semantic <tfoot> section!',
    missionNote: 'Close </tbody> before the Total row and wrap the Total row inside <tfoot>...</tfoot>.',
    maxEdits: 5,
    quickChips: ['</tbody>', '<tfoot>', '</tfoot>'],
    buggyHtml: `<table>
  <thead>
    <tr><th>Item</th><th>Cost</th></tr>
  </thead>
  <tbody>
    <tr><td>Micro:bit Kit</td><td>₦15,000</td></tr>
    <tr><th>Total</th><th>₦15,000</th></tr>
  </tbody>
</table>`,
    targetHtml: `<table>
  <thead>
    <tr><th>Item</th><th>Cost</th></tr>
  </thead>
  <tbody>
    <tr><td>Micro:bit Kit</td><td>₦15,000</td></tr>
  </tbody>
  <tfoot>
    <tr><th>Total</th><th>₦15,000</th></tr>
  </tfoot>
</table>`,
    checks: [
      { id: 'c1', label: 'Place the Total row inside <tfoot>', selector: 'table tfoot tr', minCount: 1 },
      { id: 'c2', label: 'Keep data row inside <tbody>', selector: 'table tbody td', minCount: 2 },
    ],
    hints: [
      'Tables have 3 semantic zones: <thead> (headers), <tbody> (data), and <tfoot> (totals)!',
      'Close </tbody> right after the Micro:bit row, then wrap the Total <tr> inside <tfoot>...</tfoot>.',
      'Move <tr><th>Total</th><th>₦15,000</th></tr> into <tfoot>...</tfoot> right below </tbody>.',
    ],
    referenceSolution: `<table>
  <thead>
    <tr><th>Item</th><th>Cost</th></tr>
  </thead>
  <tbody>
    <tr><td>Micro:bit Kit</td><td>₦15,000</td></tr>
  </tbody>
  <tfoot>
    <tr><th>Total</th><th>₦15,000</th></tr>
  </tfoot>
</table>`,
  },
  {
    id: 39,
    wardId: 4,
    title: 'Broken Breadcrumb Trail',
    siteName: 'Course Docs',
    urlSlug: 'breadcrumb-nav',
    icon: '🧭',
    bugType: 'Missing <nav> Landmark',
    severity: 'Minor',
    symptom: 'Screen readers cannot recognize this breadcrumb trail because it uses a plain <div> instead of <nav aria-label="Breadcrumb">!',
    missionNote: 'Change <div class="crumbs">...</div> to <nav aria-label="Breadcrumb">...</nav>.',
    maxEdits: 2,
    quickChips: ['<nav aria-label="Breadcrumb">', '</nav>'],
    buggyHtml: `<div class="crumbs">
  <a href="#home">Home</a> /
  <a href="#web">Web Track</a> /
  <span>HTML Rescue</span>
</div>`,
    targetHtml: `<nav aria-label="Breadcrumb">
  <a href="#home">Home</a> /
  <a href="#web">Web Track</a> /
  <span>HTML Rescue</span>
</nav>`,
    checks: [
      { id: 'c1', label: 'Use <nav aria-label="Breadcrumb">', selector: 'nav[aria-label="Breadcrumb"]', minCount: 1, balancedTag: 'nav' },
      { id: 'c2', label: 'Remove the generic <div class="crumbs">', selector: 'div.crumbs', maxCount: 0 },
    ],
    hints: [
      'Navigation menus and breadcrumbs belong in <nav aria-label="..."> so assistive tech can jump straight to them!',
      'Change <div class="crumbs"> to <nav aria-label="Breadcrumb"> and </div> to </nav>.',
      'Line 1: <nav aria-label="Breadcrumb">\nLine 5: </nav>',
    ],
    referenceSolution: `<nav aria-label="Breadcrumb">
  <a href="#home">Home</a> /
  <a href="#web">Web Track</a> /
  <span>HTML Rescue</span>
</nav>`,
  },
  {
    id: 40,
    wardId: 4,
    title: 'Unreadable Machine Date',
    siteName: 'Launch Countdown',
    urlSlug: 'launch-date',
    icon: '⏰',
    bugType: 'Missing <time datetime>',
    severity: 'Minor',
    symptom: 'Calendar apps cannot read the launch date because it uses <span> instead of <time datetime="2026-12-22">!',
    missionNote: 'Replace <span>Dec 22, 2026</span> with <time datetime="2026-12-22">Dec 22, 2026</time>.',
    maxEdits: 1,
    quickChips: ['<time datetime="2026-12-22">', '</time>'],
    buggyHtml: `<article class="news-card">
  <h2>FutureLab Expo</h2>
  <p>Kickoff Date: <span>Dec 22, 2026</span></p>
</article>`,
    targetHtml: `<article class="news-card">
  <h2>FutureLab Expo</h2>
  <p>Kickoff Date: <time datetime="2026-12-22">Dec 22, 2026</time></p>
</article>`,
    checks: [
      { id: 'c1', label: 'Use <time datetime="2026-12-22">', selector: 'time[datetime="2026-12-22"]', minCount: 1, textNonEmpty: true },
      { id: 'c2', label: 'Remove the plain <span>', selector: 'span', maxCount: 0 },
    ],
    hints: [
      'The HTML5 <time datetime="YYYY-MM-DD"> tag lets both humans AND computers read dates cleanly!',
      'Change <span>Dec 22, 2026</span> to <time datetime="2026-12-22">Dec 22, 2026</time>.',
      'Line 3:\n  <p>Kickoff Date: <time datetime="2026-12-22">Dec 22, 2026</time></p>',
    ],
    referenceSolution: `<article class="news-card">
  <h2>FutureLab Expo</h2>
  <p>Kickoff Date: <time datetime="2026-12-22">Dec 22, 2026</time></p>
</article>`,
  },

  // ── WARD 5: SEMANTIC HTML5, SVG & PRO AUDITS (Cases 41–50) ───────────────
  {
    id: 41,
    wardId: 5,
    title: 'Soup of Divs Cleanup',
    siteName: 'Academy Home',
    urlSlug: 'semantic-home',
    icon: '🏛️',
    bugType: 'Non-Semantic Div Soup',
    severity: 'Major',
    symptom: 'Every landmark on this homepage is a generic <div> — search engines and screen readers are totally lost!',
    missionNote: 'Convert div.top -> <header>, div.body -> <main>, and div.bottom -> <footer>.',
    maxEdits: 3,
    quickChips: ['<header>', '</header>', '<main>', '</main>', '<footer>', '</footer>'],
    buggyHtml: `<div class="top"><h1>FutureLab</h1></div>
<div class="body"><p>Hands-on coding for young inventors.</p></div>
<div class="bottom"><p>© 2026 FutureLab</p></div>`,
    targetHtml: `<header><h1>FutureLab</h1></header>
<main><p>Hands-on coding for young inventors.</p></main>
<footer><p>© 2026 FutureLab</p></footer>`,
    checks: [
      { id: 'c1', label: 'Use <header> for the top banner', selector: 'header h1', minCount: 1 },
      { id: 'c2', label: 'Use <main> for the primary content', selector: 'main p', minCount: 1 },
      { id: 'c3', label: 'Use <footer> for the copyright bar', selector: 'footer', minCount: 1, textNonEmpty: true },
    ],
    hints: [
      'Replace generic <div> landmarks with <header>, <main>, and <footer>!',
      'Line 1 -> <header>...</header>, Line 2 -> <main>...</main>, Line 3 -> <footer>...</footer>.',
      '<header><h1>FutureLab</h1></header>\n<main><p>Hands-on coding for young inventors.</p></main>\n<footer><p>© 2026 FutureLab</p></footer>',
    ],
    referenceSolution: `<header><h1>FutureLab</h1></header>
<main><p>Hands-on coding for young inventors.</p></main>
<footer><p>© 2026 FutureLab</p></footer>`,
  },
  {
    id: 42,
    wardId: 5,
    title: 'Broken SVG Traffic Light',
    siteName: 'Smart City Lab',
    urlSlug: 'svg-traffic',
    icon: '🚦',
    bugType: 'Overlapping SVG Circles',
    severity: 'Major',
    symptom: 'All 3 traffic light bulbs are stacked on top of each other at cy="30" so only the green light shows!',
    missionNote: 'Keep Red at cy="30", move Yellow to cy="75", and move Green to cy="120".',
    maxEdits: 2,
    quickChips: ['cy="75"', 'cy="120"'],
    buggyHtml: `<div class="flag-box">
  <h2>Smart Traffic Light</h2>
  <svg width="80" height="150" viewBox="0 0 80 150">
    <rect x="10" y="5" width="60" height="140" rx="14" fill="#1e293b" />
    <circle cx="40" cy="30" r="16" fill="#ef4444" />
    <circle cx="40" cy="30" r="16" fill="#facc15" />
    <circle cx="40" cy="30" r="16" fill="#22c55e" />
  </svg>
</div>`,
    targetHtml: `<div class="flag-box">
  <h2>Smart Traffic Light</h2>
  <svg width="80" height="150" viewBox="0 0 80 150">
    <rect x="10" y="5" width="60" height="140" rx="14" fill="#1e293b" />
    <circle cx="40" cy="30" r="16" fill="#ef4444" />
    <circle cx="40" cy="75" r="16" fill="#facc15" />
    <circle cx="40" cy="120" r="16" fill="#22c55e" />
  </svg>
</div>`,
    checks: [
      { id: 'c1', label: 'Red bulb at cy="30"', selector: 'svg circle[cy="30"][fill="#ef4444"]', minCount: 1 },
      { id: 'c2', label: 'Yellow bulb at cy="75"', selector: 'svg circle[cy="75"][fill="#facc15"]', minCount: 1 },
      { id: 'c3', label: 'Green bulb at cy="120"', selector: 'svg circle[cy="120"][fill="#22c55e"]', minCount: 1 },
    ],
    hints: [
      'In SVG, cy controls the vertical center of a <circle>!',
      'Change the Yellow circle to cy="75" and the Green circle to cy="120".',
      'Lines 6–7:\n    <circle cx="40" cy="75" r="16" fill="#facc15" />\n    <circle cx="40" cy="120" r="16" fill="#22c55e" />',
    ],
    referenceSolution: `<div class="flag-box">
  <h2>Smart Traffic Light</h2>
  <svg width="80" height="150" viewBox="0 0 80 150">
    <rect x="10" y="5" width="60" height="140" rx="14" fill="#1e293b" />
    <circle cx="40" cy="30" r="16" fill="#ef4444" />
    <circle cx="40" cy="75" r="16" fill="#facc15" />
    <circle cx="40" cy="120" r="16" fill="#22c55e" />
  </svg>
</div>`,
  },
  {
    id: 43,
    wardId: 5,
    title: 'One-Eyed SVG Robot',
    siteName: 'Bot Designer',
    urlSlug: 'svg-robot',
    icon: '🤖',
    bugType: 'Duplicate SVG Eye Coordinates',
    severity: 'Minor',
    symptom: 'Our SVG robot looks like a cyclops because BOTH eyes are drawn at cx="45"!',
    missionNote: 'Move the second eye <circle> horizontally from cx="45" to cx="95".',
    maxEdits: 1,
    quickChips: ['cx="95"'],
    buggyHtml: `<div class="flag-box">
  <h2>Kibo Vector Face</h2>
  <svg width="140" height="100" viewBox="0 0 140 100">
    <rect x="15" y="12" width="110" height="76" rx="18" fill="#4f46e5" />
    <circle cx="45" cy="44" r="10" fill="#38bdf8" />
    <circle cx="45" cy="44" r="10" fill="#38bdf8" />
    <rect x="46" y="66" width="48" height="8" rx="4" fill="#e2e8f0" />
  </svg>
</div>`,
    targetHtml: `<div class="flag-box">
  <h2>Kibo Vector Face</h2>
  <svg width="140" height="100" viewBox="0 0 140 100">
    <rect x="15" y="12" width="110" height="76" rx="18" fill="#4f46e5" />
    <circle cx="45" cy="44" r="10" fill="#38bdf8" />
    <circle cx="95" cy="44" r="10" fill="#38bdf8" />
    <rect x="46" y="66" width="48" height="8" rx="4" fill="#e2e8f0" />
  </svg>
</div>`,
    checks: [
      { id: 'c1', label: 'Left eye at cx="45"', selector: 'svg circle[cx="45"]', minCount: 1, maxCount: 1 },
      { id: 'c2', label: 'Right eye moved to cx="95"', selector: 'svg circle[cx="95"]', minCount: 1 },
    ],
    hints: [
      'cx sets the horizontal position of an SVG circle.',
      'Change the second <circle> on line 6 from cx="45" to cx="95".',
      'Line 6:\n    <circle cx="95" cy="44" r="10" fill="#38bdf8" />',
    ],
    referenceSolution: `<div class="flag-box">
  <h2>Kibo Vector Face</h2>
  <svg width="140" height="100" viewBox="0 0 140 100">
    <rect x="15" y="12" width="110" height="76" rx="18" fill="#4f46e5" />
    <circle cx="45" cy="44" r="10" fill="#38bdf8" />
    <circle cx="95" cy="44" r="10" fill="#38bdf8" />
    <rect x="46" y="66" width="48" height="8" rx="4" fill="#e2e8f0" />
  </svg>
</div>`,
  },
  {
    id: 44,
    wardId: 5,
    title: 'Collapsed SVG Bar Chart',
    siteName: 'Analytics Studio',
    urlSlug: 'svg-chart',
    icon: '📈',
    bugType: 'Stacked SVG Bars',
    severity: 'Major',
    symptom: 'All 3 progress bars in the SVG chart are piled at x="20" instead of spaced side-by-side!',
    missionNote: 'Keep Bar 1 at x="20", move Bar 2 to x="80", and move Bar 3 to x="140".',
    maxEdits: 2,
    quickChips: ['x="80"', 'x="140"'],
    buggyHtml: `<div class="flag-box">
  <h2>Weekly XP Chart</h2>
  <svg width="200" height="120" viewBox="0 0 200 120">
    <rect x="20" y="60" width="40" height="50" rx="6" fill="#6366f1" />
    <rect x="20" y="35" width="40" height="75" rx="6" fill="#38bdf8" />
    <rect x="20" y="15" width="40" height="95" rx="6" fill="#10b981" />
  </svg>
</div>`,
    targetHtml: `<div class="flag-box">
  <h2>Weekly XP Chart</h2>
  <svg width="200" height="120" viewBox="0 0 200 120">
    <rect x="20" y="60" width="40" height="50" rx="6" fill="#6366f1" />
    <rect x="80" y="35" width="40" height="75" rx="6" fill="#38bdf8" />
    <rect x="140" y="15" width="40" height="95" rx="6" fill="#10b981" />
  </svg>
</div>`,
    checks: [
      { id: 'c1', label: 'Bar 1 at x="20"', selector: 'svg rect[x="20"]', minCount: 1 },
      { id: 'c2', label: 'Bar 2 moved to x="80"', selector: 'svg rect[x="80"]', minCount: 1 },
      { id: 'c3', label: 'Bar 3 moved to x="140"', selector: 'svg rect[x="140"]', minCount: 1 },
    ],
    hints: [
      'Each bar is width="40" plus 20px spacing = 60px apart!',
      'Change line 5 to x="80" and line 6 to x="140".',
      'Lines 5–6:\n    <rect x="80" y="35" width="40" height="75" rx="6" fill="#38bdf8" />\n    <rect x="140" y="15" width="40" height="95" rx="6" fill="#10b981" />',
    ],
    referenceSolution: `<div class="flag-box">
  <h2>Weekly XP Chart</h2>
  <svg width="200" height="120" viewBox="0 0 200 120">
    <rect x="20" y="60" width="40" height="50" rx="6" fill="#6366f1" />
    <rect x="80" y="35" width="40" height="75" rx="6" fill="#38bdf8" />
    <rect x="140" y="15" width="40" height="95" rx="6" fill="#10b981" />
  </svg>
</div>`,
  },
  {
    id: 45,
    wardId: 5,
    title: 'Hidden Site Navigation',
    siteName: 'Starter Navbar',
    urlSlug: 'starter-nav',
    icon: '🧭',
    bugType: 'Div Navbar Instead of <nav>',
    severity: 'Minor',
    symptom: 'The main navigation bar is trapped in a plain <div> and one link is missing href!',
    missionNote: 'Change <div class="nav"> to <nav> and add href="#contact" to the Contact link.',
    maxEdits: 3,
    quickChips: ['<nav>', '</nav>', 'href="#contact"'],
    buggyHtml: `<header class="hero-bar">
  <strong>FutureLab</strong>
  <div class="nav">
    <a href="#courses">Courses</a>
    <a href="#labs">Labs</a>
    <a>Contact</a>
  </div>
</header>`,
    targetHtml: `<header class="hero-bar">
  <strong>FutureLab</strong>
  <nav>
    <a href="#courses">Courses</a>
    <a href="#labs">Labs</a>
    <a href="#contact">Contact</a>
  </nav>
</header>`,
    checks: [
      { id: 'c1', label: 'Use semantic <nav> inside <header>', selector: 'header nav', minCount: 1, balancedTag: 'nav' },
      { id: 'c2', label: 'All 3 links have valid href attributes', selector: 'nav a[href]', minCount: 3 },
      { id: 'c3', label: 'Contact link points to #contact', selector: 'a[href="#contact"]', minCount: 1 },
    ],
    hints: [
      'Wrap navigation links inside <nav>...</nav>, and every <a> needs an href="..."!',
      'Change <div class="nav">...</div> to <nav>...</nav> and <a>Contact</a> to <a href="#contact">Contact</a>.',
      'Replace <div class="nav"> with <nav>, </div> with </nav>, and <a>Contact</a> with <a href="#contact">Contact</a>.',
    ],
    referenceSolution: `<header class="hero-bar">
  <strong>FutureLab</strong>
  <nav>
    <a href="#courses">Courses</a>
    <a href="#labs">Labs</a>
    <a href="#contact">Contact</a>
  </nav>
</header>`,
  },
  {
    id: 46,
    wardId: 5,
    title: 'Unstructured Blog Card',
    siteName: 'Student Stories',
    urlSlug: 'student-story',
    icon: '🗞️',
    bugType: 'Missing <article> Semantics',
    severity: 'Minor',
    symptom: 'This standalone news post uses generic <div> tags instead of <article> and <footer>!',
    missionNote: 'Change <div class="news-card"> to <article class="news-card"> and <div class="author"> to <footer>.',
    maxEdits: 3,
    quickChips: ['<article class="news-card">', '</article>', '<footer>', '</footer>'],
    buggyHtml: `<div class="news-card">
  <h2>How We Built a Solar Car</h2>
  <p>Our JSS 2 team wired twin solar cells to power a 3D-printed chassis.</p>
  <div class="author">By Zainab · 3 min read</div>
</div>`,
    targetHtml: `<article class="news-card">
  <h2>How We Built a Solar Car</h2>
  <p>Our JSS 2 team wired twin solar cells to power a 3D-printed chassis.</p>
  <footer>By Zainab · 3 min read</footer>
</article>`,
    checks: [
      { id: 'c1', label: 'Wrap the blog post in <article>', selector: 'article.news-card', minCount: 1, balancedTag: 'article' },
      { id: 'c2', label: 'Put the author line inside <footer>', selector: 'article footer', minCount: 1, textNonEmpty: true },
      { id: 'c3', label: 'Remove generic <div class="author">', selector: 'div.author', maxCount: 0 },
    ],
    hints: [
      'Self-contained posts belong in <article>, and bylines belong in <footer>!',
      'Change outer <div>...</div> to <article class="news-card">...</article> and author <div> to <footer>.',
      'Replace outer div with article and inner <div class="author"> with <footer>.',
    ],
    referenceSolution: `<article class="news-card">
  <h2>How We Built a Solar Car</h2>
  <p>Our JSS 2 team wired twin solar cells to power a 3D-printed chassis.</p>
  <footer>By Zainab · 3 min read</footer>
</article>`,
  },
  {
    id: 47,
    wardId: 5,
    title: 'Silent Icon Button',
    siteName: 'Accessibility Audit',
    urlSlug: 'a11y-button',
    icon: '♿',
    bugType: 'Missing aria-label',
    severity: 'Major',
    symptom: 'A screen reader only announces "Button" with no name because the icon-only search button lacks an aria-label!',
    missionNote: 'Add aria-label="Search courses" to the <button> element.',
    maxEdits: 1,
    quickChips: ['aria-label="Search courses"'],
    buggyHtml: `<div class="hero-bar">
  <input type="text" placeholder="Search lessons..." />
  <button type="button">🔍</button>
</div>`,
    targetHtml: `<div class="hero-bar">
  <input type="text" placeholder="Search lessons..." />
  <button type="button" aria-label="Search courses">🔍</button>
</div>`,
    checks: [
      { id: 'c1', label: 'Add a descriptive aria-label on the icon button', selector: 'button[aria-label]', minCount: 1, attr: 'aria-label', attrRegex: /\S{4,}/ },
    ],
    hints: [
      'When a button only contains an icon or emoji, add aria-label="Describe action" for screen readers!',
      'Add aria-label="Search courses" inside the <button> tag on line 3.',
      'Line 3:\n  <button type="button" aria-label="Search courses">🔍</button>',
    ],
    referenceSolution: `<div class="hero-bar">
  <input type="text" placeholder="Search lessons..." />
  <button type="button" aria-label="Search courses">🔍</button>
</div>`,
  },
  {
    id: 48,
    wardId: 5,
    title: 'Double Accordion Meltdown',
    siteName: 'Help Docs',
    urlSlug: 'accordion-duo',
    icon: '🗂️',
    bugType: 'Unclosed <details> & Missing <summary>',
    severity: 'Major',
    symptom: 'The first <details> was never closed so the second question got swallowed inside it, AND the second uses <p> instead of <summary>!',
    missionNote: 'Add </details> after the first answer and change <p>Is it offline?</p> to <summary>Is it offline?</summary>.',
    maxEdits: 6,
    quickChips: ['</details>', '<summary>', '</summary>'],
    buggyHtml: `<section>
  <details open>
    <summary>What will I build?</summary>
    <p>Real webpages, robots, and Python games!</p>
  <details open>
    <p>Is it offline?</p>
    <p>Yes, 100% offline-ready!</p>
  </details>
</section>`,
    targetHtml: `<section>
  <details open>
    <summary>What will I build?</summary>
    <p>Real webpages, robots, and Python games!</p>
  </details>
  <details open>
    <summary>Is it offline?</summary>
    <p>Yes, 100% offline-ready!</p>
  </details>
</section>`,
    checks: [
      { id: 'c1', label: 'Close both <details> tags properly (2 open, 2 close)', balancedTag: 'details' },
      { id: 'c2', label: 'Both <details> have a <summary> heading', selector: 'details > summary', minCount: 2, textNonEmpty: true },
      { id: 'c3', label: 'No nested <details> inside <details>', selector: 'details details', maxCount: 0 },
    ],
    hints: [
      'Count the <details> tags: two open, but only ONE </details> closes!',
      'Insert </details> right before the second <details open>, and turn <p>Is it offline?</p> into <summary>Is it offline?</summary>.',
      'Add </details> on line 5 and change line 6 to <summary>Is it offline?</summary>.',
    ],
    referenceSolution: `<section>
  <details open>
    <summary>What will I build?</summary>
    <p>Real webpages, robots, and Python games!</p>
  </details>
  <details open>
    <summary>Is it offline?</summary>
    <p>Yes, 100% offline-ready!</p>
  </details>
</section>`,
  },
  {
    id: 49,
    wardId: 5,
    title: 'Triple Checkout Emergency!',
    siteName: 'Lab Store Checkout',
    urlSlug: 'store-checkout',
    icon: '🛒',
    bugType: 'Multi-Bug Form Audit',
    severity: 'Critical',
    symptom: '3 critical bugs in one form: PIN is exposed as text, PIN isn’t required, and the Pay button has type="reset"!',
    missionNote: 'Change the PIN input to type="password" with required, and fix the button to type="submit".',
    maxEdits: 2,
    quickChips: ['type="password"', 'required', 'type="submit"'],
    buggyHtml: `<form class="vault-form">
  <h2>Kit Checkout</h2>
  <label>Secret PIN</label>
  <input type="text" value="4821" />
  <button type="reset">Confirm Order</button>
</form>`,
    targetHtml: `<form class="vault-form">
  <h2>Kit Checkout</h2>
  <label>Secret PIN</label>
  <input type="password" value="4821" required />
  <button type="submit">Confirm Order</button>
</form>`,
    checks: [
      { id: 'c1', label: 'Mask the PIN with type="password"', selector: 'input[type="password"]', minCount: 1 },
      { id: 'c2', label: 'Mark the PIN input as required', selector: 'input[type="password"][required]', minCount: 1 },
      { id: 'c3', label: 'Fix button to type="submit"', selector: 'button[type="submit"]', minCount: 1 },
    ],
    hints: [
      'Line 4 needs type="password" AND required.',
      'Line 5 needs type="submit" instead of type="reset"!',
      'Lines 4–5:\n  <input type="password" value="4821" required />\n  <button type="submit">Confirm Order</button>',
    ],
    referenceSolution: `<form class="vault-form">
  <h2>Kit Checkout</h2>
  <label>Secret PIN</label>
  <input type="password" value="4821" required />
  <button type="submit">Confirm Order</button>
</form>`,
  },
  {
    id: 50,
    wardId: 5,
    title: 'Grand Finale: Crashed School Portal',
    siteName: 'FutureLab Academy Portal',
    urlSlug: 'academy-portal',
    icon: '🏆',
    bugType: 'Full-Page HTML5 Rescue',
    severity: 'Critical',
    symptom: 'FINAL BOSS! 4 bugs crashed the school portal: unclosed <h1>, broken link=, fake <div class="cta">, and missing <footer>!',
    missionNote: 'Close </h1>, fix link="#tracks" to href="#tracks", turn <div class="cta"> into <button class="cta">, and turn <div class="end"> into <footer>.',
    maxEdits: 4,
    quickChips: ['</h1>', 'href="#tracks"', '<button class="cta">', '</button>', '<footer>', '</footer>'],
    buggyHtml: `<header class="hero-bar">
  <h1>FutureLab Portal
  <a link="#tracks" class="portal-link">Explore Tracks</a>
</header>
<main id="tracks" class="portal-card">
  <h2>Ready to Build?</h2>
  <div class="cta">Start Coding</div>
</main>
<div class="end">© 2026 FutureLab Academy</div>`,
    targetHtml: `<header class="hero-bar">
  <h1>FutureLab Portal</h1>
  <a href="#tracks" class="portal-link">Explore Tracks</a>
</header>
<main id="tracks" class="portal-card">
  <h2>Ready to Build?</h2>
  <button class="cta">Start Coding</button>
</main>
<footer>© 2026 FutureLab Academy</footer>`,
    checks: [
      { id: 'c1', label: 'Close the <h1> heading properly', balancedTag: 'h1' },
      { id: 'c2', label: 'Fix broken link= to href="#tracks"', selector: 'a[href="#tracks"]', minCount: 1, rawForbidRegex: /\blink\s*=/i },
      { id: 'c3', label: 'Convert fake <div class="cta"> to <button class="cta">', selector: 'button.cta', minCount: 1, textNonEmpty: true },
      { id: 'c4', label: 'Use semantic <footer> at the bottom', selector: 'footer', minCount: 1, textNonEmpty: true },
    ],
    hints: [
      'Fix 1 (Line 2): Add </h1>. Fix 2 (Line 3): Change link= to href=.',
      'Fix 3 (Line 7): Change <div class="cta">...</div> to <button class="cta">...</button>. Fix 4 (Line 9): Change <div class="end"> to <footer>.',
      'Line 2: <h1>FutureLab Portal</h1>\nLine 3: <a href="#tracks" class="portal-link">Explore Tracks</a>\nLine 7: <button class="cta">Start Coding</button>\nLine 9: <footer>© 2026 FutureLab Academy</footer>',
    ],
    referenceSolution: `<header class="hero-bar">
  <h1>FutureLab Portal</h1>
  <a href="#tracks" class="portal-link">Explore Tracks</a>
</header>
<main id="tracks" class="portal-card">
  <h2>Ready to Build?</h2>
  <button class="cta">Start Coding</button>
</main>
<footer>© 2026 FutureLab Academy</footer>`,
  },
];
