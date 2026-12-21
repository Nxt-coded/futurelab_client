import React, { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { LEVELS, GRID_SIZE } from './constants';
import { TileType, Position, GridLevel, ConsoleLevel } from './types';
import GameGrid from './components/GameGrid';
import CodeEditor from './components/CodeEditor';
import { getMentorFeedback } from './services/geminiService';
import { soundService } from './services/SoundService';
import { useClassroomCourse } from '../../hooks/useClassroomCourse';
import { evaluateStars } from '../../utils/starRubric';
import ClassroomHeaderBar from '../Classroom/ClassroomHeaderBar';

interface PythonGameProps {
  levelRange?: [number, number];
  partLabel?: string;
}

const PythonGame: React.FC<PythonGameProps> = ({ levelRange, partLabel }) => {
  const classroom = useClassroomCourse('pyquest', LEVELS.length);
  const minIdx = levelRange ? Math.max(0, levelRange[0] - 1) : 0;
  const maxIdx = levelRange ? Math.min(LEVELS.length - 1, levelRange[1] - 1) : LEVELS.length - 1;
  const [currentLevelIdx, setCurrentLevelIdx] = useState(minIdx);
  const currentLevel = LEVELS[currentLevelIdx];
  const levelStartTimeRef = useRef<number>(Date.now());

  const [code, setCode] = useState(currentLevel.initialCode);
  const [playerPos, setPlayerPos] = useState<Position>({ x: 0, y: 0 }); // Default, updated in useEffect
  const [rotation, setRotation] = useState(90); // 0=Up, 90=Right, 180=Down, 270=Left
  const [isExecuting, setIsExecuting] = useState(false);
  const [feedback, setFeedback] = useState("Greetings, Cadet! I am Py-Bot. Ready to code? 🚀");
  const [isSuccess, setIsSuccess] = useState(false);
  const [isFailure, setIsFailure] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);
  
  // Pyodide State
  const [isPyodideLoaded, setIsPyodideLoaded] = useState(false);
  const [consoleOutput, setConsoleOutput] = useState<string[]>([]);
  const pyodideRef = useRef<any>(null);

  // Load Pyodide
  useEffect(() => {
    const loadPyodide = async () => {
      if (window.loadPyodide) {
        if (!pyodideRef.current) {
          try {
            pyodideRef.current = await window.loadPyodide({ indexURL: "/pyodide/" });
            setIsPyodideLoaded(true);
          } catch (err) {
            console.error("Pyodide loading failed", err);
          }
        }
        return;
      }
      const script = document.createElement('script');
      script.src = "/pyodide/pyodide.js";
      script.onload = async () => {
        try {
          pyodideRef.current = await window.loadPyodide({ indexURL: "/pyodide/" });
          setIsPyodideLoaded(true);
        } catch (err) {
          console.error("Pyodide loading failed", err);
        }
      };
      document.body.appendChild(script);
    };
    loadPyodide();
  }, []);

  useEffect(() => {
    const lvl = LEVELS[currentLevelIdx];
    setCode(lvl.initialCode);
    setIsSuccess(false);
    setIsFailure(false);
    setConsoleOutput([]);
    setFeedback(`Mission ${lvl.id}: ${lvl.title}. Systems online! 🛰️`);
    levelStartTimeRef.current = Date.now();
    
    if (lvl.type === 'GRID') {
      const gridLvl = lvl as GridLevel;
      setPlayerPos(gridLvl.startPos);
      setRotation(90);
    }
    
    soundService.playMusic('bgm_python');
    return () => soundService.stopMusic();
  }, [currentLevelIdx]);

  const updateMentor = async (userCode: string, error: string | null = null) => {
    setIsAiLoading(true);
    const msg = await getMentorFeedback(userCode, error, currentLevel.title, currentLevel.instruction);
    setFeedback(msg);
    setIsAiLoading(false);
  };

  const checkWallAhead = (pos: Position, rot: number): boolean => {
    if (currentLevel.type !== 'GRID') return false;
    const lvl = currentLevel as GridLevel;

    const rad = (rot * Math.PI) / 180;
    const dx = Math.round(Math.sin(rad));
    const dy = Math.round(-Math.cos(rad));
    const nx = pos.x + dx;
    const ny = pos.y + dy;
    if (nx < 0 || nx >= GRID_SIZE || ny < 0 || ny >= GRID_SIZE) return true;
    return lvl.grid[ny][nx] === TileType.WALL;
  };

  const logSuccess = async () => {
    const primaryConcept = currentLevel.concepts?.[0] || '';
    const evaluation = evaluateStars({
      passed: true,
      code,
      parStatements: 6,
      requiredConcept: primaryConcept,
    });
    const elapsedSec = Math.max(1, Math.round((Date.now() - levelStartTimeRef.current) / 1000));
    await classroom.recordAttempt({
      levelNumber: currentLevel.id,
      levelTitle: currentLevel.title,
      concept: primaryConcept,
      passed: true,
      code,
      statementCount: evaluation.statementCount,
      parStatements: 6,
      requiresConcept: evaluation.requiresConcept,
      usedTargetConcept: evaluation.usedTargetConcept,
      timeSpentSec: elapsedSec,
    });
    levelStartTimeRef.current = Date.now();
  };

  const logFailure = async (errorMessage: string) => {
    const primaryConcept = currentLevel.concepts?.[0] || '';
    const evaluation = evaluateStars({
      passed: false,
      code,
      parStatements: 6,
      requiredConcept: primaryConcept,
    });
    const elapsedSec = Math.max(1, Math.round((Date.now() - levelStartTimeRef.current) / 1000));
    await classroom.recordAttempt({
      levelNumber: currentLevel.id,
      levelTitle: currentLevel.title,
      concept: primaryConcept,
      passed: false,
      code,
      statementCount: evaluation.statementCount,
      parStatements: 6,
      requiresConcept: evaluation.requiresConcept,
      usedTargetConcept: evaluation.usedTargetConcept,
      timeSpentSec: elapsedSec,
      error: errorMessage,
    });
    levelStartTimeRef.current = Date.now();
  };

  const handleRunCode = async () => {
    setIsExecuting(true);
    setIsFailure(false);
    setIsSuccess(false);
    setConsoleOutput([]);

    try {
      if (currentLevel.type === 'CONSOLE') {
        // --- CONSOLE EXECUTION ---
        if (!pyodideRef.current) throw new Error("Python engine initializing... please wait. ⏳");
        
        const lvl = currentLevel as ConsoleLevel;
        let capturedOutput = "";

        // Redirect stdout
        pyodideRef.current.setStdout({
          batched: (text: string) => {
            capturedOutput += text + "\n";
            setConsoleOutput(prev => [...prev, text]);
          }
        });

        await pyodideRef.current.runPythonAsync(code);
        
        // Validation
        const trimmedOutput = capturedOutput.trim();
        let passed = false;

        if (lvl.expectedOutput && trimmedOutput === lvl.expectedOutput) {
            passed = true;
        } else if (lvl.validationRegex && lvl.validationRegex.test(code)) {
            // Regex validation checks source code usually, or output? 
            // The plan said regex for code.
            // Let's check both if needed, but for "Variables" we usually check code structure.
            passed = true;
        } else if (lvl.validationRegex && lvl.validationRegex.test(trimmedOutput)) {
            passed = true;
        }

        if (passed) {
             setIsSuccess(true);
             setFeedback("Mission Success! Comms established. 🛰️");
             soundService.play('win');
             await logSuccess();
        } else {
             throw new Error(`Output mismatch. Expected: "${lvl.expectedOutput || 'Pattern Match'}"`);
        }

      } else {
        // --- GRID EXECUTION (Robot) ---
        const lvl = currentLevel as GridLevel;
        let simPos = { ...lvl.startPos };
        let simRot = 90;
        setPlayerPos(simPos);
        setRotation(simRot);
    
        const executionQueue: (() => Promise<void>)[] = [];
        const context: Record<string, any> = {};
    
        const createCommand = (cmd: string) => {
          if (cmd === 'robot.move_forward()') {
            executionQueue.push(async () => {
              const rad = (simRot * Math.PI) / 180;
              const dx = Math.round(Math.sin(rad));
              const dy = Math.round(-Math.cos(rad));
              const nx = simPos.x + dx;
              const ny = simPos.y + dy;
    
              if (nx < 0 || nx >= GRID_SIZE || ny < 0 || ny >= GRID_SIZE) throw new Error("Robot hit the boundary of the galaxy! 🌌");
              if (lvl.grid[ny][nx] === TileType.WALL) throw new Error("Clang! Robot hit a space rock! 🪨");
              
              simPos = { x: nx, y: ny };
              setPlayerPos({ ...simPos });
            });
          } else if (cmd === 'robot.turn_right()') {
            executionQueue.push(async () => {
              simRot = (simRot + 90) % 360;
              setRotation(simRot);
            });
          } else if (cmd === 'robot.turn_left()') {
            executionQueue.push(async () => {
              simRot = (simRot - 90 + 360) % 360;
              setRotation(simRot);
            });
          }
        };
    
        const interpreter = (lines: string[]) => {
          for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line || line.startsWith('#')) continue;
    
            if (line.includes('=') && !line.startsWith('if')) {
              const [name, val] = line.split('=').map(s => s.trim());
              context[name] = parseInt(val) || val;
            } 
            else if (line.startsWith('for ') && line.endsWith(':')) {
              const rangeMatch = line.match(/range\((.*)\)/);
              if (rangeMatch) {
                const rangeVal = rangeMatch[1].trim();
                const iterations = context[rangeVal] !== undefined ? context[rangeVal] : parseInt(rangeVal);
                
                const block: string[] = [];
                let j = i + 1;
                while (j < lines.length && (lines[j].startsWith('  ') || lines[j].startsWith('\t') || lines[j].trim() === '')) {
                  if (lines[j].trim()) block.push(lines[j]);
                  j++;
                }
                
                for (let k = 0; k < iterations; k++) {
                  interpreter(block.map(b => b.substring(2))); 
                }
                i = j - 1;
              }
            }
            else if (line.startsWith('if ') && line.endsWith(':')) {
              const condition = line.replace('if ', '').replace(':', '').trim();
              const block: string[] = [];
              let j = i + 1;
              while (j < lines.length && (lines[j].startsWith('  ') || lines[j].startsWith('\t') || lines[j].trim() === '')) {
                if (lines[j].trim()) block.push(lines[j]);
                j++;
              }
    
              executionQueue.push(async () => {
                let isTrue = false;
                if (condition === 'robot.is_wall_ahead()') {
                  isTrue = checkWallAhead(simPos, simRot);
                }
    
                if (isTrue) {
                   for (const subLine of block) {
                     const trimmedSub = subLine.trim();
                     if (trimmedSub === 'robot.turn_right()') {
                       simRot = (simRot + 90) % 360;
                       setRotation(simRot);
                     } else if (trimmedSub === 'robot.turn_left()') {
                       simRot = (simRot - 90 + 360) % 360;
                       setRotation(simRot);
                     } else if (trimmedSub === 'robot.move_forward()') {
                        const rad = (simRot * Math.PI) / 180;
                        simPos = { x: simPos.x + Math.round(Math.sin(rad)), y: simPos.y + Math.round(-Math.cos(rad)) };
                        setPlayerPos({...simPos});
                        soundService.play('move');
                     }
                   }
                }
              });
              i = j - 1;
            }
            else {
              createCommand(line);
            }
          }
        };
    
        interpreter(code.split('\n'));
        
        for (const step of executionQueue) {
            await new Promise(r => setTimeout(r, 450));
            await step();
        }
    
        if (simPos.x === lvl.goalPos.x && simPos.y === lvl.goalPos.y) {
            setIsSuccess(true);
            setFeedback("Mission Success! Your code is stellar! 🏆");
            soundService.play('win');
            await logSuccess();
        } else {
            throw new Error("Target not reached. Recalculate and try again! 📡");
        }
      }

    } catch (err: any) {
      setIsFailure(true);
      setFeedback(err.message);
      logFailure(err.message);
      // For Console, we might want to suppress Mentor update on simple failed output to save tokens
      updateMentor(code, err.message);
    } finally {
      setIsExecuting(false);
    }
  };

  console.log("PythonGame Mounted, Current Level:", currentLevelIdx);
  if (!currentLevel) return <div className="text-white p-10">Error loading level logic.</div>;

  const isLastInPart = currentLevelIdx >= maxIdx;
  const nextLevelLockReason = !isLastInPart
    ? classroom.getLevelLockReason(currentLevel.id + 1)
    : null;

  return (
    <div className="min-h-screen w-full bg-slate-950 flex flex-col items-center rounded-3xl overflow-hidden py-8 pt-16 px-4">
      <div className="w-full max-w-6xl mb-4">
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
      </div>

      <header className="w-full max-w-6xl flex justify-between items-center mb-8">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20 rotate-12">
            <span className="text-2xl">🤖</span>
          </div>
          <div>
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-emerald-400">
              PyQuest
            </h1>
            {partLabel && (
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">
                {partLabel}
              </span>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="bg-slate-900 px-4 py-2 rounded-full border border-slate-800 text-sm font-medium flex gap-4">
            <span className="text-slate-500">LEVEL</span>
            <span className="text-indigo-400">{currentLevel.id} / {maxIdx + 1}</span>
          </div>
        </div>
      </header>

      <main className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-8">
        <section className="space-y-6">
          <div className="bg-slate-900/50 p-6 rounded-2xl border border-slate-800 shadow-xl">
            <h2 className="text-xl font-semibold mb-2 text-indigo-300 flex items-center gap-2">
              <span className="text-sm opacity-50">#0{currentLevel.id}</span> {currentLevel.title}
            </h2>
            <p className="text-slate-400 mb-4">{currentLevel.description}</p>
            <div className="bg-indigo-500/10 border border-indigo-500/20 p-4 rounded-xl flex gap-3">
               <span className="text-indigo-400">🎯</span>
               <p className="text-sm text-indigo-100 font-medium">{currentLevel.instruction}</p>
            </div>
          </div>

          {currentLevel.type === 'GRID' ? (
            <GameGrid 
              grid={(currentLevel as GridLevel).grid} 
              playerPos={playerPos} 
              goalPos={(currentLevel as GridLevel).goalPos} 
              rotation={rotation}
            />
          ) : (
            <div className="h-[400px] bg-slate-900 rounded-2xl border border-slate-800 p-6 font-mono text-sm relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 bg-slate-800 p-2 text-xs text-slate-400 font-bold uppercase tracking-widest text-center">
                    Mission Console
                </div>
                <div className="mt-8 space-y-2">
                    {consoleOutput.length === 0 && <div className="text-slate-600 italic">Waiting for signal...</div>}
                    {consoleOutput.map((line, i) => (
                        <div key={i} className="text-emerald-400">{line}</div>
                    ))}
                </div>
            </div>
          )}

          <div className="flex gap-4">
            <button
              onClick={handleRunCode}
              disabled={isExecuting || isSuccess || (currentLevel.type === 'CONSOLE' && !isPyodideLoaded)}
              className={`flex-1 py-4 rounded-xl font-bold text-lg transition-all active:scale-95 flex items-center justify-center gap-2 ${
                isExecuting 
                  ? 'bg-slate-800 text-slate-500' 
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-900 shadow-lg shadow-emerald-500/20'
              }`}
            >
              {isExecuting ? "EXECUTING..." : (currentLevel.type === 'CONSOLE' && !isPyodideLoaded) ? "LOADING ENGINE..." : "▶ RUN CODE"}
            </button>
            
            {isSuccess && (
              <button
                disabled={!isLastInPart && nextLevelLockReason !== null}
                title={nextLevelLockReason || 'Next Sector'}
                onClick={() => {
                  if (!isLastInPart) setCurrentLevelIdx(i => Math.min(i + 1, maxIdx));
                  else toast.success(partLabel ? `${partLabel} Complete!` : 'PyQuest Complete!');
                }}
                className="flex-1 py-4 bg-indigo-500 hover:bg-indigo-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-900 rounded-xl font-bold text-lg animate-pulse"
              >
                {isLastInPart ? '✓ PART COMPLETE' : nextLevelLockReason ? '🔒 LOCKED' : 'NEXT SECTOR →'}
              </button>
            )}
          </div>
        </section>

        <section className="flex flex-col gap-6">
          <div className="flex-1 min-h-[450px]">
            <CodeEditor code={code} onChange={setCode} isExecuting={isExecuting} />
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-inner relative">
            <div className="flex gap-4 items-start">
              <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center text-3xl animate-float border border-slate-700">
                🤖
              </div>
              <div className="flex-1">
                <p className={`text-slate-200 text-lg leading-relaxed ${isAiLoading ? 'opacity-30' : ''}`}>
                  {feedback}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                   {currentLevel.concepts.map(concept => (
                     <span key={concept} className="px-3 py-1 bg-indigo-500/10 text-indigo-400 text-[10px] uppercase font-bold rounded-full border border-indigo-500/20">
                       {concept}
                     </span>
                   ))}
                </div>
              </div>
            </div>
            {isAiLoading && (
               <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center rounded-2xl">
                 <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
               </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};

export default PythonGame;
