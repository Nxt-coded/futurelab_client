/**
 * Web Craft Studio — Real DOM-Based HTML Validator & 12 Progressive Client Briefs
 * Uses native DOMParser in the browser (and supports unit testing with simple DOM checks)
 * so kids write real, authentic HTML5 with instant live checklist feedback.
 */

export interface HtmlRequirement {
  id: string;
  label: string;
  selector: string;           // CSS selector e.g. 'h1', 'ul > li', 'a[href]' (optional if cssPattern is set)
  minCount?: number;          // Minimum matching elements (default 1)
  requireText?: boolean;      // Element(s) must contain non-empty text
  requireAttr?: string;       // Attribute name that must be non-empty (e.g. 'href', 'alt', 'src', 'placeholder')
  attrEquals?: { name: string; value: string }; // Exact attribute match (e.g. type="email")
  cssPattern?: string;        // Regex pattern verified against student's style.css
  isBonusForThreeStars?: boolean; // Optional polish check for 3★
}

export interface HtmlMissionDef {
  id: number;
  clientName: string;
  clientIcon: string;
  urlSlug: string;
  conceptLabel: string;
  title: string;
  brief: string;
  enableCss?: boolean;
  starterCode: string;
  starterCss?: string;
  allowedTokens: string[];
  allowedCssTokens?: string[];
  requirements: HtmlRequirement[];
  hints: [string, string, string];
  referenceSolution: string;
  referenceCss?: string;
}

export interface RequirementCheckResult {
  id: string;
  label: string;
  passed: boolean;
  isBonus: boolean;
}

export interface HtmlEvaluationResult {
  corePassed: boolean;
  allPassed: boolean;
  passedCoreCount: number;
  totalCoreCount: number;
  passedBonusCount: number;
  totalBonusCount: number;
  stars: 0 | 1 | 2 | 3;
  checks: RequirementCheckResult[];
  domTree: DomTreeNode[];
}

export interface DomTreeNode {
  tag: string;
  attrs: string[];
  textPreview: string;
  children: DomTreeNode[];
}

// Offline built-in inline SVG badge image so <img> missions work 100% offline with zero broken links!
export const SAMPLE_OFFLINE_IMG =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 120'%3E%3Crect width='240' height='120' rx='16' fill='%230f766e'/%3E%3Ccircle cx='195' cy='32' r='18' fill='%23fbbf24'/%3E%3Cpath d='M0 95 Q60 65 120 88 T240 82 L240 120 L0 120 Z' fill='%23064e3b'/%3E%3Ctext x='20' y='52' fill='white' font-family='sans-serif' font-weight='bold' font-size='18'%3EWildlife Park%3C/text%3E%3Ctext x='20' y='74' fill='%23a7f3d0' font-family='sans-serif' font-size='12'%3EOffline Sample Image%3C/text%3E%3C/svg%3E";

function buildDomTree(parent: Element, depth = 0): DomTreeNode[] {
  if (depth > 5) return [];
  const nodes: DomTreeNode[] = [];
  for (const el of Array.from(parent.children)) {
    const tag = el.tagName.toLowerCase();
    if (tag === 'script' || tag === 'style') continue;
    const attrs = Array.from(el.attributes)
      .slice(0, 3)
      .map((a) => {
        const val = a.value.length > 18 ? a.value.slice(0, 18) + '…' : a.value;
        return `${a.name}="${val}"`;
      });
    const ownText = Array.from(el.childNodes)
      .filter((n) => n.nodeType === 3)
      .map((n) => (n.textContent || '').trim())
      .filter(Boolean)
      .join(' ');
    nodes.push({
      tag,
      attrs,
      textPreview: ownText.length > 36 ? ownText.slice(0, 36) + '…' : ownText,
      children: buildDomTree(el, depth + 1),
    });
  }
  return nodes;
}

export function evaluateHtmlMission(
  htmlCode: string,
  mission: HtmlMissionDef,
  cssCode = ''
): HtmlEvaluationResult {
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlCode || '', 'text/html');
  const body = doc.body;
  const cleanCss = (cssCode || '').replace(/\/\*[\s\S]*?\*\//g, '');

  const checks: RequirementCheckResult[] = mission.requirements.map((req) => {
    if (req.cssPattern) {
      const rx = new RegExp(req.cssPattern, 'i');
      return {
        id: req.id,
        label: req.label,
        passed: rx.test(cleanCss),
        isBonus: Boolean(req.isBonusForThreeStars),
      };
    }

    let matches: Element[] = [];
    try {
      matches = Array.from(body.querySelectorAll(req.selector));
    } catch {
      matches = [];
    }

    const filtered = matches.filter((el) => {
      if (req.requireText && !(el.textContent || '').trim()) return false;
      if (req.requireAttr) {
        const v = el.getAttribute(req.requireAttr);
        if (!v || !v.trim()) return false;
      }
      if (req.attrEquals) {
        const v = (el.getAttribute(req.attrEquals.name) || '').trim().toLowerCase();
        if (v !== req.attrEquals.value.toLowerCase()) return false;
      }
      return true;
    });

    const needed = req.minCount ?? 1;
    return {
      id: req.id,
      label: req.label,
      passed: filtered.length >= needed,
      isBonus: Boolean(req.isBonusForThreeStars),
    };
  });

  const coreChecks = checks.filter((c) => !c.isBonus);
  const bonusChecks = checks.filter((c) => c.isBonus);
  const passedCoreCount = coreChecks.filter((c) => c.passed).length;
  const passedBonusCount = bonusChecks.filter((c) => c.passed).length;

  const corePassed = coreChecks.length > 0 && passedCoreCount === coreChecks.length;
  const allPassed = corePassed && passedBonusCount === bonusChecks.length;

  let stars: 0 | 1 | 2 | 3 = 0;
  if (allPassed) {
    stars = 3;
  } else if (corePassed) {
    stars = 2;
  } else if (passedCoreCount > 0 && passedCoreCount >= Math.ceil(coreChecks.length * 0.6)) {
    stars = 0; // Must complete all core requirements to pass mission
  }

  return {
    corePassed,
    allPassed,
    passedCoreCount,
    totalCoreCount: coreChecks.length,
    passedBonusCount,
    totalBonusCount: bonusChecks.length,
    stars,
    checks,
    domTree: buildDomTree(body),
  };
}

export const HTML_MISSIONS: HtmlMissionDef[] = [
  {
    id: 1,
    clientName: 'Lagos Tech Daily',
    clientIcon: '📰',
    urlSlug: 'lagos-tech-daily',
    conceptLabel: 'Headings & Paragraphs',
    title: 'Breaking News Banner',
    brief: 'Build the front-page headline using an <h1> heading and a short <p> news summary.',
    starterCode: '<h1>Lagos Tech Daily</h1>\n<!-- Add a <p> paragraph below! -->\n',
    allowedTokens: ['<h1>Headline</h1>', '<p>Your story here...</p>', '<h2>Subheading</h2>'],
    requirements: [
      { id: 'h1', label: 'Add an <h1> main heading with text', selector: 'h1', requireText: true },
      { id: 'p', label: 'Add a <p> paragraph with text', selector: 'p', requireText: true },
      { id: 'h2', label: 'Bonus ★★★: Add an <h2> subheading', selector: 'h2', requireText: true, isBonusForThreeStars: true },
    ],
    hints: [
      'Every HTML element wraps text between an opening tag <p> and closing tag </p>.',
      'Add <p>Young coders launch a new app!</p> below the <h1>.',
      'Full 3★ example:\n<h1>Lagos Tech Daily</h1>\n<h2>Youth Innovation</h2>\n<p>Students built their first website today!</p>',
    ],
    referenceSolution:
      '<h1>Lagos Tech Daily</h1>\n<h2>Youth Innovation</h2>\n<p>Students built their first website today!</p>',
  },
  {
    id: 2,
    clientName: 'Comic Hero Studio',
    clientIcon: '🦸',
    urlSlug: 'hero-profile',
    conceptLabel: 'Text Formatting',
    title: 'Superhero Bio Card',
    brief: 'Create a hero profile with an <h1> name, a <p> bio containing <strong> bold power text, and <em> italic motto.',
    starterCode: '<h1>Captain Volt</h1>\n<p>Superpower: </p>\n',
    allowedTokens: ['<strong>Lightning Speed</strong>', '<em>Always ready!</em>', '<p></p>'],
    requirements: [
      { id: 'h1', label: 'Hero name in <h1>', selector: 'h1', requireText: true },
      { id: 'strong', label: 'Highlight power with <strong>', selector: 'strong', requireText: true },
      { id: 'em', label: 'Italicize motto with <em>', selector: 'em', requireText: true },
      { id: 'nest', label: 'Bonus ★★★: Put <strong> inside a <p>', selector: 'p strong', requireText: true, isBonusForThreeStars: true },
    ],
    hints: [
      '<strong> makes words bold and <em> makes words italic.',
      'Nest <strong>Lightning Speed</strong> inside your <p> tag, and add an <em> motto.',
      'Full 3★ example:\n<h1>Captain Volt</h1>\n<p>Superpower: <strong>Lightning Speed</strong></p>\n<p><em>Fast as light!</em></p>',
    ],
    referenceSolution:
      '<h1>Captain Volt</h1>\n<p>Superpower: <strong>Lightning Speed</strong></p>\n<p><em>Fast as light!</em></p>',
  },
  {
    id: 3,
    clientName: 'Jollof Express Café',
    clientIcon: '🍛',
    urlSlug: 'jollof-express',
    conceptLabel: 'Unordered Lists',
    title: 'Café Food Menu',
    brief: 'Build a bulleted menu using <ul> with at least 3 <li> dishes inside it.',
    starterCode: '<h1>Jollof Express</h1>\n<ul>\n  <li>Smoky Jollof Rice</li>\n</ul>\n',
    allowedTokens: ['<ul>\n  <li></li>\n</ul>', '<li>Fried Plantain</li>', '<li>Suya Skewers</li>', '<p>Open daily!</p>'],
    requirements: [
      { id: 'h1', label: 'Café title in <h1>', selector: 'h1', requireText: true },
      { id: 'ul', label: 'Create a <ul> bulleted list', selector: 'ul' },
      { id: 'li', label: 'Add at least 3 <li> items inside <ul>', selector: 'ul > li', minCount: 3, requireText: true },
      { id: 'p', label: 'Bonus ★★★: Add a <p> opening-hours note', selector: 'p', requireText: true, isBonusForThreeStars: true },
    ],
    hints: [
      'Each menu item needs its own <li>Dish Name</li> inside <ul>...</ul>.',
      'Add two more <li> lines inside <ul> so there are 3 dishes total.',
      'Full 3★ example:\n<h1>Jollof Express</h1>\n<p>Fresh every afternoon!</p>\n<ul>\n  <li>Smoky Jollof Rice</li>\n  <li>Fried Plantain</li>\n  <li>Grilled Chicken</li>\n</ul>',
    ],
    referenceSolution:
      '<h1>Jollof Express</h1>\n<p>Fresh every afternoon!</p>\n<ul>\n  <li>Smoky Jollof Rice</li>\n  <li>Fried Plantain</li>\n  <li>Grilled Chicken</li>\n</ul>',
  },
  {
    id: 4,
    clientName: 'Fresh Blend Bar',
    clientIcon: '🥤',
    urlSlug: 'mango-smoothie',
    conceptLabel: 'Ordered Lists',
    title: 'Numbered Recipe Steps',
    brief: 'Use an ordered list <ol> with 3 numbered <li> steps to teach kids how to blend a mango smoothie.',
    starterCode: '<h2>Mango Smoothie Recipe</h2>\n<!-- Add <ol> with 3 <li> steps -->\n',
    allowedTokens: ['<ol>\n  <li></li>\n</ol>', '<li>Peel ripe mangoes</li>', '<li>Add cold milk</li>', '<li>Blend until smooth</li>'],
    requirements: [
      { id: 'h2', label: 'Recipe title in <h2>', selector: 'h2', requireText: true },
      { id: 'ol', label: 'Create an <ol> numbered list', selector: 'ol' },
      { id: 'li', label: 'Add at least 3 <li> steps inside <ol>', selector: 'ol > li', minCount: 3, requireText: true },
      { id: 'strong', label: 'Bonus ★★★: Bold a key ingredient with <strong>', selector: 'strong', requireText: true, isBonusForThreeStars: true },
    ],
    hints: [
      '<ol> stands for Ordered List — the browser automatically numbers 1, 2, 3!',
      'Put three <li>...</li> tags inside <ol>...</ol>.',
      'Full 3★ example:\n<h2>Mango Smoothie Recipe</h2>\n<ol>\n  <li>Peel <strong>fresh mangoes</strong></li>\n  <li>Add cold milk</li>\n  <li>Blend for 30 seconds</li>\n</ol>',
    ],
    referenceSolution:
      '<h2>Mango Smoothie Recipe</h2>\n<ol>\n  <li>Peel <strong>fresh mangoes</strong></li>\n  <li>Add cold milk</li>\n  <li>Blend for 30 seconds</li>\n</ol>',
  },
  {
    id: 5,
    clientName: 'FutureLab School Portal',
    clientIcon: '🧭',
    urlSlug: 'school-nav',
    conceptLabel: 'Links & Attributes',
    title: 'Navigation Bar',
    brief: 'Build a <nav> bar containing 3 clickable <a href="..."> links (Home, Courses, Contact).',
    starterCode: '<nav>\n  <a href="#home">Home</a>\n</nav>\n',
    allowedTokens: ['<nav></nav>', '<a href="#courses">Courses</a>', '<a href="#contact">Contact</a>', '<h1>Welcome</h1>'],
    requirements: [
      { id: 'nav', label: 'Wrap links inside <nav>', selector: 'nav' },
      { id: 'a', label: 'Add at least 3 <a href="..."> links inside <nav>', selector: 'nav a', minCount: 3, requireText: true, requireAttr: 'href' },
      { id: 'h1', label: 'Bonus ★★★: Add an <h1> welcome heading below <nav>', selector: 'h1', requireText: true, isBonusForThreeStars: true },
    ],
    hints: [
      'Links use the <a> tag with an href="..." attribute telling the browser where to go.',
      'Add two more <a href="...">...</a> links inside <nav>.',
      'Full 3★ example:\n<nav>\n  <a href="#home">Home</a>\n  <a href="#courses">Courses</a>\n  <a href="#contact">Contact</a>\n</nav>\n<h1>Student Portal</h1>',
    ],
    referenceSolution:
      '<nav>\n  <a href="#home">Home</a>\n  <a href="#courses">Courses</a>\n  <a href="#contact">Contact</a>\n</nav>\n<h1>Student Portal</h1>',
  },
  {
    id: 6,
    clientName: 'Yankari Wildlife Park',
    clientIcon: '🦁',
    urlSlug: 'wildlife-poster',
    conceptLabel: 'Images & Alt Text',
    title: 'Nature Park Poster',
    brief: 'Embed an <img> banner with both a src attribute and a descriptive alt attribute for screen readers!',
    starterCode: `<h1>Yankari Wildlife Park</h1>\n<!-- Insert an <img> with src and alt -->\n`,
    allowedTokens: [`<img src="${SAMPLE_OFFLINE_IMG}" alt="Wildlife Park Banner" />`, '<p>Visit nature today!</p>'],
    requirements: [
      { id: 'h1', label: 'Park title in <h1>', selector: 'h1', requireText: true },
      { id: 'img-src', label: 'Add an <img> with a valid src', selector: 'img', requireAttr: 'src' },
      { id: 'img-alt', label: 'Include descriptive alt="..." text on <img>', selector: 'img', requireAttr: 'alt' },
      { id: 'p', label: 'Bonus ★★★: Add a <p> caption underneath', selector: 'p', requireText: true, isBonusForThreeStars: true },
    ],
    hints: [
      '<img> is a self-closing tag — it uses src="..." for the picture and alt="..." for accessibility.',
      'Tap the <img> command chip (or type src and alt attributes) and add a <p> caption.',
      `Full 3★ example:\n<h1>Yankari Wildlife Park</h1>\n<img src="${SAMPLE_OFFLINE_IMG}" alt="Wildlife Park" />\n<p>Home of wildlife and warm springs.</p>`,
    ],
    referenceSolution: `<h1>Yankari Wildlife Park</h1>\n<img src="${SAMPLE_OFFLINE_IMG}" alt="Wildlife Park" />\n<p>Home of wildlife and warm springs.</p>`,
  },
  {
    id: 7,
    clientName: 'Zara’s Dev Blog',
    clientIcon: '🧱',
    urlSlug: 'semantic-blog',
    conceptLabel: 'Semantic Layout',
    title: 'Structured Webpage',
    brief: 'Organize a real webpage using semantic landmarks: <header> (with <h1>), <main> (with <p>), and <footer>.',
    starterCode: '<header>\n  <h1>Zara Codes</h1>\n</header>\n',
    allowedTokens: ['<main>\n  <p></p>\n</main>', '<footer>© 2026 Zara</footer>', '<article></article>'],
    requirements: [
      { id: 'header', label: '<header> containing an <h1>', selector: 'header h1', requireText: true },
      { id: 'main', label: '<main> containing a <p> post', selector: 'main p', requireText: true },
      { id: 'footer', label: '<footer> with copyright or author text', selector: 'footer', requireText: true },
      { id: 'article', label: 'Bonus ★★★: Wrap post inside <main><article>', selector: 'main article', requireText: true, isBonusForThreeStars: true },
    ],
    hints: [
      'Semantic tags like <header>, <main>, and <footer> explain the page layout to search engines and screen readers.',
      'Add <main><article><p>My first post!</p></article></main> and <footer>© 2026</footer>.',
      'Full 3★ example:\n<header>\n  <h1>Zara Codes</h1>\n</header>\n<main>\n  <article>\n    <p>Learning semantic HTML today!</p>\n  </article>\n</main>\n<footer>© 2026 Zara</footer>',
    ],
    referenceSolution:
      '<header>\n  <h1>Zara Codes</h1>\n</header>\n<main>\n  <article>\n    <p>Learning semantic HTML today!</p>\n  </article>\n</main>\n<footer>© 2026 Zara</footer>',
  },
  {
    id: 8,
    clientName: 'Kicks Lagos Drop',
    clientIcon: '👟',
    urlSlug: 'sneaker-card',
    conceptLabel: 'Cards & Buttons',
    title: 'Product Promo Card',
    brief: 'Build a sneaker card inside <section> with an <h2> product name, <p> price, and a <button> to Buy Now.',
    starterCode: '<section>\n  <h2>Air Velocity Pro</h2>\n</section>\n',
    allowedTokens: ['<p>Price: <strong>₦25,000</strong></p>', '<button>Buy Now</button>', '<section></section>'],
    requirements: [
      { id: 'sec', label: 'Wrap everything inside <section>', selector: 'section' },
      { id: 'h2', label: 'Product name in <h2> inside <section>', selector: 'section h2', requireText: true },
      { id: 'p', label: 'Price or description in <p> inside <section>', selector: 'section p', requireText: true },
      { id: 'btn', label: 'Interactive <button> inside <section>', selector: 'section button', requireText: true },
      { id: 'strong', label: 'Bonus ★★★: Bold the price with <strong>', selector: 'section strong', requireText: true, isBonusForThreeStars: true },
    ],
    hints: [
      'A product card groups a heading, price paragraph, and button inside one <section>.',
      'Add <p>Price: <strong>₦25,000</strong></p> and <button>Buy Now</button> inside <section>.',
      'Full 3★ example:\n<section>\n  <h2>Air Velocity Pro</h2>\n  <p>Price: <strong>₦25,000</strong></p>\n  <button>Buy Now</button>\n</section>',
    ],
    referenceSolution:
      '<section>\n  <h2>Air Velocity Pro</h2>\n  <p>Price: <strong>₦25,000</strong></p>\n  <button>Buy Now</button>\n</section>',
  },
  {
    id: 9,
    clientName: 'Robotics Club Signup',
    clientIcon: '📝',
    urlSlug: 'club-signup',
    conceptLabel: 'HTML Forms',
    title: 'Club Registration Form',
    brief: 'Create a <form> with a <label>, a text <input> with a placeholder, an email <input type="email">, and a submit <button>!',
    starterCode: '<form>\n  <label>Student Name</label>\n  <input type="text" placeholder="Enter your name" />\n</form>\n',
    allowedTokens: [
      '<input type="email" placeholder="you@school.com" />',
      '<label>Email</label>',
      '<button type="submit">Join Club</button>',
    ],
    requirements: [
      { id: 'form', label: 'Wrap inputs inside a <form>', selector: 'form' },
      { id: 'text-in', label: 'Text <input> with placeholder inside <form>', selector: 'form input[type="text"]', requireAttr: 'placeholder' },
      { id: 'email-in', label: 'Email <input type="email"> inside <form>', selector: 'form input', attrEquals: { name: 'type', value: 'email' } },
      { id: 'btn', label: 'Add a <button> inside <form>', selector: 'form button', requireText: true },
      { id: 'lbl', label: 'Bonus ★★★: Include at least 2 <label> elements', selector: 'form label', minCount: 2, requireText: true, isBonusForThreeStars: true },
    ],
    hints: [
      'Forms collect user input using <input type="text"> and <input type="email">.',
      'Add a second <label>Email</label>, <input type="email" placeholder="you@school.com" />, and <button>Join Club</button>.',
      'Full 3★ example:\n<form>\n  <label>Name</label>\n  <input type="text" placeholder="Ada" />\n  <label>Email</label>\n  <input type="email" placeholder="ada@school.com" />\n  <button type="submit">Join Club</button>\n</form>',
    ],
    referenceSolution:
      '<form>\n  <label>Name</label>\n  <input type="text" placeholder="Ada" />\n  <label>Email</label>\n  <input type="email" placeholder="ada@school.com" />\n  <button type="submit">Join Club</button>\n</form>',
  },
  {
    id: 10,
    clientName: 'Inter-House Football League',
    clientIcon: '🏆',
    urlSlug: 'league-table',
    conceptLabel: 'HTML Tables',
    title: 'Match Standings Table',
    brief: 'Build a <table> with a header row (<th> Team, Points) and at least 2 team data rows (<td>)!',
    starterCode: '<table>\n  <tr>\n    <th>Team</th>\n    <th>Points</th>\n  </tr>\n</table>\n',
    allowedTokens: ['<tr>\n  <td>Blue House</td>\n  <td>12</td>\n</tr>', '<tr>\n  <td>Green House</td>\n  <td>9</td>\n</tr>', '<h2>League Standings</h2>'],
    requirements: [
      { id: 'table', label: 'Create a <table> element', selector: 'table' },
      { id: 'th', label: 'Add at least 2 <th> header cells', selector: 'table th', minCount: 2, requireText: true },
      { id: 'td', label: 'Add at least 4 <td> data cells (2 team rows)', selector: 'table td', minCount: 4, requireText: true },
      { id: 'h2', label: 'Bonus ★★★: Add an <h2> title above the table', selector: 'h2', requireText: true, isBonusForThreeStars: true },
    ],
    hints: [
      '<tr> creates a table row, <th> creates a bold header cell, and <td> creates a data cell.',
      'Add two <tr> rows, each with two <td> cells (team name + points).',
      'Full 3★ example:\n<h2>League Standings</h2>\n<table>\n  <tr><th>Team</th><th>Points</th></tr>\n  <tr><td>Blue House</td><td>12</td></tr>\n  <tr><td>Green House</td><td>9</td></tr>\n</table>',
    ],
    referenceSolution:
      '<h2>League Standings</h2>\n<table>\n  <tr><th>Team</th><th>Points</th></tr>\n  <tr><td>Blue House</td><td>12</td></tr>\n  <tr><td>Green House</td><td>9</td></tr>\n</table>',
  },
  {
    id: 11,
    clientName: 'Arcade Help Center',
    clientIcon: '❓',
    urlSlug: 'interactive-faq',
    conceptLabel: 'Interactive HTML5',
    title: 'Zero-JS FAQ Accordion',
    brief: 'Build 2 clickable expanding FAQ items using pure HTML <details> and <summary> — try clicking them in the preview!',
    starterCode: '<h1>Help Center</h1>\n<details>\n  <summary>How do I earn 3 stars?</summary>\n  <p>Complete every core and bonus requirement!</p>\n</details>\n',
    allowedTokens: ['<details>\n  <summary>Question?</summary>\n  <p>Answer!</p>\n</details>'],
    requirements: [
      { id: 'h1', label: 'Add an <h1> page title', selector: 'h1', requireText: true },
      { id: 'det', label: 'Create at least 2 <details> accordions', selector: 'details', minCount: 2 },
      { id: 'sum', label: 'Include a <summary> inside each <details>', selector: 'details > summary', minCount: 2, requireText: true },
      { id: 'p', label: 'Bonus ★★★: Put a <p> answer inside each <details>', selector: 'details p', minCount: 2, requireText: true, isBonusForThreeStars: true },
    ],
    hints: [
      '<details> and <summary> create interactive dropdowns with ZERO JavaScript!',
      'Add a second <details> block with a <summary> question and <p> answer.',
      'Full 3★ example:\n<h1>Help Center</h1>\n<details>\n  <summary>How do I earn 3 stars?</summary>\n  <p>Finish all core and bonus checks!</p>\n</details>\n<details>\n  <summary>Does it work offline?</summary>\n  <p>Yes, 100% offline in your browser!</p>\n</details>',
    ],
    referenceSolution:
      '<h1>Help Center</h1>\n<details>\n  <summary>How do I earn 3 stars?</summary>\n  <p>Finish all core and bonus checks!</p>\n</details>\n<details>\n  <summary>Does it work offline?</summary>\n  <p>Yes, 100% offline in your browser!</p>\n</details>',
  },
  {
    id: 12,
    clientName: 'FutureLab Mini-Store',
    clientIcon: '🚀',
    urlSlug: 'agency-capstone',
    conceptLabel: 'Full Webpage Capstone',
    title: 'Launch Your First Site',
    brief: 'Ship a complete landing page combining <header> + <nav>, a <main> product list (<ul>), a signup <form>, and a <footer>!',
    starterCode: '<header>\n  <h1>FutureLab Store</h1>\n  <nav>\n    <a href="#kits">Kits</a>\n    <a href="#join">Join</a>\n  </nav>\n</header>\n',
    allowedTokens: [
      '<main>\n  <ul>\n    <li>Robot Kit</li>\n    <li>Python Workbook</li>\n  </ul>\n</main>',
      '<form>\n  <input type="email" placeholder="parent@email.com" />\n  <button>Subscribe</button>\n</form>',
      '<footer>Built with HTML5</footer>',
    ],
    requirements: [
      { id: 'header', label: '<header> with <h1> and <nav> links', selector: 'header nav a', minCount: 2, requireText: true, requireAttr: 'href' },
      { id: 'list', label: '<main> with a <ul> list of at least 2 items', selector: 'main ul li', minCount: 2, requireText: true },
      { id: 'form', label: 'Newsletter <form> with <input> and <button>', selector: 'form button', requireText: true },
      { id: 'footer', label: '<footer> at the bottom of the page', selector: 'footer', requireText: true },
      { id: 'email', label: 'Bonus ★★★: Use <input type="email"> in the form', selector: 'form input', attrEquals: { name: 'type', value: 'email' }, isBonusForThreeStars: true },
    ],
    hints: [
      'Combine what you learned across Missions 1–11 into one complete page!',
      'Add <main> with a <ul> (2 <li> items) + <form> (<input type="email"> + <button>), then <footer>.',
      'Full 3★ example:\n<header>\n  <h1>FutureLab Store</h1>\n  <nav><a href="#kits">Kits</a><a href="#join">Join</a></nav>\n</header>\n<main>\n  <ul><li>Robot Kit</li><li>Python Workbook</li></ul>\n  <form><input type="email" placeholder="you@mail.com" /><button>Subscribe</button></form>\n</main>\n<footer>© 2026 FutureLab</footer>',
    ],
    referenceSolution:
      '<header>\n  <h1>FutureLab Store</h1>\n  <nav><a href="#kits">Kits</a><a href="#join">Join</a></nav>\n</header>\n<main>\n  <ul><li>Robot Kit</li><li>Python Workbook</li></ul>\n  <form><input type="email" placeholder="you@mail.com" /><button>Subscribe</button></form>\n</main>\n<footer>© 2026 FutureLab</footer>',
  },
];

export const FREE_WEB_STARTER = `<header>
  <h1>My Awesome Webpage</h1>
  <nav>
    <a href="#about">About</a>
    <a href="#projects">Projects</a>
  </nav>
</header>

<main>
  <section>
    <h2>Hello, World! 👋</h2>
    <p>I built this webpage using <strong>real HTML5</strong> in FutureLab.</p>
    <ul>
      <li>Build games with Python</li>
      <li>Design websites with HTML</li>
      <li>Download and share with friends!</li>
    </ul>
    <button>Say Hi!</button>
  </section>
</main>

<footer>Made at FutureLab Web Craft Studio</footer>
`;
