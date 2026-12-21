import React, { useState } from 'react';
import { ConceptLevelDef, Direction, SimSnapshot } from './engine';

interface ConceptWorldCanvasProps {
  level: ConceptLevelDef;
  snapshot: SimSnapshot;
  isRunning: boolean;
}

const DIR_ROTATION: Record<Direction, string> = {
  N: '-rotate-90',
  E: 'rotate-0',
  S: 'rotate-90',
  W: 'rotate-180',
};

const ConceptWorldCanvas: React.FC<ConceptWorldCanvasProps> = ({
  level,
  snapshot,
  isRunning,
}) => {
  const [rulerActive, setRulerActive] = useState(false);
  const [rulerStart, setRulerStart] = useState<[number, number] | null>(null);
  const [rulerEnd, setRulerEnd] = useState<[number, number] | null>(null);
  const [hoverCoord, setHoverCoord] = useState<[number, number] | null>(null);

  const [cols, rows] = level.gridSize;

  const handleTileClick = (x: number, y: number) => {
    if (!rulerActive) return;
    if (!rulerStart || (rulerStart && rulerEnd)) {
      setRulerStart([x, y]);
      setRulerEnd(null);
    } else {
      setRulerEnd([x, y]);
    }
  };

  const activeEnd = rulerEnd || (rulerActive && rulerStart ? hoverCoord : null);
  const rulerSteps =
    rulerStart && activeEnd
      ? Math.abs(activeEnd[0] - rulerStart[0]) + Math.abs(activeEnd[1] - rulerStart[1])
      : null;

  const showWeights = level.collectRule === 'light_only' || level.concept === 'comparisons';
  const showIndices = level.concept === 'array_indexing' || level.parcels.length > 1;

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center p-4 bg-gradient-to-b from-slate-900 to-slate-950 select-none">
      {/* Top-Left Ruler & HUD Controls */}
      <div className="absolute top-3 left-3 right-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={() => {
              setRulerActive((v) => !v);
              setRulerStart(null);
              setRulerEnd(null);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-black border shadow-lg transition flex items-center gap-1.5 ${
              rulerActive
                ? 'bg-amber-400 text-amber-950 border-amber-200'
                : 'bg-slate-900/90 text-slate-200 border-slate-700 hover:border-amber-400/60'
            }`}
            title="Measure exact tile distance between two spots"
          >
            <span>📏</span>
            <span>{rulerActive ? 'Ruler ON' : 'Ruler'}</span>
          </button>

          {rulerActive && (
            <span className="text-[11px] font-bold bg-slate-950/90 border border-amber-400/40 text-amber-300 px-2.5 py-1 rounded-xl">
              {rulerSteps !== null
                ? `Distance: ${rulerSteps} step${rulerSteps === 1 ? '' : 's'}`
                : rulerStart
                ? 'Hover or click destination tile'
                : 'Click any start tile (e.g. Kibo)'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          {level.battery !== undefined && (
            <span className="text-[11px] font-black bg-slate-900/90 border border-emerald-500/30 text-emerald-300 px-2.5 py-1 rounded-xl">
              🔋 Battery: {snapshot.battery}
            </span>
          )}
          {hoverCoord && (
            <span className="text-[10px] font-mono font-black bg-slate-900/90 border border-slate-700 text-indigo-300 px-2 py-1 rounded-lg">
              ({hoverCoord[0]}, {hoverCoord[1]})
            </span>
          )}
        </div>
      </div>

      {/* 2D Grid Stage */}
      <div
        className={`relative grid gap-1 p-2.5 rounded-2xl bg-slate-950/90 border-2 shadow-2xl mt-6 ${
          rulerActive ? 'border-amber-400/60 cursor-crosshair' : 'border-slate-800'
        }`}
        style={{
          gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
          width: 'min(100%, 540px)',
          aspectRatio: `${cols} / ${rows}`,
        }}
        onMouseLeave={() => setHoverCoord(null)}
      >
        {Array.from({ length: cols * rows }).map((_, i) => {
          const x = i % cols;
          const y = Math.floor(i / cols);
          const tile = level.tiles[y]?.[x] || 'grass';
          const bridgeIdx = snapshot.bridges.findIndex((b) => b.x === x && b.y === y);
          const bridge = bridgeIdx >= 0 ? snapshot.bridges[bridgeIdx] : null;
          const parcelIdx = snapshot.parcels.findIndex((p) => p.x === x && p.y === y);
          const parcel = parcelIdx >= 0 ? snapshot.parcels[parcelIdx] : null;
          const hazard = snapshot.hazards.find((h) => h.x === x && h.y === y);
          const pad = snapshot.pads.find((p) => p.x === x && p.y === y);
          const isBotHere = snapshot.botX === x && snapshot.botY === y;
          const isGoal = tile === 'goal' || (level.goalPos && level.goalPos[0] === x && level.goalPos[1] === y);
          const isRulerPin =
            (rulerStart && rulerStart[0] === x && rulerStart[1] === y) ||
            (activeEnd && activeEnd[0] === x && activeEnd[1] === y);

          let tileClass = 'bg-emerald-900/55 border-emerald-800/40';
          if (tile === 'road') tileClass = 'bg-slate-700/80 border-slate-600/50';
          else if (tile === 'water') tileClass = 'bg-sky-600/75 border-sky-400/40';
          else if (tile === 'wall') tileClass = 'bg-slate-950 border-slate-700';
          else if (isGoal) tileClass = 'bg-emerald-500/35 border-emerald-400/70';

          return (
            <div
              key={`${x}-${y}`}
              onClick={() => handleTileClick(x, y)}
              onMouseEnter={() => setHoverCoord([x, y])}
              className={`relative rounded-lg border flex items-center justify-center overflow-hidden transition-colors ${tileClass} ${
                isRulerPin ? 'ring-2 ring-amber-400 z-10' : ''
              }`}
            >
              {/* Water Wave Shimmer */}
              {tile === 'water' && !bridge?.is_open && (
                <div className="absolute inset-0 opacity-35 flex flex-col justify-around px-1 pointer-events-none">
                  <div className="h-0.5 bg-sky-200 rounded-full animate-pulse" />
                  <div className="h-0.5 bg-cyan-200 rounded-full animate-pulse" />
                </div>
              )}

              {/* Drawbridge */}
              {bridge && (
                <div
                  className={`absolute inset-0.5 rounded-md flex flex-col items-center justify-center transition-all duration-300 ${
                    bridge.is_open
                      ? 'bg-amber-700/95 border-2 border-amber-400/80 shadow-inner'
                      : 'bg-slate-900/80 border-2 border-dashed border-rose-400/80'
                  }`}
                >
                  {bridge.is_open ? (
                    <div className="w-full h-full flex flex-col justify-evenly px-1">
                      <div className="h-1 bg-amber-950/50 rounded" />
                      <div className="h-1 bg-amber-950/50 rounded" />
                      <div className="h-1 bg-amber-950/50 rounded" />
                    </div>
                  ) : (
                    <span className="text-[9px] font-black text-rose-300 leading-none text-center">
                      🔒{snapshot.bridges.length > 1 ? `[${bridgeIdx}]` : ''}
                    </span>
                  )}
                </div>
              )}

              {/* Goal Pad */}
              {isGoal && !isBotHere && (
                <span className="text-lg z-10 drop-shadow" title="Finish Goal">
                  🏁
                </span>
              )}

              {/* Pressure Switch Pad */}
              {pad && (
                <div
                  className={`absolute inset-1 rounded-md border-2 flex flex-col items-center justify-center transition-all ${
                    pad.triggered
                      ? 'bg-emerald-500/40 border-emerald-300'
                      : 'bg-amber-400/30 border-amber-300 animate-pulse'
                  }`}
                >
                  <span className="text-[8px] font-mono font-black uppercase text-white bg-slate-950/70 px-1 rounded">
                    {pad.name}
                  </span>
                </div>
              )}

              {/* Laser Hazard */}
              {hazard && (
                <div
                  className={`absolute inset-1 rounded-md flex items-center justify-center transition-all ${
                    hazard.active
                      ? 'bg-rose-600/50 border-2 border-rose-400 animate-pulse'
                      : 'bg-slate-800/50 border border-slate-600 opacity-50'
                  }`}
                >
                  <span className="text-sm">{hazard.active ? '⚡' : '✓'}</span>
                </div>
              )}

              {/* Parcel Crate */}
              {parcel && !parcel.collected && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center pointer-events-none">
                  <span className={`text-xl drop-shadow-[0_0_8px_rgba(251,191,36,0.65)] leading-none ${isBotHere ? 'opacity-50 scale-90' : ''}`}>
                    📦
                  </span>
                  {(showWeights || showIndices) && (
                    <span
                      className={`text-[8px] font-mono font-black px-1 rounded leading-tight mt-0.5 ${
                        level.maxCollectWeight !== undefined && parcel.weight > level.maxCollectWeight
                          ? 'bg-rose-600 text-white'
                          : 'bg-slate-950/90 text-amber-300'
                      }`}
                    >
                      {showWeights ? `${parcel.weight}kg` : `[${parcelIdx}]`}
                    </span>
                  )}
                </div>
              )}

              {/* Kibo the Courier Bot */}
              {isBotHere && (
                <div
                  className={`absolute inset-0 z-20 p-1.5 flex items-center justify-center transition-transform duration-200 ${DIR_ROTATION[snapshot.botDir]} ${
                    isRunning ? 'scale-105' : ''
                  }`}
                >
                  <svg viewBox="0 0 40 40" className="w-full h-full drop-shadow-[0_0_10px_rgba(99,102,241,0.8)]">
                    {/* Wheels */}
                    <rect x="4" y="4" width="32" height="7" rx="3" fill="#0f172a" />
                    <rect x="4" y="29" width="32" height="7" rx="3" fill="#0f172a" />
                    {/* Chassis */}
                    <rect x="7" y="9" width="24" height="22" rx="6" fill="#6366f1" stroke="#c7d2fe" strokeWidth="1.5" />
                    {/* Visor + Direction Arrow */}
                    <rect x="19" y="13" width="9" height="14" rx="3" fill="#0f172a" />
                    <circle cx="23.5" cy="17" r="2" fill="#22d3ee" />
                    <circle cx="23.5" cy="23" r="2" fill="#22d3ee" />
                    <polygon points="32,15 39,20 32,25" fill="#fbbf24" />
                  </svg>
                </div>
              )}
            </div>
          );
        })}

        {/* SVG Ruler Overlay Line */}
        {rulerActive && rulerStart && activeEnd && (
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none z-30"
            viewBox={`0 0 ${cols * 100} ${rows * 100}`}
            preserveAspectRatio="none"
          >
            <line
              x1={rulerStart[0] * 100 + 50}
              y1={rulerStart[1] * 100 + 50}
              x2={activeEnd[0] * 100 + 50}
              y2={activeEnd[1] * 100 + 50}
              stroke="#fbbf24"
              strokeWidth="6"
              strokeDasharray="14 10"
              strokeLinecap="round"
            />
            <circle cx={rulerStart[0] * 100 + 50} cy={rulerStart[1] * 100 + 50} r="12" fill="#fbbf24" />
            <circle cx={activeEnd[0] * 100 + 50} cy={activeEnd[1] * 100 + 50} r="12" fill="#fbbf24" />
          </svg>
        )}
      </div>

      {/* Live Event / Console Log Strip */}
      {snapshot.logs.length > 0 && (
        <div className="mt-3 w-full max-w-[540px] bg-slate-950/90 border border-indigo-500/30 rounded-xl px-3 py-1.5 text-[11px] font-mono text-emerald-300 truncate">
          ⚡ {snapshot.logs[snapshot.logs.length - 1]}
        </div>
      )}
    </div>
  );
};

export default ConceptWorldCanvas;
