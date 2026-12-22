import React, { useState, useEffect, useCallback, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import toast from 'react-hot-toast';
import { API_BASE_URL } from '../../App';
import { User } from '../../types';
import { NANO_LEVELS } from '../Game/nanoQuestData';
import { COURSE_CATALOG, DIFFICULTY_META } from '../../constants/courseCatalog';

interface TeacherClassroomHubProps {
  userData: User | null;
}

interface ClassroomItem {
  _id: string;
  name: string;
  schoolName: string;
  grade: string;
  joinCode: string;
  studentCount: number;
  activePairCount: number;
  pairModeEnabled: boolean;
  maxPairSize: number;
  courseAccess?: { cardId: string; mode: 'auto' | 'unlocked' | 'locked' }[];
}

interface GradebookCell {
  progressId: string;
  bestStars: number;
  gradePoints: number;
  status: 'not_started' | 'in_progress' | 'stuck' | 'needs_improvement' | 'completed';
  attempts: number;
  hintsUsed: number;
  creditedViaPair: boolean;
  pairedWithNames: string[];
  hasCode: boolean;
}

interface GradebookRow {
  student: {
    _id: string;
    fullName: string;
    email: string;
    grade?: string;
    avatarUrl?: string;
    lastSeen?: string;
  };
  totalStars: number;
  completedCount: number;
  stuckCount: number;
  gradePercent: number;
  letterGrade: string;
  activePairId: string | null;
  cells: Record<number, GradebookCell>;
}

interface StuckAlert {
  progressId: string;
  studentId: string;
  studentName: string;
  levelNumber: number;
  levelTitle: string;
  attempts: number;
  hintsUsed: number;
  timeSpentSec: number;
  lastError: string;
}

interface ActivePair {
  _id: string;
  hostStudentId?: { _id: string; fullName: string };
  memberIds: { _id: string; fullName: string; avatarUrl?: string }[];
  currentDriverId?: { _id: string; fullName: string };
  levelsCompletedInSession?: number;
  startedAt: string;
}

interface GradebookPayload {
  classroom: ClassroomItem;
  courseKey: string;
  totalLevels: number;
  gradedLevelCount: number;
  pacing: {
    courseKey: string;
    maxUnlockedLevel: number | null;
    minStarsToAdvance: 1 | 2 | 3;
    superHintsEnabled: boolean;
    activeUnitLabel: string;
    pairModeEnabled: boolean;
    maxPairSize: number;
  };
  summary: {
    studentCount: number;
    averageGradePercent: number;
    stuckAlertCount: number;
    activePairCount: number;
    totalStarsAcrossClass: number;
  };
  stuckAlerts: StuckAlert[];
  activePairs: ActivePair[];
  matrix: GradebookRow[];
}

interface SubmissionDetail {
  _id: string;
  courseKey: string;
  levelNumber: number;
  levelTitle: string;
  concept: string;
  studentName: string;
  bestStars: number;
  gradePoints: number;
  usedTargetConcept: boolean;
  bestStatementCount: number | null;
  status: string;
  attempts: number;
  hintsUsed: number;
  timeSpentSec: number;
  bestCode: string;
  lastCode: string;
  lastError: string;
  creditedViaPair: boolean;
  pairedWithNames: string[];
}

const COURSE_OPTIONS = [
  { key: 'codedungeon', label: 'Dungeon of Lagos (12 RPG Levels)', totalLevels: 12 },
  { key: 'gardenquest', label: 'Sunflower Maze (30 Levels · 6 Curves)', totalLevels: 30 },
  { key: 'conceptquest', label: 'Concept Quest (45 Levels)', totalLevels: 45 },
  { key: 'webcraft', label: 'Web Craft Studio (24 HTML/CSS Briefs)', totalLevels: 24 },
  { key: 'htmlrescue', label: 'HTML Site Rescue (50 Cases · 5 Wards)', totalLevels: 50 },
  { key: 'bughospital', label: 'Bug Hospital (12 Cases)', totalLevels: 12 },
  { key: 'codebeats', label: 'Code Beats (10 Tracks)', totalLevels: 10 },
  { key: 'nanoquest', label: 'Nano Quest', totalLevels: NANO_LEVELS.length },
  { key: 'pyquest', label: 'PyQuest', totalLevels: 20 },
  { key: 'codedex', label: 'Codedex Python', totalLevels: 50 },
];

const TeacherClassroomHub: React.FC<TeacherClassroomHubProps> = ({ userData }) => {
  const [classrooms, setClassrooms] = useState<ClassroomItem[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [courseKey, setCourseKey] = useState<string>('nanoquest');
  const [activeSubTab, setActiveSubTab] = useState<'gradebook' | 'pacing' | 'courses' | 'roster'>('gradebook');
  const [gradebook, setGradebook] = useState<GradebookPayload | null>(null);
  const [courseAccessDraft, setCourseAccessDraft] = useState<Record<string, 'auto' | 'unlocked' | 'locked'>>({});
  const [isSavingCourses, setIsSavingCourses] = useState(false);
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [loadingGradebook, setLoadingGradebook] = useState(false);

  // Create Classroom modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newClassName, setNewClassName] = useState('');
  const [newClassGrade, setNewClassGrade] = useState('');
  const [newClassSchool, setNewClassSchool] = useState(userData?.schoolName || '');
  const [newClassMaxPair, setNewClassMaxPair] = useState(3);
  const [isCreating, setIsCreating] = useState(false);

  // Pacing form state
  const [capEnabled, setCapEnabled] = useState(false);
  const [capLevel, setCapLevel] = useState<number>(10);
  const [minStars, setMinStars] = useState<1 | 2 | 3>(1);
  const [superHintsEnabled, setSuperHintsEnabled] = useState(true);
  const [activeUnitLabel, setActiveUnitLabel] = useState('');
  const [pairModeEnabled, setPairModeEnabled] = useState(true);
  const [maxPairSize, setMaxPairSize] = useState(3);
  const [isSavingPacing, setIsSavingPacing] = useState(false);

  // Projector modal
  const [submissionModal, setSubmissionModal] = useState<SubmissionDetail | null>(null);
  const [hideStudentName, setHideStudentName] = useState(true);
  const [codeViewMode, setCodeViewMode] = useState<'best' | 'last'>('best');

  // Add students modal
  const [showAddStudentsModal, setShowAddStudentsModal] = useState(false);
  const [availableStudents, setAvailableStudents] = useState<any[]>([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedToAdd, setSelectedToAdd] = useState<string[]>([]);
  const [isAddingStudents, setIsAddingStudents] = useState(false);

  const socketRef = useRef<Socket | null>(null);
  const selectedCourse = COURSE_OPTIONS.find((c) => c.key === courseKey) || COURSE_OPTIONS[0];

  const fetchClassrooms = useCallback(async () => {
    setLoadingClasses(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/classrooms/mine`, {
        headers: { 'x-auth-token': localStorage.getItem('token') || '' },
      });
      if (res.ok) {
        const data = await res.json();
        const list: ClassroomItem[] = data.classrooms || [];
        setClassrooms(list);
        setSelectedClassId((prev) => {
          if (prev && list.some((c) => c._id === prev)) return prev;
          return list[0]?._id || '';
        });
      }
    } catch {
      toast.error('Failed to load classrooms');
    } finally {
      setLoadingClasses(false);
    }
  }, []);

  const fetchGradebook = useCallback(
    async (classId: string, cKey: string, silent = false) => {
      if (!classId) return;
      if (!silent) setLoadingGradebook(true);
      try {
        const courseMeta = COURSE_OPTIONS.find((c) => c.key === cKey) || COURSE_OPTIONS[0];
        const res = await fetch(
          `${API_BASE_URL}/api/classrooms/${classId}/gradebook?courseKey=${cKey}&totalLevels=${courseMeta.totalLevels}`,
          { headers: { 'x-auth-token': localStorage.getItem('token') || '' } }
        );
        if (res.ok) {
          const data: GradebookPayload = await res.json();
          setGradebook(data);
          // Sync pacing form controls
          setCapEnabled(data.pacing.maxUnlockedLevel !== null);
          setCapLevel(data.pacing.maxUnlockedLevel ?? 10);
          setMinStars(data.pacing.minStarsToAdvance || 1);
          setSuperHintsEnabled(data.pacing.superHintsEnabled !== false);
          setActiveUnitLabel(data.pacing.activeUnitLabel || '');
          setPairModeEnabled(data.pacing.pairModeEnabled !== false);
          setMaxPairSize(data.pacing.maxPairSize || 3);
          const accessMap: Record<string, 'auto' | 'unlocked' | 'locked'> = {};
          for (const item of data.classroom.courseAccess || []) {
            accessMap[item.cardId] = item.mode;
          }
          setCourseAccessDraft(accessMap);
        }
      } catch {
        if (!silent) toast.error('Failed to load gradebook');
      } finally {
        if (!silent) setLoadingGradebook(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchClassrooms();
  }, [fetchClassrooms]);

  useEffect(() => {
    if (selectedClassId) {
      fetchGradebook(selectedClassId, courseKey);
    } else {
      setGradebook(null);
    }
  }, [selectedClassId, courseKey, fetchGradebook]);

  // Live Socket.IO updates for real-time gradebook & pairs
  useEffect(() => {
    if (!selectedClassId) return;
    const socket = io(API_BASE_URL, { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('classroom:join', {
        classroomId: selectedClassId,
        userId: userData?._id,
        role: 'teacher',
      });
    });

    socket.on('classroom:progress_updated', (payload: { courseKey: string }) => {
      if (payload.courseKey === courseKey) {
        fetchGradebook(selectedClassId, courseKey, true);
      }
    });

    socket.on('classroom:pair_updated', () => {
      fetchGradebook(selectedClassId, courseKey, true);
    });

    return () => {
      socket.emit('classroom:leave', { classroomId: selectedClassId });
      socket.disconnect();
      socketRef.current = null;
    };
  }, [selectedClassId, courseKey, userData?._id, fetchGradebook]);

  const handleCreateClassroom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim()) return;
    setIsCreating(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/classrooms`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': localStorage.getItem('token') || '',
        },
        body: JSON.stringify({
          name: newClassName.trim(),
          grade: newClassGrade.trim(),
          schoolName: newClassSchool.trim() || userData?.schoolName || 'FutureLab',
          maxPairSize: newClassMaxPair,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message || 'Could not create classroom');
      } else {
        toast.success(`Classroom "${data.name}" created! Join Code: ${data.joinCode}`);
        setNewClassName('');
        setNewClassGrade('');
        setShowCreateModal(false);
        await fetchClassrooms();
        setSelectedClassId(data._id);
      }
    } catch {
      toast.error('Network error creating classroom');
    } finally {
      setIsCreating(false);
    }
  };

  const handleSaveCourseAccess = async () => {
    if (!selectedClassId) return;
    setIsSavingCourses(true);
    try {
      const payload = COURSE_CATALOG.map((card) => ({
        cardId: card.id,
        mode: courseAccessDraft[card.id] || 'auto',
      }));
      const res = await fetch(`${API_BASE_URL}/api/classrooms/${selectedClassId}/courses`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': localStorage.getItem('token') || '',
        },
        body: JSON.stringify({ courseAccess: payload }),
      });
      if (res.ok) {
        toast.success('Course locks updated & broadcast live to students!');
        fetchGradebook(selectedClassId, courseKey, true);
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.message || 'Failed to save course locks');
      }
    } catch {
      toast.error('Network error saving course locks');
    } finally {
      setIsSavingCourses(false);
    }
  };

  const applyCoursePreset = (preset: 'beginner_only' | 'up_to_intermediate' | 'all_auto') => {
    const next: Record<string, 'auto' | 'unlocked' | 'locked'> = {};
    for (const card of COURSE_CATALOG) {
      if (preset === 'all_auto') {
        next[card.id] = 'auto';
      } else if (preset === 'beginner_only') {
        next[card.id] = card.difficulty === 'Beginner' ? 'auto' : 'locked';
      } else if (preset === 'up_to_intermediate') {
        next[card.id] = card.difficulty === 'Advanced' ? 'locked' : 'auto';
      }
    }
    setCourseAccessDraft(next);
  };

  const handleSavePacing = async () => {
    if (!selectedClassId) return;
    setIsSavingPacing(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/classrooms/${selectedClassId}/pacing`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': localStorage.getItem('token') || '',
        },
        body: JSON.stringify({
          courseKey,
          maxUnlockedLevel: capEnabled ? capLevel : null,
          minStarsToAdvance: minStars,
          superHintsEnabled,
          activeUnitLabel,
          pairModeEnabled,
          maxPairSize,
        }),
      });
      if (res.ok) {
        toast.success('Pacing updated & broadcast live to all students!');
        fetchGradebook(selectedClassId, courseKey, true);
      } else {
        const err = await res.json().catch(() => ({}));
        toast.error(err.message || 'Failed to save pacing');
      }
    } catch {
      toast.error('Network error saving pacing');
    } finally {
      setIsSavingPacing(false);
    }
  };

  const openSubmissionModal = async (progressId: string) => {
    if (!selectedClassId) return;
    try {
      const res = await fetch(
        `${API_BASE_URL}/api/classrooms/${selectedClassId}/submission/${progressId}`,
        { headers: { 'x-auth-token': localStorage.getItem('token') || '' } }
      );
      if (res.ok) {
        const data = await res.json();
        setHideStudentName(true); // Always anonymous by default for safe projector display
        setCodeViewMode(data.submission?.bestCode ? 'best' : 'last');
        setSubmissionModal(data.submission);
      }
    } catch {
      toast.error('Could not load student solution');
    }
  };

  const handleEndPairRemotely = async (sessionId: string) => {
    if (!selectedClassId) return;
    const res = await fetch(
      `${API_BASE_URL}/api/classrooms/${selectedClassId}/pair-session/${sessionId}`,
      {
        method: 'DELETE',
        headers: { 'x-auth-token': localStorage.getItem('token') || '' },
      }
    );
    if (res.ok) {
      toast.success('Pair session dissolved.');
      fetchGradebook(selectedClassId, courseKey, true);
    }
  };

  const fetchAvailableStudents = useCallback(
    async (query = '') => {
      if (!selectedClassId) return;
      const res = await fetch(
        `${API_BASE_URL}/api/classrooms/${selectedClassId}/available-students?q=${encodeURIComponent(query)}`,
        { headers: { 'x-auth-token': localStorage.getItem('token') || '' } }
      );
      if (res.ok) {
        const data = await res.json();
        setAvailableStudents(data.students || []);
      }
    },
    [selectedClassId]
  );

  const handleAddSelectedStudents = async () => {
    if (!selectedClassId || selectedToAdd.length === 0) return;
    setIsAddingStudents(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/classrooms/${selectedClassId}/students`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': localStorage.getItem('token') || '',
        },
        body: JSON.stringify({ studentIds: selectedToAdd }),
      });
      if (res.ok) {
        toast.success(`Added ${selectedToAdd.length} student${selectedToAdd.length > 1 ? 's' : ''}!`);
        setSelectedToAdd([]);
        setShowAddStudentsModal(false);
        fetchGradebook(selectedClassId, courseKey);
        fetchClassrooms();
      }
    } finally {
      setIsAddingStudents(false);
    }
  };

  const handleRemoveStudent = async (studentId: string, name: string) => {
    if (!selectedClassId) return;
    const res = await fetch(
      `${API_BASE_URL}/api/classrooms/${selectedClassId}/students/${studentId}`,
      {
        method: 'DELETE',
        headers: { 'x-auth-token': localStorage.getItem('token') || '' },
      }
    );
    if (res.ok) {
      toast.success(`Removed ${name} from class.`);
      fetchGradebook(selectedClassId, courseKey);
      fetchClassrooms();
    }
  };

  const handleExportCsv = () => {
    if (!gradebook) return;
    const levelCols = Array.from({ length: gradebook.gradedLevelCount }, (_, i) => i + 1);
    const header = [
      'Student Name',
      'Email',
      'Grade %',
      'Letter',
      'Total Stars',
      'Stuck Count',
      ...levelCols.map((l) => `L${l} Stars`),
    ];
    const rows = gradebook.matrix.map((row) => [
      `"${row.student.fullName.replace(/"/g, '""')}"`,
      `"${row.student.email || ''}"`,
      row.gradePercent,
      row.letterGrade,
      row.totalStars,
      row.stuckCount,
      ...levelCols.map((l) => row.cells[l]?.bestStars ?? 0),
    ]);

    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${gradebook.classroom.name.replace(/\s+/g, '_')}_${courseKey}_gradebook.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Gradebook CSV exported!');
  };

  const visibleLevels = Array.from(
    { length: Math.min(selectedCourse.totalLevels, 50) },
    (_, i) => i + 1
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-3 py-1 rounded-full">
            Teacher Classroom OS
          </span>
          <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight mt-2">
            Classroom <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-emerald-400">Gradebook & Pacing</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Live 3-star concept grading, stuck-student alerts, pacing limits, and shared-PC pair programming.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {classrooms.length > 0 && (
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="bg-slate-800 border border-slate-700 text-white text-sm font-bold px-4 py-2.5 rounded-xl focus:outline-none focus:border-indigo-500"
            >
              {classrooms.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name} ({c.joinCode}) · {c.studentCount} students
                </option>
              ))}
            </select>
          )}
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-lg shadow-indigo-600/25 transition"
          >
            + New Classroom
          </button>
        </div>
      </div>

      {/* Empty State */}
      {!loadingClasses && classrooms.length === 0 && (
        <div className="bg-slate-800/40 border border-slate-700/60 rounded-3xl p-12 text-center space-y-4">
          <div className="text-5xl">🏫</div>
          <h2 className="text-2xl font-black text-white">Create Your First Classroom</h2>
          <p className="text-slate-400 text-sm max-w-md mx-auto">
            Set up a class to generate a join code, enable shared-PC Pair Programming, control level pacing, and track 3-star mastery in real time.
          </p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black uppercase tracking-widest rounded-2xl shadow-xl shadow-indigo-600/25"
          >
            Create Classroom
          </button>
        </div>
      )}

      {/* Main Classroom Content */}
      {selectedClassId && gradebook && (
        <>
          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-5">
              <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">Class Average</div>
              <div className="text-3xl font-black text-white mt-1">
                {gradebook.summary.averageGradePercent}%
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Across Levels 1–{gradebook.gradedLevelCount}
              </div>
            </div>

            <div className={`border rounded-2xl p-5 ${gradebook.summary.stuckAlertCount > 0 ? 'bg-rose-500/10 border-rose-500/40' : 'bg-slate-800/50 border-slate-700/50'}`}>
              <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">Stuck Alerts</div>
              <div className={`text-3xl font-black mt-1 ${gradebook.summary.stuckAlertCount > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                {gradebook.summary.stuckAlertCount}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                {gradebook.summary.stuckAlertCount > 0 ? '4+ failed tries or 2+ hints' : 'Everyone moving smoothly'}
              </div>
            </div>

            <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-5">
              <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">Active Pairs Now</div>
              <div className="text-3xl font-black text-emerald-400 mt-1">
                {gradebook.summary.activePairCount}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Shared-PC teams · Max {gradebook.pacing.maxPairSize}/PC
              </div>
            </div>

            <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-5 flex flex-col justify-between">
              <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">Join Code</div>
              <div className="flex items-center justify-between mt-1">
                <span className="text-2xl font-mono font-black text-indigo-400 tracking-wider">
                  {gradebook.classroom.joinCode}
                </span>
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(gradebook.classroom.joinCode);
                    toast.success('Join code copied!');
                  }}
                  className="text-[10px] font-bold bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 px-2.5 py-1 rounded-lg border border-indigo-500/30"
                >
                  Copy
                </button>
              </div>
            </div>
          </div>

          {/* Live Stuck Students Banner */}
          {gradebook.stuckAlerts.length > 0 && (
            <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-black uppercase tracking-widest text-rose-300 flex items-center gap-2">
                  <span>🚨</span> Students Needing Help Right Now ({gradebook.stuckAlerts.length})
                </h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {gradebook.stuckAlerts.slice(0, 6).map((alert) => (
                  <button
                    key={alert.progressId}
                    onClick={() => openSubmissionModal(alert.progressId)}
                    className="flex items-center gap-2 bg-slate-900/90 hover:bg-slate-800 border border-rose-500/30 px-3 py-1.5 rounded-xl text-left transition"
                  >
                    <span className="text-xs font-black text-white">{alert.studentName}</span>
                    <span className="text-[10px] font-mono text-rose-300 bg-rose-500/20 px-1.5 py-0.5 rounded">
                      L{alert.levelNumber} · {alert.attempts} tries
                    </span>
                    <span className="text-[10px] text-indigo-400 font-bold">Inspect →</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Sub-Tabs & Course Switcher */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex gap-2 flex-wrap">
              {[
                { id: 'gradebook', label: '★ 3-Star Gradebook' },
                { id: 'pacing', label: '🚦 Pacing & Controls' },
                { id: 'courses', label: '📚 Assign Courses' },
                { id: 'roster', label: `👥 Roster & Pairs (${gradebook.summary.studentCount})` },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setActiveSubTab(t.id as any)}
                  className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition ${
                    activeSubTab === t.id
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25'
                      : 'bg-slate-800/60 text-slate-400 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <select
                value={courseKey}
                onChange={(e) => setCourseKey(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-slate-200 text-xs font-bold px-3 py-2 rounded-xl focus:outline-none focus:border-indigo-500"
              >
                {COURSE_OPTIONS.map((c) => (
                  <option key={c.key} value={c.key}>
                    Course: {c.label}
                  </option>
                ))}
              </select>
              {activeSubTab === 'gradebook' && (
                <button
                  onClick={handleExportCsv}
                  className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl border border-slate-700 transition"
                >
                  ⬇ Export CSV
                </button>
              )}
            </div>
          </div>

          {/* TAB 1: GRADEBOOK MATRIX */}
          {activeSubTab === 'gradebook' && (
            <div className="bg-slate-900/70 border border-slate-800 rounded-3xl overflow-hidden">
              {loadingGradebook ? (
                <div className="p-12 text-center text-slate-400 text-sm font-bold">
                  Loading gradebook...
                </div>
              ) : gradebook.matrix.length === 0 ? (
                <div className="p-12 text-center space-y-3">
                  <p className="text-slate-300 font-bold">No students enrolled in {gradebook.classroom.name} yet.</p>
                  <p className="text-slate-500 text-xs">
                    Share join code <code className="text-indigo-400 font-bold">{gradebook.classroom.joinCode}</code> or add students from the Roster tab.
                  </p>
                  <button
                    onClick={() => {
                      setActiveSubTab('roster');
                      fetchAvailableStudents('');
                      setShowAddStudentsModal(true);
                    }}
                    className="px-4 py-2 bg-indigo-600 text-white text-xs font-black rounded-xl uppercase"
                  >
                    + Add Students
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-slate-800 bg-slate-950/60">
                        <th className="sticky left-0 z-20 bg-slate-950 px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-400 min-w-[180px]">
                          Student
                        </th>
                        <th className="px-3 py-3 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center min-w-[90px]">
                          Grade
                        </th>
                        {visibleLevels.map((lvl) => {
                          const isCapped =
                            gradebook.pacing.maxUnlockedLevel !== null &&
                            lvl > gradebook.pacing.maxUnlockedLevel;
                          return (
                            <th
                              key={lvl}
                              className={`px-2 py-3 text-[10px] font-mono font-black text-center min-w-[48px] ${
                                isCapped ? 'text-slate-600 bg-slate-950/90' : 'text-slate-400'
                              }`}
                              title={isCapped ? 'Locked by Teacher Cap' : `Level ${lvl}`}
                            >
                              L{lvl}
                              {gradebook.pacing.maxUnlockedLevel === lvl && (
                                <span className="block text-[8px] text-amber-400">CAP</span>
                              )}
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {gradebook.matrix.map((row) => (
                        <tr key={row.student._id} className="hover:bg-slate-800/30 transition-colors">
                          <td className="sticky left-0 z-10 bg-slate-900/95 px-4 py-3 border-r border-slate-800/60">
                            <div className="flex items-center justify-between gap-2">
                              <div className="truncate">
                                <div className="text-xs font-bold text-white truncate max-w-[140px]">
                                  {row.student.fullName}
                                </div>
                                <div className="text-[10px] text-slate-500">
                                  ★ {row.totalStars} · {row.completedCount} cleared
                                </div>
                              </div>
                              {row.activePairId && (
                                <span
                                  className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1.5 py-0.5 rounded font-bold shrink-0"
                                  title="Currently in a Pair Programming session"
                                >
                                  👥
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-center">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-black ${
                                row.gradePercent >= 80
                                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                                  : row.gradePercent >= 50
                                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                                  : 'bg-slate-800 text-slate-400 border border-slate-700'
                              }`}
                            >
                              {row.gradePercent}% <span className="opacity-70">{row.letterGrade}</span>
                            </span>
                          </td>
                          {visibleLevels.map((lvl) => {
                            const cell = row.cells[lvl];
                            const isCapped =
                              gradebook.pacing.maxUnlockedLevel !== null &&
                              lvl > gradebook.pacing.maxUnlockedLevel;

                            if (!cell) {
                              return (
                                <td
                                  key={lvl}
                                  className={`px-1.5 py-2 text-center ${isCapped ? 'bg-slate-950/60' : ''}`}
                                >
                                  <span className="text-slate-700 text-xs">{isCapped ? '🔒' : '·'}</span>
                                </td>
                              );
                            }

                            const isStuck = cell.status === 'stuck';
                            const cellClass = isStuck
                              ? 'bg-rose-500/20 border-rose-500/50 text-rose-300 animate-pulse'
                              : cell.bestStars === 3
                              ? 'bg-emerald-500/20 border-emerald-500/40 text-amber-300'
                              : cell.bestStars === 2
                              ? 'bg-indigo-500/20 border-indigo-500/40 text-amber-300'
                              : cell.bestStars === 1
                              ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                              : 'bg-slate-800 border-slate-700 text-slate-400';

                            return (
                              <td key={lvl} className="px-1 py-2 text-center">
                                <button
                                  onClick={() => openSubmissionModal(cell.progressId)}
                                  title={`${row.student.fullName} — L${lvl}: ${cell.bestStars}★ (${cell.gradePoints}%), ${cell.attempts} tries${cell.pairedWithNames.length ? ` · Paired with ${cell.pairedWithNames.join(', ')}` : ''}. Click to inspect code.`}
                                  className={`w-10 h-8 rounded-lg border text-[10px] font-black flex flex-col items-center justify-center mx-auto hover:scale-105 transition ${cellClass}`}
                                >
                                  {isStuck ? (
                                    <span>⚠️</span>
                                  ) : cell.bestStars > 0 ? (
                                    <span className="leading-none">{'★'.repeat(cell.bestStars)}</span>
                                  ) : (
                                    <span className="text-[9px]">{cell.attempts}×</span>
                                  )}
                                  {cell.creditedViaPair && (
                                    <span className="text-[7px] text-emerald-300 leading-none mt-0.5">PAIR</span>
                                  )}
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Legend */}
              <div className="px-4 py-3 bg-slate-950/60 border-t border-slate-800 flex flex-wrap items-center gap-4 text-[11px] text-slate-400">
                <span><strong className="text-amber-300">★★★</strong> = 100% Optimal</span>
                <span><strong className="text-amber-300">★★</strong> = 80% Concept Met</span>
                <span><strong className="text-amber-300">★</strong> = 30% Basic Clear</span>
                <span><strong className="text-rose-400">⚠️</strong> = Stuck (4+ tries or 2+ hints)</span>
                <span className="ml-auto text-indigo-400 font-bold">Click any cell to project solution anonymously</span>
              </div>
            </div>
          )}

          {/* TAB 2: PACING & CONTROLS */}
          {activeSubTab === 'pacing' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Limit Progress Card */}
              <div className="bg-slate-900/70 border border-slate-800 rounded-3xl p-6 space-y-5">
                <div>
                  <h3 className="text-lg font-black text-white">🚦 Limit Progress ({selectedCourse.label})</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Keep your whole class aligned on this week's unit. Changes unlock or lock student screens live.
                  </p>
                </div>

                <div className="flex items-center justify-between p-4 bg-slate-950/70 rounded-2xl border border-slate-800">
                  <div>
                    <div className="text-sm font-bold text-white">Enforce Level Cap</div>
                    <div className="text-xs text-slate-500">Students cannot play past the selected level</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCapEnabled((v) => !v)}
                    className={`w-12 h-6 rounded-full transition-colors p-0.5 ${capEnabled ? 'bg-indigo-600' : 'bg-slate-700'}`}
                  >
                    <div className={`w-5 h-5 rounded-full bg-white transition-transform ${capEnabled ? 'translate-x-6' : ''}`} />
                  </button>
                </div>

                {capEnabled && (
                  <div className="space-y-3 p-4 bg-indigo-500/5 border border-indigo-500/20 rounded-2xl">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-black uppercase tracking-wider text-indigo-300">
                        Maximum Unlocked Level
                      </label>
                      <span className="text-lg font-mono font-black text-white">Level {capLevel}</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={selectedCourse.totalLevels}
                      value={capLevel}
                      onChange={(e) => setCapLevel(Number(e.target.value))}
                      className="w-full accent-indigo-500"
                    />
                    <div className="flex gap-2 flex-wrap">
                      {[5, 10, 15, 20, selectedCourse.totalLevels].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setCapLevel(preset)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                            capLevel === preset
                              ? 'bg-indigo-600 border-indigo-500 text-white'
                              : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                          }`}
                        >
                          Lvl {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <label className="text-xs font-black uppercase tracking-wider text-slate-400 block mb-2">
                    Minimum Stars Required to Advance
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { val: 1 as const, label: '★ (30%)', sub: 'Any solution' },
                      { val: 2 as const, label: '★★ (80%)', sub: 'Must use concept' },
                      { val: 3 as const, label: '★★★ (100%)', sub: 'Optimal mastery' },
                    ].map((opt) => (
                      <button
                        key={opt.val}
                        type="button"
                        onClick={() => setMinStars(opt.val)}
                        className={`p-3 rounded-xl border text-left transition ${
                          minStars === opt.val
                            ? 'bg-indigo-600/20 border-indigo-500 text-white'
                            : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-600'
                        }`}
                      >
                        <div className="text-sm font-black text-amber-400">{opt.label}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{opt.sub}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Hints & Pair Programming Settings */}
              <div className="bg-slate-900/70 border border-slate-800 rounded-3xl p-6 space-y-5 flex flex-col justify-between">
                <div className="space-y-5">
                  <div>
                    <h3 className="text-lg font-black text-white">💡 Hints & Shared-PC Pair Mode</h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Toggle Super Hints off for assessments, or adjust Pair Programming for shared labs.
                    </p>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-slate-950/70 rounded-2xl border border-slate-800">
                    <div>
                      <div className="text-sm font-bold text-white">Super Hints Enabled</div>
                      <div className="text-xs text-slate-500">
                        Unlocks stronger guidance after 2 failed attempts (turn OFF for quizzes)
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSuperHintsEnabled((v) => !v)}
                      className={`w-12 h-6 rounded-full transition-colors p-0.5 ${superHintsEnabled ? 'bg-emerald-500' : 'bg-slate-700'}`}
                    >
                      <div className={`w-5 h-5 rounded-full bg-white transition-transform ${superHintsEnabled ? 'translate-x-6' : ''}`} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-4 bg-slate-950/70 rounded-2xl border border-slate-800">
                    <div>
                      <div className="text-sm font-bold text-white">Classroom Pair Programming</div>
                      <div className="text-xs text-slate-500">
                        Let classmates sharing one PC earn credit together
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPairModeEnabled((v) => !v)}
                      className={`w-12 h-6 rounded-full transition-colors p-0.5 ${pairModeEnabled ? 'bg-emerald-500' : 'bg-slate-700'}`}
                    >
                      <div className={`w-5 h-5 rounded-full bg-white transition-transform ${pairModeEnabled ? 'translate-x-6' : ''}`} />
                    </button>
                  </div>

                  {pairModeEnabled && (
                    <div className="flex items-center justify-between p-4 bg-slate-950/70 rounded-2xl border border-slate-800">
                      <div>
                        <div className="text-sm font-bold text-white">Max Students per Shared PC</div>
                        <div className="text-xs text-slate-500">Recommended: 2–3 students</div>
                      </div>
                      <div className="flex gap-2">
                        {[2, 3, 4].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setMaxPairSize(n)}
                            className={`w-9 h-9 rounded-xl font-black text-xs border ${
                              maxPairSize === n
                                ? 'bg-emerald-600 border-emerald-500 text-white'
                                : 'bg-slate-900 border-slate-700 text-slate-400'
                            }`}
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <button
                  onClick={handleSavePacing}
                  disabled={isSavingPacing}
                  className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-black uppercase tracking-widest rounded-2xl shadow-xl shadow-indigo-600/25 transition"
                >
                  {isSavingPacing ? 'Broadcasting...' : 'Save & Broadcast Live to Class'}
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: ASSIGN / LOCK COURSE CATALOG CARDS */}
          {activeSubTab === 'courses' && (
            <div className="bg-slate-900/70 border border-slate-800 rounded-3xl p-6 space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-lg font-black text-white">📚 Classroom Course Access</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Choose which courses are <strong className="text-emerald-400">Unlocked</strong>,{' '}
                    <strong className="text-rose-400">Locked</strong>, or follow{' '}
                    <strong className="text-indigo-300">Auto</strong> prerequisite progression for {gradebook.classroom.name}.
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => applyCoursePreset('beginner_only')}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-[11px] font-bold"
                  >
                    Preset: Beginner Only
                  </button>
                  <button
                    type="button"
                    onClick={() => applyCoursePreset('up_to_intermediate')}
                    className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-[11px] font-bold"
                  >
                    Preset: Up to Intermediate
                  </button>
                  <button
                    type="button"
                    onClick={() => applyCoursePreset('all_auto')}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-[11px] font-bold"
                  >
                    Reset to Auto
                  </button>
                  <button
                    type="button"
                    disabled={isSavingCourses}
                    onClick={handleSaveCourseAccess}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-indigo-600/25"
                  >
                    {isSavingCourses ? 'Saving...' : 'Save & Broadcast'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {COURSE_CATALOG.map((card) => {
                  const mode = courseAccessDraft[card.id] || 'auto';
                  const diffMeta = DIFFICULTY_META[card.difficulty];
                  return (
                    <div
                      key={card.id}
                      className="p-3.5 rounded-2xl bg-slate-950/75 border border-slate-800 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center text-xl shrink-0">
                          {card.icon}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-black text-white truncate">{card.title}</span>
                            <span
                              className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded border shrink-0 ${diffMeta.pillClass}`}
                            >
                              {card.difficulty}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">{card.subtitle}</div>
                        </div>
                      </div>

                      <div className="flex rounded-lg bg-slate-900 p-0.5 border border-slate-800 shrink-0">
                        {(['auto', 'unlocked', 'locked'] as const).map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              setCourseAccessDraft((prev) => ({ ...prev, [card.id]: opt }))
                            }
                            className={`px-2 py-1 rounded-md text-[10px] font-black uppercase transition ${
                              mode === opt
                                ? opt === 'unlocked'
                                  ? 'bg-emerald-600 text-white'
                                  : opt === 'locked'
                                  ? 'bg-rose-600 text-white'
                                  : 'bg-indigo-600 text-white'
                                : 'text-slate-500 hover:text-slate-200'
                            }`}
                          >
                            {opt === 'unlocked' ? 'Open' : opt === 'locked' ? 'Lock' : 'Auto'}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: ROSTER & LIVE PAIRS */}
          {activeSubTab === 'roster' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Active Pair Sessions */}
              <div className="bg-slate-900/70 border border-slate-800 rounded-3xl p-6 space-y-4">
                <h3 className="text-sm font-black uppercase tracking-widest text-emerald-400">
                  👥 Live Pair Sessions ({gradebook.activePairs.length})
                </h3>
                {gradebook.activePairs.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No active shared-PC pairs right now. Students can click <strong>Pair Up</strong> above NanoQuest to pair with classmates.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {gradebook.activePairs.map((pair) => (
                      <div
                        key={pair._id}
                        className="p-3.5 bg-slate-950/80 border border-emerald-500/30 rounded-2xl space-y-2"
                      >
                        <div className="text-xs font-black text-white">
                          {pair.memberIds.map((m) => m.fullName).join(' + ')}
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-slate-400">
                          <span>⌨️ Driver: {pair.currentDriverId?.fullName || 'Host'}</span>
                          <button
                            onClick={() => handleEndPairRemotely(pair._id)}
                            className="text-rose-400 hover:text-rose-300 font-bold"
                          >
                            End Pair
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Enrolled Roster */}
              <div className="lg:col-span-2 bg-slate-900/70 border border-slate-800 rounded-3xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black uppercase tracking-widest text-white">
                    Enrolled Students ({gradebook.matrix.length})
                  </h3>
                  <button
                    onClick={() => {
                      fetchAvailableStudents('');
                      setShowAddStudentsModal(true);
                    }}
                    className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black rounded-xl uppercase tracking-wider"
                  >
                    + Add School Students
                  </button>
                </div>

                {gradebook.matrix.length === 0 ? (
                  <p className="text-xs text-slate-500 py-8 text-center">
                    Share code <span className="font-mono font-bold text-indigo-400">{gradebook.classroom.joinCode}</span> with students or click "+ Add School Students".
                  </p>
                ) : (
                  <div className="divide-y divide-slate-800/70">
                    {gradebook.matrix.map((row) => (
                      <div key={row.student._id} className="py-3 flex items-center justify-between gap-3">
                        <div>
                          <div className="text-sm font-bold text-white">{row.student.fullName}</div>
                          <div className="text-[11px] text-slate-500">
                            {row.student.email} {row.student.grade ? `· ${row.student.grade}` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-black text-amber-400">★ {row.totalStars}</span>
                          <span className="text-xs font-bold text-slate-300">{row.gradePercent}%</span>
                          <button
                            onClick={() => handleRemoveStudent(row.student._id, row.student.fullName)}
                            className="text-[11px] font-bold text-rose-400 hover:text-rose-300 px-2 py-1 rounded-lg hover:bg-rose-500/10"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* CREATE CLASSROOM MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-[300] flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 w-full max-w-md shadow-2xl">
            <h3 className="text-xl font-black text-white mb-1">Create Classroom</h3>
            <p className="text-xs text-slate-400 mb-5">
              A unique join code (e.g. FL-48K2) will be generated automatically.
            </p>
            <form onSubmit={handleCreateClassroom} className="space-y-4">
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">
                  Classroom Name *
                </label>
                <input
                  type="text"
                  required
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  placeholder="e.g. Primary 5B Coding Club"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">
                    Grade / Class
                  </label>
                  <input
                    type="text"
                    value={newClassGrade}
                    onChange={(e) => setNewClassGrade(e.target.value)}
                    placeholder="e.g. JSS 1"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">
                    Max Pair Size
                  </label>
                  <select
                    value={newClassMaxPair}
                    onChange={(e) => setNewClassMaxPair(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value={2}>2 Students / PC</option>
                    <option value={3}>3 Students / PC</option>
                    <option value={4}>4 Students / PC</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">
                  School Name
                </label>
                <input
                  type="text"
                  value={newClassSchool}
                  onChange={(e) => setNewClassSchool(e.target.value)}
                  placeholder="School Name"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black uppercase tracking-wider"
                >
                  {isCreating ? 'Creating...' : 'Create Class'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ANONYMOUS PROJECTOR SHOWCASE MODAL */}
      {submissionModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[350] flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl">
            <div className="p-5 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-widest bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded">
                    Projector Showcase
                  </span>
                  <span className="text-xs font-mono text-slate-400">
                    Level {submissionModal.levelNumber} · {submissionModal.levelTitle}
                  </span>
                </div>
                <h3 className="text-xl font-black text-white mt-1">
                  {hideStudentName ? 'Anonymous Student Solution' : submissionModal.studentName}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setHideStudentName((v) => !v)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                    hideStudentName
                      ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                      : 'bg-slate-800 border-slate-700 text-slate-300'
                  }`}
                >
                  {hideStudentName ? '🕶️ Name Hidden' : '👁️ Name Visible'}
                </button>
                <button
                  onClick={() => setSubmissionModal(null)}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="px-3 py-1 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 font-black">
                  {'★'.repeat(submissionModal.bestStars) || '0 ★'} ({submissionModal.gradePoints}%)
                </span>
                <span className="px-3 py-1 rounded-xl bg-slate-800 text-slate-300 font-bold">
                  {submissionModal.attempts} attempts · {submissionModal.hintsUsed} hints
                </span>
                {submissionModal.bestStatementCount !== null && (
                  <span className="px-3 py-1 rounded-xl bg-slate-800 text-indigo-300 font-mono font-bold">
                    {submissionModal.bestStatementCount} statements
                  </span>
                )}
                {!hideStudentName && submissionModal.pairedWithNames.length > 0 && (
                  <span className="px-3 py-1 rounded-xl bg-emerald-500/15 text-emerald-300 font-bold">
                    👥 Paired with {submissionModal.pairedWithNames.join(', ')}
                  </span>
                )}
              </div>

              {submissionModal.lastError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300 font-mono">
                  Last Error: {submissionModal.lastError}
                </div>
              )}

              {submissionModal.bestCode && submissionModal.lastCode && submissionModal.bestCode !== submissionModal.lastCode && (
                <div className="flex gap-2">
                  <button
                    onClick={() => setCodeViewMode('best')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold ${codeViewMode === 'best' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'}`}
                  >
                    Best Solution
                  </button>
                  <button
                    onClick={() => setCodeViewMode('last')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold ${codeViewMode === 'last' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'}`}
                  >
                    Latest Attempt
                  </button>
                </div>
              )}

              <pre className="bg-slate-950 border border-slate-800 rounded-2xl p-5 font-mono text-base text-indigo-100 overflow-x-auto leading-relaxed max-h-80">
                {(codeViewMode === 'best' ? submissionModal.bestCode || submissionModal.lastCode : submissionModal.lastCode || submissionModal.bestCode) ||
                  '// No code submitted yet'}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* ADD STUDENTS MODAL */}
      {showAddStudentsModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-[300] flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 w-full max-w-lg shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-black text-white">Add Students to Class</h3>
              <button
                onClick={() => setShowAddStudentsModal(false)}
                className="text-slate-400 hover:text-white text-sm font-bold"
              >
                ✕
              </button>
            </div>
            <input
              type="text"
              value={studentSearch}
              onChange={(e) => {
                setStudentSearch(e.target.value);
                fetchAvailableStudents(e.target.value);
              }}
              placeholder="Search student name, email, or grade..."
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
            <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
              {availableStudents.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">No matching students found.</p>
              ) : (
                availableStudents.map((s) => {
                  const checked = selectedToAdd.includes(s._id);
                  return (
                    <button
                      key={s._id}
                      type="button"
                      onClick={() =>
                        setSelectedToAdd((prev) =>
                          prev.includes(s._id) ? prev.filter((x) => x !== s._id) : [...prev, s._id]
                        )
                      }
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-left ${
                        checked
                          ? 'bg-indigo-600/20 border-indigo-500 text-white'
                          : 'bg-slate-950/60 border-slate-800 text-slate-300'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold">{s.fullName}</div>
                        <div className="text-[10px] text-slate-500">{s.email} {s.grade ? `· ${s.grade}` : ''}</div>
                      </div>
                      <span className="text-xs font-black">{checked ? '✓' : '+'}</span>
                    </button>
                  );
                })
              )}
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowAddStudentsModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                onClick={handleAddSelectedStudents}
                disabled={isAddingStudents || selectedToAdd.length === 0}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-black uppercase"
              >
                {isAddingStudents ? 'Adding...' : `Add Selected (${selectedToAdd.length})`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherClassroomHub;
