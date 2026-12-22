import { HtmlRescueLevel } from './htmlRescueLevels';

const MARS_ROVER_SVG =
  "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='90' viewBox='0 0 140 90'%3E%3Crect width='140' height='90' rx='14' fill='%237c2d12'/%3E%3Ccircle cx='112' cy='22' r='12' fill='%23fb923c' opacity='0.6'/%3E%3Crect x='36' y='34' width='64' height='26' rx='6' fill='%23e2e8f0'/%3E%3Ccircle cx='48' cy='68' r='10' fill='%231e293b' stroke='%2394a3b8' stroke-width='3'/%3E%3Ccircle cx='88' cy='68' r='10' fill='%231e293b' stroke='%2394a3b8' stroke-width='3'/%3E%3Cline x1='70' y1='16' x2='70' y2='34' stroke='%23cbd5e1' stroke-width='4'/%3E%3Crect x='62' y='12' width='18' height='10' rx='3' fill='%2338bdf8'/%3E%3C/svg%3E";

/**
 * Ward 2 (Cases 11–20): Text, Links & Media Repairs
 * Ward 3 (Cases 21–30): Forms & Input Security
 */
export const RESCUE_CASES_WARD_2_3: HtmlRescueLevel[] = [
  // ── WARD 2: TEXT, LINKS & MEDIA (Cases 11–20) ────────────────────────────
  {
    id: 11,
    wardId: 2,
    title: 'Runaway Italic Story',
    siteName: 'Campus Chronicle',
    urlSlug: 'campus-chronicle',
    icon: '✍️',
    bugType: 'Unclosed Emphasis Tag',
    severity: 'Minor',
    symptom: 'Only "Breaking:" should be italic — right now the entire paragraph is slanted!',
    missionNote: 'Close the <em> tag right after "Breaking:" with </em>.',
    maxEdits: 1,
    quickChips: ['</em>'],
    buggyHtml: `<article class="news-card">
  <h2>Science Fair Winners</h2>
  <p><em>Breaking: Team Solar built a working water purifier using recycled sensors.</p>
</article>`,
    targetHtml: `<article class="news-card">
  <h2>Science Fair Winners</h2>
  <p><em>Breaking:</em> Team Solar built a working water purifier using recycled sensors.</p>
</article>`,
    checks: [
      { id: 'c1', label: 'Close the <em> tag properly (<em>...</em>)', balancedTag: 'em' },
      { id: 'c2', label: 'Only italicize "Breaking:" inside <em>', rawRegex: /<em>\s*Breaking:?\s*<\/em>/i },
      { id: 'c3', label: 'Keep the full sentence inside <p>', selector: 'p', minCount: 1, textNonEmpty: true },
    ],
    hints: [
      'Line 3 opens <em> before Breaking: but never closes it.',
      'Add </em> right after Breaking: on line 3.',
      'Line 3:\n  <p><em>Breaking:</em> Team Solar built a working water purifier using recycled sensors.</p>',
    ],
    referenceSolution: `<article class="news-card">
  <h2>Science Fair Winners</h2>
  <p><em>Breaking:</em> Team Solar built a working water purifier using recycled sensors.</p>
</article>`,
  },
  {
    id: 12,
    wardId: 2,
    title: 'Upside-Down Headings',
    siteName: 'Tech Blog',
    urlSlug: 'tech-blog',
    icon: '📐',
    bugType: 'Broken Heading Hierarchy',
    severity: 'Minor',
    symptom: 'The main page title is tiny (<h4>) while the small subtitle is GIANT (<h1>)!',
    missionNote: 'Swap the tags so "FutureLab Robotics" is <h1> and "Weekly Newsletter" is <h3>.',
    maxEdits: 2,
    quickChips: ['<h1>', '</h1>', '<h3>', '</h3>'],
    buggyHtml: `<article class="news-card">
  <h4>FutureLab Robotics</h4>
  <h1>Weekly Newsletter</h1>
  <p>Discover how students build autonomous solar rovers.</p>
</article>`,
    targetHtml: `<article class="news-card">
  <h1>FutureLab Robotics</h1>
  <h3>Weekly Newsletter</h3>
  <p>Discover how students build autonomous solar rovers.</p>
</article>`,
    checks: [
      { id: 'c1', label: 'Use <h1> for "FutureLab Robotics"', rawRegex: /<h1>\s*FutureLab Robotics\s*<\/h1>/i },
      { id: 'c2', label: 'Use <h3> for "Weekly Newsletter"', rawRegex: /<h3>\s*Weekly Newsletter\s*<\/h3>/i },
      { id: 'c3', label: 'No <h4> remaining', selector: 'h4', maxCount: 0 },
    ],
    hints: [
      '<h1> is the biggest main headline; <h3> is a smaller subheading.',
      'Change <h4>...</h4> on line 2 to <h1>...</h1> and line 3 to <h3>...</h3>.',
      'Lines 2–3:\n  <h1>FutureLab Robotics</h1>\n  <h3>Weekly Newsletter</h3>',
    ],
    referenceSolution: `<article class="news-card">
  <h1>FutureLab Robotics</h1>
  <h3>Weekly Newsletter</h3>
  <p>Discover how students build autonomous solar rovers.</p>
</article>`,
  },
  {
    id: 13,
    wardId: 2,
    title: 'Broken Email Contact Link',
    siteName: 'Support Desk',
    urlSlug: 'support-desk',
    icon: '📧',
    bugType: 'Missing mailto: Protocol',
    severity: 'Major',
    symptom: 'Clicking the email link gives a 404 error instead of opening the mail app!',
    missionNote: 'Add mailto: in front of hello@futurelab.ng inside href="...".',
    maxEdits: 1,
    quickChips: ['mailto:hello@futurelab.ng'],
    buggyHtml: `<section class="portal-card">
  <h2>Need Lab Help?</h2>
  <p>Send our mentors a quick message anytime.</p>
  <a href="hello@futurelab.ng" class="portal-link">Email Mentors</a>
</section>`,
    targetHtml: `<section class="portal-card">
  <h2>Need Lab Help?</h2>
  <p>Send our mentors a quick message anytime.</p>
  <a href="mailto:hello@futurelab.ng" class="portal-link">Email Mentors</a>
</section>`,
    checks: [
      { id: 'c1', label: 'Prefix href with mailto:', selector: 'a[href^="mailto:"]', minCount: 1 },
      { id: 'c2', label: 'Keep hello@futurelab.ng in the address', selector: 'a[href="mailto:hello@futurelab.ng"]', minCount: 1 },
    ],
    hints: [
      'Without mailto:, browsers think hello@futurelab.ng is a webpage file name!',
      'Change href="hello@futurelab.ng" to href="mailto:hello@futurelab.ng".',
      'Line 4:\n  <a href="mailto:hello@futurelab.ng" class="portal-link">Email Mentors</a>',
    ],
    referenceSolution: `<section class="portal-card">
  <h2>Need Lab Help?</h2>
  <p>Send our mentors a quick message anytime.</p>
  <a href="mailto:hello@futurelab.ng" class="portal-link">Email Mentors</a>
</section>`,
  },
  {
    id: 14,
    wardId: 2,
    title: 'Wrong New-Tab Link',
    siteName: 'Resource Hub',
    urlSlug: 'resource-hub',
    icon: '🪟',
    bugType: 'Invalid target Attribute',
    severity: 'Minor',
    symptom: 'External docs were set to target="new" instead of the standard HTML target="_blank"!',
    missionNote: 'Change target="new" to target="_blank" and add rel="noopener" for security.',
    maxEdits: 1,
    quickChips: ['target="_blank"', 'rel="noopener"'],
    buggyHtml: `<section class="portal-card">
  <h2>HTML5 Documentation</h2>
  <p>Open the official coding reference in a fresh browser tab.</p>
  <a href="https://futurelab.ng" target="new" class="portal-link">Open Reference ↗</a>
</section>`,
    targetHtml: `<section class="portal-card">
  <h2>HTML5 Documentation</h2>
  <p>Open the official coding reference in a fresh browser tab.</p>
  <a href="https://futurelab.ng" target="_blank" rel="noopener" class="portal-link">Open Reference ↗</a>
</section>`,
    checks: [
      { id: 'c1', label: 'Set target="_blank" on the link', selector: 'a[target="_blank"]', minCount: 1 },
      { id: 'c2', label: 'Add rel="noopener" for tab security', selector: 'a[rel*="noopener"]', minCount: 1 },
    ],
    hints: [
      'HTML uses target="_blank" (with an underscore!) to open links in a new tab.',
      'Replace target="new" with target="_blank" rel="noopener".',
      'Line 4:\n  <a href="https://futurelab.ng" target="_blank" rel="noopener" class="portal-link">Open Reference ↗</a>',
    ],
    referenceSolution: `<section class="portal-card">
  <h2>HTML5 Documentation</h2>
  <p>Open the official coding reference in a fresh browser tab.</p>
  <a href="https://futurelab.ng" target="_blank" rel="noopener" class="portal-link">Open Reference ↗</a>
</section>`,
  },
  {
    id: 15,
    wardId: 2,
    title: 'Unnumbered Recipe Steps',
    siteName: 'Jollof Kitchen',
    urlSlug: 'jollof-kitchen',
    icon: '🍲',
    bugType: 'Wrong List Type (ul vs ol)',
    severity: 'Minor',
    symptom: 'Step-by-step cooking instructions need numbers (1, 2, 3), not plain bullets!',
    missionNote: 'Change the unordered <ul>...</ul> list into an ordered <ol>...</ol> list.',
    maxEdits: 2,
    quickChips: ['<ol>', '</ol>'],
    buggyHtml: `<section class="portal-card">
  <h2>3 Steps to Great Jollof</h2>
  <ul>
    <li>Blend tomatoes, peppers, and onions.</li>
    <li>Simmer the rich sauce with spices.</li>
    <li>Steam the rice until fluffy and smoky.</li>
  </ul>
</section>`,
    targetHtml: `<section class="portal-card">
  <h2>3 Steps to Great Jollof</h2>
  <ol>
    <li>Blend tomatoes, peppers, and onions.</li>
    <li>Simmer the rich sauce with spices.</li>
    <li>Steam the rice until fluffy and smoky.</li>
  </ol>
</section>`,
    checks: [
      { id: 'c1', label: 'Use an ordered <ol> list', selector: 'ol', minCount: 1, balancedTag: 'ol' },
      { id: 'c2', label: 'Keep all 3 <li> steps inside <ol>', selector: 'ol > li', minCount: 3 },
      { id: 'c3', label: 'Remove the unordered <ul> tag', selector: 'ul', maxCount: 0 },
    ],
    hints: [
      '<ul> means Unordered List (bullets); <ol> means Ordered List (1, 2, 3)!',
      'Replace <ul> on line 3 with <ol> and </ul> on line 7 with </ol>.',
      'Change <ul> to <ol> and </ul> to </ol>.',
    ],
    referenceSolution: `<section class="portal-card">
  <h2>3 Steps to Great Jollof</h2>
  <ol>
    <li>Blend tomatoes, peppers, and onions.</li>
    <li>Simmer the rich sauce with spices.</li>
    <li>Steam the rice until fluffy and smoky.</li>
  </ol>
</section>`,
  },
  {
    id: 16,
    wardId: 2,
    title: 'Flat Famous Quote',
    siteName: 'Pioneers Wall',
    urlSlug: 'pioneers-wall',
    icon: '💬',
    bugType: 'Missing Blockquote Semantics',
    severity: 'Minor',
    symptom: 'Ada Lovelace’s quote is stuck in plain <div> tags instead of semantic <blockquote> and <cite>!',
    missionNote: 'Replace <div class="quote"> with <blockquote> and <span> with <cite>.',
    maxEdits: 2,
    quickChips: ['<blockquote>', '</blockquote>', '<cite>', '</cite>'],
    buggyHtml: `<article class="news-card">
  <h2>Quote of the Day</h2>
  <div class="quote">Imagination is the Discovering Faculty, pre-eminently.</div>
  <span>— Ada Lovelace</span>
</article>`,
    targetHtml: `<article class="news-card">
  <h2>Quote of the Day</h2>
  <blockquote>Imagination is the Discovering Faculty, pre-eminently.</blockquote>
  <cite>— Ada Lovelace</cite>
</article>`,
    checks: [
      { id: 'c1', label: 'Wrap quote text in <blockquote>', selector: 'blockquote', minCount: 1, textNonEmpty: true },
      { id: 'c2', label: 'Credit the author inside <cite>', selector: 'cite', minCount: 1, textNonEmpty: true },
      { id: 'c3', label: 'Remove <div class="quote">', selector: 'div.quote', maxCount: 0 },
    ],
    hints: [
      'HTML has dedicated <blockquote> and <cite> tags for quotes and author credits!',
      'Replace <div class="quote">...</div> with <blockquote>...</blockquote> and <span>...</span> with <cite>...</cite>.',
      'Lines 3–4:\n  <blockquote>Imagination is the Discovering Faculty, pre-eminently.</blockquote>\n  <cite>— Ada Lovelace</cite>',
    ],
    referenceSolution: `<article class="news-card">
  <h2>Quote of the Day</h2>
  <blockquote>Imagination is the Discovering Faculty, pre-eminently.</blockquote>
  <cite>— Ada Lovelace</cite>
</article>`,
  },
  {
    id: 17,
    wardId: 2,
    title: 'Invisible Exam Date',
    siteName: 'School Noticeboard',
    urlSlug: 'school-notice',
    icon: '🖍️',
    bugType: 'Missing <mark> Highlight',
    severity: 'Minor',
    symptom: 'Students keep missing the exam date because it uses plain <span> instead of <mark>!',
    missionNote: 'Replace <span>Friday, 10 AM</span> with <mark>Friday, 10 AM</mark>.',
    maxEdits: 1,
    quickChips: ['<mark>', '</mark>'],
    buggyHtml: `<div class="alert-box">
  <h2>Coding Showcase</h2>
  <p>Demo Day starts on <span>Friday, 10 AM</span> in the Innovation Lab.</p>
</div>`,
    targetHtml: `<div class="alert-box">
  <h2>Coding Showcase</h2>
  <p>Demo Day starts on <mark>Friday, 10 AM</mark> in the Innovation Lab.</p>
</div>`,
    checks: [
      { id: 'c1', label: 'Highlight the date using <mark>', selector: 'p mark', minCount: 1, textNonEmpty: true },
      { id: 'c2', label: 'Close <mark> cleanly', balancedTag: 'mark' },
      { id: 'c3', label: 'No plain <span> left inside <p>', selector: 'p span', maxCount: 0 },
    ],
    hints: [
      'The HTML5 <mark> tag highlights important text just like a yellow marker!',
      'Change <span> and </span> on line 3 to <mark> and </mark>.',
      'Line 3:\n  <p>Demo Day starts on <mark>Friday, 10 AM</mark> in the Innovation Lab.</p>',
    ],
    referenceSolution: `<div class="alert-box">
  <h2>Coding Showcase</h2>
  <p>Demo Day starts on <mark>Friday, 10 AM</mark> in the Innovation Lab.</p>
</div>`,
  },
  {
    id: 18,
    wardId: 2,
    title: 'Squashed Python Code',
    siteName: 'Code Docs',
    urlSlug: 'code-docs',
    icon: '💻',
    bugType: 'Missing <pre><code>',
    severity: 'Minor',
    symptom: 'The Python snippet looks like regular prose because it is inside <p> instead of <pre><code>!',
    missionNote: 'Replace <p>...</p> around the Python command with <pre><code>...</code></pre>.',
    maxEdits: 1,
    quickChips: ['<pre><code>', '</code></pre>'],
    buggyHtml: `<section class="portal-card">
  <h2>Your First Python Line</h2>
  <p>print("Hello FutureLab!")</p>
</section>`,
    targetHtml: `<section class="portal-card">
  <h2>Your First Python Line</h2>
  <pre><code>print("Hello FutureLab!")</code></pre>
</section>`,
    checks: [
      { id: 'c1', label: 'Wrap the code inside <pre><code>', selector: 'pre code', minCount: 1, textNonEmpty: true },
      { id: 'c2', label: 'No <p> wrapping the code snippet', selector: 'p', maxCount: 0 },
    ],
    hints: [
      'Code blocks belong inside <pre><code>...</code></pre> so indentation and monospace font stay intact.',
      'Change <p> to <pre><code> and </p> to </code></pre> on line 3.',
      'Line 3:\n  <pre><code>print("Hello FutureLab!")</code></pre>',
    ],
    referenceSolution: `<section class="portal-card">
  <h2>Your First Python Line</h2>
  <pre><code>print("Hello FutureLab!")</code></pre>
</section>`,
  },
  {
    id: 19,
    wardId: 2,
    title: 'Detached Mars Caption',
    siteName: 'Space Gallery',
    urlSlug: 'space-gallery',
    icon: '🛸',
    bugType: 'Missing <figure> & <figcaption>',
    severity: 'Minor',
    symptom: 'The Mars Rover image and its caption are wrapped in plain <div> and <p> instead of <figure> and <figcaption>!',
    missionNote: 'Change <div class="photo"> to <figure> and <p> to <figcaption>.',
    maxEdits: 3,
    quickChips: ['<figure>', '</figure>', '<figcaption>', '</figcaption>'],
    buggyHtml: `<div class="photo">
  <img src="${MARS_ROVER_SVG}" alt="Mars Rover" width="140" height="90" />
  <p>Fig 1: Solar Rover exploring Jezero Crater.</p>
</div>`,
    targetHtml: `<figure>
  <img src="${MARS_ROVER_SVG}" alt="Mars Rover" width="140" height="90" />
  <figcaption>Fig 1: Solar Rover exploring Jezero Crater.</figcaption>
</figure>`,
    checks: [
      { id: 'c1', label: 'Wrap the image inside <figure>', selector: 'figure img', minCount: 1 },
      { id: 'c2', label: 'Use <figcaption> for the caption', selector: 'figure figcaption', minCount: 1, textNonEmpty: true },
      { id: 'c3', label: 'Remove the old <div class="photo">', selector: 'div.photo', maxCount: 0 },
    ],
    hints: [
      '<figure> groups an image with its <figcaption> semantically.',
      'Change <div class="photo">...</div> to <figure>...</figure>, and <p>...</p> to <figcaption>...</figcaption>.',
      'Replace <div class="photo"> with <figure>, <p> with <figcaption>, </p> with </figcaption>, and </div> with </figure>.',
    ],
    referenceSolution: `<figure>
  <img src="${MARS_ROVER_SVG}" alt="Mars Rover" width="140" height="90" />
  <figcaption>Fig 1: Solar Rover exploring Jezero Crater.</figcaption>
</figure>`,
  },
  {
    id: 20,
    wardId: 2,
    title: 'Dead Hotline Button',
    siteName: 'Help Hotline',
    urlSlug: 'help-hotline',
    icon: '📞',
    bugType: 'Missing tel: Protocol',
    severity: 'Major',
    symptom: 'Tapping the school hotline on a phone doesn’t dial because tel: is missing from href!',
    missionNote: 'Add tel: before +2348001234 inside the href attribute.',
    maxEdits: 1,
    quickChips: ['tel:+2348001234'],
    buggyHtml: `<section class="portal-card">
  <h2>IT Helpdesk</h2>
  <p>Call the lab coordinator for urgent tablet repairs.</p>
  <a href="+2348001234" class="portal-link">Call Helpdesk</a>
</section>`,
    targetHtml: `<section class="portal-card">
  <h2>IT Helpdesk</h2>
  <p>Call the lab coordinator for urgent tablet repairs.</p>
  <a href="tel:+2348001234" class="portal-link">Call Helpdesk</a>
</section>`,
    checks: [
      { id: 'c1', label: 'Use tel: protocol in href', selector: 'a[href^="tel:"]', minCount: 1 },
      { id: 'c2', label: 'Preserve the hotline number +2348001234', selector: 'a[href="tel:+2348001234"]', minCount: 1 },
    ],
    hints: [
      'Phone links start with href="tel:..." so mobile browsers open the dialer!',
      'Change href="+2348001234" to href="tel:+2348001234".',
      'Line 4:\n  <a href="tel:+2348001234" class="portal-link">Call Helpdesk</a>',
    ],
    referenceSolution: `<section class="portal-card">
  <h2>IT Helpdesk</h2>
  <p>Call the lab coordinator for urgent tablet repairs.</p>
  <a href="tel:+2348001234" class="portal-link">Call Helpdesk</a>
</section>`,
  },

  // ── WARD 3: FORMS & INPUT SECURITY (Cases 21–30) ─────────────────────────
  {
    id: 21,
    wardId: 3,
    title: 'Unclickable Checkbox Text',
    siteName: 'Club Rules',
    urlSlug: 'club-rules',
    icon: '☑️',
    bugType: 'Missing <label> Wrapper',
    severity: 'Minor',
    symptom: 'Clicking the words "I agree to lab rules" does not toggle the checkbox!',
    missionNote: 'Change <div>...</div> around the checkbox to <label>...</label>.',
    maxEdits: 1,
    quickChips: ['<label>', '</label>'],
    buggyHtml: `<form class="vault-form">
  <h2>Join Robotics Club</h2>
  <div><input type="checkbox" /> I agree to lab rules</div>
  <button type="submit">Sign Up</button>
</form>`,
    targetHtml: `<form class="vault-form">
  <h2>Join Robotics Club</h2>
  <label><input type="checkbox" /> I agree to lab rules</label>
  <button type="submit">Sign Up</button>
</form>`,
    checks: [
      { id: 'c1', label: 'Wrap the checkbox inside a <label>', selector: 'label input[type="checkbox"]', minCount: 1 },
      { id: 'c2', label: 'Keep the label text inside <label>', selector: 'label', minCount: 1, textNonEmpty: true },
    ],
    hints: [
      'Wrapping an <input type="checkbox" /> inside <label> makes the whole text clickable!',
      'Replace <div> and </div> on line 3 with <label> and </label>.',
      'Line 3:\n  <label><input type="checkbox" /> I agree to lab rules</label>',
    ],
    referenceSolution: `<form class="vault-form">
  <h2>Join Robotics Club</h2>
  <label><input type="checkbox" /> I agree to lab rules</label>
  <button type="submit">Sign Up</button>
</form>`,
  },
  {
    id: 22,
    wardId: 3,
    title: 'Broken Email Validator',
    siteName: 'Newsletter Box',
    urlSlug: 'newsletter-box',
    icon: '✉️',
    bugType: 'Wrong Input Type',
    severity: 'Major',
    symptom: 'Users can submit gibberish instead of an email because the input uses type="text"!',
    missionNote: 'Change type="text" to type="email" and add required.',
    maxEdits: 1,
    quickChips: ['type="email"', 'required'],
    buggyHtml: `<form class="vault-form">
  <h2>Weekly Coding Digest</h2>
  <label>Email Address</label>
  <input type="text" placeholder="you@school.edu" />
  <button type="submit">Subscribe</button>
</form>`,
    targetHtml: `<form class="vault-form">
  <h2>Weekly Coding Digest</h2>
  <label>Email Address</label>
  <input type="email" placeholder="you@school.edu" required />
  <button type="submit">Subscribe</button>
</form>`,
    checks: [
      { id: 'c1', label: 'Change input to type="email"', selector: 'input[type="email"]', minCount: 1 },
      { id: 'c2', label: 'Mark the email input as required', selector: 'input[type="email"][required]', minCount: 1 },
    ],
    hints: [
      'type="email" automatically validates that the address contains an @ symbol!',
      'Change type="text" to type="email" and add required before /> on line 4.',
      'Line 4:\n  <input type="email" placeholder="you@school.edu" required />',
    ],
    referenceSolution: `<form class="vault-form">
  <h2>Weekly Coding Digest</h2>
  <label>Email Address</label>
  <input type="email" placeholder="you@school.edu" required />
  <button type="submit">Subscribe</button>
</form>`,
  },
  {
    id: 23,
    wardId: 3,
    title: 'Double-Selected Radio Bug',
    siteName: 'Quiz Poll',
    urlSlug: 'quiz-poll',
    icon: '🔘',
    bugType: 'Mismatched Radio Names',
    severity: 'Major',
    symptom: 'Students can select BOTH Python and HTML at the same time because the radio buttons have different name attributes!',
    missionNote: 'Give both radio buttons the exact same name="lang" so only one can be chosen.',
    maxEdits: 2,
    quickChips: ['name="lang"'],
    buggyHtml: `<form class="vault-form">
  <h2>Pick One Favorite Track</h2>
  <label><input type="radio" name="opt1" /> Python</label>
  <label><input type="radio" name="opt2" /> HTML &amp; CSS</label>
</form>`,
    targetHtml: `<form class="vault-form">
  <h2>Pick One Favorite Track</h2>
  <label><input type="radio" name="lang" /> Python</label>
  <label><input type="radio" name="lang" /> HTML &amp; CSS</label>
</form>`,
    checks: [
      { id: 'c1', label: 'Both radio inputs share name="lang"', selector: 'input[type="radio"][name="lang"]', minCount: 2 },
      { id: 'c2', label: 'No mismatched opt1/opt2 names remaining', rawForbidRegex: /name=["']opt[12]["']/i },
    ],
    hints: [
      'Radio buttons only behave as a single-choice group when they share the exact same name="..."!',
      'Change both name="opt1" and name="opt2" to name="lang".',
      'Lines 3–4:\n  <label><input type="radio" name="lang" /> Python</label>\n  <label><input type="radio" name="lang" /> HTML &amp; CSS</label>',
    ],
    referenceSolution: `<form class="vault-form">
  <h2>Pick One Favorite Track</h2>
  <label><input type="radio" name="lang" /> Python</label>
  <label><input type="radio" name="lang" /> HTML &amp; CSS</label>
</form>`,
  },
  {
    id: 24,
    wardId: 3,
    title: 'Empty Country Dropdown',
    siteName: 'Hackathon Signup',
    urlSlug: 'hackathon-signup',
    icon: '🌍',
    bugType: 'Wrong Dropdown Child Tags',
    severity: 'Major',
    symptom: 'The country dropdown is completely empty because someone put <li> tags inside <select>!',
    missionNote: 'Replace all three <li>...</li> tags inside <select> with <option>...</option>.',
    maxEdits: 3,
    quickChips: ['<option>', '</option>'],
    buggyHtml: `<form class="vault-form">
  <h2>Select Your Hub</h2>
  <select>
    <li>Lagos</li>
    <li>Abuja</li>
    <li>Port Harcourt</li>
  </select>
</form>`,
    targetHtml: `<form class="vault-form">
  <h2>Select Your Hub</h2>
  <select>
    <option>Lagos</option>
    <option>Abuja</option>
    <option>Port Harcourt</option>
  </select>
</form>`,
    checks: [
      { id: 'c1', label: 'Place 3 <option> items inside <select>', selector: 'select option', minCount: 3, textNonEmpty: true },
      { id: 'c2', label: 'Remove all <li> tags', selector: 'li', maxCount: 0 },
    ],
    hints: [
      'Dropdown <select> menus only accept <option> children, never <li>!',
      'Change all three <li>...</li> lines to <option>...</option>.',
      'Lines 4–6:\n    <option>Lagos</option>\n    <option>Abuja</option>\n    <option>Port Harcourt</option>',
    ],
    referenceSolution: `<form class="vault-form">
  <h2>Select Your Hub</h2>
  <select>
    <option>Lagos</option>
    <option>Abuja</option>
    <option>Port Harcourt</option>
  </select>
</form>`,
  },
  {
    id: 25,
    wardId: 3,
    title: 'Negative Pizza Order Bug!',
    siteName: 'Pizza Bot Shop',
    urlSlug: 'pizza-shop',
    icon: '🍕',
    bugType: 'Missing Input Bounds',
    severity: 'Critical',
    symptom: 'Customers can order -50 pizzas because the number input has no min or max limits!',
    missionNote: 'Add min="1" and max="10" to the <input type="number"> field.',
    maxEdits: 1,
    quickChips: ['min="1"', 'max="10"'],
    buggyHtml: `<form class="vault-form">
  <h2>Order Lab Pizza</h2>
  <label>Slices (1 to 10)</label>
  <input type="number" value="2" />
  <button type="submit">Order Now</button>
</form>`,
    targetHtml: `<form class="vault-form">
  <h2>Order Lab Pizza</h2>
  <label>Slices (1 to 10)</label>
  <input type="number" value="2" min="1" max="10" />
  <button type="submit">Order Now</button>
</form>`,
    checks: [
      { id: 'c1', label: 'Set min="1" on the number input', selector: 'input[type="number"][min="1"]', minCount: 1 },
      { id: 'c2', label: 'Set max="10" on the number input', selector: 'input[type="number"][max="10"]', minCount: 1 },
    ],
    hints: [
      'Number inputs accept min="..." and max="..." attributes to guard against invalid quantities!',
      'Add min="1" max="10" inside the <input type="number" ... /> tag on line 4.',
      'Line 4:\n  <input type="number" value="2" min="1" max="10" />',
    ],
    referenceSolution: `<form class="vault-form">
  <h2>Order Lab Pizza</h2>
  <label>Slices (1 to 10)</label>
  <input type="number" value="2" min="1" max="10" />
  <button type="submit">Order Now</button>
</form>`,
  },
  {
    id: 26,
    wardId: 3,
    title: 'Cramped Single-Line Bio',
    siteName: 'Student Profile',
    urlSlug: 'student-bio',
    icon: '📝',
    bugType: 'Wrong Multi-Line Input',
    severity: 'Minor',
    symptom: 'Students cannot press Enter to write a multi-line bio because it uses <input type="text">!',
    missionNote: 'Replace <input type="text" ... /> with <textarea rows="3" placeholder="Tell us about your projects"></textarea>.',
    maxEdits: 1,
    quickChips: ['<textarea rows="3" placeholder="Tell us about your projects"></textarea>'],
    buggyHtml: `<form class="vault-form">
  <h2>About You</h2>
  <label>Project Bio</label>
  <input type="text" placeholder="Tell us about your projects" />
</form>`,
    targetHtml: `<form class="vault-form">
  <h2>About You</h2>
  <label>Project Bio</label>
  <textarea rows="3" placeholder="Tell us about your projects"></textarea>
</form>`,
    checks: [
      { id: 'c1', label: 'Use a <textarea> with rows="3"', selector: 'textarea[rows="3"]', minCount: 1, balancedTag: 'textarea' },
      { id: 'c2', label: 'Remove the single-line <input>', selector: 'input', maxCount: 0 },
    ],
    hints: [
      'Use <textarea rows="3"></textarea> for multi-line messages and bios!',
      'Replace line 4 with <textarea rows="3" placeholder="Tell us about your projects"></textarea>.',
      'Line 4:\n  <textarea rows="3" placeholder="Tell us about your projects"></textarea>',
    ],
    referenceSolution: `<form class="vault-form">
  <h2>About You</h2>
  <label>Project Bio</label>
  <textarea rows="3" placeholder="Tell us about your projects"></textarea>
</form>`,
  },
  {
    id: 27,
    wardId: 3,
    title: 'Disconnected Form Label',
    siteName: 'Badge Creator',
    urlSlug: 'badge-creator',
    icon: '🪪',
    bugType: 'Broken for/id Association',
    severity: 'Minor',
    symptom: 'Clicking the "Coder Name" label doesn’t focus the input because for="wrong" doesn’t match id="coder-name"!',
    missionNote: 'Update the label’s for="..." attribute to match id="coder-name".',
    maxEdits: 1,
    quickChips: ['for="coder-name"'],
    buggyHtml: `<form class="vault-form">
  <h2>Print Lab Badge</h2>
  <label for="wrong">Coder Name</label>
  <input id="coder-name" type="text" placeholder="Ada" />
</form>`,
    targetHtml: `<form class="vault-form">
  <h2>Print Lab Badge</h2>
  <label for="coder-name">Coder Name</label>
  <input id="coder-name" type="text" placeholder="Ada" />
</form>`,
    checks: [
      { id: 'c1', label: 'Match label for="coder-name" to input id', selector: 'label[for="coder-name"]', minCount: 1 },
      { id: 'c2', label: 'Keep input id="coder-name"', selector: 'input#coder-name', minCount: 1 },
    ],
    hints: [
      'A <label> connects to an <input> when label’s for="..." equals the input’s id="..."!',
      'Change for="wrong" on line 3 to for="coder-name".',
      'Line 3:\n  <label for="coder-name">Coder Name</label>',
    ],
    referenceSolution: `<form class="vault-form">
  <h2>Print Lab Badge</h2>
  <label for="coder-name">Coder Name</label>
  <input id="coder-name" type="text" placeholder="Ada" />
</form>`,
  },
  {
    id: 28,
    wardId: 3,
    title: 'Form-Wiping Button Bug!',
    siteName: 'Contest Entry',
    urlSlug: 'contest-entry',
    icon: '🚨',
    bugType: 'Wrong Button Type',
    severity: 'Critical',
    symptom: 'Every time a student clicks "Submit Project", their whole form gets ERASED because type="reset" was used!',
    missionNote: 'Change the button from type="reset" to type="submit".',
    maxEdits: 1,
    quickChips: ['type="submit"'],
    buggyHtml: `<form class="vault-form">
  <h2>Robotics Contest Entry</h2>
  <label>Team Name</label>
  <input type="text" value="Lagos Sparks" required />
  <button type="reset">Submit Project</button>
</form>`,
    targetHtml: `<form class="vault-form">
  <h2>Robotics Contest Entry</h2>
  <label>Team Name</label>
  <input type="text" value="Lagos Sparks" required />
  <button type="submit">Submit Project</button>
</form>`,
    checks: [
      { id: 'c1', label: 'Use type="submit" on the button', selector: 'button[type="submit"]', minCount: 1 },
      { id: 'c2', label: 'Remove the destructive type="reset"', selector: 'button[type="reset"]', maxCount: 0 },
    ],
    hints: [
      'type="reset" clears every field in the form! Submitting requires type="submit".',
      'Change type="reset" on line 5 to type="submit".',
      'Line 5:\n  <button type="submit">Submit Project</button>',
    ],
    referenceSolution: `<form class="vault-form">
  <h2>Robotics Contest Entry</h2>
  <label>Team Name</label>
  <input type="text" value="Lagos Sparks" required />
  <button type="submit">Submit Project</button>
</form>`,
  },
  {
    id: 29,
    wardId: 3,
    title: 'Missing Calendar Picker',
    siteName: 'Event Scheduler',
    urlSlug: 'event-scheduler',
    icon: '📅',
    bugType: 'Wrong Date Input Type',
    severity: 'Minor',
    symptom: 'Students have to type dates manually instead of getting the built-in browser calendar picker!',
    missionNote: 'Change type="text" to type="date" on the Demo Day input.',
    maxEdits: 1,
    quickChips: ['type="date"'],
    buggyHtml: `<form class="vault-form">
  <h2>Book Lab Session</h2>
  <label>Choose Session Date</label>
  <input type="text" required />
  <button type="submit">Reserve Slot</button>
</form>`,
    targetHtml: `<form class="vault-form">
  <h2>Book Lab Session</h2>
  <label>Choose Session Date</label>
  <input type="date" required />
  <button type="submit">Reserve Slot</button>
</form>`,
    checks: [
      { id: 'c1', label: 'Use <input type="date">', selector: 'input[type="date"]', minCount: 1 },
      { id: 'c2', label: 'Remove type="text"', selector: 'input[type="text"]', maxCount: 0 },
    ],
    hints: [
      'HTML5 gives you a built-in calendar widget when you set type="date"!',
      'Change type="text" to type="date" on line 4.',
      'Line 4:\n  <input type="date" required />',
    ],
    referenceSolution: `<form class="vault-form">
  <h2>Book Lab Session</h2>
  <label>Choose Session Date</label>
  <input type="date" required />
  <button type="submit">Reserve Slot</button>
</form>`,
  },
  {
    id: 30,
    wardId: 3,
    title: 'Broken Fieldset Title',
    siteName: 'Hardware Kit Form',
    urlSlug: 'hardware-kit',
    icon: '🧰',
    bugType: 'Missing <legend> Tag',
    severity: 'Minor',
    symptom: 'The <fieldset> group box is using <h3> instead of a semantic <legend> caption!',
    missionNote: 'Replace <h3>...</h3> inside <fieldset> with <legend>...</legend>.',
    maxEdits: 1,
    quickChips: ['<legend>', '</legend>'],
    buggyHtml: `<form class="vault-form">
  <fieldset>
    <h3>Starter Kit Sensors</h3>
    <label><input type="checkbox" /> Ultrasonic Sensor</label>
    <label><input type="checkbox" /> Servo Motor</label>
  </fieldset>
</form>`,
    targetHtml: `<form class="vault-form">
  <fieldset>
    <legend>Starter Kit Sensors</legend>
    <label><input type="checkbox" /> Ultrasonic Sensor</label>
    <label><input type="checkbox" /> Servo Motor</label>
  </fieldset>
</form>`,
    checks: [
      { id: 'c1', label: 'Place a <legend> directly inside <fieldset>', selector: 'fieldset > legend', minCount: 1, textNonEmpty: true },
      { id: 'c2', label: 'Remove <h3> from inside <fieldset>', selector: 'fieldset h3', maxCount: 0 },
    ],
    hints: [
      '<fieldset> pairs with <legend> to label a group of related inputs!',
      'Change <h3> and </h3> on line 3 to <legend> and </legend>.',
      'Line 3:\n    <legend>Starter Kit Sensors</legend>',
    ],
    referenceSolution: `<form class="vault-form">
  <fieldset>
    <legend>Starter Kit Sensors</legend>
    <label><input type="checkbox" /> Ultrasonic Sensor</label>
    <label><input type="checkbox" /> Servo Motor</label>
  </fieldset>
</form>`,
  },
];
