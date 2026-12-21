import React, { useState, useEffect, useCallback } from 'react';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';
import { API_BASE_URL } from '../../App';
import {
  COURSE_CATALOG,
  CatalogCategory,
  CatalogCourseCard,
  CatalogDifficulty,
} from '../../constants/courseCatalog';
import PythonGame from './PythonGame';
import CodedexGame from './CodedexGame';
import TypingGame from './TypingGame';
import DataRacer from './DataRacer';
import BlockCodingEngine from '../BlockCodingEngine';
import CodeQuest from './CodeQuest';
import BotWorkshop from './BotWorkshop';
import NanoQuest from './NanoQuest';
import TugOfWar from './TugOfWar';
import LayoutMaster from './LayoutMaster';
import HtmlTagMaster from './HtmlTagMaster';
import TailwindBattle from './TailwindBattle';
import TailwindInvaders from './TailwindInvaders';
import UiDetective from './UiDetective';
import CyberGrid from './CyberGrid';
import ConceptQuest from './ConceptQuest';
import BugHospital from './BugHospital';
import CodeBeats from './CodeBeats';
import WebCraftStudio from './WebCraftStudio';
import HtmlSiteRescue from './HtmlSiteRescue';
import GardenQuest from './GardenQuest';
import CodeDungeon from './CodeDungeon';

interface CourseAccessOverride {
  cardId: string;
  mode: 'auto' | 'unlocked' | 'locked';
}

interface CatalogSummaryResponse {
  classroom: { _id: string; name: string; joinCode: string } | null;
  courseAccess: CourseAccessOverride[];
  progressByCourse: Record<string, Record<number, { bestStars: number; status: string }>>;
  legacyActivities: { title: string; score?: number }[];
  isStaff: boolean;
}

const CATEGORIES: ('All' | CatalogCategory)[] = [
  'All',
  'Block Coding',
  'Digital Literacy',
  'Text Coding',
  'Python',
  'Web & UI',
  'CS & Logic',
];

const STAGES: {
  difficulty: CatalogDifficulty;
  step: string;
  title: string;
  subtitle: string;
  dotColor: string;
  badgeClass: string;
  accentBar: string;
}[] = [
  {
    difficulty: 'Beginner',
    step: 'STAGE 01',
    title: 'Foundations',
    subtitle: 'Start here — visual logic, keyboard fluency, first Python commands & beats',
    dotColor: 'bg-emerald-400',
    badgeClass: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25',
    accentBar: 'bg-emerald-400',
  },
  {
    difficulty: 'Intermediate',
    step: 'STAGE 02',
    title: 'Builders & Problem Solvers',
    subtitle: 'Level up — debugging real machines, arrays, functions, web layouts & Python',
    dotColor: 'bg-indigo-400',
    badgeClass: 'text-indigo-300 bg-indigo-500/10 border-indigo-500/25',
    accentBar: 'bg-indigo-400',
  },
  {
    difficulty: 'Advanced',
    step: 'STAGE 03',
    title: 'Mastery & Arenas',
    subtitle: 'Push further — boolean logic, events, pixel-accurate UI, full Python & live duels',
    dotColor: 'bg-amber-400',
    badgeClass: 'text-amber-300 bg-amber-500/10 border-amber-500/25',
    accentBar: 'bg-amber-400',
  },
];

function getLocalUserId(): { id: string; isStaff: boolean } {
  try {
    const raw = localStorage.getItem('userData');
    if (!raw) return { id: 'guest', isStaff: false };
    const u = JSON.parse(raw);
    return {
      id: String(u._id || u.id || 'guest'),
      isStaff: Boolean(u.isAdmin || u.isInstructor || u.isSchoolAdmin),
    };
  } catch {
    return { id: 'guest', isStaff: false };
  }
}

const GameCenter: React.FC = () => {
  const [activeCard, setActiveCard] = useState<CatalogCourseCard | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<'All' | CatalogCategory>('All');
  const [selectedDifficulty, setSelectedDifficulty] = useState<'All' | CatalogDifficulty>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [infoCardId, setInfoCardId] = useState<string | null>(null);
  const [summary, setSummary] = useState<CatalogSummaryResponse | null>(null);

  const localUser = getLocalUserId();

  const fetchCatalogSummary = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const savedClassId = localStorage.getItem(`fl_active_class_${localUser.id}`);
      const qs = savedClassId ? `?classroomId=${encodeURIComponent(savedClassId)}` : '';
      const res = await fetch(`${API_BASE_URL}/api/classrooms/catalog-summary${qs}`, {
        headers: { 'x-auth-token': token },
      });
      if (res.ok) {
        const data: CatalogSummaryResponse = await res.json();
        setSummary(data);
      }
    } catch {
      // Offline fallback reads per-student local cache
    }
  }, [localUser.id]);

  useEffect(() => {
    if (!activeCard) {
      fetchCatalogSummary();
    }
  }, [activeCard, fetchCatalogSummary]);

  // Live classroom unlock updates via Socket.IO
  useEffect(() => {
    const classroomId = summary?.classroom?._id;
    if (!classroomId) return;

    const socket = io(API_BASE_URL, { transports: ['websocket', 'polling'] });
    socket.on('connect', () => {
      socket.emit('classroom:join', {
        classroomId,
        userId: localUser.id,
        role: localUser.isStaff ? 'teacher' : 'student',
      });
    });

    socket.on(
      'classroom:courses_updated',
      (payload: { courseAccess: CourseAccessOverride[] }) => {
        setSummary((prev) =>
          prev ? { ...prev, courseAccess: payload.courseAccess || [] } : prev
        );
        toast('Your teacher updated unlocked courses!', { icon: '🎓' });
      }
    );

    return () => {
      socket.emit('classroom:leave', { classroomId });
      socket.disconnect();
    };
  }, [summary?.classroom?._id, localUser.id, localUser.isStaff]);

  const getCardProgress = useCallback(
    (card: CatalogCourseCard): { completed: number; total: number; percent: number } => {
      const total = Math.max(1, card.totalLevels);
      const serverMap = summary?.progressByCourse?.[card.courseKey] || {};
      let localMap: Record<number, { bestStars: number }> = {};
      try {
        const cached = localStorage.getItem(`fl_progress_${localUser.id}_${card.courseKey}`);
        if (cached) localMap = JSON.parse(cached);
      } catch {
        // ignore
      }

      const start = card.levelRange ? card.levelRange[0] : 1;
      const end = card.levelRange ? card.levelRange[1] : total;

      let completed = 0;
      for (let lvl = start; lvl <= end; lvl++) {
        const stars = Math.max(serverMap[lvl]?.bestStars || 0, localMap[lvl]?.bestStars || 0);
        if (stars > 0) completed++;
      }

      if (completed === 0 && card.legacyTitlePrefix && summary?.legacyActivities?.length) {
        const prefix = card.legacyTitlePrefix.toLowerCase();
        const uniqueTitles = new Set(
          summary.legacyActivities
            .filter((a) => (a.title || '').toLowerCase().includes(prefix))
            .map((a) => a.title)
        );
        completed = Math.min(total, uniqueTitles.size);
      }

      const percent = Math.min(100, Math.round((completed / total) * 100));
      return { completed, total, percent };
    },
    [summary, localUser.id]
  );

  const getCardAccess = useCallback(
    (
      card: CatalogCourseCard
    ): {
      isLockedForStudent: boolean;
      lockReason: string | null;
      overrideMode: 'auto' | 'unlocked' | 'locked';
    } => {
      const override = (summary?.courseAccess || []).find((c) => c.cardId === card.id);
      const mode = override?.mode || 'auto';

      if (mode === 'unlocked') {
        return { isLockedForStudent: false, lockReason: null, overrideMode: 'unlocked' };
      }
      if (mode === 'locked') {
        return {
          isLockedForStudent: true,
          lockReason: `Locked by your teacher for ${summary?.classroom?.name || 'your class'}.`,
          overrideMode: 'locked',
        };
      }

      if (card.prerequisiteCardId) {
        const prereqCard = COURSE_CATALOG.find((c) => c.id === card.prerequisiteCardId);
        if (prereqCard) {
          const prereqProgress = getCardProgress(prereqCard);
          if (prereqProgress.percent < 70) {
            return {
              isLockedForStudent: true,
              lockReason:
                card.unlockHint ||
                `Complete 70% of ${prereqCard.title} (${prereqCard.subtitle}) to unlock.`,
              overrideMode: 'auto',
            };
          }
        }
      }

      return { isLockedForStudent: false, lockReason: null, overrideMode: 'auto' };
    },
    [summary, getCardProgress]
  );

  // ── Active Game Views ────────────────────────────────────────────────────
  const backButton = (
    <button
      onClick={() => setActiveCard(null)}
      className="absolute top-4 left-4 z-50 px-4 py-2 bg-slate-800/90 backdrop-blur text-white rounded-xl border border-slate-700 hover:bg-slate-700 transition flex items-center gap-2 font-bold text-xs shadow-lg"
    >
      <span>←</span> Back to Courses
    </button>
  );

  if (activeCard) {
    const { gameId, levelRange, subtitle } = activeCard;
    if (gameId === 'cybergrid') return <CyberGrid onBack={() => setActiveCard(null)} />;
    if (gameId === 'pyquest') {
      return (
        <div className="relative w-full h-full">
          {backButton}
          <PythonGame levelRange={levelRange} partLabel={subtitle} />
        </div>
      );
    }
    if (gameId === 'codedex') {
      return (
        <div className="relative w-full h-full">
          {backButton}
          <CodedexGame />
        </div>
      );
    }
    if (gameId === 'typing') {
      return (
        <div className="relative w-full h-full flex flex-col items-center justify-center p-4 lg:p-12">
          {backButton}
          <div className="w-full h-full max-w-5xl mt-10">
            <TypingGame />
          </div>
        </div>
      );
    }
    if (gameId === 'racer') {
      return (
        <div className="relative w-full h-full flex flex-col items-center justify-center p-4 lg:p-12">
          {backButton}
          <div className="w-full h-full max-w-3xl mt-10">
            <DataRacer />
          </div>
        </div>
      );
    }
    if (gameId === 'codequest') {
      return (
        <div className="relative w-full h-full flex flex-col items-center justify-center p-4 lg:p-12">
          {backButton}
          <div className="w-full h-full max-w-6xl mt-10">
            <CodeQuest />
          </div>
        </div>
      );
    }
    if (gameId === 'botworkshop') {
      return (
        <div className="relative w-full h-full flex flex-col items-center justify-center p-4 lg:p-12">
          {backButton}
          <div className="w-full h-full max-w-6xl mt-10">
            <BotWorkshop />
          </div>
        </div>
      );
    }
    if (gameId === 'conceptquest') {
      return (
        <div className="relative w-full h-full p-4 lg:p-6">
          {backButton}
          <div className="h-full pt-10">
            <ConceptQuest levelRange={levelRange} partLabel={subtitle} />
          </div>
        </div>
      );
    }
    if (gameId === 'bughospital') {
      return (
        <div className="relative w-full h-full p-4 lg:p-6">
          {backButton}
          <div className="h-full pt-10">
            <BugHospital />
          </div>
        </div>
      );
    }
    if (gameId === 'codebeats') {
      return (
        <div className="relative w-full h-full p-4 lg:p-6">
          {backButton}
          <div className="h-full pt-10">
            <CodeBeats />
          </div>
        </div>
      );
    }
    if (gameId === 'webcraft') {
      return (
        <div className="relative w-full h-full p-4 lg:p-6">
          {backButton}
          <div className="h-full pt-10">
            <WebCraftStudio levelRange={levelRange} partLabel={subtitle} />
          </div>
        </div>
      );
    }
    if (gameId === 'htmlrescue') {
      return (
        <div className="relative w-full h-full p-4 lg:p-6">
          {backButton}
          <div className="h-full pt-10">
            <HtmlSiteRescue />
          </div>
        </div>
      );
    }
    if (gameId === 'gardenquest') {
      return (
        <div className="relative w-full h-full p-4 lg:p-6">
          {backButton}
          <div className="h-full pt-10">
            <GardenQuest />
          </div>
        </div>
      );
    }
    if (gameId === 'codedungeon') {
      return (
        <div className="relative w-full h-full p-4 lg:p-6">
          {backButton}
          <div className="h-full pt-10">
            <CodeDungeon />
          </div>
        </div>
      );
    }
    if (gameId === 'nanoquest') {
      return (
        <div className="relative w-full h-full p-4 lg:p-8">
          {backButton}
          <div className="h-full pt-10">
            <NanoQuest levelRange={levelRange} partLabel={subtitle} />
          </div>
        </div>
      );
    }
    if (gameId === 'maze') {
      return (
        <div className="relative w-full h-full">
          {backButton}
          <div className="w-full h-[calc(100vh-56px)]">
            <BlockCodingEngine />
          </div>
        </div>
      );
    }
    if (gameId === 'tugofwar') {
      return (
        <div className="relative w-full h-full p-4 lg:p-8">
          {backButton}
          <div className="h-full pt-10">
            <TugOfWar />
          </div>
        </div>
      );
    }
    if (gameId === 'layoutmaster') {
      return (
        <div className="relative w-full h-[calc(100vh-64px)] overflow-hidden">
          {backButton}
          <div className="w-full h-full pt-16 pb-4 px-4 lg:px-8">
            <LayoutMaster />
          </div>
        </div>
      );
    }
    if (gameId === 'htmlmaster') {
      return (
        <div className="relative w-full h-[calc(100vh-64px)] overflow-hidden">
          {backButton}
          <div className="w-full h-full pt-16 pb-4 px-4 lg:px-8">
            <HtmlTagMaster />
          </div>
        </div>
      );
    }
    if (gameId === 'tailwindbattle') {
      return (
        <div className="relative w-full h-[calc(100vh-64px)] overflow-hidden">
          {backButton}
          <div className="w-full h-full pt-16 pb-4 px-4 lg:px-8">
            <TailwindBattle />
          </div>
        </div>
      );
    }
    if (gameId === 'tailwindinvaders') {
      return (
        <div className="relative w-full h-[calc(100vh-64px)] overflow-hidden">
          {backButton}
          <div className="w-full h-full pt-16 pb-4 px-4 lg:px-8">
            <TailwindInvaders />
          </div>
        </div>
      );
    }
    if (gameId === 'uidetective') {
      return (
        <div className="relative w-full h-[calc(100vh-64px)] overflow-hidden">
          {backButton}
          <div className="w-full h-full pt-16 pb-4 px-4 lg:px-8">
            <UiDetective />
          </div>
        </div>
      );
    }
  }

  // ── Structured, Cohesive Course Catalog ──────────────────────────────────
  const isStaff = summary?.isStaff || localUser.isStaff;
  const q = searchQuery.trim().toLowerCase();

  const matchesFilter = (card: CatalogCourseCard) => {
    if (selectedCategory !== 'All' && card.category !== selectedCategory) return false;
    if (selectedDifficulty !== 'All' && card.difficulty !== selectedDifficulty) return false;
    if (
      q &&
      !card.title.toLowerCase().includes(q) &&
      !card.subtitle.toLowerCase().includes(q) &&
      !card.category.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  };

  const completedCoursesCount = COURSE_CATALOG.filter(
    (c) => getCardProgress(c).percent === 100
  ).length;

  const inProgressCards = COURSE_CATALOG.filter((c) => {
    const p = getCardProgress(c);
    return p.percent > 0 && p.percent < 100;
  }).slice(0, 3);

  const renderCourseCard = (card: CatalogCourseCard, stageAccentBar: string) => {
    const progress = getCardProgress(card);
    const access = getCardAccess(card);
    const blocked = access.isLockedForStudent && !isStaff;
    const isCompleted = progress.percent === 100;
    const showingInfo = infoCardId === card.id;

    return (
      <div
        key={card.id}
        onClick={() => {
          if (blocked) {
            toast(access.lockReason || 'Complete the previous part to unlock this course.', {
              icon: '🔒',
            });
            return;
          }
          setActiveCard(card);
        }}
        className={`group relative rounded-2xl p-5 flex flex-col justify-between transition-all duration-200 border ${
          blocked
            ? 'bg-slate-900/50 border-slate-800/80 opacity-60 cursor-not-allowed'
            : isCompleted
            ? 'bg-slate-800/60 border-emerald-500/35 hover:border-emerald-400/70 hover:-translate-y-0.5 cursor-pointer'
            : 'bg-slate-800/55 border-slate-700/60 hover:border-indigo-400/70 hover:bg-slate-800/85 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-black/30 cursor-pointer'
        }`}
      >
        {/* Info Popover (Solid Opaque Card Flip) */}
        {showingInfo && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-0 rounded-2xl bg-slate-950 border border-indigo-500/50 p-5 z-30 flex flex-col justify-between shadow-2xl"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-400">
                  {card.category} ·{' '}
                  {card.levelRange
                    ? `Levels ${card.levelRange[0]}–${card.levelRange[1]}`
                    : `${card.totalLevels} Stages`}
                </span>
                <button
                  type="button"
                  onClick={() => setInfoCardId(null)}
                  aria-label="Close info"
                  className="w-6 h-6 rounded-full bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-300 hover:text-white font-bold flex items-center justify-center shrink-0"
                >
                  ✕
                </button>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed">{card.description}</p>
              {access.lockReason && (
                <p className="text-[11px] text-amber-300 font-semibold mt-2.5">
                  🔒 {access.lockReason}
                </p>
              )}
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setInfoCardId(null)}
                className="text-[11px] font-bold text-slate-400 hover:text-white"
              >
                ← Back to card
              </button>
              {!blocked && (
                <button
                  type="button"
                  onClick={() => {
                    setInfoCardId(null);
                    setActiveCard(card);
                  }}
                  className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold transition"
                >
                  Open →
                </button>
              )}
            </div>
          </div>
        )}

        {/* Top Row: Category & Meta */}
        <div className={`flex items-center justify-between gap-2 mb-4 ${showingInfo ? 'invisible' : ''}`}>
          <span className="text-[11px] font-semibold text-slate-400 tracking-wide">
            {card.category}
          </span>

          <div className="flex items-center gap-1.5">
            {card.isSkillMode && (
              <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700 text-[10px] font-bold text-amber-300">
                Skill Drill
              </span>
            )}
            {access.overrideMode === 'unlocked' && (
              <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-[10px] font-bold text-emerald-300">
                Assigned
              </span>
            )}
            {isStaff && access.isLockedForStudent && (
              <span className="px-2 py-0.5 rounded-md bg-indigo-500/10 border border-indigo-500/25 text-[10px] font-bold text-indigo-300">
                Preview
              </span>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setInfoCardId(showingInfo ? null : card.id);
              }}
              aria-label="Course info"
              className="w-6 h-6 rounded-full bg-slate-900/80 hover:bg-slate-700 border border-slate-700/80 text-slate-400 hover:text-white text-[11px] font-bold flex items-center justify-center transition"
            >
              i
            </button>
          </div>
        </div>

        {/* Center Row: Crisp Icon Tile + Title & Subtitle */}
        <div className="flex items-start gap-3.5 mb-5">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 border transition ${
              access.isLockedForStudent
                ? 'bg-slate-900 border-slate-800 grayscale opacity-60'
                : 'bg-slate-900/90 border-slate-700/80 group-hover:border-indigo-500/50 group-hover:scale-105'
            }`}
          >
            {access.isLockedForStudent ? '🔒' : isCompleted ? '✅' : card.icon}
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="text-[15px] font-bold text-white leading-snug group-hover:text-indigo-300 transition-colors truncate">
              {card.title}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5 line-clamp-2 leading-relaxed">
              {card.subtitle}
            </p>
          </div>
        </div>

        {/* Bottom Row: Clean Progress Bar or Unlock Hint */}
        {access.isLockedForStudent && !isStaff ? (
          <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
            <span className="truncate">🔒 Locked · Complete prior part</span>
          </div>
        ) : (
          <div className="pt-3 border-t border-slate-800/80 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-500 font-medium">
                {card.levelRange
                  ? `Levels ${card.levelRange[0]}–${card.levelRange[1]}`
                  : `${card.totalLevels} stages`}
              </span>
              <span
                className={`font-semibold ${
                  progress.percent > 0 ? 'text-slate-200' : 'text-slate-500'
                }`}
              >
                {progress.completed}/{progress.total} · {progress.percent}%
              </span>
            </div>
            <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  isCompleted ? 'bg-emerald-400' : stageAccentBar
                }`}
                style={{ width: `${progress.percent}%` }}
              />
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="h-full text-white font-inter pb-16 space-y-8">
      {/* Clean Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-widest text-indigo-400">
              Curriculum Catalog
            </span>
            {summary?.classroom && (
              <span className="text-[11px] font-semibold text-slate-400">
                · {summary.classroom.name}
              </span>
            )}
          </div>
          <h1 className="text-3xl md:text-4xl font-black tracking-tight text-white">
            FutureLab Courses
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Follow the three stages in order from Foundations to Mastery.
          </p>
        </div>

        {/* Minimal Completion Counter */}
        <div className="flex items-center gap-4 bg-slate-800/50 border border-slate-700/60 rounded-2xl px-4 py-3 shrink-0">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
              Completed
            </div>
            <div className="text-lg font-black text-white">
              {completedCoursesCount}
              <span className="text-slate-500 font-semibold text-sm">
                {' '}
                / {COURSE_CATALOG.length}
              </span>
            </div>
          </div>
          <div className="w-24 h-2 bg-slate-900 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-500 rounded-full transition-all duration-500"
              style={{
                width: `${Math.round((completedCoursesCount / COURSE_CATALOG.length) * 100)}%`,
              }}
            />
          </div>
        </div>
      </div>

      {/* Continue Learning Strip (Surfaces active progress cleanly at the top!) */}
      {inProgressCards.length > 0 && selectedCategory === 'All' && selectedDifficulty === 'All' && !q && (
        <section className="space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400">
            Continue Where You Left Off
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {inProgressCards.map((card) => {
              const prog = getCardProgress(card);
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setActiveCard(card)}
                  className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-indigo-600/12 hover:bg-indigo-600/20 border border-indigo-500/30 hover:border-indigo-400 text-left transition group"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-slate-900 border border-indigo-500/30 flex items-center justify-center text-2xl shrink-0">
                      {card.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate">{card.title}</div>
                      <div className="text-xs text-slate-400 truncate">{card.subtitle}</div>
                      <div className="flex items-center gap-2 mt-1.5">
                        <div className="w-24 h-1.5 bg-slate-900 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-indigo-400 rounded-full"
                            style={{ width: `${prog.percent}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-bold text-indigo-300">
                          {prog.percent}%
                        </span>
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-indigo-300 group-hover:translate-x-0.5 transition-transform shrink-0">
                    Resume →
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Unified Calm Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 py-3 border-y border-slate-800/90">
        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                selectedCategory === cat
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Search + Stage Filter */}
        <div className="flex items-center gap-2 flex-wrap">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search courses..."
            className="bg-slate-900 border border-slate-800 focus:border-indigo-500 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none w-44"
          />
          <div className="flex items-center bg-slate-900 p-0.5 rounded-xl border border-slate-800">
            {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((diff) => (
              <button
                key={diff}
                onClick={() => setSelectedDifficulty(diff)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                  selectedDifficulty === diff
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-500 hover:text-slate-200'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 3 Structured Learning Stages (Cleanly Grouped, Zero Scattering!) */}
      <div className="space-y-10">
        {STAGES.map((stage) => {
          const stageCards = COURSE_CATALOG.filter(
            (c) => c.difficulty === stage.difficulty && matchesFilter(c)
          );
          if (stageCards.length === 0) return null;

          const stageCompleted = stageCards.filter(
            (c) => getCardProgress(c).percent === 100
          ).length;

          return (
            <section key={stage.difficulty} className="space-y-4">
              {/* Stage Section Header */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${stage.dotColor}`} />
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                      {stage.step} · {stage.difficulty}
                    </span>
                  </div>
                  <h2 className="text-xl font-black text-white mt-0.5">{stage.title}</h2>
                  <p className="text-xs text-slate-400 mt-0.5">{stage.subtitle}</p>
                </div>

                <span
                  className={`self-start sm:self-auto px-2.5 py-1 rounded-lg text-[11px] font-bold border ${stage.badgeClass}`}
                >
                  {stageCompleted} / {stageCards.length} completed
                </span>
              </div>

              {/* Clean 3-Column Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {stageCards.map((card) => renderCourseCard(card, stage.accentBar))}
              </div>
            </section>
          );
        })}

        {COURSE_CATALOG.filter(matchesFilter).length === 0 && (
          <div className="p-12 rounded-2xl bg-slate-900/60 border border-slate-800 text-center space-y-2">
            <p className="text-sm font-bold text-slate-300">No courses match your filter.</p>
            <button
              onClick={() => {
                setSelectedCategory('All');
                setSelectedDifficulty('All');
                setSearchQuery('');
              }}
              className="text-xs font-bold text-indigo-400 hover:text-indigo-300"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default GameCenter;
