import React, { useState, useEffect, useMemo } from 'react';
import { CycleData, calculateCycleStatus, CycleStatus } from './CycleEngine';
import CycleSetup from './CycleSetup';
import CycleDashboard from './CycleDashboard';

interface CycleTrackerProps {
  onBack: () => void;
}

const LEGACY_STORAGE_KEY = 'petx_period_data';

function getScopedStorageKey(): string {
  try {
    const raw = localStorage.getItem('userData');
    if (raw) {
      const parsed = JSON.parse(raw);
      const uid = parsed?._id || parsed?.id;
      if (uid) return `fl_private_cycle_${String(uid)}`;
    }
  } catch {
    // fallback below
  }
  return 'fl_private_cycle_guest';
}

const CycleTracker: React.FC<CycleTrackerProps> = ({ onBack }) => {
  const storageKey = useMemo(() => getScopedStorageKey(), []);
  const [data, setData] = useState<CycleData | null>(null);
  const [status, setStatus] = useState<CycleStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Purge legacy un-scoped shared-computer storage key to prevent cross-student leaks
    try {
      if (localStorage.getItem(LEGACY_STORAGE_KEY)) {
        localStorage.removeItem(LEGACY_STORAGE_KEY);
      }
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        setData(parsed);
        setStatus(calculateCycleStatus(parsed));
      }
    } catch (e) {
      console.error('Failed to parse cycle data', e);
    }
    setIsLoading(false);
  }, [storageKey]);

  const handleSaveData = (newData: CycleData) => {
    setData(newData);
    setStatus(calculateCycleStatus(newData));
    localStorage.setItem(storageKey, JSON.stringify(newData));
  };

  const handleReset = () => {
    if (window.confirm('Are you sure you want to clear your cycle history from this device?')) {
      localStorage.removeItem(storageKey);
      setData(null);
      setStatus(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-pink-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-[600px] animate-fade-in text-white">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <button
          onClick={onBack}
          className="flex items-center text-slate-400 hover:text-white transition-colors group"
        >
          <svg className="w-5 h-5 mr-2 group-hover:-translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Utilities
        </button>

        <div className="flex items-center gap-3">
          <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">
            🔒 Private to your account • Auto-cleared on Sign Out
          </span>
          {data && (
            <button
              onClick={handleReset}
              className="text-xs text-slate-400 hover:text-rose-400 transition-colors uppercase tracking-widest font-bold"
            >
              Clear Data
            </button>
          )}
        </div>
      </div>

      {!data ? (
        <CycleSetup onSave={handleSaveData} />
      ) : (
        status && <CycleDashboard data={data} status={status} />
      )}
    </div>
  );
};

export default CycleTracker;
