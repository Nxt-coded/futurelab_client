import React, { useState } from 'react';
import {
  ClassroomSummary,
  ClassmateSummary,
  CoursePacing,
  PairSessionInfo,
} from '../../hooks/useClassroomCourse';

interface ClassroomHeaderBarProps {
  classrooms: ClassroomSummary[];
  activeClassroom: ClassroomSummary | null;
  onSelectClassroom: (id: string | null) => void;
  onJoinByCode: (code: string) => Promise<boolean>;
  pacing: CoursePacing;
  activePair: PairSessionInfo | null;
  classmates: ClassmateSummary[];
  onStartPair: (partnerIds: string[]) => Promise<boolean>;
  onSwapDriver: () => Promise<void>;
  onEndPair: () => Promise<void>;
  isOnline: boolean;
  queuedSyncCount: number;
  onManualSync: () => Promise<void>;
}

const ClassroomHeaderBar: React.FC<ClassroomHeaderBarProps> = ({
  classrooms,
  activeClassroom,
  onSelectClassroom,
  onJoinByCode,
  pacing,
  activePair,
  classmates,
  onStartPair,
  onSwapDriver,
  onEndPair,
  isOnline,
  queuedSyncCount,
  onManualSync,
}) => {
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [isJoining, setIsJoining] = useState(false);

  const [showPairModal, setShowPairModal] = useState(false);
  const [selectedPartners, setSelectedPartners] = useState<string[]>([]);
  const [isStartingPair, setIsStartingPair] = useState(false);

  const maxPartners = Math.max(1, (pacing.maxPairSize || 3) - 1);

  const togglePartner = (id: string) => {
    setSelectedPartners((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= maxPartners) return prev;
      return [...prev, id];
    });
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCodeInput.trim()) return;
    setIsJoining(true);
    const ok = await onJoinByCode(joinCodeInput.trim());
    setIsJoining(false);
    if (ok) {
      setJoinCodeInput('');
      setShowJoinModal(false);
    }
  };

  const handleStartPairSubmit = async () => {
    if (selectedPartners.length === 0) return;
    setIsStartingPair(true);
    const ok = await onStartPair(selectedPartners);
    setIsStartingPair(false);
    if (ok) {
      setSelectedPartners([]);
      setShowPairModal(false);
    }
  };

  const currentDriverName =
    activePair && activePair.currentDriverId && typeof activePair.currentDriverId === 'object'
      ? activePair.currentDriverId.fullName
      : null;

  return (
    <>
      <div className="w-full bg-slate-900/90 border border-slate-800 rounded-2xl px-4 py-2.5 mb-3 flex flex-wrap items-center justify-between gap-2 backdrop-blur-md">
        {/* Left: Active Class + Join */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-2 py-1 rounded-lg">
            Classroom
          </span>

          {classrooms.length > 0 ? (
            <select
              value={activeClassroom?._id || ''}
              onChange={(e) => onSelectClassroom(e.target.value || null)}
              className="bg-slate-950 text-white text-xs font-bold px-2.5 py-1 rounded-lg border border-slate-700 focus:outline-none focus:border-indigo-500"
            >
              {classrooms.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name} ({c.joinCode})
                </option>
              ))}
            </select>
          ) : (
            <span className="text-xs text-slate-400 font-medium">Solo Mode</span>
          )}

          <button
            onClick={() => setShowJoinModal(true)}
            className="text-[11px] font-bold text-indigo-300 hover:text-white bg-indigo-600/20 hover:bg-indigo-600/40 border border-indigo-500/30 px-2.5 py-1 rounded-lg transition"
          >
            + Join Class
          </button>
        </div>

        {/* Center: Pair Programming Pill */}
        <div className="flex items-center gap-2 flex-wrap">
          {activeClassroom && pacing.pairModeEnabled && (
            <>
              {activePair ? (
                <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 rounded-xl">
                  <span className="text-xs font-black text-emerald-300">
                    👥 Paired: {activePair.memberIds.map((m) => m.fullName.split(' ')[0]).join(' + ')}
                  </span>
                  {currentDriverName && (
                    <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-200 px-2 py-0.5 rounded-md">
                      ⌨️ {currentDriverName.split(' ')[0]}
                    </span>
                  )}
                  <button
                    onClick={onSwapDriver}
                    className="text-[10px] font-bold text-slate-200 bg-slate-800 hover:bg-slate-700 px-2 py-0.5 rounded-md border border-white/10 transition"
                    title="Swap who is typing"
                  >
                    🔄 Swap
                  </button>
                  <button
                    onClick={onEndPair}
                    className="text-[10px] font-bold text-rose-300 hover:text-white bg-rose-500/10 hover:bg-rose-500/30 px-2 py-0.5 rounded-md border border-rose-500/20 transition"
                  >
                    End
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setShowPairModal(true)}
                  className="text-xs font-bold text-emerald-300 hover:text-white bg-emerald-500/10 hover:bg-emerald-500/25 border border-emerald-500/30 px-3 py-1 rounded-xl transition flex items-center gap-1.5"
                >
                  <span>👥</span>
                  <span>Pair Up (Shared PC)</span>
                </button>
              )}
            </>
          )}
        </div>

        {/* Right: Pacing + Sync Status */}
        <div className="flex items-center gap-2 flex-wrap">
          {activeClassroom && (pacing.maxUnlockedLevel !== null || pacing.minStarsToAdvance > 1) && (
            <div className="flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg">
              {pacing.maxUnlockedLevel !== null && <span>🔒 Cap: Lvl {pacing.maxUnlockedLevel}</span>}
              {pacing.maxUnlockedLevel !== null && pacing.minStarsToAdvance > 1 && <span>·</span>}
              {pacing.minStarsToAdvance > 1 && (
                <span>Min {'★'.repeat(pacing.minStarsToAdvance)}</span>
              )}
            </div>
          )}

          {!pacing.superHintsEnabled && activeClassroom && (
            <span className="text-[10px] font-black uppercase tracking-wider bg-rose-500/10 border border-rose-500/30 text-rose-300 px-2 py-1 rounded-lg">
              Quiz Mode (No Super Hints)
            </span>
          )}

          <button
            onClick={queuedSyncCount > 0 ? onManualSync : undefined}
            className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg border flex items-center gap-1.5 ${
              !isOnline
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                : queuedSyncCount > 0
                ? 'bg-indigo-500/15 border-indigo-500/30 text-indigo-300 cursor-pointer'
                : 'bg-slate-800/80 border-slate-700 text-slate-400'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                !isOnline ? 'bg-amber-400' : queuedSyncCount > 0 ? 'bg-indigo-400 animate-pulse' : 'bg-emerald-400'
              }`}
            />
            {!isOnline
              ? `Offline${queuedSyncCount > 0 ? ` · ${queuedSyncCount} queued` : ''}`
              : queuedSyncCount > 0
              ? `Sync ${queuedSyncCount} pending`
              : 'Synced'}
          </button>
        </div>
      </div>

      {/* Join Classroom Modal */}
      {showJoinModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[300] flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 w-full max-w-md shadow-2xl">
            <h3 className="text-xl font-black text-white mb-1">Join a Classroom</h3>
            <p className="text-xs text-slate-400 mb-4">
              Enter the class code your teacher wrote on the board (for example: <code className="text-indigo-300">FL-48K2</code>).
            </p>
            <form onSubmit={handleJoinSubmit} className="space-y-4">
              <input
                type="text"
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                placeholder="FL-XXXX"
                autoFocus
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white font-mono text-lg tracking-widest uppercase focus:outline-none focus:border-indigo-500"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowJoinModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isJoining || !joinCodeInput.trim()}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-black uppercase tracking-wider"
                >
                  {isJoining ? 'Joining...' : 'Join Class'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Pair Programming Modal */}
      {showPairModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[300] flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 w-full max-w-md shadow-2xl">
            <h3 className="text-xl font-black text-white mb-1">👥 Pair Programming Mode</h3>
            <p className="text-xs text-slate-400 mb-4">
              Sharing this computer? Pick up to <strong className="text-white">{maxPartners}</strong>{' '}
              classmate{maxPartners > 1 ? 's' : ''} sitting with you so everyone earns stars together.
            </p>

            {classmates.length === 0 ? (
              <div className="p-4 bg-slate-950/70 border border-slate-800 rounded-2xl text-xs text-slate-400 text-center">
                No other students are in this classroom yet. Ask your classmates to join with code{' '}
                <span className="text-indigo-400 font-mono font-bold">{activeClassroom?.joinCode}</span>.
              </div>
            ) : (
              <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                {classmates.map((mate) => {
                  const selected = selectedPartners.includes(mate._id);
                  const disabled = !selected && selectedPartners.length >= maxPartners;
                  return (
                    <button
                      key={mate._id}
                      type="button"
                      disabled={disabled}
                      onClick={() => togglePartner(mate._id)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-left transition ${
                        selected
                          ? 'bg-emerald-500/20 border-emerald-500 text-white'
                          : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-600'
                      } ${disabled ? 'opacity-40 cursor-not-allowed' : ''}`}
                    >
                      <div>
                        <div className="text-xs font-bold">{mate.fullName}</div>
                        {mate.grade && <div className="text-[10px] text-slate-500">{mate.grade}</div>}
                      </div>
                      <span className="text-xs font-black">
                        {selected ? '✓ Selected' : '+ Add'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex justify-end gap-2 mt-5">
              <button
                type="button"
                onClick={() => {
                  setShowPairModal(false);
                  setSelectedPartners([]);
                }}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isStartingPair || selectedPartners.length === 0}
                onClick={handleStartPairSubmit}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-black uppercase tracking-wider"
              >
                {isStartingPair ? 'Starting...' : `Start Pair (${selectedPartners.length + 1})`}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ClassroomHeaderBar;
