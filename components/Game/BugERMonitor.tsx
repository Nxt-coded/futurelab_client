import React from 'react';
import { DiagnosticRunResult } from './bugHospitalEngine';
import { BugHospitalCase } from './bugHospitalLevels';

interface BugERMonitorProps {
  bugCase: BugHospitalCase;
  diagnostic: DiagnosticRunResult | null;
  isScanning: boolean;
}

const BugERMonitor: React.FC<BugERMonitorProps> = ({ bugCase, diagnostic, isScanning }) => {
  const isHealthy = Boolean(diagnostic?.allPassed);
  const firstCase = diagnostic?.cases?.[0];
  const firstActual = firstCase?.actual ?? '—';

  const renderGadget = () => {
    switch (bugCase.gadget) {
      case 'atm':
        return (
          <div className="w-full max-w-xs bg-slate-900 border border-slate-700 rounded-2xl p-5 shadow-lg text-center space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Balance ₦5,000 − Withdraw ₦1,500
            </div>
            <div
              className={`text-4xl font-mono font-black tracking-tight ${
                isHealthy ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              ₦{firstActual}
            </div>
            <div className="text-xs font-semibold text-slate-400">
              {isHealthy ? '✅ Correct balance dispensed!' : 'Should be ₦3500'}
            </div>
          </div>
        );

      case 'traffic': {
        const greenOut = firstActual;
        return (
          <div className="flex items-center gap-6">
            <div className="bg-slate-900 border border-slate-700 rounded-2xl p-3 flex flex-col gap-2.5">
              <div
                className={`w-8 h-8 rounded-full ${
                  !isHealthy
                    ? 'bg-rose-500 shadow-[0_0_16px_#f43f5e]'
                    : 'bg-rose-950/80'
                }`}
              />
              <div className="w-8 h-8 rounded-full bg-amber-950/80" />
              <div
                className={`w-8 h-8 rounded-full ${
                  isHealthy
                    ? 'bg-emerald-400 shadow-[0_0_16px_#34d399]'
                    : 'bg-emerald-950/80'
                }`}
              />
            </div>
            <div className="space-y-1">
              <div className="text-xs font-bold text-slate-400">When light is Green:</div>
              <div
                className={`text-3xl font-mono font-black ${
                  isHealthy ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                "{greenOut}"
              </div>
              <div className="text-xs text-slate-400">
                {isHealthy ? '🚗 Cars move smoothly!' : 'Should say "GO"'}
              </div>
            </div>
          </div>
        );
      }

      case 'rocket': {
        const steps = firstActual.split('\n');
        return (
          <div className="flex items-center gap-5">
            <div
              className={`text-6xl transition-transform duration-500 ${
                isHealthy ? '-translate-y-3' : 'opacity-80'
              }`}
            >
              🚀
            </div>
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5 font-mono">
                {steps.map((s, idx) => (
                  <span
                    key={idx}
                    className={`px-2.5 py-1 rounded-lg text-xs font-black ${
                      s === 'LIFTOFF'
                        ? isHealthy
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-rose-500/20 text-rose-300'
                        : 'bg-slate-800 text-indigo-300'
                    }`}
                  >
                    {s}
                  </span>
                ))}
              </div>
              <div className="text-xs text-slate-400">
                {isHealthy ? '🔥 Liftoff!' : 'Needs: 3 → 2 → 1 → LIFTOFF'}
              </div>
            </div>
          </div>
        );
      }

      case 'thermometer':
        return (
          <div className="flex items-center gap-5">
            <div className="w-8 h-24 rounded-full bg-slate-900 border border-slate-700 p-1 flex flex-col justify-end">
              <div
                className={`w-full rounded-full transition-all duration-500 ${
                  isHealthy ? 'h-3/5 bg-emerald-400' : 'h-full bg-rose-500'
                }`}
              />
            </div>
            <div className="space-y-1">
              <div className="text-xs font-bold text-slate-400">Healthy 36°C reading:</div>
              <div
                className={`text-3xl font-mono font-black ${
                  isHealthy ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {firstActual}
              </div>
              <div className="text-xs text-slate-400">
                {isHealthy ? '✅ Accurate reading' : 'Should say NORMAL'}
              </div>
            </div>
          </div>
        );

      case 'vault':
        return (
          <div className="flex items-center gap-5">
            <div
              className={`w-20 h-20 rounded-full border-4 flex items-center justify-center text-3xl ${
                isHealthy
                  ? 'bg-emerald-500/15 border-emerald-400'
                  : 'bg-rose-500/15 border-rose-500'
              }`}
            >
              {isHealthy ? '🛡️' : '🔓'}
            </div>
            <div className="space-y-1">
              <div
                className={`text-xl font-black ${
                  isHealthy ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {isHealthy ? 'Vault Secured' : 'Security Leak!'}
              </div>
              <div className="text-xs text-slate-400">
                {isHealthy
                  ? 'Requires both Badge + PIN'
                  : 'Intruders can enter with only 1 key'}
              </div>
            </div>
          </div>
        );

      case 'battery': {
        const pct = Math.min(100, Math.max(0, Number(firstActual) || 0));
        return (
          <div className="w-full max-w-xs space-y-2">
            <div className="flex justify-between text-xs font-bold">
              <span className="text-slate-400">After 5 Hours of Sun</span>
              <span className={isHealthy ? 'text-emerald-400' : 'text-amber-400'}>
                {firstActual}%
              </span>
            </div>
            <div className="w-full h-6 bg-slate-900 rounded-xl border border-slate-700 p-1">
              <div
                className={`h-full rounded-lg transition-all duration-500 ${
                  isHealthy ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="text-xs text-slate-400 text-center">
              {isHealthy ? '✅ Charged to 50%!' : 'Should reach 50%'}
            </div>
          </div>
        );
      }

      default:
        return (
          <div className="flex items-center gap-4 bg-slate-900/90 border border-slate-800 rounded-2xl px-6 py-4">
            <span className="text-4xl">{bugCase.patientIcon}</span>
            <div>
              <div className="text-xs font-bold text-slate-400">Output right now:</div>
              <div
                className={`text-3xl font-mono font-black ${
                  isHealthy ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {firstActual}
              </div>
              <div className="text-xs text-slate-400">
                {isHealthy
                  ? '✅ Working cleanly!'
                  : `Should be ${firstCase?.expected ?? bugCase.testCases[0].expectedOutput}`}
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-between p-5 gap-5">
      {/* Live Gadget Stage with subtle Heartbeat Status */}
      <div className="relative flex-1 rounded-2xl bg-slate-950/90 border border-slate-800/90 p-6 flex flex-col items-center justify-center min-h-[200px]">
        {/* Compact Vital Status Corner Pill */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black ${
              isHealthy
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isHealthy ? 'bg-emerald-400' : 'bg-rose-400 animate-pulse'
              }`}
            />
            {isScanning ? 'Testing...' : isHealthy ? 'Fixed & Healthy' : 'Bug Detected'}
          </span>

          {/* Subtle mini ECG sparkline */}
          <svg viewBox="0 0 120 24" className="h-5 w-24 opacity-80">
            <path
              d={
                isHealthy
                  ? 'M0,12 L30,12 L38,8 L44,15 L50,2 L56,21 L62,12 L120,12'
                  : 'M0,12 L20,12 L28,4 L36,20 L44,5 L52,19 L60,12 L120,12'
              }
              fill="none"
              stroke={isHealthy ? '#34d399' : '#fb7185'}
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <div className="mt-5 w-full flex justify-center">{renderGadget()}</div>
      </div>

      {/* Simple, Scannable Test Checks */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-bold text-slate-400">Checks</span>
          <span className="text-xs font-bold text-slate-400">
            <strong className={isHealthy ? 'text-emerald-400' : 'text-white'}>
              {diagnostic?.passedCount ?? 0}
            </strong>{' '}
            of {bugCase.testCases.length} passing
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2">
          {(diagnostic?.cases ||
            bugCase.testCases.map((tc) => ({
              label: tc.label,
              inputsDisplay: tc.callExpr || 'Run',
              expected: tc.expectedOutput,
              actual: '—',
              passed: false,
            }))).map((tc, idx) => (
            <div
              key={idx}
              className={`px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 text-xs ${
                tc.passed
                  ? 'bg-emerald-500/10 border-emerald-500/30'
                  : 'bg-slate-900/70 border-slate-800'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-sm shrink-0">{tc.passed ? '✅' : '❌'}</span>
                <span className="font-bold text-slate-200 truncate">{tc.label}</span>
              </div>

              <div className="flex items-center gap-2 font-mono text-xs shrink-0">
                <span className={tc.passed ? 'text-emerald-300 font-bold' : 'text-rose-400 font-bold'}>
                  {tc.actual.replace(/\n/g, ', ')}
                </span>
                {!tc.passed && (
                  <span className="text-slate-500">
                    → want <strong className="text-emerald-300">{tc.expected.replace(/\n/g, ', ')}</strong>
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default BugERMonitor;
