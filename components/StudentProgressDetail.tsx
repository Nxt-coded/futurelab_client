import React, { useState, useEffect, useMemo } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { User } from '../types';
import { API_BASE_URL } from '../App';

interface StudentProgressDetailProps {
  user: User;
  onBack: () => void;
}

interface ActivityRecord {
  id: string;
  title: string;
  type?: string;
  category?: string;
  icon?: string;
  reward?: number;
  score?: number;
  stars?: number;
  duration?: number;
  createdAt: string;
}

interface TrackSummary {
  name: string;
  category: string;
  completedCount: number;
  estimatedTotal: number;
  percent: number;
  xp: number;
  stars: number;
  lastPlayed: string;
  icon: string;
}

interface SkillRow {
  skill: string;
  level: number;
  count: number;
  xp: number;
  tier: string;
  barColor: string;
}

const KNOWN_TRACK_TOTALS: Record<string, { total: number; icon: string }> = {
  'maze navigator': { total: 10, icon: '🧭' },
  'sunflower maze': { total: 30, icon: '🌻' },
  'dungeon of lagos': { total: 12, icon: '⚔️' },
  'concept quest': { total: 45, icon: '🌉' },
  'web craft studio': { total: 24, icon: '🌐' },
  'html site rescue': { total: 50, icon: '🔧' },
  'bug hospital': { total: 12, icon: '🏥' },
  'code beats': { total: 10, icon: '🥁' },
  'nano quest': { total: 50, icon: '🛰️' },
  'froggy jump': { total: 18, icon: '🐸' },
  'pyquest': { total: 20, icon: '🐍' },
  'html tag master': { total: 10, icon: '🏷️' },
  'layout master': { total: 12, icon: '📐' },
};

const SKILL_BAR_COLORS = [
  'bg-indigo-500',
  'bg-cyan-400',
  'bg-emerald-400',
  'bg-amber-400',
  'bg-violet-400',
  'bg-rose-400',
];

function inferTrackName(title: string): string {
  if (!title) return 'General Practice';
  const colonIdx = title.indexOf(':');
  if (colonIdx > 0) return title.slice(0, colonIdx).trim();
  const dashIdx = title.indexOf(' - ');
  if (dashIdx > 0) return title.slice(0, dashIdx).trim();
  return title.trim();
}

function getProficiencyTier(pct: number): string {
  if (pct >= 80) return 'Master';
  if (pct >= 55) return 'Builder';
  if (pct >= 30) return 'Apprentice';
  return 'Explorer';
}

function formatLabDuration(minutes: number): string {
  if (minutes <= 0) return '0m';
  if (minutes < 60) return `${minutes}m`;
  const hrs = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
}

const StudentProgressDetail: React.FC<StudentProgressDetailProps> = ({ user, onBack }) => {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [timeframe, setTimeframe] = useState<'week' | 'month' | 'all'>('all');
  const [chartMetric, setChartMetric] = useState<'tasks' | 'points' | 'minutes'>('tasks');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchStudentAnalytics = async () => {
      setIsLoading(true);
      try {
        const tf = timeframe === 'all' ? 'month' : timeframe;
        const response = await fetch(
          `${API_BASE_URL}/api/analytics?userId=${user._id}&timeframe=${tf}`,
          {
            headers: {
              'x-auth-token': localStorage.getItem('token') || '',
            },
          }
        );
        if (response.ok) {
          const result = await response.json();
          setData(result);
        }
      } catch (err) {
        console.error('Error fetching student analytics:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchStudentAnalytics();
  }, [user._id, timeframe]);

  const recentActivities: ActivityRecord[] = useMemo(() => {
    const raw: ActivityRecord[] = Array.isArray(data?.recentActivities)
      ? data.recentActivities
      : [];
    return [...raw].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [data]);

  // Compute rich derived Lifetime KPIs (works immediately even against older server responses!)
  const metrics = useMemo(() => {
    const serverLifetime = data?.lifetime || {};
    const xpFromActivities = recentActivities.reduce((s, a) => s + (Number(a.reward) || 0), 0);
    const totalPoints = Math.max(
      Number(serverLifetime.totalPoints) || 0,
      Number(user.totalPoints) || 0,
      xpFromActivities
    );

    const totalActivities = Math.max(
      Number(serverLifetime.totalActivities) || 0,
      recentActivities.length
    );

    // Realistic lab minutes: use server value if > 0, else estimate ~4 mins per completed activity
    const serverMinutes =
      Number(serverLifetime.totalMinutes) ||
      Math.round((Number(serverLifetime.totalHours) || 0) * 60);
    const activityMinutes = recentActivities.reduce(
      (sum, a) => sum + (Number(a.duration) > 0 ? Number(a.duration) : 4),
      0
    );
    const totalMinutes = Math.max(serverMinutes, activityMinutes);

    const level = Math.floor(totalPoints / 100) + 1;
    const xpIntoLevel = totalPoints % 100;

    const totalStars = Math.max(
      Number(serverLifetime.totalStars) || 0,
      recentActivities.reduce((s, a) => s + (Number(a.stars) || 0), 0)
    );

    const activeDays = new Set(
      recentActivities.map((a) => new Date(a.createdAt).toISOString().slice(0, 10))
    ).size;

    const lastActive =
      serverLifetime.lastActiveAt || recentActivities[0]?.createdAt || (user as any).lastSeen || null;

    const scoredActs = recentActivities.filter((a) => Number(a.score) > 0);
    const avgScore =
      scoredActs.length > 0
        ? Math.round(
            scoredActs.reduce((s, a) => s + Number(a.score || 0), 0) / scoredActs.length
          )
        : Number(data?.summary?.efficiency) || (totalActivities > 0 ? 100 : 0);

    return {
      totalPoints,
      level,
      xpIntoLevel,
      totalActivities,
      totalMinutes,
      totalStars,
      activeDays,
      lastActive,
      avgScore,
    };
  }, [data, recentActivities, user]);

  // Group activities into Active Courses & Coding Tracks
  const trackSummaries: TrackSummary[] = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        category: string;
        uniqueTitles: Set<string>;
        xp: number;
        stars: number;
        lastPlayed: string;
        icon: string;
      }
    >();

    recentActivities.forEach((act) => {
      const trackName = inferTrackName(act.title);
      const key = trackName.toLowerCase();
      const known = KNOWN_TRACK_TOTALS[key];
      const existing = map.get(key) || {
        name: trackName,
        category: (act.category || act.type || 'Coding').toUpperCase(),
        uniqueTitles: new Set<string>(),
        xp: 0,
        stars: 0,
        lastPlayed: act.createdAt,
        icon: known?.icon || act.icon || '🎮',
      };
      existing.uniqueTitles.add(act.title);
      existing.xp += Number(act.reward) || 0;
      existing.stars += Number(act.stars) || 0;
      if (new Date(act.createdAt).getTime() > new Date(existing.lastPlayed).getTime()) {
        existing.lastPlayed = act.createdAt;
      }
      map.set(key, existing);
    });

    return Array.from(map.values())
      .map((entry) => {
        const known = KNOWN_TRACK_TOTALS[entry.name.toLowerCase()];
        const completedCount = entry.uniqueTitles.size;
        const estimatedTotal = known?.total || Math.max(10, completedCount);
        const percent = Math.min(100, Math.round((completedCount / estimatedTotal) * 100));
        return {
          name: entry.name,
          category: entry.category,
          completedCount,
          estimatedTotal,
          percent,
          xp: entry.xp,
          stars: entry.stars,
          lastPlayed: entry.lastPlayed,
          icon: entry.icon,
        };
      })
      .sort((a, b) => b.completedCount - a.completedCount);
  }, [recentActivities]);

  // Build Technical Proficiency (merges server skillMatrix + client-derived domains so it's NEVER blank!)
  const skillRows: SkillRow[] = useMemo(() => {
    const map = new Map<string, { skill: string; level: number; count: number; xp: number }>();

    const serverSkills: any[] = Array.isArray(data?.skillMatrix) ? data.skillMatrix : [];
    serverSkills.forEach((s) => {
      if (!s?.skill) return;
      map.set(String(s.skill).toLowerCase(), {
        skill: String(s.skill),
        level: Number(s.level) || 0,
        count: Number(s.count) || 1,
        xp: Number(s.xp) || 0,
      });
    });

    // Always enrich from recentActivities categories & tracks
    recentActivities.forEach((act) => {
      const rawCat = (act.category || act.type || 'Coding').trim();
      const label =
        rawCat.charAt(0).toUpperCase() + rawCat.slice(1).toLowerCase();
      const key = label.toLowerCase();
      const cur = map.get(key) || { skill: label, level: 0, count: 0, xp: 0 };
      cur.count += 1;
      cur.xp += Number(act.reward) || 0;
      cur.level = Math.max(cur.level, Math.min(100, Math.max(15, cur.count * 14)));
      map.set(key, cur);
    });

    return Array.from(map.values())
      .sort((a, b) => b.level - a.level)
      .slice(0, 6)
      .map((row, idx) => ({
        ...row,
        tier: getProficiencyTier(row.level),
        barColor: SKILL_BAR_COLORS[idx % SKILL_BAR_COLORS.length],
      }));
  }, [data, recentActivities]);

  // Build Rich Engagement Chart Data (supports 7D, 30D, and All Time without ever flatlining when activities exist!)
  const chartSeries = useMemo(() => {
    const serverStudy: any[] = Array.isArray(data?.studyData) ? data.studyData : [];
    const serverHasData = serverStudy.some(
      (b) => (Number(b.tasks) || 0) > 0 || (Number(b.points) || 0) > 0 || (Number(b.hours) || 0) > 0
    );

    if (timeframe !== 'all' && serverHasData) {
      return serverStudy.map((b) => ({
        label: b.label,
        tasks: Number(b.tasks) || 0,
        points: Number(b.points) || 0,
        minutes: Math.round((Number(b.hours) || 0) * 60),
      }));
    }

    // Build chronological buckets directly from student's activities (All Time or fallback!)
    if (recentActivities.length > 0) {
      const byDate = new Map<
        string,
        { label: string; sortKey: number; tasks: number; points: number; minutes: number }
      >();

      recentActivities.forEach((act) => {
        const dt = new Date(act.createdAt);
        const key = dt.toISOString().slice(0, 10);
        const label = dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        const cur = byDate.get(key) || {
          label,
          sortKey: dt.getTime(),
          tasks: 0,
          points: 0,
          minutes: 0,
        };
        cur.tasks += 1;
        cur.points += Number(act.reward) || 1;
        cur.minutes += Number(act.duration) > 0 ? Number(act.duration) : 4;
        byDate.set(key, cur);
      });

      const sorted = Array.from(byDate.values()).sort((a, b) => a.sortKey - b.sortKey);
      // If only 1 date has activity, pad a baseline point before & after so the AreaChart draws a clear peak!
      if (sorted.length === 1) {
        const only = sorted[0];
        const prev = new Date(only.sortKey - 86400000);
        const next = new Date(only.sortKey + 86400000);
        return [
          {
            label: prev.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            tasks: 0,
            points: 0,
            minutes: 0,
          },
          { label: only.label, tasks: only.tasks, points: only.points, minutes: only.minutes },
          {
            label: next.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            tasks: 0,
            points: 0,
            minutes: 0,
          },
        ];
      }
      return sorted;
    }

    return serverStudy.map((b) => ({
      label: b.label,
      tasks: 0,
      points: 0,
      minutes: 0,
    }));
  }, [data, timeframe, recentActivities]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    recentActivities.forEach((a) => {
      if (a.category) set.add(a.category.toUpperCase());
    });
    return ['ALL', ...Array.from(set)];
  }, [recentActivities]);

  const filteredActivities = useMemo(() => {
    return recentActivities.filter((act) => {
      const catMatch =
        categoryFilter === 'ALL' ||
        (act.category || '').toUpperCase() === categoryFilter;
      const q = searchQuery.trim().toLowerCase();
      const qMatch =
        !q ||
        act.title.toLowerCase().includes(q) ||
        (act.category || '').toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [recentActivities, categoryFilter, searchQuery]);

  const handleExportCsv = () => {
    const studentName = user.fullName || (user as any).FullName || 'student';
    const headers = ['Title', 'Category', 'Type', 'XP', 'Score', 'Est. Minutes', 'Date'];
    const rows = recentActivities.map((a) => [
      `"${(a.title || '').replace(/"/g, '""')}"`,
      `"${a.category || ''}"`,
      `"${a.type || 'activity'}"`,
      a.reward || 0,
      a.score || 0,
      a.duration || 4,
      `"${new Date(a.createdAt).toLocaleString()}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${studentName.toLowerCase().replace(/\s+/g, '-')}-analytics.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-4 h-[60vh]">
        <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-indigo-400 font-bold animate-pulse">Loading detailed student analytics...</p>
      </div>
    );
  }

  const displayName = user.fullName || (user as any).FullName || 'Student';
  const initials = displayName
    .split(' ')
    .map((p: string) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
      {/* ── HEADER WITH IDENTITY, LAST ACTIVE & EXPORT ─────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onBack}
            className="p-3 bg-slate-800 rounded-2xl border border-slate-700 text-slate-400 hover:text-white transition-all group"
            title="Back to Admin Users"
          >
            <svg
              className="w-5 h-5 group-hover:-translate-x-0.5 transition-transform"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={displayName}
              className="w-14 h-14 rounded-2xl object-cover border-2 border-indigo-500/40"
            />
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-indigo-600/20 border-2 border-indigo-500/40 flex items-center justify-center text-indigo-300 font-black text-lg">
              {initials}
            </div>
          )}

          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight capitalize">
                {displayName}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-[11px] font-extrabold uppercase">
                LVL {metrics.level}
              </span>
              {user.grade && (
                <span className="px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300 text-[11px] font-bold">
                  {user.grade}
                </span>
              )}
            </div>
            <p className="text-slate-400 text-xs sm:text-sm font-medium mt-0.5">
              {user.email} • {user.schoolName || 'Independent Learner'}
              {metrics.lastActive && (
                <span className="text-emerald-400 font-semibold">
                  {' '}
                  • Last active {new Date(metrics.lastActive).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center bg-slate-900 p-1 rounded-xl border border-slate-800">
            {(
              [
                { id: 'week' as const, label: '7D' },
                { id: 'month' as const, label: '30D' },
                { id: 'all' as const, label: 'All Time' },
              ]
            ).map((tf) => (
              <button
                key={tf.id}
                type="button"
                onClick={() => setTimeframe(tf.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  timeframe === tf.id
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={recentActivities.length === 0}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 text-slate-200 text-xs font-bold transition flex items-center gap-1.5"
          >
            <span>⬇</span>
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* ── DETAILED KPI METRICS STRIP ─────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Card 1: Total XP & Level Progress */}
        <div className="bg-slate-800/50 p-6 rounded-3xl border border-slate-700/50 flex flex-col justify-between">
          <div>
            <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">
              Total XP &amp; Rank
            </p>
            <div className="flex items-baseline gap-2">
              <h3 className="text-3xl font-black text-white">
                {metrics.totalPoints.toLocaleString()}
              </h3>
              <span className="text-indigo-400 text-sm font-black">XP</span>
            </div>
          </div>
          <div className="mt-4">
            <div className="flex justify-between text-[11px] font-bold text-slate-400 mb-1">
              <span>LVL {metrics.level}</span>
              <span className="text-indigo-300">{metrics.xpIntoLevel}% to LVL {metrics.level + 1}</span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
              <div
                className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                style={{ width: `${Math.max(4, metrics.xpIntoLevel)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Card 2: Verified Activities Completed */}
        <div className="bg-slate-800/50 p-6 rounded-3xl border border-slate-700/50 flex flex-col justify-between">
          <div>
            <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">
              Completed Activities
            </p>
            <div className="flex items-baseline gap-2">
              <h3 className="text-3xl font-black text-white">{metrics.totalActivities}</h3>
              <span className="text-emerald-400 text-xs font-extrabold uppercase">Verified</span>
            </div>
          </div>
          <p className="text-xs text-slate-400 mt-4">
            Across <strong className="text-white">{metrics.activeDays}</strong> active{' '}
            {metrics.activeDays === 1 ? 'day' : 'days'}
            {metrics.totalStars > 0 && (
              <>
                {' '}
                · <strong className="text-amber-400">★ {metrics.totalStars}</strong> stars
              </>
            )}
          </p>
        </div>

        {/* Card 3: Estimated Lab Time */}
        <div className="bg-slate-800/50 p-6 rounded-3xl border border-slate-700/50 flex flex-col justify-between">
          <div>
            <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">
              Lab Time Invested
            </p>
            <div className="flex items-baseline gap-2">
              <h3 className="text-3xl font-black text-white">
                {formatLabDuration(metrics.totalMinutes)}
              </h3>
              <span className="text-cyan-400 text-xs font-bold">EST. ACTIVE</span>
            </div>
          </div>
          <p className="text-xs text-slate-400 mt-4">
            Avg{' '}
            <strong className="text-white">
              {metrics.totalActivities > 0
                ? `${Math.max(1, Math.round(metrics.totalMinutes / metrics.totalActivities))}m`
                : '0m'}
            </strong>{' '}
            per completed challenge
          </p>
        </div>

        {/* Card 4: Active Tracks & Mastery */}
        <div className="bg-slate-800/50 p-6 rounded-3xl border border-slate-700/50 flex flex-col justify-between">
          <div>
            <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">
              Active Tracks &amp; Accuracy
            </p>
            <div className="flex items-baseline gap-2">
              <h3 className="text-3xl font-black text-white">{trackSummaries.length}</h3>
              <span className="text-slate-400 text-xs font-extrabold uppercase">
                {trackSummaries.length === 1 ? 'Track' : 'Tracks'}
              </span>
            </div>
          </div>
          <p className="text-xs text-slate-400 mt-4">
            Completion accuracy:{' '}
            <strong className="text-emerald-400">{metrics.avgScore}%</strong>
          </p>
        </div>
      </div>

      {/* ── ENGAGEMENT HISTORY + TECHNICAL PROFICIENCY ─────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Engagement History Chart */}
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-3xl p-6 md:p-7 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-6 flex-wrap">
            <div>
              <h3 className="text-white font-black text-sm uppercase tracking-widest">
                Engagement History
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {timeframe === 'all'
                  ? 'Chronological learning activity timeline'
                  : timeframe === 'month'
                  ? 'Past 30 days'
                  : 'Past 7 days (auto-shows history when recent days are quiet)'}
              </p>
            </div>
            <div className="flex items-center bg-slate-900 p-0.5 rounded-lg border border-slate-800">
              {(
                [
                  { id: 'tasks' as const, label: 'Tasks' },
                  { id: 'points' as const, label: 'XP' },
                  { id: 'minutes' as const, label: 'Mins' },
                ]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setChartMetric(m.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                    chartMetric === m.id
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartSeries} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="studentEngageGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 700 }}
                  dy={8}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 10, fontWeight: 700 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: '12px',
                    color: '#f8fafc',
                    fontSize: '12px',
                    fontWeight: 700,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey={chartMetric}
                  name={
                    chartMetric === 'tasks'
                      ? 'Completed Tasks'
                      : chartMetric === 'points'
                      ? 'XP Earned'
                      : 'Lab Minutes'
                  }
                  stroke="#6366f1"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#studentEngageGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Technical Proficiency Panel (Always Detailed — Never Blank!) */}
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-3xl p-6 md:p-7 flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-white font-black text-sm uppercase tracking-widest">
                Technical Proficiency
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Skill mastery derived from completed courses, coding tracks &amp; labs
              </p>
            </div>
            <span className="text-xs font-bold text-indigo-400">
              {skillRows.length} {skillRows.length === 1 ? 'Domain' : 'Domains'}
            </span>
          </div>

          {skillRows.length > 0 ? (
            <div className="space-y-4 flex-1 flex flex-col justify-center">
              {skillRows.map((row) => (
                <div key={row.skill} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white">{row.skill}</span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700/80 text-[10px] font-extrabold text-indigo-300 uppercase">
                        {row.tier}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] font-bold">
                      <span className="text-slate-400">
                        {row.count} {row.count === 1 ? 'mission' : 'missions'}
                      </span>
                      <span className="text-indigo-300">+{row.xp} XP</span>
                      <span className="text-white w-9 text-right">{row.level}%</span>
                    </div>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${row.barColor} transition-all duration-500`}
                      style={{ width: `${row.level}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
              <div className="text-3xl mb-2">📊</div>
              <p className="text-slate-300 font-bold text-sm">No skill data recorded yet</p>
              <p className="text-slate-500 text-xs mt-1 max-w-xs">
                Proficiency bars populate automatically as soon as this student completes their first coding lab or quiz.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ── ACTIVE CODING TRACKS BREAKDOWN ─────────────────────────────────── */}
      {trackSummaries.length > 0 && (
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-3xl p-6 md:p-8">
          <div className="flex items-center justify-between mb-5 flex-wrap gap-2">
            <div>
              <h3 className="text-white font-black text-sm uppercase tracking-widest">
                Course &amp; Activity Track Progress
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Per-track completion rate, XP earned, and most recent session
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {trackSummaries.map((trk) => (
              <div
                key={trk.name}
                className="p-5 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-xl shrink-0">
                      {trk.icon}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-white text-sm truncate">{trk.name}</h4>
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                        {trk.category}
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-black text-indigo-400 shrink-0">+{trk.xp} XP</span>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] font-bold mb-1.5">
                    <span className="text-slate-300">
                      {trk.completedCount} / {trk.estimatedTotal} levels cleared
                    </span>
                    <span className="text-emerald-400">{trk.percent}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden">
                    <div
                      className="h-full bg-emerald-400 rounded-full transition-all duration-500"
                      style={{ width: `${Math.max(5, trk.percent)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500 mt-2 font-semibold">
                    <span>
                      Last played {new Date(trk.lastPlayed).toLocaleDateString()}
                    </span>
                    {trk.stars > 0 && <span className="text-amber-400">★ {trk.stars}</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── DETAILED LEARNING TRACK ACTIVITY LOG ───────────────────────────── */}
      <div className="bg-slate-800/40 border border-slate-700/50 rounded-3xl p-6 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-white font-black text-sm uppercase tracking-widest">
              Detailed Learning Track ({filteredActivities.length})
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Complete timestamped log of every verified level, lab, quiz, and assignment
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter activities..."
              className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 w-44"
            />
            {categories.length > 2 && (
              <div className="flex items-center gap-1 flex-wrap">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition ${
                      categoryFilter === cat
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-3">
          {filteredActivities.length > 0 ? (
            filteredActivities.map((act, i) => {
              const dt = new Date(act.createdAt);
              const dateLabel = dt.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              });
              const timeLabel = dt.toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
              });
              const mins = Number(act.duration) > 0 ? Number(act.duration) : 4;

              return (
                <div
                  key={act.id || i}
                  className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5 bg-slate-900/60 rounded-2xl border border-slate-800 hover:border-indigo-500/40 transition-all"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-11 h-11 bg-slate-800 border border-slate-700 rounded-xl flex items-center justify-center text-xl shrink-0">
                      {act.icon || '🎮'}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-white font-bold text-sm truncate">{act.title}</h4>
                        <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] font-extrabold uppercase text-slate-300">
                          {act.type || 'activity'}
                        </span>
                      </div>
                      <p className="text-slate-400 text-[11px] font-semibold mt-1">
                        <span className="uppercase tracking-wider text-indigo-300">
                          {act.category || 'General'}
                        </span>
                        {' • '}
                        <span>{dateLabel}</span>
                        {' at '}
                        <span>{timeLabel}</span>
                        {' • '}
                        <span>~{mins}m lab time</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {Number(act.stars) > 0 && (
                      <span className="text-amber-400 text-xs font-bold">
                        {'★'.repeat(Math.min(3, Number(act.stars)))}
                      </span>
                    )}
                    {Number(act.score) > 0 && (
                      <span className="px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/25 text-cyan-300 text-[11px] font-bold">
                        {act.score}% Score
                      </span>
                    )}
                    <span className="text-indigo-400 font-black text-sm">
                      +{act.reward || 0} XP
                    </span>
                    <span className="px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-[10px] font-black uppercase rounded-lg">
                      Verified
                    </span>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="py-12 text-center">
              <p className="text-slate-400 font-bold text-sm">
                {recentActivities.length > 0
                  ? 'No activities match your filter.'
                  : 'No learning modules completed yet.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentProgressDetail;
