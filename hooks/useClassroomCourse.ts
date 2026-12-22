import { useState, useEffect, useCallback, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import toast from 'react-hot-toast';
import { API_BASE_URL } from '../App';
import { ProgressStatus } from '../utils/starRubric';

export interface CoursePacing {
  courseKey: string;
  maxUnlockedLevel: number | null;
  minStarsToAdvance: 1 | 2 | 3;
  superHintsEnabled: boolean;
  activeUnitLabel: string;
  pairModeEnabled: boolean;
  maxPairSize: number;
}

export interface LevelProgressRecord {
  _id?: string;
  levelNumber: number;
  levelTitle?: string;
  concept?: string;
  bestStars: number;
  gradePoints: number;
  usedTargetConcept: boolean;
  bestStatementCount: number | null;
  status: ProgressStatus;
  attempts: number;
  hintsUsed: number;
  timeSpentSec: number;
  bestCode?: string;
  lastCode?: string;
  lastError?: string;
  creditedViaPair?: boolean;
  lastPlayedAt?: string;
}

export interface ClassmateSummary {
  _id: string;
  fullName: string;
  avatarUrl?: string;
  grade?: string;
}

export interface PairSessionInfo {
  _id: string;
  classroomId: string;
  hostStudentId: ClassmateSummary | string;
  memberIds: ClassmateSummary[];
  currentDriverId: ClassmateSummary | string | null;
  levelsCompletedInSession?: number;
  active: boolean;
  expiresAt: string;
}

export interface ClassroomSummary {
  _id: string;
  name: string;
  schoolName?: string;
  grade?: string;
  joinCode: string;
  pairModeEnabled?: boolean;
  maxPairSize?: number;
  studentCount?: number;
  activePairCount?: number;
  roleInClass?: 'teacher' | 'student';
}

export interface RecordAttemptPayload {
  levelNumber: number;
  levelTitle: string;
  concept?: string;
  passed: boolean;
  code: string;
  statementCount: number;
  parStatements: number;
  twoStarMaxStatements?: number;
  requiresConcept?: boolean;
  usedTargetConcept?: boolean;
  hintsUsed?: number;
  timeSpentSec?: number;
  error?: string;
}

interface QueuedAttempt extends RecordAttemptPayload {
  clientAttemptId: string;
  classroomId: string | null;
  courseKey: string;
  clientUpdatedAt: string;
}

const DEFAULT_PACING = (courseKey: string): CoursePacing => ({
  courseKey,
  maxUnlockedLevel: null,
  minStarsToAdvance: 1,
  superHintsEnabled: true,
  activeUnitLabel: '',
  pairModeEnabled: true,
  maxPairSize: 3,
});

function getCurrentUserFromStorage(): { id: string; isStaff: boolean; fullName: string } {
  try {
    const raw = localStorage.getItem('userData');
    if (!raw) return { id: 'guest', isStaff: false, fullName: 'Guest' };
    const u = JSON.parse(raw);
    return {
      id: String(u._id || u.id || 'guest'),
      isStaff: Boolean(u.isAdmin || u.isInstructor || u.isSchoolAdmin),
      fullName: u.fullName || u.name || 'Student',
    };
  } catch {
    return { id: 'guest', isStaff: false, fullName: 'Guest' };
  }
}

export function useClassroomCourse(courseKey: string, totalLevels: number) {
  const userInfo = getCurrentUserFromStorage();
  const progressCacheKey = `fl_progress_${userInfo.id}_${courseKey}`;
  const syncQueueKey = `fl_sync_queue_${userInfo.id}`;
  const activeClassKey = `fl_active_class_${userInfo.id}`;

  const [classrooms, setClassrooms] = useState<ClassroomSummary[]>([]);
  const [activeClassroomId, setActiveClassroomIdState] = useState<string | null>(() => {
    return localStorage.getItem(activeClassKey) || null;
  });
  const [pacing, setPacing] = useState<CoursePacing>(() => DEFAULT_PACING(courseKey));
  const [progressByLevel, setProgressByLevel] = useState<Record<number, LevelProgressRecord>>(() => {
    try {
      const saved = localStorage.getItem(progressCacheKey);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [activePair, setActivePair] = useState<PairSessionInfo | null>(null);
  const [classmates, setClassmates] = useState<ClassmateSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [queuedSyncCount, setQueuedSyncCount] = useState<number>(() => {
    try {
      const q = localStorage.getItem(syncQueueKey);
      return q ? JSON.parse(q).length : 0;
    } catch {
      return 0;
    }
  });

  const socketRef = useRef<Socket | null>(null);

  const setActiveClassroomId = useCallback(
    (id: string | null) => {
      setActiveClassroomIdState(id);
      if (id) localStorage.setItem(activeClassKey, id);
      else localStorage.removeItem(activeClassKey);
    },
    [activeClassKey]
  );

  // Persist per-student progress cache cleanly
  useEffect(() => {
    try {
      localStorage.setItem(progressCacheKey, JSON.stringify(progressByLevel));
    } catch {
      // Ignore quota errors
    }
  }, [progressByLevel, progressCacheKey]);

  const flushOfflineQueue = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token || !navigator.onLine) return;

    let queue: QueuedAttempt[] = [];
    try {
      const raw = localStorage.getItem(syncQueueKey);
      queue = raw ? JSON.parse(raw) : [];
    } catch {
      queue = [];
    }
    if (queue.length === 0) return;

    try {
      const res = await fetch(`${API_BASE_URL}/api/classrooms/progress/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': token,
        },
        body: JSON.stringify({ attempts: queue }),
      });

      if (res.ok) {
        localStorage.removeItem(syncQueueKey);
        setQueuedSyncCount(0);
        toast.success(`Synced ${queue.length} offline mission${queue.length > 1 ? 's' : ''}!`);
      } else if (res.status === 404) {
        // Fallback when remote server has not yet deployed /api/classrooms: sync passed attempts to /api/analytics/log
        const passedItems = queue.filter((item) => item.passed);
        for (const item of passedItems) {
          const earnedStars = item.requiresConcept
            ? item.usedTargetConcept && item.statementCount <= item.parStatements
              ? 3
              : item.usedTargetConcept
              ? 2
              : 1
            : item.statementCount <= item.parStatements
            ? 3
            : 2;
          await fetch(`${API_BASE_URL}/api/analytics/log`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-auth-token': token,
            },
            body: JSON.stringify({
              type: 'game',
              title: `${item.courseKey.toUpperCase()}: ${item.levelTitle}`,
              category: item.concept || 'Coding',
              points: earnedStars * 10,
              duration: Math.max(1, Math.round((item.timeSpentSec || 60) / 60)),
              score: earnedStars === 3 ? 100 : earnedStars === 2 ? 80 : 30,
            }),
          }).catch(() => {});
        }
        localStorage.removeItem(syncQueueKey);
        setQueuedSyncCount(0);
      }
    } catch {
      // Still offline; will retry next online event
    }
  }, [syncQueueKey]);

  const loadClassrooms = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setIsLoading(false);
      return;
    }
    try {
      const res = await fetch(`${API_BASE_URL}/api/classrooms/mine`, {
        headers: { 'x-auth-token': token },
      });
      if (res.ok) {
        const data = await res.json();
        const list: ClassroomSummary[] = data.classrooms || [];
        setClassrooms(list);
        if (list.length > 0) {
          const saved = localStorage.getItem(activeClassKey);
          const stillExists = saved && list.some((c) => c._id === saved);
          if (!stillExists) {
            setActiveClassroomId(list[0]._id);
          }
        } else {
          setActiveClassroomId(null);
        }
      }
    } catch {
      // Offline fallback keeps cached state
    }
  }, [activeClassKey, setActiveClassroomId]);

  const loadStudentState = useCallback(
    async (classroomId: string | null) => {
      const token = localStorage.getItem('token');
      if (!token) {
        setIsLoading(false);
        return;
      }
      try {
        const targetId = classroomId || 'solo';
        const res = await fetch(
          `${API_BASE_URL}/api/classrooms/${targetId}/student-state/${courseKey}`,
          { headers: { 'x-auth-token': token } }
        );
        if (res.ok) {
          const data = await res.json();
          if (data.pacing) setPacing(data.pacing);
          else setPacing(DEFAULT_PACING(courseKey));

          const map: Record<number, LevelProgressRecord> = {};
          for (const item of data.progress || []) {
            map[item.levelNumber] = item;
          }
          setProgressByLevel((prev) => {
            // Merge so unsynced local bestStars never regress
            const merged = { ...prev };
            for (const [lvlStr, remote] of Object.entries(map)) {
              const lvl = Number(lvlStr);
              const local = merged[lvl];
              if (!local || remote.bestStars >= local.bestStars) {
                merged[lvl] = remote;
              }
            }
            return merged;
          });
          setActivePair(data.activePair || null);
          setClassmates(data.classmates || []);
        }
      } catch {
        // Offline fallback
      } finally {
        setIsLoading(false);
      }
    },
    [courseKey]
  );

  // Initial load & online/offline listeners
  useEffect(() => {
    loadClassrooms();
    flushOfflineQueue();

    const handleOnline = () => {
      setIsOnline(true);
      flushOfflineQueue();
      loadStudentState(activeClassroomId);
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [loadClassrooms, flushOfflineQueue, loadStudentState, activeClassroomId]);

  useEffect(() => {
    loadStudentState(activeClassroomId);
  }, [activeClassroomId, loadStudentState]);

  // Live Socket.IO subscription for instant teacher pacing & pair updates
  useEffect(() => {
    if (!activeClassroomId) return;
    const socket = io(API_BASE_URL, { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('classroom:join', {
        classroomId: activeClassroomId,
        userId: userInfo.id,
        role: userInfo.isStaff ? 'teacher' : 'student',
      });
    });

    socket.on('classroom:pacing_updated', (payload: { courseKey: string; pacing: CoursePacing }) => {
      if (payload.courseKey === courseKey && payload.pacing) {
        setPacing(payload.pacing);
        const capMsg = payload.pacing.maxUnlockedLevel
          ? `Teacher updated class cap to Level ${payload.pacing.maxUnlockedLevel}`
          : 'Teacher removed the level cap — all unlocked levels open!';
        toast(capMsg, { icon: '🚦' });
      }
    });

    socket.on('classroom:pair_updated', (payload: { action: string; pairSession?: PairSessionInfo; memberIds?: string[] }) => {
      if (payload.action === 'ended') {
        if (payload.memberIds?.includes(userInfo.id)) {
          setActivePair(null);
          toast('Pair programming session ended.', { icon: '👥' });
        }
      } else if (payload.pairSession) {
        const isMember = payload.pairSession.memberIds.some((m) => m._id === userInfo.id);
        if (isMember) {
          setActivePair(payload.pairSession);
        }
      }
    });

    return () => {
      socket.emit('classroom:leave', { classroomId: activeClassroomId });
      socket.disconnect();
      socketRef.current = null;
    };
  }, [activeClassroomId, courseKey, userInfo.id, userInfo.isStaff]);

  const joinByCode = useCallback(
    async (joinCode: string) => {
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('Please log in first to join a classroom.');
        return false;
      }
      const res = await fetch(`${API_BASE_URL}/api/classrooms/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-auth-token': token },
        body: JSON.stringify({ joinCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message || 'Could not join classroom');
        return false;
      }
      toast.success(data.message || 'Joined classroom!');
      await loadClassrooms();
      if (data.classroom?._id) {
        setActiveClassroomId(data.classroom._id);
      }
      return true;
    },
    [loadClassrooms, setActiveClassroomId]
  );

  const startPair = useCallback(
    async (partnerIds: string[]) => {
      if (!activeClassroomId) {
        toast.error('Join a classroom first to pair up.');
        return false;
      }
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/classrooms/${activeClassroomId}/pair-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-auth-token': token || '' },
        body: JSON.stringify({ partnerIds }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message || 'Failed to start pair session');
        return false;
      }
      setActivePair(data.pairSession);
      toast.success(`Paired with ${partnerIds.length} classmate${partnerIds.length > 1 ? 's' : ''}!`);
      return true;
    },
    [activeClassroomId]
  );

  const swapDriver = useCallback(
    async (driverId?: string) => {
      if (!activeClassroomId || !activePair) return;
      const token = localStorage.getItem('token');
      const res = await fetch(
        `${API_BASE_URL}/api/classrooms/${activeClassroomId}/pair-session/${activePair._id}/driver`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', 'x-auth-token': token || '' },
          body: JSON.stringify({ driverId }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        setActivePair(data.pairSession);
        const driverObj = data.pairSession?.currentDriverId;
        if (driverObj && typeof driverObj === 'object') {
          toast(`Keyboard handed to ${driverObj.fullName}!`, { icon: '⌨️' });
        }
      }
    },
    [activeClassroomId, activePair]
  );

  const endPair = useCallback(async () => {
    if (!activeClassroomId || !activePair) return;
    const token = localStorage.getItem('token');
    const res = await fetch(
      `${API_BASE_URL}/api/classrooms/${activeClassroomId}/pair-session/${activePair._id}`,
      {
        method: 'DELETE',
        headers: { 'x-auth-token': token || '' },
      }
    );
    if (res.ok) {
      setActivePair(null);
      toast('Pair session ended.', { icon: '👥' });
    }
  }, [activeClassroomId, activePair]);

  // Determine level access and exact human-friendly lock reason
  const getLevelLockReason = useCallback(
    (levelNumber: number): string | null => {
      if (userInfo.isStaff) return null;
      if (levelNumber < 1 || levelNumber > totalLevels) return 'Invalid level';

      if (pacing.maxUnlockedLevel !== null && levelNumber > pacing.maxUnlockedLevel) {
        return `Locked by teacher (Class cap: Level ${pacing.maxUnlockedLevel})`;
      }

      if (levelNumber === 1) return null;

      const prevProgress = progressByLevel[levelNumber - 1];
      const prevStars = prevProgress?.bestStars || 0;
      if (prevStars < pacing.minStarsToAdvance) {
        return prevStars === 0
          ? `Complete Level ${levelNumber - 1} first`
          : `Earn at least ${pacing.minStarsToAdvance}★ on Level ${levelNumber - 1} to unlock`;
      }
      return null;
    },
    [userInfo.isStaff, totalLevels, pacing.maxUnlockedLevel, pacing.minStarsToAdvance, progressByLevel]
  );

  const canAccessLevel = useCallback(
    (levelNumber: number) => getLevelLockReason(levelNumber) === null,
    [getLevelLockReason]
  );

  const recordAttempt = useCallback(
    async (payload: RecordAttemptPayload) => {
      const nowIso = new Date().toISOString();

      // Optimistic local update (never downgrades bestStars)
      setProgressByLevel((prev) => {
        const existing = prev[payload.levelNumber];
        const earnedStars = payload.passed
          ? payload.requiresConcept
            ? payload.usedTargetConcept && payload.statementCount <= payload.parStatements
              ? 3
              : payload.usedTargetConcept
              ? 2
              : 1
            : payload.statementCount <= payload.parStatements
            ? 3
            : payload.statementCount <= (payload.twoStarMaxStatements ?? payload.parStatements + 2)
            ? 2
            : 1
          : 0;
        const bestStars = Math.max(existing?.bestStars || 0, earnedStars);
        const attempts = (existing?.attempts || 0) + 1;
        const hintsUsed = Math.max(existing?.hintsUsed || 0, payload.hintsUsed || 0);
        const timeSpentSec = (existing?.timeSpentSec || 0) + (payload.timeSpentSec || 0);
        const status: ProgressStatus =
          bestStars > 0
            ? bestStars >= pacing.minStarsToAdvance
              ? 'completed'
              : 'needs_improvement'
            : attempts >= 4 || hintsUsed >= 2 || timeSpentSec >= 300
            ? 'stuck'
            : 'in_progress';

        return {
          ...prev,
          [payload.levelNumber]: {
            levelNumber: payload.levelNumber,
            levelTitle: payload.levelTitle,
            concept: payload.concept,
            bestStars,
            gradePoints: bestStars === 3 ? 100 : bestStars === 2 ? 80 : bestStars === 1 ? 30 : 0,
            usedTargetConcept: Boolean(existing?.usedTargetConcept || (payload.passed && payload.usedTargetConcept)),
            bestStatementCount:
              bestStars > (existing?.bestStars || 0)
                ? payload.statementCount
                : existing?.bestStatementCount ?? (payload.passed ? payload.statementCount : null),
            status,
            attempts,
            hintsUsed,
            timeSpentSec,
            bestCode: bestStars >= (existing?.bestStars || 0) && payload.passed ? payload.code : existing?.bestCode,
            lastCode: payload.code,
            lastError: payload.passed ? '' : payload.error || '',
            lastPlayedAt: nowIso,
          },
        };
      });

      const token = localStorage.getItem('token');
      const fullPayload: QueuedAttempt = {
        ...payload,
        clientAttemptId: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        classroomId: activeClassroomId,
        courseKey,
        clientUpdatedAt: nowIso,
      };

      const enqueueOffline = () => {
        try {
          const existingQ: QueuedAttempt[] = JSON.parse(localStorage.getItem(syncQueueKey) || '[]');
          existingQ.push(fullPayload);
          localStorage.setItem(syncQueueKey, JSON.stringify(existingQ));
          setQueuedSyncCount(existingQ.length);
        } catch {
          // ignore
        }
      };

      if (!token) return null;
      if (!navigator.onLine) {
        enqueueOffline();
        return null;
      }

      try {
        const res = await fetch(`${API_BASE_URL}/api/classrooms/progress/attempt`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-auth-token': token,
          },
          body: JSON.stringify(fullPayload),
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          if (res.status === 403 && data.code === 'PACING_LOCKED') {
            toast.error(data.message);
          } else if (res.status === 404 && payload.passed) {
            // Remote server does not yet have /api/classrooms deployed — mirror to /api/analytics/log
            const earnedStars = payload.requiresConcept
              ? payload.usedTargetConcept && payload.statementCount <= payload.parStatements
                ? 3
                : payload.usedTargetConcept
                ? 2
                : 1
              : payload.statementCount <= payload.parStatements
              ? 3
              : 2;
            fetch(`${API_BASE_URL}/api/analytics/log`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-auth-token': token,
              },
              body: JSON.stringify({
                type: 'game',
                title: `${courseKey.toUpperCase()}: ${payload.levelTitle}`,
                category: payload.concept || 'Coding',
                points: earnedStars * 10,
                duration: Math.max(1, Math.round((payload.timeSpentSec || 60) / 60)),
                score: earnedStars === 3 ? 100 : earnedStars === 2 ? 80 : 30,
              }),
            }).catch(() => {});
          }
          return null;
        }

        if (data.progress) {
          setProgressByLevel((prev) => ({
            ...prev,
            [payload.levelNumber]: data.progress,
          }));
        }

        if (data.creditedMemberCount > 1 && payload.passed) {
          toast.success(`Credit awarded to all ${data.creditedMemberCount} pair partners!`, {
            icon: '👥',
          });
        }

        if (data.shouldSwapDriver && activePair) {
          const nextMember = activePair.memberIds.find((m) => m._id === data.nextDriverId);
          toast(`🔄 Swap keyboards! Next driver: ${nextMember?.fullName || 'Partner'}`, {
            duration: 5000,
          });
          setActivePair((prev) =>
            prev && nextMember ? { ...prev, currentDriverId: nextMember } : prev
          );
        }

        return data;
      } catch {
        enqueueOffline();
        return null;
      }
    },
    [activeClassroomId, courseKey, pacing.minStarsToAdvance, syncQueueKey, activePair]
  );

  const activeClassroom = classrooms.find((c) => c._id === activeClassroomId) || null;

  return {
    userInfo,
    classrooms,
    activeClassroom,
    activeClassroomId,
    setActiveClassroomId,
    joinByCode,
    pacing,
    progressByLevel,
    activePair,
    classmates,
    startPair,
    swapDriver,
    endPair,
    canAccessLevel,
    getLevelLockReason,
    recordAttempt,
    isLoading,
    isOnline,
    queuedSyncCount,
    flushOfflineQueue,
  };
}
