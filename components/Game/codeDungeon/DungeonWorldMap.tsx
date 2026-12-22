import React, { useState, useMemo } from 'react';
import { DungeonLevel } from './dungeonEngine';
import { DungeonHeroChoice } from './DungeonCanvas';

export interface MapNodeCoord {
  levelId: number;
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  landmark: string;
}

// Pinpoint coordinates aligned to /assets/eldergard-dungeon-map.jpg (16:9)
export const DUNGEON_MAP_NODES: MapNodeCoord[] = [
  { levelId: 1, x: 14.5, y: 81.5, landmark: 'Crystal Mine Entrance' },
  { levelId: 2, x: 26.5, y: 69.0, landmark: 'Gemstone Rail Track' },
  { levelId: 3, x: 22.0, y: 47.5, landmark: 'Banner Pillar Curve' },
  { levelId: 4, x: 34.5, y: 43.5, landmark: 'Lava Waterfall Bridge' },
  { levelId: 5, x: 50.5, y: 78.5, landmark: 'Spiked Castle Courtyard' },
  { levelId: 6, x: 84.5, y: 81.5, landmark: 'Lagos Library & Cauldron' },
  { levelId: 7, x: 78.0, y: 48.5, landmark: 'Ruined Haunted Arches' },
  { levelId: 8, x: 63.5, y: 55.5, landmark: 'Stone Knight Overlook' },
  { levelId: 9, x: 48.5, y: 47.5, landmark: 'Molten Lava Bridge' },
  { levelId: 10, x: 33.5, y: 31.0, landmark: 'Underground Forge' },
  { levelId: 11, x: 14.0, y: 26.5, landmark: 'Torchlit Dungeon Vault' },
  { levelId: 12, x: 61.5, y: 19.5, landmark: 'Twin-Statue Boss Gate' },
];

interface DungeonWorldMapProps {
  levels: DungeonLevel[];
  progressByLevel: Record<number, { bestStars: number; status?: string }>;
  getLevelLockReason: (levelNumber: number) => string | null;
  heroChoice: DungeonHeroChoice;
  onSelectHero: (h: DungeonHeroChoice) => void;
  sfxOn: boolean;
  onToggleSfx: () => void;
  musicOn: boolean;
  onToggleMusic: () => void;
  onPlayLevel: (levelIdx: number) => void;
  lastClearedLevelId?: number | null;
}

const HERO_ROSTER: {
  id: DungeonHeroChoice;
  name: string;
  role: string;
  icon: string;
  perk: string;
}[] = [
  { id: 'anya', name: 'Anya', role: 'Iron Knight', icon: '🗡️', perk: 'Balanced shield & broadsword fighter' },
  { id: 'kael', name: 'Kael', role: 'Shadow Ranger', icon: '⚔️', perk: 'Agile scout built for spike mazes' },
  { id: 'zara', name: 'Zara', role: 'Arcane Mage', icon: '🧙', perk: 'Master of passwords & enemy sensors' },
];

const DungeonWorldMap: React.FC<DungeonWorldMapProps> = ({
  levels,
  progressByLevel,
  getLevelLockReason,
  heroChoice,
  onSelectHero,
  sfxOn,
  onToggleSfx,
  musicOn,
  onToggleMusic,
  onPlayLevel,
  lastClearedLevelId,
}) => {
  // Determine the next playable frontier level (first unlocked level with 0 stars, or last level)
  const nextPlayableLevelId = useMemo(() => {
    for (const lvl of levels) {
      const lock = getLevelLockReason(lvl.id);
      const stars = progressByLevel[lvl.id]?.bestStars || 0;
      if (lock === null && stars === 0) return lvl.id;
    }
    return levels[levels.length - 1]?.id || 1;
  }, [levels, progressByLevel, getLevelLockReason]);

  const [selectedLevelId, setSelectedLevelId] = useState<number>(nextPlayableLevelId);
  const [sidePanel, setSidePanel] = useState<'none' | 'hero' | 'gear' | 'trophies'>('none');

  const clearedCount = useMemo(
    () => levels.filter((l) => (progressByLevel[l.id]?.bestStars || 0) > 0).length,
    [levels, progressByLevel]
  );

  const totalStars = useMemo(
    () => levels.reduce((sum, l) => sum + (progressByLevel[l.id]?.bestStars || 0), 0),
    [levels, progressByLevel]
  );

  const totalGemsEarned = useMemo(
    () =>
      levels.reduce((sum, l) => {
        const stars = progressByLevel[l.id]?.bestStars || 0;
        return sum + (stars > 0 ? l.gems.length * 15 + stars * 10 : 0);
      }, 0),
    [levels, progressByLevel]
  );

  const selectedLevel = levels.find((l) => l.id === selectedLevelId) || levels[0];
  const selectedNode = DUNGEON_MAP_NODES.find((n) => n.levelId === selectedLevel.id);
  const selectedLock = getLevelLockReason(selectedLevel.id);
  const selectedStars = progressByLevel[selectedLevel.id]?.bestStars || 0;

  const unlockedGear = useMemo(() => {
    const maxUnlocked = Math.max(nextPlayableLevelId, clearedCount + 1);
    return [
      { icon: '🥾', name: 'Leather Boots', method: 'hero.moveRight(steps)', unlocked: true },
      { icon: '⚔️', name: 'Iron Broadsword', method: 'hero.attack("Name")', unlocked: maxUnlocked >= 5 },
      { icon: '🔮', name: 'Whisper Amulet', method: 'hero.say("Hush")', unlocked: maxUnlocked >= 6 },
      { icon: '🥽', name: 'Ranger Glasses', method: 'hero.findNearestEnemy()', unlocked: maxUnlocked >= 11 },
    ];
  }, [nextPlayableLevelId, clearedCount]);

  return (
    <div className="font-kids theme-preserve-dark rounded-2xl overflow-hidden border-2 border-[#4a3728] bg-[#16100b] shadow-2xl relative select-none">
      {/* 16:9 Interactive Isometric World Map Viewport */}
      <div className="relative w-full aspect-[16/9] min-h-[430px] overflow-hidden bg-[#1a130d]">
        {/* Custom Hand-Drawn Isometric Dungeon Artwork */}
        <img
          src="/assets/eldergard-dungeon-map.jpg"
          alt="Dungeon of Lagos World Map"
          className="absolute inset-0 w-full h-full object-cover"
          draggable={false}
        />

        {/* Subtle warm vignette so pins & HUD pop cleanly */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse at center, transparent 58%, rgba(16, 10, 6, 0.58) 100%)',
          }}
        />

        {/* ── TOP RIBBON BANNER: DUNGEONS OF ELDERGARD X/12 ───────────────── */}
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <div className="relative px-7 py-1.5 rounded-xl bg-gradient-to-b from-[#991b1b] to-[#7f1d1d] border-2 border-[#fbbf24] shadow-[0_6px_20px_rgba(0,0,0,0.65)] text-center">
            <div className="font-kids-title text-base sm:text-xl font-bold tracking-wider text-amber-200 drop-shadow-[0_2px_2px_rgba(0,0,0,0.85)] leading-tight">
              DUNGEON OF LAGOS
            </div>
            <div className="text-[11px] font-extrabold text-amber-100/95 tracking-widest">
              {clearedCount} / {levels.length} CHAMBERS CLEARED
            </div>
          </div>
        </div>

        {/* ── TOP-RIGHT LOOT HUD (STARS & CRYSTAL GEMS) ───────────────────── */}
        <div className="absolute top-3 right-3 z-20 flex items-center gap-2">
          <div className="px-3 py-1.5 rounded-xl bg-[#1e150e]/90 border border-[#a88255] shadow-lg flex items-center gap-1.5">
            <span className="text-base">🛡️</span>
            <span className="text-sm font-black text-amber-300">{totalStars}</span>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-[#1e150e]/90 border border-sky-400/60 shadow-lg flex items-center gap-1.5">
            <span className="text-base">💎</span>
            <span className="text-sm font-black text-sky-300">{totalGemsEarned}</span>
          </div>
        </div>

        {/* ── LEFT RPG ICON RAIL (matches CodeCombat's 4 vertical icons!) ─── */}
        <div className="absolute left-3 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-2.5">
          {(
            [
              {
                id: 'hero' as const,
                icon: HERO_ROSTER.find((h) => h.id === heroChoice)?.icon || '🗡️',
                label: 'Hero',
                ring: 'border-amber-400',
              },
              { id: 'gear' as const, icon: '🎒', label: 'Gear', ring: 'border-orange-400' },
              { id: 'trophies' as const, icon: '🏆', label: 'Stats', ring: 'border-yellow-400' },
            ]
          ).map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setSidePanel((p) => (p === btn.id ? 'none' : btn.id))}
              title={btn.label}
              className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border-2 shadow-[0_5px_12px_rgba(0,0,0,0.6)] flex flex-col items-center justify-center transition transform hover:scale-105 active:scale-95 ${
                sidePanel === btn.id
                  ? `bg-[#4f3824] ${btn.ring}`
                  : 'bg-[#2a1e15]/95 border-[#8f7153] hover:border-amber-300'
              }`}
            >
              <span className="text-xl leading-none">{btn.icon}</span>
              <span className="text-[9px] font-extrabold text-amber-100/90 mt-0.5 uppercase">
                {btn.label}
              </span>
            </button>
          ))}

          {/* Sound / Music Quick Toggle */}
          <button
            type="button"
            onClick={() => {
              onToggleSfx();
              onToggleMusic();
            }}
            title="Toggle Dungeon SFX & Lute Music"
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border-2 bg-[#2a1e15]/95 border-[#8f7153] hover:border-amber-300 shadow-[0_5px_12px_rgba(0,0,0,0.6)] flex flex-col items-center justify-center transition transform hover:scale-105"
          >
            <span className="text-lg leading-none">{sfxOn || musicOn ? '🔊' : '🔇'}</span>
            <span className="text-[9px] font-extrabold text-amber-100/90 mt-0.5 uppercase">
              {musicOn ? '🎵 On' : 'Audio'}
            </span>
          </button>
        </div>

        {/* ── SVG GOLDEN DOTTED PATH TRAIL CONNECTING ALL 12 NODES ────────── */}
        <svg
          viewBox="0 0 1000 562"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
        >
          {DUNGEON_MAP_NODES.slice(0, -1).map((fromNode, idx) => {
            const toNode = DUNGEON_MAP_NODES[idx + 1];
            const fromCleared = (progressByLevel[fromNode.levelId]?.bestStars || 0) > 0;
            const x1 = (fromNode.x / 100) * 1000;
            const y1 = (fromNode.y / 100) * 562;
            const x2 = (toNode.x / 100) * 1000;
            const y2 = (toNode.y / 100) * 562;
            return (
              <g key={`seg-${fromNode.levelId}`}>
                {/* Dark outline for contrast */}
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="rgba(15, 10, 5, 0.75)"
                  strokeWidth="6"
                  strokeDasharray="2 14"
                  strokeLinecap="round"
                />
                {/* Golden / Emerald dotted trail */}
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={fromCleared ? '#4ade80' : '#fbbf24'}
                  strokeWidth="3.5"
                  strokeDasharray="2 14"
                  strokeLinecap="round"
                  opacity={fromCleared ? 0.95 : 0.7}
                />
              </g>
            );
          })}
        </svg>

        {/* ── 12 CLICKABLE LANDMARK LEVEL NODES ───────────────────────────── */}
        {DUNGEON_MAP_NODES.map((node) => {
          const lvl = levels.find((l) => l.id === node.levelId);
          if (!lvl) return null;
          const lock = getLevelLockReason(lvl.id);
          const unlocked = lock === null;
          const stars = progressByLevel[lvl.id]?.bestStars || 0;
          const isCleared = stars > 0;
          const isNextFrontier = lvl.id === nextPlayableLevelId;
          const isSelected = lvl.id === selectedLevelId;
          const justCleared = lastClearedLevelId === lvl.id;

          return (
            <div
              key={lvl.id}
              style={{ left: `${node.x}%`, top: `${node.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-20"
            >
              {/* GIANT BOUNCING GOLDEN ARROW centered strictly on the pin's axis */}
              {isNextFrontier && (
                <div
                  onClick={() => onPlayLevel(lvl.id - 1)}
                  className="absolute -top-14 left-1/2 -translate-x-1/2 z-30 cursor-pointer"
                  title={`Click to start Level ${lvl.id}: ${lvl.title}`}
                >
                  <svg
                    width="38"
                    height="42"
                    viewBox="0 0 38 42"
                    className="animate-bounce drop-shadow-[0_4px_6px_rgba(0,0,0,0.85)] block"
                  >
                    <path
                      d="M12 2 H26 V20 H35 L19 39 L3 20 H12 Z"
                      fill="#facc15"
                      stroke="#713f12"
                      strokeWidth="2.8"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              )}

              {/* Clickable Node Marker — single click launches unlocked level directly! */}
              <button
                type="button"
                onMouseEnter={() => setSelectedLevelId(lvl.id)}
                onFocus={() => setSelectedLevelId(lvl.id)}
                onClick={() => {
                  setSelectedLevelId(lvl.id);
                  if (unlocked) {
                    onPlayLevel(lvl.id - 1);
                  }
                }}
                title={
                  unlocked
                    ? `Click to play Level ${lvl.id}: ${lvl.title}`
                    : `Locked — ${lock}`
                }
                className={`relative group flex items-center justify-center rounded-full transition transform hover:scale-115 active:scale-95 ${
                  unlocked ? 'cursor-pointer' : 'cursor-not-allowed'
                } ${
                  isNextFrontier
                    ? 'w-11 h-11 bg-gradient-to-b from-sky-400 to-blue-700 border-[3px] border-amber-300 shadow-[0_0_20px_rgba(250,204,21,0.85)]'
                    : isCleared
                    ? 'w-9 h-9 bg-gradient-to-b from-emerald-400 to-emerald-700 border-[2.5px] border-white shadow-[0_0_12px_rgba(74,222,128,0.7)]'
                    : unlocked
                    ? 'w-8 h-8 bg-[#3d2d20] border-2 border-amber-300/90 shadow-lg'
                    : 'w-7 h-7 bg-[#261c15]/90 border-2 border-stone-500/80 opacity-80'
                } ${isSelected ? 'ring-4 ring-amber-300/80 scale-110' : ''} ${
                  justCleared ? 'animate-pulse' : ''
                }`}
              >
                {isNextFrontier ? (
                  <span className="text-base drop-shadow">🚩</span>
                ) : isCleared ? (
                  <span className="text-sm text-white drop-shadow">★</span>
                ) : unlocked ? (
                  <span className="text-xs font-black text-amber-200">{lvl.id}</span>
                ) : (
                  <span className="text-[11px]">🔒</span>
                )}

                {/* Tiny level badge pill underneath */}
                <span
                  className={`absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap px-1.5 py-0.5 rounded text-[9px] font-black shadow ${
                    isNextFrontier
                      ? 'bg-amber-400 text-slate-950'
                      : isCleared
                      ? 'bg-emerald-950/90 text-emerald-300 border border-emerald-500/40'
                      : 'bg-[#1a120c]/85 text-amber-100/80'
                  }`}
                >
                  {isCleared ? `${'★'.repeat(stars)}` : `Lv ${lvl.id}`}
                </span>
              </button>
            </div>
          );
        })}

        {/* ── SIDE PANEL DRAWERS (HERO / GEAR / TROPHIES) ─────────────────── */}
        {sidePanel !== 'none' && (
          <div className="absolute left-20 top-1/2 -translate-y-1/2 z-30 w-72 bg-[#1e150e]/95 backdrop-blur-md border-2 border-[#a88255] rounded-2xl p-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#4a3728] pb-2 mb-3">
              <span className="font-kids-title text-base text-amber-200">
                {sidePanel === 'hero'
                  ? '🗡️ Choose Your Hero'
                  : sidePanel === 'gear'
                  ? '🎒 Unlocked Hero Gear'
                  : '🏆 Campaign Mastery'}
              </span>
              <button
                type="button"
                onClick={() => setSidePanel('none')}
                className="text-xs text-amber-300 hover:text-white font-bold"
              >
                ✕
              </button>
            </div>

            {sidePanel === 'hero' && (
              <div className="space-y-2">
                {HERO_ROSTER.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => {
                      onSelectHero(h.id);
                      setSidePanel('none');
                    }}
                    className={`w-full p-2.5 rounded-xl border text-left flex items-center gap-3 transition ${
                      heroChoice === h.id
                        ? 'bg-amber-500/20 border-amber-400'
                        : 'bg-[#2a1f16] border-[#4a3728] hover:border-amber-400/50'
                    }`}
                  >
                    <span className="text-2xl">{h.icon}</span>
                    <div>
                      <div className="text-xs font-black text-amber-100">
                        {h.name} · <span className="text-amber-300">{h.role}</span>
                      </div>
                      <div className="text-[11px] text-amber-200/75">{h.perk}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {sidePanel === 'gear' && (
              <div className="space-y-2">
                {unlockedGear.map((g) => (
                  <div
                    key={g.name}
                    className={`p-2.5 rounded-xl border flex items-center gap-2.5 ${
                      g.unlocked
                        ? 'bg-[#2a1f16] border-[#6e543c]'
                        : 'bg-[#140e0a] border-[#2e2218] opacity-50'
                    }`}
                  >
                    <span className="text-xl">{g.unlocked ? g.icon : '🔒'}</span>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-amber-100">{g.name}</div>
                      <div className="font-mono text-[10px] text-amber-300 truncate">{g.method}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {sidePanel === 'trophies' && (
              <div className="space-y-2.5 text-xs text-amber-100">
                <div className="p-2.5 rounded-xl bg-[#2a1f16] border border-[#4a3728] flex justify-between">
                  <span>Chambers Cleared</span>
                  <strong className="text-emerald-400">{clearedCount} / {levels.length}</strong>
                </div>
                <div className="p-2.5 rounded-xl bg-[#2a1f16] border border-[#4a3728] flex justify-between">
                  <span>Total Stars Earned</span>
                  <strong className="text-amber-400">★ {totalStars} / {levels.length * 3}</strong>
                </div>
                <div className="p-2.5 rounded-xl bg-[#2a1f16] border border-[#4a3728] flex justify-between">
                  <span>Crystal Gems Collected</span>
                  <strong className="text-sky-400">💎 {totalGemsEarned}</strong>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── BOTTOM INTERACTIVE MISSION LAUNCH BAR (Always Visible — Zero Shift!) ── */}
      <div className="px-5 py-3.5 bg-gradient-to-r from-[#2c2016] via-[#221810] to-[#2c2016] border-t-2 border-[#6e543c] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-2xl bg-[#16100b] border-2 border-[#a88255] flex flex-col items-center justify-center shrink-0">
            <span className="text-[10px] font-black text-amber-400 leading-none">LV</span>
            <span className="text-lg font-black text-white leading-none">{selectedLevel.id}</span>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-kids-title text-lg font-bold text-amber-100 leading-tight">
                {selectedLevel.title}
              </h2>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-[#3d2c1e] border border-[#70563c] text-amber-200">
                {selectedLevel.concept}
              </span>
              {selectedNode && (
                <span className="text-[11px] font-semibold text-amber-200/70 hidden sm:inline">
                  📍 {selectedNode.landmark}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-amber-100/80 mt-0.5 line-clamp-1">
              {selectedLock
                ? `🔒 ${selectedLock}`
                : selectedLevel.learnGuide.objective}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden sm:flex flex-col items-end">
            <div className="text-xs font-bold text-amber-200/80">
              Par ≤ {selectedLevel.parLines} lines
            </div>
            <div className="text-sm leading-none mt-0.5">
              {[1, 2, 3].map((s) => (
                <span
                  key={s}
                  className={selectedStars >= s ? 'text-amber-400' : 'text-[#4a3728]'}
                >
                  ★
                </span>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={selectedLock !== null}
            onClick={() => onPlayLevel(selectedLevel.id - 1)}
            className="px-7 py-3 rounded-xl bg-[#4f9f44] hover:bg-[#438a39] disabled:bg-stone-700 disabled:text-stone-400 disabled:cursor-not-allowed text-white font-black uppercase tracking-wider text-sm shadow-[0_4px_0_#2b5d24] active:translate-y-[1px] transition flex items-center gap-2"
          >
            <span>⚔️</span>
            <span>
              {selectedLock
                ? 'Locked'
                : selectedStars > 0
                ? `Replay Lv ${selectedLevel.id}`
                : `Play Lv ${selectedLevel.id}`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default DungeonWorldMap;
