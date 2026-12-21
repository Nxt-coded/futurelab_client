import React from 'react';
import { DungeonFrame, DungeonLevel } from './dungeonEngine';

export type DungeonHeroChoice = 'anya' | 'kael' | 'zara';

interface DungeonCanvasProps {
  level: DungeonLevel;
  frame: DungeonFrame;
  heroChoice: DungeonHeroChoice;
}

const TILE = 76;

const TorchSconce: React.FC<{ x: number; y: number }> = ({ x, y }) => {
  const cx = x * TILE + TILE / 2;
  const cy = y * TILE + TILE / 2 - 6;
  return (
    <g transform={`translate(${cx}, ${cy})`}>
      <circle r="34" fill="#f59e0b" opacity="0.18" />
      <circle r="18" fill="#fbbf24" opacity="0.24" />
      {/* Skull sconce */}
      <ellipse cx="0" cy="4" rx="11" ry="10" fill="#d6cbb8" stroke="#443627" strokeWidth="1.8" />
      <circle cx="-4" cy="3" r="2.2" fill="#292018" />
      <circle cx="4" cy="3" r="2.2" fill="#292018" />
      {/* Flickering flame */}
      <path
        d="M-6 -4 C-6 -14, 0 -18, 0 -18 C0 -18, 6 -14, 6 -4 C6 1, -6 1, -6 -4 Z"
        fill="#facc15"
        stroke="#ea580c"
        strokeWidth="1.4"
      />
      <ellipse cx="0" cy="-6" rx="3" ry="4.5" fill="#fef9c3" />
    </g>
  );
};

const SpikeCluster: React.FC<{ x: number; y: number }> = ({ x, y }) => {
  const px = x * TILE;
  const py = y * TILE;
  return (
    <g transform={`translate(${px}, ${py})`}>
      {/* Dark pit backing */}
      <rect x="4" y="4" width={TILE - 8} height={TILE - 8} rx="8" fill="#261f1a" stroke="#18130f" strokeWidth="2" />
      {/* Metallic blue-silver CodeCombat-style spikes */}
      {[16, 30, 44, 58].map((sx, i) => (
        <g key={i} transform={`translate(${sx}, ${i % 2 === 0 ? 44 : 52})`}>
          <polygon points="-6,10 0,-18 6,10" fill="#60a5fa" stroke="#1e293b" strokeWidth="1.5" />
          <polygon points="0,-18 6,10 0,8" fill="#1d4ed8" opacity="0.55" />
        </g>
      ))}
      {[23, 38, 52].map((sx, i) => (
        <g key={`top-${i}`} transform={`translate(${sx}, 28)`}>
          <polygon points="-5,8 0,-14 5,8" fill="#93c5fd" stroke="#1e293b" strokeWidth="1.3" />
        </g>
      ))}
    </g>
  );
};

const CrystalGemSvg: React.FC<{ x: number; y: number }> = ({ x, y }) => {
  const cx = x * TILE + TILE / 2;
  const cy = y * TILE + TILE / 2;
  return (
    <g transform={`translate(${cx}, ${cy})`}>
      {/* Crimson & cyan aura ring */}
      <ellipse cx="0" cy="14" rx="22" ry="9" fill="#ef4444" opacity="0.35" />
      <circle r="24" fill="#38bdf8" opacity="0.22" />
      {/* Multi-faceted cyan diamond gem */}
      <polygon
        points="-18,6 -6,-18 14,-14 22,2 8,16 -12,16"
        fill="#38bdf8"
        stroke="#0c4a6e"
        strokeWidth="2.2"
      />
      <polygon points="-6,-18 14,-14 6,2 -10,-2" fill="#bae6fd" opacity="0.85" />
      <polygon points="6,2 22,2 8,16" fill="#0284c7" opacity="0.7" />
      {/* Sparkle star */}
      <path d="M-12 -14 L-12 -6 M-16 -10 L-8 -10" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
    </g>
  );
};

const EnemySvg: React.FC<{
  enemy: DungeonFrame['enemies'][number];
  underAttack?: boolean;
}> = ({ enemy, underAttack }) => {
  const cx = enemy.x * TILE + TILE / 2;
  const cy = enemy.y * TILE + TILE / 2;
  const hpPct = Math.max(0, enemy.hp / enemy.maxHp);

  return (
    <g transform={`translate(${cx}, ${cy})`}>
      {/* Enemy Nameplate & HP Bar */}
      <g transform="translate(0, -34)">
        <rect x="-24" y="-12" width="48" height="12" rx="4" fill="#1c1917" opacity="0.85" />
        <text
          x="0"
          y="-3"
          textAnchor="middle"
          fontSize="9.5"
          fontWeight="800"
          fill="#fef08a"
          fontFamily="'Fredoka', 'Outfit', sans-serif"
        >
          {enemy.name}
        </text>
        <rect x="-18" y="2" width="36" height="5" rx="2" fill="#1c1917" stroke="#000" strokeWidth="0.8" />
        <rect x="-17" y="3" width={34 * hpPct} height="3" rx="1.5" fill="#ef4444" />
      </g>

      {enemy.kind === 'door' || enemy.kind === 'cupboard' ? (
        <g>
          {/* Heavy Iron-Bound Dread Door */}
          <rect
            x="-22"
            y="-22"
            width="44"
            height="46"
            rx="6"
            fill={underAttack ? '#f97316' : '#78350f'}
            stroke="#292524"
            strokeWidth="2.5"
          />
          <line x1="-10" y1="-22" x2="-10" y2="24" stroke="#451a03" strokeWidth="2" />
          <line x1="10" y1="-22" x2="10" y2="24" stroke="#451a03" strokeWidth="2" />
          <rect x="-22" y="-10" width="44" height="6" fill="#475569" stroke="#1e293b" strokeWidth="1.2" />
          <rect x="-22" y="8" width="44" height="6" fill="#475569" stroke="#1e293b" strokeWidth="1.2" />
          {/* Lock/password glow */}
          <circle cx="0" cy="0" r="6" fill={enemy.password ? '#38bdf8' : '#fbbf24'} stroke="#1e293b" strokeWidth="1.5" />
        </g>
      ) : (
        <g>
          {/* Red threat ring underfoot */}
          <ellipse cx="0" cy="20" rx="18" ry="7" fill="none" stroke="#ef4444" strokeWidth="2" strokeDasharray="5 3" />
          <ellipse cx="0" cy="20" rx="14" ry="5" fill="#000" opacity="0.35" />
          {/* Armored Goblin/Ogre body */}
          <rect
            x={enemy.kind === 'ogre' ? -17 : -13}
            y="-4"
            width={enemy.kind === 'ogre' ? 34 : 26}
            height="22"
            rx="7"
            fill={underAttack ? '#fca5a5' : enemy.kind === 'ogre' ? '#4d7c0f' : '#65a30d'}
            stroke="#1a2e05"
            strokeWidth="2"
          />
          {/* Head */}
          <circle
            cx="0"
            cy="-11"
            r={enemy.kind === 'ogre' ? 14 : 11}
            fill={underAttack ? '#fecaca' : '#84cc16'}
            stroke="#1a2e05"
            strokeWidth="2"
          />
          {/* Pointy goblin ears */}
          <polygon points="-12,-12 -22,-18 -11,-6" fill="#84cc16" stroke="#1a2e05" strokeWidth="1.5" />
          <polygon points="12,-12 22,-18 11,-6" fill="#84cc16" stroke="#1a2e05" strokeWidth="1.5" />
          {/* Glowing red eyes */}
          <circle cx="-4" cy="-12" r="2.2" fill="#dc2626" />
          <circle cx="4" cy="-12" r="2.2" fill="#dc2626" />
          {/* Club weapon */}
          <rect x="13" y="-12" width="6" height="24" rx="3" fill="#78350f" stroke="#292524" strokeWidth="1.5" transform="rotate(15 16 0)" />
        </g>
      )}
    </g>
  );
};

const ArmoredHeroSvg: React.FC<{
  choice: DungeonHeroChoice;
  facing: 'right' | 'left';
  hpPct: number;
  action: DungeonFrame['heroAction'];
  speech?: string;
}> = ({ choice, facing, hpPct, action, speech }) => {
  const flip = facing === 'left' ? -1 : 1;
  const hairColor = choice === 'anya' ? '#ea580c' : choice === 'kael' ? '#1e293b' : '#7c3aed';
  const cloakColor = choice === 'anya' ? '#15803d' : choice === 'kael' ? '#0f766e' : '#4338ca';

  return (
    <g>
      {/* Signature CodeCombat cyan dashed selection ring underfoot */}
      <ellipse
        cx="0"
        cy="20"
        rx="22"
        ry="9"
        fill="none"
        stroke="#38bdf8"
        strokeWidth="2.4"
        strokeDasharray="7 4"
      />
      <ellipse cx="0" cy="20" rx="15" ry="6" fill="#000000" opacity="0.38" />

      {/* Floating Hero HP bar */}
      <g transform="translate(0, -34)">
        <rect x="-19" y="0" width="38" height="5.5" rx="2.5" fill="#1c1917" stroke="#000" strokeWidth="1" />
        <rect
          x="-18"
          y="1"
          width={36 * Math.max(0, hpPct)}
          height="3.5"
          rx="1.5"
          fill={hpPct > 0.4 ? '#22c55e' : '#ef4444'}
        />
      </g>

      {/* Flippable Hero Sprite */}
      <g transform={`scale(${flip}, 1)`}>
        {/* Cloak / Cape */}
        <path d="M-12 -2 L-19 18 L-6 18 Z" fill={cloakColor} stroke="#0f172a" strokeWidth="1.6" />
        {/* Silver Knight Armor Torso */}
        <rect x="-11" y="-2" width="22" height="20" rx="6" fill="#cbd5e1" stroke="#334155" strokeWidth="2" />
        <line x1="0" y1="-2" x2="0" y2="18" stroke="#64748b" strokeWidth="1.5" />
        {/* Shield */}
        <path d="M-14 0 L-4 0 L-4 12 L-9 17 L-14 12 Z" fill="#94a3b8" stroke="#1e293b" strokeWidth="1.8" />
        {/* Sword (swings forward on attack!) */}
        <g transform={action === 'attack' ? 'translate(14, -4) rotate(55)' : 'translate(12, 2) rotate(-25)'}>
          <rect x="-2" y="-22" width="4.5" height="22" rx="1.5" fill="#e2e8f0" stroke="#334155" strokeWidth="1.4" />
          <rect x="-6" y="-2" width="12" height="3.5" rx="1" fill="#f59e0b" stroke="#78350f" strokeWidth="1" />
          <rect x="-2" y="1" width="4" height="6" rx="1" fill="#78350f" />
        </g>
        {/* Sword slash arc VFX */}
        {action === 'attack' && (
          <path
            d="M14 -24 Q34 -2 16 18"
            fill="none"
            stroke="#fef08a"
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.9"
          />
        )}
        {/* Hair ponytail / hood */}
        <path d="M-10 -15 Q-20 -10 -16 2" fill="none" stroke={hairColor} strokeWidth="6" strokeLinecap="round" />
        {/* Face */}
        <circle cx="0" cy="-12" r="11" fill="#fde68a" stroke="#451a03" strokeWidth="1.8" />
        {/* Hair bangs */}
        <path d="M-11 -13 C-10 -24, 10 -24, 11 -13 C6 -17, -6 -17, -11 -13 Z" fill={hairColor} stroke="#451a03" strokeWidth="1.2" />
        {/* Expressive eyes */}
        <circle cx="-2.5" cy="-11" r="1.8" fill="#0f172a" />
        <circle cx="4.5" cy="-11" r="1.8" fill="#0f172a" />
        <path d="M-1 -6 Q2 -4 5 -6" fill="none" stroke="#78350f" strokeWidth="1.4" strokeLinecap="round" />
      </g>

      {/* Speech / Action Bubble */}
      {speech && (
        <g transform="translate(0, -56)">
          <rect
            x={-Math.min(115, Math.max(46, speech.length * 3.8 + 16))}
            y="-14"
            width={Math.min(230, Math.max(92, speech.length * 7.6 + 32))}
            height="24"
            rx="10"
            fill="#fef9c3"
            stroke="#78350f"
            strokeWidth="1.8"
          />
          <text
            x="0"
            y="2"
            textAnchor="middle"
            fontSize="11"
            fontWeight="700"
            fill="#451a03"
            fontFamily="'Fredoka', 'Outfit', sans-serif"
          >
            {speech.length > 28 ? `${speech.slice(0, 27)}…` : speech}
          </text>
        </g>
      )}
    </g>
  );
};

const DungeonCanvas: React.FC<DungeonCanvasProps> = ({ level, frame, heroChoice }) => {
  const rows = level.map.length;
  const cols = level.map[0]?.length || 10;
  const width = cols * TILE;
  const height = rows * TILE;

  return (
    <div className="relative w-full h-full bg-[#2b2119] overflow-hidden select-none flex items-center justify-center">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto max-h-full block"
        role="img"
        aria-label="Dungeon of Eldergard Game Board"
      >
        {/* 1. Dungeon Stone Walls & Mossy Cobblestone Corridor Floors */}
        {level.map.map((row, y) =>
          row.map((tile, x) => {
            const px = x * TILE;
            const py = y * TILE;
            if (tile === 0) {
              // Brick dungeon wall blocks
              const shade = (x + y) % 2 === 0 ? '#44362a' : '#3c3025';
              return (
                <g key={`wall-${x}-${y}`}>
                  <rect x={px} y={py} width={TILE} height={TILE} fill={shade} stroke="#241c15" strokeWidth="2" />
                  {/* Stone brick courses */}
                  <line x1={px} y1={py + TILE / 2} x2={px + TILE} y2={py + TILE / 2} stroke="#2a2119" strokeWidth="1.8" />
                  <line x1={px + TILE / 2} y1={py} x2={px + TILE / 2} y2={py + TILE / 2} stroke="#2a2119" strokeWidth="1.8" />
                  <line x1={px + TILE / 4} y1={py + TILE / 2} x2={px + TILE / 4} y2={py + TILE} stroke="#2a2119" strokeWidth="1.8" />
                  {/* Subtle stone bevel */}
                  <rect x={px + 3} y={py + 3} width={TILE - 6} height={8} fill="#5c4a3a" opacity="0.35" />
                </g>
              );
            }
            if (tile === 2) {
              return <SpikeCluster key={`spike-${x}-${y}`} x={x} y={y} />;
            }
            // Walkable Mossy Stone Floor Tile
            return (
              <g key={`floor-${x}-${y}`}>
                <rect
                  x={px}
                  y={py}
                  width={TILE}
                  height={TILE}
                  fill={(x + y) % 2 === 0 ? '#8c8378' : '#7f766c'}
                  stroke="#3b322a"
                  strokeWidth="2"
                />
                {/* Large recessed flagstones */}
                <rect x={px + 6} y={py + 6} width={TILE / 2 - 8} height={TILE - 12} rx="3" fill="#9a9186" opacity="0.5" />
                <rect x={px + TILE / 2 + 2} y={py + 6} width={TILE / 2 - 8} height={TILE / 2 - 8} rx="3" fill="#6f665d" opacity="0.45" />
                {/* Moss edge accents */}
                {(x * 5 + y * 3) % 3 === 0 && (
                  <rect x={px + 4} y={py + 2} width={22} height={4} rx="2" fill="#4d7c0f" opacity="0.55" />
                )}
              </g>
            );
          })
        )}

        {/* 2. Glowing Wall Torches */}
        {level.torches.map((t, i) => (
          <TorchSconce key={`torch-${i}`} x={t.x} y={t.y} />
        ))}

        {/* 3. Signature CodeCombat Glowing Red Dotted Path Trail */}
        {frame.trail.length > 1 && (
          <g>
            <polyline
              points={frame.trail
                .map((p) => `${p.x * TILE + TILE / 2},${p.y * TILE + TILE / 2}`)
                .join(' ')}
              fill="none"
              stroke="#ef4444"
              strokeWidth="4.5"
              strokeDasharray="2 14"
              strokeLinecap="round"
            />
            {frame.trail.map((p, idx) => (
              <circle
                key={`wp-${idx}`}
                cx={p.x * TILE + TILE / 2}
                cy={p.y * TILE + TILE / 2}
                r={idx === 0 ? 7 : 5}
                fill={idx === 0 ? '#f8fafc' : '#ef4444'}
                stroke="#1c1917"
                strokeWidth="2"
              />
            ))}
          </g>
        )}

        {/* 4. Uncollected Crystal Gems */}
        {frame.gems
          .filter((g) => !g.collected)
          .map((g) => (
            <CrystalGemSvg key={g.id} x={g.x} y={g.y} />
          ))}

        {/* 5. Living Enemies & Dread Doors */}
        {frame.enemies
          .filter((e) => e.hp > 0)
          .map((e) => (
            <EnemySvg
              key={e.id}
              enemy={e}
              underAttack={
                frame.heroAction === 'attack' &&
                frame.attackTarget?.x === e.x &&
                frame.attackTarget?.y === e.y
              }
            />
          ))}

        {/* 6. Animated Armored Hero */}
        <g
          style={{
            transform: `translate(${frame.heroX * TILE + TILE / 2}px, ${frame.heroY * TILE + TILE / 2}px)`,
            transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <ArmoredHeroSvg
            choice={heroChoice}
            facing={frame.heroFacing}
            hpPct={frame.heroHp / frame.maxHp}
            action={frame.heroAction}
            speech={frame.speech}
          />
        </g>
      </svg>
    </div>
  );
};

export default DungeonCanvas;
