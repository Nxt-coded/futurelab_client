export interface JsConcept {
  term: string;
  standsFor: string;
  represents: string;
  explanation: string;
  example: string;
}

export interface JsTestCase {
  name: string;
  check: (scope: Record<string, any>, logs: string[]) => { pass: boolean; detail: string };
}

export interface JsChallenge {
  id: string;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | 'Mastery';
  prompt: string;
  starterCode: string;
  solutionCode: string;
  returnExports: string[];
  tests: JsTestCase[];
}

export interface JsStageGroup {
  id: string;
  label: string;
  title: string;
  subtitle: string;
  objective: string;
  outcome: string;
  visualCaption: string;
  concepts: JsConcept[];
  quiz: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
  challenges: JsChallenge[];
}

export const JS_STAGE_GROUPS: JsStageGroup[] = [
  {
    id: 'stage-variables-flow',
    label: 'Stage 01',
    title: 'Variables, Scope & Control Flow',
    subtitle: '6 challenges · const, let, strict equality (===), conditionals & loops',
    objective:
      'Store values safely with const/let, avoid loose equality bugs with ===, and direct program flow with conditionals and loops.',
    outcome:
      'You can write clean variable bindings, multi-branch conditions, and loops without scope or type-coercion bugs.',
    visualCaption:
      'Live Motion: const locks bindings; let updates values inside { } block scope; === checks both value and type.',
    concepts: [
      {
        term: 'const vs let & Block Scope',
        standsFor: 'const = Fixed Binding | let = Reassignable Block-Scoped Variable',
        represents: 'A sealed box (const) vs an erasable whiteboard (let) scoped inside { }.',
        explanation: 'Default to const; use let only when a variable must be reassigned (like counters or accumulators).',
        example: `const school = "FutureLab";\nlet xp = 50;\nxp += 30; // 80`,
      },
      {
        term: 'Strict Equality (===) & Ternary (? :)',
        standsFor: '=== Checks Value AND Type | ? : Inline Conditional',
        represents: 'An exact lock-and-key check ("5" === 5 is false).',
        explanation: 'Always use === instead of == to prevent silent type coercion.',
        example: `const badge = score >= 70 ? "Passed" : "Retry";`,
      },
    ],
    quiz: {
      question: 'What does (10 === "10") evaluate to in JavaScript?',
      options: ['true', 'false', 'undefined'],
      correctIndex: 1,
      explanation: 'Strict equality (===) compares both type and value: Number 10 !== String "10".',
    },
    challenges: [
      {
        id: 'js-s1-c1',
        title: '01 · Declare & Update XP',
        difficulty: 'Beginner',
        prompt: 'Declare `const studentName = "Amara"` and `let xp = 50`, then add 30 to `xp` so it equals 80.',
        starterCode: `const studentName = "";\nlet xp = 0;\n\nconsole.log(studentName, xp);`,
        solutionCode: `const studentName = "Amara";\nlet xp = 50;\nxp += 30;\n\nconsole.log(studentName, xp);`,
        returnExports: ['studentName', 'xp'],
        tests: [
          { name: 'studentName === "Amara"', check: (s) => ({ pass: s.studentName === 'Amara', detail: `Got ${JSON.stringify(s.studentName)}` }) },
          { name: 'xp === 80', check: (s) => ({ pass: s.xp === 80, detail: `Got ${JSON.stringify(s.xp)}` }) },
        ],
      },
      {
        id: 'js-s1-c2',
        title: '02 · Strict Equality Check',
        difficulty: 'Beginner',
        prompt: 'Set `strictCheck` to `5 === "5"` and `looseNote` to `5 !== "5"` using strict operators.',
        starterCode: `const strictCheck = null;\nconst looseNote = null;`,
        solutionCode: `const strictCheck = 5 === "5";\nconst looseNote = 5 !== "5";`,
        returnExports: ['strictCheck', 'looseNote'],
        tests: [
          { name: 'strictCheck is false', check: (s) => ({ pass: s.strictCheck === false, detail: `Got ${s.strictCheck}` }) },
          { name: 'looseNote is true', check: (s) => ({ pass: s.looseNote === true, detail: `Got ${s.looseNote}` }) },
        ],
      },
      {
        id: 'js-s1-c3',
        title: '03 · Grade Classifier (if / else)',
        difficulty: 'Beginner',
        prompt: 'For `score = 84`, set `grade` to "A" (>=80), "B" (>=70), or "C", and `badge` to `score >= 70 ? "Passed" : "Retry"`.',
        starterCode: `const score = 84;\nlet grade = "";\nconst badge = "";`,
        solutionCode: `const score = 84;\nlet grade = "";\nif (score >= 80) grade = "A";\nelse if (score >= 70) grade = "B";\nelse grade = "C";\nconst badge = score >= 70 ? "Passed" : "Retry";`,
        returnExports: ['grade', 'badge'],
        tests: [
          { name: 'grade === "A"', check: (s) => ({ pass: s.grade === 'A', detail: `Got ${s.grade}` }) },
          { name: 'badge === "Passed"', check: (s) => ({ pass: s.badge === 'Passed', detail: `Got ${s.badge}` }) },
        ],
      },
      {
        id: 'js-s1-c4',
        title: '04 · Switch Role Router',
        difficulty: 'Beginner',
        prompt: 'Write `getAccess(role)` returning "Full" for "admin", "Teach" for "instructor", and "Learn" otherwise.',
        starterCode: `function getAccess(role) {\n  // use switch or if/else\n}`,
        solutionCode: `function getAccess(role) {\n  switch (role) {\n    case "admin": return "Full";\n    case "instructor": return "Teach";\n    default: return "Learn";\n  }\n}`,
        returnExports: ['getAccess'],
        tests: [
          {
            name: 'Handles admin, instructor, student',
            check: (s) => {
              const ok = s.getAccess?.('admin') === 'Full' && s.getAccess?.('instructor') === 'Teach' && s.getAccess?.('student') === 'Learn';
              return { pass: ok, detail: ok ? 'All roles matched!' : 'Check return values for each role.' };
            },
          },
        ],
      },
      {
        id: 'js-s1-c5',
        title: '05 · Sum Even Numbers (for...of)',
        difficulty: 'Intermediate',
        prompt: 'Loop over `numbers = [1, 2, 3, 4, 5, 6, 8]` and compute `evenSum` (should equal 20).',
        starterCode: `const numbers = [1, 2, 3, 4, 5, 6, 8];\nlet evenSum = 0;\n// loop and add even numbers`,
        solutionCode: `const numbers = [1, 2, 3, 4, 5, 6, 8];\nlet evenSum = 0;\nfor (const n of numbers) { if (n % 2 === 0) evenSum += n; }`,
        returnExports: ['evenSum'],
        tests: [
          { name: 'evenSum === 20', check: (s) => ({ pass: s.evenSum === 20, detail: `Got ${s.evenSum}` }) },
        ],
      },
      {
        id: 'js-s1-c6',
        title: '06 · Countdown Array (while)',
        difficulty: 'Intermediate',
        prompt: 'Use a `while` loop starting at `n = 5` to build `countdown` equal to `[5, 4, 3, 2, 1]`.',
        starterCode: `const countdown = [];\nlet n = 5;\n// while (n > 0) ...`,
        solutionCode: `const countdown = [];\nlet n = 5;\nwhile (n > 0) { countdown.push(n); n--; }`,
        returnExports: ['countdown'],
        tests: [
          { name: 'countdown === [5,4,3,2,1]', check: (s) => ({ pass: JSON.stringify(s.countdown) === '[5,4,3,2,1]', detail: `Got ${JSON.stringify(s.countdown)}` }) },
        ],
      },
    ],
  },
  {
    id: 'stage-string-methods',
    label: 'Stage 02',
    title: 'String Methods Mastery',
    subtitle: '6 challenges · trim, case, includes, slice, replaceAll, split/join & padStart',
    objective:
      'Clean, search, slice, format, and split text data using JavaScript’s built-in String prototype methods.',
    outcome:
      'You can normalize user inputs, extract substrings, mask sensitive IDs, and convert between strings and arrays.',
    visualCaption:
      'Live Motion: Strings are immutable — each method (.trim(), .toUpperCase(), .replaceAll()) returns a fresh transformed string.',
    concepts: [
      {
        term: '.trim(), .toLowerCase(), .toUpperCase()',
        standsFor: 'Whitespace Removal & Case Normalization Methods',
        represents: 'Cleaning messy user form inputs before saving or comparing.',
        explanation: 'Chaining `raw.trim().toLowerCase()` is the standard way to normalize emails and usernames.',
        example: `"  Ada@Mail.com ".trim().toLowerCase(); // "ada@mail.com"`,
      },
      {
        term: '.includes(), .startsWith(), .slice(), .replaceAll()',
        standsFor: 'Search, Substring Extraction & Global Replacement',
        represents: 'Checking prefixes, cutting slices by index, and swapping words across an entire string.',
        explanation: 'Note: `.slice(start, end)` extracts characters from `start` up to (not including) `end`.',
        example: `"FutureLab".slice(0, 6); // "Future"\n"a-b-c".replaceAll("-", "_"); // "a_b_c"`,
      },
      {
        term: '.split(), .join(), .padStart()',
        standsFor: 'String ↔ Array Conversion & Zero-Padding',
        represents: 'Turning CSV/slugs into arrays with `.split()` and formatting invoice IDs like `"007"` with `.padStart(3, "0")`.',
        explanation: '`.split(" ")` splits words into an array; `.join("-")` glues an array back into a slug.',
        example: `"7".padStart(3, "0"); // "007"`,
      },
    ],
    quiz: {
      question: 'What does `"  hello world  ".trim().slice(0, 5)` return?',
      options: ['"  hel"', '"hello"', '"world"'],
      correctIndex: 1,
      explanation: '.trim() removes leading/trailing spaces first, then .slice(0, 5) takes "hello".',
    },
    challenges: [
      {
        id: 'js-s2-c1',
        title: '01 · Clean & Normalize Email',
        difficulty: 'Beginner',
        prompt: 'Given `rawEmail = "  Amara@FutureLab.NG  "`, create `cleanEmail` trimmed and lowercased.',
        starterCode: `const rawEmail = "  Amara@FutureLab.NG  ";\nconst cleanEmail = "";`,
        solutionCode: `const rawEmail = "  Amara@FutureLab.NG  ";\nconst cleanEmail = rawEmail.trim().toLowerCase();`,
        returnExports: ['cleanEmail'],
        tests: [
          { name: 'cleanEmail === "amara@futurelab.ng"', check: (s) => ({ pass: s.cleanEmail === 'amara@futurelab.ng', detail: `Got ${JSON.stringify(s.cleanEmail)}` }) },
        ],
      },
      {
        id: 'js-s2-c2',
        title: '02 · URL & Keyword Check',
        difficulty: 'Beginner',
        prompt: 'Given `url = "https://futurelab.ng/courses"`, set `isHttps = url.startsWith("https://")` and `hasCourses = url.includes("courses")`.',
        starterCode: `const url = "https://futurelab.ng/courses";\nconst isHttps = false;\nconst hasCourses = false;`,
        solutionCode: `const url = "https://futurelab.ng/courses";\nconst isHttps = url.startsWith("https://");\nconst hasCourses = url.includes("courses");`,
        returnExports: ['isHttps', 'hasCourses'],
        tests: [
          { name: 'isHttps & hasCourses both true', check: (s) => ({ pass: s.isHttps === true && s.hasCourses === true, detail: `isHttps=${s.isHttps}, hasCourses=${s.hasCourses}` }) },
        ],
      },
      {
        id: 'js-s2-c3',
        title: '03 · Extract & Mask with slice()',
        difficulty: 'Intermediate',
        prompt: 'Given `phone = "08012345678"`, set `prefix = phone.slice(0, 3)` ("080") and `lastFour = phone.slice(-4)` ("5678").',
        starterCode: `const phone = "08012345678";\nconst prefix = "";\nconst lastFour = "";`,
        solutionCode: `const phone = "08012345678";\nconst prefix = phone.slice(0, 3);\nconst lastFour = phone.slice(-4);`,
        returnExports: ['prefix', 'lastFour'],
        tests: [
          { name: 'prefix === "080" & lastFour === "5678"', check: (s) => ({ pass: s.prefix === '080' && s.lastFour === '5678', detail: `prefix=${s.prefix}, lastFour=${s.lastFour}` }) },
        ],
      },
      {
        id: 'js-s2-c4',
        title: '04 · Replace & Build URL Slug',
        difficulty: 'Intermediate',
        prompt: 'Convert `title = "Learn JS Methods"` into `slug = "learn-js-methods"` using `.toLowerCase().replaceAll(" ", "-")`.',
        starterCode: `const title = "Learn JS Methods";\nconst slug = "";`,
        solutionCode: `const title = "Learn JS Methods";\nconst slug = title.toLowerCase().replaceAll(" ", "-");`,
        returnExports: ['slug'],
        tests: [
          { name: 'slug === "learn-js-methods"', check: (s) => ({ pass: s.slug === 'learn-js-methods', detail: `Got ${JSON.stringify(s.slug)}` }) },
        ],
      },
      {
        id: 'js-s2-c5',
        title: '05 · Split CSV & Rejoin',
        difficulty: 'Intermediate',
        prompt: 'Split `csv = "react,express,mongo"` into `arr` using `.split(",")`, then join with `" | "` into `formatted`.',
        starterCode: `const csv = "react,express,mongo";\nconst arr = [];\nconst formatted = "";`,
        solutionCode: `const csv = "react,express,mongo";\nconst arr = csv.split(",");\nconst formatted = arr.join(" | ");`,
        returnExports: ['arr', 'formatted'],
        tests: [
          { name: 'arr & formatted matched', check: (s) => ({ pass: JSON.stringify(s.arr) === '["react","express","mongo"]' && s.formatted === 'react | express | mongo', detail: `formatted=${JSON.stringify(s.formatted)}` }) },
        ],
      },
      {
        id: 'js-s2-c6',
        title: '06 · Format Student ID with padStart()',
        difficulty: 'Intermediate',
        prompt: 'Convert `num = 42` to string and pad it to 5 digits with `"0"` using `.padStart(5, "0")` prefixed by `"FL-"`: `"FL-00042"`.',
        starterCode: `const num = 42;\nconst studentId = "";`,
        solutionCode: `const num = 42;\nconst studentId = "FL-" + String(num).padStart(5, "0");`,
        returnExports: ['studentId'],
        tests: [
          { name: 'studentId === "FL-00042"', check: (s) => ({ pass: s.studentId === 'FL-00042', detail: `Got ${JSON.stringify(s.studentId)}` }) },
        ],
      },
    ],
  },
  {
    id: 'stage-array-methods',
    label: 'Stage 03',
    title: 'Array Methods Mastery',
    subtitle: '6 challenges · map, filter, reduce, find, some/every, sort & flat',
    objective:
      'Transform, filter, search, sort, and aggregate arrays declaratively without mutating original state.',
    outcome:
      'You can chain .filter(), .map(), .reduce(), .find(), and .sort() cleanly for real-world datasets.',
    visualCaption:
      'Live Motion: Array data flows through .filter() → .map() → .reduce() to produce clean derived outputs.',
    concepts: [
      {
        term: '.map(), .filter(), .reduce()',
        standsFor: 'Transform Every Item | Keep Matching Items | Fold Into Single Value',
        represents: 'The big 3 functional array methods used everywhere in React and Node.',
        explanation: 'All three return new values without mutating the source array.',
        example: `[1, 2, 3].map(x => x * 2); // [2, 4, 6]\n[1, 2, 3].reduce((a, b) => a + b, 0); // 6`,
      },
      {
        term: '.find(), .some(), .every()',
        standsFor: 'First Match | At Least One True | All True',
        represents: 'Quick search and boolean validation checks on lists.',
        explanation: '`.find()` returns the matching object itself (or `undefined`); `.some()`/`.every()` return booleans.',
        example: `users.find(u => u.id === 2);`,
      },
      {
        term: '[...arr].sort((a, b) => a - b) & .flat()',
        standsFor: 'Numeric Sort on Copy | Flatten Nested Arrays',
        represents: 'Sorting numbers properly (since default `.sort()` sorts alphabetically!) and flattening `[[1, 2], [3]]`.',
        explanation: 'Always copy `[...arr]` before `.sort()` because `.sort()` mutates in place.',
        example: `[10, 2, 5].sort((a, b) => a - b); // [2, 5, 10]`,
      },
    ],
    quiz: {
      question: 'What does `[10, 2, 30].sort()` (without a compare function) return?',
      options: ['[2, 10, 30]', '[10, 2, 30]', '[10, 30, 2]'],
      correctIndex: 1,
      explanation: 'Default .sort() converts numbers to strings ("10" < "2" < "30"), so always pass (a, b) => a - b for numbers!',
    },
    challenges: [
      {
        id: 'js-s3-c1',
        title: '01 · Filter & Map Passing Scores',
        difficulty: 'Beginner',
        prompt: 'From `scores = [45, 72, 88, 30, 95]`, create `passing = scores.filter(s => s >= 70)` and `curved = passing.map(s => s + 5)`.',
        starterCode: `const scores = [45, 72, 88, 30, 95];\nconst passing = [];\nconst curved = [];`,
        solutionCode: `const scores = [45, 72, 88, 30, 95];\nconst passing = scores.filter((s) => s >= 70);\nconst curved = passing.map((s) => s + 5);`,
        returnExports: ['passing', 'curved'],
        tests: [
          { name: 'passing === [72,88,95]', check: (s) => ({ pass: JSON.stringify(s.passing) === '[72,88,95]', detail: `Got ${JSON.stringify(s.passing)}` }) },
          { name: 'curved === [77,93,100]', check: (s) => ({ pass: JSON.stringify(s.curved) === '[77,93,100]', detail: `Got ${JSON.stringify(s.curved)}` }) },
        ],
      },
      {
        id: 'js-s3-c2',
        title: '02 · Total XP with reduce()',
        difficulty: 'Intermediate',
        prompt: 'Use `.reduce()` on `xpList = [120, 80, 200, 50]` to calculate `totalXp` (450).',
        starterCode: `const xpList = [120, 80, 200, 50];\nconst totalXp = 0;`,
        solutionCode: `const xpList = [120, 80, 200, 50];\nconst totalXp = xpList.reduce((sum, x) => sum + x, 0);`,
        returnExports: ['totalXp'],
        tests: [
          { name: 'totalXp === 450', check: (s) => ({ pass: s.totalXp === 450, detail: `Got ${s.totalXp}` }) },
        ],
      },
      {
        id: 'js-s3-c3',
        title: '03 · Find Student by ID (.find)',
        difficulty: 'Intermediate',
        prompt: 'Find the student object with `id === 2` from `students` using `.find()` and store in `found`.',
        starterCode: `const students = [{ id: 1, name: "Ada" }, { id: 2, name: "Tunde" }, { id: 3, name: "Zainab" }];\nconst found = null;`,
        solutionCode: `const students = [{ id: 1, name: "Ada" }, { id: 2, name: "Tunde" }, { id: 3, name: "Zainab" }];\nconst found = students.find((s) => s.id === 2);`,
        returnExports: ['found'],
        tests: [
          { name: 'found.name === "Tunde"', check: (s) => ({ pass: s.found?.id === 2 && s.found?.name === 'Tunde', detail: `Got ${JSON.stringify(s.found)}` }) },
        ],
      },
      {
        id: 'js-s3-c4',
        title: '04 · Check Conditions (.some & .every)',
        difficulty: 'Intermediate',
        prompt: 'Given `marks = [65, 80, 92]`, set `allPassed = marks.every(m => m >= 50)` and `hasDistinction = marks.some(m => m >= 90)`.',
        starterCode: `const marks = [65, 80, 92];\nconst allPassed = false;\nconst hasDistinction = false;`,
        solutionCode: `const marks = [65, 80, 92];\nconst allPassed = marks.every((m) => m >= 50);\nconst hasDistinction = marks.some((m) => m >= 90);`,
        returnExports: ['allPassed', 'hasDistinction'],
        tests: [
          { name: 'allPassed & hasDistinction are true', check: (s) => ({ pass: s.allPassed === true && s.hasDistinction === true, detail: `allPassed=${s.allPassed}, hasDistinction=${s.hasDistinction}` }) },
        ],
      },
      {
        id: 'js-s3-c5',
        title: '05 · Numeric Sort Descending',
        difficulty: 'Intermediate',
        prompt: 'Sort `nums = [10, 2, 45, 7]` from highest to lowest into `sortedDesc` without mutating `nums`.',
        starterCode: `const nums = [10, 2, 45, 7];\nconst sortedDesc = [];`,
        solutionCode: `const nums = [10, 2, 45, 7];\nconst sortedDesc = [...nums].sort((a, b) => b - a);`,
        returnExports: ['nums', 'sortedDesc'],
        tests: [
          { name: 'sortedDesc === [45,10,7,2] & nums unchanged', check: (s) => ({ pass: JSON.stringify(s.sortedDesc) === '[45,10,7,2]' && JSON.stringify(s.nums) === '[10,2,45,7]', detail: `sortedDesc=${JSON.stringify(s.sortedDesc)}` }) },
        ],
      },
      {
        id: 'js-s3-c6',
        title: '06 · Flatten & Slice Top 3 (.flat + .slice)',
        difficulty: 'Advanced',
        prompt: 'Flatten `nested = [[1, 2], [3, 4], [5]]` using `.flat()` and take the first 3 items with `.slice(0, 3)` into `topThree`.',
        starterCode: `const nested = [[1, 2], [3, 4], [5]];\nconst topThree = [];`,
        solutionCode: `const nested = [[1, 2], [3, 4], [5]];\nconst topThree = nested.flat().slice(0, 3);`,
        returnExports: ['topThree'],
        tests: [
          { name: 'topThree === [1,2,3]', check: (s) => ({ pass: JSON.stringify(s.topThree) === '[1,2,3]', detail: `Got ${JSON.stringify(s.topThree)}` }) },
        ],
      },
    ],
  },
  {
    id: 'stage-math-number',
    label: 'Stage 04',
    title: 'Number, Math & Date Methods',
    subtitle: '6 challenges · Parsing, toFixed, Math.round/floor/max/random & Date',
    objective:
      'Perform accurate numeric parsing, currency rounding, random number generation, and date formatting.',
    outcome:
      'You can convert user strings to numbers safely, format decimals, and work with Math & Date APIs.',
    visualCaption:
      'Live Motion: String "42.75px" → parseFloat() → Math.round() / .toFixed(2) → clean numeric output.',
    concepts: [
      {
        term: 'parseInt(), parseFloat(), Number(), .toFixed()',
        standsFor: 'Numeric Parsing & Fixed-Decimal Formatting',
        represents: 'Converting text like "99.456" into a Number and formatting to 2 decimals ("99.46").',
        explanation: 'Note: `.toFixed(2)` returns a String, so wrap in `Number(...)` if you need to keep calculating.',
        example: `parseFloat("12.5kg"); // 12.5\n(3.14159).toFixed(2); // "3.14"`,
      },
      {
        term: 'Math.round(), Math.floor(), Math.ceil(), Math.max(), Math.random()',
        standsFor: 'Built-In Math Utility Methods',
        represents: 'Rounding decimals, finding extremes with `Math.max(...arr)`, and generating random integers.',
        explanation: 'Random integer from 1 to N: `Math.floor(Math.random() * N) + 1`.',
        example: `Math.max(...[5, 19, 3]); // 19\nMath.floor(4.9); // 4`,
      },
    ],
    quiz: {
      question: 'What does `Math.floor(4.9)` return?',
      options: ['5', '4', '4.9'],
      correctIndex: 1,
      explanation: 'Math.floor() always rounds DOWN to the nearest integer (4). Math.ceil(4.1) rounds UP (5).',
    },
    challenges: [
      {
        id: 'js-s4-c1',
        title: '01 · Parse Pixels & Prices',
        difficulty: 'Beginner',
        prompt: 'Parse `widthStr = "320px"` with `parseInt` into `widthNum` (320) and `priceStr = "19.99"` with `parseFloat` into `priceNum` (19.99).',
        starterCode: `const widthStr = "320px";\nconst priceStr = "19.99";\nconst widthNum = 0;\nconst priceNum = 0;`,
        solutionCode: `const widthStr = "320px";\nconst priceStr = "19.99";\nconst widthNum = parseInt(widthStr, 10);\nconst priceNum = parseFloat(priceStr);`,
        returnExports: ['widthNum', 'priceNum'],
        tests: [
          { name: 'widthNum === 320 & priceNum === 19.99', check: (s) => ({ pass: s.widthNum === 320 && s.priceNum === 19.99, detail: `widthNum=${s.widthNum}, priceNum=${s.priceNum}` }) },
        ],
      },
      {
        id: 'js-s4-c2',
        title: '02 · Format GPA with toFixed(2)',
        difficulty: 'Beginner',
        prompt: 'Format `rawGpa = 3.846` to `"3.85"` using `.toFixed(2)` and store in `gpaText`.',
        starterCode: `const rawGpa = 3.846;\nconst gpaText = "";`,
        solutionCode: `const rawGpa = 3.846;\nconst gpaText = rawGpa.toFixed(2);`,
        returnExports: ['gpaText'],
        tests: [
          { name: 'gpaText === "3.85"', check: (s) => ({ pass: s.gpaText === '3.85', detail: `Got ${JSON.stringify(s.gpaText)}` }) },
        ],
      },
      {
        id: 'js-s4-c3',
        title: '03 · Floor, Ceil & Round',
        difficulty: 'Beginner',
        prompt: 'For `val = 7.3`, set `floored = Math.floor(val)` (7), `ceiled = Math.ceil(val)` (8), `rounded = Math.round(val)` (7).',
        starterCode: `const val = 7.3;\nconst floored = 0;\nconst ceiled = 0;\nconst rounded = 0;`,
        solutionCode: `const val = 7.3;\nconst floored = Math.floor(val);\nconst ceiled = Math.ceil(val);\nconst rounded = Math.round(val);`,
        returnExports: ['floored', 'ceiled', 'rounded'],
        tests: [
          { name: 'floored=7, ceiled=8, rounded=7', check: (s) => ({ pass: s.floored === 7 && s.ceiled === 8 && s.rounded === 7, detail: `Got ${s.floored}, ${s.ceiled}, ${s.rounded}` }) },
        ],
      },
      {
        id: 'js-s4-c4',
        title: '04 · Highest & Lowest via Spread',
        difficulty: 'Intermediate',
        prompt: 'Use `Math.max(...scores)` and `Math.min(...scores)` on `scores = [18, 94, 42, 67]` to set `highest` and `lowest`.',
        starterCode: `const scores = [18, 94, 42, 67];\nconst highest = 0;\nconst lowest = 0;`,
        solutionCode: `const scores = [18, 94, 42, 67];\nconst highest = Math.max(...scores);\nconst lowest = Math.min(...scores);`,
        returnExports: ['highest', 'lowest'],
        tests: [
          { name: 'highest=94 & lowest=18', check: (s) => ({ pass: s.highest === 94 && s.lowest === 18, detail: `highest=${s.highest}, lowest=${s.lowest}` }) },
        ],
      },
      {
        id: 'js-s4-c5',
        title: '05 · Dice Roll Generator (Math.random)',
        difficulty: 'Intermediate',
        prompt: 'Write `rollDice()` returning a random integer from `1` to `6` using `Math.floor(Math.random() * 6) + 1`.',
        starterCode: `function rollDice() {\n  return 0;\n}`,
        solutionCode: `function rollDice() {\n  return Math.floor(Math.random() * 6) + 1;\n}`,
        returnExports: ['rollDice'],
        tests: [
          {
            name: 'rollDice() always returns integer 1..6',
            check: (s) => {
              if (typeof s.rollDice !== 'function') return { pass: false, detail: 'Define rollDice()' };
              const vals = Array.from({ length: 20 }, () => s.rollDice());
              const ok = vals.every((v) => Number.isInteger(v) && v >= 1 && v <= 6);
              return { pass: ok, detail: ok ? `Sample rolls: ${vals.slice(0, 5).join(', ')}` : `Out of range: ${vals}` };
            },
          },
        ],
      },
      {
        id: 'js-s4-c6',
        title: '06 · Extract Year & Month from Date',
        difficulty: 'Intermediate',
        prompt: 'Given `d = new Date("2026-08-15T00:00:00Z")`, extract `year = d.getUTCFullYear()` (2026) and `iso = d.toISOString().slice(0, 10)` ("2026-08-15").',
        starterCode: `const d = new Date("2026-08-15T00:00:00Z");\nconst year = 0;\nconst iso = "";`,
        solutionCode: `const d = new Date("2026-08-15T00:00:00Z");\nconst year = d.getUTCFullYear();\nconst iso = d.toISOString().slice(0, 10);`,
        returnExports: ['year', 'iso'],
        tests: [
          { name: 'year=2026 & iso="2026-08-15"', check: (s) => ({ pass: s.year === 2026 && s.iso === '2026-08-15', detail: `year=${s.year}, iso=${s.iso}` }) },
        ],
      },
    ],
  },
  {
    id: 'stage-object-json-set',
    label: 'Stage 05',
    title: 'Object, JSON, Set & Map Methods',
    subtitle: '6 challenges · Object.keys/entries, destructuring, JSON, Set & Map',
    objective:
      'Inspect objects, serialize/parse JSON payloads, deduplicate arrays with Set, and safely access nested properties.',
    outcome:
      'You can handle API JSON payloads, immutable object updates, and fast Set/Map lookups.',
    visualCaption:
      'Live Motion: Object.entries(obj) turns key-value maps into iterable pairs; new Set(arr) removes duplicates.',
    concepts: [
      {
        term: 'Object.keys(), Object.values(), Object.entries()',
        standsFor: 'Static Object Inspection Methods',
        represents: 'Turning an object `{ a: 1, b: 2 }` into arrays of keys, values, or `[key, value]` pairs.',
        explanation: 'Essential for looping over dynamic dictionaries or counting properties.',
        example: `Object.keys({ a: 1, b: 2 }); // ["a", "b"]`,
      },
      {
        term: 'JSON.stringify() & JSON.parse() + new Set()',
        standsFor: 'JSON Text Serialization | Unique Value Collection',
        represents: 'Converting objects to text for APIs/localStorage, and deduplicating arrays with `[...new Set(arr)]`.',
        explanation: 'Use `?.` (optional chaining) and `??` (nullish coalescing) to avoid crashes on missing nested keys.',
        example: `const unique = [...new Set([1, 2, 2, 3])]; // [1, 2, 3]`,
      },
    ],
    quiz: {
      question: 'What is the shortest modern way to remove duplicate values from `const arr = [1, 2, 2, 3]`?',
      options: ['[...new Set(arr)]', 'arr.unique()', 'Object.keys(arr)'],
      correctIndex: 0,
      explanation: 'Set automatically keeps only unique values, and [...new Set(arr)] converts it back into an Array.',
    },
    challenges: [
      {
        id: 'js-s5-c1',
        title: '01 · Object.keys() & Object.values()',
        difficulty: 'Beginner',
        prompt: 'From `scores = { math: 90, js: 95, css: 85 }`, extract `subjects = Object.keys(scores)` and `total = Object.values(scores).reduce((a,b) => a+b, 0)`.',
        starterCode: `const scores = { math: 90, js: 95, css: 85 };\nconst subjects = [];\nconst total = 0;`,
        solutionCode: `const scores = { math: 90, js: 95, css: 85 };\nconst subjects = Object.keys(scores);\nconst total = Object.values(scores).reduce((a, b) => a + b, 0);`,
        returnExports: ['subjects', 'total'],
        tests: [
          { name: 'subjects & total=270 matched', check: (s) => ({ pass: JSON.stringify(s.subjects) === '["math","js","css"]' && s.total === 270, detail: `subjects=${JSON.stringify(s.subjects)}, total=${s.total}` }) },
        ],
      },
      {
        id: 'js-s5-c2',
        title: '02 · Destructuring & Spread Update',
        difficulty: 'Intermediate',
        prompt: 'Destructure `name` into `studentName` from `student = { name: "Chidi", xp: 100 }`, and create `promoted = { ...student, xp: 250, level: 2 }`.',
        starterCode: `const student = { name: "Chidi", xp: 100 };\nconst studentName = "";\nconst promoted = {};`,
        solutionCode: `const student = { name: "Chidi", xp: 100 };\nconst { name: studentName } = student;\nconst promoted = { ...student, xp: 250, level: 2 };`,
        returnExports: ['studentName', 'promoted'],
        tests: [
          { name: 'studentName="Chidi" & promoted updated', check: (s) => ({ pass: s.studentName === 'Chidi' && s.promoted?.xp === 250 && s.promoted?.level === 2, detail: `Got ${JSON.stringify(s.promoted)}` }) },
        ],
      },
      {
        id: 'js-s5-c3',
        title: '03 · Optional Chaining (?.) & Nullish (??)',
        difficulty: 'Intermediate',
        prompt: 'Safely read `user.profile?.city ?? "Lagos"` for `user = { name: "Ada" }` into `city`.',
        starterCode: `const user = { name: "Ada" };\nconst city = "";`,
        solutionCode: `const user = { name: "Ada" };\nconst city = user.profile?.city ?? "Lagos";`,
        returnExports: ['city'],
        tests: [
          { name: 'city === "Lagos"', check: (s) => ({ pass: s.city === 'Lagos', detail: `Got ${JSON.stringify(s.city)}` }) },
        ],
      },
      {
        id: 'js-s5-c4',
        title: '04 · JSON.parse() & JSON.stringify()',
        difficulty: 'Intermediate',
        prompt: 'Parse `raw = \'{"ok":true,"count":3}\'` into `parsed` via `JSON.parse`, then stringify `{ status: "ready" }` into `jsonText`.',
        starterCode: `const raw = '{"ok":true,"count":3}';\nconst parsed = null;\nconst jsonText = "";`,
        solutionCode: `const raw = '{"ok":true,"count":3}';\nconst parsed = JSON.parse(raw);\nconst jsonText = JSON.stringify({ status: "ready" });`,
        returnExports: ['parsed', 'jsonText'],
        tests: [
          { name: 'parsed.count===3 & jsonText valid', check: (s) => ({ pass: s.parsed?.ok === true && s.parsed?.count === 3 && s.jsonText === '{"status":"ready"}', detail: `jsonText=${s.jsonText}` }) },
        ],
      },
      {
        id: 'js-s5-c5',
        title: '05 · Deduplicate with new Set()',
        difficulty: 'Intermediate',
        prompt: 'Remove duplicates from `tags = ["js", "react", "js", "node", "react"]` into `uniqueTags` using `[...new Set(tags)]`.',
        starterCode: `const tags = ["js", "react", "js", "node", "react"];\nconst uniqueTags = [];`,
        solutionCode: `const tags = ["js", "react", "js", "node", "react"];\nconst uniqueTags = [...new Set(tags)];`,
        returnExports: ['uniqueTags'],
        tests: [
          { name: 'uniqueTags === ["js","react","node"]', check: (s) => ({ pass: JSON.stringify(s.uniqueTags) === '["js","react","node"]', detail: `Got ${JSON.stringify(s.uniqueTags)}` }) },
        ],
      },
      {
        id: 'js-s5-c6',
        title: '06 · Key-Value Lookup with new Map()',
        difficulty: 'Advanced',
        prompt: 'Create `roles = new Map()`, `.set("ada", "admin")` and `.set("tunde", "student")`, then set `adaRole = roles.get("ada")` and `size = roles.size`.',
        starterCode: `const roles = new Map();\nconst adaRole = "";\nconst size = 0;`,
        solutionCode: `const roles = new Map();\nroles.set("ada", "admin");\nroles.set("tunde", "student");\nconst adaRole = roles.get("ada");\nconst size = roles.size;`,
        returnExports: ['adaRole', 'size'],
        tests: [
          { name: 'adaRole="admin" & size=2', check: (s) => ({ pass: s.adaRole === 'admin' && s.size === 2, detail: `adaRole=${s.adaRole}, size=${s.size}` }) },
        ],
      },
    ],
  },
  {
    id: 'stage-functions',
    label: 'Stage 06',
    title: 'Functions, Closures & Callbacks',
    subtitle: '6 challenges · Arrow functions, defaults, rest (...args), closures & recursion',
    objective:
      'Build reusable functions with default parameters, rest arguments, higher-order callbacks, and closures.',
    outcome:
      'You can write modular functional JavaScript and factory closures.',
    visualCaption:
      'Live Motion: Arguments enter a function → inner closure remembers outer variables → return sends back the result.',
    concepts: [
      {
        term: 'Arrow Functions (=>), Default Params & Rest (...args)',
        standsFor: 'Concise Functions | Fallback Values | Variable-Length Arguments',
        represents: 'A flexible recipe that accepts any number of ingredients with `(...nums)`.',
        explanation: 'Use `return` to hand a value back to the caller.',
        example: `const sumAll = (...nums) => nums.reduce((a, b) => a + b, 0);`,
      },
      {
        term: 'Closures & Higher-Order Functions',
        standsFor: 'Functions Returning Functions | Functions Accepting Callbacks',
        represents: 'Remembering private state (like a multiplier or counter) across calls.',
        explanation: 'Powers React hooks, Express middleware, and array callbacks.',
        example: `const makeAdder = (x) => (y) => x + y;`,
      },
    ],
    quiz: {
      question: 'What does `const sum = (...nums) => nums.length;` return when called as `sum(4, 5, 6)`?',
      options: ['15', '3', 'undefined'],
      correctIndex: 1,
      explanation: 'The rest parameter `...nums` collects all arguments into an array `[4, 5, 6]`, whose length is 3.',
    },
    challenges: [
      {
        id: 'js-s6-c1',
        title: '01 · Discount with Default Param',
        difficulty: 'Beginner',
        prompt: 'Write `applyDiscount(price, percent = 10)` returning `price - (price * percent) / 100`.',
        starterCode: `function applyDiscount(price, percent = 10) {\n  return 0;\n}`,
        solutionCode: `function applyDiscount(price, percent = 10) {\n  return price - (price * percent) / 100;\n}`,
        returnExports: ['applyDiscount'],
        tests: [
          { name: 'applyDiscount(100, 20)===80 & default===90', check: (s) => ({ pass: s.applyDiscount?.(100, 20) === 80 && s.applyDiscount?.(100) === 90, detail: 'Checked both cases' }) },
        ],
      },
      {
        id: 'js-s6-c2',
        title: '02 · Arrow Function Rest Sum',
        difficulty: 'Intermediate',
        prompt: 'Write `sumAll = (...nums) => ...` that sums any number of arguments.',
        starterCode: `const sumAll = (...nums) => 0;`,
        solutionCode: `const sumAll = (...nums) => nums.reduce((a, b) => a + b, 0);`,
        returnExports: ['sumAll'],
        tests: [
          { name: 'sumAll(1,2,3,4) === 10', check: (s) => ({ pass: s.sumAll?.(1, 2, 3, 4) === 10 && s.sumAll?.() === 0, detail: `sumAll(1,2,3,4)=${s.sumAll?.(1, 2, 3, 4)}` }) },
        ],
      },
      {
        id: 'js-s6-c3',
        title: '03 · Multiplier Closure',
        difficulty: 'Intermediate',
        prompt: 'Write `makeMultiplier(factor)` returning a function `(n) => n * factor`.',
        starterCode: `const makeMultiplier = (factor) => {\n  return (n) => 0;\n};`,
        solutionCode: `const makeMultiplier = (factor) => (n) => n * factor;`,
        returnExports: ['makeMultiplier'],
        tests: [
          { name: 'makeMultiplier(3)(7) === 21', check: (s) => ({ pass: s.makeMultiplier?.(3)?.(7) === 21, detail: `Got ${s.makeMultiplier?.(3)?.(7)}` }) },
        ],
      },
      {
        id: 'js-s6-c4',
        title: '04 · Private Counter Closure',
        difficulty: 'Intermediate',
        prompt: 'Write `createCounter()` with private `let count = 0` returning `() => ++count`.',
        starterCode: `function createCounter() {\n  let count = 0;\n  return () => count;\n}`,
        solutionCode: `function createCounter() {\n  let count = 0;\n  return () => ++count;\n}`,
        returnExports: ['createCounter'],
        tests: [
          {
            name: 'Increments 1, 2, 3 independently',
            check: (s) => {
              const c = s.createCounter?.();
              const ok = typeof c === 'function' && c() === 1 && c() === 2 && c() === 3;
              return { pass: ok, detail: ok ? '1 -> 2 -> 3!' : 'Return () => ++count' };
            },
          },
        ],
      },
      {
        id: 'js-s6-c5',
        title: '05 · Higher-Order Transform Callback',
        difficulty: 'Intermediate',
        prompt: 'Write `runTwice(val, fn)` that applies callback `fn` twice: `fn(fn(val))`.',
        starterCode: `function runTwice(val, fn) {\n  return val;\n}`,
        solutionCode: `function runTwice(val, fn) {\n  return fn(fn(val));\n}`,
        returnExports: ['runTwice'],
        tests: [
          { name: 'runTwice(3, x => x * 2) === 12', check: (s) => ({ pass: s.runTwice?.(3, (x: number) => x * 2) === 12, detail: `Got ${s.runTwice?.(3, (x: number) => x * 2)}` }) },
        ],
      },
      {
        id: 'js-s6-c6',
        title: '06 · Factorial Recursion',
        difficulty: 'Advanced',
        prompt: 'Write recursive `factorial(n)` returning `1` when `n <= 1`, otherwise `n * factorial(n - 1)`.',
        starterCode: `function factorial(n) {\n  if (n <= 1) return 1;\n  return 0;\n}`,
        solutionCode: `function factorial(n) {\n  if (n <= 1) return 1;\n  return n * factorial(n - 1);\n}`,
        returnExports: ['factorial'],
        tests: [
          { name: 'factorial(5) === 120', check: (s) => ({ pass: s.factorial?.(5) === 120 && s.factorial?.(0) === 1, detail: `factorial(5)=${s.factorial?.(5)}` }) },
        ],
      },
    ],
  },
  {
    id: 'stage-oop-classes',
    label: 'Stage 07',
    title: 'Classes (OOP) & Inheritance',
    subtitle: '6 challenges · constructor, methods, static, getters & BankAccount capstone',
    objective:
      'Model real-world entities cleanly with ES6 classes, constructors, inheritance (extends/super), and encapsulation.',
    outcome:
      'You can design reusable OOP hierarchies and enforce state invariants inside class methods.',
    visualCaption:
      'Live Motion: class Blueprint stamps out instances with `this`, while `extends` + `super()` share parent behavior.',
    concepts: [
      {
        term: 'class, constructor(), this & Methods',
        standsFor: 'OOP Blueprint, Instance Initializer & Self-Reference',
        represents: 'Stamping out independent Student or BankAccount objects from one template.',
        explanation: 'Methods attached to the class operate on that instance’s `this` properties.',
        example: `class Box { constructor(v) { this.v = v; } }`,
      },
      {
        term: 'extends, super(), static, get/set',
        standsFor: 'Inheritance, Parent Constructor, Class-Level Helpers & Computed Properties',
        represents: 'Reusing parent class logic in specialized child classes.',
        explanation: 'Always call `super(...)` before accessing `this` in a subclass constructor.',
        example: `class Admin extends User { constructor(n) { super(n); } }`,
      },
    ],
    quiz: {
      question: 'In a child class constructor (`extends`), what must be called before using `this`?',
      options: ['new Parent()', 'super(...)', 'this.init()'],
      correctIndex: 1,
      explanation: 'super(...) initializes the parent class portion of `this`.',
    },
    challenges: [
      {
        id: 'js-s7-c1',
        title: '01 · Basic Student Class',
        difficulty: 'Intermediate',
        prompt: 'Create `class Student` with `constructor(name, xp = 0)` and `addXp(amount)` that adds `amount` to `this.xp` and returns `this.xp`.',
        starterCode: `class Student {\n  constructor(name, xp = 0) {\n    this.name = name;\n    this.xp = xp;\n  }\n  addXp(amount) {\n    return 0;\n  }\n}`,
        solutionCode: `class Student {\n  constructor(name, xp = 0) {\n    this.name = name;\n    this.xp = xp;\n  }\n  addXp(amount) {\n    this.xp += amount;\n    return this.xp;\n  }\n}`,
        returnExports: ['Student'],
        tests: [
          {
            name: 'Student.addXp(25) increments xp',
            check: (s) => {
              const st = s.Student ? new s.Student('Ada', 10) : null;
              const ok = st?.name === 'Ada' && st?.addXp(25) === 35;
              return { pass: ok, detail: ok ? 'Student.addXp passed!' : 'Check constructor and addXp()' };
            },
          },
        ],
      },
      {
        id: 'js-s7-c2',
        title: '02 · Inheritance with extends & super()',
        difficulty: 'Advanced',
        prompt: 'Create `Student` (`constructor(name, xp)`, `addXp(a)`) and `TeamLead extends Student` with `constructor(name, xp, team)` calling `super(name, xp)` and setting `this.team = team`.',
        starterCode: `class Student {\n  constructor(name, xp = 0) { this.name = name; this.xp = xp; }\n  addXp(a) { this.xp += a; return this.xp; }\n}\nclass TeamLead extends Student {\n  constructor(name, xp, team) {\n    // call super and set this.team\n  }\n}`,
        solutionCode: `class Student {\n  constructor(name, xp = 0) { this.name = name; this.xp = xp; }\n  addXp(a) { this.xp += a; return this.xp; }\n}\nclass TeamLead extends Student {\n  constructor(name, xp, team) {\n    super(name, xp);\n    this.team = team;\n  }\n}`,
        returnExports: ['Student', 'TeamLead'],
        tests: [
          {
            name: 'TeamLead inherits Student & sets team',
            check: (s) => {
              const tl = s.TeamLead ? new s.TeamLead('Ada', 100, 'Alpha') : null;
              const ok = tl instanceof s.Student && tl?.team === 'Alpha' && tl?.addXp(50) === 150;
              return { pass: ok, detail: ok ? 'Inheritance verified!' : 'Call super(name, xp) and set this.team' };
            },
          },
        ],
      },
      {
        id: 'js-s7-c3',
        title: '03 · Getter Property (get area)',
        difficulty: 'Intermediate',
        prompt: 'Create `class Rectangle` with `constructor(w, h)` and a getter `get area()` returning `this.w * this.h`.',
        starterCode: `class Rectangle {\n  constructor(w, h) { this.w = w; this.h = h; }\n  // add get area()\n}`,
        solutionCode: `class Rectangle {\n  constructor(w, h) { this.w = w; this.h = h; }\n  get area() { return this.w * this.h; }\n}`,
        returnExports: ['Rectangle'],
        tests: [
          { name: 'new Rectangle(4, 5).area === 20', check: (s) => ({ pass: s.Rectangle ? new s.Rectangle(4, 5).area === 20 : false, detail: 'Checked getter area' }) },
        ],
      },
      {
        id: 'js-s7-c4',
        title: '04 · Static Helper Method',
        difficulty: 'Intermediate',
        prompt: 'Create `class MathHelper` with a `static isEven(n)` method returning `n % 2 === 0`.',
        starterCode: `class MathHelper {\n  // static isEven(n)\n}`,
        solutionCode: `class MathHelper {\n  static isEven(n) { return n % 2 === 0; }\n}`,
        returnExports: ['MathHelper'],
        tests: [
          { name: 'MathHelper.isEven(4)===true & (5)===false', check: (s) => ({ pass: s.MathHelper?.isEven?.(4) === true && s.MathHelper?.isEven?.(5) === false, detail: 'Checked static isEven' }) },
        ],
      },
      {
        id: 'js-s7-c5',
        title: '05 · Method Chaining (return this)',
        difficulty: 'Advanced',
        prompt: 'Create `class QueryBuilder` with `this.parts = []`, `add(p)` pushing `p` and returning `this`, and `build()` returning `this.parts.join(" ")`.',
        starterCode: `class QueryBuilder {\n  constructor() { this.parts = []; }\n  add(p) { /* push & return this */ }\n  build() { return ""; }\n}`,
        solutionCode: `class QueryBuilder {\n  constructor() { this.parts = []; }\n  add(p) { this.parts.push(p); return this; }\n  build() { return this.parts.join(" "); }\n}`,
        returnExports: ['QueryBuilder'],
        tests: [
          { name: 'Chaining .add("SELECT").add("*").build()', check: (s) => ({ pass: s.QueryBuilder ? new s.QueryBuilder().add('SELECT').add('*').build() === 'SELECT *' : false, detail: 'Checked chaining' }) },
        ],
      },
      {
        id: 'js-s7-c6',
        title: '06 · Capstone: BankAccount Guardrails',
        difficulty: 'Mastery',
        prompt: 'Build `BankAccount(owner, balance = 0)` with `deposit(a)` (if a > 0), `withdraw(a)` (false if a <= 0 or a > balance, else subtracts and returns true), and `getBalance()`.',
        starterCode: `class BankAccount {\n  constructor(owner, balance = 0) { this.owner = owner; this.balance = balance; }\n  deposit(a) {}\n  withdraw(a) { return false; }\n  getBalance() { return this.balance; }\n}`,
        solutionCode: `class BankAccount {\n  constructor(owner, balance = 0) { this.owner = owner; this.balance = balance; }\n  deposit(a) { if (a > 0) this.balance += a; return this.balance; }\n  withdraw(a) { if (a <= 0 || a > this.balance) return false; this.balance -= a; return true; }\n  getBalance() { return this.balance; }\n}`,
        returnExports: ['BankAccount'],
        tests: [
          {
            name: 'Validates deposits & blocks overdrafts',
            check: (s) => {
              if (!s.BankAccount) return { pass: false, detail: 'BankAccount missing' };
              const acc = new s.BankAccount('Ada', 100);
              acc.deposit(50); acc.deposit(-10);
              const fail = acc.withdraw(200);
              const ok = acc.withdraw(40);
              const pass = fail === false && ok === true && acc.getBalance() === 110;
              return { pass, detail: pass ? 'BankAccount guardrails passed!' : `Balance=${acc.getBalance()}` };
            },
          },
        ],
      },
    ],
  },
  {
    id: 'stage-async-capstones',
    label: 'Stage 08',
    title: 'Async JS, Debugging & Capstones',
    subtitle: '6 challenges · Promises, async/await, try/catch, Debug Lab & Cart Capstone',
    objective:
      'Handle asynchronous Promises safely with async/await + try/catch, diagnose broken code, and build multi-step capstones.',
    outcome:
      'You are ready for full-stack MERN & React engineering with solid async and debugging skills.',
    visualCaption:
      'Live Motion: Pending Promise → await settles cleanly, or rejects into catch(err) safety net.',
    concepts: [
      {
        term: 'Promise, async / await & try / catch',
        standsFor: 'Asynchronous Value Wrapper & Clean Error Handling',
        represents: 'Waiting on network/DB calls without freezing the UI, and catching failures gracefully.',
        explanation: 'Use `Promise.all([...])` to run independent async tasks in parallel.',
        example: `const [u, p] = await Promise.all([getUser(), getPosts()]);`,
      },
    ],
    quiz: {
      question: 'Which method runs multiple independent Promises in parallel and waits for all of them?',
      options: ['Promise.all([...])', 'Promise.wait()', 'async.loop()'],
      correctIndex: 0,
      explanation: 'Promise.all([...]) resolves once every Promise in the array resolves.',
    },
    challenges: [
      {
        id: 'js-s8-c1',
        title: '01 · Async Safe Fetcher (try/catch)',
        difficulty: 'Mastery',
        prompt: 'Write `async function safeGet(shouldFail)` returning `"OK"` on resolve or `"Error caught"` inside `catch`.',
        starterCode: `async function safeGet(shouldFail) {\n  try {\n    if (shouldFail) await Promise.reject(new Error("Net"));\n    return await Promise.resolve("OK");\n  } catch (err) {\n    return "";\n  }\n}`,
        solutionCode: `async function safeGet(shouldFail) {\n  try {\n    if (shouldFail) await Promise.reject(new Error("Net"));\n    return await Promise.resolve("OK");\n  } catch (err) {\n    return "Error caught";\n  }\n}`,
        returnExports: ['safeGet'],
        tests: [
          { name: 'safeGet(false)->"OK" & safeGet(true)->"Error caught"', check: (s) => ({ pass: s.__asyncOk === true && s.__asyncCatch === true, detail: 'Checked async resolve & reject' }) },
        ],
      },
      {
        id: 'js-s8-c2',
        title: '02 · Parallel Fetch (Promise.all)',
        difficulty: 'Mastery',
        prompt: 'Write `async function loadPair()` using `Promise.all([Promise.resolve("A"), Promise.resolve("B")])` and returning the array `["A", "B"]`.',
        starterCode: `async function loadPair() {\n  return [];\n}`,
        solutionCode: `async function loadPair() {\n  return await Promise.all([Promise.resolve("A"), Promise.resolve("B")]);\n}`,
        returnExports: ['loadPair'],
        tests: [
          { name: 'loadPair() resolves to ["A","B"]', check: (s) => ({ pass: JSON.stringify(s.__pairOut) === '["A","B"]', detail: `Got ${JSON.stringify(s.__pairOut)}` }) },
        ],
      },
      {
        id: 'js-s8-c3',
        title: '03 · Debug Lab: Fix 3 Bugs',
        difficulty: 'Advanced',
        prompt: 'Fix the 3 bugs in `countPassed(scores)`: off-by-one `<=`, assignment `=`, and missing `return count;`.',
        starterCode: `function countPassed(scores) {\n  let count = 0;\n  for (let i = 0; i <= scores.length; i++) {\n    if (scores[i] = 50) count++;\n  }\n}`,
        solutionCode: `function countPassed(scores) {\n  let count = 0;\n  for (let i = 0; i < scores.length; i++) {\n    if (scores[i] >= 50) count++;\n  }\n  return count;\n}`,
        returnExports: ['countPassed'],
        tests: [
          { name: 'countPassed([30,50,85,49,90]) === 3', check: (s) => ({ pass: s.countPassed?.([30, 50, 85, 49, 90]) === 3 && s.countPassed?.([10, 20]) === 0, detail: `Got ${s.countPassed?.([30, 50, 85, 49, 90])}` }) },
        ],
      },
      {
        id: 'js-s8-c4',
        title: '04 · Capstone: Shopping Cart Summary',
        difficulty: 'Mastery',
        prompt: 'Write `cartSummary(items)` returning `{ total, itemCount, hasDiscount: total >= 100 }`.',
        starterCode: `function cartSummary(items) {\n  return { total: 0, itemCount: 0, hasDiscount: false };\n}`,
        solutionCode: `function cartSummary(items) {\n  const total = items.reduce((s, it) => s + it.price * it.qty, 0);\n  const itemCount = items.reduce((s, it) => s + it.qty, 0);\n  return { total, itemCount, hasDiscount: total >= 100 };\n}`,
        returnExports: ['cartSummary'],
        tests: [
          {
            name: 'Computes total=110, itemCount=5, hasDiscount=true',
            check: (s) => {
              const out = s.cartSummary?.([{ price: 40, qty: 2 }, { price: 10, qty: 3 }]);
              const ok = out?.total === 110 && out?.itemCount === 5 && out?.hasDiscount === true;
              return { pass: ok, detail: `Got ${JSON.stringify(out)}` };
            },
          },
        ],
      },
      {
        id: 'js-s8-c5',
        title: '05 · Capstone: Word Frequency Counter',
        difficulty: 'Mastery',
        prompt: 'Write `wordCounts(sentence)` splitting by `" "` and returning an object of word counts (e.g. `"go js go"` -> `{ go: 2, js: 1 }`).',
        starterCode: `function wordCounts(sentence) {\n  const counts = {};\n  return counts;\n}`,
        solutionCode: `function wordCounts(sentence) {\n  const counts = {};\n  for (const w of sentence.trim().split(/\\s+/)) {\n    if (w) counts[w] = (counts[w] || 0) + 1;\n  }\n  return counts;\n}`,
        returnExports: ['wordCounts'],
        tests: [
          { name: 'wordCounts("go js go") -> {go:2, js:1}', check: (s) => ({ pass: JSON.stringify(s.wordCounts?.('go js go')) === '{"go":2,"js":1}', detail: `Got ${JSON.stringify(s.wordCounts?.('go js go'))}` }) },
        ],
      },
      {
        id: 'js-s8-c6',
        title: '06 · Capstone: Group Students by Track',
        difficulty: 'Mastery',
        prompt: 'Write `groupByTrack(list)` grouping `[{ name:"Ada", track:"MERN" }, ...]` into `{ MERN: ["Ada", ...], React: [...] }`.',
        starterCode: `function groupByTrack(list) {\n  const groups = {};\n  return groups;\n}`,
        solutionCode: `function groupByTrack(list) {\n  const groups = {};\n  for (const s of list) {\n    if (!groups[s.track]) groups[s.track] = [];\n    groups[s.track].push(s.name);\n  }\n  return groups;\n}`,
        returnExports: ['groupByTrack'],
        tests: [
          {
            name: 'Groups names by track cleanly',
            check: (s) => {
              const out = s.groupByTrack?.([{ name: 'Ada', track: 'MERN' }, { name: 'Tunde', track: 'React' }, { name: 'Zainab', track: 'MERN' }]);
              const ok = JSON.stringify(out?.MERN) === '["Ada","Zainab"]' && JSON.stringify(out?.React) === '["Tunde"]';
              return { pass: ok, detail: `Got ${JSON.stringify(out)}` };
            },
          },
        ],
      },
    ],
  },
];
