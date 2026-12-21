import React, { useState, useEffect, useRef } from 'react';
import { NANO_LEVELS, NanoLevel } from './nanoQuestData';
import toast from 'react-hot-toast';
import { useClassroomCourse } from '../../hooks/useClassroomCourse';
import { evaluateStars } from '../../utils/starRubric';
import ClassroomHeaderBar from '../Classroom/ClassroomHeaderBar';

interface NanoQuestProps {
  levelRange?: [number, number]; // Inclusive 1-based range e.g. [1, 10]
  partLabel?: string;
}

const NanoQuest: React.FC<NanoQuestProps> = ({ levelRange, partLabel }) => {
  const classroom = useClassroomCourse('nanoquest', NANO_LEVELS.length);
  const minIdx = levelRange ? Math.max(0, levelRange[0] - 1) : 0;
  const maxIdx = levelRange ? Math.min(NANO_LEVELS.length - 1, levelRange[1] - 1) : NANO_LEVELS.length - 1;
  const currentLevelStorageKey = `nano-quest-current-level-${classroom.userInfo.id}${levelRange ? `_${levelRange[0]}_${levelRange[1]}` : ''}`;

  const [currentLevelIdx, setCurrentLevelIdx] = useState<number>(() => {
    const saved = localStorage.getItem(currentLevelStorageKey);
    if (saved) {
      const parsed = parseInt(saved, 10);
      if (!isNaN(parsed) && parsed >= minIdx && parsed <= maxIdx) {
        return parsed;
      }
    }
    return minIdx;
  });

  const [showLevelModal, setShowLevelModal] = useState(false);
  const [code, setCode] = useState('');
  const [output, setOutput] = useState<{ success: boolean; message: string; starFeedback?: string } | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [botPos, setBotPos] = useState<[number, number]>([0, 0]);
  const [botDir, setBotDir] = useState<'up' | 'down' | 'left' | 'right'>('right');
  const [activeLine, setActiveLine] = useState<number | null>(null);
  const [stars, setStars] = useState(0);
  const [hoverPos, setHoverPos] = useState<[number, number] | null>(null);
  const [visitedTargets, setVisitedTargets] = useState<number[]>([]);
  const [localFailedAttempts, setLocalFailedAttempts] = useState(0);
  const [hintsUsedOnLevel, setHintsUsedOnLevel] = useState(0);
  const [showSuperHint, setShowSuperHint] = useState(false);
  const levelStartTimeRef = useRef<number>(Date.now());
  const [customIntels, setCustomIntels] = useState<Record<number, string>>(() => {
    const saved = localStorage.getItem('nano-quest-custom-intels');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return {};
  });
  const [isEditingIntel, setIsEditingIntel] = useState(false);
  const [intelInput, setIntelInput] = useState('');

  const saveCustomIntel = () => {
    const updated = { ...customIntels, [currentLevel.id]: intelInput };
    setCustomIntels(updated);
    localStorage.setItem('nano-quest-custom-intels', JSON.stringify(updated));
    setIsEditingIntel(false);
    toast.success('Hint saved for Level ' + currentLevel.id);
  };

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const stepTargetRef = useRef<number>(0);

  const currentLevel = NANO_LEVELS[currentLevelIdx];
  const currentProgress = classroom.progressByLevel[currentLevel.id];

  const isAdmin = classroom.userInfo.isStaff;

  useEffect(() => {
    localStorage.setItem(currentLevelStorageKey, currentLevelIdx.toString());
    resetLevel();
  }, [currentLevelIdx]);

  // If teacher lowers pacing cap below the currently open level, gently bring student back to cap
  useEffect(() => {
    if (
      !isAdmin &&
      classroom.pacing.maxUnlockedLevel !== null &&
      currentLevel.id > classroom.pacing.maxUnlockedLevel
    ) {
      const targetIdx = Math.max(0, Math.min(NANO_LEVELS.length - 1, classroom.pacing.maxUnlockedLevel - 1));
      setCurrentLevelIdx(targetIdx);
    }
  }, [classroom.pacing.maxUnlockedLevel, currentLevel.id, isAdmin]);

  const resetLevel = () => {
    setBotPos(currentLevel.startPos);
    setBotDir(currentLevel.startDir);
    setCode('');
    setOutput(null);
    setIsExecuting(false);
    setActiveLine(null);
    setStars(classroom.progressByLevel[currentLevel.id]?.bestStars || 0);
    setVisitedTargets([]);
    setShowSuperHint(false);
    setLocalFailedAttempts(0);
    setHintsUsedOnLevel(0);
    levelStartTimeRef.current = Date.now();
    stepTargetRef.current = 0;
  };

  // --- SENSORS ---
  const checkWallAhead = (pos: [number, number], dir: string) => {
    let nextPos = [...pos] as [number, number];
    if (dir === 'right') nextPos[0]++;
    else if (dir === 'left') nextPos[0]--;
    else if (dir === 'up') nextPos[1]--;
    else if (dir === 'down') nextPos[1]++;

    // Boundary check
    if (nextPos[0] < 0 || nextPos[0] >= currentLevel.gridSize[0] || nextPos[1] < 0 || nextPos[1] >= currentLevel.gridSize[1]) return true;
    // Obstacle check
    return currentLevel.obstacles.some(o => o[0] === nextPos[0] && o[1] === nextPos[1]);
  };

  const getBlockLines = (linesToExec: string[], startIndex: number) => {
    let blockLines: string[] = [];
    let skip = 0;
    let openBraces = 0;

    for (let j = startIndex; j < linesToExec.length; j++) {
      let l = linesToExec[j];
      if (j === startIndex) {
        const openIdx = l.indexOf('{');
        if (openIdx !== -1) {
          openBraces++;
          const afterOpen = l.slice(openIdx + 1);
          const closeIdx = afterOpen.indexOf('}');
          if (closeIdx !== -1) {
            const inner = afterOpen.slice(0, closeIdx).trim();
            if (inner) blockLines.push(inner);
            return { blockLines, skip: 0 };
          } else if (afterOpen.trim()) {
            blockLines.push(afterOpen.trim());
          }
        }
        continue;
      }

      const openCount = (l.match(/\{/g) || []).length;
      const closeCount = (l.match(/\}/g) || []).length;
      openBraces += openCount;

      if (closeCount > 0 && openBraces - closeCount <= 0) {
        const closeIdx = l.indexOf('}');
        const contentBeforeClose = l.slice(0, closeIdx).trim();
        if (contentBeforeClose && contentBeforeClose !== '{') {
          blockLines.push(contentBeforeClose);
        }
        skip = j - startIndex;
        break;
      } else {
        openBraces -= closeCount;
        if (l.trim()) {
          blockLines.push(l.trim());
        }
      }
    }
    return { blockLines, skip };
  };

  const runCode = async (isStepMode = false) => {
    if (isExecuting) return;
    setIsExecuting(true);

    if (isStepMode) {
      stepTargetRef.current += 1;
    } else {
      stepTargetRef.current = 0;
    }

    let currentPos = [...currentLevel.startPos] as [number, number];
    let currentDir = currentLevel.startDir;
    let localVisited: number[] = [];

    setBotPos([...currentPos]);
    setBotDir(currentDir);
    setVisitedTargets([]);
    setActiveLine(null);
    setOutput(null);

    const lines = code.split('\n');
    let halted = false;
    let haltError = '';
    let actionCounter = 0;
    let reachedStepLimit = false;

    const executeBlocks = async (linesToExec: string[], startAtLineOffset: number = 0): Promise<void> => {
      for (let i = 0; i < linesToExec.length; i++) {
        if (halted || reachedStepLimit) return;
        const globalLineIdx = startAtLineOffset + i;

        setActiveLine(globalLineIdx);
        let line = linesToExec[i].trim().toLowerCase();
        if (!line || line === '}') continue;

        if (line.startsWith('repeat ')) {
          const countMatch = line.match(/\d+/);
          const count = countMatch ? parseInt(countMatch[0]) : 0;
          const { blockLines, skip } = getBlockLines(linesToExec, i);

          for (let r = 0; r < count; r++) {
            await executeBlocks(blockLines, globalLineIdx + 1);
            if (halted || reachedStepLimit) return;
          }
          i += skip;
          continue;
        }

        if (line.startsWith('if ')) {
          const lower = line.toLowerCase();
          const isWall = lower.includes('wallahead');
          const isClear = lower.includes('isclear');
          const isObstacle = lower.includes('obstacle') || lower.includes('block');
          const isCoinAhead = lower.includes('coinahead') || lower.includes('beaconahead') || lower.includes('targetahead');
          const isCoin = lower.includes('coin') || lower.includes('beacon') || lower.includes('target');
          const isHome = lower.includes('home');

          let conditionMet = false;
          if (isWall || isObstacle) {
            conditionMet = checkWallAhead(currentPos, currentDir);
          } else if (isClear) {
            conditionMet = !checkWallAhead(currentPos, currentDir);
          } else if (isCoinAhead) {
            let nextPos = [...currentPos] as [number, number];
            if (currentDir === 'right') nextPos[0]++;
            else if (currentDir === 'left') nextPos[0]--;
            else if (currentDir === 'up') nextPos[1]--;
            else if (currentDir === 'down') nextPos[1]++;
            conditionMet = currentLevel.targetPos.some(t => t[0] === nextPos[0] && t[1] === nextPos[1]);
          } else if (isCoin) {
            conditionMet = currentLevel.targetPos.some(t => t[0] === currentPos[0] && t[1] === currentPos[1]);
          } else if (isHome) {
            conditionMet = (currentLevel.startPos[0] === currentPos[0] && currentLevel.startPos[1] === currentPos[1]);
          }

          const { blockLines, skip } = getBlockLines(linesToExec, i);
          if (conditionMet) {
            await executeBlocks(blockLines, globalLineIdx + 1);
          }
          i += skip;
          continue;
        }

        if (line.startsWith('move(')) {
          const steps = parseInt(line.match(/\d+/)?.[0] || '1');
          for (let s = 0; s < steps; s++) {
            if (currentDir === 'right') currentPos[0]++;
            else if (currentDir === 'left') currentPos[0]--;
            else if (currentDir === 'up') currentPos[1]--;
            else if (currentDir === 'down') currentPos[1]++;
            
            setBotPos([...currentPos]);

            if (currentLevel.obstacles.some(o => o[0] === currentPos[0] && o[1] === currentPos[1])) {
              haltError = "CRITICAL FAILURE: Collision detected!";
              setOutput({ success: false, message: haltError });
              halted = true;
              return;
            }
            if (currentPos[0] < 0 || currentPos[0] >= currentLevel.gridSize[0] || currentPos[1] < 0 || currentPos[1] >= currentLevel.gridSize[1]) {
              haltError = "CRITICAL FAILURE: Out of bounds!";
              setOutput({ success: false, message: haltError });
              halted = true;
              return;
            }

            currentLevel.targetPos.forEach((t, idx) => {
              if (t[0] === currentPos[0] && t[1] === currentPos[1] && !localVisited.includes(idx)) {
                localVisited.push(idx);
                setVisitedTargets([...localVisited]);
              }
            });

            actionCounter++;
            if (!isStepMode) {
              await new Promise(r => setTimeout(r, 300));
            } else if (actionCounter >= stepTargetRef.current) {
              reachedStepLimit = true;
              return;
            }
          }
        } else if (line.includes('turnleft')) {
          const dirs: any = { right: 'up', up: 'left', left: 'down', down: 'right' };
          currentDir = dirs[currentDir];
          setBotDir(currentDir);

          actionCounter++;
          if (!isStepMode) {
            await new Promise(r => setTimeout(r, 300));
          } else if (actionCounter >= stepTargetRef.current) {
            reachedStepLimit = true;
            return;
          }
        } else if (line.includes('turnright')) {
          const dirs: any = { right: 'down', down: 'left', left: 'up', up: 'right' };
          currentDir = dirs[currentDir];
          setBotDir(currentDir);

          actionCounter++;
          if (!isStepMode) {
            await new Promise(r => setTimeout(r, 300));
          } else if (actionCounter >= stepTargetRef.current) {
            reachedStepLimit = true;
            return;
          }
        }
      }
    };

    await executeBlocks(lines);

    const elapsedSec = Math.max(1, Math.round((Date.now() - levelStartTimeRef.current) / 1000));
    const isDone = !isStepMode || (!reachedStepLimit && actionCounter < stepTargetRef.current);

    if (halted && !isStepMode) {
      const evaluation = evaluateStars({
        passed: false,
        code,
        parStatements: currentLevel.maxLines,
        requiredConcept: currentLevel.concept,
      });
      setLocalFailedAttempts((n) => n + 1);
      await classroom.recordAttempt({
        levelNumber: currentLevel.id,
        levelTitle: currentLevel.title,
        concept: currentLevel.concept,
        passed: false,
        code,
        statementCount: evaluation.statementCount,
        parStatements: currentLevel.maxLines,
        requiresConcept: evaluation.requiresConcept,
        usedTargetConcept: evaluation.usedTargetConcept,
        hintsUsed: hintsUsedOnLevel,
        timeSpentSec: elapsedSec,
        error: haltError || 'Collision or out of bounds',
      });
      levelStartTimeRef.current = Date.now();
    } else if (!halted && (isDone || !isStepMode)) {
      const allCollected = localVisited.length === currentLevel.targetPos.length;
      if (allCollected) {
        const evaluation = evaluateStars({
          passed: true,
          code,
          parStatements: currentLevel.maxLines,
          requiredConcept: currentLevel.concept,
        });

        setStars(evaluation.stars);
        setOutput({
          success: true,
          message: 'MISSION_STABLE_UL',
          starFeedback: evaluation.feedbackMessage,
        });

        await classroom.recordAttempt({
          levelNumber: currentLevel.id,
          levelTitle: currentLevel.title,
          concept: currentLevel.concept,
          passed: true,
          code,
          statementCount: evaluation.statementCount,
          parStatements: currentLevel.maxLines,
          requiresConcept: evaluation.requiresConcept,
          usedTargetConcept: evaluation.usedTargetConcept,
          hintsUsed: hintsUsedOnLevel,
          timeSpentSec: elapsedSec,
        });
        levelStartTimeRef.current = Date.now();
      } else if (!isStepMode) {
        const errMsg = !allCollected ? 'Targets remaining.' : 'Must end on a station.';
        setOutput({ success: false, message: errMsg });
        setLocalFailedAttempts((n) => n + 1);
        const evaluation = evaluateStars({
          passed: false,
          code,
          parStatements: currentLevel.maxLines,
          requiredConcept: currentLevel.concept,
        });
        await classroom.recordAttempt({
          levelNumber: currentLevel.id,
          levelTitle: currentLevel.title,
          concept: currentLevel.concept,
          passed: false,
          code,
          statementCount: evaluation.statementCount,
          parStatements: currentLevel.maxLines,
          requiresConcept: evaluation.requiresConcept,
          usedTargetConcept: evaluation.usedTargetConcept,
          hintsUsed: hintsUsedOnLevel,
          timeSpentSec: elapsedSec,
          error: errMsg,
        });
        levelStartTimeRef.current = Date.now();
      }
    }
    setIsExecuting(false);
  };

  const insertToken = (cmd: string) => {
    const textarea = textareaRef.current;
    if (!textarea) {
      setCode(c => c + (c ? '\n' : '') + cmd);
      return;
    }
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const before = code.substring(0, start);
    const after = code.substring(end);

    const newText = before + cmd + after;
    setCode(newText);

    setTimeout(() => {
      if (textarea) {
        textarea.focus();
        let newCursor = start + cmd.length;
        if (cmd.includes('\n  \n')) {
          newCursor = start + cmd.indexOf('\n  \n') + 3;
        }
        textarea.setSelectionRange(newCursor, newCursor);
      }
    }, 0);
  };

  const getRotation = () => {
    if (botDir === 'right') return 'rotate-0';
    if (botDir === 'down') return 'rotate-90';
    if (botDir === 'left') return 'rotate-180';
    if (botDir === 'up') return '-rotate-90';
    return '';
  };

  const nextLevelNumber = currentLevelIdx + 2; // 1-based ID of next level
  const isLastInPart = currentLevelIdx >= maxIdx;
  const nextLevelLockReason =
    !isLastInPart
      ? classroom.getLevelLockReason(nextLevelNumber)
      : null;
  const partLevels = NANO_LEVELS.slice(minIdx, maxIdx + 1);

  return (
    <div className="flex flex-col w-full">
      <ClassroomHeaderBar
        classrooms={classroom.classrooms}
        activeClassroom={classroom.activeClassroom}
        onSelectClassroom={classroom.setActiveClassroomId}
        onJoinByCode={classroom.joinByCode}
        pacing={classroom.pacing}
        activePair={classroom.activePair}
        classmates={classroom.classmates}
        onStartPair={classroom.startPair}
        onSwapDriver={classroom.swapDriver}
        onEndPair={classroom.endPair}
        isOnline={classroom.isOnline}
        queuedSyncCount={classroom.queuedSyncCount}
        onManualSync={classroom.flushOfflineQueue}
      />

      <div className="flex flex-col lg:flex-row h-[750px] w-full bg-slate-950 rounded-3xl overflow-hidden border border-slate-800 shadow-2xl relative">
      
      {/* Level Selection Modal */}
      {showLevelModal && (
        <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-xl z-[200] flex flex-col p-8 overflow-hidden">
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-800">
            <div>
              <h3 className="text-2xl font-black text-white uppercase italic tracking-tighter">Mission Control — Select Level</h3>
              <p className="text-slate-400 text-xs mt-1">
                Pick up where you left off or replay completed missions.
                {classroom.pacing.maxUnlockedLevel !== null && (
                  <span className="ml-2 text-amber-400 font-bold">
                    • Teacher cap: Level {classroom.pacing.maxUnlockedLevel}
                  </span>
                )}
                {classroom.pacing.minStarsToAdvance > 1 && (
                  <span className="ml-2 text-indigo-400 font-bold">
                    • Min {'★'.repeat(classroom.pacing.minStarsToAdvance)} required to advance
                  </span>
                )}
              </p>
            </div>
            <button 
              onClick={() => setShowLevelModal(false)}
              className="px-4 py-2 bg-slate-800 text-slate-300 hover:text-white rounded-xl text-xs font-bold border border-white/10"
            >
              ✕ Close
            </button>
          </div>

          <div className="flex-1 overflow-y-auto pr-2 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {partLevels.map((level) => {
              const idx = level.id - 1;
              const lockReason = classroom.getLevelLockReason(level.id);
              const isUnlocked = lockReason === null;
              const isCurrent = idx === currentLevelIdx;
              const rec = classroom.progressByLevel[level.id];
              const earnedStars = rec?.bestStars || 0;
              const isStuck = rec?.status === 'stuck';

              return (
                <button
                  key={level.id}
                  disabled={!isUnlocked}
                  title={lockReason || `Level ${level.id}: ${level.title}`}
                  onClick={() => {
                    setCurrentLevelIdx(idx);
                    setShowLevelModal(false);
                  }}
                  className={`
                    p-3 rounded-2xl border text-left flex flex-col justify-between transition-all relative overflow-hidden h-24
                    ${isCurrent ? 'bg-indigo-600/30 border-indigo-500 shadow-lg shadow-indigo-500/20' : ''}
                    ${!isCurrent && isUnlocked ? 'bg-slate-900/80 border-slate-800 hover:border-indigo-500/50 hover:bg-slate-800/60' : ''}
                    ${!isUnlocked ? 'bg-slate-950/50 border-slate-900 opacity-40 cursor-not-allowed' : ''}
                    ${isStuck ? 'border-rose-500/50' : ''}
                  `}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-[10px] font-mono font-black text-slate-400">LVL {level.id}</span>
                    {isUnlocked ? (
                      <div className="flex space-x-0.5 text-[10px]">
                        {[1, 2, 3].map(s => (
                          <span key={s} className={earnedStars >= s ? 'text-amber-400' : 'text-slate-700'}>★</span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-slate-600 text-xs" title={lockReason || 'Locked'}>🔒</span>
                    )}
                  </div>
                  <div>
                    <h4 className="text-white text-xs font-bold truncate leading-tight mt-1">{level.title}</h4>
                    <span className="text-[9px] text-indigo-400 font-mono block mt-0.5 truncate">
                      {!isUnlocked && classroom.pacing.maxUnlockedLevel !== null && level.id > classroom.pacing.maxUnlockedLevel
                        ? 'Teacher Cap'
                        : level.concept}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Visual Stage */}
      <div className="flex-1 p-8 bg-slate-900/50 relative group overflow-hidden">
        <div className="absolute top-6 left-8 z-10 flex flex-col">
            <h2 className="text-2xl font-black text-white tracking-tighter uppercase italic leading-tight tracking-wider">{currentLevel.title}</h2>
            <div className="flex items-center space-x-2 mt-1 flex-wrap">
                {partLabel && (
                  <span className="px-2 py-0.5 bg-emerald-500/15 text-emerald-300 text-[10px] font-black rounded border border-emerald-500/30 uppercase">
                    {partLabel}
                  </span>
                )}
                <span className="px-2 py-0.5 bg-indigo-500/20 text-indigo-400 text-[10px] font-black rounded border border-indigo-500/30 uppercase">{currentLevel.concept}</span>
                
                {/* Level Navigation & Modal Trigger */}
                <div className="flex items-center space-x-1 bg-slate-950/60 px-2 py-0.5 rounded-lg border border-white/10">
                    <button 
                      onClick={() => setCurrentLevelIdx(prev => Math.max(minIdx, prev - 1))}
                      disabled={currentLevelIdx <= minIdx}
                      className="text-slate-400 hover:text-white disabled:opacity-30 text-xs font-bold px-1"
                    >
                      ◄
                    </button>
                    <button 
                      onClick={() => setShowLevelModal(true)}
                      className="text-slate-300 hover:text-indigo-400 text-[10px] font-black tracking-widest uppercase transition-colors"
                    >
                      LEVEL {currentLevel.id}/{maxIdx + 1} ▾
                    </button>
                    <button 
                      onClick={() => setCurrentLevelIdx(prev => Math.min(maxIdx, prev + 1))}
                      disabled={isLastInPart || nextLevelLockReason !== null}
                      title={nextLevelLockReason || 'Next Level'}
                      className="text-slate-400 hover:text-white disabled:opacity-30 text-xs font-bold px-1"
                    >
                      ►
                    </button>
                </div>
            </div>
        </div>

        <div className="absolute top-6 right-8 flex space-x-2 z-10 bg-slate-950/40 p-2 rounded-xl border border-white/5 backdrop-blur-md">
            {[1, 2, 3].map(s => (
                <div key={s} className={`text-2xl ${stars >= s ? 'text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.5)]' : 'text-slate-800'}`}>★</div>
            ))}
        </div>

        <div className="w-full h-full flex items-center justify-center relative my-auto p-2">
            <div 
                className={`grid bg-slate-950/50 p-1.5 rounded-xl border border-white/5 relative shadow-inner ${currentLevel.gridSize[0] > 15 ? 'gap-0.5' : 'gap-1'}`}
                style={{ 
                    display: 'grid',
                    gridTemplateColumns: `repeat(${currentLevel.gridSize[0]}, minmax(0, 1fr))`,
                    gridTemplateRows: `repeat(${currentLevel.gridSize[1]}, minmax(0, 1fr))`,
                    maxHeight: '82%',
                    maxWidth: '100%',
                    aspectRatio: `${currentLevel.gridSize[0]} / ${currentLevel.gridSize[1]}`,
                    width: 'auto',
                    height: 'auto'
                }}
            >
                {Array.from({ length: currentLevel.gridSize[0] * currentLevel.gridSize[1] }).map((_, i) => {
                    const x = i % currentLevel.gridSize[0];
                    const y = Math.floor(i / currentLevel.gridSize[0]);
                    const isTarget = currentLevel.targetPos.some(t => t[0] === x && t[1] === y);
                    const targetIdx = currentLevel.targetPos.findIndex(t => t[0] === x && t[1] === y);
                    const isObstacle = currentLevel.obstacles.some(o => o[0] === x && o[1] === y);

                    return (
                        <div 
                            key={i} 
                            onMouseEnter={() => setHoverPos([x, y])}
                            className={`
                                w-full h-full rounded flex items-center justify-center relative overflow-hidden
                                ${isObstacle ? 'bg-rose-500/20 shadow-inner' : 'bg-slate-800/20 hover:bg-white/5 cursor-crosshair'}
                            `}
                        >
                            {isTarget && !visitedTargets.includes(targetIdx) && (
                                <div className="w-full h-full p-0.5 flex items-center justify-center relative group">
                                    <svg viewBox="0 0 40 40" className="w-full h-full max-w-[36px] max-h-[36px] drop-shadow-[0_0_8px_rgba(34,211,238,0.4)]">
                                        <path d="M10 2 L30 2 L38 10 L38 30 L30 38 L10 38 L2 30 L2 10 Z" fill="#1e293b" stroke="#334155" strokeWidth="1" />
                                        <rect x="8" y="8" width="24" height="24" rx="2" fill="#334155" />
                                        <rect x="12" y="12" width="16" height="16" rx="1" fill="#475569" />
                                        <circle cx="20" cy="20" r="5" fill="#22d3ee" />
                                    </svg>
                                </div>
                            )}
                            {isTarget && visitedTargets.includes(targetIdx) && (
                                <div className="w-full h-full p-0.5 flex items-center justify-center opacity-30 brightness-50 grayscale">
                                    <svg viewBox="0 0 40 40" className="w-full h-full max-w-[36px] max-h-[36px]">
                                        <path d="M10 2 L30 2 L38 10 L38 30 L30 38 L10 38 L2 30 L2 10 Z" fill="#0f172a" stroke="#1e293b" strokeWidth="1" />
                                        <rect x="8" y="8" width="24" height="24" rx="2" fill="#1e293b" />
                                        <circle cx="20" cy="20" r="4" fill="#334155" />
                                    </svg>
                                </div>
                            )}
                            {isObstacle && (
                                <div className="w-full h-full relative p-0.5 flex items-center justify-center">
                                    <svg viewBox="0 0 40 40" className="w-full h-full max-w-[36px] max-h-[36px] opacity-80">
                                        <rect x="2" y="2" width="36" height="36" rx="4" fill="#450a0a" stroke="#991b1b" strokeWidth="1" />
                                        <path d="M10 10 L30 30 M30 10 L10 30" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" />
                                        <rect x="8" y="8" width="24" height="24" rx="2" fill="none" stroke="#ef4444" strokeWidth="1" opacity="0.3">
                                            <animate attributeName="opacity" values="0.1;0.5;0.1" dur="1s" repeatCount="indefinite" />
                                        </rect>
                                    </svg>
                                </div>
                            )}
                            {botPos[0] === x && botPos[1] === y && (
                                <div className={`w-full h-full p-0.5 flex items-center justify-center z-10 drop-shadow-[0_0_15px_rgba(99,102,241,0.5)] ${getRotation()}`}>
                                    <svg viewBox="0 0 40 40" className="w-full h-full max-w-[36px] max-h-[36px]">
                                        <rect x="2" y="6" width="36" height="8" rx="2" fill="#1e293b" />
                                        <rect x="2" y="26" width="36" height="8" rx="2" fill="#1e293b" />
                                        <rect x="8" y="10" width="24" height="20" rx="4" fill="#6366f1" />
                                        <rect x="10" y="12" width="20" height="16" rx="2" fill="#4f46e5" />
                                        <path d="M32 15 L36 20 L32 25 Z" fill="#22d3ee" />
                                        <circle cx="16" cy="24" r="2" fill="#22d3ee" />
                                    </svg>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
        {/* Bottom Intel Status Bar */}
        <div className="absolute bottom-4 left-6 right-6 p-2.5 bg-slate-950/90 rounded-xl border border-white/10 backdrop-blur-xl z-20 flex items-center justify-between pointer-events-auto">
            <div className="flex items-center space-x-3 truncate flex-1 mr-2">
                <span className="text-indigo-400 text-[10px] font-black uppercase tracking-widest bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20 shrink-0">INTEL</span>
                {isEditingIntel ? (
                  <div className="flex items-center gap-2 w-full">
                    <input
                      type="text"
                      value={intelInput}
                      onChange={(e) => setIntelInput(e.target.value)}
                      placeholder="Enter clue/hint for this level..."
                      className="bg-slate-900 text-slate-200 text-xs px-2.5 py-1 rounded border border-indigo-500/50 focus:outline-none w-full font-mono"
                      autoFocus
                    />
                    <button
                      onClick={saveCustomIntel}
                      className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold rounded tracking-wide shrink-0 transition"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => setIsEditingIntel(false)}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold rounded tracking-wide shrink-0 transition"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 truncate">
                    <p className="text-slate-300 text-[11px] font-medium truncate">
                      {showSuperHint
                        ? `SUPER HINT: Target par is ≤ ${currentLevel.maxLines} lines using ${currentLevel.concept}. ${customIntels[currentLevel.id] || currentLevel.description}`
                        : customIntels[currentLevel.id] || currentLevel.description}
                    </p>
                    {classroom.pacing.superHintsEnabled && !showSuperHint && (localFailedAttempts >= 2 || (currentProgress?.attempts || 0) >= 2) && (
                      <button
                        onClick={() => {
                          setShowSuperHint(true);
                          setHintsUsedOnLevel((h) => h + 1);
                        }}
                        className="text-[10px] text-amber-300 hover:text-white bg-amber-500/15 hover:bg-amber-500/30 border border-amber-500/40 px-2 py-0.5 rounded font-bold transition shrink-0"
                      >
                        💡 Super Hint
                      </button>
                    )}
                    {isAdmin && (
                      <button
                        onClick={() => {
                          setIntelInput(customIntels[currentLevel.id] || currentLevel.description || '');
                          setIsEditingIntel(true);
                        }}
                        className="text-[10px] text-indigo-400 hover:text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 px-1.5 py-0.5 rounded transition shrink-0 ml-1"
                        title="Edit Hint / Intel"
                      >
                        ✏️ Edit Hint
                      </button>
                    )}
                  </div>
                )}
            </div>
            {hoverPos && !isEditingIntel && (
                <div className="text-indigo-400 text-[10px] font-black font-mono bg-indigo-600/20 px-2 py-0.5 rounded border border-indigo-500/30 shrink-0 ml-2">
                    COORDS: {hoverPos[0]},{hoverPos[1]}
                </div>
            )}
        </div>
      </div>

      {/* Code Editor Side */}
      <div className="lg:w-[450px] bg-slate-910 border-l border-slate-800 flex flex-col relative overflow-hidden">
        
        {/* Success Overlay */}
        {output && output.success && (
            <div className="absolute inset-0 bg-slate-900/98 backdrop-blur-xl z-[100] flex flex-col items-center justify-center p-8 text-center">
                <div className="text-6xl mb-4">🏆</div>
                <h3 className="text-3xl font-black text-white mb-1 tracking-tighter">MISSION COMPLETE</h3>
                <p className="text-emerald-400 font-bold uppercase tracking-widest text-[10px] mb-4 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
                  {stars === 3 ? '100% Optimal Uplink' : stars === 2 ? '80% Concept Verified' : '30% Basic Clear'}
                </p>

                <div className="flex space-x-4 mb-4">
                    {[1, 2, 3].map(s => (
                        <div key={s} className={`text-4xl ${stars >= s ? 'text-amber-400 drop-shadow-[0_0_10px_rgba(251,191,36,0.5)]' : 'text-slate-800'}`}>★</div>
                    ))}
                </div>

                {output.starFeedback && (
                  <p className="text-slate-300 text-xs font-medium max-w-xs mb-6 leading-relaxed">
                    {output.starFeedback}
                  </p>
                )}

                {nextLevelLockReason && !isLastInPart && (
                  <div className="mb-5 px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-bold max-w-xs">
                    🔒 {nextLevelLockReason}
                  </div>
                )}

                <div className="space-y-3 w-full max-w-xs">
                    <button
                        disabled={!isLastInPart && nextLevelLockReason !== null}
                        onClick={() => {
                            if (!isLastInPart) setCurrentLevelIdx(v => v + 1);
                            else toast.success(partLabel ? `${partLabel} Completed!` : "Quest Campaign Completed!");
                        }}
                        className="w-full py-4 bg-indigo-600 disabled:opacity-40 disabled:cursor-not-allowed text-white font-black rounded-2xl hover:bg-indigo-500 shadow-xl shadow-indigo-600/30 uppercase tracking-widest text-xs"
                    >
                        {!isLastInPart
                          ? nextLevelLockReason
                            ? 'Next Mission Locked'
                            : 'Deploy Next Mission'
                          : partLabel
                          ? `✓ ${partLabel} Complete!`
                          : 'Return to Hub'}
                    </button>
                    <button
                        onClick={resetLevel}
                        className="w-full py-3 bg-slate-800/50 text-slate-400 font-bold rounded-xl hover:text-white text-xs border border-white/5"
                    >
                        {stars < 3 ? 'Try Again for ★★★' : 'Retake Simulation'}
                    </button>
                </div>
            </div>
        )}

        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-900/50">
            <div className="flex items-center space-x-2">
                <div className="w-2.5 h-2.5 rounded-full bg-rose-500/80"></div>
                <div className="w-2.5 h-2.5 rounded-full bg-amber-500/80"></div>
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/80"></div>
                <span className="ml-3 text-slate-500 font-mono text-[10px] font-black uppercase tracking-widest">Nano_Terminal_v5.0</span>
            </div>
            <button onClick={resetLevel} className="text-slate-500 hover:text-rose-400 transition-colors">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
            </button>
        </div>

        <div className="flex-1 flex flex-col relative overflow-hidden bg-slate-950/20">
            <div className="absolute left-0 top-0 bottom-0 w-10 bg-slate-950/40 border-r border-white/5 flex flex-col items-center pt-4 text-[9px] font-mono text-slate-700 select-none">
                {Array.from({ length: 30 }).map((_, i) => (
                    <div key={i} className={`h-6 flex items-center ${activeLine === i ? 'text-indigo-400 font-black' : ''}`}>{i + 1}</div>
                ))}
            </div>
            <textarea 
                ref={textareaRef}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="// Start coding fundamentals..."
                spellCheck={false}
                className="flex-1 bg-transparent text-indigo-100 font-mono text-[16px] p-4 pl-14 focus:outline-none resize-none placeholder-slate-800 leading-6 border-none"
            />

            {output && !output.success && (
                <div className="absolute bottom-4 left-14 right-4 p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl backdrop-blur-md">
                    <p className="text-rose-400 text-[10px] font-black mb-1 uppercase tracking-tighter">Status Error</p>
                    <p className="text-slate-300 text-[11px] font-medium leading-tight">{output.message}</p>
                </div>
            )}
        </div>

        {/* Action Tokens Extension */}
        <div className="p-4 bg-slate-900 border-t border-slate-800">
            <div className="flex flex-wrap gap-2">
                {[
                    { cmd: 'move(1)', type: 'action' },
                    { cmd: 'turnLeft()', type: 'action' },
                    { cmd: 'turnRight()', type: 'action' },
                    { cmd: 'repeat 2 {\n  \n}', type: 'loop' },
                    { cmd: 'if wallAhead() {\n  \n}', type: 'logic' },
                    { cmd: 'if obstacleAhead() {\n  \n}', type: 'logic' },
                    { cmd: 'if coin() {\n  \n}', type: 'logic' }
                ].map(token => (
                    <button 
                        key={token.cmd}
                        onClick={() => insertToken(token.cmd)}
                        className={`
                            px-2 py-1.5 border rounded-lg text-[13px] font-black active:bg-slate-700
                            ${token.type === 'action' ? 'bg-slate-800 border-white/5 text-slate-400 hover:text-white' : ''}
                            ${token.type === 'loop' ? 'bg-indigo-900/30 border-indigo-500/30 text-indigo-400 hover:bg-indigo-600/30' : ''}
                            ${token.type === 'logic' ? 'bg-emerald-900/30 border-emerald-500/30 text-emerald-400 hover:bg-emerald-600/30' : ''}
                        `}
                    >
                        {token.cmd.split(' ')[0].split('\n')[0]}
                    </button>
                ))}
                
                {/* Special Removal Tool */}
                <button 
                    onClick={() => setCode(c => {
                        const lines = c.trimEnd().split('\n');
                        lines.pop();
                        return lines.join('\n');
                    })}
                    className="px-2 py-1.5 bg-rose-900/40 border border-rose-500/30 text-rose-400 rounded-lg text-[9px] font-black hover:bg-rose-500 hover:text-white"
                >
                    REMOVE
                </button>
            </div>
        </div>

        <div className="p-6 bg-slate-900 border-t border-slate-800 flex space-x-3">
            <button 
                onClick={() => runCode()}
                disabled={isExecuting}
                className="flex-[2] py-4 bg-indigo-600 disabled:opacity-50 text-white font-black rounded-2xl hover:bg-indigo-500 shadow-xl shadow-indigo-600/20 uppercase tracking-widest text-[11px] border-b-4 border-indigo-800"
            >
                {isExecuting ? 'Executing Sequence...' : 'Run Sequence'}
            </button>
            <button 
                onClick={() => runCode(true)}
                disabled={isExecuting}
                className="flex-1 py-4 bg-slate-800 border border-slate-700 text-slate-300 font-bold rounded-2xl hover:bg-slate-700 uppercase tracking-widest text-[10px]"
            >
                Step
            </button>
        </div>
      </div>
    </div>
    </div>
  );
};

export default NanoQuest;
