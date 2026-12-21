import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import * as Blockly from 'blockly';
import confetti from 'canvas-confetti';
import toast from 'react-hot-toast';
import { useClassroomCourse } from '../../hooks/useClassroomCourse';
import ClassroomHeaderBar from '../Classroom/ClassroomHeaderBar';
import {
  GARDEN_LEVELS,
  GardenAstNode,
  GardenLevel,
  TraceFrame,
  astToCode,
  executeGardenProgram,
} from './gardenQuest/gardenLevels';
import {
  LEARNING_CURVES,
  getCurveForLevel,
} from './gardenQuest/learningCurves';
import GardenCanvas, { HeroAvatar } from './gardenQuest/GardenCanvas';
import {
  playBumpSound,
  playChompSound,
  playSnapSound,
  playStepSound,
  playTurnSound,
  playWinFanfare,
} from './gardenQuest/gardenAudio';

// Crisp inline SVG Sunflower icon rendered inside the pink "repeat until" block!
const SUNFLOWER_BLOCK_ICON =
  "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 36 36'%3E%3Ccircle cx='18' cy='16' r='12' fill='%23facc15' stroke='%23ca8a04' stroke-width='1.5'/%3E%3Ccircle cx='18' cy='16' r='6.5' fill='%2378350f'/%3E%3Ccircle cx='16' cy='15' r='1.1' fill='%23fef08a'/%3E%3Ccircle cx='20' cy='15' r='1.1' fill='%23fef08a'/%3E%3Cpath d='M15.5 18 Q18 20.5 20.5 18' stroke='%23fef08a' stroke-width='1.2' fill='none' stroke-linecap='round'/%3E%3Cpath d='M18 28 L18 35' stroke='%2316a34a' stroke-width='3' stroke-linecap='round'/%3E%3C/svg%3E";

// Exact Code.org Classic Color Palette
const COLOR_WHEN_RUN = '#f5a623';
const COLOR_ACTION = '#00b0bd';
const COLOR_LOOP = '#ea4c89';
const COLOR_LOGIC = '#1d9bf0';

const GARDEN_BLOCKLY_THEME = Blockly.Theme.defineTheme('futurelab_garden_classic', {
  name: 'futurelab_garden_classic',
  base: Blockly.Themes.Classic,
  componentStyles: {
    workspaceBackgroundColour: '#ffffff',
    toolboxBackgroundColour: '#e5e7eb',
    flyoutBackgroundColour: '#e2e4e8',
    flyoutForegroundColour: '#334155',
    flyoutOpacity: 1,
    scrollbarColour: '#cbd5e1',
    scrollbarOpacity: 0.65,
    insertionMarkerColour: '#7665a0',
    insertionMarkerOpacity: 0.35,
  },
  fontStyle: {
    family: "'Fredoka', 'Baloo 2', 'Comic Sans MS', 'Chalkboard SE', sans-serif",
    weight: '600',
    size: 13,
  },
});

let blocksRegistered = false;
function registerGardenBlocks() {
  if (blocksRegistered) return;
  blocksRegistered = true;

  Blockly.Blocks['gq_when_run'] = {
    init: function () {
      this.appendDummyInput().appendField('when run');
      this.setNextStatement(true, null);
      this.setColour(COLOR_WHEN_RUN);
      this.setDeletable(false);
      this.setMovable(true);
      this.setTooltip('Snap your blocks underneath here to run them!');
    },
  };

  Blockly.Blocks['gq_move_forward'] = {
    init: function () {
      this.appendDummyInput().appendField('move forward');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(COLOR_ACTION);
      this.setTooltip('Step 1 tile forward on the dirt path.');
    },
  };

  Blockly.Blocks['gq_turn_left'] = {
    init: function () {
      this.appendDummyInput()
        .appendField('turn')
        .appendField(
          new Blockly.FieldDropdown([
            ['left ↺', 'LEFT'],
            ['right ↻', 'RIGHT'],
          ]),
          'DIR'
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(COLOR_ACTION);
      this.setTooltip('Turn 90 degrees left or right.');
    },
  };

  Blockly.Blocks['gq_turn_right'] = {
    init: function () {
      this.appendDummyInput()
        .appendField('turn')
        .appendField(
          new Blockly.FieldDropdown([
            ['right ↻', 'RIGHT'],
            ['left ↺', 'LEFT'],
          ]),
          'DIR'
        );
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(COLOR_ACTION);
      this.setTooltip('Turn 90 degrees right or left.');
    },
  };

  Blockly.Blocks['gq_repeat_times'] = {
    init: function () {
      this.appendDummyInput()
        .appendField('repeat')
        .appendField(
          new Blockly.FieldDropdown([
            ['2', '2'],
            ['3', '3'],
            ['4', '4'],
            ['5', '5'],
            ['6', '6'],
            ['7', '7'],
            ['8', '8'],
          ]),
          'TIMES'
        )
        .appendField('times');
      this.appendStatementInput('DO').appendField('do');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(COLOR_LOOP);
      this.setTooltip('Repeat the inner blocks a set number of times.');
    },
  };

  Blockly.Blocks['gq_repeat_until'] = {
    init: function () {
      this.appendDummyInput()
        .appendField('repeat until')
        .appendField(new Blockly.FieldImage(SUNFLOWER_BLOCK_ICON, 24, 24, 'Sunflower'));
      this.appendStatementInput('DO').appendField('do');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(COLOR_LOOP);
      this.setTooltip('Keep repeating until your hero reaches the Golden Sunflower!');
    },
  };

  Blockly.Blocks['gq_if_path'] = {
    init: function () {
      this.appendDummyInput()
        .appendField('if path')
        .appendField(
          new Blockly.FieldDropdown([
            ['ahead', 'FORWARD'],
            ['to the left', 'LEFT'],
            ['to the right', 'RIGHT'],
          ]),
          'DIR'
        );
      this.appendStatementInput('DO').appendField('do');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(COLOR_LOGIC);
      this.setTooltip('Check if there is a path in that direction.');
    },
  };

  Blockly.Blocks['gq_if_else_path'] = {
    init: function () {
      this.appendDummyInput()
        .appendField('if path')
        .appendField(
          new Blockly.FieldDropdown([
            ['ahead', 'FORWARD'],
            ['to the left', 'LEFT'],
            ['to the right', 'RIGHT'],
          ]),
          'DIR'
        );
      this.appendStatementInput('DO').appendField('do');
      this.appendStatementInput('ELSE').appendField('else');
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(COLOR_LOGIC);
      this.setTooltip('Do the first actions if there is a path, otherwise do the else actions.');
    },
  };
}

/**
 * Safely convert the Blockly block chain attached to `gq_when_run` into a typed AST.
 */
function extractAstFromWorkspace(workspace: Blockly.WorkspaceSvg): GardenAstNode[] {
  const topBlocks = workspace.getTopBlocks(true);
  const whenRun = topBlocks.find((b) => b.type === 'gq_when_run');
  if (!whenRun) return [];

  const parseChain = (startBlock: Blockly.Block | null): GardenAstNode[] => {
    const list: GardenAstNode[] = [];
    let cur = startBlock;
    while (cur) {
      if (!cur.isEnabled()) {
        cur = cur.getNextBlock();
        continue;
      }
      if (cur.type === 'gq_move_forward') {
        list.push({ blockId: cur.id, kind: 'move_forward' });
      } else if (cur.type === 'gq_turn_left' || cur.type === 'gq_turn_right') {
        const dir = cur.getFieldValue('DIR') === 'LEFT' ? 'LEFT' : 'RIGHT';
        list.push({ blockId: cur.id, kind: 'turn', dir });
      } else if (cur.type === 'gq_repeat_times') {
        const times = parseInt(String(cur.getFieldValue('TIMES') || '3'), 10);
        const doBranch = parseChain(cur.getInputTargetBlock('DO'));
        list.push({ blockId: cur.id, kind: 'repeat_times', times, doBranch });
      } else if (cur.type === 'gq_repeat_until') {
        const doBranch = parseChain(cur.getInputTargetBlock('DO'));
        list.push({ blockId: cur.id, kind: 'repeat_until', doBranch });
      } else if (cur.type === 'gq_if_path') {
        const sensorDir = (cur.getFieldValue('DIR') || 'FORWARD') as 'FORWARD' | 'LEFT' | 'RIGHT';
        const doBranch = parseChain(cur.getInputTargetBlock('DO'));
        list.push({ blockId: cur.id, kind: 'if_path', sensorDir, doBranch });
      } else if (cur.type === 'gq_if_else_path') {
        const sensorDir = (cur.getFieldValue('DIR') || 'FORWARD') as 'FORWARD' | 'LEFT' | 'RIGHT';
        const doBranch = parseChain(cur.getInputTargetBlock('DO'));
        const elseBranch = parseChain(cur.getInputTargetBlock('ELSE'));
        list.push({ blockId: cur.id, kind: 'if_else_path', sensorDir, doBranch, elseBranch });
      }
      cur = cur.getNextBlock();
    }
    return list;
  };

  return parseChain(whenRun.getNextBlock());
}

function buildToolboxConfig(level: GardenLevel) {
  return {
    kind: 'flyoutToolbox',
    contents: level.toolboxBlocks.map((type) => {
      if (type === 'gq_repeat_times') {
        const defaultTimes =
          level.id === 6 || level.id === 7
            ? '5'
            : level.id === 8
            ? '4'
            : '3';
        return {
          kind: 'block',
          type,
          fields: { TIMES: defaultTimes },
        };
      }
      return { kind: 'block', type };
    }),
  };
}

const GardenQuest: React.FC = () => {
  const classroom = useClassroomCourse('gardenquest', GARDEN_LEVELS.length);
  const [currentIdx, setCurrentIdx] = useState(0);
  const level = GARDEN_LEVELS[currentIdx];

  const [avatar, setAvatar] = useState<HeroAvatar>('sprout');
  const [soundOn, setSoundOn] = useState(true);
  const [fastMode, setFastMode] = useState(false);

  const [heroX, setHeroX] = useState(level.start.x);
  const [heroY, setHeroY] = useState(level.start.y);
  const [heroDir, setHeroDir] = useState(level.start.dir);
  const [statusAction, setStatusAction] = useState<TraceFrame['action']>('start');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [runState, setRunState] = useState<'idle' | 'running' | 'finished'>('idle');
  const [blocksUsed, setBlocksUsed] = useState(1);

  const [showCodeModal, setShowCodeModal] = useState(false);
  const [codeLang, setCodeLang] = useState<'js' | 'python'>('js');
  const [liveCodeAst, setLiveCodeAst] = useState<GardenAstNode[]>([]);
  const [showLevelPicker, setShowLevelPicker] = useState(false);
  const [learnModalCurveId, setLearnModalCurveId] = useState<number | null>(null);
  const [seenCurveIds, setSeenCurveIds] = useState<number[]>([]);
  const [hintTier, setHintTier] = useState<0 | 1 | 2 | 3>(0);
  const [victoryModal, setVictoryModal] = useState<{
    stars: 2 | 3;
    usedBlocks: number;
    feedback: string;
  } | null>(null);

  // Step-by-step debugger state
  const stepFramesRef = useRef<TraceFrame[]>([]);
  const stepCursorRef = useRef<number>(0);

  const blocklyContainerRef = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef<Blockly.WorkspaceSvg | null>(null);
  const animTimerRef = useRef<number | null>(null);
  const victoryDelayRef = useRef<number | null>(null);
  const levelStartRef = useRef<number>(Date.now());
  const soundRef = useRef(soundOn);
  soundRef.current = soundOn;

  const stopAnimation = useCallback(() => {
    if (animTimerRef.current !== null) {
      window.clearTimeout(animTimerRef.current);
      animTimerRef.current = null;
    }
    if (victoryDelayRef.current !== null) {
      window.clearTimeout(victoryDelayRef.current);
      victoryDelayRef.current = null;
    }
    workspaceRef.current?.highlightBlock(null);
  }, []);

  const resetBoard = useCallback(
    (targetLevel: GardenLevel = level) => {
      stopAnimation();
      setHeroX(targetLevel.start.x);
      setHeroY(targetLevel.start.y);
      setHeroDir(targetLevel.start.dir);
      setStatusAction('start');
      setFeedbackMsg(null);
      setRunState('idle');
      stepFramesRef.current = [];
      stepCursorRef.current = 0;
    },
    [level, stopAnimation]
  );

  const spawnWhenRunBlock = useCallback((ws: Blockly.WorkspaceSvg) => {
    ws.clear();
    const whenRun = ws.newBlock('gq_when_run');
    whenRun.initSvg();
    whenRun.render();
    whenRun.moveBy(32, 24);
    setBlocksUsed(1);
    setLiveCodeAst([]);
  }, []);

  // Initialize Blockly once
  useEffect(() => {
    if (!blocklyContainerRef.current) return;
    registerGardenBlocks();

    const ws = Blockly.inject(blocklyContainerRef.current, {
      toolbox: buildToolboxConfig(GARDEN_LEVELS[0]),
      theme: GARDEN_BLOCKLY_THEME,
      renderer: 'geras',
      trashcan: false,
      scrollbars: true,
      sounds: false,
      zoom: {
        controls: false,
        wheel: false,
        startScale: 0.96,
      },
      move: {
        scrollbars: true,
        drag: true,
        wheel: true,
      },
    });

    workspaceRef.current = ws;

    ws.addChangeListener((event: Blockly.Events.Abstract) => {
      if (event.type === Blockly.Events.BLOCK_MOVE) {
        const moveEv = event as Blockly.Events.BlockMove;
        if (moveEv.newParentId && soundRef.current) {
          playSnapSound();
        }
      }
      if (
        event.type === Blockly.Events.BLOCK_CREATE ||
        event.type === Blockly.Events.BLOCK_DELETE ||
        event.type === Blockly.Events.BLOCK_MOVE ||
        event.type === Blockly.Events.BLOCK_CHANGE
      ) {
        const all = ws.getAllBlocks(false);
        setBlocksUsed(all.length);
        setLiveCodeAst(extractAstFromWorkspace(ws));
      }
    });

    spawnWhenRunBlock(ws);

    const onResize = () => Blockly.svgResize(ws);
    window.addEventListener('resize', onResize);
    const resizeTimer = window.setTimeout(onResize, 120);

    // Re-measure Blockly text widths once Fredoka webfont finishes loading
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (workspaceRef.current) {
          workspaceRef.current.render();
          Blockly.svgResize(workspaceRef.current);
        }
      });
    }

    return () => {
      window.removeEventListener('resize', onResize);
      window.clearTimeout(resizeTimer);
      stopAnimation();
      ws.dispose();
      workspaceRef.current = null;
    };
  }, [spawnWhenRunBlock, stopAnimation]);

  // Switch level cleanly
  useEffect(() => {
    const ws = workspaceRef.current;
    if (ws) {
      ws.updateToolbox(buildToolboxConfig(level));
      spawnWhenRunBlock(ws);
      window.setTimeout(() => Blockly.svgResize(ws), 60);
    }
    resetBoard(level);
    setHintTier(0);
    setVictoryModal(null);
    levelStartRef.current = Date.now();
  }, [currentIdx, level, resetBoard, spawnWhenRunBlock]);

  const applyFrame = useCallback(
    (frame: TraceFrame, levelSnapshot: GardenLevel, finalUsedBlocks: number, isFinal: boolean, finalReason: string, finalMessage: string) => {
      setHeroX(frame.x);
      setHeroY(frame.y);
      setHeroDir(frame.dir);
      setStatusAction(frame.action);
      if (workspaceRef.current) {
        workspaceRef.current.highlightBlock(
          frame.blockId === 'when_run' ? null : frame.blockId
        );
      }

      if (soundRef.current) {
        if (frame.action === 'move') playStepSound();
        else if (frame.action === 'turn_left' || frame.action === 'turn_right') playTurnSound();
        else if (frame.action === 'bump') playBumpSound();
        else if (frame.action === 'chomp') playChompSound();
        else if (frame.action === 'win') playWinFanfare();
      }

      if (isFinal) {
        setRunState('finished');
        const elapsedSec = Math.max(1, Math.round((Date.now() - levelStartRef.current) / 1000));
        const codeStr = astToCode(
          workspaceRef.current ? extractAstFromWorkspace(workspaceRef.current) : [],
          'js'
        );

        if (finalReason === 'win' && frame.x === levelSnapshot.goal.x && frame.y === levelSnapshot.goal.y) {
          const stars: 2 | 3 = finalUsedBlocks <= levelSnapshot.maxBlocks ? 3 : 2;
          const fb =
            stars === 3
              ? `Perfect ${finalUsedBlocks} / ${levelSnapshot.maxBlocks} blocks! You earned ★★★!`
              : `Sunflower reached in ${finalUsedBlocks} blocks! Try using ${levelSnapshot.maxBlocks} blocks or fewer for ★★★.`;
          if (stars === 3) {
            confetti({ particleCount: 75, spread: 65, origin: { y: 0.6 } });
          }
          setFeedbackMsg(null);
          // Let the hero visibly finish stepping onto the Sunflower's box and celebrate before showing the modal!
          victoryDelayRef.current = window.setTimeout(() => {
            setVictoryModal({ stars, usedBlocks: finalUsedBlocks, feedback: fb });
          }, 850);
          classroom.recordAttempt({
            levelNumber: levelSnapshot.id,
            levelTitle: levelSnapshot.title,
            concept: levelSnapshot.concept,
            passed: true,
            code: codeStr,
            statementCount: finalUsedBlocks,
            parStatements: levelSnapshot.maxBlocks,
            twoStarMaxStatements: levelSnapshot.maxBlocks + 6,
            requiresConcept: false,
            usedTargetConcept: true,
            hintsUsed: hintTier,
            timeSpentSec: elapsedSec,
          });
          levelStartRef.current = Date.now();
        } else {
          setFeedbackMsg(finalMessage);
          classroom.recordAttempt({
            levelNumber: levelSnapshot.id,
            levelTitle: levelSnapshot.title,
            concept: levelSnapshot.concept,
            passed: false,
            code: codeStr,
            statementCount: finalUsedBlocks,
            parStatements: levelSnapshot.maxBlocks,
            requiresConcept: false,
            usedTargetConcept: true,
            hintsUsed: hintTier,
            timeSpentSec: elapsedSec,
            error: finalMessage,
          });
          levelStartRef.current = Date.now();
        }
      }
    },
    [classroom, hintTier]
  );

  const handleRunOrReset = () => {
    if (runState !== 'idle') {
      resetBoard();
      return;
    }

    const ws = workspaceRef.current;
    if (!ws) return;
    const ast = extractAstFromWorkspace(ws);
    const totalUsed = ws.getAllBlocks(false).length;
    const result = executeGardenProgram(level, ast);

    if (result.reason === 'empty') {
      setFeedbackMsg(result.message);
      toast(result.message, { icon: '🧩' });
      return;
    }

    setFeedbackMsg(null);
    setRunState('running');
    const frames = result.frames;
    const delayMs = fastMode ? 140 : 320;
    let idx = 1;

    const tick = () => {
      if (idx >= frames.length) return;
      const frame = frames[idx];
      const isFinal = idx === frames.length - 1;
      applyFrame(frame, level, totalUsed, isFinal, result.reason, result.message);
      idx++;
      if (!isFinal) {
        animTimerRef.current = window.setTimeout(tick, delayMs);
      }
    };

    animTimerRef.current = window.setTimeout(tick, 120);
  };

  const handleStep = () => {
    const ws = workspaceRef.current;
    if (!ws) return;

    if (runState === 'running') return;

    if (runState === 'finished') {
      resetBoard();
      return;
    }

    if (stepFramesRef.current.length === 0) {
      const ast = extractAstFromWorkspace(ws);
      const res = executeGardenProgram(level, ast);
      if (res.reason === 'empty') {
        setFeedbackMsg(res.message);
        toast(res.message, { icon: '🧩' });
        return;
      }
      stepFramesRef.current = res.frames;
      stepCursorRef.current = 1;
    }

    const frames = stepFramesRef.current;
    const idx = stepCursorRef.current;
    if (idx >= frames.length) {
      resetBoard();
      return;
    }

    const totalUsed = ws.getAllBlocks(false).length;
    const frame = frames[idx];
    const isFinal = idx === frames.length - 1;
    const finalReason =
      frame.action === 'win'
        ? 'win'
        : frame.action === 'chomp'
        ? 'chomp'
        : frame.action === 'bump'
        ? 'bump'
        : frame.action === 'loop_limit'
        ? 'loop_limit'
        : 'incomplete';
    applyFrame(
      frame,
      level,
      totalUsed,
      isFinal,
      finalReason,
      frame.message || 'Check your blocks and try again!'
    );
    stepCursorRef.current = idx + 1;
  };

  const handleClearWorkspace = () => {
    const ws = workspaceRef.current;
    if (!ws) return;
    resetBoard();
    spawnWhenRunBlock(ws);
    toast('Workspace cleared!', { icon: '🗑️' });
  };

  const generatedCode = useMemo(
    () => astToCode(liveCodeAst, codeLang),
    [liveCodeAst, codeLang]
  );

  const activeCurve = getCurveForLevel(level.id);
  const isCurveStart = level.id === activeCurve.levelStart;
  const isCurveEnd = level.id === activeCurve.levelEnd;
  const hasSeenActiveCurve = seenCurveIds.includes(activeCurve.id);
  const modalCurve =
    learnModalCurveId !== null
      ? LEARNING_CURVES.find((c) => c.id === learnModalCurveId) || activeCurve
      : null;

  const openLearnModal = (curveId: number) => {
    setLearnModalCurveId(curveId);
    setSeenCurveIds((prev) => (prev.includes(curveId) ? prev : [...prev, curveId]));
  };

  const isLast = currentIdx >= GARDEN_LEVELS.length - 1;
  const nextLock = !isLast ? classroom.getLevelLockReason(level.id + 1) : null;
  const maxHintTier: 2 | 3 = classroom.pacing.superHintsEnabled ? 3 : 2;
  const solvedCount = GARDEN_LEVELS.filter(
    (l) => (classroom.progressByLevel[l.id]?.bestStars || 0) > 0
  ).length;
  const overBudget = blocksUsed > level.maxBlocks;

  return (
    <div className="flex flex-col w-full max-w-[1340px] mx-auto">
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

      {/* Main Studio Shell — Playful Rounded Kids Font */}
      <div className="font-kids bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl relative">
        {/* Clean Top Progress Strip */}
        <div className="px-5 py-3 bg-slate-950/85 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🌻</span>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base font-black text-white leading-tight">
                  Sunflower Maze
                </h1>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#7665a0]/25 border border-[#7665a0]/50 text-purple-200">
                  {activeCurve.icon} {activeCurve.shortTitle}
                </span>
                <button
                  type="button"
                  onClick={() => openLearnModal(activeCurve.id)}
                  className="px-2.5 py-0.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold shadow-sm transition flex items-center gap-1"
                  title={`Open lesson guide for ${activeCurve.title}`}
                >
                  <span>📖</span>
                  <span>Learn</span>
                  {isCurveStart && !hasSeenActiveCurve && (
                    <span className="w-2 h-2 rounded-full bg-amber-300 animate-ping ml-0.5" />
                  )}
                </button>
                <span className="text-xs font-bold text-emerald-400">
                  {solvedCount}/{GARDEN_LEVELS.length} Cleared
                </span>
              </div>
            </div>
          </div>

          {/* Right controls: Level Picker + Hero Switcher + Speed + Sound */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Hero Avatar Switcher */}
            <div className="flex items-center bg-slate-900 rounded-xl border border-slate-800 p-0.5" title="Choose your garden hero">
              {(
                [
                  { id: 'sprout' as HeroAvatar, icon: '🤖', label: 'Sprout Bot' },
                  { id: 'bee' as HeroAvatar, icon: '🐝', label: 'Buzz Bee' },
                  { id: 'fox' as HeroAvatar, icon: '🦊', label: 'Fern Fox' },
                ]
              ).map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setAvatar(h.id)}
                  title={h.label}
                  className={`px-2 py-1 rounded-lg text-xs transition ${
                    avatar === h.id ? 'bg-slate-700 shadow-sm' : 'opacity-55 hover:opacity-100'
                  }`}
                >
                  {h.icon}
                </button>
              ))}
            </div>

            {/* Speed Toggle */}
            <button
              type="button"
              onClick={() => setFastMode((f) => !f)}
              className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold transition ${
                fastMode
                  ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
              }`}
              title="Toggle walking speed"
            >
              {fastMode ? '⚡ 2× Fast' : '🐢 1× Normal'}
            </button>

            {/* Sound Toggle */}
            <button
              type="button"
              onClick={() => setSoundOn((s) => !s)}
              className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-slate-300 hover:text-white transition"
              title="Toggle sound effects"
            >
              {soundOn ? '🔊' : '🔇'}
            </button>

            {/* Level Selector */}
            <div className="flex items-center bg-slate-900 rounded-xl border border-slate-800 p-0.5">
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                disabled={currentIdx === 0}
                className="px-2 py-1 text-xs font-bold text-slate-400 hover:text-white disabled:opacity-30"
              >
                ◄
              </button>
              <button
                type="button"
                onClick={() => setShowLevelPicker(true)}
                className="px-2.5 py-1 text-xs font-bold text-white hover:text-purple-300"
              >
                Level {level.id}/{GARDEN_LEVELS.length} ▾
              </button>
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => Math.min(GARDEN_LEVELS.length - 1, i + 1))}
                disabled={isLast || nextLock !== null}
                className="px-2 py-1 text-xs font-bold text-slate-400 hover:text-white disabled:opacity-30"
              >
                ►
              </button>
            </div>
          </div>
        </div>

        {/* ── EXACT CODE.ORG 3-PANEL STUDIO BODY ─────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 bg-[#f3f4f6] text-slate-900">
          {/* LEFT PANEL: Illustrated Garden Canvas + Orange Run Button + Mission Tip */}
          <div className="lg:col-span-5 p-4 flex flex-col gap-3 bg-[#f8fafc] border-b lg:border-b-0 lg:border-r border-slate-300">
            {/* Garden Canvas + Zero-Shift Floating Feedback Notification */}
            <div className="w-full max-w-[460px] mx-auto relative">
              <GardenCanvas
                map={level.map}
                heroX={heroX}
                heroY={heroY}
                heroDir={heroDir}
                goalX={level.goal.x}
                goalY={level.goal.y}
                avatar={avatar}
                statusAction={statusAction}
              />

              {/* Floating Overlay Banner — ZERO layout shift / screen jump! */}
              {feedbackMsg && (
                <div className="absolute bottom-2.5 left-2.5 right-2.5 z-30 px-3.5 py-2.5 rounded-xl bg-slate-950/95 border-2 border-amber-400 text-amber-50 text-sm font-semibold shadow-xl flex items-center justify-between gap-2.5">
                  <span className="leading-snug">💡 {feedbackMsg}</span>
                  <button
                    type="button"
                    onClick={() => resetBoard()}
                    className="px-3 py-1.5 rounded-lg bg-[#ffa400] hover:bg-[#f59e0b] text-slate-950 font-extrabold text-xs shrink-0 shadow"
                  >
                    Try Again
                  </button>
                </div>
              )}
            </div>

            {/* Iconic Orange Run / Reset + Step Row */}
            <div className="w-full max-w-[460px] mx-auto flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRunOrReset}
                  className={`px-6 py-2.5 rounded-lg font-extrabold text-sm text-white shadow-[0_3px_0_rgba(0,0,0,0.2)] active:translate-y-[1px] transition flex items-center gap-2 ${
                    runState === 'idle'
                      ? 'bg-[#ffa400] hover:bg-[#f59e0b]'
                      : 'bg-[#0284c7] hover:bg-[#0369a1]'
                  }`}
                >
                  <span>{runState === 'idle' ? '▶' : '↺'}</span>
                  <span>{runState === 'idle' ? 'Run' : 'Reset'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleStep}
                  disabled={runState === 'running'}
                  className="px-4 py-2.5 rounded-lg bg-[#e2e8f0] hover:bg-[#cbd5e1] disabled:opacity-40 text-slate-800 font-bold text-xs border border-slate-300 transition flex items-center gap-1.5"
                  title="Run one block at a time to debug"
                >
                  <span>⏭</span>
                  <span>Step</span>
                </button>
              </div>

              {/* Best stars for current level */}
              <div className="flex items-center gap-0.5 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200">
                {[1, 2, 3].map((s) => (
                  <span
                    key={s}
                    className={`text-base leading-none ${
                      (classroom.progressByLevel[level.id]?.bestStars || 0) >= s
                        ? 'text-amber-400'
                        : 'text-slate-300'
                    }`}
                  >
                    ★
                  </span>
                ))}
              </div>
            </div>

            {/* Start-of-Learning-Curve Kickoff Banner (Levels 1, 6, 11, 16, 21, 26) */}
            {isCurveStart && (
              <div className="w-full max-w-[460px] mx-auto bg-gradient-to-r from-[#7665a0] to-indigo-600 text-white rounded-xl px-3.5 py-2.5 shadow-sm flex items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
                    ✨ New Learning Curve · Levels {activeCurve.levelStart}–{activeCurve.levelEnd}
                  </div>
                  <div className="text-xs font-bold truncate">
                    {activeCurve.icon} {activeCurve.title}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openLearnModal(activeCurve.id)}
                  className="px-3 py-1.5 rounded-lg bg-[#ffa400] hover:bg-[#f59e0b] text-slate-950 font-extrabold text-xs shrink-0 shadow transition flex items-center gap-1"
                >
                  <span>📖</span>
                  <span>Learn</span>
                </button>
              </div>
            )}

            {/* Clean Mission Instruction Card + Inline Hint */}
            <div className="w-full max-w-[460px] mx-auto bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7665a0]">
                      Level {level.id}: {level.title}
                    </span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-100 text-purple-800">
                      {level.concept}
                    </span>
                  </div>
                  <p className="text-[11px] font-semibold text-emerald-700 mt-0.5">
                    ✨ Teaches: {level.specialLesson}
                  </p>
                  <p className="text-xs text-slate-700 mt-1 leading-relaxed font-medium">
                    {level.instruction}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={hintTier >= maxHintTier}
                  onClick={() => setHintTier((t) => Math.min(maxHintTier, t + 1) as 0 | 1 | 2 | 3)}
                  className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-800 text-[11px] font-bold shrink-0 disabled:opacity-40 transition"
                >
                  💡 {hintTier === 0 ? 'Hint' : `Hint ${hintTier}/${maxHintTier}`}
                </button>
              </div>

              {hintTier > 0 && (
                <div className="mt-2.5 pt-2.5 border-t border-amber-200 text-xs text-amber-900 bg-amber-50/70 -mx-3.5 -mb-3.5 px-3.5 py-2.5 rounded-b-xl">
                  <strong className="text-amber-700">Tip {hintTier}:</strong> {level.hints[hintTier - 1]}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT PANEL: Purple Header Bar + Blockly Flyout & White Workspace */}
          <div className="lg:col-span-7 flex flex-col min-h-[540px] relative">
            {/* Exact Code.org Purple Header Bar */}
            <div className="bg-[#7665a0] text-white flex items-stretch text-xs sm:text-sm font-bold select-none">
              <div className="w-[180px] sm:w-[205px] px-4 py-2.5 text-center border-r border-white/20 shrink-0 flex items-center justify-center">
                Blocks
              </div>
              <div className="flex-1 px-4 py-2.5 text-center flex items-center justify-center gap-2">
                <span>Assemble your blocks here:</span>
                <span
                  className={`px-2 py-0.5 rounded font-extrabold ${
                    overBudget
                      ? 'bg-amber-400 text-amber-950'
                      : 'bg-white/15 text-white'
                  }`}
                >
                  {blocksUsed} / {level.maxBlocks}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowCodeModal(true)}
                className="px-4 sm:px-5 py-2.5 border-l border-white/20 hover:bg-white/15 transition flex items-center gap-1.5 shrink-0 font-bold"
              >
                <span className="font-mono text-xs opacity-90">&lt;/&gt;</span>
                <span>Show Code</span>
              </button>
            </div>

            {/* Blockly Workspace + Circular Purple Trash Button */}
            <div className="flex-1 relative bg-white min-h-[490px]">
              <div ref={blocklyContainerRef} className="absolute inset-0 w-full h-full" />

              {/* Iconic Circular Purple Trash Can Button in Top-Right (matches screenshot!) */}
              <button
                type="button"
                onClick={handleClearWorkspace}
                title="Clear workspace blocks"
                className="absolute top-3.5 right-4 z-20 w-12 h-12 rounded-full bg-[#6b5b95] hover:bg-[#584880] text-[#fef08a] shadow-lg border-2 border-white/60 flex items-center justify-center transition transform hover:scale-105 active:scale-95"
              >
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M9 3v1H4v2h1v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V6h1V4h-5V3H9zm0 5h2v9H9V8zm4 0h2v9h-2V8z" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* ── SHOW CODE MODAL (JS + Python bridge) ──────────────────────────── */}
        {showCodeModal && (
          <div
            className="absolute inset-0 z-[150] bg-slate-950/90 flex items-center justify-center p-4"
            onClick={() => setShowCodeModal(false)}
          >
            <div
              className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-3.5 bg-[#7665a0] text-white flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-sm">
                  <span className="font-mono">&lt;/&gt;</span>
                  <span>Your Blocks as Real Code</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCodeModal(false)}
                  className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-bold"
                >
                  ✕ Close
                </button>
              </div>
              <div className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-400">
                    Every block you snap builds real code underneath!
                  </p>
                  <div className="flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-800">
                    <button
                      type="button"
                      onClick={() => setCodeLang('js')}
                      className={`px-3 py-1 rounded-md text-xs font-bold transition ${
                        codeLang === 'js'
                          ? 'bg-[#ffa400] text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      JavaScript
                    </button>
                    <button
                      type="button"
                      onClick={() => setCodeLang('python')}
                      className={`px-3 py-1 rounded-md text-xs font-bold transition ${
                        codeLang === 'python'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Python
                    </button>
                  </div>
                </div>
                <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 font-mono text-sm text-emerald-300 overflow-x-auto leading-6">
                  {generatedCode}
                </pre>
              </div>
            </div>
          </div>
        )}

        {/* ── LEARNING CURVE LESSON MODAL (Objectives + Expected Outcomes) ──── */}
        {modalCurve && (
          <div
            className="absolute inset-0 z-[220] bg-slate-950/95 flex items-center justify-center p-4 overflow-y-auto"
            onClick={() => setLearnModalCurveId(null)}
          >
            <div
              className="bg-slate-900 border border-slate-700 rounded-3xl w-full max-w-3xl max-h-full flex flex-col shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="px-6 py-4 bg-gradient-to-r from-[#7665a0] to-indigo-700 text-white flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{modalCurve.icon}</span>
                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-200">
                      Learning Curve {modalCurve.id} of {LEARNING_CURVES.length} · Levels {modalCurve.levelStart}–{modalCurve.levelEnd}
                    </div>
                    <h3 className="text-xl font-black leading-tight">{modalCurve.title}</h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setLearnModalCurveId(null)}
                  className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold shrink-0"
                >
                  ✕ Close
                </button>
              </div>

              {/* Curve Switcher Pills */}
              <div className="px-6 py-2.5 bg-slate-950/80 border-b border-slate-800 flex items-center gap-1.5 overflow-x-auto">
                {LEARNING_CURVES.map((c) => {
                  const curveCleared = GARDEN_LEVELS.filter(
                    (l) =>
                      l.curveId === c.id &&
                      (classroom.progressByLevel[l.id]?.bestStars || 0) > 0
                  ).length;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setLearnModalCurveId(c.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition flex items-center gap-1.5 border ${
                        c.id === modalCurve.id
                          ? 'bg-[#7665a0] border-purple-400 text-white'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <span>{c.icon}</span>
                      <span>C{c.id}</span>
                      <span className="text-[10px] opacity-80">({curveCleared}/5)</span>
                    </button>
                  );
                })}
              </div>

              {/* Lesson Body */}
              <div className="p-6 overflow-y-auto space-y-5 text-slate-100">
                {/* 1. Big Idea & Fun Analogy */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  <div className="md:col-span-7 bg-slate-950/70 border border-slate-800 rounded-2xl p-4 space-y-2.5">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-purple-300">
                      💡 What You Are Learning
                    </div>
                    <p className="text-sm text-slate-200 leading-relaxed">
                      {modalCurve.explanation}
                    </p>
                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/30 text-xs text-amber-100 leading-relaxed">
                      <strong className="text-amber-300">🌟 Real-Life Example: </strong>
                      {modalCurve.kidAnalogy}
                    </div>
                  </div>

                  {/* 2. Mini Visual Block + Real Code Preview */}
                  <div className="md:col-span-5 bg-slate-950/70 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between gap-3">
                    <div>
                      <div className="text-xs font-extrabold uppercase tracking-wider text-sky-300 mb-2">
                        🧩 Featured Blocks
                      </div>
                      <div className="space-y-1.5">
                        {modalCurve.blockPreview.map((blk, i) => (
                          <div
                            key={i}
                            style={{
                              backgroundColor: blk.color,
                              marginLeft: `${(blk.indent || 0) * 16}px`,
                            }}
                            className="px-3 py-1.5 rounded-lg text-white text-xs font-bold shadow-sm inline-block block w-fit"
                          >
                            {blk.label}
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                        Real Code Underneath:
                      </div>
                      <pre className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 font-mono text-[11px] text-emerald-300 overflow-x-auto leading-5">
                        {modalCurve.realCodeSample}
                      </pre>
                    </div>
                  </div>
                </div>

                {/* 3. Objectives + Expected Learning Outcomes */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Learning Objectives */}
                  <div className="bg-indigo-500/10 border border-indigo-400/30 rounded-2xl p-4">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-indigo-300 mb-2.5 flex items-center gap-1.5">
                      <span>🎯</span>
                      <span>Learning Objectives (Levels {modalCurve.levelStart}–{modalCurve.levelEnd})</span>
                    </div>
                    <ul className="space-y-2">
                      {modalCurve.objectives.map((obj, idx) => (
                        <li key={idx} className="text-xs text-slate-200 flex items-start gap-2 leading-relaxed">
                          <span className="w-5 h-5 rounded-full bg-indigo-500/25 text-indigo-200 font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                            {idx + 1}
                          </span>
                          <span>{obj}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Expected Learning Outcomes */}
                  <div className="bg-emerald-500/10 border border-emerald-400/30 rounded-2xl p-4">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-300 mb-2.5 flex items-center gap-1.5">
                      <span>🏆</span>
                      <span>Expected Learning Outcomes</span>
                    </div>
                    <p className="text-[11px] text-emerald-200/80 mb-2">
                      Once all 5 levels in this curve are completed, your child will be able to:
                    </p>
                    <ul className="space-y-2">
                      {modalCurve.expectedOutcomes.map((out, idx) => (
                        <li key={idx} className="text-xs text-emerald-100 flex items-start gap-2 leading-relaxed">
                          <span className="text-emerald-400 font-bold shrink-0 mt-0.5">✓</span>
                          <span>{out}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Footer CTA */}
              <div className="px-6 py-4 bg-slate-950/90 border-t border-slate-800 flex items-center justify-between gap-3 flex-wrap">
                <div className="text-xs text-slate-400">
                  Curve Progress:{' '}
                  <strong className="text-emerald-400">
                    {
                      GARDEN_LEVELS.filter(
                        (l) =>
                          l.curveId === modalCurve.id &&
                          (classroom.progressByLevel[l.id]?.bestStars || 0) > 0
                      ).length
                    }{' '}
                    / 5 levels mastered
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    // If viewing a different unlocked curve's lesson, jump straight to its start if unlocked
                    if (modalCurve.id !== activeCurve.id) {
                      const lock = classroom.getLevelLockReason(modalCurve.levelStart);
                      if (lock === null) {
                        setCurrentIdx(modalCurve.levelStart - 1);
                      }
                    }
                    setLearnModalCurveId(null);
                  }}
                  className="px-6 py-2.5 rounded-xl bg-[#ffa400] hover:bg-[#f59e0b] text-slate-950 font-black text-sm shadow-lg transition"
                >
                  🚀 Got It — Let&apos;s Code!
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── GROUPED 6-CURVE LEVEL PICKER MODAL (30 LEVELS) ───────────────── */}
        {showLevelPicker && (
          <div className="absolute inset-0 z-[200] bg-slate-950 p-6 flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
              <div>
                <h3 className="text-xl font-black text-white">🌻 30 Garden Coding Adventures (6 Learning Curves)</h3>
                <p className="text-xs text-slate-400">
                  Click &quot;📖 Learn&quot; at the start of any Learning Curve to view objectives &amp; expected outcomes!
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowLevelPicker(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold"
              >
                ✕ Close
              </button>
            </div>
            <div className="space-y-5 overflow-y-auto pr-1">
              {LEARNING_CURVES.map((curve) => {
                const curveLevels = GARDEN_LEVELS.filter((l) => l.curveId === curve.id);
                const cleared = curveLevels.filter(
                  (l) => (classroom.progressByLevel[l.id]?.bestStars || 0) > 0
                ).length;
                return (
                  <div
                    key={curve.id}
                    className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4"
                  >
                    <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
                      <div className="flex items-center gap-2.5">
                        <span className="text-2xl">{curve.icon}</span>
                        <div>
                          <div className="text-sm font-black text-white">
                            Curve {curve.id}: {curve.title}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Levels {curve.levelStart}–{curve.levelEnd} · {cleared}/5 mastered
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setShowLevelPicker(false);
                          openLearnModal(curve.id);
                        }}
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs transition flex items-center gap-1.5"
                      >
                        <span>📖</span>
                        <span>Learn Curve {curve.id}</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                      {curveLevels.map((l) => {
                        const idx = l.id - 1;
                        const lock = classroom.getLevelLockReason(l.id);
                        const unlocked = lock === null;
                        const best = classroom.progressByLevel[l.id]?.bestStars || 0;
                        return (
                          <button
                            key={l.id}
                            type="button"
                            disabled={!unlocked}
                            onClick={() => {
                              setCurrentIdx(idx);
                              setShowLevelPicker(false);
                            }}
                            className={`p-3 rounded-xl border text-left flex flex-col justify-between h-24 transition ${
                              idx === currentIdx
                                ? 'bg-[#7665a0]/35 border-purple-400'
                                : unlocked
                                ? 'bg-slate-950/80 border-slate-800 hover:border-slate-600'
                                : 'bg-slate-950 border-slate-900 opacity-40 cursor-not-allowed'
                            }`}
                          >
                            <div className="flex items-center justify-between w-full">
                              <span className="text-[11px] font-black text-purple-300">LVL {l.id}</span>
                              {unlocked ? (
                                <span className="text-[11px]">
                                  {[1, 2, 3].map((s) => (
                                    <span key={s} className={best >= s ? 'text-amber-400' : 'text-slate-700'}>
                                      ★
                                    </span>
                                  ))}
                                </span>
                              ) : (
                                <span className="text-xs">🔒</span>
                              )}
                            </div>
                            <div>
                              <div className="text-xs font-bold text-white line-clamp-1">{l.title}</div>
                              <span className="text-[10px] text-slate-400 block line-clamp-1">
                                {l.concept}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── VICTORY MODAL ─────────────────────────────────────────────────── */}
        {victoryModal && (
          <div className="absolute inset-0 z-[180] bg-slate-950/95 flex items-center justify-center p-6">
            <div className="bg-slate-900 border border-slate-700 rounded-3xl p-7 max-w-sm w-full text-center shadow-2xl">
              <div className="text-5xl mb-2">{isCurveEnd ? '🏆🌻' : '🌻🎉'}</div>
              <h3 className="text-2xl font-black text-white">
                {isCurveEnd ? `Curve ${activeCurve.id} Complete!` : 'Puzzle Complete!'}
              </h3>
              <div className="flex justify-center gap-3 my-4">
                {[1, 2, 3].map((s) => (
                  <span
                    key={s}
                    className={`text-4xl ${
                      victoryModal.stars >= s ? 'text-amber-400' : 'text-slate-700'
                    }`}
                  >
                    ★
                  </span>
                ))}
              </div>
              <p className="text-sm text-slate-300 mb-3 leading-relaxed">
                {victoryModal.feedback}
              </p>
              {isCurveEnd && (
                <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/30 text-xs text-emerald-200">
                  🎉 You unlocked all learning outcomes for <strong>{activeCurve.title}</strong>!
                </div>
              )}
              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={!isLast && nextLock !== null}
                  onClick={() => {
                    if (!isLast) {
                      setCurrentIdx((i) => i + 1);
                    } else {
                      toast.success('All 30 Sunflower Maze puzzles mastered! 🌻🏆');
                      setVictoryModal(null);
                    }
                  }}
                  className="w-full py-3.5 rounded-2xl bg-[#ffa400] hover:bg-[#f59e0b] disabled:opacity-40 text-slate-950 font-black text-sm shadow-lg"
                >
                  {isLast
                    ? '🏆 All 30 Puzzles Complete!'
                    : nextLock
                    ? '🔒 Next Level Locked'
                    : `Continue to Level ${level.id + 1} →`}
                </button>
                {isCurveEnd && !isLast && (
                  <button
                    type="button"
                    onClick={() => {
                      setVictoryModal(null);
                      setCurrentIdx((i) => i + 1);
                      openLearnModal(activeCurve.id + 1);
                    }}
                    className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs"
                  >
                    📖 Learn Next Curve (Curve {activeCurve.id + 1})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setVictoryModal(null);
                    setShowCodeModal(true);
                  }}
                  className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs"
                >
                  &lt;/&gt; View Real JavaScript / Python Code
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setVictoryModal(null);
                    resetBoard();
                  }}
                  className="w-full py-2 text-slate-400 hover:text-white font-bold text-xs"
                >
                  Replay Level
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default GardenQuest;
