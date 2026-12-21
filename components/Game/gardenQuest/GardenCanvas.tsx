import React from 'react';
import { Direction, TileCode } from './gardenLevels';

export type HeroAvatar = 'sprout' | 'bee' | 'fox';

interface GardenCanvasProps {
  map: TileCode[][];
  heroX: number;
  heroY: number;
  heroDir: Direction;
  goalX: number;
  goalY: number;
  avatar: HeroAvatar;
  statusAction?: 'start' | 'move' | 'turn_left' | 'turn_right' | 'bump' | 'chomp' | 'win' | 'loop_limit' | 'incomplete';
}

const TILE = 60;

const isWalkable = (map: TileCode[][], x: number, y: number): boolean => {
  if (y < 0 || y >= map.length || x < 0 || x >= map[0].length) return false;
  return map[y][x] === 1 || map[y][x] === 2;
};

const SunflowerSvg: React.FC<{ x: number; y: number; celebrated?: boolean }> = ({
  x,
  y,
  celebrated,
}) => {
  const cx = x * TILE + TILE / 2;
  const cy = y * TILE + TILE / 2;
  const petals = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
  return (
    <g transform={`translate(${cx}, ${cy})`}>
      {/* Warm sunlit glow */}
      <circle
        r={celebrated ? 28 : 22}
        fill="#fde047"
        opacity={celebrated ? 0.45 : 0.24}
      />
      {/* Stem + Leaves */}
      <path d="M0 10 L0 24" stroke="#15803d" strokeWidth="4.5" strokeLinecap="round" />
      <ellipse cx="-8" cy="18" rx="6" ry="3.5" fill="#22c55e" transform="rotate(-24 -8 18)" />
      <ellipse cx="8" cy="18" rx="6" ry="3.5" fill="#22c55e" transform="rotate(24 8 18)" />
      {/* Petals */}
      <g transform="translate(0, -4)">
        {petals.map((deg) => (
          <ellipse
            key={deg}
            cx="0"
            cy="-14"
            rx="4.2"
            ry="8"
            fill="#facc15"
            stroke="#ca8a04"
            strokeWidth="1"
            transform={`rotate(${deg})`}
          />
        ))}
        {/* Smiling Face */}
        <circle r="10.5" fill="#78350f" stroke="#451a03" strokeWidth="1.4" />
        <circle cx="-3.5" cy="-2" r="1.7" fill="#fef08a" />
        <circle cx="3.5" cy="-2" r="1.7" fill="#fef08a" />
        <path
          d="M-4 3 Q0 7 4 3"
          fill="none"
          stroke="#fef08a"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </g>
    </g>
  );
};

const ChomperSvg: React.FC<{ x: number; y: number; snapping?: boolean }> = ({
  x,
  y,
  snapping,
}) => {
  const cx = x * TILE + TILE / 2;
  const cy = y * TILE + TILE / 2;
  return (
    <g transform={`translate(${cx}, ${cy}) scale(${snapping ? 1.18 : 1})`}>
      {/* Leafy base */}
      <ellipse cx="-11" cy="18" rx="9" ry="4.5" fill="#16a34a" stroke="#14532d" strokeWidth="1.2" transform="rotate(-15 -11 18)" />
      <ellipse cx="11" cy="18" rx="9" ry="4.5" fill="#16a34a" stroke="#14532d" strokeWidth="1.2" transform="rotate(15 11 18)" />
      <path d="M0 16 Q-2 6 0 0" stroke="#22c55e" strokeWidth="5" strokeLinecap="round" fill="none" />
      {/* Purple head & jaws */}
      <g transform="translate(0, -4)">
        <path
          d="M-16 -4 C-18 -18, 8 -22, 16 -8 L2 -2 Z"
          fill="#7e22ce"
          stroke="#3b0764"
          strokeWidth="1.6"
        />
        <path
          d="M-15 -2 C-12 14, 10 16, 17 5 L2 -1 Z"
          fill="#9333ea"
          stroke="#3b0764"
          strokeWidth="1.6"
        />
        {/* Mouth inside */}
        <path d="M-2 -2 L15 -6 L15 4 Z" fill="#be123c" />
        {/* Sharp teeth */}
        <polygon points="4,-4 7,-1 10,-5" fill="#ffffff" />
        <polygon points="10,-5 13,-1 15,-6" fill="#ffffff" />
        <polygon points="5,2 8,-1 11,3" fill="#ffffff" />
        {/* Spikes */}
        <polygon points="-14,-11 -20,-16 -10,-15" fill="#a3e635" stroke="#365314" strokeWidth="1" />
        <polygon points="-8,-16 -12,-22 -3,-18" fill="#a3e635" stroke="#365314" strokeWidth="1" />
      </g>
    </g>
  );
};

const WallnutSvg: React.FC<{ x: number; y: number }> = ({ x, y }) => {
  const cx = x * TILE + TILE / 2;
  const cy = y * TILE + TILE / 2;
  return (
    <g transform={`translate(${cx}, ${cy})`}>
      <ellipse cx="0" cy="21" rx="15" ry="5" fill="#14532d" opacity="0.35" />
      <path
        d="M-15 6 C-16 -14, -8 -21, 0 -21 C9 -21, 16 -14, 15 6 C15 18, 9 22, 0 22 C-9 22, -15 18, -15 6 Z"
        fill="#b47b3e"
        stroke="#5c3a17"
        strokeWidth="2"
      />
      <ellipse cx="-6" cy="-10" rx="4" ry="7" fill="#d9a05b" opacity="0.55" />
      {/* Wide cartoon eyes */}
      <circle cx="-5.5" cy="-2" r="4.5" fill="#ffffff" stroke="#451a03" strokeWidth="1.2" />
      <circle cx="5.5" cy="-2" r="4.5" fill="#ffffff" stroke="#451a03" strokeWidth="1.2" />
      <circle cx="-4.8" cy="-2" r="2" fill="#0f172a" />
      <circle cx="6.2" cy="-2" r="2" fill="#0f172a" />
      <path d="M-4 8 Q0 10 4 8" stroke="#451a03" strokeWidth="1.8" fill="none" strokeLinecap="round" />
    </g>
  );
};

const SquashBushSvg: React.FC<{ x: number; y: number }> = ({ x, y }) => {
  const cx = x * TILE + TILE / 2;
  const cy = y * TILE + TILE / 2;
  return (
    <g transform={`translate(${cx}, ${cy})`}>
      <ellipse cx="0" cy="21" rx="16" ry="5" fill="#14532d" opacity="0.35" />
      {/* Stem */}
      <path d="M0 -20 Q3 -25 6 -22" stroke="#713f12" strokeWidth="3.2" fill="none" strokeLinecap="round" />
      {/* Pear body */}
      <path
        d="M-9 -12 C-8 -20, 8 -20, 9 -12 C12 -3, 18 4, 16 14 C14 21, -14 21, -16 14 C-18 4, -12 -3, -9 -12 Z"
        fill="#bef264"
        stroke="#365314"
        strokeWidth="2"
      />
      {/* Grumpy eyebrows & eyes */}
      <circle cx="-5" cy="1" r="3" fill="#ffffff" stroke="#1a2e05" strokeWidth="1" />
      <circle cx="5" cy="1" r="3" fill="#ffffff" stroke="#1a2e05" strokeWidth="1" />
      <circle cx="-4.5" cy="1.5" r="1.5" fill="#0f172a" />
      <circle cx="4.5" cy="1.5" r="1.5" fill="#0f172a" />
      <path d="M-9 -4 L-2 -1 M9 -4 L2 -1" stroke="#365314" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M-4 10 Q0 8 4 10" stroke="#365314" strokeWidth="1.8" fill="none" strokeLinecap="round" />
    </g>
  );
};

const HeroSvg: React.FC<{
  avatar: HeroAvatar;
  dir: Direction;
  statusAction?: GardenCanvasProps['statusAction'];
}> = ({ avatar, dir, statusAction }) => {
  // Direction indicator chevron offset
  const dirOffsets: Record<Direction, { dx: number; dy: number; rot: number }> = {
    0: { dx: 0, dy: -24, rot: 0 },
    1: { dx: 24, dy: 0, rot: 90 },
    2: { dx: 0, dy: 24, rot: 180 },
    3: { dx: -24, dy: 0, rot: 270 },
  };
  const arrow = dirOffsets[dir];
  const eyeShiftX = dir === 1 ? 2.5 : dir === 3 ? -2.5 : 0;
  const eyeShiftY = dir === 2 ? 2 : dir === 0 ? -2 : 0;

  return (
    <g>
      {/* Crisp golden facing chevron so kids instantly know 'ahead', 'left', and 'right' */}
      <g transform={`translate(${arrow.dx}, ${arrow.dy}) rotate(${arrow.rot})`}>
        <polygon
          points="0,-6 6,4 -6,4"
          fill="#fef08a"
          stroke="#854d0e"
          strokeWidth="1.4"
        />
      </g>

      {/* Drop shadow */}
      <ellipse cx="0" cy="20" rx="14" ry="5" fill="#0f172a" opacity="0.3" />

      {avatar === 'sprout' && (
        <g>
          {/* Cute Sprout-Bot Explorer */}
          <rect x="-12" y="4" width="24" height="14" rx="5" fill="#475569" stroke="#1e293b" strokeWidth="1.8" />
          <rect x="-15" y="-15" width="30" height="22" rx="9" fill="#94a3b8" stroke="#1e293b" strokeWidth="2" />
          <rect x="-11" y="-11" width="22" height="14" rx="5" fill="#0f172a" />
          {/* Sprout leaf antenna */}
          <path d="M0 -15 L0 -22" stroke="#16a34a" strokeWidth="2.5" />
          <ellipse cx="4" cy="-22" rx="4.5" ry="2.5" fill="#4ade80" transform="rotate(-25 4 -22)" />
          {/* Glowing Eyes */}
          <circle cx={-4.5 + eyeShiftX} cy={-4 + eyeShiftY} r="3" fill={statusAction === 'chomp' || statusAction === 'bump' ? '#fb7185' : '#38bdf8'} />
          <circle cx={4.5 + eyeShiftX} cy={-4 + eyeShiftY} r="3" fill={statusAction === 'chomp' || statusAction === 'bump' ? '#fb7185' : '#38bdf8'} />
        </g>
      )}

      {avatar === 'bee' && (
        <g>
          {/* Wings */}
          <ellipse cx="-10" cy="-12" rx="8" ry="5" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="1.2" opacity="0.9" transform="rotate(-25 -10 -12)" />
          <ellipse cx="10" cy="-12" rx="8" ry="5" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="1.2" opacity="0.9" transform="rotate(25 10 -12)" />
          {/* Striped bee body */}
          <ellipse cx="0" cy="1" rx="16" ry="13" fill="#facc15" stroke="#422006" strokeWidth="2" />
          <path d="M-6 -11 L-6 13 M3 -12 L3 14" stroke="#422006" strokeWidth="3.5" />
          {/* Eyes */}
          <circle cx={-5 + eyeShiftX} cy={-2 + eyeShiftY} r="2.8" fill="#0f172a" />
          <circle cx={5 + eyeShiftX} cy={-2 + eyeShiftY} r="2.8" fill="#0f172a" />
          <circle cx={-5.8 + eyeShiftX} cy={-2.8 + eyeShiftY} r="1" fill="#ffffff" />
          <circle cx={4.2 + eyeShiftX} cy={-2.8 + eyeShiftY} r="1" fill="#ffffff" />
        </g>
      )}

      {avatar === 'fox' && (
        <g>
          {/* Ears */}
          <polygon points="-14,-8 -11,-22 -2,-13" fill="#f97316" stroke="#7c2d12" strokeWidth="1.8" />
          <polygon points="14,-8 11,-22 2,-13" fill="#f97316" stroke="#7c2d12" strokeWidth="1.8" />
          {/* Head */}
          <ellipse cx="0" cy="0" rx="16" ry="14" fill="#fb923c" stroke="#7c2d12" strokeWidth="2" />
          <path d="M-13 3 Q0 15 13 3 Q0 9 -13 3 Z" fill="#fff7ed" />
          <circle cx={-5 + eyeShiftX} cy={-2 + eyeShiftY} r="2.6" fill="#0f172a" />
          <circle cx={5 + eyeShiftX} cy={-2 + eyeShiftY} r="2.6" fill="#0f172a" />
          <circle cx={eyeShiftX} cy={5 + eyeShiftY * 0.5} r="2.4" fill="#1e293b" />
        </g>
      )}

      {statusAction === 'win' && (
        <g>
          <circle
            cx="0"
            cy="0"
            r="27"
            fill="none"
            stroke="#fde047"
            strokeWidth="3.5"
            strokeDasharray="6 4"
          />
          <text
            x="0"
            y="-28"
            textAnchor="middle"
            fontSize="14"
            fontWeight="700"
            fontFamily="'Fredoka', 'Baloo 2', 'Comic Sans MS', sans-serif"
            fill="#fef08a"
            stroke="#713f12"
            strokeWidth="0.6"
          >
            GOT IT!
          </text>
        </g>
      )}

      {statusAction === 'bump' && (
        <text
          x="0"
          y="-26"
          textAnchor="middle"
          fontSize="15"
          fontWeight="700"
          fontFamily="'Fredoka', 'Baloo 2', 'Comic Sans MS', sans-serif"
          fill="#fef08a"
        >
          BONK!
        </text>
      )}
    </g>
  );
};

const GardenCanvas: React.FC<GardenCanvasProps> = ({
  map,
  heroX,
  heroY,
  heroDir,
  goalX,
  goalY,
  avatar,
  statusAction,
}) => {
  const rows = map.length;
  const cols = map[0]?.length || 8;
  const width = cols * TILE;
  const height = rows * TILE;

  return (
    <div className="relative rounded-xl overflow-hidden border-[3px] border-[#3f6212] shadow-lg bg-[#4d7c0f] select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto block"
        role="img"
        aria-label="Garden Maze Board"
      >
        {/* 1. Lush Checkerboard Grass Lawn */}
        {map.map((row, y) =>
          row.map((_, x) => {
            const isLight = (x + y) % 2 === 0;
            return (
              <g key={`grass-${x}-${y}`}>
                <rect
                  x={x * TILE}
                  y={y * TILE}
                  width={TILE}
                  height={TILE}
                  fill={isLight ? '#65c432' : '#4fa826'}
                />
                {/* Tiny subtle wildflower/grass speck */}
                {(x * 7 + y * 13) % 5 === 0 && (
                  <circle
                    cx={x * TILE + 15 + ((x * 11) % 26)}
                    cy={y * TILE + 16 + ((y * 17) % 26)}
                    r="2.2"
                    fill={(x + y) % 3 === 0 ? '#fde047' : '#fb7185'}
                    opacity="0.7"
                  />
                )}
              </g>
            );
          })
        )}

        {/* 2. Stone-Bordered Dirt Paths (Auto-joined curbs!) */}
        {map.map((row, y) =>
          row.map((tile, x) => {
            if (tile !== 1 && tile !== 2) return null;
            const px = x * TILE;
            const py = y * TILE;
            const hasTop = isWalkable(map, x, y - 1);
            const hasBottom = isWalkable(map, x, y + 1);
            const hasLeft = isWalkable(map, x - 1, y);
            const hasRight = isWalkable(map, x + 1, y);

            const padTop = hasTop ? 0 : 7;
            const padBottom = hasBottom ? 0 : 7;
            const padLeft = hasLeft ? 0 : 7;
            const padRight = hasRight ? 0 : 7;

            return (
              <g key={`path-${x}-${y}`}>
                {/* Outer stone curb backing */}
                <rect
                  x={px + (hasLeft ? 0 : 3)}
                  y={py + (hasTop ? 0 : 3)}
                  width={TILE - (hasLeft ? 0 : 3) - (hasRight ? 0 : 3)}
                  height={TILE - (hasTop ? 0 : 3) - (hasBottom ? 0 : 3)}
                  rx={3}
                  fill="#a8a29e"
                  stroke="#57534e"
                  strokeWidth="1.2"
                />
                {/* Warm inner dirt path */}
                <rect
                  x={px + padLeft}
                  y={py + padTop}
                  width={TILE - padLeft - padRight}
                  height={TILE - padTop - padBottom}
                  fill="#deb07a"
                />
                {/* Subtle path pebbles */}
                <circle cx={px + 20} cy={py + 22} r="2" fill="#c28e54" opacity="0.65" />
                <circle cx={px + 41} cy={py + 38} r="2.4" fill="#c28e54" opacity="0.55" />
                <circle cx={px + 33} cy={py + 18} r="1.5" fill="#f5d0a9" opacity="0.7" />
              </g>
            );
          })
        )}

        {/* 3. Decorative Garden Obstacles & Chomper Hazards */}
        {map.map((row, y) =>
          row.map((tile, x) => {
            if (tile === 3) return <WallnutSvg key={`nut-${x}-${y}`} x={x} y={y} />;
            if (tile === 4) return <SquashBushSvg key={`sq-${x}-${y}`} x={x} y={y} />;
            if (tile === 2) {
              const snapping = statusAction === 'chomp' && heroX === x && heroY === y;
              return <ChomperSvg key={`ch-${x}-${y}`} x={x} y={y} snapping={snapping} />;
            }
            return null;
          })
        )}

        {/* 4. Radiant Golden Sunflower Goal */}
        <SunflowerSvg x={goalX} y={goalY} celebrated={statusAction === 'win'} />

        {/* 5. Animated Hero Explorer */}
        <g
          style={{
            transform: `translate(${heroX * TILE + TILE / 2}px, ${heroY * TILE + TILE / 2}px)`,
            transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <HeroSvg avatar={avatar} dir={heroDir} statusAction={statusAction} />
        </g>
      </svg>
    </div>
  );
};

export default GardenCanvas;
