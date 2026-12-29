export interface UiChallenge {
  id: string;
  tier: 'Simple' | 'Intermediate' | 'Complex' | 'Mastery';
  title: string;
  concept: string;
  brief: string;
  starterCode: string;
  solutionCode: string;
  check: (code: string) => { pass: boolean; detail: string };
}

export interface UiStageGroup {
  id: string;
  label: string;
  title: string;
  subtitle: string;
  challenges: UiChallenge[];
}

export const UI_STAGE_GROUPS: UiStageGroup[] = [
  {
    id: 'stage-1',
    label: 'Stage 01',
    title: 'Flexbox & Alignment',
    subtitle: '8 challenges · Mastering flex, justify, items, gap & wrapping',
    challenges: [
      {
        id: 's1-navbar',
        tier: 'Simple',
        title: '01 · Flexbox Navbar',
        concept: 'flex items-center justify-between',
        brief: 'Align the brand on the left and Sign In button on the right using `flex items-center justify-between`.',
        starterCode: `function TargetUI() {\n  return (\n    <nav className="p-4 bg-slate-900 rounded-xl border border-slate-700">\n      <span className="font-black text-white">FutureLab</span>\n      <button className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold">Sign In</button>\n    </nav>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  return (\n    <nav className="flex items-center justify-between p-4 bg-slate-900 rounded-xl border border-slate-700">\n      <span className="font-black text-white">FutureLab</span>\n      <button className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold">Sign In</button>\n    </nav>\n  );\n}`,
        check: (c) => {
          const pass = /\bflex\b/.test(c) && /\bjustify-between\b/.test(c) && /\bitems-center\b/.test(c);
          return { pass, detail: pass ? 'Navbar aligned!' : 'Add flex, items-center, and justify-between.' };
        },
      },
      {
        id: 's1-center-hero',
        tier: 'Simple',
        title: '02 · Centered Hero Card',
        concept: 'flex flex-col items-center justify-center text-center',
        brief: 'Center the badge, title, and CTA button vertically & horizontally inside the hero box.',
        starterCode: `function TargetUI() {\n  return (\n    <div className="min-h-[160px] p-6 rounded-2xl bg-gradient-to-br from-indigo-950 to-slate-900 border border-indigo-500/30">\n      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">NEW</span>\n      <h2 className="text-lg font-black text-white mt-2">Build the Future</h2>\n      <button className="mt-3 px-4 py-2 rounded-xl bg-sky-500 text-slate-950 text-xs font-black">Get Started</button>\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  return (\n    <div className="min-h-[160px] flex flex-col items-center justify-center text-center p-6 rounded-2xl bg-gradient-to-br from-indigo-950 to-slate-900 border border-indigo-500/30">\n      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">NEW</span>\n      <h2 className="text-lg font-black text-white mt-2">Build the Future</h2>\n      <button className="mt-3 px-4 py-2 rounded-xl bg-sky-500 text-slate-950 text-xs font-black">Get Started</button>\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\bflex-col\b/.test(c) && /\bitems-center\b/.test(c) && /\bjustify-center\b/.test(c);
          return { pass, detail: pass ? 'Hero centered!' : 'Add flex flex-col items-center justify-center.' };
        },
      },
      {
        id: 's1-pill-row',
        tier: 'Simple',
        title: '03 · Wrapping Tag Toolbar',
        concept: 'flex flex-wrap gap-2',
        brief: 'Make the skill tags sit in a wrapping horizontal row with `flex flex-wrap gap-2`.',
        starterCode: `function TargetUI() {\n  return (\n    <div className="p-4 rounded-xl bg-slate-900 border border-slate-700">\n      {['HTML', 'Tailwind', 'JavaScript', 'React', 'Node.js', 'MongoDB'].map((t) => (\n        <span key={t} className="px-3 py-1 rounded-full bg-sky-500/15 text-sky-300 text-xs font-bold">{t}</span>\n      ))}\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  return (\n    <div className="flex flex-wrap gap-2 p-4 rounded-xl bg-slate-900 border border-slate-700">\n      {['HTML', 'Tailwind', 'JavaScript', 'React', 'Node.js', 'MongoDB'].map((t) => (\n        <span key={t} className="px-3 py-1 rounded-full bg-sky-500/15 text-sky-300 text-xs font-bold">{t}</span>\n      ))}\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\bflex\b/.test(c) && /\bflex-wrap\b/.test(c) && /\bgap-/.test(c);
          return { pass, detail: pass ? 'Wrapping flex row verified!' : 'Add flex, flex-wrap, and gap-2.' };
        },
      },
      {
        id: 's1-profile-row',
        tier: 'Simple',
        title: '04 · Avatar + Action Row',
        concept: 'flex items-center gap-3 + flex-1',
        brief: 'Align the avatar, middle info (`flex-1`), and Follow button on one row using `flex items-center gap-3`.',
        starterCode: `function TargetUI() {\n  return (\n    <div className="p-4 rounded-xl bg-slate-900 border border-slate-700">\n      <div className="w-10 h-10 rounded-full bg-indigo-500 flex items-center justify-center font-black text-white">AO</div>\n      <div className="min-w-0">\n        <div className="text-xs font-bold text-white">Amara Okafor</div>\n        <div className="text-[11px] text-slate-400">SSS 3 · MERN</div>\n      </div>\n      <button className="px-3 py-1 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold">Follow</button>\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  return (\n    <div className="flex items-center gap-3 p-4 rounded-xl bg-slate-900 border border-slate-700">\n      <div className="w-10 h-10 rounded-full bg-indigo-500 flex items-center justify-center font-black text-white">AO</div>\n      <div className="flex-1 min-w-0">\n        <div className="text-xs font-bold text-white">Amara Okafor</div>\n        <div className="text-[11px] text-slate-400">SSS 3 · MERN</div>\n      </div>\n      <button className="px-3 py-1 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold">Follow</button>\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\bflex\b/.test(c) && /\bitems-center\b/.test(c) && /\bflex-1\b/.test(c);
          return { pass, detail: pass ? 'Profile row verified!' : 'Add flex items-center gap-3 on container and flex-1 on middle block.' };
        },
      },
      {
        id: 's1-split-footer',
        tier: 'Simple',
        title: '05 · Responsive Stack-to-Row Footer',
        concept: 'flex flex-col sm:flex-row sm:items-center justify-between',
        brief: 'Stack links vertically on mobile (`flex-col`) and switch to a horizontal row on `sm:` screens (`sm:flex-row`).',
        starterCode: `function TargetUI() {\n  return (\n    <footer className="gap-3 p-4 rounded-xl bg-slate-900 border border-slate-700 text-xs">\n      <span className="text-slate-400">© 2026 FutureLab</span>\n      <div className="flex gap-4 text-sky-300 font-bold">\n        <span>Docs</span><span>GitHub</span><span>Support</span>\n      </div>\n    </footer>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  return (\n    <footer className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-900 border border-slate-700 text-xs">\n      <span className="text-slate-400">© 2026 FutureLab</span>\n      <div className="flex gap-4 text-sky-300 font-bold">\n        <span>Docs</span><span>GitHub</span><span>Support</span>\n      </div>\n    </footer>\n  );\n}`,
        check: (c) => {
          const pass = /\bflex-col\b/.test(c) && /\bsm:flex-row\b/.test(c) && /\bjustify-between\b/.test(c);
          return { pass, detail: pass ? 'Responsive footer verified!' : 'Use flex-col sm:flex-row justify-between.' };
        },
      },
      {
        id: 's1-right-actions',
        tier: 'Simple',
        title: '06 · Right-Aligned Action Bar',
        concept: 'flex items-center justify-end gap-2',
        brief: 'Push Cancel and Save Changes buttons to the right edge using `flex items-center justify-end gap-2`.',
        starterCode: `function TargetUI() {\n  return (\n    <div className="p-3 rounded-xl bg-slate-900 border border-slate-700">\n      <button className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold">Cancel</button>\n      <button className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold">Save Changes</button>\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  return (\n    <div className="flex items-center justify-end gap-2 p-3 rounded-xl bg-slate-900 border border-slate-700">\n      <button className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold">Cancel</button>\n      <button className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold">Save Changes</button>\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\bflex\b/.test(c) && /\bjustify-end\b/.test(c) && /\bgap-/.test(c);
          return { pass, detail: pass ? 'Right-aligned bar verified!' : 'Add flex items-center justify-end gap-2.' };
        },
      },
      {
        id: 's1-badge-card',
        tier: 'Simple',
        title: '07 · Card with Bottom-Pinned CTA',
        concept: 'flex flex-col justify-between min-h-[150px]',
        brief: 'Use `flex flex-col justify-between min-h-[150px]` so the footer action stays pinned to the bottom.',
        starterCode: `function TargetUI() {\n  return (\n    <div className="min-h-[150px] p-4 rounded-xl bg-slate-900 border border-slate-700">\n      <div>\n        <div className="text-xs font-black text-white">Python Basics</div>\n        <p className="text-[11px] text-slate-400 mt-1">12 interactive lessons.</p>\n      </div>\n      <button className="self-start px-3 py-1 rounded-lg bg-indigo-600 text-white text-xs font-bold">Start →</button>\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  return (\n    <div className="min-h-[150px] flex flex-col justify-between p-4 rounded-xl bg-slate-900 border border-slate-700">\n      <div>\n        <div className="text-xs font-black text-white">Python Basics</div>\n        <p className="text-[11px] text-slate-400 mt-1">12 interactive lessons.</p>\n      </div>\n      <button className="self-start px-3 py-1 rounded-lg bg-indigo-600 text-white text-xs font-bold">Start →</button>\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\bflex-col\b/.test(c) && /\bjustify-between\b/.test(c);
          return { pass, detail: pass ? 'Bottom-pinned card verified!' : 'Add flex flex-col justify-between.' };
        },
      },
      {
        id: 's1-timeline',
        tier: 'Simple',
        title: '08 · Activity Timeline Row',
        concept: 'flex items-start gap-3 + shrink-0',
        brief: 'Align the milestone dot cleanly at the top-left of multi-line text using `flex items-start gap-3` and `shrink-0`.',
        starterCode: `function TargetUI() {\n  return (\n    <div className="p-4 rounded-xl bg-slate-900 border border-slate-700">\n      <span className="w-3 h-3 mt-1 rounded-full bg-emerald-400" />\n      <div>\n        <div className="text-xs font-bold text-white">Deployed to Production</div>\n        <p className="text-[11px] text-slate-400">Build succeeded in 18s and PWA cache updated.</p>\n      </div>\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  return (\n    <div className="flex items-start gap-3 p-4 rounded-xl bg-slate-900 border border-slate-700">\n      <span className="w-3 h-3 mt-1 rounded-full bg-emerald-400 shrink-0" />\n      <div>\n        <div className="text-xs font-bold text-white">Deployed to Production</div>\n        <p className="text-[11px] text-slate-400">Build succeeded in 18s and PWA cache updated.</p>\n      </div>\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\bflex\b/.test(c) && /\bitems-start\b/.test(c) && /\bshrink-0\b/.test(c);
          return { pass, detail: pass ? 'Timeline row verified!' : 'Add flex items-start gap-3 and shrink-0 on the dot.' };
        },
      },
    ],
  },
  {
    id: 'stage-2',
    label: 'Stage 02',
    title: 'CSS Grid & Responsive Layouts',
    subtitle: '8 challenges · Multi-column grids, spans & dashboard shells',
    challenges: [
      {
        id: 's2-grid3',
        tier: 'Simple',
        title: '01 · Responsive 3-Card Grid',
        concept: 'grid grid-cols-1 md:grid-cols-3 gap-4',
        brief: 'Arrange 3 cards in 1 column on mobile and 3 columns on `md:` screens with `gap-4`.',
        starterCode: `function TargetUI() {\n  return (\n    <div className="p-2">\n      <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs font-bold">Card 1</div>\n      <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs font-bold">Card 2</div>\n      <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs font-bold">Card 3</div>\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  return (\n    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-2">\n      <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs font-bold">Card 1</div>\n      <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs font-bold">Card 2</div>\n      <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs font-bold">Card 3</div>\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\bgrid\b/.test(c) && /\bmd:grid-cols-3\b/.test(c) && /\bgap-/.test(c);
          return { pass, detail: pass ? '3-column grid verified!' : 'Add grid grid-cols-1 md:grid-cols-3 gap-4.' };
        },
      },
      {
        id: 's2-kpi4',
        tier: 'Simple',
        title: '02 · 4-Stat KPI Strip',
        concept: 'grid grid-cols-2 md:grid-cols-4 gap-3',
        brief: 'Display 4 KPI boxes in a 2×2 mobile grid and 4×1 desktop row (`grid-cols-2 md:grid-cols-4 gap-3`).',
        starterCode: `function TargetUI() {\n  return (\n    <div className="p-2">\n      {['XP: 840', 'Streak: 9d', 'Labs: 14', 'Rank: #3'].map((k) => (\n        <div key={k} className="p-3 rounded-xl bg-slate-900 border border-slate-700 text-xs font-black text-emerald-300">{k}</div>\n      ))}\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  return (\n    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-2">\n      {['XP: 840', 'Streak: 9d', 'Labs: 14', 'Rank: #3'].map((k) => (\n        <div key={k} className="p-3 rounded-xl bg-slate-900 border border-slate-700 text-xs font-black text-emerald-300">{k}</div>\n      ))}\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\bgrid-cols-2\b/.test(c) && /\bmd:grid-cols-4\b/.test(c);
          return { pass, detail: pass ? '4-stat KPI grid verified!' : 'Add grid grid-cols-2 md:grid-cols-4 gap-3.' };
        },
      },
      {
        id: 's2-bento-span',
        tier: 'Intermediate',
        title: '03 · Bento Grid with col-span-2',
        concept: 'grid-cols-1 md:grid-cols-3 + md:col-span-2',
        brief: 'Make the Featured card span 2 columns (`md:col-span-2`) inside a 3-column grid.',
        starterCode: `function TargetUI() {\n  return (\n    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">\n      <div className="p-4 rounded-xl bg-indigo-950/60 border border-indigo-500/40 text-xs font-bold text-white">Featured (2 cols)</div>\n      <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-slate-300">Side (1 col)</div>\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  return (\n    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">\n      <div className="md:col-span-2 p-4 rounded-xl bg-indigo-950/60 border border-indigo-500/40 text-xs font-bold text-white">Featured (2 cols)</div>\n      <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-slate-300">Side (1 col)</div>\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\bmd:col-span-2\b/.test(c);
          return { pass, detail: pass ? 'Bento col-span-2 verified!' : 'Add md:col-span-2 to the Featured card.' };
        },
      },
      {
        id: 's2-sidebar-shell',
        tier: 'Intermediate',
        title: '04 · Sidebar + Main App Shell',
        concept: 'grid-cols-1 md:grid-cols-12 (col-span-4 + col-span-8)',
        brief: 'Create a 12-column shell where Sidebar uses `md:col-span-4` and Main Content uses `md:col-span-8`.',
        starterCode: `function TargetUI() {\n  return (\n    <div className="grid grid-cols-1 gap-3">\n      <aside className="p-4 rounded-xl bg-slate-900 border border-slate-700 text-xs text-sky-300 font-bold">Sidebar</aside>\n      <main className="p-4 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-bold">Main Workspace</main>\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  return (\n    <div className="grid grid-cols-1 md:grid-cols-12 gap-3">\n      <aside className="md:col-span-4 p-4 rounded-xl bg-slate-900 border border-slate-700 text-xs text-sky-300 font-bold">Sidebar</aside>\n      <main className="md:col-span-8 p-4 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-bold">Main Workspace</main>\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\bmd:grid-cols-12\b/.test(c) && /\bmd:col-span-4\b/.test(c) && /\bmd:col-span-8\b/.test(c);
          return { pass, detail: pass ? '12-col shell verified!' : 'Use md:grid-cols-12 with md:col-span-4 and md:col-span-8.' };
        },
      },
      {
        id: 's2-split-hero',
        tier: 'Intermediate',
        title: '05 · Split Feature & Preview Grid',
        concept: 'grid grid-cols-1 md:grid-cols-2 items-center gap-4',
        brief: 'Place the text pitch on the left and visual preview box on the right using a 2-column centered grid.',
        starterCode: `function TargetUI() {\n  return (\n    <div className="p-4 rounded-xl bg-slate-900 border border-slate-700">\n      <div>\n        <h3 className="text-sm font-black text-white">Ship Faster</h3>\n        <p className="text-xs text-slate-400 mt-1">Build full-stack apps in minutes.</p>\n      </div>\n      <div className="h-24 rounded-lg bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-xs text-indigo-300 font-mono">Preview</div>\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  return (\n    <div className="grid grid-cols-1 md:grid-cols-2 items-center gap-4 p-4 rounded-xl bg-slate-900 border border-slate-700">\n      <div>\n        <h3 className="text-sm font-black text-white">Ship Faster</h3>\n        <p className="text-xs text-slate-400 mt-1">Build full-stack apps in minutes.</p>\n      </div>\n      <div className="h-24 rounded-lg bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-xs text-indigo-300 font-mono">Preview</div>\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\bmd:grid-cols-2\b/.test(c) && /\bitems-center\b/.test(c);
          return { pass, detail: pass ? 'Split hero grid verified!' : 'Add grid grid-cols-1 md:grid-cols-2 items-center gap-4.' };
        },
      },
      {
        id: 's2-pricing-2',
        tier: 'Intermediate',
        title: '06 · 2-Column Pricing Comparison',
        concept: 'grid grid-cols-1 sm:grid-cols-2 gap-4',
        brief: 'Render Free and Pro plan cards side by side on `sm:` and larger screens.',
        starterCode: `function TargetUI() {\n  return (\n    <div className="gap-4">\n      <div className="p-4 rounded-xl bg-slate-900 border border-slate-700"><div className="text-xs text-slate-400">Free</div><div className="text-lg font-black text-white">₦0</div></div>\n      <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/40"><div className="text-xs text-emerald-300">Pro</div><div className="text-lg font-black text-white">₦10,000</div></div>\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  return (\n    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">\n      <div className="p-4 rounded-xl bg-slate-900 border border-slate-700"><div className="text-xs text-slate-400">Free</div><div className="text-lg font-black text-white">₦0</div></div>\n      <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/40"><div className="text-xs text-emerald-300">Pro</div><div className="text-lg font-black text-white">₦10,000</div></div>\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\bgrid\b/.test(c) && /\bsm:grid-cols-2\b/.test(c);
          return { pass, detail: pass ? 'Pricing comparison grid verified!' : 'Add grid grid-cols-1 sm:grid-cols-2 gap-4.' };
        },
      },
      {
        id: 's2-gallery',
        tier: 'Intermediate',
        title: '07 · Compact 6-Tile Media Grid',
        concept: 'grid grid-cols-3 sm:grid-cols-6 gap-2',
        brief: 'Create a compact gallery strip with 3 columns on mobile and 6 columns on `sm:` screens.',
        starterCode: `function TargetUI() {\n  return (\n    <div className="p-2">\n      {[1, 2, 3, 4, 5, 6].map((n) => (\n        <div key={n} className="h-12 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-mono text-sky-300">#{n}</div>\n      ))}\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  return (\n    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 p-2">\n      {[1, 2, 3, 4, 5, 6].map((n) => (\n        <div key={n} className="h-12 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-mono text-sky-300">#{n}</div>\n      ))}\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\bgrid-cols-3\b/.test(c) && /\bsm:grid-cols-6\b/.test(c);
          return { pass, detail: pass ? '6-tile gallery verified!' : 'Add grid grid-cols-3 sm:grid-cols-6 gap-2.' };
        },
      },
      {
        id: 's2-form-grid',
        tier: 'Intermediate',
        title: '08 · 2-Column Form with Full-Width Submit',
        concept: 'grid-cols-1 sm:grid-cols-2 + sm:col-span-2',
        brief: 'Put First Name and Last Name side by side, and make the Submit button span both columns (`sm:col-span-2`).',
        starterCode: `function TargetUI() {\n  return (\n    <div className="grid grid-cols-1 gap-3 p-4 rounded-xl bg-slate-900 border border-slate-700">\n      <input placeholder="First Name" className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white" />\n      <input placeholder="Last Name" className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white" />\n      <button className="py-2 rounded-lg bg-indigo-600 text-white text-xs font-bold">Submit</button>\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  return (\n    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-slate-900 border border-slate-700">\n      <input placeholder="First Name" className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white" />\n      <input placeholder="Last Name" className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white" />\n      <button className="sm:col-span-2 py-2 rounded-lg bg-indigo-600 text-white text-xs font-bold">Submit</button>\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\bsm:grid-cols-2\b/.test(c) && /\bsm:col-span-2\b/.test(c);
          return { pass, detail: pass ? 'Form grid verified!' : 'Add sm:grid-cols-2 on wrapper and sm:col-span-2 on Submit.' };
        },
      },
    ],
  },
  {
    id: 'stage-3',
    label: 'Stage 03',
    title: 'React State (useState & Events)',
    subtitle: '8 challenges · Interactive toggles, counters, tabs & accordions',
    challenges: [
      {
        id: 's3-counter',
        tier: 'Intermediate',
        title: '01 · Interactive Counter Pill',
        concept: 'useState(0) + onClick',
        brief: 'Track `count` with `useState(0)` and wire +1 and Reset buttons.',
        starterCode: `function TargetUI() {\n  const count = 0;\n  return (\n    <div className="flex items-center justify-between p-4 rounded-xl bg-slate-900 border border-slate-700">\n      <span className="text-sm font-black text-white">Count: {count}</span>\n      <div className="flex gap-2">\n        <button type="button" className="px-3 py-1 rounded-lg bg-sky-500 text-slate-950 text-xs font-black">+1</button>\n        <button type="button" className="px-3 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold">Reset</button>\n      </div>\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  const [count, setCount] = useState(0);\n  return (\n    <div className="flex items-center justify-between p-4 rounded-xl bg-slate-900 border border-slate-700">\n      <span className="text-sm font-black text-white">Count: {count}</span>\n      <div className="flex gap-2">\n        <button type="button" onClick={() => setCount((c) => c + 1)} className="px-3 py-1 rounded-lg bg-sky-500 text-slate-950 text-xs font-black">+1</button>\n        <button type="button" onClick={() => setCount(0)} className="px-3 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold">Reset</button>\n      </div>\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\buseState\s*\(/.test(c) && /\bonClick\s*=/.test(c);
          return { pass, detail: pass ? 'Counter hook verified!' : 'Use useState(0) and onClick handlers.' };
        },
      },
      {
        id: 's3-pricing-toggle',
        tier: 'Intermediate',
        title: '02 · Monthly / Annual Billing Toggle',
        concept: 'useState(false) + sm:grid-cols-2',
        brief: 'Toggle `annual` state with `useState(false)` so Monthly/Annual buttons dynamically update prices.',
        starterCode: `function TargetUI() {\n  const annual = false;\n  return (\n    <div className="space-y-3">\n      <div className="flex items-center justify-between">\n        <span className="text-xs font-bold text-white">Plans</span>\n        <div className="flex gap-1 bg-slate-900 p-1 rounded-lg border border-slate-700">\n          <button type="button" className="px-2.5 py-1 rounded text-[11px] font-bold bg-sky-500 text-slate-950">Monthly</button>\n          <button type="button" className="px-2.5 py-1 rounded text-[11px] font-bold text-slate-400">Annual</button>\n        </div>\n      </div>\n      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">\n        <div className="p-3 rounded-xl bg-slate-900 border border-slate-700"><div className="text-xs text-slate-400">Starter</div><div className="text-lg font-black text-white">{annual ? '₦8,000' : '₦10,000'}</div></div>\n        <div className="p-3 rounded-xl bg-indigo-950/50 border border-indigo-500/40"><div className="text-xs text-indigo-300">Pro</div><div className="text-lg font-black text-white">{annual ? '₦16,000' : '₦20,000'}</div></div>\n      </div>\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  const [annual, setAnnual] = useState(false);\n  return (\n    <div className="space-y-3">\n      <div className="flex items-center justify-between">\n        <span className="text-xs font-bold text-white">Plans</span>\n        <div className="flex gap-1 bg-slate-900 p-1 rounded-lg border border-slate-700">\n          <button type="button" onClick={() => setAnnual(false)} className={\`px-2.5 py-1 rounded text-[11px] font-bold \${!annual ? 'bg-sky-500 text-slate-950' : 'text-slate-400'}\`}>Monthly</button>\n          <button type="button" onClick={() => setAnnual(true)} className={\`px-2.5 py-1 rounded text-[11px] font-bold \${annual ? 'bg-sky-500 text-slate-950' : 'text-slate-400'}\`}>Annual</button>\n        </div>\n      </div>\n      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">\n        <div className="p-3 rounded-xl bg-slate-900 border border-slate-700"><div className="text-xs text-slate-400">Starter</div><div className="text-lg font-black text-white">{annual ? '₦8,000' : '₦10,000'}</div></div>\n        <div className="p-3 rounded-xl bg-indigo-950/50 border border-indigo-500/40"><div className="text-xs text-indigo-300">Pro</div><div className="text-lg font-black text-white">{annual ? '₦16,000' : '₦20,000'}</div></div>\n      </div>\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\buseState\s*\(/.test(c) && /\bonClick\s*=/.test(c);
          return { pass, detail: pass ? 'Billing toggle verified!' : 'Use useState(false) and onClick on both buttons.' };
        },
      },
      {
        id: 's3-tabbed-card',
        tier: 'Intermediate',
        title: '03 · Dynamic Tab Switcher',
        concept: 'useState("overview") + .map()',
        brief: 'Render 3 clickable tabs (`overview`, `hooks`, `deploy`) with `.map()` and active `border-sky-400`.',
        starterCode: `function TargetUI() {\n  const [tab, setTab] = useState('overview');\n  const copy = { overview: 'Tailwind layouts.', hooks: 'useState & useEffect.', deploy: 'Fast Vite builds.' };\n  return (\n    <div className="rounded-xl bg-slate-900 border border-slate-700 overflow-hidden">\n      <div className="flex border-b border-slate-800">\n        {/* Map over ['overview', 'hooks', 'deploy'] */}\n      </div>\n      <div className="p-4 text-xs text-slate-300">{copy[tab]}</div>\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  const [tab, setTab] = useState('overview');\n  const copy = { overview: 'Tailwind layouts.', hooks: 'useState & useEffect.', deploy: 'Fast Vite builds.' };\n  return (\n    <div className="rounded-xl bg-slate-900 border border-slate-700 overflow-hidden">\n      <div className="flex border-b border-slate-800">\n        {['overview', 'hooks', 'deploy'].map((t) => (\n          <button key={t} type="button" onClick={() => setTab(t)} className={\`px-3.5 py-2 text-xs font-bold capitalize border-b-2 \${tab === t ? 'border-sky-400 text-sky-300' : 'border-transparent text-slate-400'}\`}>{t}</button>\n        ))}\n      </div>\n      <div className="p-4 text-xs text-slate-300">{copy[tab]}</div>\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\buseState\s*\(/.test(c) && /\.map\s*\(/.test(c) && /\bonClick\s*=/.test(c);
          return { pass, detail: pass ? 'Tab switcher verified!' : 'Map over tabs with onClick={() => setTab(t)}.' };
        },
      },
      {
        id: 's3-accordion',
        tier: 'Intermediate',
        title: '04 · Expandable FAQ Accordion',
        concept: 'useState(false) + conditional &&',
        brief: 'Toggle `open` state when clicking the FAQ header button to show or hide the answer.',
        starterCode: `function TargetUI() {\n  const open = false;\n  return (\n    <div className="rounded-xl bg-slate-900 border border-slate-700 p-4">\n      <button type="button" className="w-full flex items-center justify-between text-xs font-bold text-white">\n        <span>What is React?</span>\n        <span>{open ? '−' : '+'}</span>\n      </button>\n      {open && <p className="mt-2 text-xs text-slate-400">A JavaScript library for building interactive UIs.</p>}\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  const [open, setOpen] = useState(false);\n  return (\n    <div className="rounded-xl bg-slate-900 border border-slate-700 p-4">\n      <button type="button" onClick={() => setOpen((o) => !o)} className="w-full flex items-center justify-between text-xs font-bold text-white">\n        <span>What is React?</span>\n        <span>{open ? '−' : '+'}</span>\n      </button>\n      {open && <p className="mt-2 text-xs text-slate-400">A JavaScript library for building interactive UIs.</p>}\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\buseState\s*\(/.test(c) && /\bonClick\s*=/.test(c);
          return { pass, detail: pass ? 'Accordion toggle verified!' : 'Use useState(false) and onClick to toggle open.' };
        },
      },
      {
        id: 's3-password-eye',
        tier: 'Intermediate',
        title: '05 · Password Show/Hide Input',
        concept: 'type={show ? "text" : "password"}',
        brief: 'Use `useState(false)` to toggle the `<input>` type between `"password"` and `"text"`.',
        starterCode: `function TargetUI() {\n  const show = false;\n  return (\n    <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-900 border border-slate-700">\n      <input type="password" defaultValue="futurelab123" className="flex-1 bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-700 text-xs text-white" />\n      <button type="button" className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-bold text-sky-300">{show ? 'Hide' : 'Show'}</button>\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  const [show, setShow] = useState(false);\n  return (\n    <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-900 border border-slate-700">\n      <input type={show ? 'text' : 'password'} defaultValue="futurelab123" className="flex-1 bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-700 text-xs text-white" />\n      <button type="button" onClick={() => setShow((s) => !s)} className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-bold text-sky-300">{show ? 'Hide' : 'Show'}</button>\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\buseState\s*\(/.test(c) && /type=\{/.test(c);
          return { pass, detail: pass ? 'Password toggle verified!' : 'Bind input type={show ? "text" : "password"} with useState.' };
        },
      },
      {
        id: 's3-like-card',
        tier: 'Intermediate',
        title: '06 · Like & Bookmark Post Card',
        concept: 'Multiple useState hooks in one component',
        brief: 'Manage `liked` (plus count) and `saved` independently using two `useState` hooks.',
        starterCode: `function TargetUI() {\n  const [liked, setLiked] = useState(false);\n  const saved = false;\n  return (\n    <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-between">\n      <span className="text-xs font-bold text-white">React Hooks Guide</span>\n      <div className="flex gap-2">\n        <button type="button" onClick={() => setLiked((l) => !l)} className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 text-xs font-bold">♥ {liked ? 13 : 12}</button>\n        <button type="button" className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold">{saved ? 'Saved' : 'Save'}</button>\n      </div>\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  const [liked, setLiked] = useState(false);\n  const [saved, setSaved] = useState(false);\n  return (\n    <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-between">\n      <span className="text-xs font-bold text-white">React Hooks Guide</span>\n      <div className="flex gap-2">\n        <button type="button" onClick={() => setLiked((l) => !l)} className={\`px-2.5 py-1 rounded-lg text-xs font-bold \${liked ? 'bg-rose-500 text-white' : 'bg-rose-500/20 text-rose-300'}\`}>♥ {liked ? 13 : 12}</button>\n        <button type="button" onClick={() => setSaved((s) => !s)} className={\`px-2.5 py-1 rounded-lg text-xs font-bold \${saved ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'}\`}>{saved ? 'Saved' : 'Save'}</button>\n      </div>\n    </div>\n  );\n}`,
        check: (c) => {
          const matches = c.match(/\buseState\s*\(/g) || [];
          const pass = matches.length >= 2;
          return { pass, detail: pass ? 'Multiple useState hooks verified!' : 'Use two useState hooks (liked and saved).' };
        },
      },
      {
        id: 's3-tag-picker',
        tier: 'Intermediate',
        title: '07 · Multi-Select Skill Picker',
        concept: 'Array state toggle (.includes / .filter)',
        brief: 'Allow toggling multiple skill pills in a `selected` array state.',
        starterCode: `function TargetUI() {\n  const [selected, setSelected] = useState(['JS']);\n  const toggle = (tag) => {\n    // If selected.includes(tag), remove it; else add it\n  };\n  return (\n    <div className="flex flex-wrap gap-2 p-4 rounded-xl bg-slate-900 border border-slate-700">\n      {['JS', 'React', 'Node', 'Mongo'].map((t) => (\n        <button key={t} type="button" onClick={() => toggle(t)} className={\`px-3 py-1 rounded-full text-xs font-bold \${selected.includes(t) ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'}\`}>{t}</button>\n      ))}\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  const [selected, setSelected] = useState(['JS']);\n  const toggle = (tag) => {\n    setSelected((prev) => (prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]));\n  };\n  return (\n    <div className="flex flex-wrap gap-2 p-4 rounded-xl bg-slate-900 border border-slate-700">\n      {['JS', 'React', 'Node', 'Mongo'].map((t) => (\n        <button key={t} type="button" onClick={() => toggle(t)} className={\`px-3 py-1 rounded-full text-xs font-bold \${selected.includes(t) ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'}\`}>{t}</button>\n      ))}\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\bsetSelected\b/.test(c) && /\.filter\s*\(/.test(c);
          return { pass, detail: pass ? 'Multi-select array state verified!' : 'Update selected via setSelected + .filter().' };
        },
      },
      {
        id: 's3-modal-trigger',
        tier: 'Intermediate',
        title: '08 · Interactive Preview Drawer',
        concept: 'useState(false) + conditional panel',
        brief: 'Open and close a confirmation panel cleanly using `open` state.',
        starterCode: `function TargetUI() {\n  const [open, setOpen] = useState(false);\n  return (\n    <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 space-y-3">\n      <button type="button" className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold">Open Confirm</button>\n      {open && (\n        <div className="p-3 rounded-lg bg-slate-950 border border-indigo-500/40 flex items-center justify-between text-xs">\n          <span className="text-slate-200">Deploy build now?</span>\n          <button type="button" className="text-rose-400 font-bold">Close</button>\n        </div>\n      )}\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  const [open, setOpen] = useState(false);\n  return (\n    <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 space-y-3">\n      <button type="button" onClick={() => setOpen(true)} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold">Open Confirm</button>\n      {open && (\n        <div className="p-3 rounded-lg bg-slate-950 border border-indigo-500/40 flex items-center justify-between text-xs">\n          <span className="text-slate-200">Deploy build now?</span>\n          <button type="button" onClick={() => setOpen(false)} className="text-rose-400 font-bold">Close</button>\n        </div>\n      )}\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /setOpen\s*\(\s*true\s*\)/.test(c) && /setOpen\s*\(\s*false\s*\)/.test(c);
          return { pass, detail: pass ? 'Drawer open/close verified!' : 'Wire setOpen(true) and setOpen(false).' };
        },
      },
    ],
  },
  {
    id: 'stage-4',
    label: 'Stage 04',
    title: 'Lists, Forms, useMemo & useRef',
    subtitle: '8 challenges · Controlled forms, search filtering, sorting & refs',
    challenges: [
      {
        id: 's4-search-memo',
        tier: 'Complex',
        title: '01 · Live Search & Filter Grid (useMemo)',
        concept: 'useState + useMemo + .filter()',
        brief: 'Use `useMemo` to filter students by search `query` and `track` pill.',
        starterCode: `function TargetUI() {\n  const [query, setQuery] = useState('');\n  const [track, setTrack] = useState('All');\n  const items = [{ name: 'Amara', track: 'MERN' }, { name: 'Tunde', track: 'React' }, { name: 'Zainab', track: 'MERN' }];\n  const filtered = items;\n  return (\n    <div className="space-y-2.5">\n      <div className="flex flex-wrap gap-2">\n        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search..." className="flex-1 min-w-[110px] px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white" />\n        {['All', 'MERN', 'React'].map((t) => (\n          <button key={t} type="button" onClick={() => setTrack(t)} className={\`px-2.5 py-1 rounded-lg text-[11px] font-bold \${track === t ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'}\`}>{t}</button>\n        ))}\n      </div>\n      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">\n        {filtered.map((s) => <div key={s.name} className="p-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-white">{s.name} · <span className="text-sky-300">{s.track}</span></div>)}\n      </div>\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  const [query, setQuery] = useState('');\n  const [track, setTrack] = useState('All');\n  const items = [{ name: 'Amara', track: 'MERN' }, { name: 'Tunde', track: 'React' }, { name: 'Zainab', track: 'MERN' }];\n  const filtered = useMemo(() => items.filter((it) => (track === 'All' || it.track === track) && it.name.toLowerCase().includes(query.toLowerCase())), [query, track]);\n  return (\n    <div className="space-y-2.5">\n      <div className="flex flex-wrap gap-2">\n        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search..." className="flex-1 min-w-[110px] px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white" />\n        {['All', 'MERN', 'React'].map((t) => (\n          <button key={t} type="button" onClick={() => setTrack(t)} className={\`px-2.5 py-1 rounded-lg text-[11px] font-bold \${track === t ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'}\`}>{t}</button>\n        ))}\n      </div>\n      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">\n        {filtered.map((s) => <div key={s.name} className="p-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-white">{s.name} · <span className="text-sky-300">{s.track}</span></div>)}\n      </div>\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\buseMemo\s*\(/.test(c) && /\.filter\s*\(/.test(c);
          return { pass, detail: pass ? 'useMemo filter verified!' : 'Wrap items.filter(...) inside useMemo(..., [query, track]).' };
        },
      },
      {
        id: 's4-todo-form',
        tier: 'Complex',
        title: '02 · Controlled Task Form',
        concept: 'onSubmit + e.preventDefault() + [...prev, item]',
        brief: 'Add new tasks from a controlled `<form onSubmit>` without reloading.',
        starterCode: `function TargetUI() {\n  const [tasks, setTasks] = useState(['Learn Hooks']);\n  const [text, setText] = useState('');\n  return (\n    <div className="space-y-2.5 p-3 rounded-xl bg-slate-900 border border-slate-700">\n      <form className="flex gap-2">\n        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="New task..." className="flex-1 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white" />\n        <button type="submit" className="px-3 py-1 rounded-lg bg-sky-500 text-slate-950 text-xs font-black">Add</button>\n      </form>\n      <div className="space-y-1">{tasks.map((t, i) => <div key={i} className="text-xs text-slate-300">• {t}</div>)}</div>\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  const [tasks, setTasks] = useState(['Learn Hooks']);\n  const [text, setText] = useState('');\n  const add = (e) => { e.preventDefault(); if (!text.trim()) return; setTasks((p) => [...p, text.trim()]); setText(''); };\n  return (\n    <div className="space-y-2.5 p-3 rounded-xl bg-slate-900 border border-slate-700">\n      <form onSubmit={add} className="flex gap-2">\n        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="New task..." className="flex-1 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white" />\n        <button type="submit" className="px-3 py-1 rounded-lg bg-sky-500 text-slate-950 text-xs font-black">Add</button>\n      </form>\n      <div className="space-y-1">{tasks.map((t, i) => <div key={i} className="text-xs text-slate-300">• {t}</div>)}</div>\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\bonSubmit\s*=/.test(c) && /preventDefault\s*\(/.test(c);
          return { pass, detail: pass ? 'Controlled form verified!' : 'Add onSubmit handler calling e.preventDefault().' };
        },
      },
      {
        id: 's4-delete-list',
        tier: 'Complex',
        title: '03 · Deletable List Items',
        concept: 'prev.filter((_, idx) => idx !== i)',
        brief: 'Wire each `×` button to remove that exact item from state using `.filter()`.',
        starterCode: `function TargetUI() {\n  const [items, setItems] = useState(['Express', 'MongoDB', 'React']);\n  return (\n    <div className="space-y-1.5">\n      {items.map((it, i) => (\n        <div key={it} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white">\n          <span>{it}</span>\n          <button type="button" className="text-rose-400 font-bold">×</button>\n        </div>\n      ))}\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  const [items, setItems] = useState(['Express', 'MongoDB', 'React']);\n  return (\n    <div className="space-y-1.5">\n      {items.map((it, i) => (\n        <div key={it} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white">\n          <span>{it}</span>\n          <button type="button" onClick={() => setItems((p) => p.filter((_, idx) => idx !== i))} className="text-rose-400 font-bold">×</button>\n        </div>\n      ))}\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\bsetItems\b/.test(c) && /\.filter\s*\(/.test(c);
          return { pass, detail: pass ? 'Item deletion verified!' : 'Call setItems((p) => p.filter(...)) on click.' };
        },
      },
      {
        id: 's4-focus-ref',
        tier: 'Complex',
        title: '04 · Auto-Focus Input with useRef',
        concept: 'useRef(null) + inputRef.current?.focus()',
        brief: 'Attach `inputRef` to the `<input>` and focus it when clicking the Focus button.',
        starterCode: `function TargetUI() {\n  const inputRef = useRef(null);\n  return (\n    <div className="flex gap-2 p-3 rounded-xl bg-slate-900 border border-slate-700">\n      <input placeholder="Click button to focus..." className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white" />\n      <button type="button" className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-black">Focus</button>\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  const inputRef = useRef(null);\n  return (\n    <div className="flex gap-2 p-3 rounded-xl bg-slate-900 border border-slate-700">\n      <input ref={inputRef} placeholder="Click button to focus..." className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white" />\n      <button type="button" onClick={() => inputRef.current?.focus()} className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-black">Focus</button>\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\buseRef\s*\(/.test(c) && /ref=\{/.test(c) && /\.focus\s*\(/.test(c);
          return { pass, detail: pass ? 'useRef focus verified!' : 'Attach ref={inputRef} and call inputRef.current?.focus().' };
        },
      },
      {
        id: 's4-sort-board',
        tier: 'Complex',
        title: '05 · Sortable Leaderboard (useMemo)',
        concept: '[...rows].sort(...) inside useMemo',
        brief: 'Toggle ascending/descending XP sort order using `useState` + `useMemo`.',
        starterCode: `function TargetUI() {\n  const [desc, setDesc] = useState(true);\n  const rows = [{ name: 'Ada', xp: 240 }, { name: 'Kemi', xp: 410 }, { name: 'Musa', xp: 180 }];\n  const sorted = rows;\n  return (\n    <div className="p-3 rounded-xl bg-slate-900 border border-slate-700 space-y-2">\n      <button type="button" onClick={() => setDesc((d) => !d)} className="px-2.5 py-1 rounded bg-indigo-600 text-white text-[11px] font-bold">Sort: {desc ? 'High → Low' : 'Low → High'}</button>\n      {sorted.map((r) => <div key={r.name} className="flex justify-between text-xs text-slate-200"><span>{r.name}</span><span className="text-emerald-300 font-mono">{r.xp} XP</span></div>)}\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  const [desc, setDesc] = useState(true);\n  const rows = [{ name: 'Ada', xp: 240 }, { name: 'Kemi', xp: 410 }, { name: 'Musa', xp: 180 }];\n  const sorted = useMemo(() => [...rows].sort((a, b) => (desc ? b.xp - a.xp : a.xp - b.xp)), [desc]);\n  return (\n    <div className="p-3 rounded-xl bg-slate-900 border border-slate-700 space-y-2">\n      <button type="button" onClick={() => setDesc((d) => !d)} className="px-2.5 py-1 rounded bg-indigo-600 text-white text-[11px] font-bold">Sort: {desc ? 'High → Low' : 'Low → High'}</button>\n      {sorted.map((r) => <div key={r.name} className="flex justify-between text-xs text-slate-200"><span>{r.name}</span><span className="text-emerald-300 font-mono">{r.xp} XP</span></div>)}\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\buseMemo\s*\(/.test(c) && /\.sort\s*\(/.test(c);
          return { pass, detail: pass ? 'Sortable leaderboard verified!' : 'Use useMemo(() => [...rows].sort(...), [desc]).' };
        },
      },
      {
        id: 's4-stepper',
        tier: 'Complex',
        title: '06 · Cart Quantity & Total Calculator',
        concept: 'Math.max(1, q - 1) + derived total',
        brief: 'Add `-` and `+` buttons that keep `qty >= 1` and compute `qty * 2500`.',
        starterCode: `function TargetUI() {\n  const [qty, setQty] = useState(1);\n  return (\n    <div className="flex items-center justify-between p-4 rounded-xl bg-slate-900 border border-slate-700">\n      <div><div className="text-xs font-bold text-white">JS Workbook</div><div className="text-xs text-emerald-300 font-mono">₦{qty * 2500}</div></div>\n      <div className="flex items-center gap-2">\n        <button type="button" className="w-7 h-7 rounded bg-slate-800 text-white font-bold">−</button>\n        <span className="text-xs font-mono text-white">{qty}</span>\n        <button type="button" className="w-7 h-7 rounded bg-sky-500 text-slate-950 font-black">+</button>\n      </div>\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  const [qty, setQty] = useState(1);\n  return (\n    <div className="flex items-center justify-between p-4 rounded-xl bg-slate-900 border border-slate-700">\n      <div><div className="text-xs font-bold text-white">JS Workbook</div><div className="text-xs text-emerald-300 font-mono">₦{qty * 2500}</div></div>\n      <div className="flex items-center gap-2">\n        <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} className="w-7 h-7 rounded bg-slate-800 text-white font-bold">−</button>\n        <span className="text-xs font-mono text-white">{qty}</span>\n        <button type="button" onClick={() => setQty((q) => q + 1)} className="w-7 h-7 rounded bg-sky-500 text-slate-950 font-black">+</button>\n      </div>\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\bsetQty\b/.test(c) && /\bMath\.max\b/.test(c);
          return { pass, detail: pass ? 'Cart stepper verified!' : 'Use setQty with Math.max(1, q - 1).' };
        },
      },
      {
        id: 's4-validation',
        tier: 'Complex',
        title: '07 · Live Email Validation Banner',
        concept: 'Derived validation state (email.includes("@"))',
        brief: 'Show a green "Valid email" or amber "Enter a valid @" badge dynamically as the user types.',
        starterCode: `function TargetUI() {\n  const [email, setEmail] = useState('');\n  const isValid = false;\n  return (\n    <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 space-y-2">\n      <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@futurelab.ng" className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white" />\n      <div className="text-[11px] text-amber-300">{isValid ? '✓ Valid email' : 'Include @ and .'}</div>\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  const [email, setEmail] = useState('');\n  const isValid = email.includes('@') && email.includes('.');\n  return (\n    <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 space-y-2">\n      <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@futurelab.ng" className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white" />\n      <div className={\`text-[11px] font-bold \${isValid ? 'text-emerald-300' : 'text-amber-300'}\`}>{isValid ? '✓ Valid email' : 'Include @ and .'}</div>\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\.includes\s*\(\s*['"]@['"]\s*\)/.test(c) && /\bonChange\s*=/.test(c);
          return { pass, detail: pass ? 'Live validation verified!' : 'Check email.includes("@") with onChange.' };
        },
      },
      {
        id: 's4-char-meter',
        tier: 'Complex',
        title: '08 · Bio Input with Progress Meter',
        concept: 'Derived percentage width + dynamic bar color',
        brief: 'Compute `pct = Math.min(100, (bio.length / 40) * 100)` and render a live progress bar.',
        starterCode: `function TargetUI() {\n  const [bio, setBio] = useState('');\n  const pct = 0;\n  return (\n    <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 space-y-2">\n      <input value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Write 40 chars..." className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white" />\n      <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden"><div className="h-full bg-sky-400 transition-all" style={{ width: pct + '%' }} /></div>\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  const [bio, setBio] = useState('');\n  const pct = Math.min(100, Math.round((bio.length / 40) * 100));\n  return (\n    <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 space-y-2">\n      <input value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Write 40 chars..." className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white" />\n      <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden"><div className="h-full bg-sky-400 transition-all" style={{ width: pct + '%' }} /></div>\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\bbio\.length\b/.test(c) && /\bMath\.min\b/.test(c);
          return { pass, detail: pass ? 'Progress meter verified!' : 'Compute pct using bio.length and Math.min(100, ...).' };
        },
      },
    ],
  },
  {
    id: 'stage-5',
    label: 'Stage 05',
    title: 'useEffect & Complex Dashboards',
    subtitle: '8 challenges · Timers, cleanup, multi-widget layouts & full hook composition',
    challenges: [
      {
        id: 's5-timer',
        tier: 'Mastery',
        title: '01 · Countdown Timer (useEffect)',
        concept: 'useEffect + setInterval + clearInterval',
        brief: 'Run a 1-second interval inside `useEffect` when `running` is true, with `clearInterval` cleanup.',
        starterCode: `function TargetUI() {\n  const [sec, setSec] = useState(25);\n  const [running, setRunning] = useState(false);\n  // Add useEffect here\n  return (\n    <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-between">\n      <div><div className="text-[10px] uppercase font-bold text-amber-300">Focus</div><div className="text-2xl font-mono font-black text-white">{sec}s</div></div>\n      <div className="flex gap-2">\n        <button type="button" onClick={() => setRunning((r) => !r)} className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-black">{running ? 'Pause' : 'Start'}</button>\n        <button type="button" onClick={() => { setRunning(false); setSec(25); }} className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold">Reset</button>\n      </div>\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  const [sec, setSec] = useState(25);\n  const [running, setRunning] = useState(false);\n  useEffect(() => {\n    if (!running) return;\n    const id = setInterval(() => setSec((s) => (s > 0 ? s - 1 : 0)), 1000);\n    return () => clearInterval(id);\n  }, [running]);\n  return (\n    <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-between">\n      <div><div className="text-[10px] uppercase font-bold text-amber-300">Focus</div><div className="text-2xl font-mono font-black text-white">{sec}s</div></div>\n      <div className="flex gap-2">\n        <button type="button" onClick={() => setRunning((r) => !r)} className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-black">{running ? 'Pause' : 'Start'}</button>\n        <button type="button" onClick={() => { setRunning(false); setSec(25); }} className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold">Reset</button>\n      </div>\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\buseEffect\s*\(/.test(c) && /\bsetInterval\b/.test(c) && /\bclearInterval\b/.test(c);
          return { pass, detail: pass ? 'Timer + cleanup verified!' : 'Add useEffect with setInterval and clearInterval cleanup.' };
        },
      },
      {
        id: 's5-autosave',
        tier: 'Mastery',
        title: '02 · Auto-Saving Draft Indicator',
        concept: 'useEffect + setTimeout + clearTimeout',
        brief: 'Show `"Saving..."` when `note` changes and switch to `"Saved ✓"` after 500ms using `useEffect` + `setTimeout`.',
        starterCode: `function TargetUI() {\n  const [note, setNote] = useState('Hello');\n  const [status, setStatus] = useState('Saved ✓');\n  // Add useEffect([note]) with setTimeout + clearTimeout\n  return (\n    <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 space-y-2">\n      <div className="flex justify-between text-xs"><span className="font-bold text-white">Notes</span><span className="text-emerald-300 font-mono">{status}</span></div>\n      <input value={note} onChange={(e) => setNote(e.target.value)} className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white" />\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  const [note, setNote] = useState('Hello');\n  const [status, setStatus] = useState('Saved ✓');\n  useEffect(() => {\n    setStatus('Saving...');\n    const id = setTimeout(() => setStatus('Saved ✓'), 500);\n    return () => clearTimeout(id);\n  }, [note]);\n  return (\n    <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 space-y-2">\n      <div className="flex justify-between text-xs"><span className="font-bold text-white">Notes</span><span className="text-emerald-300 font-mono">{status}</span></div>\n      <input value={note} onChange={(e) => setNote(e.target.value)} className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white" />\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\buseEffect\s*\(/.test(c) && /\bsetTimeout\b/.test(c) && /\bclearTimeout\b/.test(c);
          return { pass, detail: pass ? 'Debounced autosave verified!' : 'Use useEffect with setTimeout and clearTimeout.' };
        },
      },
      {
        id: 's5-toast-stack',
        tier: 'Mastery',
        title: '03 · Notification Toast Queue',
        concept: 'useState([]) + auto-dismiss',
        brief: 'Push notifications on button click and allow dismissing individual items.',
        starterCode: `function TargetUI() {\n  const [notes, setNotes] = useState(['Build Passed']);\n  return (\n    <div className="p-3 rounded-xl bg-slate-900 border border-slate-700 space-y-2">\n      <button type="button" onClick={() => setNotes((p) => [...p, 'Alert #' + (p.length + 1)])} className="px-3 py-1 rounded bg-indigo-600 text-white text-xs font-bold">+ Notify</button>\n      <div className="space-y-1">{notes.map((n, i) => <div key={i} className="flex justify-between px-2.5 py-1.5 rounded bg-slate-950 text-xs text-emerald-300"><span>{n}</span><button type="button" className="text-slate-400">×</button></div>)}</div>\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  const [notes, setNotes] = useState(['Build Passed']);\n  return (\n    <div className="p-3 rounded-xl bg-slate-900 border border-slate-700 space-y-2">\n      <button type="button" onClick={() => setNotes((p) => [...p, 'Alert #' + (p.length + 1)])} className="px-3 py-1 rounded bg-indigo-600 text-white text-xs font-bold">+ Notify</button>\n      <div className="space-y-1">{notes.map((n, i) => <div key={i} className="flex justify-between px-2.5 py-1.5 rounded bg-slate-950 text-xs text-emerald-300"><span>{n}</span><button type="button" onClick={() => setNotes((p) => p.filter((_, idx) => idx !== i))} className="text-slate-400">×</button></div>)}</div>\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\bsetNotes\b/.test(c) && /\.filter\s*\(/.test(c);
          return { pass, detail: pass ? 'Toast queue verified!' : 'Wire dismiss button with setNotes + .filter().' };
        },
      },
      {
        id: 's5-kanban',
        tier: 'Mastery',
        title: '04 · 2-Column Kanban Move Board',
        concept: 'grid-cols-2 + state transition between columns',
        brief: 'Move cards between `Todo` and `Done` columns using `useState`.',
        starterCode: `function TargetUI() {\n  const [todo, setTodo] = useState(['API', 'UI']);\n  const [done, setDone] = useState(['Setup']);\n  return (\n    <div className="grid grid-cols-2 gap-3">\n      <div className="p-3 rounded-xl bg-slate-900 border border-slate-700 space-y-1.5"><div className="text-[10px] font-bold text-amber-300">TODO</div>{todo.map((t) => <button key={t} type="button" className="w-full text-left px-2 py-1 rounded bg-slate-950 text-xs text-white">{t} →</button>)}</div>\n      <div className="p-3 rounded-xl bg-slate-900 border border-slate-700 space-y-1.5"><div className="text-[10px] font-bold text-emerald-300">DONE</div>{done.map((d) => <div key={d} className="px-2 py-1 rounded bg-emerald-950/40 text-xs text-emerald-300">✓ {d}</div>)}</div>\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  const [todo, setTodo] = useState(['API', 'UI']);\n  const [done, setDone] = useState(['Setup']);\n  const complete = (item) => { setTodo((p) => p.filter((x) => x !== item)); setDone((p) => [...p, item]); };\n  return (\n    <div className="grid grid-cols-2 gap-3">\n      <div className="p-3 rounded-xl bg-slate-900 border border-slate-700 space-y-1.5"><div className="text-[10px] font-bold text-amber-300">TODO</div>{todo.map((t) => <button key={t} type="button" onClick={() => complete(t)} className="w-full text-left px-2 py-1 rounded bg-slate-950 text-xs text-white">{t} →</button>)}</div>\n      <div className="p-3 rounded-xl bg-slate-900 border border-slate-700 space-y-1.5"><div className="text-[10px] font-bold text-emerald-300">DONE</div>{done.map((d) => <div key={d} className="px-2 py-1 rounded bg-emerald-950/40 text-xs text-emerald-300">✓ {d}</div>)}</div>\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\bsetTodo\b/.test(c) && /\bsetDone\b/.test(c) && /\bonClick\s*=/.test(c);
          return { pass, detail: pass ? 'Kanban transition verified!' : 'Move item from todo to done on click.' };
        },
      },
      {
        id: 's5-wizard',
        tier: 'Mastery',
        title: '05 · 3-Step Onboarding Wizard',
        concept: 'useState(step) + Next/Back + progress bar',
        brief: 'Step between 1, 2, and 3 with Back/Next buttons and a dynamic progress bar.',
        starterCode: `function TargetUI() {\n  const [step, setStep] = useState(1);\n  return (\n    <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 space-y-3">\n      <div className="text-xs font-bold text-white">Step {step} of 3</div>\n      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden"><div className="h-full bg-indigo-500 transition-all" style={{ width: (step / 3) * 100 + '%' }} /></div>\n      <div className="flex justify-between">\n        <button type="button" className="px-3 py-1 rounded bg-slate-800 text-xs text-slate-300">Back</button>\n        <button type="button" className="px-3 py-1 rounded bg-indigo-600 text-xs font-bold text-white">Next</button>\n      </div>\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  const [step, setStep] = useState(1);\n  return (\n    <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 space-y-3">\n      <div className="text-xs font-bold text-white">Step {step} of 3</div>\n      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden"><div className="h-full bg-indigo-500 transition-all" style={{ width: (step / 3) * 100 + '%' }} /></div>\n      <div className="flex justify-between">\n        <button type="button" onClick={() => setStep((s) => Math.max(1, s - 1))} className="px-3 py-1 rounded bg-slate-800 text-xs text-slate-300">Back</button>\n        <button type="button" onClick={() => setStep((s) => Math.min(3, s + 1))} className="px-3 py-1 rounded bg-indigo-600 text-xs font-bold text-white">Next</button>\n      </div>\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\bsetStep\b/.test(c) && /\bMath\.max\b/.test(c) && /\bMath\.min\b/.test(c);
          return { pass, detail: pass ? '3-step wizard verified!' : 'Clamp step between 1 and 3 with Math.max/Math.min.' };
        },
      },
      {
        id: 's5-split-filter-dash',
        tier: 'Mastery',
        title: '06 · Filterable KPI + Course Grid',
        concept: 'useState + useMemo + grid-cols-1 md:grid-cols-2',
        brief: 'Combine status filter tabs (`All`, `Active`) with `useMemo` and a 2-column course grid.',
        starterCode: `function TargetUI() {\n  const [filter, setFilter] = useState('All');\n  const courses = [{ t: 'MERN', s: 'Active' }, { t: 'Git', s: 'Done' }];\n  const list = courses;\n  return (\n    <div className="space-y-3">\n      <div className="flex gap-2">{['All', 'Active'].map((f) => <button key={f} type="button" onClick={() => setFilter(f)} className={\`px-2.5 py-1 rounded text-xs font-bold \${filter === f ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'}\`}>{f}</button>)}</div>\n      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">{list.map((c) => <div key={c.t} className="p-3 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-bold">{c.t} · {c.s}</div>)}</div>\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  const [filter, setFilter] = useState('All');\n  const courses = [{ t: 'MERN', s: 'Active' }, { t: 'Git', s: 'Done' }];\n  const list = useMemo(() => (filter === 'All' ? courses : courses.filter((c) => c.s === filter)), [filter]);\n  return (\n    <div className="space-y-3">\n      <div className="flex gap-2">{['All', 'Active'].map((f) => <button key={f} type="button" onClick={() => setFilter(f)} className={\`px-2.5 py-1 rounded text-xs font-bold \${filter === f ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-slate-300'}\`}>{f}</button>)}</div>\n      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">{list.map((c) => <div key={c.t} className="p-3 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-bold">{c.t} · {c.s}</div>)}</div>\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\buseMemo\s*\(/.test(c) && /\bmd:grid-cols-2\b/.test(c);
          return { pass, detail: pass ? 'Filterable course grid verified!' : 'Use useMemo with filter and md:grid-cols-2.' };
        },
      },
      {
        id: 's5-theme-preview',
        tier: 'Mastery',
        title: '07 · Live Accent Theme Switcher',
        concept: 'Dynamic Tailwind class mapping via state',
        brief: 'Switch the card’s accent color (`indigo`, `emerald`, `amber`) dynamically via state.',
        starterCode: `function TargetUI() {\n  const [theme, setTheme] = useState('indigo');\n  const styles = { indigo: 'border-indigo-500 text-indigo-300', emerald: 'border-emerald-500 text-emerald-300', amber: 'border-amber-500 text-amber-300' };\n  return (\n    <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 space-y-3">\n      <div className="flex gap-2">{['indigo', 'emerald', 'amber'].map((k) => <button key={k} type="button" onClick={() => setTheme(k)} className="px-2.5 py-1 rounded bg-slate-800 text-xs text-white capitalize">{k}</button>)}</div>\n      <div className="p-3 rounded-lg border text-xs font-bold">Active Theme: {theme}</div>\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  const [theme, setTheme] = useState('indigo');\n  const styles = { indigo: 'border-indigo-500 text-indigo-300', emerald: 'border-emerald-500 text-emerald-300', amber: 'border-amber-500 text-amber-300' };\n  return (\n    <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 space-y-3">\n      <div className="flex gap-2">{['indigo', 'emerald', 'amber'].map((k) => <button key={k} type="button" onClick={() => setTheme(k)} className="px-2.5 py-1 rounded bg-slate-800 text-xs text-white capitalize">{k}</button>)}</div>\n      <div className={\`p-3 rounded-lg border text-xs font-bold \${styles[theme]}\`}>Active Theme: {theme}</div>\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /styles\[theme\]/.test(c) && /\bsetTheme\b/.test(c);
          return { pass, detail: pass ? 'Dynamic theme switcher verified!' : 'Apply styles[theme] dynamically to the preview box.' };
        },
      },
      {
        id: 's5-mini-dashboard',
        tier: 'Mastery',
        title: '08 · Full Multi-Widget Analytics Dashboard',
        concept: 'useState + grid-cols-3 + controlled form + KPIs',
        brief: 'Combine `7D`/`30D` range selector, 3-column KPI grid, and a controlled `<form onSubmit>` task adder.',
        starterCode: `function TargetUI() {\n  const [range, setRange] = useState('7D');\n  const [tasks, setTasks] = useState(['Build Grid', 'Add Hooks']);\n  const [draft, setDraft] = useState('');\n  return (\n    <div className="rounded-xl bg-slate-900 border border-slate-700 p-3.5 space-y-3">\n      <div className="flex items-center justify-between">\n        <span className="text-xs font-black text-white">Lab Overview</span>\n        <div className="flex gap-1">{['7D', '30D'].map((r) => <button key={r} type="button" onClick={() => setRange(r)} className={\`px-2 py-0.5 rounded text-[10px] font-bold \${range === r ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-slate-400'}\`}>{r}</button>)}</div>\n      </div>\n      {/* Add grid-cols-3 KPI boxes + controlled <form onSubmit> */}\n    </div>\n  );\n}`,
        solutionCode: `function TargetUI() {\n  const [range, setRange] = useState('7D');\n  const [tasks, setTasks] = useState(['Build Grid', 'Add Hooks']);\n  const [draft, setDraft] = useState('');\n  return (\n    <div className="rounded-xl bg-slate-900 border border-slate-700 p-3.5 space-y-3">\n      <div className="flex items-center justify-between">\n        <span className="text-xs font-black text-white">Lab Overview</span>\n        <div className="flex gap-1">{['7D', '30D'].map((r) => <button key={r} type="button" onClick={() => setRange(r)} className={\`px-2 py-0.5 rounded text-[10px] font-bold \${range === r ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-slate-400'}\`}>{r}</button>)}</div>\n      </div>\n      <div className="grid grid-cols-3 gap-2">\n        <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800"><div className="text-[10px] text-slate-400">XP</div><div className="text-sm font-black text-emerald-300">{range === '7D' ? '420' : '1,840'}</div></div>\n        <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800"><div className="text-[10px] text-slate-400">Streak</div><div className="text-sm font-black text-amber-300">{range === '7D' ? '5d' : '21d'}</div></div>\n        <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800"><div className="text-[10px] text-slate-400">Tasks</div><div className="text-sm font-black text-sky-300">{tasks.length}</div></div>\n      </div>\n      <form onSubmit={(e) => { e.preventDefault(); if (!draft.trim()) return; setTasks((p) => [...p, draft.trim()]); setDraft(''); }} className="flex gap-2">\n        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add task..." className="flex-1 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white" />\n        <button type="submit" className="px-3 py-1 rounded-lg bg-sky-500 text-slate-950 text-xs font-black">Add</button>\n      </form>\n    </div>\n  );\n}`,
        check: (c) => {
          const pass = /\buseState\s*\(/.test(c) && /\bgrid-cols-3\b/.test(c) && /\bonSubmit\s*=/.test(c) && /preventDefault\s*\(/.test(c);
          return { pass, detail: pass ? 'Full multi-widget dashboard verified!' : 'Add grid-cols-3 KPI boxes + controlled <form onSubmit>.' };
        },
      },
    ],
  },
];
